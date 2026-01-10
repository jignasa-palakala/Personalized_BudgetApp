import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    Animated,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { darkColors, lightColors } from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useBudget } from "@/contexts/BudgetContext";
import { useTransactions } from "@/contexts/TransactionContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { mlCategorize } from "@/utils/mlCategorizer";

/* ================= DROPDOWNS ================= */
const defaultCategories = [
  "food",
  "groceries",
  "shopping",
  "rent",
  "healthcare",
  "travel",
  "personal",
  "education",
  "entertainment",
  "utilities",
  "others",
];

const accounts = ["cash", "bank", "card", "wallet"];

/* ================= ANIMATED BUTTON ================= */
function AnimatedButton({ children, onPress, style }: any) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPressIn={() =>
          Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start()
        }
        onPressOut={() =>
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start()
        }
        onPress={onPress}
        style={({ pressed }: any) => typeof style === 'function' ? style({ pressed }) : style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/* ================= MAIN ================= */
export default function AddTransaction() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const { addTransaction } = useTransactions();
  const { categories: budgetCategories } = useBudget();
  const { currency } = useAuth();

  // Merge default categories with budget categories
  const categories = useMemo(() => {
    const budgetCategoryNames = budgetCategories.map(cat => cat.name.toLowerCase());
    const merged = [...defaultCategories];

    // Add budget categories that aren't already in default list
    budgetCategoryNames.forEach(budgetCat => {
      if (!defaultCategories.includes(budgetCat)) {
        merged.push(budgetCat);
      }
    });

    return merged;
  }, [budgetCategories]);

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"expense" | "income" | "transfer">("expense");
  const [category, setCategory] = useState(categories[0] || "food");
  const [account, setAccount] = useState("cash");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date());

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showDate, setShowDate] = useState(false);

  const [loading, setLoading] = useState(false);
  const [isManualCategory, setIsManualCategory] = useState(false);

  // Update category if current one is not in the list
  useEffect(() => {
    if (categories.length > 0 && !categories.includes(category)) {
      setCategory(categories[0]);
    }
  }, [categories, category]);

  /* ================= ML CATEGORIZATION ================= */
  useEffect(() => {
    // If the user manually selected a category, skip ML auto-correction
    if (isManualCategory) return;

    const timer = setTimeout(async () => {
      if (!note || note.trim().length < 3) return;

      console.log("Triggering ML categorization for:", note);
      const result = await mlCategorize(note, Number(amount));

      if (result && result.category) {
        console.log("ML Result:", result);
        // Find matching category (case-insensitive)
        const matchedCategory = categories.find(
          (c) => c.toLowerCase() === result.category.toLowerCase()
        );

        if (matchedCategory) {
          setCategory(matchedCategory);
        } else if (result.category === 'groceries') {
          // Fallback specific for common ML output vs App category mismatch
          // If ML returns 'groceries' but app has 'food' or 'shopping'
          const groceryMap = categories.find(c => c.toLowerCase() === 'food' || c.toLowerCase() === 'groceries' || c.toLowerCase() === 'shopping');
          if (groceryMap) setCategory(groceryMap);
        }
      }
    }, 1000); // 1.5s debounce

    return () => clearTimeout(timer);
  }, [note, amount, isManualCategory]);

  /* ================= SAVE ================= */
  const saveTransaction = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    try {
      setLoading(true);
      console.log("A. Starting saveTransaction with amount:", amount);

      const transactionData = {
        id: '',
        amount: Number(amount),
        type,
        category,
        account,
        note,
        date: date.getTime(),
      };

      console.log("B. Calling addTransaction with:", transactionData);

      try {
        const docId = await addTransaction(transactionData);
        console.log("D. addTransaction completed with ID:", docId);
        router.replace("/(tabs)");
      } catch (innerError) {
        console.error("E. Error in addTransaction:", innerError);
        throw innerError; // Re-throw to be caught by the outer catch
      }
    } catch (error) {
      console.error("F. Error in saveTransaction:", error);
      alert("Failed to save transaction. Please try again.");
    } finally {
      console.log("G. Setting loading to false");
      setLoading(false);
    };
  };

  return (
    <LinearGradient
      colors={scheme === "dark" ? ["#0A1929", "#1E3A5F"] : ["#FFF8F3", "#FFE5D9"]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 100 }}
          >
            {/* HEADER */}
            <View style={styles.header}>
              <Pressable onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={28} color={colors.text} />
              </Pressable>
              <Text style={[styles.headerTitle, { color: colors.text }]}>
                Add Transaction
              </Text>
              <Ionicons name="sparkles-outline" size={22} color={colors.text} />
            </View>

            {/* CARD */}
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              {/* TYPE */}
              <View style={styles.typeRow}>
                {["expense", "income", "transfer"].map((t) => (
                  <AnimatedButton
                    key={t}
                    onPress={() => setType(t as any)}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor:
                          type === t
                            ? t === "expense"
                              ? "#FEE2E2"
                              : t === "income"
                                ? "#DCFCE7"
                                : "#E0E7FF"
                            : "transparent",
                      },
                    ]}
                  >
                    <Text style={{ fontWeight: "900" }}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </Text>
                  </AnimatedButton>
                ))}
              </View>

              {/* AMOUNT */}
              <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
              <View style={[styles.amountBox, { backgroundColor: colors.inputBackground }]}>
                <TextInput
                  keyboardType="numeric"
                  placeholder="0.00"
                  value={amount}
                  onChangeText={setAmount}
                  style={{ flex: 1, fontSize: 18, color: colors.text }}
                />
                <Text style={{ fontSize: 18, color: colors.text }}>{currency}</Text>
              </View>

              {/* CATEGORY */}
              <Dropdown
                label="Category"
                value={category}
                onPress={() => setShowCategoryModal(true)}
                colors={colors}
              />

              {/* ACCOUNT */}
              <Dropdown
                label="Account / Wallet"
                value={account}
                onPress={() => setShowAccountModal(true)}
                colors={colors}
                icon
              />

              {/* DATE */}
              <Dropdown
                label="Date"
                value={date.toDateString()}
                onPress={() => setShowDate(true)}
                colors={colors}
              />

              {showDate && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  onChange={(e, selected) => {
                    setShowDate(false);
                    if (selected) setDate(selected);
                  }}
                />
              )}

              {/* NOTES */}
              <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
              <View style={[styles.notesBox, { backgroundColor: colors.inputBackground }]}>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="e.g. dinner, uber ride..."
                  multiline
                  style={{ color: colors.text }}
                />
              </View>

              {/* SAVE */}
              <LinearGradient colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#FF6B6B", "#4ECDC4"]} style={styles.saveBtn}>
                <AnimatedButton onPress={saveTransaction}>
                  <Text style={styles.saveText}>
                    {loading ? "Saving..." : "Save Transaction"}
                  </Text>
                </AnimatedButton>
              </LinearGradient>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* MODALS */}
        {showCategoryModal && (
          <ListModal
            title="Select Category"
            list={categories}
            onSelect={(cat: string) => {
              setCategory(cat);
              setIsManualCategory(true);
            }}
            onClose={() => setShowCategoryModal(false)}
            colors={colors}
            scheme={scheme}
          />
        )}

        {showAccountModal && (
          <ListModal
            title="Select Account"
            list={accounts}
            onSelect={setAccount}
            onClose={() => setShowAccountModal(false)}
            colors={colors}
            scheme={scheme}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

/* ================= POPUP SELECT LIST ================= */
const ListModal = ({ title, list, onSelect, onClose, colors, scheme }: any) => {
  const slide = useRef(new Animated.Value(300)).current;

  React.useEffect(() => {
    Animated.spring(slide, {
      toValue: 0,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.modalOverlay}>
      <Animated.View
        style={[
          styles.modalBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            transform: [{ translateY: slide }],
          },
        ]}
      >
        <View style={{ alignItems: "center", marginBottom: 10 }}>
          <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
        </View>

        <Text style={[styles.modalTitle, { color: colors.text }]}>{title}</Text>

        <ScrollView style={{ maxHeight: 300 }}>
          {list.map((v: string) => (
            <AnimatedButton
              key={v}
              style={({ pressed }: any) => [
                styles.modalItem,
                { backgroundColor: pressed ? colors.inputBackground : "transparent" },
              ]}
              onPress={() => {
                onSelect(v);
                onClose();
              }}
            >
              <Text style={{ color: colors.text }}>{v}</Text>
            </AnimatedButton>
          ))}
        </ScrollView>

        <LinearGradient
          colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#FF6B6B", "#4ECDC4"]}
          style={styles.cancelBtn}
        >
          <AnimatedButton onPress={onClose}>
            <Text style={styles.cancelText}>Close</Text>
          </AnimatedButton>
        </LinearGradient>
      </Animated.View>
    </View>
  );
};

/* ================= DROPDOWN ================= */
const Dropdown = ({ label, value, onPress, colors, icon }: any) => (
  <View style={{ marginTop: 16 }}>
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

    <AnimatedButton
      onPress={onPress}
      style={[styles.dropBox, { backgroundColor: colors.inputBackground }]}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ flex: 1, color: colors.text }}>{value}</Text>
        {icon && <Ionicons name="wallet-outline" size={20} color={colors.text} />}
      </View>
    </AnimatedButton>
  </View>
);

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, paddingTop: 35 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 22, fontWeight: "900" },

  card: { marginTop: 25, padding: 20, borderRadius: 25, borderWidth: 1 },

  typeRow: { flexDirection: "row", gap: 10 },
  typeBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },

  label: { fontWeight: "900", marginBottom: 6 },

  amountBox: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 14 },

  dropBox: { padding: 14, borderRadius: 16 },

  notesBox: { padding: 14, borderRadius: 16, minHeight: 60 },

  saveBtn: { marginTop: 20, paddingVertical: 16, borderRadius: 18, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "900", fontSize: 17 },

  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalBox: {
    width: "100%",
    padding: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    marginBottom: 20,
  },
  modalHandle: { width: 60, height: 6, borderRadius: 20 },
  modalTitle: { fontSize: 18, fontWeight: "900", marginBottom: 10 },
  modalItem: { padding: 12, borderRadius: 10 },

  cancelBtn: { marginTop: 10, paddingVertical: 12, borderRadius: 15 },
  cancelText: { color: "#fff", textAlign: "center", fontWeight: "900" },
});
