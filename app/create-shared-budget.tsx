import { darkColors, lightColors } from "@/constants/colors";
import { useSharedBudget } from "@/contexts/SharedBudgetContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function CreateSharedBudgetScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const { createSharedBudget } = useSharedBudget();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    console.log("=== CREATE SHARED BUDGET START ===");
    console.log("Name:", name.trim());
    console.log("Description:", description.trim());
    console.log("Loading state:", loading);
    
    if (!name.trim()) {
      console.log("Validation failed: empty name");
      Alert.alert("Error", "Please enter a budget name");
      return;
    }

    try {
      setLoading(true);
      console.log("Attempting to create shared budget...");
      const budgetId = await createSharedBudget(name.trim(), description.trim() || undefined);
      console.log("Budget creation response:", budgetId);

      if (!budgetId) {
        console.log("Budget creation failed: no ID returned");
        throw new Error("Failed to create shared budget. Please check your connection and try again.");
      }

      console.log("Budget created successfully with ID:", budgetId);

      // Success - show success message and navigation options
      Alert.alert(
        "Success",
        "Shared budget created successfully!",
        [
          {
            text: "View Budget",
            onPress: () => {
              console.log("Navigating to shared budget:", budgetId);
              router.replace(`/shared-budget-detail?id=${budgetId}`);
            },
          },
          {
            text: "Back to List",
            onPress: () => {
              console.log("Navigating to shared budgets list");
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/shared-budgets");
              }
            },
          },
        ]
      );
    } catch (error: any) {
      console.error("Error in handleCreate:", error);
      Alert.alert(
        "Error",
        error.message || "An unexpected error occurred. Please try again."
      );
    } finally {
      console.log("Setting loading to false");
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      {/* Header */}
      <LinearGradient
        colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#FF6B6B", "#4ECDC4"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Shared Budget</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.primary + "10" }]}>
          <Ionicons name="information-circle-outline" size={24} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.text }]}>
            Create a shared budget to collaborate with friends and family. You can invite members
            after creating budget.
          </Text>
        </View>

        {/* Quick Navigation */}
        <TouchableOpacity
          style={[styles.navCard, { backgroundColor: colors.card }]}
          onPress={() => router.replace("/shared-budgets")}
        >
          <Ionicons name="list" size={20} color={colors.primary} />
          <Text style={[styles.navCardText, { color: colors.text }]}>
            View All Shared Budgets
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Form */}
        <View style={styles.form}>
          {/* Budget Name */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Budget Name <Text style={{ color: "#EF4444" }}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
              placeholder="e.g., Family Budget, Trip Fund, Roommates"
              placeholderTextColor={colors.textSecondary}
              value={name}
              onChangeText={setName}
              maxLength={50}
            />
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Description (Optional)</Text>
            <TextInput
              style={[
                styles.textArea,
                { backgroundColor: colors.card, color: colors.text },
              ]}
              placeholder="Add a description for this shared budget..."
              placeholderTextColor={colors.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              maxLength={200}
              textAlignVertical="top"
            />
            <Text style={[styles.characterCount, { color: colors.textSecondary }]}>
              {description.length}/200
            </Text>
          </View>

          {/* Features Preview */}
          <View style={[styles.featuresCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.featuresTitle, { color: colors.text }]}>
              What you&apos;ll be able to do:
            </Text>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Invite members via email
              </Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Track shared expenses together
              </Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Set shared budget categories
              </Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={[styles.featureText, { color: colors.text }]}>
                Real-time synchronization
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Create Button */}
      <View style={[styles.footer, { backgroundColor: colors.background }]}>
        <TouchableOpacity
          style={[
            styles.createButton,
            { 
              backgroundColor: !name.trim() || loading 
                ? `${colors.primary}80` 
                : colors.primary 
            },
          ]}
          onPress={() => {
            console.log('Create button pressed');
            console.log('Name:', name);
            console.log('Loading state:', loading);
            if (!loading && name.trim()) {
              handleCreate();
            }
          }}
          activeOpacity={0.8}
          disabled={!name.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={styles.createButtonText}>Create Shared Budget</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradientHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  infoCard: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  textArea: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  characterCount: {
    fontSize: 12,
    textAlign: "right",
    marginTop: 4,
  },
  featuresCard: {
    borderRadius: 12,
    padding: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  footer: {
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  navCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  navCardText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 12,
  },
});
