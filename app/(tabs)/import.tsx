import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

export default function ImportHub() {
  const router = useRouter();

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={{ fontSize: 18, marginBottom: 8 }}>Import Hub</Text>
      <View style={{ marginVertical: 8 }}>
        <Pressable onPress={() => router.push('/features/import')} style={{ padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
          <Text>CSV Import</Text>
        </Pressable>
      </View>

      <View style={{ marginVertical: 8 }}>
        <Pressable onPress={() => router.push('/features/bank-import')} style={{ padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
          <Text>Bank CSV Import</Text>
        </Pressable>
      </View>

      <View style={{ marginVertical: 8 }}>
        <Pressable onPress={() => router.push('/features/receipts')} style={{ padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 }}>
          <Text>Receipts (OCR)</Text>
        </Pressable>
      </View>

    </ScrollView>
  );
}
