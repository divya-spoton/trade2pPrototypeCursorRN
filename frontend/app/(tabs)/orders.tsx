import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View, Pressable, RefreshControl } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { cancelOrder, getOrders } from '@/src/services/api';

type Row = { id: string; symbol: string; side: 'BUY' | 'SELL'; qty: number; status: string };

export default function OrdersScreen() {
  const [data, setData] = useState<Row[]>([]);
  const [tab, setTab] = useState<'OPEN' | 'EXECUTED' | 'CANCELLED'>('OPEN');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const rows = await getOrders().catch(() => []);
        setData(rows);
      } catch {
        setError('Failed to load orders');
        setData([]);
      }
    })();
  }, []);

  const filtered = useMemo(() => data.filter((o) => o.status === tab), [data, tab]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      setError(null);
      const rows = await getOrders().catch(() => []);
      setData(rows);
    } catch {
      setError('Failed to load orders');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      {!!error && <ThemedText style={{ color: '#dc2626', marginBottom: 8 }}>{error}</ThemedText>}

      <View style={styles.tabs}>
        {(['OPEN', 'EXECUTED', 'CANCELLED'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <ThemedText type="defaultSemiBold" style={{ color: tab === t ? '#2563EB' : '#475569' }}>{t}</ThemedText>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <OrderRow
            row={item}
            onCancel={async () => {
              try {
                await cancelOrder(item.id);
                await onRefresh();
              } catch {}
            }}
          />
        )}
        ListEmptyComponent={<ThemedText>No orders</ThemedText>}
      />
    </ThemedView>
  );
}

function OrderRow({ row, onCancel }: { row: Row; onCancel: () => void }) {
  const color = row.side === 'BUY' ? '#16a34a' : '#dc2626';
  return (
    <ThemedView style={styles.card}>
      <View style={styles.row}>
        <ThemedText type="defaultSemiBold">{row.symbol}</ThemedText>
        <ThemedText style={{ color }}>{row.side}</ThemedText>
      </View>
      <View style={styles.row}>
        <ThemedText>Qty {row.qty} @ ₹{(row as any).price ?? '-'}</ThemedText>
        <ThemedText>{(row as any).createdAt ? new Date((row as any).createdAt).toLocaleTimeString() : ''}</ThemedText>
      </View>
      <View style={[styles.row, { alignItems: 'center' }]}>
        <ThemedText>Status: {row.status}</ThemedText>
        {row.status === 'OPEN' && (
          <Pressable onPress={onCancel} style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.9 }]}>
            <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>Cancel</ThemedText>
          </Pressable>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, alignItems: 'center', paddingVertical: 10, backgroundColor: '#fff' },
  tabActive: { borderColor: '#93c5fd', backgroundColor: '#eff6ff' },
  card: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cancel: { backgroundColor: '#ef4444', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
});


