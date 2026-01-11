// app/(tabs)/transactions.tsx
import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { format } from 'date-fns';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Keyboard, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { Transaction, useTransactions } from '../../contexts/TransactionContext';

type FilterState = {
  type: 'all' | 'expense' | 'income' | 'transfer';
  category: string;
  minAmount: string;
  maxAmount: string;
  startDate: string;
  endDate: string;
};

export default function TransactionHistory() {
  const router = useRouter();
  const { transactions, refreshTransactions } = useTransactions();
  const { currency } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    type: 'all',
    category: 'all',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
  });

  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;

  const categories = useMemo(() => {
    const cats = new Set(transactions.map(t => t.category).filter(Boolean));
    return ['all', ...Array.from(cats)].sort();
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(transaction => {
      if (filters.type !== 'all' && transaction.type !== filters.type) {
        return false;
      }

      if (filters.category !== 'all' && transaction.category !== filters.category) {
        return false;
      }

      const amount = transaction.amount;
      if (filters.minAmount && amount < parseFloat(filters.minAmount)) {
        return false;
      }
      if (filters.maxAmount && amount > parseFloat(filters.maxAmount)) {
        return false;
      }

      const transactionDate = new Date(transaction.date);
      if (filters.startDate) {
        const startDate = new Date(filters.startDate);
        if (transactionDate < startDate) return false;
      }
      if (filters.endDate) {
        const endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999);
        if (transactionDate > endDate) return false;
      }

      return true;
    });
  }, [transactions, filters]);

  const groupedTransactions = useMemo(() => {
    return filteredTransactions.reduce((acc, transaction) => {
      const date = new Date(transaction.date);
      const dateStr = date.toDateString();
      if (!acc[dateStr]) {
        acc[dateStr] = [];
      }
      acc[dateStr].push(transaction);
      return acc;
    }, {} as Record<string, Transaction[]>);
  }, [filteredTransactions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshTransactions();
    setRefreshing(false);
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const isExpense = item.type === 'expense';
    const amountColor = isExpense ? colors.error : colors.success;
    const amountPrefix = isExpense ? '-' : item.type === 'income' ? '+' : '';

    return (
      <TouchableOpacity
        style={[styles.transactionItem, { backgroundColor: colors.card }]}
        onPress={() => router.push(`/edit-transaction?id=${item.id}`)}
      >
        <View style={styles.transactionIcon}>
          <Ionicons
            name={getCategoryIcon(item.category)}
            size={24}
            color={colors.primary}
          />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={[styles.transactionTitle, { color: colors.text }]}>
            {item.category || 'Uncategorized'}
          </Text>
          <Text style={[styles.transactionNote, { color: colors.text + '80' }]}>
            {item.note || item.account || 'No description'}
          </Text>
        </View>
        <Text style={[styles.transactionAmount, { color: 'black' }]}>
          {amountPrefix}{currency}{Math.abs(item.amount).toFixed(2)}
        </Text>
      </TouchableOpacity>
    );
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, any> = {
      'food': 'restaurant',
      'groceries': 'basket',
      'shopping': 'cart',
      'rent': 'home',
      'utilities': 'flash',
      'transportation': 'car',
      'entertainment': 'game-controller',
      'health': 'medkit',
      'education': 'school',
      'salary': 'wallet',
      'other': 'cash',
    };
    return icons[category.toLowerCase()] || 'receipt';
  };

  const sections = useMemo(() => {
    return Object.entries(groupedTransactions)
      .map(([date, transactions]) => {
        const dateObj = new Date(date);
        return {
          title: format(dateObj, 'EEEE, MMMM d, yyyy'),
          date: dateObj,
          data: transactions,
        };
      })
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [groupedTransactions]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Transaction History</Text>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.filterButton, Object.values(filters).some(f => f !== '' && f !== 'all') && styles.activeFilter]}
            onPress={() => setShowFilters(true)}
          >
            <Ionicons name="filter" size={20} color={colors.primary} />
            {Object.values(filters).some(f => f !== '' && f !== 'all') && (
              <View style={[styles.filterBadge, { backgroundColor: colors.primary }]} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => router.push('/add-transaction')}
          >
            <Ionicons name="add" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={sections}
        keyExtractor={(item, index) => item.title + index}
        renderItem={({ item }) => (
          <View>
            <Text style={[styles.dateHeader, { color: colors.text }]}>{item.title}</Text>
            {item.data.map((transaction, index) => (
              <View key={`${transaction.id}-${index}`}>
                {renderTransaction({ item: transaction })}
              </View>
            ))}
          </View>
        )}
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={[styles.listContent, { paddingBottom: 100 }]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={64} color={colors.text + '40'} />
            <Text style={[styles.emptyText, { color: colors.text + '80' }]}>
              No transactions found
            </Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              onPress={() => router.push('/add-transaction')}
            >
              <Text style={styles.addButtonText}>Add Transaction</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <Modal
        visible={showFilters}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilters(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Filter Transactions</Text>
                <TouchableOpacity onPress={() => setShowFilters(false)}>
                  <Ionicons name="close" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.filterContainer}>
                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: colors.text }]}>Type</Text>
                  <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                    <Picker
                      selectedValue={filters.type}
                      onValueChange={(value) => setFilters({ ...filters, type: value })}
                      style={{ color: colors.text }}
                    >
                      <Picker.Item label="All Types" value="all" />
                      <Picker.Item label="Expense" value="expense" />
                      <Picker.Item label="Income" value="income" />
                      <Picker.Item label="Transfer" value="transfer" />
                    </Picker>
                  </View>
                </View>

                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: colors.text }]}>Category</Text>
                  <View style={[styles.pickerContainer, { backgroundColor: colors.background }]}>
                    <Picker
                      selectedValue={filters.category}
                      onValueChange={(value) => setFilters({ ...filters, category: value })}
                      style={{ color: colors.text }}
                    >
                      <Picker.Item label="All Categories" value="all" />
                      {categories.map((cat, index) => (
                        <Picker.Item
                          key={`${cat}-${index}`}
                          label={cat.charAt(0).toUpperCase() + cat.slice(1)}
                          value={cat}
                        />
                      ))}
                    </Picker>
                  </View>
                </View>

                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: colors.text }]}>Amount Range</Text>
                  <View style={styles.amountRangeContainer}>
                    <View style={[styles.inputContainer, { backgroundColor: colors.background, flex: 1 }]}>
                      <Text style={[styles.currency, { color: colors.text }]}>{currency}</Text>
                      <TextInput
                        style={[styles.input, { color: colors.text }]}
                        value={filters.minAmount}
                        onChangeText={(text) => setFilters({ ...filters, minAmount: text.replace(/[^0-9.]/g, '') })}
                        placeholder="Min"
                        placeholderTextColor={colors.text + '80'}
                        keyboardType="numeric"
                      />
                    </View>
                    <Text style={[styles.rangeSeparator, { color: colors.text }]}>to</Text>
                    <View style={[styles.inputContainer, { backgroundColor: colors.background, flex: 1 }]}>
                      <Text style={[styles.currency, { color: colors.text }]}>{currency}</Text>
                      <TextInput
                        style={[styles.input, { color: colors.text }]}
                        value={filters.maxAmount}
                        onChangeText={(text) => setFilters({ ...filters, maxAmount: text.replace(/[^0-9.]/g, '') })}
                        placeholder="Max"
                        placeholderTextColor={colors.text + '80'}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.filterGroup}>
                  <Text style={[styles.filterLabel, { color: colors.text }]}>Date Range</Text>
                  <View style={styles.dateRangeContainer}>
                    <View style={[styles.inputContainer, { backgroundColor: colors.background, flex: 1 }]}>
                      <TextInput
                        style={[styles.input, { color: colors.text }]}
                        value={filters.startDate}
                        onChangeText={(text) => setFilters({ ...filters, startDate: text })}
                        placeholder="Start Date (YYYY-MM-DD)"
                        placeholderTextColor={colors.text + '80'}
                      />
                      <MaterialIcons name="date-range" size={20} color={colors.primary} />
                    </View>
                    <Text style={[styles.rangeSeparator, { color: colors.text }]}>to</Text>
                    <View style={[styles.inputContainer, { backgroundColor: colors.background, flex: 1 }]}>
                      <TextInput
                        style={[styles.input, { color: colors.text }]}
                        value={filters.endDate}
                        onChangeText={(text) => setFilters({ ...filters, endDate: text })}
                        placeholder="End Date (YYYY-MM-DD)"
                        placeholderTextColor={colors.text + '80'}
                      />
                      <MaterialIcons name="date-range" size={20} color={colors.primary} />
                    </View>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={[styles.resetButton, { borderColor: colors.primary }]}
                  onPress={() => setFilters({
                    type: 'all',
                    category: 'all',
                    minAmount: '',
                    maxAmount: '',
                    startDate: '',
                    endDate: '',
                  })}
                >
                  <Text style={[styles.resetButtonText, { color: colors.primary }]}>Reset Filters</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.applyButton, { backgroundColor: colors.primary }]}
                  onPress={() => setShowFilters(false)}
                >
                  <Text style={styles.applyButtonText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  filterButton: {
    padding: 8,
  },
  listContent: {
    paddingBottom: 24,
  },
  dateHeader: {
    padding: 16,
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  transactionNote: {
    fontSize: 14,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 48,
  },
  emptyText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  addButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  activeFilter: {
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  filterContainer: {
    marginBottom: 20,
  },
  filterGroup: {
    marginBottom: 20,
  },
  filterLabel: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  pickerContainer: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  amountRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 50,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  currency: {
    fontSize: 16,
    marginRight: 8,
    fontWeight: '500',
  },
  rangeSeparator: {
    fontSize: 16,
    opacity: 0.7,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 10,
  },
  resetButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});