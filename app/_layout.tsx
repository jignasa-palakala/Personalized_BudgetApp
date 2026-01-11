import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import DataSyncBridge from "@/components/DataSyncBridge";
import RecurringTransactionProcessor from "@/components/RecurringTransactionProcessor";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { BudgetProvider } from '@/contexts/BudgetContext';
import { CategoryGoalsProvider } from "@/contexts/CategoryGoalsContext";
import { SharedBudgetProvider } from "@/contexts/SharedBudgetContext";
import { TransactionProvider } from "@/contexts/TransactionContext";

function RootLayoutNav() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(tabs)' || segments[0] === 'profile' || segments[0] === 'shared-budgets';
    const isAuthRoute = segments[0] === 'login' || segments[0] === 'signup';

    if (!user && !isAuthRoute) {
      // Redirect to the login page if not logged in and not on an auth route
      router.replace('/login');
    } else if (user && isAuthRoute) {
      // Redirect to the tabs if logged in and on an auth route
      // EXCEPTION: Don't redirect if we are on signup (let signup handle its own flow)
      if (segments[0] !== 'signup') {
        router.replace('/(tabs)');
      }
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0EA5E9" />
      </View>
    );
  }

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
              <DataSyncBridge />
              <RootLayoutNav />
            </BudgetProvider>
          </CategoryGoalsProvider>
        </TransactionProvider>
      </SharedBudgetProvider>
    </AuthProvider>
  );
}
