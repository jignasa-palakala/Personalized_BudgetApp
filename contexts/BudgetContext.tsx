import { DEFAULT_CATEGORY_CONFIG } from '@/constants/categories';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/firebase';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch
} from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

// Import Transaction type
type Transaction = {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  category: string;
  account: string;
  date: number; // timestamp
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
  nextDate: string; // YYYY-MM-DD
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

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);

  // Track sent notifications to prevent duplicates
  const [sentNotifications, setSentNotifications] = useState<Set<string>>(new Set());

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

  useEffect(() => {
    setupNotificationListeners();
  }, []);

  // Load data from Firestore
  useEffect(() => {
    if (!user) {
      setCategories([]);
      setRecurringTransactions([]);
      setSavingsGoals([]);
      return;
    }

    // Subscribe to Categories
    const unsubCategories = onSnapshot(collection(db, 'users', user.uid, 'categories'), (snap) => {
      const items: BudgetCategory[] = [];
      snap.forEach(doc => items.push(doc.data() as BudgetCategory));
      setCategories(items);
    });

    // Subscribe to Recurring Transactions
    const unsubRecurring = onSnapshot(collection(db, 'users', user.uid, 'recurring_transactions'), (snap) => {
      const items: RecurringTransaction[] = [];
      snap.forEach(doc => items.push(doc.data() as RecurringTransaction));
      setRecurringTransactions(items);
    });

    // Subscribe to Savings Goals
    const unsubGoals = onSnapshot(collection(db, 'users', user.uid, 'savings_goals'), (snap) => {
      const items: SavingsGoal[] = [];
      snap.forEach(doc => items.push(doc.data() as SavingsGoal));
      setSavingsGoals(items);
    });

    return () => {
      unsubCategories();
      unsubRecurring();
      unsubGoals();
    };
  }, [user]);


  // Categories
  const addCategory = async (category: Omit<BudgetCategory, 'id' | 'spent'>) => {
    if (!user) return;
    const id = Date.now().toString();
    const newCategory = {
      ...category,
      id,
      spent: 0,
    };
    try {
      await setDoc(doc(db, 'users', user.uid, 'categories', id), newCategory);
    } catch (e) {
      console.error("Error adding category", e);
    }
  };

  const updateCategory = async (id: string, updates: Partial<BudgetCategory>) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'categories', id), updates, { merge: true });
    } catch (e) {
      console.error("Error updating category", e);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'categories', id));
    } catch (e) {
      console.error("Error deleting category", e);
    }
  };

  // Sync category spent amounts from transactions
  const syncCategorySpent = useCallback(async (transactions: Transaction[]) => {
    if (!user) return;

    // Calculate spent amount for each category based on transactions
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // 1. Create a map of existing categories by lowercase name
    const existingMap = new Map(categories.map(c => [c.name.toLowerCase(), c]));

    // 2. Identify active default categories that aren't in state
    const toAdd: BudgetCategory[] = [];

    // Helper: Generate deterministic ID effectively
    const getDeterministicId = (name: string) => `default_${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

    Object.entries(DEFAULT_CATEGORY_CONFIG).forEach(([name, config]) => {
      // Check if we already have this category (by name)
      // We check strictly by name to avoid adding "Food" if "food" exists
      if (!existingMap.has(name.toLowerCase())) {
        toAdd.push({
          id: getDeterministicId(name),
          name: name.charAt(0).toUpperCase() + name.slice(1),
          limit: config.budget,
          spent: 0,
          color: config.color,
          icon: config.icon,
        });
      }
    });

    // Cleanup Duplicates: If we find multiple categories with the same name, keep one and delete others
    // We prefer the one with the deterministic ID, or the oldest one.
    const uniqueNames = new Set<string>();
    const duplicatesToDelete: string[] = [];

    // Sort so deterministics come first, then older ones
    const sortedCategories = [...categories].sort((a, b) => {
      const aIsDet = a.id.startsWith('default_');
      const bIsDet = b.id.startsWith('default_');
      if (aIsDet && !bIsDet) return -1;
      if (!aIsDet && bIsDet) return 1;
      return a.id.localeCompare(b.id);
    });

    sortedCategories.forEach(c => {
      const key = c.name.toLowerCase();
      if (uniqueNames.has(key)) {
        duplicatesToDelete.push(c.id);
      } else {
        uniqueNames.add(key);
      }
    });

    const batch = writeBatch(db);
    let hasBatchOps = false;

    // Delete duplicates
    if (duplicatesToDelete.length > 0) {
      duplicatesToDelete.forEach(id => {
        batch.delete(doc(db, 'users', user.uid, 'categories', id));
      });
      hasBatchOps = true;
    }

    // Add missing defaults
    if (toAdd.length > 0) {
      toAdd.forEach(cat => {
        batch.set(doc(db, 'users', user.uid, 'categories', cat.id), cat);
      });
      hasBatchOps = true;
    }

    if (hasBatchOps) {
      try {
        await batch.commit();
      } catch (e) {
        console.error("Error syncing categories", e);
      }
      // If we made structural changes, return early to let snapshot update state
      return;
    }

    // We need to work with the "latest" list.
    const allCategories = [...categories, ...toAdd];

    // 3. batch update spent
    const updateBatch = writeBatch(db);
    let hasUpdates = false;

    allCategories.forEach(cat => {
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

      if (Math.abs(cat.spent - spent) > 0.01) { // simple float diff check
        updateBatch.update(doc(db, 'users', user.uid, 'categories', cat.id), { spent });
        hasUpdates = true;
      }
    });

    if (hasUpdates) {
      try {
        await updateBatch.commit();
      } catch (e) {
        console.error("Error syncing spent", e);
      }
    }

  }, [categories, user]);

  // Recurring Transactions
  const addRecurringTransaction = async (transaction: Omit<RecurringTransaction, 'id'>) => {
    if (!user) return;
    const id = Date.now().toString();
    const newTransaction = {
      ...transaction,
      id,
    };
    try {
      await setDoc(doc(db, 'users', user.uid, 'recurring_transactions', id), newTransaction);
      scheduleNotification(newTransaction);
    } catch (e) {
      console.error("Error adding recurring tx", e);
    }
  };

  const updateRecurringTransaction = async (id: string, updates: Partial<RecurringTransaction>) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'recurring_transactions', id), updates, { merge: true });
    } catch (e) {
      console.error("Error updating recurring tx", e);
    }
  };

  const deleteRecurringTransaction = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'recurring_transactions', id));
    } catch (e) {
      console.error("Error deleting recurring tx", e);
    }
  };

  // Process recurring transactions that are due and add them to transaction history
  const processRecurringTransactions = useCallback(async (addTransaction: (t: Transaction) => Promise<string>) => {
    if (!user) return 0;

    let processedCount = 0;
    const now = Date.now();
    const batch = writeBatch(db);
    let hasUpdates = false;

    for (const rt of recurringTransactions) {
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

        if (isNaN(nextDate.getTime())) continue;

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

          // Add to transaction history (using the provided function which writes to DB)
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
          let shouldUpdate = true;
          if (rt.endDate) {
            const endDate = new Date(rt.endDate);
            if (nextDueDate > endDate) {
              shouldUpdate = false;
            }
          }

          if (shouldUpdate) {
            // Update next date - format as YYYY-MM-DD
            const year = nextDueDate.getFullYear();
            const month = String(nextDueDate.getMonth() + 1).padStart(2, '0');
            const day = String(nextDueDate.getDate()).padStart(2, '0');

            batch.update(doc(db, 'users', user.uid, 'recurring_transactions', rt.id), { nextDate: `${year}-${month}-${day}` });
            hasUpdates = true;
          }
        }
      } catch (error) {
        console.error('Error processing recurring transaction:', error);
      }
    }

    if (hasUpdates) {
      await batch.commit();
    }

    return processedCount;
  }, [recurringTransactions, user]);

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
        },
        trigger,
      });
    } catch (error) {
      console.error('Error scheduling notification:', error);
    }
  };

  // Savings Goals
  const addSavingsGoal = async (goal: Omit<SavingsGoal, 'id'>) => {
    if (!user) return;
    const id = Date.now().toString();
    const newGoal = {
      ...goal,
      id,
      spent: 0,
    };
    try {
      await setDoc(doc(db, 'users', user.uid, 'savings_goals', id), newGoal);
    } catch (e) {
      console.error("Error adding savings goal", e);
    }
  };

  const updateSavingsGoal = async (id: string, updates: Partial<SavingsGoal>) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'savings_goals', id), updates, { merge: true });
    } catch (e) {
      console.error("Error updating savings goal", e);
    }
  };

  const deleteSavingsGoal = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'savings_goals', id));
    } catch (e) {
      console.error("Error deleting savings goal", e);
    }
  };

  const addToSavings = async (goalId: string, amount: number) => {
    const goal = savingsGoals.find(g => g.id === goalId);
    if (goal) {
      const newAmount = (goal.currentAmount || 0) + amount;
      await updateSavingsGoal(goalId, { currentAmount: newAmount });

      // Check if goal is reached
      if (newAmount >= goal.targetAmount) {
        if (Platform.OS === 'web') {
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
            trigger: null, // Immediate notification
          });
        } catch (err) {
          console.error('Failed to notify about savings goal:', err);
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
        const notificationKey = `tx_${tx.id}_${nextDate.toDateString()}`;

        if (daysUntilDue <= 1 && daysUntilDue >= 0) {
          // Always add to local alerts list for UI display
          alerts.push(`Upcoming ${tx.type}: ₹${tx.amount.toFixed(2)} for ${tx.description || tx.category} (${daysUntilDue === 0 ? 'today' : 'tomorrow'})`);

          // Only send push notification if not sent recently
          if (!sentNotifications.has(notificationKey) && Platform.OS !== 'web') {
            try {
              const Notifications = await import('expo-notifications');
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Upcoming Transaction',
                  body: `${tx.type === 'expense' ? 'Expense' : 'Income'} of ₹${tx.amount.toFixed(2)} for ${tx.description || tx.category} is due soon.`,
                  data: { transactionId: tx.id },
                },
                trigger: null, // Immediate notification
              });
              notificationsSent++;
              setSentNotifications(prev => new Set(prev).add(notificationKey));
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
        const notificationKey = `budget_${category.id}_${Math.floor(percentage / 10) * 10}`; // Group by 10% ranges

        if (percentage >= 90) {
          // Always add to local alerts list for UI display
          alerts.push(`${category.name} budget: ${Math.round(percentage)}% used (₹${category.spent.toFixed(2)} / ₹${category.limit.toFixed(2)})`);
          if (percentage >= 100) {
            alerts.push(`⚠️ ${category.name} budget EXCEEDED!`);
          }

          // Only send push notification if not sent recently
          if (!sentNotifications.has(notificationKey) && Platform.OS !== 'web') {
            try {
              const Notifications = await import('expo-notifications');
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Budget Limit Alert',
                  body: `You've spent ${Math.round(percentage)}% of your ${category.name} budget!`,
                  data: { categoryId: category.id },
                },
                trigger: null, // Immediate notification
              });
              notificationsSent++;
              setSentNotifications(prev => new Set(prev).add(notificationKey));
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
  }, [categories, recurringTransactions, sentNotifications]);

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
