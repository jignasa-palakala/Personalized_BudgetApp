import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";

export default function TabsLayout() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const [menuVisible, setMenuVisible] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerTitle: "",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },

          headerLeft: () => (
            <Pressable
              onPress={() => setMenuVisible(true)}
              style={{ marginLeft: 12 }}
            >
              <Ionicons name="menu" size={26} color={scheme === "dark" ? "#38BDF8" : "#E74C3C"} />
            </Pressable>
          ),

          headerRight: () => (
            <Pressable
              onPress={() => router.push("/profile")}
              style={{ marginRight: 16 }}
            >
              <Ionicons
                name="person-circle-outline"
                size={30}
                color={scheme === "dark" ? "#38BDF8" : "#E74C3C"}
              />
            </Pressable>
          ),

          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.text + "88",
          tabBarLabelStyle: { fontSize: 12, marginTop: -6 },

          tabBarStyle: {
            height: 80,
            paddingTop: 6,
            paddingBottom:40,
            backgroundColor: colors.card,
            borderTopColor: colors.card,
            borderTopWidth: 0.6,
            elevation: 12,
            marginBottom: 0,
          },
        }}
      >
        {/* DASHBOARD */}
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color }) => (
              <Ionicons name="speedometer" size={24} color={color} />
            ),
          }}
        />

        {/* TRANSACTIONS */}
        <Tabs.Screen
          name="transactions"
          options={{
            title: "Transactions",
            tabBarIcon: ({ color }) => (
              <Ionicons name="receipt" size={24} color={color} />
            ),
          }}
        />

        {/* IMPORT */}
        <Tabs.Screen
          name="import"
          options={{
            title: "Import",
            tabBarIcon: ({ color }) => (
              <Ionicons name="cloud-upload" size={24} color={color} />
            ),
          }}
        />

        {/* ✅ CATEGORIES TAB */}
        <Tabs.Screen
          name="categories"
          options={{
            title: "Categories",
            tabBarIcon: ({ color }) => (
              <Ionicons name="grid" size={24} color={color} />
            ),
          }}
        />

        {/* ✅ ANALYTICS TAB */}
        <Tabs.Screen
          name="analytics"
          options={{
            title: "Analytics",
            tabBarIcon: ({ color }) => (
              <Ionicons name="stats-chart" size={24} color={color} />
            ),
          }}
        />

        {/* ❌ HIDE ALL BUDGET ROUTES */}
        <Tabs.Screen name="budget/index" options={{ href: null }} />
        <Tabs.Screen name="budget/alerts" options={{ href: null }} />
        <Tabs.Screen name="budget/savings" options={{ href: null }} />
        <Tabs.Screen name="budget/recurring" options={{ href: null }} />
        <Tabs.Screen name="budget/categories" options={{ href: null }} />
      </Tabs>

      {/* FLOATING ADD BUTTON */}
      <Pressable
        style={styles.fabContainer}
        onPress={() => router.push("/add-transaction")}
      >
        <View style={[styles.fab, { backgroundColor: scheme === "dark" ? "#0EA5E9" : "#FF6B6B" }]}>
          <Ionicons name="add" size={38} color="#fff" />
        </View>
      </Pressable>

      {/* MENU */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.menuOverlay}>
          <View
            style={[
              styles.menuContainer,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.menuTitle, { color: colors.text }]}>
              Menu
            </Text>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                router.push("/(tabs)/budget");
              }}
            >
              <Ionicons name="wallet" size={18} color={colors.primary} />
              <Text style={[styles.menuItemText, { color: colors.text }]}>
                Budget
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                router.push("/profile");
              }}
            >
              <Ionicons
                name="person-circle-outline"
                size={18}
                color={colors.primary}
              />
              <Text style={[styles.menuItemText, { color: colors.text }]}>
                Profile
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuClose}
              onPress={() => setMenuVisible(false)}
            >
              <Text style={{ color: colors.text + "80" }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: "absolute",
    bottom: 100,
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
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingTop: 60,
    paddingHorizontal: 12,
  },
  menuContainer: {
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  menuItemText: {
    marginLeft: 10,
    fontSize: 15,
  },
  menuClose: {
    alignItems: "center",
    marginTop: 10,
    paddingVertical: 6,
  },
});
