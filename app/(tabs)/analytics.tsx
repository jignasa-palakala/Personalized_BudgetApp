import AnalyticsChart from "@/components/analytics-chart";
import AnalyticsSummary from "@/components/analytics-summary";
import CategoryPieChart from "@/components/category-pie-chart";
import { darkColors, lightColors } from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import { useTransactions } from "@/contexts/TransactionContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { generateExpensesPDF } from "@/utils/pdfGenerator";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function AnalyticsScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;

  const { transactions } = useTransactions();
  const { currency } = useAuth();

  const handleDownloadPDF = async () => {
    await generateExpensesPDF(transactions, currency);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            Analytics
          </Text>
          <TouchableOpacity
            style={[styles.downloadButton, { backgroundColor: colors.primary }]}
            onPress={handleDownloadPDF}
          >
            <Ionicons name="download-outline" size={20} color="white" />
            <Text style={styles.downloadText}>Export PDF</Text>
          </TouchableOpacity>
        </View>


        <AnalyticsSummary transactions={transactions} />

        <CategoryPieChart transactions={transactions} />

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Monthly Trends</Text>
        <AnalyticsChart />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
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
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 24,
    marginBottom: 12,
  },
});
