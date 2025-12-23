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

    // types are expected to be lowercase 'income' / 'expense' / 'transfer'
    if (String(t.type).toLowerCase() === 'income') {
      income += Number(t.amount) || 0;
    }

    if (String(t.type).toLowerCase() === 'expense') {
      expense += Number(t.amount) || 0;
      categoryTotals[category] = (categoryTotals[category] || 0) + (Number(t.amount) || 0);
    }
  });

  return { income, expense, categoryTotals };
}
