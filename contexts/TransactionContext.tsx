import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type Transaction = {
  id: string;
  type: 'Expense' | 'Income' | 'Transfer';
  amount: number;
  category: string;
  account: 'Cash' | 'Card';
  date: string; // ISO string
  note: string;
};

type TransactionContextType = {
  transactions: Transaction[];
  addTransaction: (t: Transaction) => void;
};

const TransactionContext = createContext<TransactionContextType | null>(null);

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // LOAD FROM STORAGE
  useEffect(() => {
    AsyncStorage.getItem('transactions').then(data => {
      if (data) setTransactions(JSON.parse(data));
    });
  }, []);

  // SAVE TO STORAGE
  useEffect(() => {
    AsyncStorage.setItem('transactions', JSON.stringify(transactions));
  }, [transactions]);

  const addTransaction = (t: Transaction) => {
    setTransactions(prev => [t, ...prev]);
  };

  return (
    <TransactionContext.Provider value={{ transactions, addTransaction }}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const ctx = useContext(TransactionContext);
  if (!ctx) throw new Error('TransactionProvider missing');
  return ctx;
}
