import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  getDocs,
  onSnapshot,
  orderBy,
  query
} from "firebase/firestore";
import React, { createContext, useContext, useEffect, useState } from "react";
import { auth, db } from "../firebase";

/* TYPES */
export type Transaction = {
  id: string;
  type: "Expense" | "Income" | "Transfer";
  amount: number;
  category: string;
  account: string;
  date: number;      // always NUMBER for dashboard
  note?: string;
};

type TransactionContextType = {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => void;
  refreshTransactions: () => Promise<void>;
  loading: boolean;
};

const TransactionContext = createContext<TransactionContextType | null>(null);

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  /* ===== MANUAL REFRESH (Dashboard Calls This) ===== */
  const refreshTransactions = async () => {
    if (!auth.currentUser) return;

    try {
      setLoading(true);

      const ref = collection(
        db,
        "users",
        auth.currentUser.uid,
        "transactions"
      );

      const q = query(ref, orderBy("date", "desc"));
      const snap = await getDocs(q);

      const list = snap.docs.map(d => ({
        id: d.id,
        ...(d.data() as any),
      })) as Transaction[];

      setTransactions(list);
      await AsyncStorage.setItem("transactions", JSON.stringify(list));
    } catch (err) {
      console.log("Error refreshing transactions:", err);

      const local = await AsyncStorage.getItem("transactions");
      if (local) setTransactions(JSON.parse(local));
    } finally {
      setLoading(false);
    }
  };

  /* ===== REALTIME LISTENER ===== */
  useEffect(() => {
    if (!auth.currentUser) return;

    const ref = collection(
      db,
      "users",
      auth.currentUser.uid,
      "transactions"
    );

    const q = query(ref, orderBy("date", "desc"));

    const unsub = onSnapshot(
      q,
      async snap => {
        const list: Transaction[] = snap.docs.map(d => ({
          id: d.id,
          ...(d.data() as any),
        }));

        setTransactions(list);
        await AsyncStorage.setItem("transactions", JSON.stringify(list));
        setLoading(false);
      },
      async () => {
        const local = await AsyncStorage.getItem("transactions");
        if (local) setTransactions(JSON.parse(local));
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  /* ===== LOAD LOCAL ON FIRST START ===== */
  useEffect(() => {
    (async () => {
      const local = await AsyncStorage.getItem("transactions");
      if (local) setTransactions(JSON.parse(local));
      setLoading(false);
    })();
  }, []);

  const addTransaction = (t: Transaction) => {
    setTransactions(prev => [t, ...prev]);
  };

  return (
    <TransactionContext.Provider value={{
      transactions,
      addTransaction,
      refreshTransactions,
      loading
    }}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) throw new Error("TransactionProvider missing");
  return ctx;
}
