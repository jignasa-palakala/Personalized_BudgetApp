import React, { useState } from 'react';
import { Alert, Button, ScrollView, Text, TextInput, View } from 'react-native';
import { ImportProvider, useImport } from '../../contexts/ImportContext';
import { useTransactions } from '../../contexts/TransactionContext';
import { auth } from '../../firebase';
import { importRowsAsTransactions } from '../../services/csvImport';

function ImportActions() {
  const { importedRows, clear } = useImport();
  const { addTransaction } = useTransactions();
  const [loading, setLoading] = useState(false);

  const [lastResult, setLastResult] = useState<{ success: number; failed: number; errors: any[] } | null>(null);

  async function handleImport() {
    if (importedRows.length === 0) {
      Alert.alert('No rows', 'Paste CSV and parse first.');
      return;
    }

    // Ensure user is authenticated before importing
    if (!auth.currentUser) {
      Alert.alert('Not logged in', 'Please log in to import transactions.');
      return;
    }

    setLoading(true);
    try {
      // run full import with retries
      const results = await importRowsAsTransactions(importedRows, async (tx) => {
        // addTransaction expects a Transaction (with id handled internally)
        return await addTransaction(tx as any);
      });

      console.log('Import results:', results);
      setLastResult(results);

      // Show summary and errors (if any)
      if (results.failed === 0) {
        Alert.alert('Import Complete', `Success: ${results.success}`);
        // clear imported rows on full success
        clear();
      } else {
        const errorMsg = results.errors.map((e, i) => `#${i + 1}: ${e.message || e.error || JSON.stringify(e.row)}`).join('\n');
        Alert.alert('Partial Import', `Success: ${results.success}, Failed: ${results.failed}\n${errorMsg}`);
        // do not clear rows so user can inspect/fix and retry
      }
    } catch (err) {
      console.error('Import exception:', err);
      Alert.alert('Import Error', String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleRetryFailed() {
    if (!lastResult || lastResult.errors.length === 0) return;
    if (!auth.currentUser) {
      Alert.alert('Not logged in', 'Please log in to retry failed imports.');
      return;
    }

    const failedRows = lastResult.errors.map((e: any) => e.row).filter(Boolean);
    if (failedRows.length === 0) {
      Alert.alert('Nothing to retry', 'No failed rows to retry.');
      return;
    }

    setLoading(true);
    try {
      const retryResults = await importRowsAsTransactions(failedRows, async (tx) => {
        return await addTransaction(tx as any);
      });

      // merge results with previous errors: remove ones that succeeded
      const remainingErrors = (lastResult.errors || []).filter((e: any) => {
        // check if this row was retried and succeeded (we consider row equality by JSON string)
        const key = JSON.stringify(e.row);
        const retriedFailedKeys = (retryResults.errors || []).map((r: any) => JSON.stringify(r.row));
        return retriedFailedKeys.includes(key);
      });

      const newSummary = {
        success: (lastResult.success || 0) + (retryResults.success || 0),
        failed: remainingErrors.length,
        errors: remainingErrors,
      };

      setLastResult(newSummary);

      if (retryResults.failed === 0) {
        Alert.alert('Retry Complete', `All previously failed rows succeeded (${retryResults.success}).`);
        // if everything succeeded and no remaining errors, clear imported rows
        if (newSummary.failed === 0) clear();
      } else {
        Alert.alert('Retry Results', `Retried: ${retryResults.success} succeeded, ${retryResults.failed} failed.`);
      }
    } catch (err) {
      console.error('Retry exception:', err);
      Alert.alert('Retry Error', String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ marginVertical: 12 }}>
      <Button title={loading ? 'Importing...' : `Import ${importedRows.length} rows`} onPress={handleImport} disabled={loading || importedRows.length === 0} />
      {lastResult && (
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '600' }}>Last import — Success: {lastResult.success}, Failed: {lastResult.failed}</Text>
          {lastResult.errors.length > 0 && (
            <View style={{ marginTop: 6 }}>
              {lastResult.errors.map((e, i) => (
                <Text key={i} style={{ fontSize: 11, color: '#b00' }}>{`#${e.rowIndex ?? i + 1}: ${e.message || e.error || JSON.stringify(e.row)}`}</Text>
              ))}

              <View style={{ marginTop: 8 }}>
                <Button title="Retry failed" onPress={handleRetryFailed} disabled={loading} />
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

function ImportPageInner() {
  const { importedRows, importFromCsvString, clear } = useImport();
  const [csvText, setCsvText] = useState('');

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={{ fontSize: 18, marginBottom: 8 }}>CSV Import (Hidden feature)</Text>
      <TextInput
        multiline
        value={csvText}
        onChangeText={setCsvText}
        placeholder={'Paste CSV here (first line headers)'}
        style={{ minHeight: 120, borderWidth: 1, borderColor: '#ccc', padding: 8, marginBottom: 8 }}
      />
      <Button title="Parse CSV" onPress={() => importFromCsvString(csvText)} />
      <View style={{ height: 12 }} />
      <Button title="Clear" onPress={() => { clear(); setCsvText(''); }} color="#888" />

      <View style={{ height: 24 }} />
      <Text style={{ fontWeight: 'bold' }}>Parsed rows: {importedRows.length}</Text>

      <ImportActions />

      {importedRows.map((r, idx) => (
        <View key={idx} style={{ marginTop: 8, padding: 8, borderWidth: 1, borderColor: '#eee' }}>
          {Object.entries(r).map(([k, v]) => (
            <Text key={k} style={{ fontSize: 12 }}>
              {k}: {String(v)}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

export default function ImportPage() {
  return (
    <ImportProvider>
      <ImportPageInner />
    </ImportProvider>
  );
}
