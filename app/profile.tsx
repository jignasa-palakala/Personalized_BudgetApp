import { darkColors, lightColors } from "@/constants/colors";
import { auth } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type ProfileData = {
  name: string;
  currency?: string;
  country?: string;
  profession?: string;
  dateOfBirth?: string;
};

export default function ProfileScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const user = auth.currentUser;

  const [profile, setProfile] = useState<ProfileData>({
    name: user?.displayName || "User",
  });

  useEffect(() => {
    const loadProfile = async () => {
      const stored = await AsyncStorage.getItem("profile");
      if (stored) setProfile(JSON.parse(stored));
    };
    loadProfile();
  }, []);

  const initials = profile.name.charAt(0).toUpperCase();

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
            {profile.name}
          </Text>

          <Text style={[styles.email, { color: colors.textSecondary }]}>
            {user?.email}
          </Text>
        </View>

        <Section title="Profile Details" colors={colors}>
          <Row label="Currency" value={profile.currency} colors={colors} />
          <Row label="Country" value={profile.country} colors={colors} />
          <Row label="Profession" value={profile.profession} colors={colors} />
          <Row label="Dob" value={profile.dateOfBirth} colors={colors} />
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
        
        {/* Bottom spacing to prevent overlap with navigation */}
        <View style={{ height: 80 }} />
      </ScrollView>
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
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
  },
  topHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color:'#ffffff'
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
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10 },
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
});
