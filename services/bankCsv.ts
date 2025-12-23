import { CsvRow } from '../utils/csv';

// Heuristics / mappers for common bank CSV formats
// Returns an array of CsvRow with normalized keys: date, amount, description, account, category

export function normalizeBankRow(raw: CsvRow): CsvRow {
  const keys = Object.keys(raw);
  const find = (candidates: string[]) => {
    for (const k of keys) {
      const low = k.toLowerCase();
      for (const cand of candidates) {
        if (low.includes(cand)) return raw[k];
      }
    }
    return null;
  };

  const date = find(['date', 'transaction_date', 'posted', 'posted date']) || find(['timestamp']);
  const amount = find(['amount', 'amt', 'credit', 'debit', 'value']) || null;
  const desc = find(['description', 'details', 'memo', 'narrative']) || find(['payee', 'counterparty']) || null;
  const account = find(['account', 'acct', 'account number']) || null;

  // Basic normalization for amount: bank csvs sometimes separate debit/credit columns
  let amtStr = amount as string | null;
  if (!amtStr) {
    const credit = find(['credit']);
    const debit = find(['debit']);
    if (credit) amtStr = String(credit);
    if (debit) amtStr = '-' + String(debit);
  }

  return {
    date: String(date || ''),
    amount: String(amtStr || ''),
    description: String(desc || ''),
    account: String(account || 'bank'),
  };
}

export function mapBankCsvRows(rows: CsvRow[]): CsvRow[] {
  return rows.map(r => normalizeBankRow(r));
}
