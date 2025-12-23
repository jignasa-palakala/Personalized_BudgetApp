import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '../utils/csv';

describe('csv utils', () => {
  it('parses csv and preserves values', () => {
    const csv = `date,amount,category\n2025-01-01,10.50,Groceries\n2025-01-02,5,Transport`;
    const rows = parseCsv(csv);
    expect(rows.length).toBe(2);
    expect(rows[0]['date']).toBe('2025-01-01');
    expect(rows[0]['amount']).toBe('10.50');
  });

  it('round trips toCsv -> parseCsv', () => {
    const csv = `date,amount,category\n2025-01-01,10.50,Groceries\n2025-01-02,5,Transport`;
    const rows = parseCsv(csv);
    const back = toCsv(rows);
    const rows2 = parseCsv(back);
    expect(rows2.length).toBe(rows.length);
    expect(Object.keys(rows2[0]).length).toBe(Object.keys(rows[0]).length);
  });

  it('quotes fields with commas, quotes and newlines', () => {
    const rows = [
      { name: 'Alice, Jr', note: 'Line1\nLine2', comment: 'She said "Hi"' },
    ];
    const csv = toCsv(rows as any);
    const parsed = parseCsv(csv);
    expect(parsed[0]['name']).toBe('Alice, Jr');
    expect(parsed[0]['note']).toBe('Line1\nLine2');
    expect(parsed[0]['comment']).toBe('She said "Hi"');
  });
});
