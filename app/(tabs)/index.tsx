import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import GoalSettingModal from '../../components/GoalSettingModal';
import { useBudget } from '../../contexts/BudgetContext';
import { useCategoryGoals } from '../../contexts/CategoryGoalsContext';

import ThemedAlert from '@/components/ThemedAlert';
import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { convertAllUserData } from '@/utils/currencyConverter';
import { CURRENCIES } from '@/utils/exchangeRates';
import { Modal } from 'react-native';
import { useTransactions } from '../../contexts/TransactionContext';
import {
  copyToClipboard,
  downloadPdf,
  exportToJson
} from '../../utils/exportUtils';


/* ================= DEFAULT CATEGORY CONFIG (fallback for legacy categories) ================= */
import { DEFAULT_CATEGORY_CONFIG } from '@/constants/categories';

export default function Dashboard() {
  const router = useRouter();
  const { transactions, refreshTransactions } = useTransactions();
  const { categories, savingsGoals, recurringTransactions, addCategory, updateCategory } = useBudget();
  const { goals, setGoal, getGoal } = useCategoryGoals();
  const { currency, user, updateProfile } = useAuth();

  // Dashboard Converter State
  const [showConverter, setShowConverter] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isGoalModalVisible, setIsGoalModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  /* Alert Config */
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons?: any[];
  }>({ visible: false, title: '' });

  const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

  // Global Currency Switch Handler (Reflecting Profile Page Logic)
  const handleCurrencySelect = async (newCurrency: string) => {
    if (newCurrency === currency) {
      setShowConverter(false);
      return;
    }

    setAlertConfig({
      visible: true,
      title: "Change Currency",
      message: `Do you want to convert all your existing amounts from ${currency} to ${newCurrency}?`,
      buttons: [
        {
          text: "Cancel",
          style: "cancel",
          onPress: hideAlert
        },
        {
          text: "Change Symbol",
          onPress: async () => {
            try {
              hideAlert();
              await updateProfile({ currency: newCurrency });
              setShowConverter(false);
            } catch (error) {
              setTimeout(() => {
                setAlertConfig({
                  visible: true,
                  title: "Error",
                  message: "Failed to update currency symbol.",
                  buttons: [{ text: "OK", style: 'default', onPress: hideAlert }]
                });
              }, 500);
            }
          }
        },
        {
          text: "Convert All",
          style: "destructive",
          onPress: async () => {
            hideAlert();
            try {
              setLoading(true);
              setShowConverter(false);
              if (user?.uid) {
                await convertAllUserData(user.uid, currency, newCurrency);
              }
              await updateProfile({ currency: newCurrency });

              setTimeout(() => {
                setAlertConfig({
                  visible: true,
                  title: "Success",
                  message: "All your data has been converted to " + newCurrency,
                  buttons: [{ text: "OK", style: 'default', onPress: hideAlert }]
                });
              }, 500);

            } catch (error) {
              setTimeout(() => {
                setAlertConfig({
                  visible: true,
                  title: "Error",
                  message: "Failed to convert data. Please try again.",
                  buttons: [{ text: "OK", style: 'default', onPress: hideAlert }]
                });
              }, 500);
              console.error(error);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    });
  };

  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());

  const monthName = new Date(year, month).toLocaleString('default', {
    month: 'long',
  });

  useFocusEffect(
    useCallback(() => {
      refreshTransactions();
    }, [])
  );

  const currentMonthTransactions = useMemo(() => {
    return transactions.filter((t) => {
      try {
        const d = new Date(t.date);
        return d.getMonth() === month && d.getFullYear() === year;
      } catch {
        return false;
      }
    });
  }, [transactions, month, year]);

  const { income, expenses } = useMemo(() => {
    return currentMonthTransactions.reduce(
      (acc, t) => {
        const amount = Number(t.amount) || 0;
        const type = String(t.type).toLowerCase();

        if (type === 'income') acc.income += amount;
        if (type === 'expense') acc.expenses += amount;

        return acc;
      },
      { income: 0, expenses: 0 }
    );
  }, [currentMonthTransactions]);

  const balance = income - expenses;
  // Use raw values since global currency change will update the data itself
  const displayIncome = income;
  const displayExpenses = expenses;
  const currentCurrency = currency;

  const goPrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };

  const goNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  const handleExport = async (action: 'copy' | 'download') => {
    try {
      if (action === 'copy') {
        const jsonString = await exportToJson(transactions, month, year);
        const success = await copyToClipboard(jsonString);
        if (success) {
          Alert.alert('Success', 'Transactions copied to clipboard!');
        }
      } else {
        const success = await downloadPdf(transactions, month, year, currency);
        if (success && Platform.OS !== 'web') {
          Alert.alert('Success', 'PDF exported successfully!');
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to export transactions.');
    }
  };

  const categoryTotals: Record<string, { spent: number; goal?: number }> = {};
  currentMonthTransactions.forEach((t) => {
    if (t.type.toLowerCase() === 'expense') {
      const c = t.category?.toLowerCase() || 'others';
      if (!categoryTotals[c]) {
        categoryTotals[c] = { spent: 0, goal: getGoal(c) };
      }
      categoryTotals[c].spent += Number(t.amount) || 0;
    }
  });

  // Create merged category config: budget categories + default categories
  const mergedCategoryConfig = useMemo(() => {
    const config: typeof DEFAULT_CATEGORY_CONFIG = { ...DEFAULT_CATEGORY_CONFIG };

    // Add budget categories to config
    categories.forEach(cat => {
      config[cat.name.toLowerCase()] = {
        budget: cat.limit,
        icon: (cat.icon || 'pricetag') as keyof typeof Ionicons.glyphMap,
        color: cat.color || '#4CAF50',
      };
    });

    return config;
  }, [categories]);

  const leftPercent = income > 0 ? (balance / income) * 100 : 0;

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
      .slice(0, 3); // Show top 3 upcoming
  }, [recurringTransactions]);

  // Get active savings goals with progress
  const activeSavingsGoals = useMemo(() => {
    return savingsGoals
      .filter(g => g.currentAmount < g.targetAmount)
      .sort((a, b) => (b.currentAmount / b.targetAmount) - (a.currentAmount / a.targetAmount))
      .slice(0, 3); // Show top 3
  }, [savingsGoals]);

  // Get budget alerts (categories exceeding 90% of limit)
  const budgetAlerts = useMemo(() => {
    return categories.filter(cat => {
      const percentage = cat.limit > 0 ? (cat.spent / cat.limit) * 100 : 0;
      return percentage >= 90;
    }).slice(0, 3); // Show top 3 alerts
  }, [categories]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>

        {/* ======= GRADIENT HEADER ======= */}
        <LinearGradient
          colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#FF6B6B", "#4ECDC4"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: 0 }]}
        >
          <View style={styles.headerTopRow}>
            <View style={styles.monthContainer}>
              <TouchableOpacity onPress={goPrevMonth} style={styles.monthNavButton}>
                <Ionicons name="chevron-back" size={24} color="#fff" />
              </TouchableOpacity>

              <Text style={styles.monthText}>
                {monthName} {year}
              </Text>

              <TouchableOpacity onPress={goNextMonth} style={styles.monthNavButton}>
                <Ionicons name="chevron-forward" size={24} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setShowConverter(true)} style={[styles.monthNavButton, { marginRight: 10 }]}>
                <Ionicons name="swap-horizontal" size={24} color="#fff" />
              </TouchableOpacity>

            </View>

            <View style={styles.exportButtonsContainer}>
              <TouchableOpacity onPress={() => handleExport('copy')} style={styles.exportButton}>
                <Ionicons name="copy-outline" size={20} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => handleExport('download')} style={styles.exportButton}>
                <Ionicons name="document-text-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        {/* Balance Card */}
        <View style={[styles.balanceCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.wallet, { color: colors.text }]}>Default</Text>
          <Text style={[styles.balance, { color: colors.text }]}>{currentCurrency} {balance.toFixed(2)}</Text>

          <View style={styles.row}>
            <View>
              <Text style={[styles.labelText, { color: colors.text }]}>Expense</Text>
              <Text style={styles.expense}>{currentCurrency} {displayExpenses.toFixed(2)}</Text>
            </View>

            <View>
              <Text style={[styles.labelText, { color: colors.text }]}>Income</Text>
              <Text style={styles.income}>{currentCurrency} {displayIncome.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Left To Spend */}
        <View style={[styles.leftCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.leftTitle, { color: colors.text }]}>Left to Spend</Text>
          <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(0, Math.min(leftPercent, 100))}%`,
                  backgroundColor: colors.primary,
                },
              ]}
            />
          </View>
        </View>

        {/* Categories */}
        {Object.entries(mergedCategoryConfig).map(([category, config]) => {
          const { spent = 0, goal } = categoryTotals[category] || { spent: 0 };
          const hasGoal = goal !== undefined && goal > 0;
          const budgetLimit = config.budget || 0;
          const pct = hasGoal ? (spent / goal) * 100 : (budgetLimit > 0 ? (spent / budgetLimit) * 100 : 0);
          const isExceeded = hasGoal ? (spent > goal) : (budgetLimit > 0 && spent > budgetLimit);

          // Show all budget categories, but only show default categories if they have spending
          const isBudgetCategory = categories.some(c => c.name.toLowerCase() === category);
          if (!isBudgetCategory && spent <= 0) return null;

          return (
            <TouchableOpacity
              key={category}
              style={[styles.expenseRow, { backgroundColor: colors.card }]}
              onPress={() => {
                setSelectedCategory(category);
                setIsGoalModalVisible(true);
              }}
            >
              <View style={[styles.iconCircle, { backgroundColor: config.color }]}>
                <Ionicons name={config.icon} size={20} color="#fff" />
              </View>

              <View style={styles.categoryInfo}>
                <View style={styles.categoryHeader}>
                  <Text style={[styles.categoryName, { color: colors.text }]}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </Text>
                  {hasGoal && (
                    <Text style={[styles.goalText, { color: isExceeded ? '#EF4444' : colors.text + '80' }]}>
                      Goal: {currency}{goal.toFixed(2)}
                    </Text>
                  )}
                  {!hasGoal && budgetLimit > 0 && (
                    <Text style={[styles.goalText, { color: isExceeded ? '#EF4444' : colors.text + '80' }]}>
                      Limit: {currency}{budgetLimit.toFixed(2)}
                    </Text>
                  )}
                </View>

                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor: isExceeded ? '#EF4444' : config.color,
                      },
                    ]}
                  />
                </View>

                {isExceeded && (
                  <Text style={styles.exceededText}>Budget Exceeded</Text>
                )}
              </View>

              <View style={styles.amountContainer}>
                <Text style={[styles.amount, { color: isExceeded ? '#EF4444' : colors.text }]}>
                  {currency}{spent.toFixed(2)}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.text + '80'} />
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Savings Goals Section */}
        {activeSavingsGoals.length > 0 && (
          <View style={{ marginTop: 24, marginHorizontal: 20 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Savings Goals</Text>
            {activeSavingsGoals.map(goal => {
              const progress = (goal.currentAmount / goal.targetAmount) * 100;
              return (
                <TouchableOpacity
                  key={goal.id}
                  style={[styles.goalCard, { backgroundColor: colors.card }]}
                  onPress={() => router.push('/(tabs)/budget/savings')}
                >
                  <View style={styles.goalHeader}>
                    <Text style={[styles.goalName, { color: colors.text }]}>{goal.name}</Text>
                    <Text style={[styles.goalAmount, { color: colors.primary }]}>
                      {currency}{goal.currentAmount.toFixed(0)} / {currency}{goal.targetAmount.toFixed(0)}
                    </Text>
                  </View>
                  <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(progress, 100)}%`,
                          backgroundColor: colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.goalProgress, { color: colors.text + '80' }]}>
                    {progress.toFixed(1)}% complete
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Upcoming Recurring Transactions */}
        {upcomingRecurring.length > 0 && (
          <View style={{ marginTop: 24, marginHorizontal: 20 }}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming Recurring</Text>
            {upcomingRecurring.map(rt => (
              <TouchableOpacity
                key={rt.id}
                style={[styles.recurringCard, { backgroundColor: colors.card }]}
                onPress={() => router.push('/(tabs)/budget/recurring')}
              >
                <View style={styles.recurringInfo}>
                  <Ionicons
                    name={rt.type === 'expense' ? 'arrow-down-circle' : 'arrow-up-circle'}
                    size={20}
                    color={rt.type === 'expense' ? '#EF4444' : '#10B981'}
                  />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.recurringTitle, { color: colors.text }]}>
                      {rt.description || rt.category}
                    </Text>
                    <Text style={[styles.recurringMeta, { color: colors.text + '80' }]}>
                      {currency}{rt.amount.toFixed(2)} • {rt.frequency} • {new Date(rt.nextDate).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Budget Alerts */}
        {budgetAlerts.length > 0 && (
          <View style={{ marginTop: 24, marginHorizontal: 20 }}>
            <Text style={[styles.sectionTitle, { color: '#EF4444' }]}>Budget Alerts</Text>
            {budgetAlerts.map(cat => {
              const percentage = (cat.spent / cat.limit) * 100;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.alertCard, { backgroundColor: '#FEE2E2', borderLeftColor: '#EF4444' }]}
                  onPress={() => router.push('/(tabs)/budget/alerts')}
                >
                  <View style={styles.alertInfo}>
                    <Ionicons name="warning" size={20} color="#EF4444" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.alertTitle, { color: '#991B1B' }]}>
                        {cat.name} - {percentage.toFixed(0)}% used
                      </Text>
                      <Text style={[styles.alertMeta, { color: '#991B1B' + '80' }]}>
                        {currency}{cat.spent.toFixed(0)} / {currency}{cat.limit.toFixed(0)}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <GoalSettingModal
        visible={isGoalModalVisible}
        category={selectedCategory || ''}
        currentGoal={selectedCategory ? getGoal(selectedCategory) : undefined}
        onClose={() => setIsGoalModalVisible(false)}
        onSave={(amount) => {
          if (selectedCategory) {
            // Keep the goal context updated
            setGoal(selectedCategory, amount);

            // Also update the budget limit to match
            const existingCat = categories.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase());

            if (existingCat) {
              updateCategory(existingCat.id, { limit: amount });
            } else {
              // If category doesn't exist in budget yet (e.g. default one), create it
              // We can get defaults from the merged config logic or DEFAULT_CATEGORY_CONFIG
              const defaultConfig = DEFAULT_CATEGORY_CONFIG[selectedCategory.toLowerCase()];
              addCategory({
                name: selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1),
                limit: amount,
                color: defaultConfig?.color || '#4CAF50',
                icon: defaultConfig?.icon || 'pricetag',
              });
            }
          }
        }}
      />

      {/* CURRENCY CONVERTER MODAL */}
      <Modal
        visible={showConverter}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConverter(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '80%', backgroundColor: colors.card, borderRadius: 20, padding: 20 }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text, marginBottom: 20 }}>
              Select Currency
            </Text>

            {CURRENCIES.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={{
                  padding: 15,
                  borderBottomWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: currency === c.value ? colors.primary + '20' : 'transparent'
                }}
                onPress={() => handleCurrencySelect(c.value)}
              >
                <Text style={{ fontSize: 16, color: colors.text }}>{c.label}</Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={{ padding: 15, alignItems: 'center', marginTop: 10 }}
              onPress={() => setShowConverter(false)}
            >
              <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>

            {/* Loading Indicator */}
            {loading && (
              <View style={{ marginTop: 10, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={{ color: colors.text, fontSize: 12 }}>Converting...</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <ThemedAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onDismiss={hideAlert}
      />
    </SafeAreaView>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  root: { flex: 1 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  exportButtonsContainer: { flexDirection: 'row', gap: 10 },
  exportButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: { padding: 20, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  monthContainer: { flexDirection: 'row', alignItems: 'center', paddingTop: 13 },
  monthNavButton: { padding: 10 },
  monthText: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginHorizontal: 20 },
  balanceCard: { margin: 20, padding: 20, borderRadius: 20 },
  wallet: { fontSize: 14 },
  balance: { fontSize: 32, fontWeight: 'bold', marginVertical: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  labelText: { fontSize: 14 },
  expense: { color: '#FF6B6B', fontSize: 18, fontWeight: 'bold' },
  income: { color: '#4CAF50', fontSize: 18, fontWeight: 'bold' },
  leftCard: { margin: 20, padding: 20, borderRadius: 20 },
  leftTitle: { fontSize: 16, fontWeight: 'bold' },
  progressBg: { height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 10 },
  progressFill: { height: '100%', borderRadius: 5 },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    width: '100%',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  goalText: {
    fontSize: 12,
    marginLeft: 8,
  },
  exceededText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  categoryInfo: {
    flex: 1,
    marginRight: 8,
  },
  categoryName: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  progressBar: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 4,
  },
  amount: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  goalCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  goalName: {
    fontSize: 16,
    fontWeight: '600',
  },
  goalAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  goalProgress: {
    fontSize: 12,
    marginTop: 4,
  },
  recurringCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  recurringInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recurringTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  recurringMeta: {
    fontSize: 13,
  },
  alertCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  alertInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  alertMeta: {
    fontSize: 13,
  },
});
