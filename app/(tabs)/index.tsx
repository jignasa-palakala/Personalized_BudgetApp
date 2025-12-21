import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function Home() {
  const router = useRouter();

  return (
    <View style={styles.container}>

      {/* MAIN CARD */}
      <View style={styles.card}>
        <Ionicons name="wallet-outline" size={48} color="#4F46E5" />

        <Text style={styles.title}>
          Welcome 🎉
        </Text>

        <Text style={styles.subtitle}>
          You are logged in
        </Text>

        <TouchableOpacity
          style={styles.dashboardBtn}
          onPress={() => router.push('/dashboard')}
        >
          <Text style={styles.dashboardText}>
            Go to Dashboard
          </Text>
        </TouchableOpacity>
      </View>

      {/* FLOATING + BUTTON */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/add-transaction')}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: '#FFFFFF',
    width: '85%',
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 5,
  },

  title: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 16,
    color: '#111827',
  },

  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 24,
  },

  dashboardBtn: {
    backgroundColor: '#4F46E5',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 14,
  },

  dashboardText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },

  fab: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    backgroundColor: '#22C55E',
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
});
