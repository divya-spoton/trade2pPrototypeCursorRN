import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { addFunds, getHoldings, getOrders, getProfile } from '@/src/services/api';

export default function DashboardScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [holdings, setHoldings] = useState<Array<{ symbol: string; qty: number; avg: number; ltp: number }>>([]);
  const [orders, setOrders] = useState<Array<any>>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [p, h, o] = await Promise.all([
        getProfile().catch(() => null),
        getHoldings().catch(() => []),
        getOrders().catch(() => []),
      ]);
      setProfile(p);
      setHoldings(h);
      setOrders(o);
    } catch (e) {
      setError('Failed to load data');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const totalValue = holdings.reduce((sum, r) => sum + r.qty * r.ltp, 0);
  const invested = holdings.reduce((sum, r) => sum + r.qty * r.avg, 0);
  const totalPnL = totalValue - invested;
  const totalReturnPct = invested > 0 ? (totalPnL / invested) * 100 : 0;

  const handleAddFunds = async () => {
    try {
      await addFunds(1000);
      await onRefresh();
    } catch {}
  };

  return (
    <ScrollView style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <ThemedView style={styles.container}>
        <ThemedText type="title">Dashboard</ThemedText>
        {!!error && <ThemedText style={{ color: '#dc2626' }}>{error}</ThemedText>}

        <View style={styles.cards}>
          <Card title="Total Portfolio Value" value={`₹ ${totalValue.toFixed(2)}`} />
          <Card title={`Today's P&L`} value={`₹ ${totalPnL.toFixed(2)}`} positive={totalPnL >= 0} />
        </View>
        <View style={styles.cards}>
          <Card title="Total Returns %" value={`${totalReturnPct.toFixed(2)}%`} positive={totalReturnPct >= 0} />
          <Card title="Cash Available" value={`₹ ${(profile?.balance ?? 0).toFixed(2)}`} />
        </View>

        <View style={styles.actions}>
          <PrimaryButton label="Add Funds" onPress={handleAddFunds} />
          <SecondaryButton label="Search Stocks" onPress={() => router.push('/(tabs)/market')} />
        </View>

        <View style={{ marginTop: 8 }}>
          <ThemedText type="subtitle">Recent Orders</ThemedText>
          {orders.slice(0, 5).map((o) => (
            <OrderRow key={o.id} order={o} />
          ))}
          {orders.length === 0 && <ThemedText>No recent orders</ThemedText>}
        </View>
      </ThemedView>
    </ScrollView>
  );
}

function Card({ title, value, positive }: { title: string; value: string; positive?: boolean }) {
  return (
    <ThemedView style={styles.card}>
      <ThemedText style={styles.cardTitle}>{title}</ThemedText>
      <ThemedText style={[styles.cardValue, positive && { color: '#16a34a' }]}>{value}</ThemedText>
    </ThemedView>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}>
      <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>{label}</ThemedText>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}>
      <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>{label}</ThemedText>
    </Pressable>
  );
}

function OrderRow({ order }: { order: any }) {
  const color = order.side === 'BUY' ? '#16a34a' : '#dc2626';
  return (
    <ThemedView style={styles.orderRow}>
      <View style={{ flex: 1 }}>
        <ThemedText type="defaultSemiBold">{order.symbol}</ThemedText>
        <ThemedText>{order.qty} @ ₹{order.price ?? '-'}</ThemedText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <ThemedText style={{ color }}>{order.side}</ThemedText>
        <ThemedText>{order.status}</ThemedText>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  cards: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  cardTitle: { marginBottom: 4 },
  cardValue: { fontSize: 18, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 12 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
});
