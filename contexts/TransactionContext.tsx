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
  addTransaction: (t: Transaction) => void;
  updateTransaction: (t: Transaction) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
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
    if (!t.amount || isNaN(t.amount)) return;

    // If category is already set (manually selected), use it directly
    if (t.category && t.category !== 'others' && t.category !== '') {
      const newTransaction: Transaction = {
        ...t,
        id: t.id || Date.now().toString(),
      };
      setTransactions(prev => [newTransaction, ...prev]);
      return;
    }

    try {
      // Use both smart categorization and ML for better accuracy
      const text = t.note || t.account || "";
      
      // First try ML categorization with amount context
      const mlResult = await mlCategorize(text, Math.abs(t.amount));
      
      // Create transaction with initial category
      const newTransaction: Transaction = {
        ...t,
        id: t.id || Date.now().toString(),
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
    } catch (error) {
      console.error('Error in transaction categorization:', error);
      // Fallback to basic transaction creation if categorization fails
      const fallbackTransaction: Transaction = {
        ...t,
        id: t.id || Date.now().toString(),
        category: t.category || 'other',
      };
      setTransactions(prev => [fallbackTransaction, ...prev]);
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

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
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
