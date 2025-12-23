import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query,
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
    } catch (error) {
      console.error("6. Error saving to Firestore:", {
        error,
        errorMessage: error.message,
        errorCode: error.code,
        errorDetails: error.details
      });
      
      // If there's an error, remove the optimistic update
      setTransactions(prev => {
        console.log("7. Removing optimistic update due to error");
        return prev.filter(trans => trans.id !== tempId);
      });
      
      throw error;
    }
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
}

/* ================= HOOK ================= */
export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) {
    throw new Error("TransactionProvider missing");
  }
  return ctx;
}
