import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View, TextInput, Pressable } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getMarket } from '@/src/services/api';
import { router } from 'expo-router';

type Row = { symbol: string; price: number; changePct: number };

export default function MarketScreen() {
  const [data, setData] = useState<Row[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const rows = await getMarket().catch(() => []);
        setData(rows);
      } catch {
        setData([]);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return data;
    return data.filter((r) => r.symbol.toUpperCase().includes(q));
  }, [data, query]);

  const popular = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK'];

  return (
    <ThemedView style={styles.container}>
      <TextInput
        placeholder="Search stocks"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="characters"
        style={styles.search}
      />

      <ThemedText type="subtitle">Popular</ThemedText>
      <View style={styles.popularRow}>
        {popular.map((s) => (
          <Pressable key={s} onPress={() => router.push({ pathname: '/ticker/[symbol]', params: { symbol: s } })} style={({ pressed }) => [styles.popular, pressed && { opacity: 0.9 }]}>
            <ThemedText type="defaultSemiBold">{s}</ThemedText>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.symbol}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: '/ticker/[symbol]', params: { symbol: item.symbol } })}>
            <MarketRow row={item} />
          </Pressable>
        )}
        ListEmptyComponent={<ThemedText>No market data</ThemedText>}
      />
    </ThemedView>
  );
}

function MarketRow({ row }: { row: Row }) {
  const positive = row.changePct >= 0;
  return (
    <ThemedView style={styles.card}>
      <View style={styles.row}>
        <ThemedText type="defaultSemiBold">{row.symbol}</ThemedText>
        <ThemedText>₹{row.price.toFixed(2)}</ThemedText>
      </View>
      <ThemedText style={{ color: positive ? '#16a34a' : '#dc2626' }}>
        {positive ? '+' : ''}
        {row.changePct.toFixed(2)}%
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  search: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  popularRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  popular: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
  },
  card: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
});


