import { darkColors, lightColors } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type ColorScheme = 'light' | 'dark' | null | undefined;
type AppColors = typeof lightColors;

const createStyles = (colors: AppColors) => StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 140,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
    color: colors.text,
  },
  section: {
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    color: colors.primary,
  },
  importOption: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});

export default function ImportHub() {
  const router = useRouter();
  const colorScheme = useColorScheme() as ColorScheme;
  const colors = colorScheme === 'dark' ? darkColors : lightColors;
  const styles = createStyles(colors);

  const navigateTo = (screen: string) => {
    router.push({
      pathname: '/features/import',
      params: { tab: screen }
    } as any);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
    >
      <Text style={styles.title}>Import Transactions</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>File Import</Text>
        <Pressable
          onPress={() => navigateTo('csv')}
          style={styles.importOption}
        >
          <Text style={styles.optionText}>CSV Import</Text>
          <Text style={styles.optionDescription}>
            Import transactions from any CSV file with headers
          </Text>
        </Pressable>
      </View>

      <View style={[styles.section, { marginTop: 16 }]}>
        <Text style={styles.sectionTitle}>Mobile Import</Text>
        <Pressable
          onPress={() => navigateTo('sms')}
          style={styles.importOption}
        >
          <Text style={styles.optionText}>SMS Import</Text>
          <Text style={styles.optionDescription}>
            Import transactions from bank SMS messages
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}