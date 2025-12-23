import { importRowsAsTransactions } from '../services/csvImport';
import { parseCsv } from '../utils/csv';

test('import continues on failures and reports failed count', async () => {
  const csv = `date,amount,description,category,account
2025-12-01,12.50,Coffee,Food,Cash
12/02/2025,-25.00,Groceries,Groceries,Card
1700000000000,1000,Salary,Income,Bank`;
  const rows = parseCsv(csv);

  // mock addTransaction that fails for the 2nd and 3rd rows
  let call = 0;
  const addTransaction = async (t: any) => {
    call += 1;
    if (call === 2 || call === 3) {
      throw new Error(`Simulated failure on call ${call}`);
    }
    return Promise.resolve('ok');
  };

  const result = await importRowsAsTransactions(rows, addTransaction, { maxAttempts: 1 });
  expect(result.success).toBe(1);
  expect(result.failed).toBe(2);
  expect(result.errors.length).toBe(2);
  expect(result.errors[0].rowIndex).toBe(1);
});

test('import retries and succeeds on second attempt', async () => {
  const csv = `date,amount,description,category,account
2025-12-01,12.50,Coffee,Food,Cash
12/02/2025,-25.00,Groceries,Groceries,Card`;
  const rows = parseCsv(csv);

  // mock that fails once for the 2nd row then succeeds
  const callState: Record<number, number> = {};
  const addTransaction = async (t: any) => {
    // use amount as key to vary behavior
    const key = t.amount;
    callState[key] = (callState[key] || 0) + 1;
    if (key === 25 && callState[key] === 1) {
      throw new Error('Transient error');
    }
    return Promise.resolve('ok');
  };

  const result = await importRowsAsTransactions(rows, addTransaction, { maxAttempts: 3 });
  expect(result.success).toBe(2);
  expect(result.failed).toBe(0);
});
