import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Modal, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function RecurringPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { categories, recurringTransactions, addRecurringTransaction, deleteRecurringTransaction, updateRecurringTransaction, processRecurringTransactions } = useBudget();
  const { addTransaction, refreshTransactions } = useTransactions();

  const [isAdding, setIsAdding] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [form, setForm] = useState({ type: 'expense', amount: '', category: '', description: '', frequency: 'monthly', nextDate: '' });

  // Get available categories (budget categories + default ones)
  const availableCategories = useMemo(() => {
    const budgetCatNames = categories.map(c => c.name.toLowerCase());
    const defaultCats = ['food', 'groceries', 'shopping', 'rent', 'healthcare', 'travel', 'personal', 'education', 'entertainment', 'utilities', 'others'];
    const allCats = [...new Set([...budgetCatNames, ...defaultCats])];
    return allCats.sort();
  }, [categories]);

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

        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.primary, flex: 1 }]}
            onPress={() => setIsAdding(v => !v)}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addButtonText}>{isAdding ? 'Cancel' : 'Add Recurring'}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.processButton, { backgroundColor: colors.primary + '20', borderColor: colors.primary, borderWidth: 1 }]}
            onPress={async () => {
              setProcessing(true);
              try {
                const processedCount = await processRecurringTransactions(addTransaction);
                await refreshTransactions();
                Alert.alert(
                  'Success',
                  processedCount > 0 
                    ? `Processed ${processedCount} recurring transaction(s). They've been added to your transaction history.`
                    : 'No recurring transactions were due at this time.'
                );
              } catch (error) {
                Alert.alert('Error', `Failed to process: ${String(error)}`);
              } finally {
                setProcessing(false);
              }
            }}
            disabled={processing}
          >
            <Ionicons name="refresh" size={18} color={colors.primary} />
            <Text style={[styles.processButtonText, { color: colors.primary }]}>
              {processing ? 'Processing...' : 'Process Now'}
            </Text>
          </TouchableOpacity>
        </View>

        {isAdding && (
          <View style={[styles.form, { backgroundColor: colors.card }] }>
            <Text style={[styles.label, { color: colors.text }]}>Type</Text>
            <View style={styles.typeRow}>
              {['expense', 'income'].map(t => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeButton,
                    { backgroundColor: form.type === t ? colors.primary : colors.background },
                  ]}
                  onPress={() => setForm(s => ({...s, type: t as any}))}
                >
                  <Text style={{ color: form.type === t ? '#fff' : colors.text, fontWeight: '600' }}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
            <TextInput 
              placeholder="Amount" 
              keyboardType="numeric" 
              placeholderTextColor={colors.text + '80'} 
              value={form.amount} 
              onChangeText={t => setForm(s => ({...s, amount: t}))} 
              style={[styles.input, { color: colors.text }]} 
            />
            
            <Text style={[styles.label, { color: colors.text }]}>Category</Text>
            <TouchableOpacity 
              onPress={() => setShowCategoryModal(true)}
              style={[styles.input, { backgroundColor: colors.background, justifyContent: 'center' }]}
            >
              <Text style={{ color: form.category ? colors.text : colors.text + '80' }}>
                {form.category || 'Select Category'}
              </Text>
            </TouchableOpacity>
            
            <Text style={[styles.label, { color: colors.text }]}>Description</Text>
            <TextInput 
              placeholder="Description (optional)" 
              placeholderTextColor={colors.text + '80'} 
              value={form.description} 
              onChangeText={t => setForm(s => ({...s, description: t}))} 
              style={[styles.input, { color: colors.text }]} 
            />
            
            <Text style={[styles.label, { color: colors.text }]}>Frequency</Text>
            <View style={styles.typeRow}>
              {['daily', 'weekly', 'monthly'].map(f => (
                <TouchableOpacity
                  key={f}
                  style={[
                    styles.typeButton,
                    { backgroundColor: form.frequency === f ? colors.primary : colors.background },
                  ]}
                  onPress={() => setForm(s => ({...s, frequency: f as any}))}
                >
                  <Text style={{ color: form.frequency === f ? '#fff' : colors.text, fontWeight: '600' }}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={[styles.label, { color: colors.text }]}>Next Date (YYYY-MM-DD)</Text>
            <TextInput 
              placeholder="2024-01-15" 
              placeholderTextColor={colors.text + '80'} 
              value={form.nextDate} 
              onChangeText={t => setForm(s => ({...s, nextDate: t}))} 
              style={[styles.input, { color: colors.text }]} 
            />
            
            <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary }]} onPress={handleAdd}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Save</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Category Selection Modal */}
        <Modal
          visible={showCategoryModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowCategoryModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Select Category</Text>
              <ScrollView style={{ maxHeight: 400 }}>
                {availableCategories.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.modalItem, { backgroundColor: form.category === cat ? colors.primary + '20' : 'transparent' }]}
                    onPress={() => {
                      setForm(s => ({...s, category: cat}));
                      setShowCategoryModal(false);
                    }}
                  >
                    <Text style={[styles.modalItemText, { color: colors.text }]}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TouchableOpacity 
                style={[styles.modalCloseButton, { backgroundColor: colors.primary }]}
                onPress={() => setShowCategoryModal(false)}
              >
                <Text style={{ color: '#fff', fontWeight: '600' }}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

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
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 10 },
  addButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600' },
  processButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 10 },
  processButtonText: { marginLeft: 8, fontWeight: '600' },
  form: { padding: 16, borderRadius: 12, marginTop: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', padding: 12, borderRadius: 8, marginBottom: 8, minHeight: 44 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  typeButton: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
  saveButton: { padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 8 },
  cardTitle: { fontWeight: '700' },
  deleteBtn: { padding: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  modalItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 4,
  },
  modalItemText: {
    fontSize: 16,
  },
  modalCloseButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
});
