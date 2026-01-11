
import { db } from "@/firebase";
import { collection, doc, getDocs, writeBatch } from "firebase/firestore";

const EXCHANGE_RATES: Record<string, number> = {
    // Base rates relative to USD (Approximate)
    "USD": 1,
    "INR": 83.5,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 150.0,
    // Map symbols to codes
    "$": 1,        // USD
    "₹": 83.5,     // INR
    "€": 0.92,     // EUR
    "£": 0.79,     // GBP
    "¥": 150.0,    // JPY
};

// Map symbols to standard codes for easier logic if needed, 
// but we used symbols as values in Profile.tsx, so we stick to symbols as keys above.

const getRate = (currencySymbol: string) => {
    return EXCHANGE_RATES[currencySymbol] || 1;
}

export const convertAllUserData = async (userId: string, oldCurrency: string, newCurrency: string) => {
    if (!userId || oldCurrency === newCurrency) return;

    const oldRate = getRate(oldCurrency);
    const newRate = getRate(newCurrency);

    // ratio to multiply: (Amount in USD) * newRate
    // Amount in USD = Amount / oldRate
    // New Amount = (Amount / oldRate) * newRate
    const conversionRatio = newRate / oldRate;

    if (isNaN(conversionRatio) || conversionRatio === 1) return;

    try {
        const batch = writeBatch(db);
        let operationCount = 0;

        // Helper to commit if batch gets too big (Firestore limit is 500)
        const checkCommit = async () => {
            if (operationCount >= 450) {
                await batch.commit();
                operationCount = 0;
            }
        };

        // 1. Convert Transactions
        const txSnapshot = await getDocs(collection(db, "users", userId, "transactions"));
        txSnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.amount) {
                const newAmount = Math.round((data.amount * conversionRatio) * 100) / 100;
                batch.update(doc(db, "users", userId, "transactions", docSnap.id), { amount: newAmount });
                operationCount++;
            }
        });

        // 2. Convert Categories (limit and spent)
        const catSnapshot = await getDocs(collection(db, "users", userId, "categories"));
        catSnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const updates: any = {};
            if (data.limit) updates.limit = Math.round((data.limit * conversionRatio) * 100) / 100;
            if (data.spent) updates.spent = Math.round((data.spent * conversionRatio) * 100) / 100;

            if (Object.keys(updates).length > 0) {
                batch.update(doc(db, "users", userId, "categories", docSnap.id), updates);
                operationCount++;
            }
        });

        // 3. Convert Recurring Transactions
        const recSnapshot = await getDocs(collection(db, "users", userId, "recurring_transactions"));
        recSnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            if (data.amount) {
                const newAmount = Math.round((data.amount * conversionRatio) * 100) / 100;
                batch.update(doc(db, "users", userId, "recurring_transactions", docSnap.id), { amount: newAmount });
                operationCount++;
            }
        });

        // 4. Convert Savings Goals
        const goalSnapshot = await getDocs(collection(db, "users", userId, "savings_goals"));
        goalSnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const updates: any = {};
            if (data.targetAmount) updates.targetAmount = Math.round((data.targetAmount * conversionRatio) * 100) / 100;
            if (data.currentAmount) updates.currentAmount = Math.round((data.currentAmount * conversionRatio) * 100) / 100;

            if (Object.keys(updates).length > 0) {
                batch.update(doc(db, "users", userId, "savings_goals", docSnap.id), updates);
                operationCount++;
            }
        });

        // Final Commit
        if (operationCount > 0) {
            await batch.commit();
        }

    } catch (error) {
        console.error("Error converting data:", error);
        throw error;
    }
};
