export type CsvRow = Record<string, string | number | null>;

export function parseCsv(csv: string, delimiter = ','): CsvRow[] {
  if (!csv) return [];

  const rowsRaw: string[][] = [];
  let cur = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    const next = csv[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        cur += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && ch === delimiter) {
      row.push(cur);
      cur = '';
      continue;
    }

    if (!inQuotes && ch === '\n') {
      row.push(cur);
      rowsRaw.push(row);
      row = [];
      cur = '';
      continue;
    }

    if (ch === '\r') continue; // ignore CR

    cur += ch;
  }

  // push last
  if (cur !== '' || row.length > 0) {
    row.push(cur);
    rowsRaw.push(row);
  }

  if (rowsRaw.length === 0) return [];

  const headers = rowsRaw[0].map(h => h.trim());
  const rows: CsvRow[] = [];

  for (let i = 1; i < rowsRaw.length; i++) {
    const cols = rowsRaw[i];
    const r: CsvRow = {};
    for (let j = 0; j < headers.length; j++) {
      const val = cols[j] !== undefined ? cols[j] : '';
      r[headers[j]] = val === '' ? null : val;
    }
    rows.push(r);
  }

  return rows;
}

export function toCsv(rows: CsvRow[], delimiter = ',') {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(delimiter)];
  for (const r of rows) {
    const line = headers.map(h => {
      const v = r[h];
      if (v === null || v === undefined) return '';
      const s = String(v);
      if (s.includes(delimiter) || s.includes('"') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    }).join(delimiter);
    lines.push(line);
  }
  return lines.join('\n');
}
