import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AlertsPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { checkBudgetAlerts, categories } = useBudget();
  const [running, setRunning] = useState(false);

  const runChecks = async () => {
    setRunning(true);
    try {
      await checkBudgetAlerts();
    } catch (e) {
      console.error(e);
    }
    setRunning(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Budget Alerts</Text>

        <TouchableOpacity style={[styles.runBtn, { backgroundColor: colors.primary }]} onPress={runChecks}>
          <Text style={{ color: '#fff' }}>{running ? 'Checking...' : 'Run Checks Now'}</Text>
        </TouchableOpacity>

        <View style={{ height: 12 }} />
        <Text style={{ color: colors.text + '80', marginBottom: 8 }}>Tracked Categories</Text>
        {categories.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No categories defined</Text>
        ) : (
          categories.map(c => (
            <View key={c.id} style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={{ color: colors.text }}>{c.name}</Text>
              <Text style={{ color: colors.text + '80' }}>Limit: ₹{c.limit}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12 },
  runBtn: { padding: 12, borderRadius: 10, alignItems: 'center' },
  card: { padding: 12, borderRadius: 8, marginBottom: 8 },
});
