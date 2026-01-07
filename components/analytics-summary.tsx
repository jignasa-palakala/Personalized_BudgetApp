import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Transaction } from "@/contexts/TransactionContext";

interface AnalyticsSummaryProps {
  transactions: Transaction[];
}

export default function AnalyticsSummary({ transactions }: AnalyticsSummaryProps) {
  const scheme = useColorScheme();
  const theme = scheme === "dark" ? darkColors : lightColors;

  const { income, expense, balance } = useMemo(() => {
    let inc = 0;
    let exp = 0;

    // Filter for current month/year if needed, but for now we'll do all time 
    // or maybe the parent component handles filtering.
    // Let's assume these are the transactions to be analyzed.
    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      if (t.type === "income") inc += amount;
      if (t.type === "expense") exp += amount;
    });

    return {
      income: inc,
      expense: exp,
      balance: inc - exp,
    };
  }, [transactions]);

  const formatCurrency = (amount: number) => {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
    } catch {
      return `$${amount.toFixed(2)}`;
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={[styles.iconContainer, { backgroundColor: "rgba(16, 185, 129, 0.1)" }]}>
          <Ionicons name="arrow-down" size={20} color="#10B981" />
        </View>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Income</Text>
        <Text style={[styles.amount, { color: "#10B981" }]}>{formatCurrency(income)}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={[styles.iconContainer, { backgroundColor: "rgba(239, 68, 68, 0.1)" }]}>
          <Ionicons name="arrow-up" size={20} color="#EF4444" />
        </View>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Expenses</Text>
        <Text style={[styles.amount, { color: "#EF4444" }]}>{formatCurrency(expense)}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <View style={[styles.iconContainer, { backgroundColor: "rgba(59, 130, 246, 0.1)" }]}>
          <Ionicons name="wallet" size={20} color="#3B82F6" />
        </View>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Balance</Text>
        <Text style={[styles.amount, { color: balance >= 0 ? "#10B981" : "#EF4444" }]}>
          {formatCurrency(balance)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  card: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  amount: {
    fontSize: 14,
    fontWeight: "bold",
  },
});
