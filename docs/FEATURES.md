Hidden feature routes and how to access them

- CSV Import (hidden): `/features/import`
  - This route is intentionally not linked from the main UI while in development.
  - Paste CSV data (first row must be headers) into the textarea and click 'Parse CSV' to preview parsed rows.
  - Use the **Import** button to convert parsed rows to app transactions (this calls the existing `addTransaction` flow and writes to the user's Firestore).

- Bank CSV Import: `/features/bank-import`
  - Paste a bank CSV and click 'Parse CSV' to preview normalized rows (date, amount, description, account).
  - Click Import to convert previewed rows into app transactions.
  - Bank CSV mapping heuristics are in `services/bankCsv.ts` and can be extended for specific bank formats.

- Import Hub (visible): `Import` tab in the bottom navigation
  - Provides quick access to CSV Import, Bank CSV Import, and Receipts (OCR) features.Notes:
- I did not modify any existing UI files. All changes are additive: new utils, context, and a hidden page.
- To enable or link features into the main UI later, add a navigation link from your desired screen.
