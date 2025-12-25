import { ImportedTransaction } from './csvImport';

// Helper function to determine category based on SMS content
function determineCategory(text: string, isCredit: boolean): string {
  const lowerText = text.toLowerCase();
  
  // Salary detection
  if (/salary|payroll|payslip|wage/i.test(lowerText)) {
    return 'salary';
  }
  
  // Common expense categories
  if (/food|restaurant|dining|zomato|swiggy/i.test(lowerText)) return 'food';
  if (/grocery|bigbasket|dmart|supermarket/i.test(lowerText)) return 'groceries';
  if (/rent|house|pg|room/i.test(lowerText)) return 'rent';
  if (/travel|uber|ola|flight|train|bus|metro/i.test(lowerText)) return 'travel';
  if (/medical|hospital|doctor|pharmacy/i.test(lowerText)) return 'healthcare';
  if (/shopping|amazon|flipkart|myntra|ajio/i.test(lowerText)) return 'shopping';
  
  // Default categories based on transaction type
  return isCredit ? 'other' : 'shopping';
}

const SMS_REGEXES = [
  // Format: "Received ₹5,000 from Dad. UPI Ref: 1234567890"
  {
    regex: /Received\s+₹?\s*([\d,]+(?:\.\d+)?)\s+from\s+([^\n.]+?)(?:\.|\s+UPI|$)/i,
    parse: (match: RegExpMatchArray): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const from = match[2].trim();
      const category = determineCategory(from, true);
      
      return {
        type: 'income',
        amount: amount,
        category: category,
        account: 'bank',
        note: `Received from ${from}`,
        date: Date.now(),
      };
    },
  },
  // Format: "Acct XX1234 credited with INR 25,000.00 on 25-DEC-2025 14:30 by a/c transfer"
  {
    regex: /Acct\s+\w+\s+credited\s+with\s+INR?\s*([\d,]+(?:\.\d+)?)\s+on\s+(\d{1,2}-[A-Z]{3}-\d{4})\s+\d{1,2}:\d{2}\s+(?:by\s+)?([^\n.]+)/i,
    parse: (match: RegExpMatchArray): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const date = new Date(match[2]);
      const method = match[3].trim();
      const category = determineCategory(method, true);
      
      return {
        type: 'income',
        amount: amount,
        category: category,
        account: 'bank',
        note: `Credit via ${method}`,
        date: date.getTime() || Date.now(),
      };
    },
  },
  // Format: "INR 10,000.00 credited to A/c No. XXXX1234 on 25-DEC-2025 at 14:30:22"
  {
    regex: /INR?\s*([\d,]+(?:\.\d+)?)\s+credited\s+to\s+[a-zA-Z0-9\s.]+\s+on\s+(\d{1,2}-[A-Z]{3}-\d{4})\s+at\s+\d{1,2}:\d{1,2}/i,
    parse: (match: RegExpMatchArray): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const date = new Date(match[2]);
      const category = determineCategory(match[0], true);
      
      return {
        type: 'income',
        amount: amount,
        category: category,
        account: 'bank',
        note: 'Bank credit',
        date: date.getTime() || Date.now(),
      };
    },
  },
  // Format: "Paid Rs.100.00 to MERCHANT on 01/01/23. Avl bal Rs.1000.00"
  {
    regex: /Paid\s+Rs\.?\s*([\d,]+(?:\.\d+)?)\s+to\s+([^\n]+?)\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
    parse: (match: RegExpMatchArray): ImportedTransaction => ({
      type: 'expense',
      amount: parseFloat(match[1].replace(/,/g, '')),
      category: 'shopping',
      account: 'bank',
      note: `Payment to ${match[2].trim()}`,
      date: new Date(match[3]).getTime() || Date.now(),
    }),
  },
  // Format: "You've received Rs.1000.00 from SENDER on 01/01/23"
  {
    regex: /received\s+Rs\.?\s*([\d,]+(?:\.\d+)?)\s+from\s+([^\n]+?)\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
    parse: (match: RegExpMatchArray): ImportedTransaction => ({
      type: 'income',
      amount: parseFloat(match[1].replace(/,/g, '')),
      category: 'other',
      account: 'bank',
      note: `Received from ${match[2].trim()}`,
      date: new Date(match[3]).getTime() || Date.now(),
    }),
  },
];

export function parseSmsToTransactions(smsText: string): ImportedTransaction[] {
  const transactions: ImportedTransaction[] = [];
  const lines = smsText.split('\n');

  for (const line of lines) {
    if (!line.trim()) continue;

    for (const { regex, parse } of SMS_REGEXES) {
      const match = line.match(regex);
      if (match) {
        try {
          transactions.push(parse(match));
          break; // Move to next line after successful match
        } catch (e) {
          console.warn('Failed to parse SMS line:', line, e);
        }
      }
    }
  }

  return transactions;
}

export function smsToCsv(smsText: string): string {
  const transactions = parseSmsToTransactions(smsText);
  if (transactions.length === 0) return '';

  // Convert transactions to CSV format
  const headers = ['date', 'amount', 'type', 'category', 'account', 'note'];
  const csvRows = [
    headers.join(','),
    ...transactions.map(tx => 
      headers.map(field => {
        const value = tx[field as keyof ImportedTransaction];
        return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : String(value);
      }).join(',')
    )
  ];

  return csvRows.join('\n');
}
