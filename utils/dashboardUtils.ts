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

// Compute monthly stats: income, expense and per-category totals
export const computeMonthlyStats = (
  transactions: Transaction[],
  month: number,
  year: number
) => {
  const income = transactions
    .filter((t) => {
      try {
        const d = new Date(t.date);
        return d.getMonth() === month && d.getFullYear() === year && String(t.type).toLowerCase() === 'income';
      } catch {
        return false;
      }
    })
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const expense = transactions
    .filter((t) => {
      try {
        const d = new Date(t.date);
        return d.getMonth() === month && d.getFullYear() === year && String(t.type).toLowerCase() === 'expense';
      } catch {
        return false;
      }
    })
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const categoryTotals: Record<string, number> = {};

  transactions.forEach((t) => {
    try {
      const d = new Date(t.date);
      if (d.getMonth() === month && d.getFullYear() === year && String(t.type).toLowerCase() === 'expense') {
        const cat = normalizeCategory(t.category) || 'others';
        categoryTotals[cat] = (categoryTotals[cat] || 0) + Number(t.amount || 0);
      }
    } catch {
      // ignore invalid dates
    }
  });

  return { income, expense, categoryTotals };
};
