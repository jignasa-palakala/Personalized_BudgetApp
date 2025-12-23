import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    writeBatch
} from "firebase/firestore";
import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "../firebase";

/* ================= TYPES ================= */
export type Transaction = {
  id: string;
  type: "expense" | "income" | "transfer";
  amount: number;
  category: string;
  account: string;
  date: number; // MUST be number
  note?: string;
};

type TransactionContextType = {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => Promise<string>; // Now returns document ID
  deleteTransaction: (id: string) => Promise<void>;
  deleteExpensesForMonth: (month: number, year: number) => Promise<{ deletedCount: number; totalAmount: number; backupKey: string }>; 
  resetTransactionsForMonth: (month: number, year: number) => Promise<{ deletedCount: number; totalAmount: number; backupKey: string }>;
  undoLastDeletion: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  loading: boolean;
};

const TransactionContext = createContext<TransactionContextType | null>(null);

/* ================= NORMALIZER ================= */
const normalizeTransaction = (id: string, data: any): Transaction => ({
  id,
  amount: Number(data.amount) || 0,
  type: data.type,
  category: data.category || "others",
  account: data.account || "cash",
  date:
    typeof data.date === "number"
      ? data.date
      : data.date?.toMillis?.() ?? Date.now(),
  note: data.note || "",
});

/* ================= PROVIDER ================= */
export function TransactionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  /* ---------- LOAD LOCAL FIRST ---------- */
  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setTransactions([]);
        setLoading(false);
        return;
      }

      const local = await AsyncStorage.getItem(
        `transactions_${user.uid}`
      );
      if (local) setTransactions(JSON.parse(local));
      setLoading(false);
    });

    return () => unsub();
  }, []);

  /* ---------- FIRESTORE SNAPSHOT ---------- */
  useEffect(() => {
    let unsubSnap: (() => void) | null = null;

    const unsubAuth = auth.onAuthStateChanged((user) => {
      if (!user) return;

      const ref = collection(
        db,
        "users",
        user.uid,
        "transactions"
      );

      const q = query(ref, orderBy("date", "desc"));

      unsubSnap = onSnapshot(q, async (snap) => {
        const list = snap.docs.map((d) =>
          normalizeTransaction(d.id, d.data())
        );

        setTransactions(list);

        await AsyncStorage.setItem(
          `transactions_${user.uid}`,
          JSON.stringify(list)
        );

        setLoading(false);
      });
    });

    return () => {
      if (unsubSnap) unsubSnap();
      unsubAuth();
    };
  }, []);

  /* ---------- MANUAL REFRESH ---------- */
  const refreshTransactions = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const ref = collection(
      db,
      "users",
      user.uid,
      "transactions"
    );

    const q = query(ref, orderBy("date", "desc"));
    const snap = await getDocs(q);

    const list = snap.docs.map((d) =>
      normalizeTransaction(d.id, d.data())
    );

    setTransactions(list);

    await AsyncStorage.setItem(
      `transactions_${user.uid}`,
      JSON.stringify(list)
    );
  };

  /* ---------- ADD TRANSACTION (CRITICAL FIX) ---------- */
  const addTransaction = async (t: Transaction) => {
    const user = auth.currentUser;
    if (!user) {
      console.log("No user found. User must be logged in to add a transaction.");
      throw new Error("User not authenticated");
    }

    const ref = collection(db, "users", user.uid, "transactions");

    // Create a temporary ID for the optimistic update
    const tempId = `temp_${Date.now()}`;
    
    // Create the transaction data without the ID for Firestore
    const transactionData = {
      amount: Number(t.amount), // Ensure amount is a number
      type: t.type,
      category: t.category,
      account: t.account,
      note: t.note || "",
      date: t.date,
    };

    console.log("1. Starting to save transaction:", {
      ...transactionData,
      tempId
    });

    // Optimistic update with temporary ID
    setTransactions(prev => {
      console.log("2. Adding optimistic update to local state");
      return [
        { id: tempId, ...transactionData },
        ...prev
      ];
    });

    try {
      console.log("3. Attempting to save to Firestore...");
      const docRef = await addDoc(ref, transactionData);
      console.log("4. Success! Saved to Firestore with ID:", docRef.id);
      
      // Update the transaction with the real ID from Firestore
      setTransactions(prev => {
        console.log("5. Updating local state with real ID");
        return prev.map(tx => 
          tx.id === tempId ? { ...tx, id: docRef.id } : tx
        );
      });
      
      return docRef.id;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorCode = (error as any)?.code || 'unknown';
      const errorDetails = (error as any)?.details || 'No details';
      
      console.error('6. Error saving to Firestore:', {
        error,
        errorMessage,
        errorCode,
        errorDetails
      });
      
      // If there's an error, remove the optimistic update
      setTransactions(prev => {
        console.log("7. Removing optimistic update due to error");
        return prev.filter(trans => trans.id !== tempId);
      });
      
      throw error;
    }
  };

  /* ---------- DELETE TRANSACTION ---------- */
  const deleteTransaction = async (id: string) => {
    const user = auth.currentUser;
    if (!user) {
      console.log('No user found. User must be logged in to delete a transaction.');
      throw new Error('User not authenticated');
    }

    try {
      const ref = doc(db, 'users', user.uid, 'transactions', id);
      await deleteDoc(ref);

      // Update local state immediately
      setTransactions(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      console.error('Error deleting transaction:', err);
      throw err;
    }
  };

  /* ---------- DELETE ALL EXPENSES FOR MONTH (with backup + undo) ---------- */
  // stores last backup key and data for undo
  let lastDeletionBackupKey: string | null = null;

  const deleteExpensesForMonth = async (month: number, year: number) => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');

    // find expense transactions in the current in-memory list
    const toDelete = transactions.filter(t => {
      const d = new Date(t.date);
      return String(t.type).toLowerCase() === 'expense' && d.getMonth() === month && d.getFullYear() === year;
    });

    const backup = toDelete.map(({ id, ...rest }) => ({ ...rest, id }));
    const deletedCount = backup.length;
    const totalAmount = backup.reduce((s, b) => s + (Number(b.amount) || 0), 0);

    // save backup to AsyncStorage with timestamped key
    const key = `delete_backup_${user.uid}_${Date.now()}`;
    try {
      await AsyncStorage.setItem(key, JSON.stringify(backup));
      lastDeletionBackupKey = key;
    } catch (e) {
      console.warn('Failed to save backup', e);
    }

    // perform deletion in Firestore and update local state optimistically
    for (const t of toDelete) {
      try {
        await deleteTransaction(t.id);
      } catch (err) {
        console.error('Failed to delete transaction:', t.id, err);
      }
    }

    return { deletedCount, totalAmount, backupKey: key };
  };

  /* ---------- RESET TRANSACTIONS FOR MONTH ---------- */
  const resetTransactionsForMonth = async (month: number, year: number) => {
    console.log('Starting resetTransactionsForMonth with:', { month, year });
    const user = auth.currentUser;
    
    if (!user) {
      console.error('User not authenticated');
      throw new Error('User not authenticated');
    }

    try {
      console.log('Current transactions count:', transactions.length);
      
      // Find transactions in the specified month
      const toDelete = transactions.filter(t => {
        try {
          if (!t.date) {
            console.warn('Transaction has no date:', t.id);
            return false;
          }
          const transactionDate = new Date(t.date);
          const isMatch = (
            transactionDate.getMonth() === month && 
            transactionDate.getFullYear() === year
          );
          console.log('Transaction check:', {
            id: t.id,
            date: t.date,
            transactionMonth: transactionDate.getMonth(),
            transactionYear: transactionDate.getFullYear(),
            targetMonth: month,
            targetYear: year,
            isMatch
          });
          return isMatch;
        } catch (e) {
          console.error('Error processing transaction:', t.id, t.date, e);
          return false;
        }
      });

      console.log(`Found ${toDelete.length} transactions to delete`);

      if (toDelete.length === 0) {
        console.log('No transactions found to delete');
        return { deletedCount: 0, totalAmount: 0, backupKey: '' };
      }

      // Create backup
      const backup = toDelete.map(({ id, date, ...rest }) => ({
        ...rest,
        id,
        date: typeof date === 'number' ? date : new Date(date).getTime()
      }));

      const key = `reset_backup_${user.uid}_${Date.now()}`;
      console.log('Creating backup with key:', key);
      
      try {
        await AsyncStorage.setItem(key, JSON.stringify(backup));
        lastDeletionBackupKey = key;
        console.log('Backup saved successfully');
      } catch (e) {
        console.error('Failed to save backup:', e);
        throw new Error('Failed to create backup');
      }

      // Delete from Firestore
      const batch = writeBatch(db);
      const userRef = collection(db, 'users', user.uid, 'transactions');
      
      toDelete.forEach(t => {
        const docRef = doc(userRef, t.id);
        batch.delete(docRef);
        console.log('Queued for deletion:', t.id);
      });

      try {
        console.log('Committing batch delete...');
        await batch.commit();
        console.log('Batch delete successful');

        // Update local state
        setTransactions(prev => {
          const updated = prev.filter(t => !toDelete.some(d => d.id === t.id));
          console.log('Local state updated. New transaction count:', updated.length);
          return updated;
        });

        // Update local storage
        try {
          const storageKey = `transactions_${user.uid}`;
          const currentStorage = await AsyncStorage.getItem(storageKey);
          if (currentStorage) {
            const currentData: Transaction[] = JSON.parse(currentStorage);
            const updatedData = currentData.filter(t => !toDelete.some(d => d.id === t.id));
            await AsyncStorage.setItem(storageKey, JSON.stringify(updatedData));
            console.log('Local storage updated');
          }
        } catch (e) {
          console.error('Error updating local storage:', e);
        }

        return { 
          deletedCount: toDelete.length, 
          totalAmount: toDelete.reduce((sum, t) => sum + (Number(t.amount) || 0), 0), 
          backupKey: key 
        };
      } catch (error) {
        console.error('Batch delete failed:', error);
        throw new Error('Failed to delete transactions');
      }
    } catch (error) {
      console.error('Error in resetTransactionsForMonth:', error);
      throw error;
    }
  };

  /* ---------- UNDO LAST DELETION ---------- */
  const undoLastDeletion = async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('User not authenticated');
    if (!lastDeletionBackupKey) throw new Error('No deletion to undo');

    try {
      const raw = await AsyncStorage.getItem(lastDeletionBackupKey);
      if (!raw) throw new Error('Backup not found');
      const backup = JSON.parse(raw) as any[];

      // re-add each backed up transaction (remove old id to let Firestore generate new ids)
      for (const b of backup) {
        const data = { ...b };
        delete data.id;
        try {
          await addDoc(collection(db, 'users', user.uid, 'transactions'), data);
        } catch (err) {
          console.error('Failed to restore transaction', err);
        }
      }

      // refresh local list
      await refreshTransactions();

      // clear last backup key
      lastDeletionBackupKey = null;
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
        deleteTransaction,
        deleteExpensesForMonth,
        resetTransactionsForMonth,
        undoLastDeletion,
        refreshTransactions,
        loading,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

/* ================= HOOK ================= */
export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) {
    throw new Error("TransactionProvider missing");
  }
  return ctx;
}
