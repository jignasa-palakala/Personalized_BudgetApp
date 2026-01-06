import AsyncStorage from '@react-native-async-storage/async-storage';
// Import notifications dynamically where needed to avoid side-effects during module import
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

// Import Transaction type
type Transaction = {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  category: string;
  account: string;
  date: number;
  note?: string;
};

// Import notification trigger types

// Helper function to create a time-based trigger
const createTimeTrigger = (seconds: number): any => {
  if (Platform.OS === 'android') {
    return {
      seconds,
      channelId: 'default',
    };
  } else {
    return {
      seconds,
      repeats: false,
    };
  }
};

// Types
type BudgetCategory = {
  id: string;
  name: string;
  limit: number;
  spent: number;
  color: string;
  icon: string;
};

type RecurringTransaction = {
  id: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  description: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  nextDate: string;
  endDate?: string;
};

type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: string;
};

type BudgetContextType = {
  // Categories
  categories: BudgetCategory[];
  addCategory: (category: Omit<BudgetCategory, 'id' | 'spent'>) => void;
  updateCategory: (id: string, updates: Partial<BudgetCategory>) => void;
  deleteCategory: (id: string) => void;
  syncCategorySpent: (transactions: Transaction[]) => void; // Sync spent amounts from transactions
  
  // Recurring Transactions
  recurringTransactions: RecurringTransaction[];
  addRecurringTransaction: (transaction: Omit<RecurringTransaction, 'id'>) => void;
  updateRecurringTransaction: (id: string, updates: Partial<RecurringTransaction>) => void;
  deleteRecurringTransaction: (id: string) => void;
  
  // Savings Goals
  savingsGoals: SavingsGoal[];
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  addToSavings: (goalId: string, amount: number) => void;
  
  // Budget Alerts
  checkBudgetAlerts: () => void;
};

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

// Storage keys
const STORAGE_KEYS = {
  CATEGORIES: '@budget_categories',
  RECURRING_TRANSACTIONS: '@recurring_transactions',
  SAVINGS_GOALS: '@savings_goals',
};

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);

  // Load data from storage on mount
  // Set up notification listeners
  const setupNotificationListeners = async () => {
    try {
      const Notifications = await import('expo-notifications');
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    } catch (error) {
      console.warn('Notification permission check failed:', error);
    }
  };

  // Load data from AsyncStorage
  const loadData = async () => {
    try {
      const [categoriesData, transactionsData, goalsData] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.CATEGORIES),
        AsyncStorage.getItem(STORAGE_KEYS.RECURRING_TRANSACTIONS),
        AsyncStorage.getItem(STORAGE_KEYS.SAVINGS_GOALS),
      ]);

      if (categoriesData) setCategories(JSON.parse(categoriesData));
      if (transactionsData) setRecurringTransactions(JSON.parse(transactionsData));
      if (goalsData) setSavingsGoals(JSON.parse(goalsData));
    } catch (error) {
      console.error('Error loading budget data:', error);
    }
  };

  // Load data from storage on mount
  useEffect(() => {
    loadData();
    setupNotificationListeners();
  }, []);

  // Save data to AsyncStorage
  const saveData = useCallback(async (key: string, data: any) => {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`Error saving ${key}:`, error);
    }
  }, []);

  // Categories
  const addCategory = async (category: Omit<BudgetCategory, 'id' | 'spent'>) => {
    const newCategory = {
      ...category,
      id: Date.now().toString(),
      spent: 0,
    };
    const updatedCategories = [...categories, newCategory];
    setCategories(updatedCategories);
    await saveData(STORAGE_KEYS.CATEGORIES, updatedCategories);
  };

  const updateCategory = async (id: string, updates: Partial<BudgetCategory>) => {
    const updatedCategories = categories.map(cat => 
      cat.id === id ? { ...cat, ...updates } : cat
    );
    setCategories(updatedCategories);
    await saveData(STORAGE_KEYS.CATEGORIES, updatedCategories);
  };

  const deleteCategory = async (id: string) => {
    const updatedCategories = categories.filter(cat => cat.id !== id);
    setCategories(updatedCategories);
    await saveData(STORAGE_KEYS.CATEGORIES, updatedCategories);
  };

  // Sync category spent amounts from transactions
  const syncCategorySpent = useCallback(async (transactions: Transaction[]) => {
    // Calculate spent amount for each category based on transactions
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    setCategories(prevCategories => {
      const updatedCategories = prevCategories.map(cat => {
        // Calculate spent for current month for this category
        const spent = transactions
          .filter(tx => {
            const txDate = new Date(tx.date);
            return (
              tx.type === 'expense' &&
              txDate.getMonth() === currentMonth &&
              txDate.getFullYear() === currentYear &&
              tx.category?.toLowerCase() === cat.name.toLowerCase()
            );
          })
          .reduce((sum, tx) => sum + (tx.amount || 0), 0);

        return { ...cat, spent };
      });

      // Save to storage asynchronously
      saveData(STORAGE_KEYS.CATEGORIES, updatedCategories);
      
      return updatedCategories;
    });
  }, [saveData]);

  // Recurring Transactions
  const addRecurringTransaction = async (transaction: Omit<RecurringTransaction, 'id'>) => {
    const newTransaction = {
      ...transaction,
      id: Date.now().toString(),
    };
    const updatedTransactions = [...recurringTransactions, newTransaction];
    setRecurringTransactions(updatedTransactions);
    await saveData(STORAGE_KEYS.RECURRING_TRANSACTIONS, updatedTransactions);
    scheduleNotification(newTransaction);
  };

  const updateRecurringTransaction = async (id: string, updates: Partial<RecurringTransaction>) => {
    const updatedTransactions = recurringTransactions.map(tx => 
      tx.id === id ? { ...tx, ...updates } : tx
    );
    setRecurringTransactions(updatedTransactions);
    await saveData(STORAGE_KEYS.RECURRING_TRANSACTIONS, updatedTransactions);
  };

  const deleteRecurringTransaction = async (id: string) => {
    const updatedTransactions = recurringTransactions.filter(tx => tx.id !== id);
    setRecurringTransactions(updatedTransactions);
    await saveData(STORAGE_KEYS.RECURRING_TRANSACTIONS, updatedTransactions);
  };

  // Schedule notification for recurring transaction
  const scheduleNotification = async (transaction: RecurringTransaction) => {
  try {
    const Notifications = await import('expo-notifications');
    const trigger = createTimeTrigger(60 * 60 * 24); // 1 day from now

    // For iOS, ensure permissions first
    if (Platform.OS === 'ios') {
      const { status } = await Notifications.getPermissionsAsync();
      if (status !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Upcoming Transaction',
        body: `${transaction.type === 'expense' ? 'Expense' : 'Income'} of ₹${transaction.amount.toFixed(2)} for ${transaction.description} is due soon.`,
        data: { transactionId: transaction.id },
      },
      trigger,
    });
  } catch (error) {
    console.error('Error scheduling notification:', error);
  }
};

  // Savings Goals
  const addSavingsGoal = async (goal: Omit<SavingsGoal, 'id'>) => {
    const newGoal = {
      ...goal,
      id: Date.now().toString(),
    };
    const updatedGoals = [...savingsGoals, newGoal];
    setSavingsGoals(updatedGoals);
    await saveData(STORAGE_KEYS.SAVINGS_GOALS, updatedGoals);
  };

  const updateSavingsGoal = async (id: string, updates: Partial<SavingsGoal>) => {
    const updatedGoals = savingsGoals.map(goal => 
      goal.id === id ? { ...goal, ...updates } : goal
    );
    setSavingsGoals(updatedGoals);
    await saveData(STORAGE_KEYS.SAVINGS_GOALS, updatedGoals);
  };

  const deleteSavingsGoal = async (id: string) => {
    const updatedGoals = savingsGoals.filter(goal => goal.id !== id);
    setSavingsGoals(updatedGoals);
    await saveData(STORAGE_KEYS.SAVINGS_GOALS, updatedGoals);
  };

  const addToSavings = async (goalId: string, amount: number) => {
    const goal = savingsGoals.find(g => g.id === goalId);
    if (goal) {
      const newAmount = (goal.currentAmount || 0) + amount;
      await updateSavingsGoal(goalId, { currentAmount: newAmount });
      
      // Check if goal is reached
      if (newAmount >= goal.targetAmount) {
        // Present an immediate notification when a goal is reached
        try {
          await Notifications.presentNotificationAsync({
            title: 'Goal Reached!',
            body: `Congratulations! You've reached your savings goal for ${goal.name}`,
          } as any);
        } catch (err) {
          // Fallback to scheduling if present isn't available in the environment
          try {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: 'Goal Reached!',
                body: `Congratulations! You've reached your savings goal for ${goal.name}`,
              },
              trigger: { seconds: 1 },
            });
          } catch (e) {
            console.error('Failed to notify about savings goal:', e);
          }
        }
      }
    }
  };

  // Budget Alerts
  const checkBudgetAlerts = useCallback(async () => {
    const now = new Date();
    
    // Check for upcoming recurring transactions
    for (const tx of recurringTransactions) {
      try {
        const nextDate = new Date(tx.nextDate);
        if (isNaN(nextDate.getTime())) continue;
        
        const daysUntilDue = Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysUntilDue <= 1) {
                try {
                  const Notifications = await import('expo-notifications');
                  await Notifications.scheduleNotificationAsync({
                    content: {
                      title: 'Upcoming Transaction',
                      body: `${tx.type === 'expense' ? 'Expense' : 'Income'} of ₹${tx.amount.toFixed(2)} for ${tx.description} is due soon.`,
                      data: { transactionId: tx.id },
                    },
                    trigger: { seconds: 60 },
                  });
                } catch (e) {
                  console.warn('Unable to schedule transaction alert:', e);
                }
        }
      } catch (error) {
        console.error('Error scheduling transaction alert:', error);
      }
    }

    // Check category budgets
    for (const category of categories) {
      try {
        const percentage = (category.spent / category.limit) * 100;
        if (percentage >= 90) {
            try {
              const Notifications = await import('expo-notifications');
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Budget Limit Alert',
                  body: `You've spent ${Math.round(percentage)}% of your ${category.name} budget!`,
                  data: { categoryId: category.id },
                },
                trigger: { seconds: 60 },
              });
            } catch (e) {
              console.warn('Unable to schedule budget alert:', e);
            }
        }
      } catch (error) {
        console.error('Error scheduling budget alert:', error);
      }
    }
  }, [categories, recurringTransactions]);

  // Run budget alerts check periodically
  useEffect(() => {
    // Initial check
    checkBudgetAlerts();
    
    // Set up interval for daily checks
    const interval = setInterval(() => {
      checkBudgetAlerts();
    }, 24 * 60 * 60 * 1000); // Check once per day

    // Cleanup
    return () => clearInterval(interval);
  }, [checkBudgetAlerts]);
  
  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    syncCategorySpent,
    recurringTransactions,
    addRecurringTransaction,
    updateRecurringTransaction,
    deleteRecurringTransaction,
    savingsGoals,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    addToSavings,
    checkBudgetAlerts,
  }), [
    categories,
    recurringTransactions,
    savingsGoals,
    addCategory,
    updateCategory,
    deleteCategory,
    syncCategorySpent,
    addRecurringTransaction,
    updateRecurringTransaction,
    deleteRecurringTransaction,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    addToSavings,
    checkBudgetAlerts,
  ]);

  return (
    <BudgetContext.Provider value={contextValue}>
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudget = (): BudgetContextType => {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error('useBudget must be used within a BudgetProvider');
  }
  return context;
};
