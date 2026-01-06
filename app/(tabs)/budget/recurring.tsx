import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function RecurringPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { recurringTransactions, addRecurringTransaction, deleteRecurringTransaction, updateRecurringTransaction } = useBudget();

  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ type: 'expense', amount: '', category: '', description: '', frequency: 'monthly', nextDate: '' });

  const handleAdd = async () => {
    if (!form.amount || !form.category || !form.nextDate) {
      Alert.alert('Error', 'Please fill amount, category and next date');
      return;
    }
    try {
      await addRecurringTransaction({
        type: form.type as any,
        amount: Number(form.amount),
        category: form.category,
        description: form.description,
        frequency: form.frequency as any,
        nextDate: form.nextDate,
      });
      setForm({ type: 'expense', amount: '', category: '', description: '', frequency: 'monthly', nextDate: '' });
      setIsAdding(false);
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Recurring Transactions</Text>

        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={() => setIsAdding(v => !v)}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addButtonText}>{isAdding ? 'Cancel' : 'Add Recurring'}</Text>
        </TouchableOpacity>

        {isAdding && (
          <View style={[styles.form, { backgroundColor: colors.card }] }>
            <TextInput placeholder="Amount" keyboardType="numeric" placeholderTextColor={colors.text + '80'} value={form.amount} onChangeText={t => setForm(s => ({...s, amount: t}))} style={[styles.input, { color: colors.text }]} />
            <TextInput placeholder="Category" placeholderTextColor={colors.text + '80'} value={form.category} onChangeText={t => setForm(s => ({...s, category: t}))} style={[styles.input, { color: colors.text }]} />
            <TextInput placeholder="Next Date (YYYY-MM-DD)" placeholderTextColor={colors.text + '80'} value={form.nextDate} onChangeText={t => setForm(s => ({...s, nextDate: t}))} style={[styles.input, { color: colors.text }]} />
            <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary }]} onPress={handleAdd}><Text style={{ color: '#fff' }}>Save</Text></TouchableOpacity>
          </View>
        )}

        <View style={{ height: 12 }} />
        {recurringTransactions.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No recurring transactions</Text>
        ) : (
          recurringTransactions.map(r => (
            <View key={r.id} style={[styles.card, { backgroundColor: colors.card }] }>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{r.description || r.category}</Text>
                <Text style={{ color: colors.text + '80' }}>{r.frequency} • ₹{r.amount}</Text>
                <Text style={{ color: colors.text + '80' }}>Next: {r.nextDate}</Text>
              </View>

              <TouchableOpacity onPress={() => deleteRecurringTransaction(r.id)} style={styles.deleteBtn}>
                <Ionicons name="trash" size={18} color="#F44336" />
              </TouchableOpacity>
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
  addButton: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10 },
  addButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600' },
  form: { padding: 12, borderRadius: 10, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', padding: 10, borderRadius: 8, marginBottom: 8 },
  saveButton: { padding: 10, borderRadius: 8, alignItems: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 8 },
  cardTitle: { fontWeight: '700' },
  deleteBtn: { padding: 8 },
});
