import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { VictoryPie } from "victory-native";
import { useTransactions } from "../../contexts/TransactionContext";

/* ================= CATEGORY META ================= */
const CATEGORY_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  food: { label: "Food", icon: "restaurant", color: "#F6C453" },
  shopping: { label: "Shopping", icon: "cart", color: "#EF4444" },
  rent: { label: "Rent", icon: "home", color: "#22C55E" },
  healthcare: { label: "Healthcare", icon: "medkit", color: "#3B82F6" },
  travel: { label: "Travel", icon: "airplane", color: "#38BDF8" },
  personal: { label: "Personal", icon: "person", color: "#EC4899" },
  education: { label: "Education", icon: "school", color: "#8B5CF6" },
  entertainment: {
    label: "Entertainment",
    icon: "game-controller",
    color: "#F97316",
  },
  utilities: { label: "Utilities", icon: "flash", color: "#14B8A6" },
  others: { label: "Others", icon: "cube", color: "#9CA3AF" },
};

export default function Charts() {
  const router = useRouter();
  const { transactions } = useTransactions();

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const monthName = new Date(year, month).toLocaleString("default", {
    month: "long",
  });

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

  /* ================= DATA ================= */

  const { data, totalExpense } = useMemo(() => {
    const totals: Record<string, number> = {};
    let total = 0;

    transactions.forEach((t) => {
      try {
        // Fix type case issues
        const type = String(t.type).toLowerCase();

        if (type !== "expense") return;

        // Fix date parsing (supports ISO & timestamp)
        const d =
          typeof t.date === "number" ? new Date(t.date) : new Date(t.date);

        if (d.getMonth() !== month || d.getFullYear() !== year) return;

        const key = t.category?.toLowerCase() || "others";
        const amount = Number(t.amount) || 0;

        totals[key] = (totals[key] || 0) + amount;
        total += amount;
      } catch {}
    });

    const chartData = Object.entries(totals).map(([k, v]) => ({
      x: CATEGORY_META[k]?.label || "Others",
      y: v,
      key: k,
    }));

    return { data: chartData, totalExpense: total };
  }, [transactions, month, year]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Money overview</Text>
        <View style={{ width: 22 }} />
      </View>

      {/* MONTH SELECTOR */}
      <View style={styles.monthRow}>
        <TouchableOpacity onPress={goPrevMonth}>
          <Ionicons name="chevron-back" size={20} />
        </TouchableOpacity>

        <Text style={styles.monthText}>
          {monthName} {year}
        </Text>

        <TouchableOpacity onPress={goNextMonth}>
          <Ionicons name="chevron-forward" size={20} />
        </TouchableOpacity>
      </View>

      {/* PIE CARD */}
      <View style={styles.pieCard}>
        {data.length > 0 ? (
          <>
            <VictoryPie
              data={data}
              innerRadius={55}
              radius={(args: any) =>
                activeIndex === args.index ? 90 : 80
              }
              padAngle={3}
              labels={(args: any) =>
                `${Math.round((args.datum.y / totalExpense) * 100)}%`
              }
              labelRadius={110}
              style={{
                labels: {
                  fill: "#374151",
                  fontSize: 12,
                  fontWeight: "600",
                },
                data: {
                  fill: (args: any) =>
                    CATEGORY_META[args.datum.key]?.color || "#9CA3AF",
                },
              }}
              events={[
                {
                  target: "data",
                  eventHandlers: {
                    onPressIn: (_evt: any, props: any) => {
                      setActiveIndex(props.index);
                      return [];
                    },
                  },
                },
              ]}
              width={260}
              height={260}
            />

            {/* CENTER TEXT */}
            <View style={styles.centerText}>
              <Text style={styles.centerLabel}>Expenses</Text>
              <Text style={styles.centerAmount}>
                ₹ {totalExpense.toFixed(0)}
              </Text>
            </View>
          </>
        ) : (
          <Text>No expenses this month</Text>
        )}
      </View>

      {/* CATEGORY LIST */}
      {data.map((d, i) => {
        const meta = CATEGORY_META[d.key] || CATEGORY_META.others;
        return (
          <View
            key={d.key}
            style={[
              styles.row,
              activeIndex === i && styles.rowActive,
            ]}
          >
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.iconCircle,
                  { backgroundColor: meta.color },
                ]}
              >
                <Ionicons name={meta.icon} size={16} color="#fff" />
              </View>
              <Text style={styles.catName}>{meta.label}</Text>
            </View>

            <Text style={styles.amount}>₹ {d.y.toFixed(2)}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
    padding: 16,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
  },

  monthRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },

  monthText: {
    fontWeight: "600",
    fontSize: 14,
  },

  pieCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    paddingVertical: 24,
    alignItems: "center",
    marginBottom: 20,
  },

  centerText: {
    position: "absolute",
    alignItems: "center",
  },

  centerLabel: {
    fontSize: 12,
    color: "#6B7280",
  },

  centerAmount: {
    fontSize: 20,
    fontWeight: "700",
  },

  row: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  rowActive: {
    borderWidth: 2,
    borderColor: "#6366F1",
  },

  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },

  catName: {
    fontWeight: "600",
  },

  amount: {
    fontWeight: "600",
    color: "#EF4444",
  },
});
