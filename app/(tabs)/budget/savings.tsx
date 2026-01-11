import { darkColors, lightColors } from '@/constants/colors';
import { useBudget } from '@/contexts/BudgetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Modal, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SavingsPage() {
  const colors = useColorScheme() === 'dark' ? darkColors : lightColors;
  const { categories, savingsGoals, addSavingsGoal, addToSavings, deleteSavingsGoal } = useBudget();

  const [isAdding, setIsAdding] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', targetDate: '', category: '' });

  // State for Add Funds Modal
  const [addFundsModal, setAddFundsModal] = useState<{ visible: boolean; goalId: string | null; goalName: string }>({
    visible: false,
    goalId: null,
    goalName: ''
  });
  const [addAmount, setAddAmount] = useState('');

  // Get available categories (budget categories + default ones)
  const availableCategories = useMemo(() => {
    const budgetCatNames = categories.map(c => c.name.toLowerCase());
    const defaultCats = ['savings', 'emergency', 'vacation', 'investment', 'other'];
    const allCats = [...new Set([...budgetCatNames, ...defaultCats])];
    return allCats.sort();
  }, [categories]);

  const handleAdd = async () => {
    if (!form.name || !form.targetAmount) return Alert.alert('Error', 'Please enter name and target');
    await addSavingsGoal({ name: form.name, targetAmount: Number(form.targetAmount), currentAmount: 0, targetDate: form.targetDate || '', category: form.category });
    setForm({ name: '', targetAmount: '', targetDate: '', category: '' });
    setIsAdding(false);
  };

  const handleConfirmAddFunds = async () => {
    if (!addFundsModal.goalId || !addAmount) return;

    const numAmount = parseFloat(addAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive number.");
      return;
    }

    await addToSavings(addFundsModal.goalId, numAmount);
    setAddFundsModal({ visible: false, goalId: null, goalName: '' });
    setAddAmount('');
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
          <View style={[styles.form, { backgroundColor: colors.card }]}>
            <Text style={[styles.label, { color: colors.text }]}>Goal Name</Text>
            <TextInput
              placeholder="e.g., Vacation, Emergency Fund"
              placeholderTextColor={colors.text + '80'}
              value={form.name}
              onChangeText={t => setForm(s => ({ ...s, name: t }))}
              style={[styles.input, { color: colors.text }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Target Amount (₹)</Text>
            <TextInput
              placeholder="10000"
              keyboardType="numeric"
              placeholderTextColor={colors.text + '80'}
              value={form.targetAmount}
              onChangeText={t => setForm(s => ({ ...s, targetAmount: t }))}
              style={[styles.input, { color: colors.text }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Target Date (optional)</Text>
            <TextInput
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.text + '80'}
              value={form.targetDate}
              onChangeText={t => setForm(s => ({ ...s, targetDate: t }))}
              style={[styles.input, { color: colors.text }]}
            />

            <Text style={[styles.label, { color: colors.text }]}>Category (optional)</Text>
            <TouchableOpacity
              onPress={() => setShowCategoryModal(true)}
              style={[styles.input, { backgroundColor: colors.background, justifyContent: 'center' }]}
            >
              <Text style={{ color: form.category ? colors.text : colors.text + '80' }}>
                {form.category || 'Select Category'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.saveButton, { backgroundColor: colors.primary }]} onPress={handleAdd}>
              <Text style={{ color: '#fff', fontWeight: '600' }}>Save Goal</Text>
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
                      setForm(s => ({ ...s, category: cat }));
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

        {/* Add Funds Modal */}
        <Modal
          visible={addFundsModal.visible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setAddFundsModal({ visible: false, goalId: null, goalName: '' })}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card, width: '90%' }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add to "{addFundsModal.goalName}"</Text>

              <Text style={[styles.label, { color: colors.text }]}>Amount to Add (₹)</Text>
              <TextInput
                placeholder="e.g. 500"
                keyboardType="numeric"
                placeholderTextColor={colors.text + '80'}
                value={addAmount}
                onChangeText={setAddAmount}
                autoFocus
                style={[styles.input, { color: colors.text, marginBottom: 20 }]}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}>
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}
                  onPress={() => {
                    setAddFundsModal({ visible: false, goalId: null, goalName: '' });
                    setAddAmount('');
                  }}
                >
                  <Text style={{ color: colors.text }}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: colors.primary }]}
                  onPress={handleConfirmAddFunds}
                >
                  <Text style={{ color: '#fff', fontWeight: '600' }}>Add Funds</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={{ height: 12 }} />

        {savingsGoals.length === 0 ? (
          <Text style={{ color: colors.text + '80' }}>No savings goals yet</Text>
        ) : (
          savingsGoals.map(g => {
            const progress = (g.currentAmount / g.targetAmount) * 100;
            const isComplete = g.currentAmount >= g.targetAmount;
            return (
              <View key={g.id} style={[styles.card, { backgroundColor: colors.card }]}>
                <View style={{ flex: 1 }}>
                  <View style={styles.goalHeader}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{g.name}</Text>
                    {isComplete && (
                      <View style={styles.completeBadge}>
                        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                        <Text style={styles.completeText}>Complete</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.goalAmount, { color: colors.text }]}>
                    ₹{g.currentAmount.toFixed(2)} / ₹{g.targetAmount.toFixed(2)}
                  </Text>
                  {g.targetDate && (
                    <Text style={{ color: colors.text + '80', fontSize: 12, marginTop: 4 }}>
                      Target: {new Date(g.targetDate).toLocaleDateString()}
                    </Text>
                  )}
                  {g.category && (
                    <Text style={{ color: colors.text + '80', fontSize: 12 }}>
                      Category: {g.category}
                    </Text>
                  )}
                  <View style={[styles.progressBar, { backgroundColor: colors.text + '20' }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(progress, 100)}%`,
                          backgroundColor: isComplete ? '#10B981' : colors.primary,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, { color: colors.text + '80' }]}>
                    {progress.toFixed(1)}% complete
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TouchableOpacity
                    onPress={() => {
                      setAddAmount('');
                      setAddFundsModal({ visible: true, goalId: g.id, goalName: g.name });
                    }}
                    style={styles.addButton}
                  >
                    <Ionicons name="add" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteSavingsGoal(g.id)} style={styles.deleteButton}>
                    <Ionicons name="trash" size={20} color="#F44336" />
                  </TouchableOpacity>
                </View>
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginRight: 8,
  },
  addButtonText: { color: '#fff', marginLeft: 8, fontWeight: '600' },
  form: { padding: 16, borderRadius: 12, marginTop: 12 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', padding: 12, borderRadius: 8, marginBottom: 8, minHeight: 44 },
  saveButton: { padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: { fontWeight: '700', fontSize: 16, flex: 1 },
  goalAmount: { fontSize: 18, fontWeight: '600', marginTop: 4 },
  completeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  completeText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    marginTop: 4,
  },
  deleteButton: {
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: '85%',
    maxWidth: 400,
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
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  }
});
