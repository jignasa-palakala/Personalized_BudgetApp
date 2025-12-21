import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTransactions } from '../contexts/TransactionContext';

export default function AddTransaction() {
  const { addTransaction } = useTransactions();

  const [type, setType] = useState<'Expense' | 'Income' | 'Transfer'>('Expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [account, setAccount] = useState<'Cash' | 'Card'>('Cash');
  const [note, setNote] = useState('');

  const saveTransaction = () => {
    if (!amount || !category) return;

    addTransaction({
      id: Date.now().toString(),
      type,
      amount: Number(amount),
      category,
      account,
      date: new Date().toISOString(),
      note,
    });

    router.back();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Add Transaction</Text>

      <Text style={styles.label}>Transaction Type</Text>
      <View style={styles.row}>
        {['Expense', 'Income', 'Transfer'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.chip, type === t && styles.activeChip]}
            onPress={() => setType(t as any)}
          >
            <Text>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Amount</Text>
      <TextInput
        style={styles.input}
        placeholder="eg: 250"
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
      />

      <Text style={styles.label}>Category</Text>
      <TextInput
        style={styles.input}
        placeholder="eg: Food, Shopping"
        value={category}
        onChangeText={setCategory}
      />

      <Text style={styles.label}>Account / Wallet</Text>
      <TouchableOpacity
        style={styles.input}
        onPress={() => setAccount(account === 'Cash' ? 'Card' : 'Cash')}
      >
        <Text>{account}</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Notes</Text>
      <TextInput
        style={styles.input}
        placeholder="eg: Dinner, Uber"
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity style={styles.saveBtn} onPress={saveTransaction}>
        <Text style={styles.saveText}>Save Transaction</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#0F172A' },
  header: { color: '#fff', fontSize: 20, fontWeight: '600', marginBottom: 20 },
  label: { color: '#9CA3AF', fontSize: 13, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  chip: {
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 8,
    width: '32%',
    alignItems: 'center',
  },
  activeChip: { backgroundColor: '#E5E7EB' },
  input: {
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 10,
    marginBottom: 14,
    color: '#fff',
  },
  saveBtn: {
    backgroundColor: '#34D399',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: { fontWeight: '600' },
});
