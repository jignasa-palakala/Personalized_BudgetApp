import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';
import { Transaction } from '../contexts/TransactionContext';

// Type for export data
interface ExportData {
  metadata: {
    exportedAt: string;
    month: number;
    year: number;
    totalTransactions: number;
    totalAmount: number;
  };
  transactions: Transaction[];
}

export async function exportToJson(transactions: Transaction[], month: number, year: number): Promise<string> {
  const { filteredTransactions, totalAmount } = getFilteredTransactions(transactions, month, year);
  
  const exportData: ExportData = {
    metadata: {
      exportedAt: new Date().toISOString(),
      month,
      year,
      totalTransactions: filteredTransactions.length,
      totalAmount
    },
    transactions: filteredTransactions
  };

  return JSON.stringify(exportData, null, 2);
}

export async function copyToClipboard(jsonString: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(jsonString);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

// Helper function to get month name
function getMonthName(month: number): string {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return monthNames[month];
}

// Helper function to get filtered transactions
function getFilteredTransactions(transactions: Transaction[], month: number, year: number) {
  const filtered = transactions.filter(t => {
    try {
      const date = new Date(t.date);
      return date.getMonth() === month && date.getFullYear() === year;
    } catch (e) {
      console.warn('Invalid date in transaction:', t);
      return false;
    }
  });
  
  // Sort by date (newest first)
  filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  
  return {
    filteredTransactions: filtered,
    totalAmount: filtered.reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
  };
}

export async function downloadPdf(transactions: Transaction[], month: number, year: number): Promise<boolean> {
  try {
    const { filteredTransactions } = getFilteredTransactions(transactions, month, year);
    const monthName = getMonthName(month);
    
    // Calculate summary
    const summary = filteredTransactions.reduce(
      (acc: { income: number; expenses: number }, t) => {
        const amount = Number(t.amount) || 0;
        if (t.type === 'income') {
          acc.income += amount;
        } else if (t.type === 'expense') {
          acc.expenses += amount;
        }
        return acc;
      },
      { income: 0, expenses: 0 }
    );
    
    const balance = summary.income - summary.expenses;
    
    // Create HTML content for the PDF
    const html = `
      <html>
        <head>
          <meta charset="utf-8">
          <title>Transaction Report - ${monthName} ${year}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              padding: 20px; 
              color: #333;
              line-height: 1.6;
            }
            h1 { 
              color: #333; 
              text-align: center; 
              margin-bottom: 5px;
            }
            .date {
              text-align: center;
              color: #666;
              margin-bottom: 20px;
            }
            .summary { 
              background-color: #f8f9fa; 
              padding: 15px; 
              border-radius: 8px; 
              margin-bottom: 20px;
              border: 1px solid #e9ecef;
            }
            .summary-item { 
              display: flex; 
              justify-content: space-between; 
              margin-bottom: 8px;
              padding: 5px 0;
            }
            .summary-item:not(:last-child) {
              border-bottom: 1px solid #e9ecef;
            }
            .transaction { 
              border-bottom: 1px solid #e9ecef; 
              padding: 12px 0;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .transaction:last-child { border-bottom: none; }
            .amount { 
              text-align: right; 
              font-weight: 500;
            }
            .income { color: #22c55e; }
            .expense { color: #ef4444; }
            .date { 
              color: #6b7280; 
              font-size: 0.9em; 
              margin-top: 3px;
            }
            .header { 
              margin-bottom: 20px; 
              padding-bottom: 15px;
              border-bottom: 2px solid #f0f0f0;
            }
            .category {
              font-weight: 500;
              color: #1f2937;
            }
            .footer {
              margin-top: 30px; 
              text-align: center; 
              color: #6b7280; 
              font-size: 0.8em;
              padding-top: 15px;
              border-top: 1px solid #e5e7eb;
            }
            .balance {
              font-weight: bold;
              font-size: 1.1em;
              margin-top: 5px;
            }
            .positive { color: #22c55e; }
            .negative { color: #ef4444; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Transactions Report</h1>
            <div class="date">${monthName} ${year}</div>
          </div>
          
          <div class="summary">
            <h3 style="margin-top: 0; color: #374151;">Summary</h3>
            <div class="summary-item">
              <span>Total Income:</span>
              <span class="income">₹${summary.income.toFixed(2)}</span>
            </div>
            <div class="summary-item">
              <span>Total Expenses:</span>
              <span class="expense">-₹${summary.expenses.toFixed(2)}</span>
            </div>
            <div class="summary-item" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #dee2e6;">
              <span style="font-weight: bold;">Balance:</span>
              <span class="balance ${balance >= 0 ? 'positive' : 'negative'}">
                ${balance >= 0 ? '₹' + balance.toFixed(2) : '-₹' + Math.abs(balance).toFixed(2)}
              </span>
            </div>
          </div>
          
          <h3 style="color: #374151; margin-bottom: 10px;">
            Transactions (${filteredTransactions.length})
          </h3>
          ${filteredTransactions.length === 0 
            ? '<p style="color: #6b7280; font-style: italic;">No transactions found for this period.</p>'
            : filteredTransactions.map(t => {
                const isIncome = t.type.toLowerCase() === 'income';
                const amount = Number(t.amount) || 0;
                const date = new Date(t.date);
                const formattedDate = date.toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                });
                
                return `
                  <div class="transaction">
                    <div>
                      <div class="category">${t.category}</div>
                      <div class="date">
                        ${formattedDate} • ${t.note || 'No note'}
                      </div>
                    </div>
                    <div class="amount ${isIncome ? 'income' : 'expense'}">
                      ${isIncome ? '+' : '-'}₹${amount.toFixed(2)}
                    </div>
                  </div>
                `;
              }).join('')}
          
          <div class="footer">
            Generated on ${new Date().toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        </body>
      </html>
    `;

    // Generate PDF
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // Share the PDF
    if (Platform.OS === 'web') {
      // For web, create a download link
      const response = await fetch(uri);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transactions_${monthName.toLowerCase()}_${year}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } else {
      // For mobile, share the file
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Transactions',
        UTI: 'com.adobe.pdf',
      });
    }
    
    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    Alert.alert('Error', 'Failed to generate PDF. Please try again.');
    return false;
  }
}


export function getExportFilename(month: number, year: number, extension = 'json'): string {
  const monthName = new Date(year, month).toLocaleString('default', { month: 'short' });
  return `transactions_${monthName}_${year}.${extension}`.replace(/\s+/g, '_').toLowerCase();
}

// Alias for backward compatibility
export const getPdfFilename = (month: number, year: number) => getExportFilename(month, year, 'pdf');
