import { useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const inputs = useRef<Array<TextInput | null>>([]);

  const value = useMemo(() => code.join(''), [code]);

  const handleChange = (index: number, char: string) => {
    const next = [...code];
    next[index] = char.replace(/[^0-9]/g, '').slice(0, 1);
    setCode(next);
    if (char && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleVerify = () => {
    if (value === '123456') {
      router.replace('/onboarding');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: 'padding' })}>
      <ThemedView style={styles.container}>
        <ThemedText type="title" style={styles.title}>Enter OTP</ThemedText>
        <ThemedText style={styles.subtitle}>We sent a 6-digit code to {phone ?? ''}</ThemedText>
        <View style={styles.row}>
          {code.map((c, i) => (
            <TextInput
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              value={c}
              onChangeText={(t) => handleChange(i, t)}
              keyboardType="number-pad"
              maxLength={1}
              style={styles.box}
            />
          ))}
        </View>
        <Pressable onPress={handleVerify} style={({ pressed }) => [styles.button, pressed && { opacity: 0.9 }]}>
          <ThemedText type="defaultSemiBold" style={styles.buttonText}>Verify</ThemedText>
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
  title: { marginBottom: 8 },
  subtitle: { marginBottom: 16 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  box: {
    width: 48,
    height: 56,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 20,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#fff' },
});


