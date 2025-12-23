import { mapBankCsvRows } from '../services/bankCsv';

describe('bankCsv mapper', () => {
  it('maps simple header names', () => {
    const rows = [{ Date: '2025-12-01', Amount: '12.00', Description: 'Coffee' } as any];
    const mapped = mapBankCsvRows(rows);
    expect(mapped[0].date).toBe('2025-12-01');
    expect(mapped[0].amount).toBe('12.00');
    expect(mapped[0].description).toBe('Coffee');
  });

  it('handles credit/debit split columns', () => {
    const rows = [{ Date: '2025-12-02', Credit: '100.00', Debit: '' } as any];
    const mapped = mapBankCsvRows(rows);
    expect(mapped[0].amount).toBe('100.00');

    const rows2 = [{ Date: '2025-12-03', Credit: '', Debit: '50.00' } as any];
    const mapped2 = mapBankCsvRows(rows2);
    expect(mapped2[0].amount).toBe('-50.00');
  });
});