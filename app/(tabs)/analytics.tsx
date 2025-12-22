import AnalyticsChart from "@/components/analytics-chart";
import { darkColors, lightColors } from "@/constants/colors";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { SafeAreaView, ScrollView, StyleSheet, Text } from "react-native";

export default function AnalyticsScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Analytics
        </Text>

        <AnalyticsChart />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 10,
  },
});
