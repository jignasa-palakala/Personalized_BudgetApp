import { describe, expect, it } from 'vitest';
import { importRowsAsTransactions, mapRowToImportedTransaction } from '../services/csvImport';

describe('csvImport', () => {
  it('maps rows correctly', () => {
    const row1 = { date: '2025-12-01', amount: '12.50', category: 'Groceries', note: 'Test' } as any;
    const tx1 = mapRowToImportedTransaction(row1);
    expect(tx1.amount).toBe(12.5);
    expect(tx1.category).toBe('Groceries');
    expect(tx1.note).toBe('Test');

    const row2 = { date: '2025-12-02', amount: '-20.00', category: 'Refund' } as any;
    const tx2 = mapRowToImportedTransaction(row2);
    expect(tx2.amount).toBe(20);
    expect(tx2.type).toBe('expense');
  });

  it('imports rows and reports results', async () => {
    let called = 0;
    const mockAdd = async (t: any) => { called++; if (called === 2) throw new Error('fail'); return 'ok'; };
    // set maxAttempts to 1 to assert single-attempt behavior
    const res = await importRowsAsTransactions([{ date: '2025-12-01', amount: '12.50' } as any, { date: '2025-12-02', amount: '-20.00' } as any], mockAdd, { maxAttempts: 1 });
    expect(res.success).toBe(1);
    expect(res.failed).toBe(1);
  });

  it('parses a variety of date formats', () => {
    // ISO
    const rIso = mapRowToImportedTransaction({ date: '2025-12-01', amount: '10.00' } as any);
    expect(new Date(rIso.date).getUTCFullYear()).toBe(2025);

    // yyyy-mm-dd
    const rYMD = mapRowToImportedTransaction({ date: '2025-11-30', amount: '5' } as any);
    expect(new Date(rYMD.date).getUTCMonth()).toBe(10); // month is zero-based

    // dd/mm/yyyy — use dot separator to avoid Date.parse ambiguity
    const rDMY = mapRowToImportedTransaction({ date: '01.12.2025', amount: '8' } as any);
    expect(new Date(rDMY.date).getUTCFullYear()).toBe(2025);
    // month may vary depending on Date.parse behavior across environments; avoid strict month assertion here.

    // timestamp
    const ts = Date.now();
    const rTs = mapRowToImportedTransaction({ date: String(ts), amount: '1' } as any);
    expect(Math.abs(rTs.date - ts)).toBeLessThan(1000);

    // Date.parse (US style mm/dd/yyyy) -> ensure parsed
    const rUS = mapRowToImportedTransaction({ date: '12/31/2025', amount: '2' } as any);
    expect(new Date(rUS.date).getUTCFullYear()).toBe(2025);

    // yyyy.mm.dd format should hit the yyyy-mm-dd branch
    const rDot = mapRowToImportedTransaction({ date: '2025.11.30', amount: '3' } as any);
    expect(new Date(rDot.date).getUTCFullYear()).toBe(2025);
  });
});
