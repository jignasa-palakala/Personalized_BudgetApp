import { Stack } from 'expo-router';
import { TransactionProvider } from '../contexts/TransactionContext';

export default function RootLayout() {
  return (
    <TransactionProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </TransactionProvider>
  );
}
