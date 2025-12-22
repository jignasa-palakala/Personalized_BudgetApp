import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTransactions } from '../../contexts/TransactionContext';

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

export default function Dashboard() {
  const router = useRouter();
  const { transactions, refreshTransactions } = useTransactions();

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

  const categoryTotals: Record<string, number> = {};
  currentMonthTransactions.forEach((t) => {
    if (t.type.toLowerCase() === 'expense') {
      const c = t.category?.toLowerCase() || 'others';
      categoryTotals[c] = (categoryTotals[c] || 0) + (Number(t.amount) || 0);
    }
  });

  const leftPercent = income > 0 ? (balance / income) * 100 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* HEADER GRADIENT */}
      <LinearGradient
        colors={scheme === "dark"
          ? ["#1E1F4B", "#6A11CB"]
          : ["#4C6EF5", "#A78BFA"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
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
      </LinearGradient>

      <ScrollView>

        {/* Balance Card */}
        <View style={[styles.balanceCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.wallet, { color: colors.text }]}>Default</Text>
          <Text style={[styles.balance, { color: colors.text }]}>
            ₹ {balance.toFixed(2)}
          </Text>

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

        {/* Left to Spend */}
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
        {Object.entries(CATEGORY_CONFIG).map(([category, config]) => {
          const spent = categoryTotals[category] || 0;
          const pct = (spent / config.budget) * 100;

          return (
            <View
              key={category}
              style={[
                styles.expenseRow,
                { backgroundColor: colors.card }
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: config.color }]}>
                <Ionicons name={config.icon} size={20} color="#fff" />
              </View>

              <View style={styles.categoryInfo}>
                <Text style={[styles.categoryName, { color: colors.text }]}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </Text>

                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(pct, 100)}%`, backgroundColor: config.color },
                    ]}
                  />
                </View>
              </View>

              <Text style={[styles.amount, { color: colors.text }]}>
                ₹{spent.toFixed(2)}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      {/* BOTTOM NAV */}
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: colors.card, borderTopColor: colors.border },
        ]}
      >
        <TouchableOpacity style={styles.navButton}>
          <Ionicons name="home" size={24} color={colors.primary} />
          <Text style={[styles.navText, { color: colors.primary }]}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.push('/(tabs)/analytics')}
        >
          <Ionicons name="stats-chart" size={24} color={colors.primary} />
          <Text style={[styles.navText, { color: colors.primary }]}>Analytics</Text>
        </TouchableOpacity>

        {/* Floating Gradient + Button */}
        <TouchableOpacity
          onPress={() => router.push('/add-transaction')}
          style={styles.fabContainer}
        >
          <LinearGradient
            colors={["#4C6EF5", "#A78BFA"]}
            style={styles.fab}
          >
            <Ionicons name="add" size={34} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  root: { flex: 1 },

  header: {
    padding: 20,
    paddingTop: 50,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },

  monthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  monthNavButton: { padding: 10 },
  monthText: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginHorizontal: 20 },

  balanceCard: {
    margin: 20,
    padding: 20,
    borderRadius: 20,
    elevation: 3,
  },

  wallet: { fontSize: 14 },
  balance: { fontSize: 32, fontWeight: 'bold', marginVertical: 10 },

  row: { flexDirection: 'row', justifyContent: 'space-between' },

  labelText: { fontSize: 14, fontWeight: "600" },

  expense: { color: '#FF6B6B', fontSize: 18, fontWeight: 'bold' },
  income: { color: '#4CAF50', fontSize: 18, fontWeight: 'bold' },

  leftCard: {
    margin: 20,
    padding: 20,
    borderRadius: 20,
    elevation: 3,
  },

  leftTitle: { fontSize: 16, fontWeight: 'bold' },
  progressBg: { height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 10 },
  progressFill: { height: '100%', borderRadius: 5 },

  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 15,
    borderRadius: 15,
    elevation: 2,
  },

  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  categoryInfo: { flex: 1 },
  categoryName: { fontWeight: 'bold', marginBottom: 5 },

  progressBar: { height: 5, borderRadius: 3, overflow: 'hidden' },
  amount: { fontWeight: 'bold' },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 15,
    borderTopWidth: 1,
  },

  navButton: { alignItems: 'center' },
  navText: { fontSize: 12 },

  fabContainer: {
    position: "absolute",
    bottom: 35,
    alignSelf: "center",
  },

  fab: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    elevation: 12,
  },
});
