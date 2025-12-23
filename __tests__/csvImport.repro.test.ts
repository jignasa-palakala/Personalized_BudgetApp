import { importRowsAsTransactions, mapRowToImportedTransaction } from '../services/csvImport';
import { parseCsv } from '../utils/csv';

test('reproduce user CSV import issue', async () => {
  const csv = `date,amount,description,category,account,type
2025-12-01,12.50,Coffee,Food,Cash,expense
12/02/2025,-25.00,"Grocery store",Groceries,Card,expense
1700000000000,1000,Salary,Income,Bank,income`;

  const rows = parseCsv(csv);
  console.log('parsed rows:', rows);
  expect(rows.length).toBe(3);

  const mapped = rows.map(mapRowToImportedTransaction);
  console.log('mapped txs:', mapped);

  expect(mapped[0].amount).toBeCloseTo(12.5);
  expect(mapped[1].category).toBe('Groceries');
  expect(mapped[2].type).toBe('income');

  // Mock addTransaction that logs and resolves, simulate Firestore
  const calls: any[] = [];
  const addTransaction = async (t: any) => {
    calls.push(t);
    return Promise.resolve('ok');
  };

  const result = await importRowsAsTransactions(rows, addTransaction);
  console.log('import result', result);
  expect(result.success).toBe(3);
  expect(result.failed).toBe(0);
  expect(calls.length).toBe(3);
});
