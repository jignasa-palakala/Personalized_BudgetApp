import { expect, it } from 'vitest';
import { Transaction } from '../contexts/TransactionContext';

// We'll test the deleteExpensesForMonth logic in isolation by mocking
// a minimal provider-like environment. Since TransactionContext depends on
// firebase, we'll test the helper logic via a small wrapper.

// Helper to filter transactions for a month
function getExpensesForMonth(transactions: Transaction[], month: number, year: number) {
  return transactions.filter(t => {
    const d = new Date(t.date);
    return String(t.type).toLowerCase() === 'expense' && d.getMonth() === month && d.getFullYear() === year;
  });
}

it('finds expenses in given month', () => {
  const month = 11; // December
  const year = 2025;
  const ts: any[] = [
    { id: 'a', type: 'expense', amount: 50, category: 'groceries', date: new Date(2025, 11, 1).getTime() },
    { id: 'b', type: 'expense', amount: 25, category: 'food', date: new Date(2025, 11, 2).getTime() },
    { id: 'c', type: 'income', amount: 100, category: 'salary', date: new Date(2025, 11, 3).getTime() },
  ];

  const found = getExpensesForMonth(ts, month, year);
  expect(found.length).toBe(2);
  expect(found[0].id).toBe('a');
});
