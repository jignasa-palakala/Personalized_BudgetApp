import React, { useEffect, useMemo, useState } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { useTransactions } from "../contexts/TransactionContext";

import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";

const MONTHS = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec"
];

export default function AnalyticsChart() {
  const { transactions } = useTransactions();

  const scheme = useColorScheme();
  const theme = scheme === "dark" ? darkColors : lightColors;

  /* -------- Detect All Available Years -------- */
  const years = useMemo(() => {
    const set = new Set<number>();

    transactions.forEach((t) => {
      const d = new Date(t.date);
      if (!isNaN(d.getTime())) set.add(d.getFullYear());
    });

    const sorted = Array.from(set).sort((a, b) => a - b);
    return sorted.length ? sorted : [new Date().getFullYear()];
  }, [transactions]);

  /* -------- Selected Year Index -------- */
  const [yearIndex, setYearIndex] = useState(-1);

  // 🔥 FIX — initialize AFTER years are loaded
  useEffect(() => {
    if (years.length > 0) {
      if (yearIndex === -1 || yearIndex >= years.length) {
        setYearIndex(years.length - 1); // latest year
      }
    }
  }, [years, yearIndex]);

  if (yearIndex === -1) {
    return null; // still loading years
  }

  const selectedYear = years[yearIndex];

  /* -------- Monthly Income + Expense Totals -------- */
  const incomeTotals = new Array(12).fill(0);
  const expenseTotals = new Array(12).fill(0);

  transactions.forEach((t) => {
    const d = new Date(t.date);
    if (d.getFullYear() !== selectedYear) return;

    const m = d.getMonth();
    const amount = Number(t.amount) || 0;

    const type = String(t.type).toLowerCase();

    if (type === "income") incomeTotals[m] += amount;
    if (type === "expense") expenseTotals[m] += amount;
  });

  const maxValue = Math.max(...incomeTotals, ...expenseTotals, 1);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {/* ---------- HEADER + YEAR SWITCH ---------- */}
      <View style={styles.header}>
        <TouchableOpacity
          disabled={yearIndex === 0}
          onPress={() => setYearIndex((i) => Math.max(0, i - 1))}
        >
          <Ionicons
            name="chevron-back"
            size={28}
            color={yearIndex === 0 ? theme.border : theme.text}
          />
        </TouchableOpacity>

        <Text style={[styles.yearText, { color: theme.text }]}>
          {selectedYear}
        </Text>

        <TouchableOpacity
          disabled={yearIndex === years.length - 1}
          onPress={() =>
            setYearIndex((i) => Math.min(years.length - 1, i + 1))
          }
        >
          <Ionicons
            name="chevron-forward"
            size={28}
            color={
              yearIndex === years.length - 1
                ? theme.border
                : theme.text
            }
          />
        </TouchableOpacity>
      </View>

      {/* ---------- GRAPH ---------- */}
      <Svg width={350} height={260}>
        {/* X Axis */}
        <Line
          x1="25"
          y1="210"
          x2="335"
          y2="210"
          stroke={theme.text}
          strokeWidth="1.5"
        />

        {/* Bars */}
        {MONTHS.map((_, i) => {
          const barX = 35 + i * 25;

          const incomeHeight = (incomeTotals[i] / maxValue) * 140;
          const expenseHeight = (expenseTotals[i] / maxValue) * 140;

          const incomeY = 210 - incomeHeight;
          const expenseY = 210 - expenseHeight;

          return (
            <React.Fragment key={i}>
              {/* Income Bar (Green) */}
              <Rect
                x={barX}
                y={incomeY}
                width={8}
                height={incomeHeight}
                fill="#6CD47B"
                rx={4}
              />

              {/* Expense Bar (Pink) */}
              <Rect
                x={barX + 10}
                y={expenseY}
                width={8}
                height={expenseHeight}
                fill="#FF5C8A"
                rx={4}
              />

              {/* Month Label */}
              <SvgText
                x={barX + 10}
                y={235}
                fontSize="10"
                fill={theme.text}
                textAnchor="middle"
              >
                {MONTHS[i].substring(0, 3)}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      {/* ---------- LEGEND ---------- */}
      <View style={styles.legend}>
        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: "#6CD47B" }]} />
          <Text style={{ color: theme.text }}>Income</Text>
        </View>

        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: "#FF5C8A" }]} />
          <Text style={{ color: theme.text }}>Expense</Text>
        </View>
      </View>
    </View>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    alignItems: "center",
    marginTop: 10,
  },

  header: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },

  yearText: {
    fontSize: 18,
    fontWeight: "bold",
  },

  legend: {
    flexDirection: "row",
    marginTop: 10,
    gap: 16,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});
