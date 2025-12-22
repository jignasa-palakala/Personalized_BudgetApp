import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { View } from "react-native";
import { TransactionProvider } from "../contexts/TransactionContext"; // ← SIMPLE PATH

export default function Layout() {
  return (
    <TransactionProvider>
      <View style={{ flex: 1 }}>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </TransactionProvider>
  );
}
