import { darkColors, lightColors } from "@/constants/colors";
import { auth } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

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

        <Input
          label="Preferred Currency"
          value={form.currency}
          onChange={(v) => setForm({ ...form, currency: v })}
          colors={colors}
        />

        <Pressable
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={saveProfile}
        >
          <Text style={styles.saveText}>Save Changes</Text>
        </Pressable>
      </View>
    </ScrollView>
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
});
