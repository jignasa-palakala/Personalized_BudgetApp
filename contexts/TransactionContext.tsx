import AsyncStorage from "@react-native-async-storage/async-storage";
import {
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
  date: number;
  note?: string;
};

type TransactionContextType = {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => void;
  refreshTransactions: () => Promise<void>;
  loading: boolean;
};

const TransactionContext = createContext<TransactionContextType | null>(null);

/* ================= NORMALIZERS ================= */
const normalizeType = (t: any): "expense" | "income" | "transfer" => {
  const v = String(t).toLowerCase();
  if (v === "expense" || v === "income" || v === "transfer") return v;
  return "expense";
};

const normalizeTransaction = (id: string, data: any): Transaction => ({
  id,
  amount: Number(data.amount) || 0,
  type: normalizeType(data.type),
  category: data.category?.toLowerCase?.() || "others",
  account: data.account?.toLowerCase?.() || "cash",
  date:
    typeof data.date === "number"
      ? data.date
      : data.date?.toMillis?.() ?? Date.now(),
  note: data.note || "",
});

/* ================= PROVIDER ================= */
export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  /* ---- MANUAL REFRESH ---- */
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

      const list = snap.docs.map((d) =>
        normalizeTransaction(d.id, d.data())
      );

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

  /* ---- REALTIME LISTENER ---- */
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
      async (snap) => {
        const list = snap.docs.map((d) =>
          normalizeTransaction(d.id, d.data())
        );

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

  /* ---- LOAD OFFLINE FIRST ---- */
  useEffect(() => {
    (async () => {
      const local = await AsyncStorage.getItem("transactions");
      if (local) setTransactions(JSON.parse(local));
      setLoading(false);
    })();
  }, []);

  /* ---- OPTIMISTIC ADD ---- */
  const addTransaction = (t: Transaction) => {
    setTransactions((prev) => [t, ...prev]);
  };

  return (
    <TransactionContext.Provider
      value={{ transactions, addTransaction, refreshTransactions, loading }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

/* ================= HOOK ================= */
export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) throw new Error("TransactionProvider missing");
  return ctx;
}
