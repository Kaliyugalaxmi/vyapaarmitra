import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const API_URL = 'http://10.50.246.109:8000';

type Customer = {
  customer_id: number;
  name: string;
  phone: string | null;
  balance: string | number;
};

type LedgerEntry = {
  entry_id: number;
  customer_id: number;
  customer_name: string;
  entry_type: 'UDHAAR' | 'REPAYMENT';
  amount: string | number;
  note: string | null;
  created_at: string | null;
};

type CustomersResponse = {
  customers: Customer[];
};

type LedgerResponse = {
  entries: LedgerEntry[];
};

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const customerId = Number(id);

  const loadCustomerHistory = useCallback(async () => {
    if (!Number.isInteger(customerId) || customerId <= 0) {
      setError('Invalid customer ID.');
      setLoading(false);
      return;
    }

    setError('');

    try {
      const [customersResponse, ledgerResponse] = await Promise.all([
        fetch(`${API_URL}/customers`),
        fetch(`${API_URL}/ledger?customer_id=${customerId}`),
      ]);

      if (!customersResponse.ok || !ledgerResponse.ok) {
        throw new Error('Server se data load nahi ho paya.');
      }

      const customersData: CustomersResponse =
        await customersResponse.json();

      const ledgerData: LedgerResponse =
        await ledgerResponse.json();

      if (!Array.isArray(customersData.customers)) {
        throw new Error('Invalid customer response.');
      }

      if (!Array.isArray(ledgerData.entries)) {
        throw new Error('Invalid ledger response.');
      }

      const selectedCustomer =
        customersData.customers.find(
          item => item.customer_id === customerId
        );

      setCustomer(selectedCustomer || null);

      const sortedEntries = [...ledgerData.entries].sort(
        (a, b) => {
          const dateA = a.created_at
            ? new Date(a.created_at).getTime()
            : 0;

          const dateB = b.created_at
            ? new Date(b.created_at).getTime()
            : 0;

          return dateB - dateA;
        }
      );

      setEntries(sortedEntries);

      if (!selectedCustomer) {
        throw new Error('Customer nahi mila.');
      }
    } catch (err) {
      console.log('Customer history error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [customerId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadCustomerHistory();
    }, [loadCustomerHistory])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadCustomerHistory();
  };

  const formatAmount = (amount: string | number) => {
    const value = Number(amount);

    if (!Number.isFinite(value)) return '0';

    return value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    });
  };

  const formatDate = (value: string | null) => {
    if (!value) return 'Date unavailable';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  };

  const formatTime = (value: string | null) => {
    if (!value) return 'Time unavailable';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Time unavailable';
    }

    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
  };

  const renderEntry = ({ item }: { item: LedgerEntry }) => {
    const isUdhaar = item.entry_type === 'UDHAAR';

    return (
      <View style={styles.transactionCard}>
        <View style={styles.transactionTop}>
          <View style={styles.transactionInfo}>
            <Text style={styles.transactionTitle}>
              {isUdhaar ? 'Udhaar added' : 'Payment received'}
            </Text>

            <Text style={styles.date}>
              {formatDate(item.created_at)}
            </Text>

            <Text style={styles.time}>
              {formatTime(item.created_at)}
            </Text>
          </View>

          <Text
            style={[
              styles.amount,
              {
                color: isUdhaar ? '#D97706' : '#16834A',
              },
            ]}
          >
            {isUdhaar ? '+' : '-'}₹{formatAmount(item.amount)}
          </Text>
        </View>

        {!!item.note && (
          <View style={styles.noteContainer}>
            <Text style={styles.noteLabel}>Note</Text>
            <Text style={styles.note}>{item.note}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹  Back</Text>
        </TouchableOpacity>

        <Text style={styles.heading}>
          Customer Details
        </Text>

        <Text style={styles.subtitle}>
          Complete transaction history
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#002970" />
          <Text style={styles.loadingText}>
            Customer history load ho rahi hai...
          </Text>
        </View>
      ) : error && !customer ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              loadCustomerHistory();
            }}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {customer && (
            <View style={styles.customerCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {customer.name.charAt(0).toUpperCase()}
                </Text>
              </View>

              <Text style={styles.customerName}>
                {customer.name}
              </Text>

              <Text style={styles.phone}>
                {customer.phone || 'Phone number not added'}
              </Text>

              <View style={styles.balanceBox}>
                <Text style={styles.balanceLabel}>
                  Outstanding Balance
                </Text>

                <Text style={styles.balance}>
                  ₹{formatAmount(customer.balance)}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>
              Transaction History
            </Text>

            <Text style={styles.count}>
              {entries.length} transactions
            </Text>
          </View>

          <FlatList
            data={entries}
            keyExtractor={item => String(item.entry_id)}
            renderItem={renderEntry}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#002970']}
              />
            }
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                Is customer ki abhi koi transaction history nahi hai.
              </Text>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FC',
  },
  header: {
    backgroundColor: '#002970',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 24,
  },
  backButton: {
    marginBottom: 15,
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#DCE8FF',
    fontSize: 12,
    marginTop: 6,
  },
  customerCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
  },
  avatar: {
    height: 55,
    width: 55,
    borderRadius: 28,
    backgroundColor: '#E5F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#002970',
    fontSize: 23,
    fontWeight: 'bold',
  },
  customerName: {
    color: '#172B4D',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
  },
  phone: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  balanceBox: {
    backgroundColor: '#F4F7FC',
    width: '100%',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  balanceLabel: {
    color: '#64748B',
    fontSize: 12,
  },
  balance: {
    color: '#002970',
    fontSize: 27,
    fontWeight: 'bold',
    marginTop: 5,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  historyTitle: {
    color: '#172B4D',
    fontSize: 17,
    fontWeight: 'bold',
  },
  count: {
    color: '#64748B',
    fontSize: 11,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },
  transactionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 13,
    marginBottom: 10,
    elevation: 1,
  },
  transactionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    color: '#172B4D',
    fontSize: 14,
    fontWeight: 'bold',
  },
  date: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 7,
  },
  time: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 3,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  noteContainer: {
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
    marginTop: 12,
    paddingTop: 10,
  },
  noteLabel: {
    color: '#94A3B8',
    fontSize: 10,
  },
  note: {
    color: '#475569',
    fontSize: 12,
    marginTop: 3,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#64748B',
    marginTop: 12,
  },
  errorText: {
    color: '#C62828',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#002970',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 15,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 30,
    paddingHorizontal: 20,
  },
});