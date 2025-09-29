import { useEffect, useState, useCallback } from 'react';
import { FlatList, StyleSheet, View, RefreshControl, Pressable } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getHoldings } from '@/src/services/api';

type Row = { symbol: string; qty: number; avg: number; ltp: number };

export default function HoldingsScreen() {
  const [data, setData] = useState<Row[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const rows = await getHoldings().catch(() => []);
      setData(rows);
    } catch {
      setError('Failed to load holdings');
      setData([]);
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

  return (
    <ThemedView style={styles.container}>
      {!!error && <ThemedText style={{ color: '#dc2626', marginBottom: 8 }}>{error}</ThemedText>}
      <FlatList
        data={data}
        keyExtractor={(item) => item.symbol}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: '/ticker/[symbol]', params: { symbol: item.symbol } })}>
            <HoldingCard row={item} />
          </Pressable>
        )}
        ListEmptyComponent={<ThemedText>No holdings</ThemedText>}
      />
    </ThemedView>
  );
}

function HoldingCard({ row }: { row: Row }) {
  const pnl = (row.ltp - row.avg) * row.qty;
  const positive = pnl >= 0;
  return (
    <ThemedView style={styles.card}>
      <View style={styles.row}>
        <ThemedText type="defaultSemiBold">{row.symbol}</ThemedText>
        <ThemedText>{row.qty} qty</ThemedText>
      </View>
      <View style={styles.row}>
        <ThemedText>Avg ₹{row.avg.toFixed(2)}</ThemedText>
        <ThemedText>LTP ₹{row.ltp.toFixed(2)}</ThemedText>
      </View>
      <ThemedText style={[styles.pnl, { color: positive ? '#16a34a' : '#dc2626' }]}>P&L ₹{pnl.toFixed(2)}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  pnl: { marginTop: 4, fontWeight: '700' },
});


