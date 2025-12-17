import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { Pressable, Text, View } from "react-native";
import { auth } from "../../firebase";



export default function HomeScreen() {
  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (error) {
      console.log("Logout error:", error);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
      }}
    >
      <Text style={{ fontSize: 24, fontWeight: "bold" }}>
        Welcome 🎉 You are logged in
      </Text>

      <Pressable
        onPress={handleLogout}
        style={{
          backgroundColor: "#ef4444",
          paddingVertical: 12,
          paddingHorizontal: 24,
          borderRadius: 6,
        }}
      >
        <Text style={{ color: "white", fontWeight: "bold" }}>
          Logout
        </Text>
      </Pressable>
    </View>
  );
}
