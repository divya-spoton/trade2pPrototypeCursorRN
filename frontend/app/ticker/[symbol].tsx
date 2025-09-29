import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getHoldings, getQuote } from '@/src/services/api';

export default function TickerScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const [quote, setQuote] = useState<any>(null);
  const [holding, setHolding] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setError(null);
        const [q, h] = await Promise.all([
          getQuote(symbol),
          getHoldings().catch(() => []),
        ]);
        setQuote(q);
        const found = (h ?? []).find((x: any) => x.symbol?.toUpperCase() === String(symbol).toUpperCase());
        setHolding(found ?? null);
      } catch {
        setError('Failed to load quote');
      }
    })();
  }, [symbol]);

  const color = useMemo(() => {
    if (!quote) return '#111827';
    const c = quote.change ?? 0;
    return c >= 0 ? '#16a34a' : '#dc2626';
  }, [quote]);

  return (
    <ScrollView style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        {!!error && <ThemedText style={{ color: '#dc2626' }}>{error}</ThemedText>}
        <ThemedText type="title">{symbol}</ThemedText>
        {!!quote && (
          <>
            <ThemedText style={styles.price}>₹{quote.price?.toFixed?.(2) ?? quote.price}</ThemedText>
            <ThemedText style={{ color }}>{`${quote.change >= 0 ? '+' : ''}${quote.change?.toFixed?.(2) ?? quote.change} (${quote.changePct?.toFixed?.(2) ?? quote.changePct}%)`}</ThemedText>

            <View style={styles.row}>
              <Stat label="High" value={`₹${quote.high}`} />
              <Stat label="Low" value={`₹${quote.low}`} />
              <Stat label="Volume" value={`${quote.volume}`} />
            </View>
          </>
        )}

        {holding && (
          <ThemedView style={styles.holding}>
            <ThemedText type="subtitle">Your Holding</ThemedText>
            <View style={styles.row}>
              <ThemedText>Qty: {holding.qty}</ThemedText>
              <ThemedText>Avg: ₹{holding.avg.toFixed(2)}</ThemedText>
              <ThemedText>LTP: ₹{(quote?.price ?? holding.ltp).toFixed?.(2) ?? holding.ltp}</ThemedText>
            </View>
          </ThemedView>
        )}

        <View style={styles.actions}>
          <Pressable onPress={() => router.push({ pathname: '/order-entry', params: { symbol, side: 'BUY' } })} style={({ pressed }) => [styles.buyBtn, pressed && { opacity: 0.9 }]}>
            <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>BUY</ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push({ pathname: '/order-entry', params: { symbol, side: 'SELL' } })} style={({ pressed }) => [styles.sellBtn, pressed && { opacity: 0.9 }]}>
            <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>SELL</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 8 },
  price: { fontSize: 32, fontWeight: '800' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 8 },
  holding: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, backgroundColor: '#fff', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  buyBtn: { flex: 1, backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  sellBtn: { flex: 1, backgroundColor: '#dc2626', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
});

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center' }}>
      <ThemedText style={{ color: '#64748b' }}>{label}</ThemedText>
      <ThemedText type="defaultSemiBold">{value}</ThemedText>
    </ThemedView>
  );
}


