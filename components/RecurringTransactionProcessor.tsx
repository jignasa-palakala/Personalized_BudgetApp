import { useBudget } from '@/contexts/BudgetContext';
import { useTransactions } from '@/contexts/TransactionContext';
import { useEffect } from 'react';

/**
 * Component that automatically processes recurring transactions
 * when they become due. Should be rendered at the root level.
 */
export default function RecurringTransactionProcessor() {
  const { processRecurringTransactions, syncCategorySpent } = useBudget();
  const { addTransaction, refreshTransactions, transactions } = useTransactions();

  useEffect(() => {
    // Process recurring transactions on mount
    const processRecurring = async () => {
      try {
        const processedCount = await processRecurringTransactions(async (t) => {
          return await addTransaction(t);
        });
        if (processedCount > 0) {
          // Refresh transactions to show newly added ones
          await refreshTransactions();
          // Sync category spent amounts after processing
          setTimeout(() => {
            refreshTransactions().then(() => {
              // Sync after transactions are refreshed
              const updatedTransactions = transactions;
              syncCategorySpent(updatedTransactions);
            });
          }, 500);
          console.log(`Processed ${processedCount} recurring transactions`);
        }
      } catch (error) {
        console.error('Error processing recurring transactions:', error);
      }
    };

    // Small delay to ensure contexts are ready
    const timeoutId = setTimeout(() => {
      processRecurring();
    }, 1000);

    // Process recurring transactions daily (every 24 hours)
    const interval = setInterval(() => {
      processRecurring();
    }, 24 * 60 * 60 * 1000);

    // Also process every hour to catch same-day recurring transactions
    const hourlyInterval = setInterval(() => {
      processRecurring();
    }, 60 * 60 * 1000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(interval);
      clearInterval(hourlyInterval);
    };
  }, [processRecurringTransactions, addTransaction, refreshTransactions, syncCategorySpent, transactions]);

  // Sync category spent when transactions change
  useEffect(() => {
    if (transactions.length > 0) {
      syncCategorySpent(transactions);
    }
  }, [transactions, syncCategorySpent]);

  return null; // This component doesn't render anything
}
