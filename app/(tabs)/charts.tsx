import { View, Text, StyleSheet } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { darkColors, lightColors } from "@/constants/colors";

export default function ChartsScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>
        Charts
      </Text>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text }}>
          Expense Distribution
        </Text>
        <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
          Chart visualization will be added in future updates.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text }}>
          Income vs Expense
        </Text>
        <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
          Visual insights coming soon.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 20,
  },
  card: {
    padding: 20,
    borderRadius: 14,
    marginBottom: 16,
  },
});
