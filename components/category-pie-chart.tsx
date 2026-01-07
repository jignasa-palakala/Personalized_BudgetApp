import { darkColors, lightColors } from "@/constants/colors";
import { Transaction } from "@/contexts/TransactionContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";

interface CategoryPieChartProps {
  transactions: Transaction[];
}

export default function CategoryPieChart({ transactions }: CategoryPieChartProps) {
  const scheme = useColorScheme();
  const theme = scheme === "dark" ? darkColors : lightColors;
  const screenWidth = Dimensions.get("window").width;
  const router = useRouter();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const monthDays = useMemo(() => {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    const days = end.getDate();
    const firstWeekday = start.getDay();
    return { days, firstWeekday };
  }, [year, month]);

  const dailyTotals = useMemo(() => {
    const totals: number[] = new Array(monthDays.days).fill(0);
    transactions.forEach((t) => {
      if (t.type !== "expense") return;
      const d = new Date(t.date);
      if (d.getFullYear() !== year || d.getMonth() !== month) return;
      const day = d.getDate();
      const amount = Number(t.amount) || 0;
      totals[day - 1] += amount;
    });
    return totals;
  }, [transactions, year, month, monthDays.days]);

  const maxTotal = useMemo(() => {
    return dailyTotals.reduce((m, v) => (v > m ? v : m), 0);
  }, [dailyTotals]);

  const monthName = new Date(year, month, 1).toLocaleString("en-US", { month: "long" });

  const selectedSummary = useMemo(() => {
    if (selectedDay === null) return { income: 0, expense: 0 };
    let income = 0;
    let expense = 0;
    transactions.forEach((t) => {
      const d = new Date(t.date);
      if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== selectedDay) return;
      const amt = Number(t.amount) || 0;
      if (t.type === "income") income += amt;
      if (t.type === "expense") expense += amt;
    });
    return { income, expense };
  }, [transactions, year, month, selectedDay]);

  const primaryRgb = hexToRgb(theme.primary) || (scheme === "dark" ? [14, 165, 233] : [255, 107, 107]);

  const goPrevMonth = () => {
    const d = new Date(year, month, 1);
    d.setMonth(d.getMonth() - 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const goNextMonth = () => {
    const d = new Date(year, month, 1);
    d.setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>
      <View style={styles.header}>
        <Pressable onPress={goPrevMonth} disabled={false}>
          <Ionicons name="chevron-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>{monthName} {year}</Text>
        <Pressable onPress={goNextMonth} disabled={false}>
          <Ionicons name="chevron-forward" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={styles.weekdays}>
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((w) => (
          <Text key={w} style={[styles.weekday, { color: theme.textSecondary }]}>{w}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {Array.from({ length: monthDays.firstWeekday }).map((_, i) => (
          <View key={`blank-${i}`} style={[styles.cell, styles.blank]} />
        ))}
        {Array.from({ length: monthDays.days }).map((_, i) => {
          const day = i + 1;
          const total = dailyTotals[i];
          const intensity = maxTotal > 0 ? Math.min(1, total / maxTotal) : 0;
          const rgba = `rgba(${primaryRgb[0]}, ${primaryRgb[1]}, ${primaryRgb[2]}, ${0.15 + intensity * 0.85})`;
          return (
            <Pressable
              key={`day-${day}`}
              style={[
                styles.cell,
                { backgroundColor: rgba, borderColor: selectedDay === day ? theme.primary : theme.border, borderWidth: selectedDay === day ? 2 : 1 }
              ]}
              onPress={() => setSelectedDay(day)}
            >
              <Text style={{ color: theme.text, fontSize: 12 }}>{day}</Text>
            </Pressable>
          );
        })}
      </View>
      {selectedDay !== null && (
        <View style={[styles.summary, { borderColor: theme.border }]}>
          <Text style={[styles.summaryTitle, { color: theme.text }]}>
            {monthName} {selectedDay}, {year}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Income</Text>
            <Text style={[styles.summaryValue, { color: "#10B981" }]}>{formatCurrency(selectedSummary.income)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Expense</Text>
            <Text style={[styles.summaryValue, { color: "#EF4444" }]}>{formatCurrency(selectedSummary.expense)}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 0,
  },
  chartContainer: {
    alignItems: "center",
  },
  noDataText: {
    textAlign: "center",
    padding: 20,
    fontStyle: "italic",
  },
  weekdays: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    paddingHorizontal: 6,
  },
  weekday: {
    width: (Dimensions.get("window").width - 64) / 7 - 4,
    textAlign: "center",
    fontSize: 12,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cell: {
    width: (Dimensions.get("window").width - 64) / 7 - 4,
    height: 34,
    marginBottom: 6,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  blank: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  summary: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: "700",
  },
});

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return null;
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function formatCurrency(amount: number) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}
