import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import GoalSettingModal from '../../components/GoalSettingModal';
import { useBudget } from '../../contexts/BudgetContext';
import { useCategoryGoals } from '../../contexts/CategoryGoalsContext';

import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTransactions } from '../../contexts/TransactionContext';
import {
  copyToClipboard,
  downloadPdf,
  exportToJson
} from '../../utils/exportUtils';

/* ================= DEFAULT CATEGORY CONFIG (fallback for legacy categories) ================= */
const DEFAULT_CATEGORY_CONFIG: Record<
  string,
  { budget: number; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  food: { budget: 2000, icon: 'restaurant', color: '#F6C453' },
  groceries: { budget: 2500, icon: 'basket', color: '#8BC34A' },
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

export default function Dashboard() {
  const router = useRouter();
  const { transactions, refreshTransactions } = useTransactions();
  const { categories } = useBudget();
  const { goals, setGoal, getGoal } = useCategoryGoals();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isGoalModalVisible, setIsGoalModalVisible] = useState(false);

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
        const success = await downloadPdf(transactions, month, year);
        if (success && Platform.OS !== 'web') {
          Alert.alert('Success', 'PDF exported successfully!');
        }
      }
    } catch {
      Alert.alert('Error', 'Failed to export transactions.');
    }
  };

  const categoryTotals: Record<string, {spent: number; goal?: number}> = {};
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

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>

        {/* ======= GRADIENT HEADER ======= */}
        <LinearGradient
          colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#556B2F", "#A3B18A"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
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
          <Text style={[styles.balance, { color: colors.text }]}>₹ {balance.toFixed(2)}</Text>

          <View style={styles.row}>
            <View>
              <Text style={[styles.labelText, { color: colors.text }]}>Expense</Text>
              <Text style={styles.expense}>₹ {expenses.toFixed(2)}</Text>
            </View>

            <View>
              <Text style={[styles.labelText, { color: colors.text }]}>Income</Text>
              <Text style={styles.income}>₹ {income.toFixed(2)}</Text>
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
                      Goal: ₹{goal.toFixed(2)}
                    </Text>
                  )}
                  {!hasGoal && budgetLimit > 0 && (
                    <Text style={[styles.goalText, { color: isExceeded ? '#EF4444' : colors.text + '80' }]}>
                      Limit: ₹{budgetLimit.toFixed(2)}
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
                  ₹{spent.toFixed(2)}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.text + '80'} />
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <GoalSettingModal
        visible={isGoalModalVisible}
        category={selectedCategory || ''}
        currentGoal={selectedCategory ? getGoal(selectedCategory) : undefined}
        onClose={() => setIsGoalModalVisible(false)}
        onSave={(amount) => {
          if (selectedCategory) {
            setGoal(selectedCategory, amount);
          }
        }}
      />
    </View>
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
  header: { padding: 20, paddingTop: 50, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  monthContainer: { flexDirection: 'row', alignItems: 'center' },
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
});
