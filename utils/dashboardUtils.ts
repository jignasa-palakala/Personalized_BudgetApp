import { Transaction } from '../contexts/TransactionContext';

export function computeMonthlyStats(transactions: Transaction[], month: number, year: number) {
  const monthly = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });

  let income = 0;
  let expense = 0;
  const categoryTotals: Record<string, number> = {};

  monthly.forEach(t => {
    const category = (t.category || 'others').toLowerCase();
    const amount = Number(t.amount) || 0;

    if (String(t.type).toLowerCase() === 'income') {
      income += amount;
      // Add income to its own category
      categoryTotals[category] = (categoryTotals[category] || 0) + amount;
    } else if (String(t.type).toLowerCase() === 'expense') {
      expense += amount;
      // Add expense to its category
      categoryTotals[category] = (categoryTotals[category] || 0) + amount;
    }
  });

  return { income, expense, categoryTotals };
}
