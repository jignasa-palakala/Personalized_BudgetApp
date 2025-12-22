import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import {
    VictoryAxis,
    VictoryBar,
    VictoryChart,
    VictoryLine,
    VictoryTheme,
} from 'victory-native';
import { useTransactions } from '../../contexts/TransactionContext';

/* ================= HELPERS ================= */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Analytics() {
  const router = useRouter();
  const { transactions } = useTransactions();

  /* ================= EXPENSE vs INCOME ================= */

  const expenseIncomeData = useMemo(() => {
    const data = MONTHS.map((m, idx) => {
      let income = 0;
      let expense = 0;

      transactions.forEach(t => {
        const d = new Date(t.date);
        if (d.getMonth() === idx) {
          if (t.type === 'Income') income += t.amount;
          if (t.type === 'Expense') expense += t.amount;
        }
      });

      return { month: m, income, expense };
    });

    return data;
  }, [transactions]);

  /* ================= BUDGET vs ACTUAL ================= */

  const budgetVsActual = useMemo(() => {
    let cumulativeActual = 0;

    return MONTHS.map((m, idx) => {
      transactions.forEach(t => {
        const d = new Date(t.date);
        if (d.getMonth() === idx && t.type === 'Expense') {
          cumulativeActual += t.amount;
        }
      });

      return {
        month: m,
        budget: 4500,
        actual: cumulativeActual,
      };
    });
  }, [transactions]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* HEADER */}
      <View style={styles.header}>
        <Ionicons
          name="arrow-back"
          size={22}
          onPress={() => router.back()}
        />
        <Text style={styles.headerTitle}>Analytics</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* HERO */}
      <Text style={styles.hero}>
        Gain insights into{'\n'}your spending habits
      </Text>

      {/* ================= EXPENSE vs INCOME ================= */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Expense vs Income</Text>

        <VictoryChart
          theme={VictoryTheme.material}
          domainPadding={20}
          height={240}
        >
          <VictoryAxis />
          <VictoryAxis dependentAxis />

          <VictoryBar
            data={expenseIncomeData}
            x="month"
            y="expense"
            barWidth={10}
            style={{ data: { fill: '#F472B6' } }}
          />

          <VictoryBar
            data={expenseIncomeData}
            x="month"
            y="income"
            barWidth={10}
            style={{ data: { fill: '#86EFAC' } }}
          />
        </VictoryChart>
      </View>

      {/* ================= BUDGET vs ACTUAL ================= */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Budget vs Actual</Text>

        <VictoryChart
          theme={VictoryTheme.material}
          height={240}
        >
          <VictoryAxis />
          <VictoryAxis dependentAxis />

          <VictoryLine
            data={budgetVsActual}
            x="month"
            y="budget"
            style={{
              data: { stroke: '#86EFAC', strokeWidth: 3 },
            }}
          />

          <VictoryLine
            data={budgetVsActual}
            x="month"
            y="actual"
            style={{
              data: { stroke: '#F472B6', strokeWidth: 3 },
            }}
          />
        </VictoryChart>
      </View>
    </ScrollView>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EAF7E2',
    padding: 16,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
  },

  hero: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },

  card: {
    backgroundColor: '#E0F2F1',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },

  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
});
