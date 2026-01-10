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
  // Generic amount patterns - more flexible
  {
    regex: /(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)\s*(?:credited|received|debited|paid|charged|spent|deducted)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const isCredit = /credited|received/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'bank',
        note: line.substring(0, 100) + (line.length > 100 ? '...' : ''),
        date: Date.now(),
      };
    },
  },
  // UPI transaction patterns
  {
    regex: /(?:UPI|upi)\s*(?:ref|reference|txn|transaction)?\s*(?:no|num|number)?[:\s]*([A-Z0-9]+).*?(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[2].replace(/,/g, ''));
      const isCredit = /credited|received|from/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'upi',
        note: `UPI Transaction: ${line.substring(0, 80)}...`,
        date: Date.now(),
      };
    },
  },
  // Card transaction patterns
  {
    regex: /(?:card|debit|credit)\s*(?:no|num|number)?[:\s]*([A-Z0-9]+).*?(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[2].replace(/,/g, ''));
      const isCredit = /credited|received|refund/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'card',
        note: `Card Transaction: ${line.substring(0, 80)}...`,
        date: Date.now(),
      };
    },
  },
  // Net banking patterns
  {
    regex: /(?:netbanking|net banking|online banking|internet banking).*?(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const isCredit = /credited|received|deposit/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'netbanking',
        note: `Net Banking: ${line.substring(0, 80)}...`,
        date: Date.now(),
      };
    },
  },
  // ATM transaction patterns
  {
    regex: /(?:ATM|atm)\s*(?:withdrawal|withdraw|debit).*?(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      
      return {
        type: 'expense',
        amount: amount,
        category: 'cash',
        account: 'atm',
        note: `ATM Withdrawal: ${line.substring(0, 80)}...`,
        date: Date.now(),
      };
    },
  },
  // Generic balance update patterns
  {
    regex: /(?:balance|bal|available balance|avl bal).*?(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const isCredit = /credited|received|added|increased/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'bank',
        note: `Balance Update: ${line.substring(0, 80)}...`,
        date: Date.now(),
      };
    },
  },
  // Fallback: Any line with amount and currency
  {
    regex: /(?:₹|INR|Rs\.?|Rs)?\s*([\d,]+(?:\.\d{2})?)/i,
    parse: (match: RegExpMatchArray, line: string): ImportedTransaction => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      const isCredit = /credited|received|refund|deposit|added/i.test(line);
      const category = determineCategory(line, isCredit);
      
      return {
        type: isCredit ? 'income' : 'expense',
        amount: amount,
        category: category,
        account: 'bank',
        note: line.substring(0, 100) + (line.length > 100 ? '...' : ''),
        date: Date.now(),
      };
    },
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
          transactions.push(parse(match, line));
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
