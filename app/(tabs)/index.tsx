import { auth } from "@/firebase";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { Pressable, Text, View } from "react-native";

export default function HomeScreen() {
  const handleLogout = async () => {
    await signOut(auth);
    router.replace("/login");
  };

  return (
    <View className="flex-1 items-center justify-center bg-white dark:bg-black gap-5">
      <Text className="text-2xl font-bold text-black dark:text-white">
        Welcome 🎉 You are logged in
      </Text>

      <Pressable className="bg-red-500 px-6 py-3 rounded" onPress={handleLogout}>
        <Text className="text-white font-bold">Logout</Text>
      </Pressable>
    </View>
  );
}
