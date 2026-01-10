import AsyncStorage from '@react-native-async-storage/async-storage';
// Import notifications dynamically where needed to avoid side-effects during module import
import { DEFAULT_CATEGORY_CONFIG } from '@/constants/categories';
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
  processRecurringTransactions: (addTransaction: (t: Transaction) => Promise<string>) => Promise<number>; // Process due recurring transactions

  // Savings Goals
  savingsGoals: SavingsGoal[];
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  updateSavingsGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  addToSavings: (goalId: string, amount: number) => void;

  // Budget Alerts
  checkBudgetAlerts: () => Promise<{ alerts: string[]; notificationsSent: number }>; // Return alerts info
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
    if (Platform.OS === 'web') return; // Skip on web to avoid UnavailabilityError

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
      // 1. Create a map of existing categories by lowercase name
      const existingMap = new Map(prevCategories.map(c => [c.name.toLowerCase(), c]));

      // 2. Identify active default categories that aren't in state
      const additionalCategories: BudgetCategory[] = [];

      Object.entries(DEFAULT_CATEGORY_CONFIG).forEach(([name, config]) => {
        if (!existingMap.has(name.toLowerCase())) {
          // Add default category to state if missing
          additionalCategories.push({
            id: `default_${name}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: name.charAt(0).toUpperCase() + name.slice(1),
            limit: config.budget,
            spent: 0,
            color: config.color,
            icon: config.icon,
          });
        }
      });

      // 3. Combine existing + new default categories
      const allCategoriesToProcess = [...prevCategories, ...additionalCategories];

      // 4. Calculate spent for all
      const updatedCategories = allCategoriesToProcess.map(cat => {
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

  // Process recurring transactions that are due and add them to transaction history
  const processRecurringTransactions = useCallback(async (addTransaction: (t: Transaction) => Promise<string>) => {
    let processedCount = 0;
    const now = Date.now();

    const updatedRecurring = await Promise.all(
      recurringTransactions.map(async (rt) => {
        try {
          // Parse date in YYYY-MM-DD format
          let nextDate: Date;
          if (rt.nextDate.includes('-')) {
            // YYYY-MM-DD format
            const [year, month, day] = rt.nextDate.split('-').map(Number);
            nextDate = new Date(year, month - 1, day);
          } else {
            nextDate = new Date(rt.nextDate);
          }

          // Set time to start of day for comparison
          nextDate.setHours(0, 0, 0, 0);
          const today = new Date(now);
          today.setHours(0, 0, 0, 0);

          if (isNaN(nextDate.getTime())) return rt;

          // Check if the recurring transaction is due (nextDate is today or in the past)
          const isDue = nextDate.getTime() <= today.getTime();

          if (isDue) {
            // Create transaction from recurring - use the due date, not current time
            const transactionDate = new Date(nextDate);
            // Set to current time but keep the date
            const nowTime = new Date();
            transactionDate.setHours(nowTime.getHours(), nowTime.getMinutes(), nowTime.getSeconds());

            const newTransaction: Transaction = {
              id: `${rt.id}-${transactionDate.getTime()}`,
              type: rt.type,
              amount: rt.amount,
              category: rt.category,
              account: 'default',
              date: transactionDate.getTime(),
              note: rt.description || `Recurring: ${rt.category}`,
            };

            // Add to transaction history
            await addTransaction(newTransaction);
            processedCount++;

            // Calculate next date based on frequency
            let nextDueDate = new Date(nextDate);
            switch (rt.frequency) {
              case 'daily':
                nextDueDate.setDate(nextDueDate.getDate() + 1);
                break;
              case 'weekly':
                nextDueDate.setDate(nextDueDate.getDate() + 7);
                break;
              case 'monthly':
                nextDueDate.setMonth(nextDueDate.getMonth() + 1);
                break;
            }

            // Check if end date has passed
            if (rt.endDate) {
              const endDate = new Date(rt.endDate);
              if (nextDueDate > endDate) {
                // Don't update nextDate, transaction has ended
                return rt;
              }
            }

            // Update next date - format as YYYY-MM-DD
            const year = nextDueDate.getFullYear();
            const month = String(nextDueDate.getMonth() + 1).padStart(2, '0');
            const day = String(nextDueDate.getDate()).padStart(2, '0');
            return { ...rt, nextDate: `${year}-${month}-${day}` };
          }

          return rt;
        } catch (error) {
          console.error('Error processing recurring transaction:', error);
          return rt;
        }
      })
    );

    // Update recurring transactions with new next dates
    setRecurringTransactions(updatedRecurring);
    await saveData(STORAGE_KEYS.RECURRING_TRANSACTIONS, updatedRecurring);

    return processedCount;
  }, [recurringTransactions, saveData]);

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
      spent: 0,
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
        if (Platform.OS === 'web') {
          // On web, maybe use a simple alert or toast if desired, or nothing for now to avoid errors
          console.log('Goal reached:', goal.name);
          return;
        }

        // Present an immediate notification when a goal is reached
        try {
          const Notifications = await import('expo-notifications');
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Goal Reached!',
              body: `Congratulations! You've reached your savings goal for ${goal.name}`,
            },
            trigger: null,
          });
        } catch (err) {
          // Fallback to scheduling if present isn't available in the environment
          try {
            const Notifications = await import('expo-notifications');
            await Notifications.scheduleNotificationAsync({
              content: {
                title: 'Goal Reached!',
                body: `Congratulations! You've reached your savings goal for ${goal.name}`,
              },
              trigger: { seconds: 1, type: 'timeInterval' } as any,
              // IOS specific
            });
          } catch (e) {
            console.error('Failed to notify about savings goal:', e);
          }
        }
      }
    }
  };

  // Budget Alerts - Returns alerts info for UI feedback
  const checkBudgetAlerts = useCallback(async (): Promise<{ alerts: string[]; notificationsSent: number }> => {
    const now = new Date();
    const alerts: string[] = [];
    let notificationsSent = 0;

    // Check for upcoming recurring transactions
    for (const tx of recurringTransactions) {
      try {
        const nextDate = new Date(tx.nextDate);
        if (isNaN(nextDate.getTime())) continue;

        const daysUntilDue = Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (daysUntilDue <= 1 && daysUntilDue >= 0) {
          alerts.push(`Upcoming ${tx.type}: ₹${tx.amount.toFixed(2)} for ${tx.description || tx.category} (${daysUntilDue === 0 ? 'today' : 'tomorrow'})`);

          if (Platform.OS !== 'web') {
            try {
              const Notifications = await import('expo-notifications');
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Upcoming Transaction',
                  body: `${tx.type === 'expense' ? 'Expense' : 'Income'} of ₹${tx.amount.toFixed(2)} for ${tx.description || tx.category} is due soon.`,
                  data: { transactionId: tx.id },
                },
                trigger: { seconds: 60, type: 'timeInterval' } as any,
              });
              notificationsSent++;
            } catch (e) {
              console.warn('Unable to schedule transaction alert:', e);
            }
          }
        }
      } catch (error) {
        console.error('Error scheduling transaction alert:', error);
      }
    }

    // Check category budgets
    for (const category of categories) {
      try {
        const percentage = category.limit > 0 ? (category.spent / category.limit) * 100 : 0;
        if (percentage >= 90) {
          alerts.push(`${category.name} budget: ${Math.round(percentage)}% used (₹${category.spent.toFixed(2)} / ₹${category.limit.toFixed(2)})`);
          if (percentage >= 100) {
            alerts.push(`⚠️ ${category.name} budget EXCEEDED!`);
          }

          if (Platform.OS !== 'web') {
            try {
              const Notifications = await import('expo-notifications');
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Budget Limit Alert',
                  body: `You've spent ${Math.round(percentage)}% of your ${category.name} budget!`,
                  data: { categoryId: category.id },
                },
                trigger: { seconds: 60, type: 'timeInterval' } as any,
              });
              notificationsSent++;
            } catch (e) {
              console.warn('Unable to schedule budget alert:', e);
            }
          }
        }
      } catch (error) {
        console.error('Error scheduling budget alert:', error);
      }
    }

    return { alerts, notificationsSent };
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
    processRecurringTransactions,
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
    processRecurringTransactions,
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
