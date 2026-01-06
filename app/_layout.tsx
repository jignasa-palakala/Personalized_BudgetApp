import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { View } from "react-native";

import { AuthProvider } from "@/contexts/AuthContext";
import { BudgetProvider } from '@/contexts/BudgetContext';
import { CategoryGoalsProvider } from "@/contexts/CategoryGoalsContext";
import { TransactionProvider } from "@/contexts/TransactionContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <TransactionProvider>
        <CategoryGoalsProvider>
          <BudgetProvider>
          <View style={{ flex: 1 }}>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
            {/* Auth */}
            <Stack.Screen name="login" />
            <Stack.Screen name="signup" />

            {/* Main App */}
            <Stack.Screen name="(tabs)" />

            {/* Profile */}
            <Stack.Screen name="profile" />
            <Stack.Screen name="edit-profile" />
            </Stack>
          </View>
          </BudgetProvider>
        </CategoryGoalsProvider>
      </TransactionProvider>
    </AuthProvider>
  );
}
