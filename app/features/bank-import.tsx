import React, { useState } from 'react';
import { Alert, Button, ScrollView, Text, TextInput, View } from 'react-native';
import { useTransactions } from '../../contexts/TransactionContext';
import { mapBankCsvRows } from '../../services/bankCsv';
import { importRowsAsTransactions } from '../../services/csvImport';
import { parseCsv } from '../../utils/csv';

export default function BankImportPage() {
  const [csvText, setCsvText] = useState('');
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const { addTransaction } = useTransactions();

  function parse() {
    try {
      const rows = parseCsv(csvText);
      const mapped = mapBankCsvRows(rows);
      setPreviewRows(mapped);
    } catch (err) {
      Alert.alert('Parse error', String(err));
    }
  }

  async function handleImport() {
    if (previewRows.length === 0) {
      Alert.alert('No data', 'Parse CSV first');
      return;
    }

    try {
      const results = await importRowsAsTransactions(previewRows as any, async (tx) => {
        return await addTransaction(tx as any);
      });
      Alert.alert('Import complete', `Success: ${results.success} Failed: ${results.failed}`);
      setCsvText('');
      setPreviewRows([]);
    } catch (err) {
      Alert.alert('Import error', String(err));
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={{ fontSize: 18, marginBottom: 8 }}>Bank CSV Import (hidden)</Text>
      <TextInput
        multiline
        value={csvText}
        onChangeText={setCsvText}
        placeholder={'Paste CSV here (first row headers)'}
        style={{ minHeight: 120, borderWidth: 1, borderColor: '#ccc', padding: 8, marginBottom: 8 }}
      />
      <Button title="Parse CSV" onPress={parse} />
      <View style={{ height: 12 }} />
      <Button title={`Import ${previewRows.length} rows`} onPress={handleImport} disabled={previewRows.length === 0} />

      <View style={{ height: 24 }} />
      <Text style={{ fontWeight: 'bold' }}>Preview ({previewRows.length})</Text>
      {previewRows.map((r, idx) => (
        <View key={idx} style={{ marginTop: 8, padding: 8, borderWidth: 1, borderColor: '#eee' }}>
          <Text>Date: {String(r.date)}</Text>
          <Text>Amount: {String(r.amount)}</Text>
          <Text>Description: {String(r.description)}</Text>
          <Text>Account: {String(r.account)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
