// app/edit-transaction.tsx
import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Transaction, useTransactions } from '../contexts/TransactionContext';

const categories = [
  'Food', 'Groceries', 'Shopping', 'Rent', 'Utilities',
  'Transportation', 'Entertainment', 'Health', 'Education', 'Salary', 'Other'
];

export default function EditTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, updateTransaction, deleteTransaction } = useTransactions();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<Omit<Transaction, 'id' | 'date'>>({
    type: 'expense',
    amount: 0,
    category: '',
    account: '',
    note: ''
  });
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === 'dark' ? darkColors : lightColors;
  const { currency } = useAuth();

  useEffect(() => {
    if (id) {
      const found = transactions.find(t => t.id === id);
      if (found) {
        setTransaction(found);
        // Initialize form data with the found transaction
        const { id: _, date, ...rest } = found;
        setFormData(rest);
      }
      setLoading(false);
    }
  }, [id, transactions]);

  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!transaction) return;

    try {
      // Create updated transaction object
      const updatedTransaction: Transaction = {
        ...transaction,
        ...formData,
        // Ensure amount is a number
        amount: typeof formData.amount === 'string' ? parseFloat(formData.amount) || 0 : formData.amount
      };

      console.log('Saving transaction:', updatedTransaction);

      // Update the transaction
      await updateTransaction(updatedTransaction);

      // Navigate back after successful update
      router.back();
    } catch (error) {
      console.error('Failed to update transaction:', error);
      Alert.alert(
        'Error',
        'Failed to update transaction. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleDelete = () => {
    if (!id) return;

    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(id);
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text>Transaction not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Edit Transaction</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
            <Text style={[styles.currency, { color: colors.text }]}>{currency}</Text>
            <TextInput
              value={formData.amount ? formData.amount.toString() : ''}
              onChangeText={(text) => {
                const amount = parseFloat(text) || 0;
                handleInputChange('amount', amount);
              }}
              keyboardType="numeric"
              placeholder="0.00"
              style={[styles.input, { color: colors.text }]}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Type</Text>
          <View style={[styles.pickerContainer, { backgroundColor: colors.card }]}>
            <Picker
              selectedValue={formData.type}
              onValueChange={(value) => handleInputChange('type', value)}
              style={[styles.picker, { color: colors.text }]}
            >
              <Picker.Item label="Expense" value="expense" />
              <Picker.Item label="Income" value="income" />
              <Picker.Item label="Transfer" value="transfer" />
            </Picker>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Category</Text>
          <View style={[styles.pickerContainer, { backgroundColor: colors.card }]}>
            <Picker
              selectedValue={formData.category}
              onValueChange={(value) => handleInputChange('category', value)}
              style={[styles.picker, { color: colors.text }]}
            >
              {categories.map((category) => (
                <Picker.Item key={category} label={category} value={category.toLowerCase()} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Account</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
            <TextInput
              value={formData.account}
              onChangeText={(text) => handleInputChange('account', text)}
              placeholder="Account"
              style={[styles.input, { color: colors.text }]}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Date</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.card }]}>
            <TextInput
              value={new Date(transaction.date).toLocaleDateString()}
              editable={false}
            />
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>Note (Optional)</Text>
          <View style={[styles.textAreaContainer, { backgroundColor: colors.card }]}>
            <TextInput
              value={formData.note}
              onChangeText={(text) => handleInputChange('note', text)}
              placeholder="Add a note..."
              style={[styles.textArea, { color: colors.text }]}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={handleSave}
          >
            <Text style={styles.buttonText}>Save Changes</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.deleteButton, { borderColor: colors.error }]}
            onPress={handleDelete}
          >
            <Text style={[styles.deleteButtonText, { color: colors.error }]}>
              Delete Transaction
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 50,
  },
  currency: {
    fontSize: 18,
    marginRight: 8,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  pickerContainer: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    width: '100%',
    height: 50,
  },
  textAreaContainer: {
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
  },
  textArea: {
    flex: 1,
    textAlignVertical: 'top',
    fontSize: 16,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 40,
  },
  saveButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  deleteButton: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});