import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useBudget } from '@/contexts/BudgetContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');
const CARD_MARGIN = 8;
const CARD_WIDTH = (width - 48) / 2; // 16px padding on each side + 8px gap between cards

type FeatureCardProps = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  screen: string;
  colors: typeof lightColors | typeof darkColors;
};

const FeatureCard = ({ title, description, icon, screen, colors }: FeatureCardProps) => {
  const router = useRouter();

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card }]}
      onPress={() => router.push(screen as any)}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={[colors.primary + '20', colors.primary + '10']}
        style={styles.iconContainer}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons name={icon} size={28} color={colors.primary} />
      </LinearGradient>
      <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.cardDescription, { color: colors.text + '80' }]}>
        {description}
      </Text>
    </TouchableOpacity>
  );
};

export default function BudgetScreen() {
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;
  const router = useRouter();
  const { transactions } = useTransactions();
  const { categories, savingsGoals, recurringTransactions } = useBudget();
  const { currency } = useAuth();

  // Calculate quick stats
  const quickStats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Calculate this month's expenses
    const thisMonthExpenses = transactions
      .filter(t => {
        const txDate = new Date(t.date);
        return (
          txDate.getMonth() === currentMonth &&
          txDate.getFullYear() === currentYear &&
          t.type === 'expense'
        );
      })
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    // Calculate total saved (sum of all savings goals)
    const totalSaved = savingsGoals.reduce((sum, goal) => sum + (goal.currentAmount || 0), 0);

    // Calculate total budget limits
    const totalBudget = categories.reduce((sum, cat) => sum + (cat.limit || 0), 0);

    // Calculate total spent this month (use actual expenses, not just budget categories)
    const totalSpent = thisMonthExpenses;

    // Calculate upcoming recurring transactions (next 7 days)
    const upcomingRecurring = recurringTransactions.filter(rt => {
      try {
        const nextDate = new Date(rt.nextDate);
        const daysDiff = (nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff >= 0 && daysDiff <= 7;
      } catch {
        return false;
      }
    }).length;

    return {
      thisMonthExpenses,
      totalSaved,
      totalBudget,
      totalSpent,
      remainingBudget: totalBudget - totalSpent,
      upcomingRecurring,
    };
  }, [transactions, categories, savingsGoals, recurringTransactions]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Budget Tools</Text>
          <Text style={[styles.subtitle, { color: colors.text + '80' }]}>
            Manage your budget and financial goals
          </Text>
        </View>

        <View style={styles.grid}>
          <FeatureCard
            title="Categories"
            description="Manage your budget categories"
            icon="pricetags"
            screen="/budget/categories"
            colors={colors}
          />
          <FeatureCard
            title="Recurring"
            description="Manage recurring transactions"
            icon="repeat"
            screen="/budget/recurring"
            colors={colors}
          />
          <FeatureCard
            title="Savings"
            description="Track your savings goals"
            icon="wallet"
            screen="/budget/savings"
            colors={colors}
          />
          <FeatureCard
            title="Shared Budgets"
            description="Create and manage shared budgets"
            icon="people"
            screen="/shared-budgets"
            colors={colors}
          />
          <FeatureCard
            title="Budget Alerts"
            description="View budget warnings and limits"
            icon="warning"
            screen="/budget/alerts"
            colors={colors}
          />
        </View>

        {/* Quick Stats Section */}
        <View style={[styles.statsContainer, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Stats</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: colors.primary + '10' }]}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} style={{ marginBottom: 4 }} />
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {currency}{quickStats.thisMonthExpenses.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>This Month</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: '#4CAF5010' }]}>
              <Ionicons name="wallet-outline" size={20} color="#4CAF50" style={{ marginBottom: 4 }} />
              <Text style={[styles.statValue, { color: '#4CAF50' }]}>
                {currency}{quickStats.totalSaved.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Saved</Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: '#FF980010' }]}>
              <Ionicons name="pricetag-outline" size={20} color="#FF9800" style={{ marginBottom: 4 }} />
              <Text style={[styles.statValue, { color: '#FF9800' }]}>
                {currency}{quickStats.totalSpent.toFixed(0)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Spent</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: '#2196F310' }]}>
              <Ionicons name="repeat-outline" size={20} color="#2196F3" style={{ marginBottom: 4 }} />
              <Text style={[styles.statValue, { color: '#2196F3' }]}>
                {quickStats.upcomingRecurring}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Upcoming</Text>
            </View>
          </View>

          {quickStats.totalBudget > 0 && (
            <View style={[styles.budgetProgress, { backgroundColor: colors.background }]}>
              <View style={styles.budgetProgressHeader}>
                <Text style={[styles.budgetProgressLabel, { color: colors.text }]}>Budget Progress</Text>
                <Text style={[styles.budgetProgressAmount, { color: colors.text + '80' }]}>
                  {currency}{quickStats.remainingBudget.toFixed(0)} remaining
                </Text>
              </View>
              <View style={[styles.progressBar, { backgroundColor: colors.text + '20' }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, (quickStats.totalSpent / quickStats.totalBudget) * 100)}%`,
                      backgroundColor: quickStats.totalSpent > quickStats.totalBudget ? '#F44336' : colors.primary,
                    },
                  ]}
                />
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 8,
    fontFamily: 'System',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'System',
    opacity: 0.8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  card: {
    width: CARD_WIDTH,
    padding: 16,
    borderRadius: 16,
    marginBottom: CARD_MARGIN * 2,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
    fontFamily: 'System',
  },
  cardDescription: {
    fontSize: 13,
    opacity: 0.7,
    lineHeight: 18,
    fontFamily: 'System',
  },
  statsContainer: {
    borderRadius: 16,
    padding: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
    fontFamily: 'System',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
    fontFamily: 'System',
  },
  statLabel: {
    fontSize: 13,
    fontFamily: 'System',
  },
  budgetProgress: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
  },
  budgetProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetProgressLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  budgetProgressAmount: {
    fontSize: 13,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});
