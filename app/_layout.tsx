import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { View } from "react-native";

import RecurringTransactionProcessor from "@/components/RecurringTransactionProcessor";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { BudgetProvider } from '@/contexts/BudgetContext';
import { CategoryGoalsProvider } from "@/contexts/CategoryGoalsContext";
import { SharedBudgetProvider } from "@/contexts/SharedBudgetContext";
import { TransactionProvider } from "@/contexts/TransactionContext";

function RootLayoutNav() {
  const { user } = useAuth();

  return (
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

        {/* Shared Budgets */}
        <Stack.Screen name="shared-budgets" />
        <Stack.Screen name="shared-budget-detail" />
        <Stack.Screen name="create-shared-budget" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <SharedBudgetProvider>
        <TransactionProvider>
          <CategoryGoalsProvider>
            <BudgetProvider>
              <RecurringTransactionProcessor />
              <RootLayoutNav />
            </BudgetProvider>
          </CategoryGoalsProvider>
        </TransactionProvider>
      </SharedBudgetProvider>
    </AuthProvider>
  );
}
