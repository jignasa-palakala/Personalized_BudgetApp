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

    const text = t.note || t.account || "";

    // 1️⃣ Local categorization (fast)
    const local = smartCategorize(text);

    const newTransaction: Transaction = {
      ...t,
      id: t.id || Date.now().toString(),
      category: local.category,
    };

    setTransactions(prev => [newTransaction, ...prev]);

    // 2️⃣ ML OVERRIDE (authoritative)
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
  };

  return (
    <TransactionContext.Provider
      value={{
        transactions,
        addTransaction,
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
