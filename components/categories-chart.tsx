import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useTransactions } from "../contexts/TransactionContext";

import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";

interface CategoriesChartProps {
  transactions?: any[];
}

export default function CategoriesChart({ transactions: propTransactions }: CategoriesChartProps) {
  const { transactions: contextTransactions } = useTransactions();
  const transactions = propTransactions || contextTransactions;

  // THEME
  const scheme = useColorScheme();
  const theme = scheme === "dark" ? darkColors : lightColors;

  const categoryConfig: any = {
    food: { color: "#FFC727", icon: "silverware-fork-knife" },
    groceries: { color: "#8BC34A", icon: "basket" },
    rent: { color: "#2ECC71", icon: "home" },
    travel: { color: "#4AA8FF", icon: "airplane" },
    utilities: { color: "#FF6B6B", icon: "flash" },
    personal: { color: "#FF7AD9", icon: "account" },
    entertainment: { color: "#9B59B6", icon: "gamepad-variant" },
    shopping: { color: "#FF8C00", icon: "shopping" },
    health: { color: "#FF3D81", icon: "heart-pulse" },
    healthcare: { color: "#FF3D81", icon: "heart-pulse" },
    education: { color: "#4169E1", icon: "school" },
    others: { color: "#A9A9A9", icon: "dots-horizontal" },
  };

  // Normalize categories
  const normalizeCategory = (c: string) => {
    if (!c) return "others";
    const v = c.toLowerCase();

    if (v === "healthcare") return "health";

    return v;
  };

  const totals: Record<string, number> = {};

  transactions.forEach((t) => {
    if (t.type === "expense") {
      const cat = normalizeCategory(t.category);
      totals[cat] = (totals[cat] || 0) + Number(t.amount || 0);
    }
  });

  const totalExpense = Object.values(totals).reduce((a, b) => a + b, 0);

  const data = Object.entries(totals)
    .map(([name, amount]) => ({
      name,
      amount,
      percentage: totalExpense ? (amount / totalExpense) * 100 : 0,
      color: categoryConfig[name]?.color || categoryConfig.others.color,
      icon: categoryConfig[name]?.icon || categoryConfig.others.icon,
    }))
    .sort((a, b) => b.amount - a.amount);

  if (!data.length) {
    return (
      <View style={[styles.noData, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>No expense data available</Text>
      </View>
    );
  }

  // ---------- PIE ----------
  const radius = 110;
  const center = 150;
  let startAngle = 0;

  const slices = data.map((item) => {
    const sliceAngle = (item.percentage / 100) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const largeArc = sliceAngle > Math.PI ? 1 : 0;

    const path = `
      M ${center} ${center}
      L ${x1} ${y1}
      A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
      Z
    `;

    const midAngle = startAngle + sliceAngle / 2;

    const iconX = center + (radius + 26) * Math.cos(midAngle);
    const iconY = center + (radius + 26) * Math.sin(midAngle);

    const percentX = center + (radius + 55) * Math.cos(midAngle);
    const percentY = center + (radius + 55) * Math.sin(midAngle);

    startAngle = endAngle;

    return {
      path,
      color: item.color,
      icon: item.icon,
      percent: item.percentage,
      iconX,
      iconY,
      percentX,
      percentY,
    };
  });

  return (
    <View style={[styles.page, { backgroundColor: theme.background }]}>
      <Text style={[styles.header, { color: theme.text }]}>Categories</Text>

      <View
        style={[
          styles.chartCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.chartWrapper}>
          <Svg width={300} height={300}>
            <G>
              {slices.map((s, i) => (
                <Path key={i} d={s.path} fill={s.color} />
              ))}
            </G>

            <Circle cx={center} cy={center} r={75} fill={theme.background} />
          </Svg>

          {/* Icons */}
          {slices.map((s, i) => (
            <View
              key={`icon-${i}`}
              style={[
                styles.iconBubble,
                {
                  left: s.iconX - 18,
                  top: s.iconY - 18,
                  backgroundColor: `${s.color}22`,
                  borderColor: s.color,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={s.icon}
                size={18}
                color={s.color}
              />
            </View>
          ))}

          {/* Percent outside */}
          {slices.map((s, i) => (
            <Text
              key={`pct-${i}`}
              style={[
                styles.percentOutside,
                {
                  left: s.percentX - 15,
                  top: s.percentY - 8,
                  color: s.color,
                },
              ]}
            >
              {Math.round(s.percent)}%
            </Text>
          ))}

          {/* Center Total */}
          <View
            style={[
              styles.centerBox,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.centerLabel, { color: theme.text }]}>
              Total
            </Text>
            <Text style={[styles.centerValue, { color: theme.text }]}>
              ₹{totalExpense.toFixed(2)}
            </Text>
          </View>
        </View>
      </View>

      {/* LIST */}
      <View style={styles.list}>
        {data.map((item, i) => (
          <View
            key={i}
            style={[
              styles.row,
              { borderBottomColor: theme.border },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: `${item.color}33` },
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={20}
                color={item.color}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.cat, { color: theme.text }]}>
                {item.name.charAt(0).toUpperCase() + item.name.slice(1)}
              </Text>

              <Text style={[styles.amountLeft, { color: theme.text + "AA" }]}>
                ₹{item.amount.toFixed(2)} spent
              </Text>
            </View>

            <Text style={[styles.percentRight, { color: item.color }]}>
              {Math.round(item.percentage)}%
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  page: { marginTop: 10, paddingHorizontal: 16, flex: 1 },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 12 },

  chartCard: {
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 15,
    borderWidth: 1,
  },

  chartWrapper: {
    width: 300,
    height: 300,
    justifyContent: "center",
    alignItems: "center",
  },

  centerBox: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  centerLabel: { fontSize: 14 },
  centerValue: { fontSize: 20, fontWeight: "bold" },

  iconBubble: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },

  percentOutside: {
    position: "absolute",
    fontWeight: "bold",
    fontSize: 12,
  },

  list: { marginTop: 5 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },

  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  cat: { fontSize: 16, fontWeight: "bold" },
  amountLeft: { fontSize: 13 },
  percentRight: { fontSize: 18, fontWeight: "bold" },

  noData: { alignItems: "center", padding: 32 },
});
