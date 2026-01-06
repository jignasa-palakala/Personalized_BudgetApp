import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SavingsPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { savingsGoals, addSavingsGoal, addToSavings, deleteSavingsGoal } = useBudget();

  const [isAdding, setIsAdding] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', targetDate: '', category: '' });

  const handleAdd = async () => {
    if (!form.name || !form.targetAmount) return Alert.alert('Error', 'Please enter name and target');
    await addSavingsGoal({ name: form.name, targetAmount: Number(form.targetAmount), currentAmount: 0, targetDate: form.targetDate || '', category: form.category });
    setForm({ name: '', targetAmount: '', targetDate: '', category: '' });
    setIsAdding(false);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}> 
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[styles.title, { color: colors.text }]}>Savings Goals</Text>

        <TouchableOpacity style={[styles.addButton, { backgroundColor: colors.primary }]} onPress={() => setIsAdding(v => !v)}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addButtonText}>{isAdding ? 'Cancel' : 'Add Goal'}</Text>
        </TouchableOpacity>

        {isAdding && (
          <View style={[styles.form, { backgroundColor: colors.card }] }>
            <TextInput placeholder="Name" placeholderTextColor={colors.text + '80'} value={form.name} onChangeText={t => setForm(s => ({...s, name: t}))} style={[styles.input, { color: colors.text }]} />
            <TextInput placeholder="Target Amount" keyboardType="numeric" placeholderTextColor={colors.text + '80'} value={form.targetAmount} onChangeText={t => setForm(s => ({...s, targetAmount: t}))} style={[styles.input, { color: colors.text }]} />
            <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary }]} onPress={handleAdd}><Text style={{ color: '#fff' }}>Save</Text></TouchableOpacity>
          </View>
        )}

        <View style={{ height: 12 }} />

        {savingsGoals.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No savings goals yet</Text>
        ) : (
          savingsGoals.map(g => (
            <View key={g.id} style={[styles.card, { backgroundColor: colors.card }] }>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{g.name}</Text>
                <Text style={{ color: colors.text + '80' }}>₹{g.currentAmount} / ₹{g.targetAmount}</Text>
                <Text style={{ color: colors.text + '80' }}>Target: {g.targetDate}</Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => addToSavings(g.id, 100)} style={{ marginRight: 8 }}>
                  <Ionicons name="add" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteSavingsGoal(g.id)}>
                  <Ionicons name="trash" size={20} color="#F44336" />
                </TouchableOpacity>
              </View>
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
});
