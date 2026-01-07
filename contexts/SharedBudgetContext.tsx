import { db } from "@/firebase";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    onSnapshot,
    query,
    serverTimestamp,
    updateDoc,
    where,
    type DocumentData,
    type Timestamp,
} from "firebase/firestore";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import { useAuth } from "./AuthContext";

/* ================= TYPES ================= */

export type MemberRole = "owner" | "admin" | "member" | "viewer";

export type SharedBudgetMember = {
  userId: string;
  email: string;
  name?: string;
  role: MemberRole;
  joinedAt: Timestamp | Date;
  invitedBy?: string;
};

export type InvitationStatus = "pending" | "accepted" | "rejected" | "expired";

export type SharedBudgetInvitation = {
  id: string;
  budgetId: string;
  budgetName: string;
  email: string;
  invitedBy: string;
  invitedByName?: string;
  role: MemberRole;
  status: InvitationStatus;
  createdAt: Timestamp | Date;
  expiresAt?: Timestamp | Date;
};

export type SharedBudget = {
  id: string;
  name: string;
  description?: string;
  createdBy: string;
  createdAt: Timestamp | Date;
  updatedAt: Timestamp | Date;
  members: SharedBudgetMember[];
  memberCount: number;
  isActive: boolean;
};

type SharedBudgetContextType = {
  sharedBudgets: SharedBudget[];
  invitations: SharedBudgetInvitation[];
  loading: boolean;
  error: string | null;

  // Budget operations
  createSharedBudget: (
    name: string,
    description?: string
  ) => Promise<string | null>;
  updateSharedBudget: (
    budgetId: string,
    updates: Partial<Pick<SharedBudget, "name" | "description">>
  ) => Promise<void>;
  deleteSharedBudget: (budgetId: string) => Promise<void>;
  getSharedBudget: (budgetId: string) => Promise<SharedBudget | null>;
  leaveSharedBudget: (budgetId: string) => Promise<void>;

  // Invitation operations
  inviteMember: (
    budgetId: string,
    email: string,
    role?: MemberRole
  ) => Promise<void>;
  acceptInvitation: (invitationId: string) => Promise<void>;
  rejectInvitation: (invitationId: string) => Promise<void>;
  cancelInvitation: (invitationId: string) => Promise<void>;
  getInvitationByEmail: (
    email: string
  ) => Promise<SharedBudgetInvitation | null>;

  // Member operations
  updateMemberRole: (
    budgetId: string,
    userId: string,
    role: MemberRole
  ) => Promise<void>;
  removeMember: (budgetId: string, userId: string) => Promise<void>;

  // Helper functions
  getUserRole: (budgetId: string) => MemberRole | null;
  canManageMembers: (budgetId: string) => boolean;
  canEditBudget: (budgetId: string) => boolean;
};

export const SharedBudgetContext = createContext<SharedBudgetContextType | undefined>(undefined);

/* ================= PROVIDER ================= */

export const SharedBudgetProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const [sharedBudgets, setSharedBudgets] = useState<SharedBudget[]>([]);
  const [invitations, setInvitations] = useState<SharedBudgetInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Helper to convert Firestore timestamp to Date
  const convertTimestamp = (timestamp: any): Date => {
    if (!timestamp) return new Date();
    if (timestamp?.toDate) {
      return timestamp.toDate();
    }
    if (timestamp instanceof Date) {
      return timestamp;
    }
    return new Date();
  };

  // Helper to convert DocumentData to SharedBudget
  const docToSharedBudget = (docData: DocumentData, id: string): SharedBudget => {
    return {
      id,
      name: docData.name || "",
      description: docData.description || "",
      createdBy: docData.createdBy || "",
      createdAt: convertTimestamp(docData.createdAt),
      updatedAt: convertTimestamp(docData.updatedAt),
      members: (docData.members || []).map((m: any) => ({
        ...m,
        joinedAt: convertTimestamp(m.joinedAt),
      })),
      memberCount: docData.memberCount || docData.members?.length || 0,
      isActive: docData.isActive !== false,
    };
  };

  // Load shared budgets where user is a member
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const budgetsRef = collection(db, "sharedBudgets");

    // Firestore doesn't support querying nested objects in arrays easily,
    // so we'll load all budgets and filter client-side
    // In production, you might want to maintain a separate collection mapping userId -> budgetIds
    const unsubscribe = onSnapshot(
      budgetsRef,
      (snapshot) => {
        const budgets: SharedBudget[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          const members = data.members || [];
          // Check if user is actually a member
          const isMember = members.some(
            (m: SharedBudgetMember) => m.userId === user.uid
          );
          if (isMember) {
            budgets.push(docToSharedBudget(data, doc.id));
          }
        });
        setSharedBudgets(budgets);
        setLoading(false);
      },
      (err) => {
        console.error("Error loading shared budgets:", err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Load invitations for current user
  useEffect(() => {
    if (!user?.email) {
      return;
    }

    const invitationsRef = collection(db, "sharedBudgetInvitations");
    const q = query(
      invitationsRef,
      where("email", "==", user.email),
      where("status", "==", "pending")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const invs: SharedBudgetInvitation[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          invs.push({
            id: doc.id,
            budgetId: data.budgetId || "",
            budgetName: data.budgetName || "",
            email: data.email || "",
            invitedBy: data.invitedBy || "",
            invitedByName: data.invitedByName || "",
            role: (data.role || "member") as MemberRole,
            status: (data.status || "pending") as InvitationStatus,
            createdAt: convertTimestamp(data.createdAt),
            expiresAt: data.expiresAt ? convertTimestamp(data.expiresAt) : undefined,
          });
        });
        setInvitations(invs);
      },
      (err) => {
        console.error("Error loading invitations:", err);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Create shared budget
  const createSharedBudget = useCallback(
    async (name: string, description?: string): Promise<string | null> => {
      console.log("[createSharedBudget] Starting budget creation");
      console.log("[createSharedBudget] User:", user?.uid);
      
      if (!user) {
        const errorMsg = "You must be logged in to create a shared budget";
        console.error("[createSharedBudget] Error:", errorMsg);
        setError(errorMsg);
        return null;
      }

      try {
        setError(null);
        console.log("[createSharedBudget] Fetching user details...");
        
        // Get user's name from users collection
        let userName = user.email || "Unknown";
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          console.log("[createSharedBudget] User doc exists:", userDoc.exists());
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log("[createSharedBudget] User data:", userData);
            userName = userData.name || user.email || "Unknown";
          }
        } catch (e) {
          console.error("[createSharedBudget] Error fetching user name:", e);
        }

        console.log("[createSharedBudget] Creating budget object...");
        // Create the budget object with proper timestamps
        const timestamp = new Date();
        const newBudget: Omit<SharedBudget, "id"> = {
          name,
          description: description || "",
          createdBy: user.uid,
          createdAt: serverTimestamp() as any, // This is fine at the root level
          updatedAt: serverTimestamp() as any, // This is fine at the root level
          members: [
            {
              userId: user.uid,
              email: user.email || "",
              name: userName,
              role: "owner",
              joinedAt: timestamp, // Use a regular Date object here instead of serverTimestamp()
            },
          ],
          memberCount: 1,
          isActive: true,
        };

        console.log("[createSharedBudget] Attempting to save to Firestore...");
        console.log("[createSharedBudget] Budget data:", JSON.stringify(newBudget, null, 2));
        
        const docRef = await addDoc(
          collection(db, "sharedBudgets"),
          newBudget
        );
        
        console.log("[createSharedBudget] Budget created successfully with ID:", docRef.id);
        return docRef.id;
      } catch (err: any) {
        console.error("Error creating shared budget:", err);
        setError(err.message || "Failed to create shared budget");
        return null;
      }
    },
    [user]
  );

  // Update shared budget
  const updateSharedBudget = useCallback(
    async (
      budgetId: string,
      updates: Partial<Pick<SharedBudget, "name" | "description">>
    ): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      if (!canEditBudget(budgetId)) {
        throw new Error("You don't have permission to edit this budget");
      }

      try {
        const budgetRef = doc(db, "sharedBudgets", budgetId);
        await updateDoc(budgetRef, {
          ...updates,
          updatedAt: serverTimestamp(),
        });
      } catch (err: any) {
        console.error("Error updating shared budget:", err);
        throw err;
      }
    },
    [user]
  );

  // Delete shared budget
  const deleteSharedBudget = useCallback(
    async (budgetId: string): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) {
        throw new Error("Budget not found");
      }

      if (budget.createdBy !== user.uid) {
        throw new Error("Only the owner can delete the budget");
      }

      try {
        // Delete all invitations for this budget
        const invitationsRef = collection(db, "sharedBudgetInvitations");
        const invitationsQuery = query(
          invitationsRef,
          where("budgetId", "==", budgetId)
        );
        const invitationsSnapshot = await getDocs(invitationsQuery);
        const deletePromises = invitationsSnapshot.docs.map((doc) =>
          deleteDoc(doc.ref)
        );
        await Promise.all(deletePromises);

        // Delete the budget
        await deleteDoc(doc(db, "sharedBudgets", budgetId));
      } catch (err: any) {
        console.error("Error deleting shared budget:", err);
        throw err;
      }
    },
    [user, sharedBudgets]
  );

  // Get shared budget by ID
  const getSharedBudget = useCallback(
    async (budgetId: string): Promise<SharedBudget | null> => {
      try {
        const budgetDoc = await getDoc(doc(db, "sharedBudgets", budgetId));
        if (!budgetDoc.exists()) {
          return null;
        }
        return docToSharedBudget(budgetDoc.data(), budgetDoc.id);
      } catch (err: any) {
        console.error("Error getting shared budget:", err);
        return null;
      }
    },
    []
  );

  // Leave shared budget
  const leaveSharedBudget = useCallback(
    async (budgetId: string): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      try {
        const budgetRef = doc(db, "sharedBudgets", budgetId);
        const budgetDoc = await getDoc(budgetRef);
        
        if (!budgetDoc.exists()) {
          throw new Error("Budget not found");
        }

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];
        const updatedMembers = members.filter(
          (m: SharedBudgetMember) => m.userId !== user.uid
        );

        // If owner is leaving and there are other members, transfer ownership to first admin or member
        if (budgetData.createdBy === user.uid && updatedMembers.length > 0) {
          const newOwner = updatedMembers.find(
            (m: SharedBudgetMember) => m.role === "admin"
          ) || updatedMembers[0];
          
          await updateDoc(budgetRef, {
            members: updatedMembers,
            memberCount: updatedMembers.length,
            createdBy: newOwner.userId,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(budgetRef, {
            members: updatedMembers,
            memberCount: updatedMembers.length,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err: any) {
        console.error("Error leaving shared budget:", err);
        throw err;
      }
    },
    [user]
  );

  // Invite member
  const inviteMember = useCallback(
    async (
      budgetId: string,
      email: string,
      role: MemberRole = "member"
    ): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      if (!canManageMembers(budgetId)) {
        throw new Error("You don't have permission to invite members");
      }

      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) {
        throw new Error("Budget not found");
      }

      // Check if user is already a member
      const isAlreadyMember = budget.members.some(
        (m) => m.email.toLowerCase() === email.toLowerCase()
      );
      if (isAlreadyMember) {
        throw new Error("User is already a member of this budget");
      }

      try {
        // Get inviter's name
        let inviterName = user.email || "Unknown";
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            inviterName = userDoc.data().name || user.email || "Unknown";
          }
        } catch (e) {
          console.warn("Could not fetch user name:", e);
        }

        // Create invitation (expires in 7 days)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await addDoc(collection(db, "sharedBudgetInvitations"), {
          budgetId,
          budgetName: budget.name,
          email: email.toLowerCase(),
          invitedBy: user.uid,
          invitedByName: inviterName,
          role,
          status: "pending",
          createdAt: serverTimestamp(),
          expiresAt: expiresAt,
        });
      } catch (err: any) {
        console.error("Error inviting member:", err);
        throw err;
      }
    },
    [user, sharedBudgets]
  );

  // Accept invitation
  const acceptInvitation = useCallback(
    async (invitationId: string): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      try {
        const invitationRef = doc(db, "sharedBudgetInvitations", invitationId);
        const invitationDoc = await getDoc(invitationRef);

        if (!invitationDoc.exists()) {
          throw new Error("Invitation not found");
        }

        const invitationData = invitationDoc.data();

        // Verify invitation is for current user
        if (invitationData.email.toLowerCase() !== user.email?.toLowerCase()) {
          throw new Error("This invitation is not for you");
        }

        if (invitationData.status !== "pending") {
          throw new Error("This invitation is no longer valid");
        }

        // Get user's name
        let userName = user.email || "Unknown";
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            userName = userDoc.data().name || user.email || "Unknown";
          }
        } catch (e) {
          console.warn("Could not fetch user name:", e);
        }

        // Add user to budget
        const budgetRef = doc(db, "sharedBudgets", invitationData.budgetId);
        const budgetDoc = await getDoc(budgetRef);

        if (!budgetDoc.exists()) {
          throw new Error("Budget not found");
        }

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];

        // Check if already a member
        const isAlreadyMember = members.some(
          (m: SharedBudgetMember) => m.userId === user.uid
        );

        if (!isAlreadyMember) {
          members.push({
            userId: user.uid,
            email: user.email || "",
            name: userName,
            role: invitationData.role || "member",
            joinedAt: serverTimestamp() as any,
            invitedBy: invitationData.invitedBy,
          });

          await updateDoc(budgetRef, {
            members,
            memberCount: members.length,
            updatedAt: serverTimestamp(),
          });
        }

        // Update invitation status
        await updateDoc(invitationRef, {
          status: "accepted",
        });
      } catch (err: any) {
        console.error("Error accepting invitation:", err);
        throw err;
      }
    },
    [user]
  );

  // Reject invitation
  const rejectInvitation = useCallback(
    async (invitationId: string): Promise<void> => {
      try {
        const invitationRef = doc(db, "sharedBudgetInvitations", invitationId);
        await updateDoc(invitationRef, {
          status: "rejected",
        });
      } catch (err: any) {
        console.error("Error rejecting invitation:", err);
        throw err;
      }
    },
    []
  );

  // Cancel invitation
  const cancelInvitation = useCallback(
    async (invitationId: string): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      try {
        const invitationRef = doc(db, "sharedBudgetInvitations", invitationId);
        const invitationDoc = await getDoc(invitationRef);

        if (!invitationDoc.exists()) {
          throw new Error("Invitation not found");
        }

        const invitationData = invitationDoc.data();
        const budget = sharedBudgets.find((b) => b.id === invitationData.budgetId);

        if (!budget || !canManageMembers(budget.id)) {
          throw new Error("You don't have permission to cancel this invitation");
        }

        await deleteDoc(invitationRef);
      } catch (err: any) {
        console.error("Error canceling invitation:", err);
        throw err;
      }
    },
    [user, sharedBudgets]
  );

  // Get invitation by email
  const getInvitationByEmail = useCallback(
    async (email: string): Promise<SharedBudgetInvitation | null> => {
      try {
        const invitationsRef = collection(db, "sharedBudgetInvitations");
        const q = query(
          invitationsRef,
          where("email", "==", email.toLowerCase()),
          where("status", "==", "pending")
        );
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
          return null;
        }

        const doc = snapshot.docs[0];
        const data = doc.data();
        return {
          id: doc.id,
          budgetId: data.budgetId || "",
          budgetName: data.budgetName || "",
          email: data.email || "",
          invitedBy: data.invitedBy || "",
          invitedByName: data.invitedByName || "",
          role: (data.role || "member") as MemberRole,
          status: (data.status || "pending") as InvitationStatus,
          createdAt: convertTimestamp(data.createdAt),
          expiresAt: data.expiresAt ? convertTimestamp(data.expiresAt) : undefined,
        };
      } catch (err: any) {
        console.error("Error getting invitation:", err);
        return null;
      }
    },
    []
  );

  // Update member role
  const updateMemberRole = useCallback(
    async (
      budgetId: string,
      userId: string,
      role: MemberRole
    ): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      if (!canManageMembers(budgetId)) {
        throw new Error("You don't have permission to update member roles");
      }

      try {
        const budgetRef = doc(db, "sharedBudgets", budgetId);
        const budgetDoc = await getDoc(budgetRef);

        if (!budgetDoc.exists()) {
          throw new Error("Budget not found");
        }

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];
        const updatedMembers = members.map((m: SharedBudgetMember) =>
          m.userId === userId ? { ...m, role } : m
        );

        await updateDoc(budgetRef, {
          members: updatedMembers,
          updatedAt: serverTimestamp(),
        });
      } catch (err: any) {
        console.error("Error updating member role:", err);
        throw err;
      }
    },
    [user]
  );

  // Remove member
  const removeMember = useCallback(
    async (budgetId: string, userId: string): Promise<void> => {
      if (!user) {
        throw new Error("You must be logged in");
      }

      if (!canManageMembers(budgetId)) {
        throw new Error("You don't have permission to remove members");
      }

      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) {
        throw new Error("Budget not found");
      }

      // Prevent removing owner
      if (budget.createdBy === userId) {
        throw new Error("Cannot remove the budget owner");
      }

      // Prevent removing yourself
      if (userId === user.uid) {
        throw new Error("Cannot remove yourself. Use leave instead.");
      }

      try {
        const budgetRef = doc(db, "sharedBudgets", budgetId);
        const budgetDoc = await getDoc(budgetRef);

        if (!budgetDoc.exists()) {
          throw new Error("Budget not found");
        }

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];
        const updatedMembers = members.filter(
          (m: SharedBudgetMember) => m.userId !== userId
        );

        await updateDoc(budgetRef, {
          members: updatedMembers,
          memberCount: updatedMembers.length,
          updatedAt: serverTimestamp(),
        });
      } catch (err: any) {
        console.error("Error removing member:", err);
        throw err;
      }
    },
    [user, sharedBudgets]
  );

  // Get user's role in a budget
  const getUserRole = useCallback(
    (budgetId: string): MemberRole | null => {
      if (!user) return null;
      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) return null;
      const member = budget.members.find((m) => m.userId === user.uid);
      return member?.role || null;
    },
    [user, sharedBudgets]
  );

  // Check if user can manage members
  const canManageMembers = useCallback(
    (budgetId: string): boolean => {
      const role = getUserRole(budgetId);
      return role === "owner" || role === "admin";
    },
    [getUserRole]
  );

  // Check if user can edit budget
  const canEditBudget = useCallback(
    (budgetId: string): boolean => {
      const role = getUserRole(budgetId);
      return role === "owner" || role === "admin" || role === "member";
    },
    [getUserRole]
  );

  return (
    <SharedBudgetContext.Provider
      value={{
        sharedBudgets,
        invitations,
        loading,
        error,
        createSharedBudget,
        updateSharedBudget,
        deleteSharedBudget,
        getSharedBudget,
        leaveSharedBudget,
        inviteMember,
        acceptInvitation,
        rejectInvitation,
        cancelInvitation,
        getInvitationByEmail,
        updateMemberRole,
        removeMember,
        getUserRole,
        canManageMembers,
        canEditBudget,
      }}
    >
      {children}
    </SharedBudgetContext.Provider>
  );
};

/* ================= HOOK ================= */

export const useSharedBudget = (): SharedBudgetContextType => {
  const context = useContext(SharedBudgetContext);
  if (!context) {
    throw new Error(
      "useSharedBudget must be used within a SharedBudgetProvider"
    );
  }
  return context;
};
