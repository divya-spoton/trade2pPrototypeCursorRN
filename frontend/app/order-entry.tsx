import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { createOrder, getProfile, getQuote } from '@/src/services/api';

export default function OrderEntryScreen() {
  const params = useLocalSearchParams<{ symbol?: string; side?: 'BUY' | 'SELL' }>();
  const symbol = params.symbol ?? '';
  const side = (params.side as any) as 'BUY' | 'SELL';

  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [balance, setBalance] = useState(0);
  const [hintPrice, setHintPrice] = useState<number | null>(null);
  const color = side === 'BUY' ? '#16a34a' : '#dc2626';

  useEffect(() => {
    (async () => {
      try {
        const p = await getProfile().catch(() => null);
        if (p?.balance != null) setBalance(p.balance);
      } catch {}
      try {
        const q = await getQuote(symbol).catch(() => null);
        if (q?.price != null) {
          setHintPrice(q.price);
          if (!price) setPrice(String(q.price));
        }
      } catch {}
    })();
  }, [symbol]);

  const showPrice = orderType === 'LIMIT';
  const numericQty = Number(qty || 0);
  const numericPrice = showPrice ? Number(price || 0) : (hintPrice ?? 0);
  const total = useMemo(() => numericQty * numericPrice, [numericQty, numericPrice]);

  const validate = () => {
    if (!symbol) return 'Invalid symbol';
    if (!side || (side !== 'BUY' && side !== 'SELL')) return 'Invalid side';
    if (!numericQty || numericQty <= 0) return 'Enter valid quantity';
    if (showPrice && (!numericPrice || numericPrice <= 0)) return 'Enter valid price';
    if (side === 'BUY' && total > balance) return 'Insufficient balance';
    return null;
  };

  const place = async () => {
    const err = validate();
    if (err) {
      Alert.alert('Validation', err);
      return;
    }
    try {
      await createOrder({ symbol, orderType, side, quantity: numericQty, price: showPrice ? numericPrice : undefined });
      Alert.alert('Success', 'Order placed successfully');
      router.replace('/(tabs)/orders');
    } catch (e) {
      Alert.alert('Error', 'Failed to place order');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: 'padding' })}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        <ThemedView style={styles.header}>
          <ThemedText type="title">{symbol}</ThemedText>
          <ThemedText type="defaultSemiBold" style={{ color }}>{side}</ThemedText>
        </ThemedView>

        <ThemedText style={{ marginBottom: 8 }}>Available Balance: ₹{balance.toFixed(2)}</ThemedText>

        <ThemedText type="defaultSemiBold">Order Type</ThemedText>
        <View style={styles.toggleRow}>
          <Pressable onPress={() => setOrderType('MARKET')} style={[styles.toggleBtn, orderType === 'MARKET' && styles.toggleActive]}>
            <ThemedText type="defaultSemiBold" style={{ color: orderType === 'MARKET' ? '#2563EB' : '#475569' }}>Market</ThemedText>
          </Pressable>
          <Pressable onPress={() => setOrderType('LIMIT')} style={[styles.toggleBtn, orderType === 'LIMIT' && styles.toggleActive]}>
            <ThemedText type="defaultSemiBold" style={{ color: orderType === 'LIMIT' ? '#2563EB' : '#475569' }}>Limit</ThemedText>
          </Pressable>
        </View>

        <View style={{ marginTop: 12 }}>
          <ThemedText type="defaultSemiBold">Quantity</ThemedText>
          <TextInput value={qty} onChangeText={(t) => setQty(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="0" style={styles.input} />
        </View>

        {showPrice && (
          <View style={{ marginTop: 12 }}>
            <ThemedText type="defaultSemiBold">Price</ThemedText>
            <TextInput value={price} onChangeText={(t) => setPrice(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder={hintPrice ? String(hintPrice) : '0.00'} style={styles.input} />
          </View>
        )}

        <ThemedView style={styles.summary}>
          <ThemedText>Total: ₹{isFinite(total) ? total.toFixed(2) : '0.00'}</ThemedText>
          {!showPrice && hintPrice != null && <ThemedText style={{ color: '#64748b' }}>Est. @ ₹{hintPrice.toFixed(2)}</ThemedText>}
        </ThemedView>

        <Pressable onPress={place} style={({ pressed }) => [styles.placeBtn, pressed && { opacity: 0.9 }]}>
          <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>Place Order</ThemedText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  toggleRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  toggleBtn: { flex: 1, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingVertical: 12, alignItems: 'center', backgroundColor: '#fff' },
  toggleActive: { borderColor: '#93c5fd', backgroundColor: '#eff6ff' },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff', marginTop: 6 },
  summary: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, backgroundColor: '#fff', marginTop: 16, flexDirection: 'row', justifyContent: 'space-between' },
  placeBtn: { backgroundColor: '#2563EB', paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 16 },
});


