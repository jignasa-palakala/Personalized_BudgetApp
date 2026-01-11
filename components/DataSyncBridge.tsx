import { useBudget } from '@/contexts/BudgetContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useEffect } from 'react';

export default function DataSyncBridge() {
    const { transactions } = useTransactions();
    const { syncCategorySpent } = useBudget();

    useEffect(() => {
        // Sync spent amount whenever transactions change
        const sync = async () => {
            if (!transactions) return;
            try {
                await syncCategorySpent(transactions);
            } catch (error) {
                console.error("DataSyncBridge Error:", error);
            }
        };
        sync();
    }, [transactions, syncCategorySpent]);

    return null;
}
