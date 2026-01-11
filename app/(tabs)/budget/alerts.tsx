import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AlertsPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { checkBudgetAlerts, categories, recurringTransactions } = useBudget();
  const [running, setRunning] = useState(false);
  const [lastCheckResult, setLastCheckResult] = useState<{ alerts: string[]; notificationsSent: number } | null>(null);

  const runChecks = async () => {
    setRunning(true);
    try {
      const result = await checkBudgetAlerts();
      setLastCheckResult(result);

      setLastCheckResult(result);

      // If we manually ran it, we might want to force a refresh of the UI state too
      // But the context state drives the UI, so wait for that. 
      // result.alerts comes from the context's checkBudgetAlerts which calculates largely based on current state.

      if (result.alerts.length === 0) {
        Alert.alert('All Good!', 'No budget alerts at this time. All budgets are within limits.');
      } else {
        // Dedup alerts for display just in case
        const uniqueAlerts = Array.from(new Set(result.alerts));
        Alert.alert(
          `Found ${uniqueAlerts.length} Alert(s)`,
          uniqueAlerts.join('\n\n'),
          [{ text: 'OK' }]
        );
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', `Failed to check alerts: ${String(e)}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Budget Alerts</Text>

        <TouchableOpacity
          style={[styles.runBtn, { backgroundColor: colors.primary, opacity: running ? 0.7 : 1 }]}
          onPress={runChecks}
          disabled={running}
        >
          <Text style={{ color: '#fff', fontWeight: '600' }}>
            {running ? 'Checking...' : 'Run Checks Now'}
          </Text>
        </TouchableOpacity>

        {/* Last Check Result */}
        {lastCheckResult && (
          <View style={[styles.resultCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.resultTitle, { color: colors.text }]}>Last Check Result</Text>
            {lastCheckResult.alerts.length === 0 ? (
              <Text style={[styles.resultText, { color: '#10B981' }]}>✓ No alerts found</Text>
            ) : (
              <>
                <Text style={[styles.resultText, { color: '#EF4444' }]}>
                  Found {lastCheckResult.alerts.length} alert(s)
                </Text>
                {lastCheckResult.notificationsSent > 0 && (
                  <Text style={[styles.resultText, { color: colors.text + '80' }]}>
                    📱 {lastCheckResult.notificationsSent} notification(s) sent
                  </Text>
                )}
              </>
            )}
          </View>
        )}

        <View style={{ height: 12 }} />

        {/* Hints */}
        {!lastCheckResult && (
          <View style={{ marginTop: 20, alignItems: 'center' }}>
            <Text style={{ color: colors.text + '80', textAlign: 'center' }}>
              Tap "Run Checks Now" to scan for budget limits and upcoming bills.
            </Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  runBtn: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  resultCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  resultText: {
    fontSize: 14,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  alertText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});
