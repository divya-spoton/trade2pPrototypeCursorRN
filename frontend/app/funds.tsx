import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { deposit, getFundsBalance, getFundsLedger, verifyDeposit, withdraw } from '@/src/services/api';

export default function FundsScreen() {
  const [balance, setBalance] = useState<{ available: number; blocked: number }>({ available: 0, blocked: 0 });
  const [ledger, setLedger] = useState<Array<{ id: string; type: string; amount: number; balance: number; timestamp: string; reference?: string }>>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [b, l] = await Promise.all([
        getFundsBalance().catch(() => ({ available: 0, blocked: 0 })),
        getFundsLedger().catch(() => []),
      ]);
      setBalance(b);
      setLedger(l);
    } catch {
      setError('Failed to load funds');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const total = useMemo(() => balance.available + balance.blocked, [balance]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: 'padding' })}>
      <ThemedView style={styles.container}>
        {!!error && <ThemedText style={{ color: '#dc2626' }}>{error}</ThemedText>}

        <ThemedView style={styles.card}>
          <ThemedText type="subtitle">Funds</ThemedText>
          <View style={styles.rowBetween}>
            <ThemedText>Available</ThemedText>
            <ThemedText type="defaultSemiBold" style={{ color: '#16a34a', fontSize: 18 }}>₹{balance.available.toFixed(2)}</ThemedText>
          </View>
          <View style={styles.rowBetween}>
            <ThemedText>Blocked</ThemedText>
            <ThemedText type="defaultSemiBold" style={{ color: '#f59e0b' }}>₹{balance.blocked.toFixed(2)}</ThemedText>
          </View>
          <View style={styles.rowBetween}>
            <ThemedText>Total</ThemedText>
            <ThemedText type="defaultSemiBold" style={{ fontSize: 18 }}>₹{total.toFixed(2)}</ThemedText>
          </View>
          <View style={styles.actions}>
            <Pressable onPress={() => setShowDeposit(true)} style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>Add Funds</ThemedText>
            </Pressable>
            <Pressable onPress={() => setShowWithdraw(true)} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>Withdraw</ThemedText>
            </Pressable>
          </View>
        </ThemedView>

        <ThemedText type="subtitle" style={{ marginTop: 12 }}>Ledger</ThemedText>
        <FlatList
          data={ledger}
          keyExtractor={(item) => item.id}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => <LedgerRow item={item} />}
          ListEmptyComponent={<ThemedText>No transactions</ThemedText>}
        />
      </ThemedView>

      <DepositModal visible={showDeposit} onClose={() => setShowDeposit(false)} onDone={load} />
      <WithdrawModal visible={showWithdraw} onClose={() => setShowWithdraw(false)} onDone={load} available={balance.available} />
    </KeyboardAvoidingView>
  );
}

function LedgerRow({ item }: { item: { type: string; amount: number; balance: number; timestamp: string; reference?: string } }) {
  const isCredit = item.amount >= 0;
  return (
    <ThemedView style={styles.ledgerCard}>
      <View style={styles.rowBetween}>
        <ThemedText type="defaultSemiBold">{item.type}</ThemedText>
        <ThemedText style={{ color: isCredit ? '#16a34a' : '#dc2626' }}>{isCredit ? '+' : ''}₹{Math.abs(item.amount).toFixed(2)}</ThemedText>
      </View>
      <View style={styles.rowBetween}>
        <ThemedText style={{ color: '#64748b' }}>{new Date(item.timestamp).toLocaleString()}</ThemedText>
        <ThemedText>Bal: ₹{item.balance.toFixed(2)}</ThemedText>
      </View>
      {!!item.reference && <ThemedText style={{ color: '#64748b' }}>{item.reference}</ThemedText>}
    </ThemedView>
  );
}

function DepositModal({ visible, onClose, onDone }: { visible: boolean; onClose: () => void; onDone: () => Promise<void> | void }) {
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const value = Number(amount || 0);
    if (!value || value <= 0) {
      Alert.alert('Validation', 'Enter a valid amount');
      return;
    }
    try {
      setLoading(true);
      const { orderId } = await deposit(value);
      Alert.alert('Success', 'Payment link generated');
      await verifyDeposit(orderId, 'mock', 'mock');
      await onDone();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to add funds');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <ThemedView style={styles.modalCard}>
          <ThemedText type="subtitle">Add Funds</ThemedText>
          <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="Amount" style={styles.input} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable disabled={loading} onPress={submit} style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }, { flex: 1 }, loading && { opacity: 0.7 }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>Confirm</ThemedText>
            </Pressable>
            <Pressable onPress={onClose} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }] }>
              <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>Close</ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      </View>
    </Modal>
  );
}

function WithdrawModal({ visible, onClose, onDone, available }: { visible: boolean; onClose: () => void; onDone: () => Promise<void> | void; available: number }) {
  const [amount, setAmount] = useState('');
  const [bankAccountId, setBankAccountId] = useState('primary');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const value = Number(amount || 0);
    if (!value || value <= 0) {
      Alert.alert('Validation', 'Enter a valid amount');
      return;
    }
    if (value > available) {
      Alert.alert('Validation', 'Amount exceeds available balance');
      return;
    }
    try {
      setLoading(true);
      await withdraw(value, bankAccountId);
      Alert.alert('Success', 'Withdrawal requested');
      await onDone();
      onClose();
    } catch {
      Alert.alert('Error', 'Failed to withdraw');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <ThemedView style={styles.modalCard}>
          <ThemedText type="subtitle">Withdraw</ThemedText>
          <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="Amount" style={styles.input} />
          {/* Simple selector for prototype */}
          <TextInput value={bankAccountId} onChangeText={setBankAccountId} placeholder="Bank account id" style={styles.input} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable disabled={loading} onPress={submit} style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }, { flex: 1 }, loading && { opacity: 0.7 }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#fff' }}>Confirm</ThemedText>
            </Pressable>
            <Pressable onPress={onClose} style={({ pressed }) => [styles.secondaryBtn, pressed && { opacity: 0.9 }] }>
              <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>Close</ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, backgroundColor: '#fff', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  primaryBtn: { backgroundColor: '#2563EB', paddingVertical: 12, borderRadius: 10, alignItems: 'center', paddingHorizontal: 16 },
  secondaryBtn: { backgroundColor: '#EFF6FF', paddingVertical: 12, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#BFDBFE', paddingHorizontal: 16 },
  ledgerCard: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, backgroundColor: '#fff' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  modalCard: { width: '100%', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 16, backgroundColor: '#fff', gap: 8 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#fff' },
});


