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
          /* ================= HEADER ================= */
          headerShown: true,
          headerTitle: "",
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: colors.background,
          },

          // 🔹 PROFILE ICON (VISIBLE ON ALL TAB SCREENS)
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

          /* ================= TAB BAR ================= */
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

          tabBarLabelStyle: {
            fontSize: 12,
            marginTop: -6,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home-outline" size={size} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="charts"
          options={{
            title: "Charts",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="pie-chart-outline" size={size} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="analytics"
          options={{
            title: "Analytics",
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="stats-chart-outline"
                size={size}
                color={color}
              />
            ),
          }}
        />
      </Tabs>

      {/* ================= FLOATING ADD BUTTON ================= */}
      <Pressable
        style={styles.fabContainer}
        onPress={() => router.push("/add-transaction")}
      >
        <LinearGradient
          colors={["#4C6EF5", "#8B5CF6"]}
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
    bottom: 34,
    alignSelf: "center",
    zIndex: 10,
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
