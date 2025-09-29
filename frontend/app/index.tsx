import { useState, useEffect } from 'react';
import { StyleSheet, TextInput, View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthStore } from '@/src/store/auth';

export default function PhoneScreen() {
  const [phone, setPhone] = useState('');
  const loadToken = useAuthStore((s) => s.loadToken);

  useEffect(() => {
    loadToken();
  }, [loadToken]);

  const handleSendOtp = () => {
    if (!/^\d{10}$/.test(phone)) return;
    router.push({ pathname: '/otp', params: { phone: `+91${phone}` } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: 'padding' })}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>Sign in</ThemedText>
        <ThemedText style={styles.label}>Enter your phone number</ThemedText>
        <View style={styles.inputRow}>
          <View style={styles.prefix}><ThemedText style={styles.prefixText}>+91</ThemedText></View>
          <TextInput
            keyboardType="number-pad"
            maxLength={10}
            placeholder="Phone number"
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ''))}
            style={styles.input}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={handleSendOtp}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.9 }]}>
          <ThemedText type="defaultSemiBold" style={styles.buttonText}>Send OTP</ThemedText>
        </Pressable>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const PRIMARY = '#2563EB';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    marginBottom: 8,
  },
  label: {
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  prefix: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    backgroundColor: '#f9fafb',
  },
  prefixText: {
    fontWeight: '600',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
  },
});


