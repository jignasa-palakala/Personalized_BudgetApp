import { darkColors, lightColors } from '@/constants/colors';
import { useAuth } from "@/contexts/AuthContext";
import "@/global.css";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

function RootLayoutNav() {
  const pathname = usePathname();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? darkColors : lightColors;
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const inAuthScreen = pathname === "/login" || pathname === "/signup";

    if (!user && !inAuthScreen) {
      router.replace("/login");
    } else if (user && inAuthScreen) {
      router.replace("/(tabs)");
    }
  }, [user, loading, pathname]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={colorScheme === 'dark' ? { backgroundColor: colors.background, flex: 1 } : { flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="signup" options={{ headerShown: false }} />
        <Stack.Screen name="add-transaction" options={{ headerShown: false }} />
      </Stack>
    </View>
  );
}
