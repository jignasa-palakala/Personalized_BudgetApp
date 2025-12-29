import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { AuthProvider } from "@/contexts/AuthContext";
import { TransactionProvider } from "@/contexts/TransactionContext";
import { CategoryGoalsProvider } from "@/contexts/CategoryGoalsContext";

export default function RootLayout() {
  return (
    <AuthProvider>
      <TransactionProvider>
        <CategoryGoalsProvider>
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
        </CategoryGoalsProvider>
      </TransactionProvider>
    </AuthProvider>
  );
}
