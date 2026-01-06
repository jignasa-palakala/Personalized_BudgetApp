import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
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

  const features = [
    {
      title: 'Budget Categories',
      description: 'Create and manage your budget categories',
      icon: 'pricetags',
      screen: '/(tabs)/budget/categories',
    },
    {
      title: 'Recurring',
      description: 'Set up automatic transactions',
      icon: 'repeat',
      screen: '/(tabs)/budget/recurring',
    },
    {
      title: 'Savings Goals',
      description: 'Track your financial goals',
      icon: 'ribbon',
      screen: '/(tabs)/budget/savings',
    },
    {
      title: 'Budget Alerts',
      description: 'Get notified about your budget',
      icon: 'notifications',
      screen: '/(tabs)/budget/alerts',
    },
  ] as const;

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
          {features.map((feature, index) => (
            <FeatureCard key={index} {...feature} colors={colors} />
          ))}
        </View>

        {/* Quick Stats Section */}
        <View style={[styles.statsContainer, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Stats</Text>
          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { backgroundColor: colors.primary + '10' }]}>
              <Text style={[styles.statValue, { color: colors.primary }]}>₹0</Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>This Month</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: '#4CAF5010' }]}>
              <Text style={[styles.statValue, { color: '#4CAF50' }]}>₹0</Text>
              <Text style={[styles.statLabel, { color: colors.text + '80' }]}>Saved</Text>
            </View>
          </View>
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
});
