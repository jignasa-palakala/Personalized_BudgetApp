import CategoriesChart from "@/components/categories-chart";
import { darkColors, lightColors } from "@/constants/colors";
import { useTransactions } from "@/contexts/TransactionContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { generateCategoriesPDF } from "@/utils/categoriesPdfGenerator";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../contexts/AuthContext";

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

  const { transactions } = useTransactions();

  const handleDownloadPDF = async () => {
    await generateCategoriesPDF(transactions);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Categories</Text>
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: colors.primary }]}
            onPress={handleDownloadPDF}
          >
            <Ionicons name="download-outline" size={18} color="white" />
            <Text style={styles.downloadText}>Export PDF</Text>
          </TouchableOpacity>
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  downloadText: {
    color: 'white',
    marginLeft: 6,
    fontWeight: '500',
    fontSize: 14,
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
