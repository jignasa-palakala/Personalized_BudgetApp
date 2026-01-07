import { StyleSheet, Text, View } from 'react-native';
import { VictoryPie } from 'victory';
import { useTransactions } from '../contexts/TransactionContext';

export default function PieChartUI() {
  const { transactions } = useTransactions();

  const totals: Record<string, number> = {};

  transactions.forEach(t => {
    if (t.type.toLowerCase() === 'expense') {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    }
  });

  const data = Object.entries(totals).map(([k, v]) => ({
    x: k,
    y: v,
  }));

  const totalExpense = Object.values(totals).reduce((a, b) => a + b, 0);

  if (data.length === 0) {
    return <Text style={{ color: '#fff' }}>No expense data</Text>;
  }

  return (
    <View>
      <Text style={styles.title}>Categories</Text>

      <View style={styles.card}>
        <View style={styles.chartWrap}>
          <VictoryPie
            data={data}
            innerRadius={70}
            padAngle={2}
            width={260}
            height={260}
            labels={() => ''}
          />

          <View style={styles.center}>
            <Text style={styles.centerLabel}>Expenses</Text>
            <Text style={styles.centerValue}>
              ₹ {totalExpense.toFixed(0)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  chartWrap: {
    position: 'relative',
    alignItems: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
  },
  centerLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  centerValue: {
    fontSize: 18,
    fontWeight: '700',
  },
});
