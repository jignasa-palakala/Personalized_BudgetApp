import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function ImportHub() {
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Import Hub</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>File Imports</Text>
        <Pressable 
          onPress={() => router.push('/features/import')} 
          style={styles.importOption}
        >
          <Text style={styles.optionText}>CSV Import</Text>
          <Text style={styles.optionDescription}>Import transactions from CSV files</Text>
        </Pressable>

        <Pressable 
          onPress={() => router.push('/features/bank-import')} 
          style={styles.importOption}
        >
          <Text style={styles.optionText}>Bank CSV Import</Text>
          <Text style={styles.optionDescription}>Import bank statement CSVs</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Mobile Imports</Text>
        <Pressable 
          onPress={() => router.push('/features/import?tab=sms')} 
          style={styles.importOption}
        >
          <Text style={styles.optionText}>SMS Import</Text>
          <Text style={styles.optionDescription}>Import transactions from bank SMS</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Other</Text>
        <Pressable 
          onPress={() => router.push('/features/receipts')} 
          style={styles.importOption}
        >
          <Text style={styles.optionText}>Receipts (OCR)</Text>
          <Text style={styles.optionDescription}>Scan and import from receipts</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 24,
    color: '#1f2937',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  importOption: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
});
