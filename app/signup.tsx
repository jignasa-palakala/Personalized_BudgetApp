// app/signup.tsx
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { darkColors, lightColors } from "@/constants/colors";
import { auth, db } from "@/firebase";
import { useColorScheme } from "@/hooks/use-color-scheme";

export default function SignupScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [secureTextEntry, setSecureTextEntry] = useState(true);

  const buttonScale = useSharedValue(1);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = isDark ? darkColors : lightColors;

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.97);
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1);
  };

  const handleSignup = async () => {
    setError("");

    if (!name || !email || !password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      // Save basic profile (used later in Profile page)
      await setDoc(doc(db, "users", userCredential.user.uid), {
        name: name.trim(),
        email: email.trim(),
        createdAt: new Date().toISOString(),
      });

      // Explicitly sign out to prevent auto-login
      await signOut(auth);

      alert("Account created successfully! Please sign in.");
      // Redirect to login page after signup
      router.replace("/login");
    } catch (error: any) {
      let errorMessage = "An error occurred during sign up.";
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "This email is already in use.";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password is too weak.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Invalid email address.";
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContainer]}
          style={{ flex: 1, backgroundColor: colors.background }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Ionicons name="wallet-outline" size={80} color={colors.primary} />
            <Text style={[styles.title, { color: colors.text }]}>Finora</Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              Create your account
            </Text>
          </View>

          {error ? (
            <View style={[styles.errorContainer, { backgroundColor: colors.errorBackground }]}>
              <Ionicons name="alert-circle" size={20} color={colors.error} />
              <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.formContainer}>
            {/* Name */}
            <Input
              icon="person-outline"
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
              colors={colors}
            />

            {/* Email */}
            <Input
              icon="mail-outline"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              colors={colors}
              keyboardType="email-address"
            />

            {/* Password */}
            <Input
              icon="lock-closed-outline"
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              colors={colors}
              secureTextEntry={secureTextEntry}
              toggleSecure={() => setSecureTextEntry(!secureTextEntry)}
            />

            {/* Confirm Password */}
            <Input
              icon="lock-closed-outline"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              colors={colors}
              secureTextEntry={secureTextEntry}
            />

            <Animated.View style={[styles.buttonContainer, animatedButtonStyle]}>
              <TouchableOpacity
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                onPress={handleSignup}
                activeOpacity={0.9}
                disabled={loading}
                style={styles.touchable}
              >
                <LinearGradient
                  colors={isDark ? ["#0EA5E9", "#38BDF8"] : ["#556B2F", "#A3B18A"]}
                  style={styles.gradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.buttonText}>Sign Up</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors.text }]}>
                Already have an account?{" "}
              </Text>
              <Pressable onPress={() => router.push("/login")}>
                <Text style={[styles.footerLink, { color: colors.primary }]}>
                  Sign In
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ---------- Reusable Input ---------- */
function Input({
  icon,
  toggleSecure,
  ...props
}: any) {
  const { colors } = props;
  return (
    <View style={styles.inputContainer}>
      <Ionicons name={icon} size={20} color={colors.text} style={styles.inputIcon} />
      <TextInput
        {...props}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
          },
        ]}
      />
      {toggleSecure && (
        <TouchableOpacity onPress={toggleSecure} style={styles.eyeIcon}>
          <Ionicons name="eye-outline" size={20} color={colors.text} />
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 100 },
  logoContainer: { alignItems: "center", marginBottom: 40 },
  title: { fontSize: 28, fontWeight: "bold", marginTop: 16 },
  subtitle: { fontSize: 16, opacity: 0.7 },
  formContainer: { width: "100%" },
  inputContainer: { marginBottom: 16, position: "relative" },
  input: {
    width: "100%",
    height: 56,
    borderRadius: 12,
    paddingLeft: 48,
    paddingRight: 48,
    borderWidth: 1,
  },
  inputIcon: { position: "absolute", left: 16, top: 18 },
  eyeIcon: { position: "absolute", right: 16, top: 18 },
  buttonContainer: { borderRadius: 12, overflow: "hidden", marginBottom: 16 },
  touchable: { width: "100%" },
  gradient: { padding: 16, alignItems: "center", borderRadius: 12 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14, fontWeight: "600" },
  errorContainer: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8, marginBottom: 20 },
  errorText: { marginLeft: 8 },
});
