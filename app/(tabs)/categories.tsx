import CategoriesChart from "@/components/categories-chart";
import { darkColors, lightColors } from "@/constants/colors";
import { useTransactions } from "@/contexts/TransactionContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { generateCategoriesPDF } from "@/utils/categoriesPdfGenerator";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../contexts/AuthContext";

type FilterType = 'daily' | 'monthly' | 'yearly';

export default function CategoriesScreen() {
  const { user } = useAuth();
  const { transactions } = useTransactions();
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const [filter, setFilter] = useState<FilterType>('monthly');

  // Date selection states
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    switch (filter) {
      case 'daily':
        startDate = new Date(selectedDate);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(selectedDate);
        endDate.setHours(23, 59, 59, 999);
        break;

      case 'yearly':
        startDate = new Date(selectedYear, 0, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(selectedYear, 11, 31);
        endDate.setHours(23, 59, 59, 999);
        break;

      case 'monthly':
      default:
        startDate = new Date(selectedYear, selectedMonth, 1);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(selectedYear, selectedMonth + 1, 0);
        endDate.setHours(23, 59, 59, 999);
        break;
    }

    return transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate >= startDate && tDate <= endDate;
    });
  }, [transactions, filter, selectedDate, selectedMonth, selectedYear]);

  const getFilterLabel = () => {
    switch (filter) {
      case 'daily': 
        return selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      case 'monthly': 
        return new Date(selectedYear, selectedMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      case 'yearly': 
        return selectedYear.toString();
      default: return 'This Month';
    }
  };

  const getPreviousPeriod = () => {
    switch (filter) {
      case 'daily':
        const prevDay = new Date(selectedDate);
        prevDay.setDate(prevDay.getDate() - 1);
        setSelectedDate(prevDay);
        break;
      case 'monthly':
        const prevMonth = selectedMonth - 1;
        if (prevMonth < 0) {
          setSelectedMonth(11);
          setSelectedYear(selectedYear - 1);
        } else {
          setSelectedMonth(prevMonth);
        }
        break;
      case 'yearly':
        setSelectedYear(selectedYear - 1);
        break;
    }
  };

  const getNextPeriod = () => {
    switch (filter) {
      case 'daily':
        const nextDay = new Date(selectedDate);
        nextDay.setDate(nextDay.getDate() + 1);
        setSelectedDate(nextDay);
        break;
      case 'monthly':
        const nextMonth = selectedMonth + 1;
        if (nextMonth > 11) {
          setSelectedMonth(0);
          setSelectedYear(selectedYear + 1);
        } else {
          setSelectedMonth(nextMonth);
        }
        break;
      case 'yearly':
        setSelectedYear(selectedYear + 1);
        break;
    }
  };

  const handleDownloadPDF = async () => {
    await generateCategoriesPDF(filteredTransactions);
  };

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>
          Please sign in to view categories
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {getFilterLabel()}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: colors.primary }]}
            onPress={handleDownloadPDF}
          >
            <Ionicons name="download-outline" size={18} color="white" />
            <Text style={styles.downloadText}>Export PDF</Text>
          </TouchableOpacity>
        </View>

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

        {/* Date Selection Controls */}
        <View style={styles.dateControls}>
          <TouchableOpacity
            style={[styles.navButton, { backgroundColor: colors.card }]}
            onPress={getPreviousPeriod}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.dateDisplay, { backgroundColor: colors.card }]}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={[styles.dateText, { color: colors.text }]}>
              {getFilterLabel()}
            </Text>
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.navButton, { backgroundColor: colors.card }]}
            onPress={getNextPeriod}
          >
            <Ionicons name="chevron-forward" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            testID="dateTimePicker"
            value={selectedDate}
            mode="date"
            is24Hour={true}
            display="default"
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) {
                setSelectedDate(date);
                setSelectedMonth(date.getMonth());
                setSelectedYear(date.getFullYear());
              }
            }}
          />
        )}

        <View style={[styles.content, { backgroundColor: colors.background }]}>
          <CategoriesChart transactions={filteredTransactions} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  downloadText: {
    color: 'white',
    marginLeft: 6,
    fontWeight: '500',
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  dateControls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDisplay: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
