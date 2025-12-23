import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';
import { Transaction } from '../contexts/TransactionContext';

// Register font if needed (optional)
// Font.register({
//   family: 'Roboto',
//   src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf',
// });

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    lineHeight: 1.5,
  },
  header: {
    marginBottom: 20,
    textAlign: 'center',
  },
  title: {
    fontSize: 20,
    marginBottom: 10,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
    color: '#666',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    marginBottom: 10,
    fontWeight: 'bold',
    borderBottom: '1 solid #eee',
    paddingBottom: 5,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryItem: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f5f5f5',
    marginRight: 10,
    borderRadius: 4,
  },
  summaryItemLast: {
    marginRight: 0,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: 10,
  },
  tableHeader: {
    backgroundColor: '#f5f5f5',
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    padding: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    padding: 8,
  },
  tableCol: {
    flex: 1,
  },
  tableHeaderText: {
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    color: '#999',
    fontSize: 10,
  },
});

interface TransactionReportProps {
  transactions: Transaction[];
  month: number;
  year: number;
  income: number;
  expenses: number;
  balance: number;
}

const TransactionReport: React.FC<TransactionReportProps> = ({
  transactions,
  month,
  year,
  income,
  expenses,
  balance,
}) => {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthName = monthNames[month];
  
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Transaction Report</Text>
          <Text style={styles.subtitle}>
            {monthName} {year}
          </Text>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Income</Text>
            <Text style={[styles.summaryValue, { color: '#22C55E' }]}>
              ₹{income.toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Total Expenses</Text>
            <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
              ₹{expenses.toFixed(2)}
            </Text>
          </View>
          <View style={[styles.summaryItem, styles.summaryItemLast]}>
            <Text style={styles.summaryLabel}>Balance</Text>
            <Text 
              style={[
                styles.summaryValue, 
                { color: balance >= 0 ? '#22C55E' : '#EF4444' }
              ]}
            >
              ₹{Math.abs(balance).toFixed(2)} {balance < 0 ? '(Deficit)' : '(Surplus)'}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transaction Details</Text>
          <View style={styles.table}>
            {/* Table Header */}
            <View style={styles.tableHeader}>
              <View style={[styles.tableCol, { flex: 0.5 }]}>
                <Text style={styles.tableHeaderText}>#</Text>
              </View>
              <View style={[styles.tableCol, { flex: 1.5 }]}>
                <Text style={styles.tableHeaderText}>Date</Text>
              </View>
              <View style={[styles.tableCol, { flex: 2 }]}>
                <Text style={styles.tableHeaderText}>Category</Text>
              </View>
              <View style={[styles.tableCol, { flex: 1.5 }]}>
                <Text style={styles.tableHeaderText}>Type</Text>
              </View>
              <View style={[styles.tableCol, { flex: 1 }]}>
                <Text style={[styles.tableHeaderText, { textAlign: 'right' }]}>Amount</Text>
              </View>
            </View>
            
            {/* Table Rows */}
            {transactions.map((transaction, index) => (
              <View key={transaction.id} style={styles.tableRow}>
                <View style={[styles.tableCol, { flex: 0.5 }]}>
                  <Text>{index + 1}</Text>
                </View>
                <View style={[styles.tableCol, { flex: 1.5 }]}>
                  <Text>{formatDate(transaction.date)}</Text>
                </View>
                <View style={[styles.tableCol, { flex: 2 }]}>
                  <Text>{transaction.category}</Text>
                </View>
                <View style={[styles.tableCol, { flex: 1.5 }]}>
                  <Text style={{ textTransform: 'capitalize' }}>{transaction.type}</Text>
                </View>
                <View style={[styles.tableCol, { flex: 1 }]}>
                  <Text 
                    style={[{
                      textAlign: 'right',
                      color: transaction.type.toLowerCase() === 'income' ? '#22C55E' : '#EF4444'
                    }]}
                  >
                    {transaction.type.toLowerCase() === 'income' ? '+' : '-'}₹{Math.abs(Number(transaction.amount)).toFixed(2)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <Text>Generated on {new Date().toLocaleString()}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default TransactionReport;
