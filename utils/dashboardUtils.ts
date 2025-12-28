import { Transaction } from "@/contexts/TransactionContext";

/* ================= HELPERS ================= */

const normalizeCategory = (c?: string) =>
  c?.trim().toLowerCase();

/* ================= TOTALS ================= */

export const getTotalExpense = (transactions: Transaction[]) => {
  return transactions
    .filter(tx => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);
};

export const getTotalIncome = (transactions: Transaction[]) => {
  return transactions
    .filter(tx => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);
};

/* ================= CATEGORY TOTAL ================= */

export const getCategoryTotal = (
  transactions: Transaction[],
  category: string
) => {
  const normalizedTarget = normalizeCategory(category);

  return transactions
    .filter(
      tx =>
        tx.type === "expense" &&
        normalizeCategory(tx.category) === normalizedTarget
    )
    .reduce((sum, tx) => sum + tx.amount, 0);
};

/* ================= CATEGORY MAP (OPTIONAL) ================= */

export const getCategoryBreakdown = (
  transactions: Transaction[],
  categories: string[]
) => {
  return categories.map(cat => ({
    category: cat,
    amount: getCategoryTotal(transactions, cat),
  }));
};
