import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTransactions } from '../contexts/TransactionContext';
import { computeMonthlyStats } from '../utils/dashboardUtils';

/* ================= CATEGORY CONFIG ================= */

const CATEGORY_CONFIG: Record<
  string,
  { budget: number; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  food: { budget: 2000, icon: 'restaurant', color: '#F6C453' },
  groceries: { budget: 800, icon: 'basket', color: '#FDE68A' },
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
  const { transactions, addTransaction, refreshTransactions, deleteTransaction } = useTransactions();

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

  // Compute monthly statistics (income, expense, and per-category totals)
  // Move logic into a helper so we can unit test it and avoid type-casing bugs.
  const { income, expense, categoryTotals } = computeMonthlyStats(transactions, month, year);

  const balance = income - expense;
  const leftPercent = income > 0 ? balance / income : 0;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.heroText}>Dashboard</Text>

        {/* QUICK ACTIONS */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'center' }}>
          <TouchableOpacity
            onPress={async () => {
              try {
                // use lowercase category (consistent with CATEGORY_CONFIG keys)
                const tx = { type: 'expense', amount: 50, category: 'groceries', account: 'cash', date: Date.now(), note: 'Quick add: Groceries' } as any;
                await addTransaction(tx);
                // fetch the latest transactions to reflect DB state immediately
                try { await refreshTransactions(); } catch (e) { console.warn('refresh after add failed', e); }
                Alert.alert('Added', '₹50 Groceries added');
              } catch (err) {
                console.error('Quick add error', err);
                Alert.alert('Error', String(err));
              }
            }}
            style={{ backgroundColor: '#fff', padding: 10, borderRadius: 8 }}
          >
            <Text style={{ fontWeight: '600' }}>Add Groceries ₹50</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              try {
                if (expense <= 0) {
                  Alert.alert('Nothing to reset', 'Current expense is already zero.');
                  return;
                }

                // Summary: count and total
                const monthLabel = `${monthName} ${year}`;
                const confirmMsg = `This will PERMANENTLY DELETE all expense transactions for ${monthLabel} (total: ₹${expense.toFixed(2)}). This action cannot be undone unless you choose Undo immediately after deletion. Do you want to proceed?`;

                Alert.alert(
                  'Delete expenses',
                  confirmMsg,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Confirm',
                      onPress: async () => {
                        try {
                          const { deletedCount, totalAmount, backupKey } = await deleteExpensesForMonth(month, year);

                          // Offer Undo option (will read backup from AsyncStorage)
                          Alert.alert('Deletion complete', `Deleted ${deletedCount} transactions (₹${totalAmount.toFixed(2)}). Backup stored in local storage key: ${backupKey}`, [
                            { text: 'OK' },
                            { text: 'Undo', onPress: async () => {
                              try {
                                await undoLastDeletion();
                                await refreshTransactions();
                                Alert.alert('Undo complete', 'Deleted transactions have been restored');
                              } catch (err) {
                                console.error('Undo failed', err);
                                Alert.alert('Undo failed', String(err));
                              }
                            } }
                          ]);

                          // refresh the list to reflect deletions
                          try { await refreshTransactions(); } catch (e) { console.warn('refresh after delete failed', e); }
                        } catch (e) {
                          console.error('delete expenses failed', e);
                          Alert.alert('Delete failed', String(e));
                        }
                      }
                    }
                  ]
                );
              } catch (err) {
                console.error('Reset quick add error', err);
                Alert.alert('Error', String(err));
              }
            }}
            style={{ backgroundColor: '#fff', padding: 10, borderRadius: 8 }}
          >
            <Text>Delete all expenses this month</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              try {
                await refreshTransactions();
                Alert.alert('Refreshed', 'Transactions refreshed');
              } catch (e) {
                console.error('refresh error', e);
                Alert.alert('Refresh failed', String(e));
              }
            }}
            style={{ backgroundColor: '#fff', padding: 10, borderRadius: 8 }}
          >
            <Text>Refresh</Text>
          </TouchableOpacity>

          {/* Last added indicator for quick verification */}
          {transactions[0] && (
            <View style={{ marginLeft: 12 }}>
              <Text style={{ fontSize: 12, color: '#fff' }}>Last: {transactions[0].category} ₹{transactions[0].amount}</Text>
            </View>
          )}
        </View>

        {/* DEBUG: recent transactions for troubleshooting */}
        <View style={{ marginBottom: 12, padding: 12, backgroundColor: '#fff', borderRadius: 8 }}>
          <Text style={{ fontWeight: '600', marginBottom: 6 }}>Recent transactions (debug)</Text>
          {transactions.length === 0 ? (
            <Text style={{ fontSize: 12, color: '#6B7280' }}>No transactions loaded</Text>
          ) : (
            transactions.slice(0, 10).map((t, i) => (
              <Text key={i} style={{ fontSize: 12 }}>{`${new Date(t.date).toLocaleString()} — ${t.category} — ₹${t.amount}`}</Text>
            ))
          )}

          <View style={{ height: 8 }} />
          <TouchableOpacity
            onPress={async () => {
              const now = new Date();
              setMonth(now.getMonth());
              setYear(now.getFullYear());
              try {
                await refreshTransactions();
                Alert.alert('Refreshed', 'Switched to current month and refreshed transactions');
              } catch (e) {
                console.error('refresh error', e);
                Alert.alert('Refresh failed', String(e));
              }
            }}
            style={{ alignSelf: 'flex-start', padding: 8, backgroundColor: '#F3F4F6', borderRadius: 6 }}
          >
            <Text style={{ fontSize: 12 }}>Go to current month & refresh</Text>
          </TouchableOpacity>
        </View>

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
