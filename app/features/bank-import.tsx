import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from '@/contexts/AuthContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { mapBankCsvRows } from '@/services/bankCsv';
import { importRowsAsTransactions } from '@/services/csvImport';
import { parseCsv } from '@/utils/csv';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

type ColorScheme = 'light' | 'dark' | null | undefined;
type AppColors = typeof lightColors;

const createStyles = (colors: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingBottom: 20,
    backgroundColor: colors.background,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  previewContainer: {
    marginTop: 20,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: colors.text,
  },
  previewItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  previewText: {
    color: colors.text,
  },
  button: {
    marginTop: 10,
    backgroundColor: colors.primary,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default function BankImportPage() {
  const [csvText, setCsvText] = useState('');
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const { addTransaction } = useTransactions();
  const colorScheme = useColorScheme() as ColorScheme;
  const colors = colorScheme === 'dark' ? darkColors : lightColors;
  const styles = createStyles(colors);
  const { currency } = useAuth();
  const router = useRouter();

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
      const results = await importRowsAsTransactions(previewRows, async (t) => {
        return await addTransaction({ ...t, id: Date.now().toString() });
      });
      Alert.alert('Import complete', `Success: ${results.success} Failed: ${results.failed}`);
      setCsvText('');
      setPreviewRows([]);
    } catch (err) {
      console.error('Import error:', err);
      Alert.alert('Import error', String(err));
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.previewTitle, { marginBottom: 16 }]}>Bank CSV Import</Text>
        <TextInput
          style={styles.input}
          multiline
          placeholder="Paste CSV data here..."
          placeholderTextColor={colors.textSecondary}
          value={csvText}
          onChangeText={setCsvText}
        />

        <View style={styles.button}>
          <Button
            title="Parse CSV"
            onPress={parse}
            color="white"
          />
        </View>

        {previewRows.length > 0 && (
          <View style={styles.previewContainer}>
            <Text style={styles.previewTitle}>Preview ({previewRows.length} transactions)</Text>
            {previewRows.map((row, index) => (
              <View key={index} style={styles.previewItem}>
                <Text style={styles.previewText}>
                  {row.date} - {row.description}: {currency}{row.amount}
                </Text>
              </View>
            ))}
            <View style={[styles.button, { marginTop: 16 }]}>
              <Button
                title={`Import ${previewRows.length} Transactions`}
                onPress={handleImport}
                color="white"
              />
            </View>
          </View>
        )}

        {/* Bottom spacing to prevent overlap with navigation */}
        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}