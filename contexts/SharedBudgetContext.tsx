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
  useState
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

export type SharedTransaction = {
  id: string;
  budgetId: string;
  amount: number;
  description: string;
  paidBy: string; // userId
  paidByName: string;
  date: Timestamp | Date;
  createdAt: Timestamp | Date;
  createdBy: string;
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

  // Transaction operations
  addSharedTransaction: (
    budgetId: string,
    transaction: Omit<SharedTransaction, "id" | "createdAt" | "date">
  ) => Promise<string | null>;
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
    // Query based on memberIds array which is easier for Security Rules
    const q = query(budgetsRef, where("memberIds", "array-contains", user.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const budgets: SharedBudget[] = [];
        snapshot.forEach((doc) => {
          budgets.push(docToSharedBudget(doc.data(), doc.id));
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

        // Get user's name
        let userName = user.email || "Unknown";
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            userName = userData.name || user.email || "Unknown";
          }
        } catch (e) {
          console.error("[createSharedBudget] Error fetching user name:", e);
        }

        // Create the budget object
        const timestamp = new Date();
        const newBudget = {
          name,
          description: description || "",
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          members: [
            {
              userId: user.uid,
              email: user.email || "",
              name: userName,
              role: "owner",
              joinedAt: timestamp,
            },
          ],
          memberIds: [user.uid], // Critical for security rules querability
          memberCount: 1,
          isActive: true,
        };

        const docRef = await addDoc(collection(db, "sharedBudgets"), newBudget);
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
      if (!user) throw new Error("You must be logged in");
      if (!canEditBudget(budgetId)) throw new Error("Permission denied");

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
    [user] // Dependencies
  );

  // Delete shared budget
  const deleteSharedBudget = useCallback(
    async (budgetId: string): Promise<void> => {
      if (!user) throw new Error("You must be logged in");

      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) throw new Error("Budget not found");
      if (budget.createdBy !== user.uid) throw new Error("Only owner can delete");

      try {
        // Delete invitations
        const invitationsRef = collection(db, "sharedBudgetInvitations");
        const invitationsQuery = query(invitationsRef, where("budgetId", "==", budgetId));
        const invitationsSnapshot = await getDocs(invitationsQuery);
        await Promise.all(invitationsSnapshot.docs.map((doc) => deleteDoc(doc.ref)));

        // Delete budget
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
        if (!budgetDoc.exists()) return null;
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
      if (!user) throw new Error("You must be logged in");

      try {
        const budgetRef = doc(db, "sharedBudgets", budgetId);
        const budgetDoc = await getDoc(budgetRef);

        if (!budgetDoc.exists()) throw new Error("Budget not found");

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];
        const memberIds = budgetData.memberIds || [];

        const updatedMembers = members.filter((m: any) => m.userId !== user.uid);
        const updatedMemberIds = memberIds.filter((id: string) => id !== user.uid);

        if (budgetData.createdBy === user.uid && updatedMembers.length > 0) {
          const newOwner = updatedMembers.find((m: any) => m.role === "admin") || updatedMembers[0];
          await updateDoc(budgetRef, {
            members: updatedMembers,
            memberIds: updatedMemberIds,
            memberCount: updatedMembers.length,
            createdBy: newOwner.userId,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(budgetRef, {
            members: updatedMembers,
            memberIds: updatedMemberIds,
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
    async (budgetId: string, email: string, role: MemberRole = "member"): Promise<void> => {
      if (!user) throw new Error("You must be logged in");
      if (!canManageMembers(budgetId)) throw new Error("Permission denied");

      const budget = sharedBudgets.find((b) => b.id === budgetId);
      if (!budget) throw new Error("Budget not found");

      if (budget.members.some((m) => m.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("User is already a member");
      }

      try {
        let inviterName = user.email || "Unknown";
        // fetch name logic... simplified for brevity match original if needed or keep optimization
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) inviterName = userDoc.data().name || user.email || "Unknown";
        } catch (e) { }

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
          expiresAt,
        });
      } catch (err: any) {
        console.error("Error inviting member:", err);
        throw err;
      }
    },
    [user, sharedBudgets] // canManageMembers depends on this
  );

  // Accept invitation
  const acceptInvitation = useCallback(
    async (invitationId: string): Promise<void> => {
      if (!user) throw new Error("You must be logged in");

      try {
        const invitationRef = doc(db, "sharedBudgetInvitations", invitationId);
        const invitationDoc = await getDoc(invitationRef);
        if (!invitationDoc.exists()) throw new Error("Invitation not found");

        const invitationData = invitationDoc.data();
        if (invitationData.email.toLowerCase() !== user.email?.toLowerCase()) throw new Error("Not for you");
        if (invitationData.status !== "pending") throw new Error("Invalid invitation");

        let userName = user.email || "Unknown";
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) userName = userDoc.data().name || user.email || "Unknown";
        } catch (e) { }

        const budgetRef = doc(db, "sharedBudgets", invitationData.budgetId);
        const budgetDoc = await getDoc(budgetRef);
        if (!budgetDoc.exists()) throw new Error("Budget not found");

        const budgetData = budgetDoc.data();
        const members = budgetData.members || [];
        const memberIds = budgetData.memberIds || [];

        if (!members.some((m: any) => m.userId === user.uid)) {
          members.push({
            userId: user.uid,
            email: user.email || "",
            name: userName,
            role: invitationData.role || "member",
            joinedAt: new Date(), // using local date for simpler formatting in doc update
            invitedBy: invitationData.invitedBy,
          });

          if (!memberIds.includes(user.uid)) {
            memberIds.push(user.uid);
          }

          await updateDoc(budgetRef, {
            members,
            memberIds,
            memberCount: members.length,
            updatedAt: serverTimestamp(),
          });
        }

        await updateDoc(invitationRef, { status: "accepted" });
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
        await updateDoc(doc(db, "sharedBudgetInvitations", invitationId), { status: "rejected" });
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
      if (!user) throw new Error("You must be logged in");
      try {
        const invitationRef = doc(db, "sharedBudgetInvitations", invitationId);
        const invitationDoc = await getDoc(invitationRef);
        if (!invitationDoc.exists()) throw new Error("Invitation not found");

        const data = invitationDoc.data();
        const budget = sharedBudgets.find(b => b.id === data.budgetId);
        if (!budget || !canManageMembers(budget.id)) throw new Error("Permission denied");

        await deleteDoc(invitationRef);
      } catch (err: any) {
        console.error("Error canceling invitation:", err);
        throw err;
      }
    },
    [user, sharedBudgets]
  );

  // Get invitation by email (kept same logic)
  const getInvitationByEmail = useCallback(async (email: string): Promise<SharedBudgetInvitation | null> => {
    try {
      const q = query(
        collection(db, "sharedBudgetInvitations"),
        where("email", "==", email.toLowerCase()),
        where("status", "==", "pending")
      );
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      const d = snapshot.docs[0].data();
      return {
        id: snapshot.docs[0].id,
        budgetId: d.budgetId,
        budgetName: d.budgetName,
        email: d.email,
        invitedBy: d.invitedBy,
        role: d.role,
        status: d.status,
        createdAt: convertTimestamp(d.createdAt),
        expiresAt: d.expiresAt ? convertTimestamp(d.expiresAt) : undefined,
      } as SharedBudgetInvitation;
    } catch (err) { return null; }
  }, []);

  // Update member role (kept logic, updated syntax slightly for brevity if needed, but keeping generally same)
  const updateMemberRole = useCallback(async (budgetId: string, userId: string, role: MemberRole) => {
    if (!user) throw new Error("Logged in required");
    if (!canManageMembers(budgetId)) throw new Error("Permission denied");
    try {
      const budgetRef = doc(db, "sharedBudgets", budgetId);
      const snap = await getDoc(budgetRef);
      if (!snap.exists()) throw new Error("Budget not found");
      const members = snap.data().members.map((m: any) => m.userId === userId ? { ...m, role } : m);
      await updateDoc(budgetRef, { members, updatedAt: serverTimestamp() });
    } catch (e) { throw e; }
  }, [user]);

  // Remove member
  const removeMember = useCallback(async (budgetId: string, userId: string) => {
    if (!user) throw new Error("Logged in required");
    if (!canManageMembers(budgetId)) throw new Error("Permission denied");
    if (userId === user.uid) throw new Error("Use leave");

    const budget = sharedBudgets.find(b => b.id === budgetId);
    if (budget?.createdBy === userId) throw new Error("Cannot remove owner");

    try {
      const budgetRef = doc(db, "sharedBudgets", budgetId);
      const snap = await getDoc(budgetRef);
      if (!snap.exists()) throw new Error("Budget not found");
      const data = snap.data();
      const members = (data.members || []).filter((m: any) => m.userId !== userId);
      const memberIds = (data.memberIds || []).filter((id: string) => id !== userId);

      await updateDoc(budgetRef, { members, memberIds, memberCount: members.length, updatedAt: serverTimestamp() });
    } catch (e) { throw e; }
  }, [user, sharedBudgets]);

  // getUserRole/canManage... kept same
  const getUserRole = useCallback((budgetId: string) => {
    if (!user) return null;
    const budget = sharedBudgets.find(b => b.id === budgetId);
    return budget?.members.find(m => m.userId === user.uid)?.role || null;
  }, [user, sharedBudgets]);

  const canManageMembers = useCallback((budgetId: string) => {
    const role = getUserRole(budgetId);
    return role === "owner" || role === "admin";
  }, [getUserRole]);

  const canEditBudget = useCallback((budgetId: string) => {
    const role = getUserRole(budgetId);
    return role === "owner" || role === "admin" || role === "member";
  }, [getUserRole]);


  // Add shared transaction
  const addSharedTransaction = useCallback(
    async (
      budgetId: string,
      transaction: Omit<SharedTransaction, "id" | "createdAt" | "date">
    ): Promise<string | null> => {
      if (!user) throw new Error("You must be logged in");
      if (!canEditBudget(budgetId)) throw new Error("Permission denied");

      try {
        const transactionsRef = collection(db, "sharedBudgets", budgetId, "transactions");
        const docRef = await addDoc(transactionsRef, {
          ...transaction,
          date: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
        return docRef.id;
      } catch (err: any) {
        console.error("Error adding shared transaction:", err);
        throw err;
      }
    },
    [user, canEditBudget]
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
        addSharedTransaction,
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

// Hook to listen to transactions for a specific budget
export const useSharedTransactions = (budgetId: string) => {
  const [transactions, setTransactions] = useState<SharedTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!budgetId) return;

    const q = query(
      collection(db, "sharedBudgets", budgetId, "transactions"),
      // orderBy("date", "desc") 
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs: SharedTransaction[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        txs.push({
          id: doc.id,
          budgetId,
          amount: data.amount,
          description: data.description,
          paidBy: data.paidBy,
          paidByName: data.paidByName,
          date: data.date?.toDate ? data.date.toDate() : new Date(),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          createdBy: data.createdBy,
        });
      });
      // Sort client-side
      txs.sort((a, b) => {
        const dateA = a.date instanceof Date ? a.date.getTime() : 0;
        const dateB = b.date instanceof Date ? b.date.getTime() : 0;
        return dateB - dateA;
      });
      setTransactions(txs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [budgetId]);

  return { transactions, loading };
};
