import { darkColors, lightColors } from "@/constants/colors";
import { auth } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { CURRENCIES } from "@/utils/exchangeRates";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

type ProfileForm = {
  name: string;
  dateOfBirth: string;
  country: string;
  profession: string;
  currency: string;
};

export default function EditProfileScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const [form, setForm] = useState<ProfileForm>({
    name: auth.currentUser?.displayName || "",
    dateOfBirth: "",
    country: "",
    profession: "",
    currency: "",
  });

  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  useEffect(() => {
    const load = async () => {
      const stored = await AsyncStorage.getItem("profile");
      if (stored) {
        const parsed = JSON.parse(stored);
        setForm((prev) => ({
          ...prev,
          ...parsed, // merge safely
        }));
      }
    };
    load();
  }, []);

  const saveProfile = async () => {
    await AsyncStorage.setItem("profile", JSON.stringify(form));
    router.replace("/profile");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={{ backgroundColor: colors.background }}>
        <View style={styles.container}>
          <Text style={[styles.title, { color: colors.text }]}>
            Edit Profile
          </Text>

          <Input
            label="Full Name"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            colors={colors}
          />

          <Input
            label="Date of Birth (YYYY-MM-DD)"
            value={form.dateOfBirth}
            onChange={(v) => setForm({ ...form, dateOfBirth: v })}
            colors={colors}
          />

          <Input
            label="Country"
            value={form.country}
            onChange={(v) => setForm({ ...form, country: v })}
            colors={colors}
          />

          <Input
            label="Profession"
            value={form.profession}
            onChange={(v) => setForm({ ...form, profession: v })}
            colors={colors}
          />

          {/* Currency Selector */}
          <View style={styles.inputBlock}>
            <Text style={{ color: colors.textSecondary }}>Preferred Currency</Text>
            <TouchableOpacity
              onPress={() => setShowCurrencyModal(true)}
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  borderColor: colors.border,
                  justifyContent: 'center'
                },
              ]}
            >
              <Text style={{ color: form.currency ? colors.text : colors.textSecondary }}>
                {form.currency ? CURRENCIES.find(c => c.value === form.currency)?.label || form.currency : "Select Currency"}
              </Text>
            </TouchableOpacity>
          </View>

          <Pressable
            style={[styles.saveBtn, { backgroundColor: colors.primary }]}
            onPress={saveProfile}
          >
            <Text style={styles.saveText}>Save Changes</Text>
          </Pressable>
        </View>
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

            {CURRENCIES.map((c) => (
              <TouchableOpacity
                key={c.value}
                style={[
                  styles.currencyOption,
                  { backgroundColor: form.currency === c.value ? colors.primary + '20' : 'transparent' }
                ]}
                onPress={() => {
                  setForm({ ...form, currency: c.value });
                  setShowCurrencyModal(false);
                }}
              >
                <Text style={{ fontSize: 24, width: 40, textAlign: 'center', color: colors.text }}>{c.value}</Text>
                <Text style={{ fontSize: 16, color: colors.text, flex: 1 }}>{c.label}</Text>
                {form.currency === c.value && (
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
    </View>
  );
}

/* ---------- Reusable Input ---------- */

function Input({
  label,
  value,
  onChange,
  colors,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  colors: any;
}) {
  return (
    <View style={styles.inputBlock}>
      <Text style={{ color: colors.textSecondary }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBackground,
            color: colors.text,
            borderColor: colors.border,
          },
        ]}
      />
    </View>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 24 },
  inputBlock: { marginBottom: 16 },
  input: {
    height: 48,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 6,
    borderWidth: 1,
  },
  saveBtn: {
    marginTop: 30,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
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
