import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { darkColors, lightColors } from '../constants/colors';
import { useBudget } from '../contexts/BudgetContext';
import { useTransactions } from '../contexts/TransactionContext';
import { useColorScheme } from '../hooks/use-color-scheme';
import { computeMonthlyStats } from '../utils/dashboardUtils';

/* ================= DEFAULT CATEGORY CONFIG (fallback for income and legacy categories) ================= */

const DEFAULT_CATEGORY_CONFIG: Record<
  string,
  { budget: number; icon: keyof typeof Ionicons.glyphMap; color: string; isIncome?: boolean }
> = {
  // Income Categories (these don't come from budget context)
  salary: { budget: 0, icon: 'wallet', color: '#10B981', isIncome: true },
  other: { budget: 0, icon: 'cash', color: '#10B981', isIncome: true },

  // Legacy fallback categories (if user hasn't created budget categories yet)
  food: { budget: 2000, icon: 'restaurant', color: '#F6C453', isIncome: false },
  groceries: { budget: 800, icon: 'basket', color: '#FDE68A', isIncome: false },
  shopping: { budget: 1500, icon: 'cart', color: '#EF4444', isIncome: false },
  rent: { budget: 3000, icon: 'home', color: '#22C55E', isIncome: false },
  healthcare: { budget: 500, icon: 'medkit', color: '#3B82F6', isIncome: false },
  travel: { budget: 1200, icon: 'airplane', color: '#38BDF8', isIncome: false },
  personal: { budget: 800, icon: 'person', color: '#EC4899', isIncome: false },
  education: { budget: 1000, icon: 'school', color: '#8B5CF6', isIncome: false },
  entertainment: { budget: 700, icon: 'game-controller', color: '#F97316', isIncome: false },
  utilities: { budget: 900, icon: 'flash', color: '#14B8A6', isIncome: false },
  others: { budget: 500, icon: 'cube', color: '#9CA3AF', isIncome: false },
};

/* ================= DASHBOARD ================= */

export default function Dashboard() {
  const router = useRouter();
  const { transactions, addTransaction, refreshTransactions, deleteTransaction, deleteExpensesForMonth, undoLastDeletion } = useTransactions();
  const { categories, savingsGoals, recurringTransactions } = useBudget();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;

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

  // Debug log transactions
  console.log('All transactions:', transactions);

  // Compute monthly statistics (income, expense, and per-category totals)
  const { income, expense, categoryTotals } = computeMonthlyStats(transactions, month, year);

  // Create merged category config: budget categories + default income categories
  const mergedCategoryConfig = useMemo(() => {
    const config: typeof DEFAULT_CATEGORY_CONFIG = { ...DEFAULT_CATEGORY_CONFIG };

    // Add budget categories to config
    categories.forEach(cat => {
      config[cat.name.toLowerCase()] = {
        budget: cat.limit,
        icon: (cat.icon || 'pricetag') as keyof typeof Ionicons.glyphMap,
        color: cat.color || '#4CAF50',
        isIncome: false,
      };
    });

    return config;
  }, [categories]);

  const balance = income - expense;
  const leftPercent = income > 0 ? balance / income : 0;

  // Get upcoming recurring transactions (next 7 days)
  const upcomingRecurring = useMemo(() => {
    const now = new Date();
    return recurringTransactions
      .filter(rt => {
        try {
          const nextDate = new Date(rt.nextDate);
          const daysDiff = (nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
          return daysDiff >= 0 && daysDiff <= 7;
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(a.nextDate).getTime() - new Date(b.nextDate).getTime())
      .slice(0, 3);
  }, [recurringTransactions]);

  // Get active savings goals
  const activeSavingsGoals = useMemo(() => {
    return savingsGoals
      .filter(g => g.currentAmount < g.targetAmount)
      .sort((a, b) => (b.currentAmount / b.targetAmount) - (a.currentAmount / a.targetAmount))
      .slice(0, 3);
  }, [savingsGoals]);

  // Get budget alerts
  const budgetAlerts = useMemo(() => {
    return categories.filter(cat => {
      const percentage = cat.limit > 0 ? (cat.spent / cat.limit) * 100 : 0;
      return percentage >= 90;
    }).slice(0, 3);
  }, [categories]);

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollViewContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={true}
      >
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
                            {
                              text: 'Undo', onPress: async () => {
                                try {
                                  await undoLastDeletion();
                                  await refreshTransactions();
                                  Alert.alert('Undo complete', 'Deleted transactions have been restored');
                                } catch (err) {
                                  console.error('Undo failed', err);
                                  Alert.alert('Undo failed', String(err));
                                }
                              }
                            }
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

        {/* EXPENSE CATEGORIES */}
        <Text style={styles.sectionHeader}>Expenses</Text>
        {Object.entries(mergedCategoryConfig)
          .filter(([cat, meta]) => !meta.isIncome && !['salary', 'other'].includes(cat)) // Filter out income categories
          .map(([cat, meta]) => {
            const spent = categoryTotals[cat] || 0;
            const pct = meta.budget > 0 ? spent / meta.budget : 0;
            if (spent <= 0 && !categories.some(c => c.name.toLowerCase() === cat)) {
              // Skip default categories with no spending, but show all budget categories
              return null;
            }

            const isExceeded = meta.budget > 0 && spent > meta.budget;

            return (
              <View key={cat} style={styles.expenseRow}>
                <View style={[styles.iconCircle, { backgroundColor: meta.color }]}>
                  <Ionicons name={meta.icon} size={16} color="#fff" />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.catName}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </Text>
                  {isExceeded && (
                    <Text style={{ fontSize: 10, color: '#EF4444', fontWeight: 'bold' }}>
                      Budget Exceeded
                    </Text>
                  )}
                  <View style={styles.catBarBg}>
                    <View
                      style={[
                        styles.catBarFill,
                        {
                          width: `${Math.min(pct * 100, 100)}%`,
                          backgroundColor: meta.color
                        },
                      ]}
                    />
                  </View>
                </View>

                <Text>₹ {spent.toFixed(2)}</Text>
              </View>
            );
          })}

        {/* INCOME SECTION */}
        <View style={{ marginBottom: 24 }}>
          <Text style={[styles.sectionHeader, { color: '#10B981', fontSize: 18, marginBottom: 12 }]}>
            Income
          </Text>

          {/* Salary Card */}
          <View style={[styles.incomeCard, { borderLeftColor: '#10B981' }]}>
            <View style={[styles.iconCircle, { backgroundColor: '#10B981' }]}>
              <Ionicons name="wallet" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#10B981' }}>Salary</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#10B981' }}>
              {categoryTotals['salary'] ? `+₹${categoryTotals['salary'].toLocaleString('en-IN')}` : '₹0'}
            </Text>
          </View>

          {/* Other Income Card */}
          <View style={[styles.incomeCard, { borderLeftColor: '#34D399', marginTop: 8 }]}>
            <View style={[styles.iconCircle, { backgroundColor: '#34D399' }]}>
              <Ionicons name="cash" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#10B981' }}>Other Income</Text>
            </View>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#10B981' }}>
              {categoryTotals['other'] ? `+₹${categoryTotals['other'].toLocaleString('en-IN')}` : '₹0'}
            </Text>
          </View>
        </View>

        {/* Savings Goals Section */}
        {activeSavingsGoals.length > 0 && (
          <View style={{ marginTop: 24, marginBottom: 24 }}>
            <Text style={styles.sectionHeader}>Savings Goals</Text>
            {activeSavingsGoals.map(goal => {
              const progress = (goal.currentAmount / goal.targetAmount) * 100;
              return (
                <View key={goal.id} style={styles.expenseRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catName}>{goal.name}</Text>
                    <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                      ₹{goal.currentAmount.toFixed(0)} / ₹{goal.targetAmount.toFixed(0)} ({progress.toFixed(1)}%)
                    </Text>
                    <View style={styles.catBarBg}>
                      <View
                        style={[
                          styles.catBarFill,
                          { width: `${Math.min(progress, 100)}%`, backgroundColor: '#10B981' },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Upcoming Recurring Transactions */}
        {upcomingRecurring.length > 0 && (
          <View style={{ marginTop: 24, marginBottom: 24 }}>
            <Text style={styles.sectionHeader}>Upcoming Recurring</Text>
            {upcomingRecurring.map(rt => (
              <View key={rt.id} style={styles.expenseRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catName}>{rt.description || rt.category}</Text>
                  <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                    ₹{rt.amount.toFixed(2)} • {rt.frequency} • {new Date(rt.nextDate).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Budget Alerts */}
        {budgetAlerts.length > 0 && (
          <View style={{ marginTop: 24, marginBottom: 24 }}>
            <Text style={styles.sectionHeader}>⚠️ Budget Exceeded</Text>
            {budgetAlerts.map(cat => {
              const percentage = (cat.spent / cat.limit) * 100;
              return (
                <View key={cat.id} style={styles.expenseRow}>
                  <View style={[styles.iconCircle, { backgroundColor: cat.color || '#EF4444' }]}>
                    <Ionicons name={cat.icon as any || 'alert-circle'} size={16} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catName}>
                      {cat.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
                      {percentage.toFixed(0)}% used • ₹{cat.spent.toFixed(0)} / ₹{cat.limit.toFixed(0)}
                    </Text>
                    <View style={styles.catBarBg}>
                      <View
                        style={[
                          styles.catBarFill,
                          { width: '100%', backgroundColor: cat.color || '#EF4444' },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
      <View style={[styles.bottomNav, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.push('/')}
        >
          <Ionicons name="home" size={22} />
          <Text>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => router.push('/analytics')}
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
  root: {
    flex: 1,
    backgroundColor: '#9BABB8',
    position: 'relative',
  },
  scrollView: {
    flex: 1,
    marginBottom: 60, // Space for bottom navigation
  },
  scrollViewContent: {
    padding: 16,
    paddingBottom: 24, // Extra padding at the bottom
  },
  container: {
    flex: 1,
  },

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

  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#fff',
  },
  expenseRow: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  incomeCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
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
    height: 60,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  navBtn: { alignItems: 'center' },
});
