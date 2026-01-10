import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { darkColors, lightColors } from '../../constants/colors';
import { ImportProvider, useImport } from '../../contexts/ImportContext';
import { useTransactions } from '../../contexts/TransactionContext';
import { auth } from '../../firebase';
import { useColorScheme } from '../../hooks/use-color-scheme';
import { importRowsAsTransactions } from '../../services/csvImport';
import { smsToCsv } from '../../services/smsImport';

type ColorScheme = 'light' | 'dark' | null | undefined;
type AppColors = typeof lightColors;

function ImportActions() {
  const { importedRows, clear } = useImport();
  const { addTransaction, transactions } = useTransactions();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: number; failed: number } | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const colorScheme = useColorScheme() as ColorScheme;
  const colors = colorScheme === 'dark' ? darkColors : lightColors;

  // Debug function to show transaction data
  const showDebugInfo = async () => {
    try {
      const last5 = transactions.slice(-5).map(t => ({
        ...t,
        date: new Date(t.date).toLocaleString(),
      }));
      setDebugInfo(JSON.stringify(last5, null, 2));
    } catch (e) {
      setDebugInfo('Error fetching transactions: ' + e);
    }
  };

  async function handleImport() {
    if (!importedRows.length) return;
    setLoading(true);
    setResult(null);
    setDebugInfo('Starting import...\n' + JSON.stringify(importedRows, null, 2));

    try {
      const results = await importRowsAsTransactions(importedRows, async (tx) => {
        const result = await addTransaction({ ...tx, id: Date.now().toString() });
        setDebugInfo(prev => prev + '\n\nAdded transaction: ' + JSON.stringify(tx, null, 2));
        return result;
      });
      setResult({ success: results.success, failed: results.failed });
      setDebugInfo(prev => prev + '\n\nImport completed successfully');
      clear();
    } catch (err) {
      const errorMsg = String(err);
      console.error('Import error', err);
      setDebugInfo(prev => prev + '\n\nError: ' + errorMsg);
      Alert.alert('Import error', errorMsg);
    } finally {
      setLoading(false);
    }
  }

  async function handleRetryFailed() {
    if (!result || result.failed === 0) return;
    if (!auth.currentUser) {
      Alert.alert('Not logged in', 'Please log in to retry failed imports.');
      return;
    }

    const failedRows = importedRows.filter((row, index) => index >= result.success);
    if (failedRows.length === 0) {
      Alert.alert('Nothing to retry', 'No failed rows to retry.');
      return;
    }

    setLoading(true);
    try {
      const retryResults = await importRowsAsTransactions(failedRows, async (tx) => {
        return await addTransaction(tx as any);
      });

      const newSummary = {
        success: result.success + retryResults.success,
        failed: result.failed - retryResults.success,
      };

      setResult(newSummary);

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
      <Button 
        title={loading ? 'Importing...' : `Import ${importedRows.length} rows`} 
        onPress={handleImport} 
        disabled={loading || importedRows.length === 0}
        color={colors.primary}
      />
      {result && (
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>Last import — Success: {result.success}, Failed: {result.failed}</Text>
          {result.failed > 0 && (
            <View style={{ marginTop: 6 }}>
              <Button 
                title="Retry failed" 
                onPress={handleRetryFailed} 
                disabled={loading}
                color={colors.primary}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

type ImportTab = 'csv' | 'sms';

function ImportPageInner() {
  const { importedRows, importFromCsvString, clear } = useImport();
  const params = useLocalSearchParams<{ tab: string }>();
  const [activeTab, setActiveTab] = useState<ImportTab>('csv');
  const [inputText, setInputText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const colorScheme = useColorScheme() as ColorScheme;
  const colors = colorScheme === 'dark' ? darkColors : lightColors;
  const styles = createStyles(colors);
  const router = useRouter();

  // Set active tab based on URL parameter
  useEffect(() => {
    if (params.tab === 'sms') {
      setActiveTab('sms');
    } else if (params.tab === 'csv') {
      setActiveTab('csv');
    }
  }, [params.tab]);

  const handleParse = async () => {
    if (!inputText.trim()) return;
    
    setIsParsing(true);
    try {
      if (activeTab === 'csv') {
        importFromCsvString(inputText);
      } else {
        // Convert SMS to CSV format and import
        const csv = smsToCsv(inputText);
        if (csv) {
          importFromCsvString(csv);
        } else {
          Alert.alert('No transactions found', 'No valid transaction data could be extracted from the SMS text.');
        }
      }
    } catch (error) {
      console.error('Parse error:', error);
      Alert.alert('Error', 'Failed to parse input. Please check the format and try again.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleClear = () => {
    clear();
    setInputText('');
    setDebugInfo('');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.tabContainer}>
          <Button 
            title="CSV Import" 
            onPress={() => setActiveTab('csv')} 
            color={activeTab === 'csv' ? colors.primary : colors.textSecondary}
          />
          <View style={styles.tabSpacer} />
          <Button 
            title="SMS Import" 
            onPress={() => setActiveTab('sms')} 
            color={activeTab === 'sms' ? colors.primary : colors.textSecondary}
          />
        </View>

        <Text style={styles.title}>
          {activeTab === 'csv' ? 'CSV Import' : 'SMS Import'}
        </Text>
        
        <TextInput
          multiline
          value={inputText}
          onChangeText={setInputText}
          placeholder={
            activeTab === 'csv' 
              ? 'Paste CSV here (first line headers)'
              : 'Paste SMS transaction messages here (one per line)'
          }
          style={styles.input}
          placeholderTextColor={colors.textSecondary}
          textAlignVertical="top"
        />
        
        <View style={styles.buttonRow}>
          <Button 
            title={isParsing ? 'Parsing...' : 'Parse'} 
            onPress={handleParse} 
            disabled={isParsing || !inputText.trim()}
          />
          <View style={styles.buttonSpacer} />
          <Button 
            title="Clear" 
            onPress={handleClear} 
            color="#888" 
            disabled={!inputText && importedRows.length === 0}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Parsed rows: {importedRows.length}</Text>
          <ImportActions />
          {importedRows.length > 0 && (
            <View style={styles.previewContainer}>
              <Text style={styles.previewTitle}>Preview:</Text>
              {importedRows.slice(0, 5).map((r, idx) => (
                <View key={idx} style={styles.previewItem}>
                  {Object.entries(r).map(([k, v]) => (
                    <Text key={k} style={styles.previewText}>
                      <Text style={styles.previewLabel}>{k}:</Text> {String(v)}
                    </Text>
                  ))}
                </View>
              ))}
              {importedRows.length > 5 && (
                <Text style={styles.moreItems}>+ {importedRows.length - 5} more items</Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
    backgroundColor: colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  tabSpacer: {
    width: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: colors.text,
  },
  input: {
    minHeight: 160,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.inputBackground,
    color: colors.inputText,
    textAlign: 'left',
  },
  buttonRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  buttonSpacer: {
    width: 12,
  },
  section: {
    marginTop: 8,
  },
  sectionTitle: {
    fontWeight: '600',
    marginBottom: 8,
    color: colors.text,
  },
  previewContainer: {
    marginTop: 8,
  },
  previewTitle: {
    fontWeight: '600',
    marginBottom: 4,
    color: colors.text,
  },
  previewItem: {
    marginTop: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.card,
  },
  previewText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.text,
  },
  previewLabel: {
    fontWeight: '600',
    color: colors.textSecondary,
  },
  moreItems: {
    marginTop: 8,
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
});

export default function ImportPage() {
  return (
    <ImportProvider>
      <ImportPageInner />
    </ImportProvider>
  );
}
