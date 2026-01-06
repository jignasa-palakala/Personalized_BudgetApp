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
      
      if (result.alerts.length === 0) {
        Alert.alert('All Good!', 'No budget alerts at this time. All budgets are within limits.');
      } else {
        Alert.alert(
          `Found ${result.alerts.length} Alert(s)`,
          result.alerts.join('\n\n') + 
          (result.notificationsSent > 0 ? `\n\n📱 Sent ${result.notificationsSent} notification(s)` : ''),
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
        
        {/* Budget Categories Status */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Budget Categories</Text>
        {categories.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No categories defined</Text>
        ) : (
          categories.map(c => {
            const percentage = c.limit > 0 ? (c.spent / c.limit) * 100 : 0;
            const isAlert = percentage >= 90;
            return (
              <View key={c.id} style={[styles.card, { 
                backgroundColor: colors.card,
                borderLeftWidth: isAlert ? 4 : 0,
                borderLeftColor: isAlert ? '#EF4444' : 'transparent',
              }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.categoryName, { color: colors.text }]}>{c.name}</Text>
                  <Text style={{ color: colors.text + '80', fontSize: 12, marginTop: 4 }}>
                    ₹{c.spent.toFixed(2)} / ₹{c.limit.toFixed(2)} ({percentage.toFixed(1)}%)
                  </Text>
                  <View style={[styles.progressBar, { backgroundColor: colors.text + '20' }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: isAlert ? '#EF4444' : colors.primary,
                        },
                      ]}
                    />
                  </View>
                  {isAlert && (
                    <Text style={[styles.alertText, { color: '#EF4444' }]}>
                      {percentage >= 100 ? '⚠️ Budget Exceeded!' : '⚠️ Budget Alert'}
                    </Text>
                  )}
                </View>
              </View>
            );
          })
        )}

        {/* Upcoming Recurring Transactions */}
        <View style={{ height: 24 }} />
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming Recurring Transactions</Text>
        {recurringTransactions.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No recurring transactions</Text>
        ) : (
          recurringTransactions.slice(0, 5).map(rt => {
            const nextDate = new Date(rt.nextDate);
            const now = new Date();
            const daysUntilDue = Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            const isDueSoon = daysUntilDue <= 1;
            
            return (
              <View key={rt.id} style={[styles.card, { 
                backgroundColor: colors.card,
                borderLeftWidth: isDueSoon ? 4 : 0,
                borderLeftColor: isDueSoon ? '#FF9800' : 'transparent',
              }]}>
                <Text style={[styles.categoryName, { color: colors.text }]}>
                  {rt.description || rt.category}
                </Text>
                <Text style={{ color: colors.text + '80', fontSize: 12, marginTop: 4 }}>
                  ₹{rt.amount.toFixed(2)} • {rt.frequency} • {nextDate.toLocaleDateString()}
                </Text>
                {isDueSoon && (
                  <Text style={[styles.alertText, { color: '#FF9800' }]}>
                    ⚠️ Due {daysUntilDue === 0 ? 'today' : 'tomorrow'}
                  </Text>
                )}
              </View>
            );
          })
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
