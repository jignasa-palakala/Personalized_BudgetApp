import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Tabs, useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";

export default function TabsLayout() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerTitle: "",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },

          headerRight: () => (
            <Pressable
              onPress={() => router.push("/profile")}
              style={{ marginRight: 16 }}
            >
              <Ionicons
                name="person-circle-outline"
                size={30}
                color={colors.primary}
              />
            </Pressable>
          ),

          tabBarShowLabel: true,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.text + "88",

          tabBarStyle: {
            height: 72,
            paddingBottom: 18,
            paddingTop: 6,
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            borderTopWidth: 0.6,
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            elevation: 12,
          },

          tabBarLabelStyle: { fontSize: 12, marginTop: -6 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color }) => (
              <Ionicons name="speedometer" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="transactions"
          options={{
            title: "Transactions",
            tabBarIcon: ({ color }) => (
              <Ionicons name="receipt" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: "Analytics",
            tabBarIcon: ({ color }) => (
              <Ionicons name="analytics" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="import"
          options={{
            title: "Import",
            tabBarIcon: ({ color }) => (
              <Ionicons name="cloud-upload" size={24} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="categories"
          options={{
            title: "Categories",
            tabBarIcon: ({ color }) => (
              <Ionicons name="grid" size={24} color={color} />
            ),
          }}
        />
      </Tabs>

      {/* FLOATING ADD BUTTON — RIGHT ABOVE TABS */}
      <Pressable
        style={styles.fabContainer}
        onPress={() => router.push("/add-transaction")}
      >
        <LinearGradient
          colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#556B2F", "#A3B18A"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fab}
        >
          <Ionicons name="add" size={38} color="#fff" />
        </LinearGradient>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: "absolute",

    // 👇 Keeps it above tab bar & to the right
    bottom: 95,       // adjust higher/lower if needed
    right: 24,

    zIndex: 20,
  },

  fab: {
    width: 74,
    height: 74,
    borderRadius: 37,
    justifyContent: "center",
    alignItems: "center",

    elevation: 16,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
});
