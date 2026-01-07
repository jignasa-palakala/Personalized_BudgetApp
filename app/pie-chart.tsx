import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { VictoryPie } from 'victory';
import { useTransactions } from '../contexts/TransactionContext';

type FilterType = 'daily' | 'monthly' | 'yearly';

export default function PieChartUI() {
  const { transactions } = useTransactions();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;
  const [filter, setFilter] = useState<FilterType>('monthly');
  const [selectedDate, setSelectedDate] = useState(new Date());

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    const startDate = new Date();
    
    switch (filter) {
      case 'daily':
        startDate.setDate(now.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        return transactions.filter(t => {
          const tDate = new Date(t.date);
          return tDate >= startDate && tDate <= now;
        });
      
      case 'yearly':
        startDate.setFullYear(now.getFullYear() - 1);
        startDate.setMonth(0, 1);
        startDate.setHours(0, 0, 0, 0);
        return transactions.filter(t => {
          const tDate = new Date(t.date);
          return tDate >= startDate && tDate <= now;
        });
      
      case 'monthly':
      default:
        startDate.setMonth(now.getMonth() - 1);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        return transactions.filter(t => {
          const tDate = new Date(t.date);
          return tDate >= startDate && tDate <= now;
        });
    }
  }, [transactions, filter]);

  const totals: Record<string, number> = useMemo(() => {
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      if (t.type.toLowerCase() === 'expense') {
        totals[t.category] = (totals[t.category] || 0) + t.amount;
      }
    });
    return totals;
  }, [filteredTransactions]);

  const data = useMemo(() => {
    return Object.entries(totals).map(([k, v]) => ({
      x: k,
      y: v,
    }));
  }, [totals]);

  const totalExpense = useMemo(() => {
    return Object.values(totals).reduce((a, b) => a + b, 0);
  }, [totals]);

  const getFilterLabel = () => {
    switch (filter) {
      case 'daily': return 'Today';
      case 'monthly': return 'This Month';
      case 'yearly': return 'This Year';
      default: return 'This Month';
    }
  };

  if (data.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
            No expense data for {getFilterLabel()}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
        
        {/* Filter Options */}
        <View style={styles.filterContainer}>
          {(['daily', 'monthly', 'yearly'] as FilterType[]).map((filterType) => (
            <TouchableOpacity
              key={filterType}
              style={[
                styles.filterButton,
                { 
                  backgroundColor: filter === filterType ? colors.primary : colors.card,
                  borderColor: filter === filterType ? colors.primary : colors.border
                }
              ]}
              onPress={() => setFilter(filterType)}
            >
              <Text style={[
                styles.filterText,
                { color: filter === filterType ? '#fff' : colors.text }
              ]}>
                {filterType === 'daily' ? 'Daily' : 
                 filterType === 'monthly' ? 'Monthly' : 'Yearly'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.chartWrap}>
          <VictoryPie
            data={data}
            innerRadius={70}
            padAngle={2}
            width={260}
            height={260}
            labels={() => ''}
            colorScale={[
              colors.primary,
              colors.secondary,
              '#FF6B6B',
              '#4ECDC4',
              '#0EA5E9',
              '#38BDF8',
              '#FFD6BA',
              '#A3B18A'
            ]}
          />

          <View style={styles.center}>
            <Text style={[styles.centerLabel, { color: colors.textSecondary }]}>
              {getFilterLabel()} Expenses
            </Text>
            <Text style={[styles.centerValue, { color: colors.text }]}>
              ₹ {totalExpense.toFixed(0)}
            </Text>
          </View>
        </View>

        {/* Category List */}
        <ScrollView style={styles.categoryList} showsVerticalScrollIndicator={false}>
          {data.map((item, index) => (
            <View key={item.x} style={styles.categoryItem}>
              <View style={[
                styles.categoryColor, 
                { backgroundColor: [
                  colors.primary,
                  colors.secondary,
                  '#FF6B6B',
                  '#4ECDC4',
                  '#0EA5E9',
                  '#38BDF8',
                  '#FFD6BA',
                  '#A3B18A'
                ][index % 10] }
              ]} />
              <View style={styles.categoryInfo}>
                <Text style={[styles.categoryName, { color: colors.text }]}>
                  {item.x}
                </Text>
                <Text style={[styles.categoryAmount, { color: colors.textSecondary }]}>
                  ₹ {item.y.toFixed(0)}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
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
  noDataText: {
    fontSize: 16,
    textAlign: 'center',
    padding: 20,
  },
  categoryList: {
    marginTop: 20,
    maxHeight: 200,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  categoryColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryAmount: {
    fontSize: 14,
  },
});
