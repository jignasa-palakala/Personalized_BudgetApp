import CategoriesChart from "@/components/categories-chart";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../contexts/AuthContext";

import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";

export default function CategoriesScreen() {
  const { user } = useAuth();
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>
          Please sign in to view categories
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        <View style={[styles.content, { backgroundColor: colors.background }]}>
          <CategoriesChart />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
