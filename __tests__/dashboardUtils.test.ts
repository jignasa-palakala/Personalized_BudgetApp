import { computeMonthlyStats } from '../utils/dashboardUtils';

test('computeMonthlyStats counts expense and categories (case-insensitive types)', () => {
  const ts: any[] = [
    { amount: 50, type: 'expense', category: 'Groceries', date: new Date(2025, 11, 1).getTime() },
    { amount: 25, type: 'expense', category: 'Food', date: new Date(2025, 11, 2).getTime() },
    { amount: 100, type: 'income', category: 'Salary', date: new Date(2025, 11, 3).getTime() },
  ];

  const { income, expense, categoryTotals } = computeMonthlyStats(ts, 11, 2025);
  expect(income).toBe(100);
  expect(expense).toBe(75);
  expect(categoryTotals.groceries).toBe(50);
  expect(categoryTotals.food).toBe(25);
});
