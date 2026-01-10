import { darkColors, lightColors } from "@/constants/colors";
import { useAuth } from "@/contexts/AuthContext";
import {
  useSharedBudget,
  useSharedTransactions,
  type MemberRole,
} from "@/contexts/SharedBudgetContext";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function SharedBudgetDetailScreen() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? darkColors : lightColors;
  const { user, currency } = useAuth();
  const { budgetId } = useLocalSearchParams<{ budgetId: string }>();
  const {
    sharedBudgets,
    getSharedBudget,
    deleteSharedBudget,
    leaveSharedBudget,
    inviteMember,
    updateMemberRole,
    removeMember,
    getUserRole,
    canManageMembers,
    canEditBudget,
    addSharedTransaction,
  } = useSharedBudget();

  const { transactions, loading: loadingTransactions } = useSharedTransactions(budgetId as string);

  const [budget, setBudget] = useState(
    sharedBudgets.find((b) => b.id === budgetId) || null
  );
  const [loading, setLoading] = useState(!budget);

  // Invite State
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Expense State
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [addingExpense, setAddingExpense] = useState(false);

  useEffect(() => {
    if (budgetId) {
      if (!budget) {
        getSharedBudget(budgetId).then((b) => {
          setBudget(b);
          setLoading(false);
        });
      } else {
        setBudget(budget);
        setLoading(false);
      }
    }
  }, [budgetId, sharedBudgets]);

  const handleAddExpense = async () => {
    if (!expenseAmount || isNaN(Number(expenseAmount))) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }
    if (!expenseDescription.trim()) {
      Alert.alert("Error", "Please enter a description");
      return;
    }

    try {
      setAddingExpense(true);
      await addSharedTransaction(budgetId as string, {
        budgetId: budgetId as string,
        amount: Number(expenseAmount),
        description: expenseDescription.trim(),
        paidBy: user?.uid || "",
        paidByName: user?.email || "Unknown",
        createdBy: user?.uid || "",
      });
      setExpenseAmount("");
      setExpenseDescription("");
      setShowExpenseModal(false);
      Alert.alert("Success", "Expense added!");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to add expense");
    } finally {
      setAddingExpense(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      Alert.alert("Error", "Please enter an email address");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail.trim())) {
      Alert.alert("Error", "Please enter a valid email address");
      return;
    }

    try {
      setInviting(true);
      await inviteMember(budgetId, inviteEmail.trim(), inviteRole);
      Alert.alert("Success", `Invitation sent to ${inviteEmail.trim()}`);
      setInviteEmail("");
      setShowInviteModal(false);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to send invitation");
    } finally {
      setInviting(false);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: MemberRole) => {
    try {
      await updateMemberRole(budgetId, userId, newRole);
      Alert.alert("Success", "Member role updated");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update role");
    }
  };

  const handleRemoveMember = (userId: string, memberName: string) => {
    Alert.alert(
      "Remove Member",
      `Are you sure you want to remove ${memberName} from this budget?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await removeMember(budgetId, userId);
              Alert.alert("Success", "Member removed");
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to remove member");
            }
          },
        },
      ]
    );
  };

  const handleLeave = () => {
    Alert.alert(
      "Leave Budget",
      "Are you sure you want to leave this shared budget? You'll need to be invited again to rejoin.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              await leaveSharedBudget(budgetId);
              Alert.alert("Success", "You've left the budget", [
                {
                  text: "OK",
                  onPress: () => router.back(),
                },
              ]);
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to leave budget");
            }
          },
        },
      ]
    );
  };

  const handleDelete = async () => {
    try {
      await deleteSharedBudget(budgetId);
      Alert.alert("Success", "Budget deleted", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to delete budget");
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  if (!budget) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.errorText, { color: colors.text }]}>Budget not found</Text>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: colors.primary }]}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const canManage = canManageMembers(budgetId);
  const isOwner = budget.createdBy === user?.uid;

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
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{budget.name}</Text>
            {budget.description ? (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {budget.description}
              </Text>
            ) : null}
          </View>
          {canManage && (
            <TouchableOpacity
              onPress={() => setShowInviteModal(true)}
              style={styles.inviteButton}
            >
              <Ionicons name="person-add-outline" size={24} color="#fff" />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Budget Info */}
        <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Ionicons name="people" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Members</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{budget.memberCount}</Text>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
              <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Created</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>
                {new Date(budget.createdAt.toString()).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Members List */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Members</Text>
          {budget.members.map((member) => {
            const isCurrentUser = member.userId === user?.uid;
            const canEditThisMember = canManage && member.userId !== budget.createdBy;
            const isThisOwner = member.userId === budget.createdBy;

            return (
              <View
                key={member.userId}
                style={[styles.memberCard, { backgroundColor: colors.card }]}
              >
                <View style={styles.memberContent}>
                  <View style={[styles.memberAvatar, { backgroundColor: colors.primary + "20" }]}>
                    <Text style={[styles.memberAvatarText, { color: colors.primary }]}>
                      {(member.name || member.email).charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.memberInfo}>
                    <View style={styles.memberNameRow}>
                      <Text style={[styles.memberName, { color: colors.text }]}>
                        {member.name || member.email}
                      </Text>
                      {isThisOwner && (
                        <View style={[styles.ownerBadge, { backgroundColor: colors.primary }]}>
                          <Text style={styles.ownerBadgeText}>Owner</Text>
                        </View>
                      )}
                      {member.role === "admin" && !isThisOwner && (
                        <View style={[styles.roleBadge, { backgroundColor: "#8B5CF6" }]}>
                          <Text style={styles.roleBadgeText}>Admin</Text>
                        </View>
                      )}
                      {isCurrentUser && (
                        <Text style={[styles.youBadge, { color: colors.textSecondary }]}>(You)</Text>
                      )}
                    </View>
                    <Text style={[styles.memberEmail, { color: colors.textSecondary }]}>
                      {member.email}
                    </Text>
                  </View>
                </View>
                {canEditThisMember && (
                  <View style={styles.memberActions}>
                    <TouchableOpacity
                      style={styles.memberActionButton}
                      onPress={() => {
                        Alert.alert(
                          "Change Role",
                          `Change ${member.name || member.email}'s role:`,
                          [
                            { text: "Cancel", style: "cancel" },
                            {
                              text: "Admin",
                              onPress: () => handleUpdateRole(member.userId, "admin"),
                            },
                            {
                              text: "Member",
                              onPress: () => handleUpdateRole(member.userId, "member"),
                            },
                            {
                              text: "Viewer",
                              onPress: () => handleUpdateRole(member.userId, "viewer"),
                            },
                          ]
                        );
                      }}
                    >
                      <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.memberActionButton}
                      onPress={() => handleRemoveMember(member.userId, member.name || member.email)}
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Transactions Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Shared Expenses</Text>
            <TouchableOpacity
              onPress={() => setShowExpenseModal(true)}
              style={[styles.addButton, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addButtonText}>Add Expense</Text>
            </TouchableOpacity>
          </View>

          {loadingTransactions ? (
            <ActivityIndicator color={colors.primary} />
          ) : transactions.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No expenses yet. Add one!
            </Text>
          ) : (
            transactions.map((tx) => (
              <View key={tx.id} style={[styles.transactionCard, { backgroundColor: colors.card }]}>
                <View style={styles.transactionIcon}>
                  <Ionicons name="cart-outline" size={24} color={colors.primary} />
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={[styles.transactionDesc, { color: colors.text }]}>
                    {tx.description}
                  </Text>
                  <Text style={[styles.transactionMeta, { color: colors.textSecondary }]}>
                    {tx.paidByName} • {new Date(tx.date.toString()).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={[styles.transactionAmount, { color: colors.text }]}>
                  {currency}{tx.amount.toFixed(2)}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          {isOwner && (
            <TouchableOpacity
              style={[styles.dangerButton, { backgroundColor: "#FEE2E2" }]}
              onPress={() => setShowDeleteConfirm(true)}
            >
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
              <Text style={[styles.dangerButtonText, { color: "#EF4444" }]}>
                Delete Budget
              </Text>
            </TouchableOpacity>
          )}
          {!isOwner && (
            <TouchableOpacity
              style={[styles.dangerButton, { backgroundColor: "#FEE2E2" }]}
              onPress={handleLeave}
            >
              <Ionicons name="log-out-outline" size={20} color="#EF4444" />
              <Text style={[styles.dangerButtonText, { color: "#EF4444" }]}>Leave Budget</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Invite Modal */}
      <Modal
        visible={showInviteModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInviteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Invite Member</Text>
              <TouchableOpacity onPress={() => setShowInviteModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Email Address</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
                  placeholder="user@example.com"
                  placeholderTextColor={colors.textSecondary}
                  value={inviteEmail}
                  onChangeText={setInviteEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Role</Text>
                <View style={styles.roleButtons}>
                  {(["member", "admin", "viewer"] as MemberRole[]).map((role) => (
                    <TouchableOpacity
                      key={role}
                      style={[
                        styles.roleButton,
                        { backgroundColor: colors.background },
                        inviteRole === role && {
                          backgroundColor: colors.primary,
                        },
                      ]}
                      onPress={() => setInviteRole(role)}
                    >
                      <Text
                        style={[
                          styles.roleButtonText,
                          { color: inviteRole === role ? "#fff" : colors.text },
                        ]}
                      >
                        {role.charAt(0).toUpperCase() + role.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  { backgroundColor: colors.primary },
                  inviting && styles.modalButtonDisabled,
                ]}
                onPress={handleInvite}
                disabled={inviting}
              >
                {inviting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="send-outline" size={20} color="#fff" />
                    <Text style={styles.modalButtonText}>Send Invitation</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Expense Modal */}
      <Modal
        visible={showExpenseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExpenseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Expense</Text>
              <TouchableOpacity onPress={() => setShowExpenseModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  value={expenseAmount}
                  onChangeText={setExpenseAmount}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.text }]}>Description</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
                  placeholder="What was this for?"
                  placeholderTextColor={colors.textSecondary}
                  value={expenseDescription}
                  onChangeText={setExpenseDescription}
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  { backgroundColor: colors.primary },
                  addingExpense && styles.modalButtonDisabled,
                ]}
                onPress={handleAddExpense}
                disabled={addingExpense}
              >
                {addingExpense ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="add-circle-outline" size={20} color="#fff" />
                    <Text style={styles.modalButtonText}>Add Expense</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Delete Budget?</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
              This will permanently delete this shared budget and all its data. This action cannot
              be undone.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalActionButton, { backgroundColor: colors.background }]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={[styles.modalActionText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalActionButton, { backgroundColor: "#EF4444" }]}
                onPress={handleDelete}
              >
                <Text style={[styles.modalActionText, { color: "#fff" }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  backButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  headerContent: {
    flex: 1,
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#fff",
    opacity: 0.9,
    marginTop: 4,
  },
  inviteButton: {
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 24,
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  infoItem: {
    alignItems: "center",
    gap: 8,
  },
  infoLabel: {
    fontSize: 12,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "600",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyText: {
    textAlign: "center",
    fontStyle: "italic",
    padding: 20,
  },
  transactionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.05)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionDesc: {
    fontSize: 16,
    fontWeight: "600",
  },
  transactionMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "700",
  },
  memberCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  memberContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  memberAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  memberAvatarText: {
    fontSize: 20,
    fontWeight: "700",
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "600",
  },
  ownerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  ownerBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  youBadge: {
    fontSize: 12,
    fontStyle: "italic",
  },
  memberEmail: {
    fontSize: 14,
  },
  memberActions: {
    flexDirection: "row",
    gap: 8,
  },
  memberActionButton: {
    padding: 8,
  },
  actionsSection: {
    marginTop: 8,
  },
  dangerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  dangerButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  modalBody: {
    gap: 16,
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
    borderColor: "rgba(0,0,0,0.1)",
  },
  roleButtons: {
    flexDirection: "row",
    gap: 8,
  },
  roleButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  roleButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  modalButtonDisabled: {
    opacity: 0.5,
  },
  modalButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalActionButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  modalActionText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
