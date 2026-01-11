import ThemedAlert from '@/components/ThemedAlert';
import { darkColors, lightColors } from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { auth } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { convertAllUserData } from "@/utils/currencyConverter";
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function ProfileScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const router = useRouter();
  const { user, userProfile, updateProfile, currency } = useAuth();

  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Available currencies
  const currencies = [
    { label: "India (₹)", value: "₹", name: "INR" },
    { label: "USA ($)", value: "$", name: "USD" },
    { label: "Europe (€)", value: "€", name: "EUR" },
    { label: "UK (£)", value: "£", name: "GBP" },
    { label: "Japan (¥)", value: "¥", name: "JPY" },
  ];

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons?: any[];
  }>({ visible: false, title: '' });

  const hideAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

  const handleCurrencySelect = async (newCurrency: string) => {
    if (newCurrency === currency) {
      setShowCurrencyModal(false);
      return;
    }

    setAlertConfig({
      visible: true,
      title: "Change Currency",
      message: `Do you want to convert all your existing amounts from ${currency} to ${newCurrency}?`,
      buttons: [
        {
          text: "Cancel",
          style: "cancel",
          onPress: hideAlert
        },
        {
          text: "Change Symbol",
          onPress: async () => {
            hideAlert();
            updateCurrencyOnly(newCurrency);
          }
        },
        {
          text: "Convert All", // Shortened for button width
          style: "destructive",
          onPress: async () => {
            hideAlert();
            try {
              setLoading(true);
              setShowCurrencyModal(false);
              if (user?.uid) {
                await convertAllUserData(user.uid, currency, newCurrency);
              }
              await updateProfile({ currency: newCurrency });
              // We can use ThemedAlert for success too, but for now simple alert or just nothing?
              // The user asked for "alert boxes ... not themed can u fix that".
              // So I should replace "Success" alert too.
              setTimeout(() => {
                setAlertConfig({
                  visible: true,
                  title: "Success",
                  message: "All your data has been converted to " + newCurrency,
                  buttons: [{ text: "OK", style: 'default', onPress: hideAlert }]
                });
              }, 500);
            } catch (error) {
              setTimeout(() => {
                setAlertConfig({
                  visible: true,
                  title: "Error",
                  message: "Failed to convert data. Please try again.",
                  buttons: [{ text: "OK", style: 'default', onPress: hideAlert }]
                });
              }, 500);
              console.error(error);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    });
  };

  const updateCurrencyOnly = async (newCurrency: string) => {
    try {
      await updateProfile({ currency: newCurrency });
      setShowCurrencyModal(false);
    } catch (error) {
      console.error("Failed to update currency", error);
    }
  };

  const initials = (userProfile?.name || user?.displayName || "User").charAt(0).toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header with back button */}
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.topHeaderTitle}>Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={{ backgroundColor: colors.background }}>
        <View style={styles.header}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <Text style={[styles.name, { color: colors.text }]}>
            {userProfile?.name || user?.displayName || "User"}
          </Text>

          <Text style={[styles.email, { color: colors.textSecondary }]}>
            {user?.email}
          </Text>
        </View>


        <Section title="Profile Details" colors={colors}>
          <Row label="Name" value={userProfile?.name} colors={colors} />
          <Row label="Country" value={userProfile?.country} colors={colors} />
          <Row label="Profession" value={userProfile?.profession} colors={colors} />
          <Row label="Dob" value={userProfile?.dateOfBirth} colors={colors} />
          <TouchableOpacity onPress={() => setShowCurrencyModal(true)}>
            <View style={styles.row}>
              <Text style={{ color: colors.textSecondary }}>Currency</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ color: colors.primary, fontWeight: 'bold', fontSize: 18 }}>{currency}</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </TouchableOpacity>
        </Section>

        <View style={styles.actions}>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/edit-profile")}
          >
            <Text style={styles.primaryText}>Edit Profile</Text>
          </Pressable>

          <Pressable
            style={styles.logoutBtn}
            onPress={async () => {
              await signOut(auth);
              router.replace("/login");
            }}
          >
            <Text style={styles.logoutText}>Logout</Text>
          </Pressable>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 80 }} />
      </ScrollView>

      {/* CURRENCY MODAL */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Currency</Text>

            {currencies.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={[
                  styles.currencyOption,
                  { backgroundColor: currency === c.value ? colors.primary + '20' : 'transparent' }
                ]}
                onPress={() => handleCurrencySelect(c.value)}
              >
                <Text style={{ fontSize: 24, width: 40, textAlign: 'center', color: colors.text }}>{c.value}</Text>
                <Text style={{ fontSize: 16, color: colors.text, flex: 1 }}>{c.label}</Text>
                {currency === c.value && (
                  <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.border }]}
              onPress={() => setShowCurrencyModal(false)}
            >
              <Text style={{ color: colors.text }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Loading Overlay */}
      {loading && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }]}>
          <View style={{ padding: 20, backgroundColor: colors.card, borderRadius: 12, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={{ color: colors.text, marginTop: 10 }}>Converting Data...</Text>
          </View>
        </View>
      )}

      <ThemedAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onDismiss={hideAlert}
      />
    </View>
  );
}

/* ---------- UI ---------- */

function Section({ title, children, colors }: any) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        {children}
      </View>
    </View>
  );
}

function Row({ label, value, colors }: any) {
  return (
    <View style={styles.row}>
      <Text style={{ color: colors.textSecondary }}>{label}</Text>
      <Text style={{ color: colors.text }}>{value || "-"}</Text>
    </View>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 23,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
  },
  topHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff'
  },
  header: { alignItems: "center", paddingVertical: 30 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: "#fff", fontSize: 36, fontWeight: "800" },
  name: { fontSize: 22, fontWeight: "700", marginTop: 12 },
  email: { fontSize: 14, marginTop: 4 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  card: { borderRadius: 14, padding: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: 'rgba(0,0,0,0.05)' },
  actions: { padding: 20, gap: 14 },
  primaryBtn: { padding: 14, borderRadius: 12, alignItems: "center" },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  logoutBtn: {
    backgroundColor: "#EF4444",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  logoutText: { color: "#fff", fontWeight: "700", fontSize: 16 },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContainer: {
    borderRadius: 16,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 20,
    textAlign: 'center',
  },
  currencyOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  closeButton: {
    marginTop: 10,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
});
