import { router, Stack, usePathname } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { auth } from "../firebase";

export default function RootLayout() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // ✅ USER LOGGED IN BUT STILL ON LOGIN/SIGNUP → GO HOME
  if (user && (pathname === "/login" || pathname === "/signup")) {
    router.replace("/");
    return null;
  }

  // 🔒 USER NOT LOGGED IN AND TRYING TO ACCESS PROTECTED ROUTE
  if (!user && pathname !== "/login" && pathname !== "/signup") {
    router.replace("/login");
    return null;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
