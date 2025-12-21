import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTransactions } from '../contexts/TransactionContext';

/* ================= CATEGORY CONFIG ================= */

const CATEGORY_CONFIG: Record<
  string,
  { budget: number; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  food: { budget: 2000, icon: 'restaurant', color: '#F6C453' },
  shopping: { budget: 1500, icon: 'cart', color: '#EF4444' },
  rent: { budget: 3000, icon: 'home', color: '#22C55E' },
  healthcare: { budget: 500, icon: 'medkit', color: '#3B82F6' },
  travel: { budget: 1200, icon: 'airplane', color: '#38BDF8' },
  personal: { budget: 800, icon: 'person', color: '#EC4899' },
  education: { budget: 1000, icon: 'school', color: '#8B5CF6' },
  entertainment: { budget: 700, icon: 'game-controller', color: '#F97316' },
  utilities: { budget: 900, icon: 'flash', color: '#14B8A6' },
  others: { budget: 500, icon: 'cube', color: '#9CA3AF' },
};

/* ================= DASHBOARD ================= */

export default function Dashboard() {
  const router = useRouter();
  const { transactions } = useTransactions();

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());

  const monthName = new Date(year, month).toLocaleString('default', {
    month: 'long',
  });

  const goPrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(y => y - 1);
    } else setMonth(m => m - 1);
  };

  const goNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(y => y + 1);
    } else setMonth(m => m + 1);
  };

  const monthly = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });

  let income = 0;
  let expense = 0;
  const categoryTotals: Record<string, number> = {};

  monthly.forEach(t => {
    const category = t.category.toLowerCase();

    if (t.type === 'Income') {
      income += t.amount;
    }

    if (t.type === 'Expense') {
      expense += t.amount;
      categoryTotals[category] =
        (categoryTotals[category] || 0) + t.amount;
    }
  });

  const balance = income - expense;
  const leftPercent = income > 0 ? balance / income : 0;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.heroText}>Dashboard</Text>

        {/* MONTH SELECTOR */}
        <View style={styles.monthCard}>
          <TouchableOpacity onPress={goPrevMonth}>
            <Ionicons name="chevron-back" size={22} />
          </TouchableOpacity>

          <View style={{ alignItems: 'center' }}>
            <Text style={styles.month}>{monthName}</Text>
            <Text style={styles.range}>{year}</Text>
          </View>

          <TouchableOpacity onPress={goNextMonth}>
            <Ionicons name="chevron-forward" size={22} />
          </TouchableOpacity>
        </View>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <Text style={styles.wallet}>Default</Text>
          <Text style={styles.balance}>₹ {balance.toFixed(2)}</Text>

          <View style={styles.row}>
            <View>
              <Text>Expense</Text>
              <Text style={styles.expense}>₹ {expense.toFixed(2)}</Text>
            </View>
            <View>
              <Text>Income</Text>
              <Text style={styles.income}>₹ {income.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* LEFT TO SPEND */}
        <View style={styles.leftCard}>
          <Text style={styles.leftTitle}>Left to Spend</Text>
          <View style={styles.progressBg}>
            <View
              style={[
                styles.progressFill,
                { width: `${leftPercent * 100}%` },
              ]}
            />
          </View>
        </View>

        {/* ALL CATEGORIES */}
        {Object.entries(CATEGORY_CONFIG).map(([cat, meta]) => {
          const spent = categoryTotals[cat] || 0;
          const pct = meta.budget > 0 ? spent / meta.budget : 0;

          return (
            <View key={cat} style={styles.expenseRow}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: meta.color },
                ]}
              >
                <Ionicons name={meta.icon} size={16} color="#fff" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.catName}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </Text>
                <View style={styles.catBarBg}>
                  <View
                    style={[
                      styles.catBarFill,
                      { width: `${pct * 100}%` },
                    ]}
                  />
                </View>
              </View>

              <Text>₹ {spent.toFixed(2)}</Text>
            </View>
          );
        })}
      </ScrollView>

      {/* BOTTOM NAV — ROUTING ONLY (NO UI CHANGE) */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.push('/')}
        >
          <Ionicons name="home" size={22} />
          <Text>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.push('/charts')}
        >
          <Ionicons name="pie-chart-outline" size={22} />
          <Text>Charts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.push('/analytics')}
        >
          <Ionicons name="stats-chart-outline" size={22} />
          <Text>Analytics</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#6F6AB3' },
  container: { padding: 16 },

  heroText: { color: '#fff', fontSize: 22, fontWeight: '600', marginBottom: 16 },

  monthCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  month: { fontSize: 16, fontWeight: '600' },
  range: { fontSize: 12, color: '#6B7280' },

  balanceCard: {
    backgroundColor: '#5B56A6',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },

  wallet: { color: '#E0E7FF', fontSize: 12 },
  balance: { color: '#fff', fontSize: 26, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },

  expense: { color: '#FCA5A5' },
  income: { color: '#BBF7D0' },

  leftCard: {
    backgroundColor: '#EEF2D9',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
  },

  leftTitle: { fontWeight: '600' },
  progressBg: { height: 8, backgroundColor: '#fff', borderRadius: 4, marginTop: 6 },
  progressFill: { height: 8, backgroundColor: '#7CCF9A', borderRadius: 4 },

  expenseRow: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
    alignItems: 'center',
  },

  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },

  catName: { fontWeight: '600' },
  catBarBg: { height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, marginTop: 6 },
  catBarFill: { height: 6, backgroundColor: '#7CCF9A', borderRadius: 3 },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  navBtn: { alignItems: 'center' },
});
