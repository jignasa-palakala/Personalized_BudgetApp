import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/firebase";
import { mlCategorize } from "@/utils/mlCategorizer";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch
} from "firebase/firestore";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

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

/* ================= PROVIDER ================= */

export const TransactionProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  // We'll keep a simple in-memory backup for "undo" to keep it compatible with existing UI if possible,
  // or just simplify since we are moving to cloud. For now, let's implement a basic in-memory "last deleted" tracking.
  const [lastDeletedBackup, setLastDeletedBackup] = useState<Transaction[] | null>(null);

  /* ========== LOAD TRANSACTIONS (Real-time) ========== */
  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    console.log(`[TransactionContext] Subscribing to transactions for user: ${user.uid}`);
    setLoading(true);
    const q = query(
      collection(db, "users", user.uid, "transactions"),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs: Transaction[] = [];
      snapshot.forEach((doc) => {
        txs.push(doc.data() as Transaction);
      });
      setTransactions(txs);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching transactions:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const refreshTransactions = async () => {
    // No-op for Firestore real-time listener, but kept for interface compatibility
  };

  /* ========== ADD TRANSACTION ========== */
  const addTransaction = async (t: Transaction) => {
    if (!user) return "";
    if (!t.amount || isNaN(t.amount)) return "";

    // If category is already set (manually selected), use it directly
    let finalCategory = t.category;

    if (!finalCategory || finalCategory === 'others' || finalCategory === '') {
      try {
        // Use both smart categorization and ML
        const text = t.note || t.account || "";
        const mlResult = await mlCategorize(text, Math.abs(t.amount));
        finalCategory = mlResult?.category || 'other';

        // Enhance with amount rules
        if (!mlResult || mlResult.confidence < 0.7) {
          const enhanced = await enhanceCategoryWithAmount(text, Math.abs(t.amount), finalCategory);
          finalCategory = enhanced;
        }
      } catch (error) {
        console.error('Categorization error:', error);
        finalCategory = 'other';
      }
    }

    const id = t.id || Date.now().toString();
    const newTransaction: Transaction = {
      ...t,
      id,
      category: finalCategory,
    };

    try {
      await setDoc(doc(db, "users", user.uid, "transactions", id), newTransaction);
      return id;
    } catch (error) {
      console.error("Error adding transaction to Firestore:", error);
      return "";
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

    return currentCategory;
  };

  const updateTransaction = async (updatedTransaction: Transaction) => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, "users", user.uid, "transactions", updatedTransaction.id),
        updatedTransaction
      );
    } catch (error) {
      console.error("Error updating transaction:", error);
      throw error;
    }
  };

  const deleteTransaction = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "transactions", id));
    } catch (error) {
      console.error("Error deleting transaction:", error);
      throw error;
    }
  };

  const deleteExpensesForMonth = async (month: number, year: number) => {
    if (!user) return { deletedCount: 0, totalAmount: 0, backupKey: '' };

    const transactionsToDelete = transactions.filter(t => {
      const date = new Date(t.date);
      return t.type === 'expense' && date.getMonth() === month && date.getFullYear() === year;
    });

    if (transactionsToDelete.length === 0) {
      return { deletedCount: 0, totalAmount: 0, backupKey: '' };
    }

    // Backup locally in memory or return info so UI thinks it's backed up.
    // We won't use storage key for backup logic to keep it simple, just memory.
    setLastDeletedBackup(transactionsToDelete);

    try {
      const batch = writeBatch(db);
      transactionsToDelete.forEach(t => {
        const ref = doc(db, "users", user.uid, "transactions", t.id);
        batch.delete(ref);
      });
      await batch.commit();
    } catch (error) {
      console.error("Error batch deleting:", error);
      throw error;
    }

    const totalAmount = transactionsToDelete.reduce((sum, t) => sum + t.amount, 0);

    return {
      deletedCount: transactionsToDelete.length,
      totalAmount,
      backupKey: 'memory_backup' // specific key for memory
    };
  };

  const undoLastDeletion = async () => {
    if (!user || !lastDeletedBackup || lastDeletedBackup.length === 0) {
      return; // nothing to undo
    }

    try {
      const batch = writeBatch(db);
      lastDeletedBackup.forEach(t => {
        const ref = doc(db, "users", user.uid, "transactions", t.id);
        batch.set(ref, t);
      });
      await batch.commit();
      setLastDeletedBackup(null);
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
