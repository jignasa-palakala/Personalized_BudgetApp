import { darkColors, lightColors } from "@/constants/colors";
import { useSharedBudget } from "@/contexts/SharedBudgetContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function SharedBudgetsScreen() {
  const router = useRouter();
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const {
    sharedBudgets,
    invitations,
    loading,
    error,
    acceptInvitation,
    rejectInvitation,
  } = useSharedBudget();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    // The context will automatically refresh via Firestore listeners
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  // Note: Invitation alerts are shown in the UI cards instead of popups
  // to avoid interrupting the user experience

  if (loading && sharedBudgets.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Shared Budgets</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={scheme === "dark" ? ["#0EA5E9", "#38BDF8"] : ["#556B2F", "#A3B18A"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientHeader}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Shared Budgets</Text>
          <TouchableOpacity
            onPress={() => {
              console.log("Create button pressed");
              router.push("/create-shared-budget");
            }}
            style={styles.addButton}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        keyboardShouldPersistTaps="handled"
      >
        {/* Pending Invitations */}
        {invitations.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Pending Invitations ({invitations.length})
            </Text>
            {invitations.map((invitation) => (
              <View
                key={invitation.id}
                style={[styles.invitationCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.invitationContent}>
                  <Ionicons
                    name="mail-outline"
                    size={24}
                    color={colors.primary}
                    style={styles.invitationIcon}
                  />
                  <View style={styles.invitationInfo}>
                    <Text style={[styles.invitationTitle, { color: colors.text }]}>
                      {invitation.budgetName}
                    </Text>
                    <Text style={[styles.invitationSubtitle, { color: colors.textSecondary }]}>
                      Invited by {invitation.invitedByName || invitation.invitedBy}
                    </Text>
                  </View>
                </View>
                <View style={styles.invitationActions}>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => rejectInvitation(invitation.id)}
                  >
                    <Text style={styles.rejectButtonText}>Decline</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.acceptButton]}
                    onPress={() => {
                      acceptInvitation(invitation.id).catch((err) => {
                        Alert.alert("Error", err.message);
                      });
                    }}
                  >
                    <Text style={styles.acceptButtonText}>Accept</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Create New Shared Budget Button */}
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: colors.primary }]}
          onPress={() => {
            console.log("Create button pressed from content area");
            router.push("/create-shared-budget");
          }}
          activeOpacity={0.8}
        >
          <View style={styles.createButtonContent}>
            <Ionicons name="add-circle" size={24} color="#fff" style={styles.createButtonIcon} />
            <Text style={styles.createButtonText}>Create New Shared Budget</Text>
          </View>
        </TouchableOpacity>

        {/* Shared Budgets List */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            My Shared Budgets ({sharedBudgets.length})
          </Text>

          {sharedBudgets.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <Ionicons name="people-outline" size={64} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No Shared Budgets Yet
              </Text>
              <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
                Create a shared budget to collaborate with friends and family on managing expenses
                together.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.createButton,
                  { backgroundColor: colors.primary },
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => {
                  console.log("Create Shared Budget button pressed");
                  router.push("/create-shared-budget");
                }}
              >
                <Ionicons name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.createButtonText}>Create Shared Budget</Text>
              </Pressable>
            </View>
          ) : (
            sharedBudgets.map((budget) => (
              <TouchableOpacity
                key={budget.id}
                style={[styles.budgetCard, { backgroundColor: colors.card }]}
                onPress={() =>
                  router.push({
                    pathname: "/shared-budget-detail",
                    params: { budgetId: budget.id },
                  } as any)
                }
              >
                <View style={styles.budgetContent}>
                  <View style={[styles.budgetIcon, { backgroundColor: colors.primary + "20" }]}>
                    <Ionicons name="people" size={24} color={colors.primary} />
                  </View>
                  <View style={styles.budgetInfo}>
                    <Text style={[styles.budgetName, { color: colors.text }]}>
                      {budget.name}
                    </Text>
                    {budget.description ? (
                      <Text
                        style={[styles.budgetDescription, { color: colors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {budget.description}
                      </Text>
                    ) : null}
                    <View style={styles.budgetMeta}>
                      <View style={styles.metaItem}>
                        <Ionicons
                          name="people-outline"
                          size={14}
                          color={colors.textSecondary}
                        />
                        <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                          {budget.memberCount} {budget.memberCount === 1 ? "member" : "members"}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Error Display */}
        {error && (
          <View style={[styles.errorCard, { backgroundColor: "#FEE2E2" }]}>
            <Ionicons name="alert-circle-outline" size={20} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      {sharedBudgets.length > 0 && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => router.push("/create-shared-budget")}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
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
  addButton: {
    padding: 8,
    borderRadius: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  invitationCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  invitationContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  invitationIcon: {
    marginRight: 12,
  },
  invitationInfo: {
    flex: 1,
  },
  invitationTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  invitationSubtitle: {
    fontSize: 14,
  },
  invitationActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  rejectButton: {
    backgroundColor: "#FEE2E2",
  },
  rejectButtonText: {
    color: "#EF4444",
    fontWeight: "600",
  },
  acceptButton: {
    backgroundColor: "#D1FAE5",
  },
  acceptButtonText: {
    color: "#10B981",
    fontWeight: "600",
  },
  budgetCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  budgetContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  budgetIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  budgetInfo: {
    flex: 1,
  },
  budgetName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  budgetDescription: {
    fontSize: 14,
    marginBottom: 6,
  },
  budgetMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  emptyState: {
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  createButton: {
    margin: 16,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  createButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonIcon: {
    marginRight: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
  },
  errorText: {
    color: "#EF4444",
    flex: 1,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
