import { Transaction } from '../contexts/TransactionContext';
import { CsvRow } from '../utils/csv';

export type ImportedTransaction = Omit<Transaction, 'id'>;

function parseDate(value: string | null): number {
  if (!value) return Date.now();
  // numeric timestamp
  const num = Number(value);
  if (!Number.isNaN(num) && num > 1000) return num;

  // try ISO / Date.parse
  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return parsed;

  // Try common dd/mm/yyyy or mm/dd/yyyy formats
  const parts = value.split(/[-\/\.]/).map(p => p.trim());
  if (parts.length === 3) {
    // try yyyy-mm-dd
    if (parts[0].length === 4) {
      const d = new Date(`${parts[0]}-${parts[1]}-${parts[2]}`);
      if (!Number.isNaN(d.getTime())) return d.getTime();
    }
    // try dd/mm/yyyy
    const dd = Number(parts[0]);
    const mm = Number(parts[1]) - 1;
    const yy = Number(parts[2]);
    const d = new Date(yy < 1000 ? 2000 + yy : yy, mm, dd);
    if (!Number.isNaN(d.getTime())) return d.getTime();
  }

  return Date.now();
}

function parseAmount(value: string | null): { amount: number; inferredType: 'expense' | 'income' } {
  if (!value) return { amount: 0, inferredType: 'expense' };
  // remove currency symbols and commas
  const cleaned = String(value).replace(/[^0-9.-]+/g, '');
  const n = parseFloat(cleaned || '0');
  if (Number.isNaN(n)) return { amount: 0, inferredType: 'expense' };
  if (n < 0) return { amount: Math.abs(n), inferredType: 'expense' };
  return { amount: n, inferredType: 'expense' };
}

export function mapRowToImportedTransaction(row: CsvRow): ImportedTransaction {
  // normalize keys to lower-case for searching
  const keys = Object.keys(row);
  const find = (names: string[]) => {
    for (const n of names) {
      const idx = keys.findIndex(k => k.toLowerCase().includes(n.toLowerCase()));
      if (idx !== -1) return row[keys[idx]];
    }
    return null;
  };

  // Expanded field name detection for any CSV format
  const dateRaw = find(['date', 'transaction_date', 'timestamp', 'time', 'created', 'posted', 'dt', 'day']);
  const amountRaw = find(['amount', 'transaction_amount', 'value', 'amt', 'sum', 'total', 'price', 'cost', 'debit', 'credit', 'debit_amount', 'credit_amount']);
  const categoryRaw = find(['category', 'cat', 'type', 'classification', 'group', 'label']);
  const noteRaw = find(['note', 'description', 'memo', 'details', 'remarks', 'comment', 'narration', 'particulars']);
  const accountRaw = find(['account', 'acct', 'from', 'to', 'source', 'destination', 'wallet', 'card', 'bank']);
  const typeRaw = find(['type', 'transaction_type', 'txn_type', 'kind', 'class']);

  const { amount, inferredType } = parseAmount(amountRaw as string | null);
  const tType: 'expense' | 'income' | 'transfer' =
    (typeRaw && String(typeRaw).toLowerCase().includes('inc'))
      ? 'income'
      : (typeRaw && String(typeRaw).toLowerCase().includes('trans'))
      ? 'transfer'
      : inferredType;

  const date = parseDate(String(dateRaw || ''));

  return {
    type: tType,
    amount,
    category: String(categoryRaw || 'others'),
    account: String(accountRaw || 'cash'),
    date,
    note: String(noteRaw || ''),
  };
}

export async function importRowsAsTransactions(
  rows: CsvRow[],
  addTransaction: (t: ImportedTransaction) => Promise<string>,
  opts: { maxAttempts?: number } = {}
) {
  const maxAttempts = opts.maxAttempts ?? 3;
  const results: { success: number; failed: number; errors: any[] } = { success: 0, failed: 0, errors: [] };

  async function attemptAdd(tx: ImportedTransaction, row: CsvRow, rowIndex: number) {
    let attempt = 0;
    while (attempt < maxAttempts) {
      attempt += 1;
      try {
        await addTransaction(tx as ImportedTransaction);
        return { ok: true };
      } catch (err: any) {
        // capture detailed error info
        const message = err?.message ?? String(err);
        console.warn(`Import attempt failed for row ${rowIndex} (attempt ${attempt}/${maxAttempts}):`, message);
        if (attempt >= maxAttempts) {
          return { ok: false, error: { rowIndex, row, message } };
        }
        // small delay between attempts (non-blocking, very short)
        await new Promise((r) => setTimeout(r, 50));
      }
    }
    return { ok: false, error: { rowIndex, row, message: 'unknown' } };
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const tx = mapRowToImportedTransaction(row);
    const res = await attemptAdd(tx, row, i);
    if (res.ok) {
      results.success += 1;
    } else {
      results.failed += 1;
      results.errors.push(res.error);
    }
  }

  return results;
}
