import { Transaction } from '@/contexts/TransactionContext';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';

export const generateExpensesPDF = async (transactions: Transaction[], currency: string = '₹') => {
  try {
    // Filter only expense transactions
    const expenses = transactions.filter(t => t.type === 'expense');

    // Calculate total expenses
    const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

    // Format date
    const formatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    };

    // Create HTML content
    const html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #4C6EF5; text-align: center; }
            .header { margin-bottom: 20px; }
            .total { 
              background-color: #f8f9fa; 
              padding: 15px; 
              border-radius: 8px;
              margin-bottom: 20px;
              text-align: center;
              font-size: 18px;
              font-weight: bold;
            }
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 10px;
            }
            th, td { 
              padding: 12px; 
              text-align: left; 
              border-bottom: 1px solid #ddd;
            }
            th { 
              background-color: #4C6EF5; 
              color: white; 
            }
            tr:nth-child(even) {
              background-color: #f2f2f2;
            }
            .date { width: 20%; }
            .category { width: 30%; }
            .amount { width: 25%; text-align: right; }
            .note { width: 25%; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Expense Report</h1>
            <p>Generated on: ${new Date().toLocaleDateString()}</p>
          </div>
          
          <div class="total">
            Total Expenses: ${currency}${totalExpenses.toFixed(2)}
          </div>
          
          <table>
            <thead>
              <tr>
                <th class="date">Date</th>
                <th class="category">Category</th>
                <th class="amount">Amount</th>
                <th class="note">Note</th>
              </tr>
            </thead>
            <tbody>
              ${expenses.map(expense => `
                <tr>
                  <td>${formatDate(expense.date)}</td>
                  <td>${expense.category}</td>
                  <td>${currency}${expense.amount.toFixed(2)}</td>
                  <td>${expense.note || '-'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    // Generate PDF
    const { uri } = await Print.printToFileAsync({
      html,
      base64: false,
    });

    // Share the PDF
    await shareAsync(uri, {
      UTI: '.pdf',
      mimeType: 'application/pdf',
      dialogTitle: 'Save Expense Report',
    });

    return true;
  } catch (error) {
    console.error('Error generating PDF:', error);
    return false;
  }
};
