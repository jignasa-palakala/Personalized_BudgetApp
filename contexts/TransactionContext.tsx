import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { mlCategorize } from "@/utils/mlCategorizer";
import { smartCategorize } from "@/utils/smartCategorizer";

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
  const addTransaction = (t: Transaction) => {
    if (!t.amount || isNaN(t.amount)) return;

    // If category is already set (manually selected), use it directly
    if (t.category && t.category !== 'others') {
      const newTransaction: Transaction = {
        ...t,
        id: t.id || Date.now().toString(),
      };
      setTransactions(prev => [newTransaction, ...prev]);
      return;
    }

    // Only use smart categorization if no category was selected
    const text = t.note || t.account || "";
    const local = smartCategorize(text);

    const newTransaction: Transaction = {
      ...t,
      id: t.id || Date.now().toString(),
      category: local.category,
    };

    setTransactions(prev => [newTransaction, ...prev]);

    // ML categorization as a fallback, but only if no category was manually selected
    if (!t.category || t.category === 'others') {
      mlCategorize(text).then(result => {
        if (result && result.confidence >= 0.6) {
          setTransactions(prev =>
            prev.map(tx =>
              tx.id === newTransaction.id
                ? { ...tx, category: result.category }
                : tx
            )
          );
        }
      });
    }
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
