import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import { mlCategorize } from "@/utils/mlCategorizer";

/* ================= TYPES ================= */

export type Transaction = {
  id: string;
  type: "expense" | "income" | "transfer";
  amount: number;
  category: string;
  account: string;
  date: number;
  note?: string;
};

type TransactionContextType = {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => Promise<string>;
  updateTransaction: (t: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  deleteExpensesForMonth: (month: number, year: number) => Promise<{ deletedCount: number; totalAmount: number; backupKey: string }>;
  undoLastDeletion: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  loading: boolean;
};

/* ================= CONTEXT ================= */

const TransactionContext = createContext<TransactionContextType | null>(null);

/* ================= STORAGE ================= */

const STORAGE_KEY = "@transactions";

/* ================= PROVIDER ================= */

export const TransactionProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  /* ========== LOAD TRANSACTIONS ========== */
  const refreshTransactions = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      setTransactions(stored ? JSON.parse(stored) : []);
    } catch (err) {
      console.error("Failed to load transactions", err);
    } finally {
      setLoading(false);
    }
  };

  /* ========== SAVE TRANSACTIONS ========== */
  useEffect(() => {
    if (!loading) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    }
  }, [transactions, loading]);

  /* ========== INITIAL LOAD ========== */
  useEffect(() => {
    refreshTransactions();
  }, []);

  /* ========== ADD TRANSACTION ========== */
  const addTransaction = async (t: Transaction) => {
    if (!t.amount || isNaN(t.amount)) return "";

    // If category is already set (manually selected), use it directly
    if (t.category && t.category !== 'others' && t.category !== '') {
      const id = t.id || Date.now().toString();
      const newTransaction: Transaction = {
        ...t,
        id,
      };
      setTransactions(prev => [newTransaction, ...prev]);
      return id;
    }

    try {
      // Use both smart categorization and ML for better accuracy
      const text = t.note || t.account || "";
      
      // First try ML categorization with amount context
      const mlResult = await mlCategorize(text, Math.abs(t.amount));
      
      const id = t.id || Date.now().toString();
      // Create transaction with initial category
      const newTransaction: Transaction = {
        ...t,
        id,
        category: mlResult?.category || 'other',
      };

      // Update the UI immediately with the initial category
      setTransactions(prev => [newTransaction, ...prev]);
      
      // If ML confidence is low, try to improve it with additional processing
      if (!mlResult || mlResult.confidence < 0.7) {
        // Try to enhance the category based on amount patterns
        setTimeout(async () => {
          const enhancedCategory = await enhanceCategoryWithAmount(
            text,
            Math.abs(t.amount),
            newTransaction.category
          );
          
          if (enhancedCategory && enhancedCategory !== newTransaction.category) {
            setTransactions(prev =>
              prev.map(tx =>
                tx.id === newTransaction.id
                  ? { ...tx, category: enhancedCategory }
                  : tx
              )
            );
          }
        }, 0);
      }
      return id;
    } catch (error) {
      console.error('Error in transaction categorization:', error);
      // Fallback to basic transaction creation if categorization fails
      const id = t.id || Date.now().toString();
      const fallbackTransaction: Transaction = {
        ...t,
        id,
        category: t.category || 'other',
      };
      setTransactions(prev => [fallbackTransaction, ...prev]);
      return id;
    }
  };

  // Helper function to enhance category based on amount patterns
  const enhanceCategoryWithAmount = async (
    text: string,
    amount: number,
    currentCategory: string
  ): Promise<string> => {
    // If amount is very small, it's likely a food or grocery item
    if (amount > 0 && amount < 500) {
      const lowerText = text.toLowerCase();
      if (lowerText.includes('food') || lowerText.includes('eat') || lowerText.includes('lunch') || 
          lowerText.includes('dinner') || lowerText.includes('breakfast') || lowerText.includes('coffee')) {
        return 'food';
      }
      if (lowerText.includes('grocery') || lowerText.includes('milk') || lowerText.includes('bread') || 
          lowerText.includes('vegetable') || lowerText.includes('fruit')) {
        return 'groceries';
      }
    }
    
    // If amount is very large, it's likely shopping or rent
    if (amount > 10000) {
      const lowerText = text.toLowerCase();
      if (lowerText.includes('rent') || lowerText.includes('house') || lowerText.includes('apartment')) {
        return 'rent';
      }
      if (lowerText.includes('shop') || lowerText.includes('buy') || lowerText.includes('purchase') ||
          lowerText.includes('amazon') || lowerText.includes('flipkart') || lowerText.includes('myntra')) {
        return 'shopping';
      }
    }
    
    // If we couldn't enhance, return the current category
    return currentCategory;
  };

  const updateTransaction = async (updatedTransaction: Transaction) => {
    try {
      // Update the local state first for immediate UI feedback
      setTransactions(prev => 
        prev.map(tx => 
          tx.id === updatedTransaction.id ? updatedTransaction : tx
        )
      );
      
      // Update AsyncStorage
      const updatedTransactions = transactions.map(tx => 
        tx.id === updatedTransaction.id ? updatedTransaction : tx
      );
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTransactions));
      
      console.log('Transaction updated successfully:', updatedTransaction);
    } catch (error) {
      console.error('Error updating transaction in AsyncStorage:', error);
      // Revert the local state if AsyncStorage update fails
      await refreshTransactions();
      throw error; // Re-throw to handle in the component
    }
  };

  const deleteTransaction = async (id: string) => {
    try {
      // Update the local state first for immediate UI feedback
      setTransactions(prev => prev.filter(tx => tx.id !== id));
      
      // Update AsyncStorage
      const updatedTransactions = transactions.filter(tx => tx.id !== id);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTransactions));
      
      console.log('Transaction deleted successfully:', id);
    } catch (error) {
      console.error('Error deleting transaction from AsyncStorage:', error);
      // Revert the local state if AsyncStorage update fails
      await refreshTransactions();
      throw error; // Re-throw to handle in the component
    }
  };

  const deleteExpensesForMonth = async (month: number, year: number) => {
    const transactionsToDelete = transactions.filter(t => {
      const date = new Date(t.date);
      return t.type === 'expense' && date.getMonth() === month && date.getFullYear() === year;
    });

    if (transactionsToDelete.length === 0) {
      return { deletedCount: 0, totalAmount: 0, backupKey: '' };
    }

    const backupKey = `@backup_expenses_${Date.now()}`;
    await AsyncStorage.setItem(backupKey, JSON.stringify(transactionsToDelete));
    await AsyncStorage.setItem('@last_backup_key', backupKey);

    const idsToDelete = new Set(transactionsToDelete.map(t => t.id));
    const newTransactions = transactions.filter(t => !idsToDelete.has(t.id));
    
    setTransactions(newTransactions);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newTransactions));

    const totalAmount = transactionsToDelete.reduce((sum, t) => sum + t.amount, 0);

    return {
      deletedCount: transactionsToDelete.length,
      totalAmount,
      backupKey
    };
  };

  const undoLastDeletion = async () => {
    try {
      const backupKey = await AsyncStorage.getItem('@last_backup_key');
      if (!backupKey) throw new Error('No backup found');

      const backupData = await AsyncStorage.getItem(backupKey);
      if (!backupData) throw new Error('Backup data empty');

      const restoredTransactions: Transaction[] = JSON.parse(backupData);
      
      // Merge restored transactions back
      setTransactions(prev => {
        const existingIds = new Set(prev.map(t => t.id));
        const toAdd = restoredTransactions.filter(t => !existingIds.has(t.id));
        const combined = [...toAdd, ...prev].sort((a, b) => b.date - a.date);
        
        // Update storage
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
        
        return combined;
      });

      // Clear backup
      await AsyncStorage.removeItem(backupKey);
      await AsyncStorage.removeItem('@last_backup_key');
    } catch (err) {
      console.error('Undo failed', err);
      throw err;
    }
  };

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        deleteExpensesForMonth,
        undoLastDeletion,
        refreshTransactions,
        loading,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
};

/* ================= HOOK ================= */

export const useTransactions = () => {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error(
      "useTransactions must be used within a TransactionProvider"
    );
  }
  return context;
};
