
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://10.50.246.109:8000';
type Transaction = {
  entry_id: number;
  customer_name: string;
  entry_type: 'UDHAAR' | 'REPAYMENT';
  amount: string;
  created_at: string | null;
};

type DashboardData = {
  total_customers: number;
  total_outstanding: string;
  recent_transactions: Transaction[];
};

export default function HomeScreen() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Fetch actual data from FastAPI and PostgreSQL
  const fetchDashboard = async (
    isActive: () => boolean = () => true
  ) => {
    setError('');

    if (isActive()) {
      setLoading(true);
    }

    let success = false;

    try {
      // Maximum 3 attempts
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const response = await fetch(
            `${API_URL}/dashboard/summary`
          );

          if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
          }

          const data: DashboardData = await response.json();

          // Basic response validation
          if (
            typeof data.total_customers !== 'number' ||
            data.total_outstanding === undefined ||
            !Array.isArray(data.recent_transactions)
          ) {
            throw new Error('Invalid dashboard response');
          }

          if (isActive()) {
            setDashboard(data);
            setError('');
          }

          success = true;
          break;

        } catch (err) {
          console.log(
            `Dashboard attempt ${attempt} failed:`,
            err
          );

          if (attempt < 3) {
            await new Promise(resolve =>
              setTimeout(resolve, attempt * 1000)
            );
          }
        }
      }

      if (!success && isActive()) {
        setError('Server se connection nahi ho pa raha.');
      }

    } finally {
      if (isActive()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  // Automatically fetch data whenever Home screen opens
  useFocusEffect(
    useCallback(() => {
      let active = true;

      fetchDashboard(() => active);

      return () => {
        active = false;
      };
    }, [])
  );

  // Pull down to refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard();
  };

  const formatAmount = (amount: string | number) => {
    const value = Number(amount);

    if (!Number.isFinite(value)) {
      return '0';
    }

    return value.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    });
  };

  const formatDate = (date: string | null) => {
    if (!date) return '';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return '';
    }

    return parsedDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#002970']}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>VyapaarMitra</Text>
          <Text style={styles.subtitle}>
            Aapki dukaan, aapka hisaab
          </Text>
        </View>

        <Text style={styles.profile}>VM</Text>
      </View>

      {/* Initial loading */}
      {loading && !dashboard ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#002970" />
          <Text style={styles.loadingText}>
            Aapka hisaab load ho raha hai...
          </Text>
        </View>
      ) : !dashboard ? (
        /* Error when no data is available */
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>
            Connection failed
          </Text>

          <Text style={styles.errorText}>
            {error || 'Dashboard data load nahi hua.'}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchDashboard()}
          >
            <Text style={styles.retryText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Show warning if refresh failed but old data exists */}
          {!!error && (
            <View style={styles.warningCard}>
              <Text style={styles.warningText}>
                Latest data refresh nahi ho paya. Purana data dikha rahe hain.
              </Text>

              <TouchableOpacity onPress={() => fetchDashboard()}>
                <Text style={styles.warningRetry}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Outstanding balance */}
          <View style={styles.balanceCard}>
            <Text style={styles.cardLabel}>
              Total Outstanding Udhaar
            </Text>

            <Text style={styles.balance}>
              ₹{formatAmount(dashboard.total_outstanding)}
            </Text>

            <Text style={styles.cardHint}>
              Customers se lena baaki
            </Text>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {dashboard.total_customers}
              </Text>

              <Text style={styles.statLabel}>
                Total Customers
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {dashboard.recent_transactions.length}
              </Text>

              <Text style={styles.statLabel}>
                Recent Entries
              </Text>
            </View>
          </View>

          {/* Recent transactions */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Recent Transactions
            </Text>

            <Text style={styles.liveText}>
              Live Data
            </Text>
          </View>

          {dashboard.recent_transactions.length > 0 ? (
            dashboard.recent_transactions.map(item => (
              <View
                key={item.entry_id}
                style={styles.transactionCard}
              >
                <View style={styles.transactionInfo}>
                  <Text style={styles.customerName}>
                    {item.customer_name}
                  </Text>

                  <Text style={styles.transactionDate}>
                    {formatDate(item.created_at)}
                  </Text>

                  <Text style={styles.transactionType}>
                    {item.entry_type === 'UDHAAR'
                      ? 'Udhaar added'
                      : 'Payment received'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.transactionAmount,
                    {
                      color:
                        item.entry_type === 'UDHAAR'
                          ? '#D97706'
                          : '#16834A',
                    },
                  ]}
                >
                  {item.entry_type === 'UDHAAR' ? '+' : '-'}
                  ₹{formatAmount(item.amount)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>
              Abhi koi transaction nahi hai.
            </Text>
          )}
        </>
      )}

      <Text style={styles.footer}>
        VyapaarMitra • Aapka digital hisaab
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FC',
  },

  header: {
    backgroundColor: '#002970',
    padding: 22,
    paddingTop: 55,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  brand: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#DCE8FF',
    fontSize: 13,
    marginTop: 5,
  },

  profile: {
    backgroundColor: '#FFFFFF',
    color: '#002970',
    fontWeight: 'bold',
    fontSize: 16,
    borderRadius: 30,
    padding: 12,
  },

  loadingContainer: {
    alignItems: 'center',
    marginTop: 50,
  },

  loadingText: {
    color: '#64748B',
    marginTop: 12,
    fontSize: 13,
  },

  balanceCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 22,
    borderRadius: 18,
    elevation: 3,
  },

  cardLabel: {
    color: '#64748B',
    fontSize: 14,
  },

  balance: {
    color: '#002970',
    fontSize: 34,
    fontWeight: 'bold',
    marginTop: 12,
  },

  cardHint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 8,
  },

  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    gap: 12,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
    elevation: 2,
  },

  statNumber: {
    color: '#002970',
    fontSize: 25,
    fontWeight: 'bold',
  },

  statLabel: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 6,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 18,
    marginTop: 28,
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 18,
    color: '#172B4D',
    fontWeight: 'bold',
  },

  liveText: {
    color: '#16834A',
    fontSize: 12,
    fontWeight: 'bold',
  },

  transactionCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  transactionInfo: {
    flex: 1,
  },

  customerName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  transactionDate: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },

  transactionType: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },

  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },

  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    margin: 20,
  },

  errorCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 20,
    borderRadius: 14,
  },

  errorTitle: {
    color: '#C62828',
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },

  errorText: {
    color: '#C62828',
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: '#002970',
    padding: 12,
    borderRadius: 10,
    marginTop: 14,
  },

  retryText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
  },

  warningCard: {
    backgroundColor: '#FFF7E6',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
  },

  warningText: {
    color: '#925D00',
    fontSize: 12,
  },

  warningRetry: {
    color: '#002970',
    fontWeight: 'bold',
    marginTop: 8,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    marginVertical: 25,
  },
});
