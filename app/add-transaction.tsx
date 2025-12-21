// --- SAME IMPORTS ---
import { darkColors, lightColors } from "@/constants/colors";
import { auth, db } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
    addDoc,
    collection,
    serverTimestamp,
} from "firebase/firestore";
import { useRef, useState } from "react";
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

const categories = [
  "Food",
  "Shopping",
  "Bills",
  "Travel",
  "Rent",
  "Salary",
  "Investment",
];

const accounts = ["Cash", "Bank", "Credit Card", "Wallet"];

/* -------- Animated Button -------- */
function AnimatedButton({ children, onPress, style }: any) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable onPressIn={pressIn} onPressOut={pressOut} onPress={onPress} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

/* -------- MAIN -------- */
export default function AddTransaction() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [type, setType] =
    useState<"expense" | "income" | "transfer">("expense");

  const [category, setCategory] = useState("Food");
  const [account, setAccount] = useState("Cash");

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const [date, setDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);

  const [loading, setLoading] = useState(false);

  const saveTransaction = async () => {
    if (!amount) return;
    try {
      setLoading(true);
      await addDoc(
        collection(db, "users", auth.currentUser!.uid, "transactions"),
        {
          amount: Number(amount),
          type,
          category,
          account,
          note,
          date: date.getTime(),
          createdAt: serverTimestamp(),
        }
      );
      router.back();
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  /* -------- POPUP -------- */
  const ListModal = ({ title, list, onSelect, onClose }: any) => {
    const slide = useRef(new Animated.Value(300)).current;

    Animated.spring(slide, {
      toValue: 0,
      useNativeDriver: true,
      speed: 20,
    }).start();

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

          <ScrollView style={{ maxHeight: 280 }}>
            {list.map((c: string) => (
              <Pressable
                key={c}
                onPress={() => {
                  onSelect(c);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.modalItem,
                  { backgroundColor: pressed ? colors.inputBackground : "transparent" },
                ]}
              >
                <Text style={{ color: colors.text, fontSize: 16 }}>{c}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <LinearGradient
            colors={["#BE185D", "#F97316"]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 0 }}
            style={styles.cancelButton}
          >
            <AnimatedButton onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </AnimatedButton>
          </LinearGradient>
        </Animated.View>
      </View>
    );
  };

  return (
    <LinearGradient
      colors={
        scheme === "dark"
          ? ["#0F172A", "#1E293B"]
          : ["#F0F9FF", "#ECFEFF"]
      }
      style={{ flex: 1 }}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* HEADER */}
            <View style={styles.header}>
              <Pressable onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={28} color={colors.text} />
              </Pressable>

              <Text style={[styles.headerTitle, { color: colors.text }]}>Add Transaction</Text>

              <Ionicons name="sparkles-outline" size={22} color={colors.text} />
            </View>

            {/* CARD */}
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* TYPE */}
              <View style={styles.typeRow}>
                {["expense", "income", "transfer"].map((t) => (
                  <AnimatedButton
                    key={t}
                    onPress={() => setType(t as any)}
                    style={[
                      styles.typeButton,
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
                    <Text
                      style={{
                        fontWeight: "900",
                        color:
                          t === "expense"
                            ? "#B91C1C"
                            : t === "income"
                            ? "#065F46"
                            : "#3730A3",
                      }}
                    >
                      {t.toUpperCase()}
                    </Text>
                  </AnimatedButton>
                ))}
              </View>

              {/* AMOUNT (REDUCED HEIGHT + ₹ ICON + DEFAULT) */}
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.label, { color: colors.text }]}>Amount</Text>

                <View style={[styles.amountBox, { backgroundColor: colors.inputBackground }]}>
                  <TextInput
                    keyboardType="numeric"
                    value={amount}
                    onChangeText={setAmount}
                    placeholder="0.00"
                    placeholderTextColor={colors.inputPlaceholder}
                    style={{
                      color: colors.text,
                      fontSize: 18,
                      flex: 1,
                    }}
                  />
                  <Text style={{ fontSize: 18, color: colors.text }}>₹</Text>
                </View>
              </View>

              {/* CATEGORY */}
              <Dropdown label="Category" value={category} onPress={() => setShowCategoryModal(true)} colors={colors} />

              {/* ACCOUNT */}
              <Dropdown label="Account / Wallet" value={account} onPress={() => setShowAccountModal(true)} colors={colors} icon />

              {/* DATE */}
              <Dropdown label="Date" value={date.toDateString()} onPress={() => setShowDate(true)} colors={colors} />

              {showDate && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowDate(false);
                    if (selectedDate) setDate(selectedDate);
                  }}
                />
              )}

              {/* NOTES (Keyboard Safe Now) */}
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.label, { color: colors.text }]}>Description / Notes</Text>

                <View style={[styles.inputWrapper, { backgroundColor: colors.inputBackground }]}>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder="e.g. Dinner, Uber ride"
                    placeholderTextColor={colors.inputPlaceholder}
                    multiline
                    style={{
                      color: colors.text,
                      fontSize: 16,
                      minHeight: 50,
                    }}
                  />
                </View>
              </View>

              {/* SAVE */}
              <LinearGradient
                colors={["#065F46", "#A7F3D0"]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 0 }}
                style={styles.saveButton}
              >
                <AnimatedButton onPress={saveTransaction} style={{ width: "100%", alignItems: "center" }}>
                  <Text style={styles.saveText}>{loading ? "Saving..." : "Save Transaction"}</Text>
                </AnimatedButton>
              </LinearGradient>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* POPUPS */}
        {showCategoryModal && (
          <ListModal title="Select Category" list={categories} onSelect={setCategory} onClose={() => setShowCategoryModal(false)} />
        )}

        {showAccountModal && (
          <ListModal title="Select Account" list={accounts} onSelect={setAccount} onClose={() => setShowAccountModal(false)} />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

/* -------- Dropdown Component -------- */
const Dropdown = ({ label, value, onPress, colors, icon }: any) => (
  <View style={{ marginTop: 16 }}>
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

    <AnimatedButton
      onPress={onPress}
      style={[styles.inputWrapper, { backgroundColor: colors.inputBackground }]}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text style={{ color: colors.text, flex: 1 }}>{value}</Text>
        {icon && <Ionicons name="wallet-outline" size={20} color={colors.text} />}
      </View>
    </AnimatedButton>
  </View>
);

/* -------- STYLES -------- */
const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, paddingTop: 28 },

  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 22, fontWeight: "900" },

  card: {
    marginTop: 35,
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
  },

  typeRow: { flexDirection: "row", gap: 10 },
  typeButton: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },

  label: { fontSize: 14, fontWeight: "900", marginBottom: 6 },

  amountBox: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
  },

  inputWrapper: {
    padding: 14,
    borderRadius: 16,
  },

  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  modalBox: {
    width: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    borderWidth: 1,
    marginBottom: 25, // ⬆️ lifted popup up
  },

  modalHandle: { width: 60, height: 6, borderRadius: 20 },
  modalTitle: { fontSize: 18, fontWeight: "900", marginBottom: 8 },
  modalItem: { paddingVertical: 12, paddingHorizontal: 10, borderRadius: 10, marginVertical: 3 },

  cancelButton: { marginTop: 8, paddingVertical: 12, borderRadius: 15 },
  cancelText: { textAlign: "center", color: "white", fontWeight: "900", fontSize: 16 },

  saveButton: { marginTop: 22, paddingVertical: 16, borderRadius: 18, alignItems: "center" },
  saveText: { color: "white", fontWeight: "900", fontSize: 17 },
});
