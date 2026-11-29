import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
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

type CustomersResponse = {
  customers: Customer[];
  total_customers: number;
};

export default function CustomersScreen() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchCustomers = async (
    isActive: () => boolean = () => true
  ) => {
    setError('');

    try {
      let success = false;

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await fetch(`${API_URL}/customers`);

          if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
          }

          const data: CustomersResponse = await response.json();

          if (!Array.isArray(data.customers)) {
            throw new Error('Invalid customers response');
          }

          if (isActive()) {
            setCustomers(data.customers);
          }

          success = true;
          break;
        } catch (err) {
          console.log(`Customers attempt ${attempt} failed:`, err);

          if (attempt < 3) {
            await new Promise(resolve =>
              setTimeout(resolve, attempt * 1000)
            );
          }
        }
      }

      if (!success && isActive()) {
        setError('Customers load nahi ho paaye. Server check karo.');
      }
    } finally {
      if (isActive()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setLoading(true);
      fetchCustomers(() => active);

      return () => {
        active = false;
      };
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchCustomers();
  };

  const formatAmount = (amount: string | number) => {
    const value = Number(amount);

    if (!Number.isFinite(value)) return '0';

    return value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    });
  };

  const filteredCustomers = customers.filter(customer => {
    const query = search.trim().toLowerCase();

    return (
      customer.name.toLowerCase().includes(query) ||
      (customer.phone ?? '').includes(query)
    );
  });

  const openCustomer = (customer: Customer) => {
    router.push({
      pathname: '/customer/[id]',
      params: {
        id: String(customer.customer_id),
      },
    });
  };

  const renderCustomer = ({ item }: { item: Customer }) => {
    const balance = Number(item.balance);

    return (
      <TouchableOpacity
        style={styles.customerCard}
        activeOpacity={0.75}
        onPress={() => openCustomer(item)}
      >
        <View style={styles.customerTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>
              {item.name}
            </Text>

            <Text style={styles.phone}>
              {item.phone || 'Phone number not added'}
            </Text>
          </View>

          <View style={styles.balanceInfo}>
            <Text style={styles.balanceLabel}>
              Outstanding
            </Text>

            <Text
              style={[
                styles.balance,
                {
                  color: balance > 0 ? '#D97706' : '#16834A',
                },
              ]}
            >
              ₹{formatAmount(item.balance)}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.historyText}>
            View transaction history
          </Text>
          <Text style={styles.arrow}>›</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Customers</Text>

        <Text style={styles.subtitle}>
          Aapke dukaan ke customers aur unka hisaab
        </Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>
          Total Customers
        </Text>

        <Text style={styles.summaryNumber}>
          {customers.length}
        </Text>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Search name or phone..."
        placeholderTextColor="#94A3B8"
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#002970" />
          <Text style={styles.loadingText}>
            Customers load ho rahe hain...
          </Text>
        </View>
      ) : error && customers.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              setLoading(true);
              fetchCustomers();
            }}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {!!error && (
            <Text style={styles.warningText}>
              Latest data refresh nahi ho paya.
            </Text>
          )}

          <FlatList
            data={filteredCustomers}
            keyExtractor={item => String(item.customer_id)}
            renderItem={renderCustomer}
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
                {search
                  ? 'Koi matching customer nahi mila.'
                  : 'Abhi koi customer add nahi hua.'}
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
  heading: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#DCE8FF',
    fontSize: 12,
    marginTop: 6,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 18,
    borderRadius: 16,
    elevation: 2,
  },
  summaryLabel: {
    color: '#64748B',
    fontSize: 13,
  },
  summaryNumber: {
    color: '#002970',
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 5,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    fontSize: 14,
    color: '#172B4D',
  },
  listContent: {
    paddingBottom: 24,
  },
  customerCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 15,
    borderRadius: 14,
    elevation: 2,
  },
  customerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    height: 44,
    width: 44,
    borderRadius: 22,
    backgroundColor: '#E5F8FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#002970',
    fontSize: 18,
    fontWeight: 'bold',
  },
  customerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  customerName: {
    color: '#172B4D',
    fontSize: 15,
    fontWeight: 'bold',
  },
  phone: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  balanceInfo: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    color: '#94A3B8',
    fontSize: 10,
  },
  balance: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 5,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
    marginTop: 13,
    paddingTop: 10,
  },
  historyText: {
    color: '#002970',
    fontSize: 12,
    fontWeight: '600',
  },
  arrow: {
    color: '#002970',
    fontSize: 22,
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
  warningText: {
    color: '#925D00',
    marginHorizontal: 16,
    marginBottom: 8,
    fontSize: 12,
  },
  emptyText: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 35,
  },
});