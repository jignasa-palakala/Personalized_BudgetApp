import React, { createContext, ReactNode, useContext, useState } from 'react';
import { CsvRow, parseCsv } from '../utils/csv';

type ImportContextValue = {
  importedRows: CsvRow[];
  importFromCsvString: (csv: string) => void;
  clear: () => void;
};

const ImportContext = createContext<ImportContextValue | undefined>(undefined);

export function ImportProvider({ children }: { children: ReactNode }) {
  const [importedRows, setImportedRows] = useState<CsvRow[]>([]);

  function importFromCsvString(csv: string) {
    const rows = parseCsv(csv);
    setImportedRows(rows);
  }

  function clear() {
    setImportedRows([]);
  }

  return (
    <ImportContext.Provider value={{ importedRows, importFromCsvString, clear }}>
      {children}
    </ImportContext.Provider>
  );
}

export function useImport() {
  const ctx = useContext(ImportContext);
  if (!ctx) throw new Error('useImport must be used within ImportProvider');
  return ctx;
}
