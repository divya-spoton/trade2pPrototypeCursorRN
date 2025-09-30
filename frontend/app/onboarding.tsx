import { useState } from 'react';
import { StyleSheet, TextInput, View, Pressable, ScrollView, ActivityIndicator, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthStore } from '@/src/store/auth';
import { register, KycPayload, generateID} from '@/src/services/api';

export default function OnboardingScreen() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [pan, setPan] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [panImage, setPanImage] = useState<string | null>(null);
  const [addressImage, setAddressImage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const login = useAuthStore((s) => s.login);

  const pickImage = async (setter: (uri: string) => void) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setErrors((e) => ({ ...e, images: 'Permission required to select images' }));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      quality: 0.7,
      base64: false,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      setter(result.assets[0].uri);
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email';
    if (!fullName || fullName.trim().length < 2) next.fullName = 'Enter full name';
    if (!username || username.trim().length < 3) next.username = 'Enter a username (min 3 chars)';
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) next.pan = 'PAN format ABCDE1234F';
    if (!bankIfsc || bankIfsc.trim().length < 5) next.bankIfsc = 'Enter IFSC';
    if (!bankAccount || bankAccount.trim().length < 6) next.bankAccount = 'Enter account number';
    if (!panImage) next.panImage = 'Select PAN image';
    if (!addressImage) next.addressImage = 'Select address proof image';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const toBase64 = async (uri: string) => {
    // Use fetch to convert file uri to base64
    const res = await fetch(uri);
    const blob = await res.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result).split(',')[1] ?? '');
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      setSubmitting(true);
      const payload: KycPayload = {
        firebaseUid: generateID('uid'),
        email: email.trim(),
        fullName: fullName.trim(),
        username: username.trim(),
        pan: pan.trim().toUpperCase(),
        bankIfsc: bankIfsc.trim(),
        bankAccount: bankAccount.trim(),
        panImageBase64: await toBase64(panImage as string),
        addressImageBase64: await toBase64(addressImage as string),
      };
      const { token, user } = await register(payload);
      await login(token, user);
      router.replace('/(tabs)');
    } catch (e) {
      console.log(e);
      setErrors((prev) => ({ ...prev, submit: 'Failed to submit KYC. Please try again: ' + e }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedView style={styles.card}>
        <ThemedText type="title" style={styles.title}>KYC Details</ThemedText>

        <Field label="Email" error={errors.email}>
          <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" style={styles.input} />
        </Field>

        <Field label="Full Name" error={errors.fullName}>
          <TextInput value={fullName} onChangeText={setFullName} placeholder="As per PAN" style={styles.input} />
        </Field>

        <Field label="Username" error={errors.username}>
          <TextInput value={username} onChangeText={setUsername} placeholder="username" autoCapitalize="none" style={styles.input} />
        </Field>

        <Field label="PAN Number" error={errors.pan}>
          <TextInput value={pan} onChangeText={(t) => setPan(t.toUpperCase())} placeholder="ABCDE1234F" autoCapitalize="characters" maxLength={10} style={styles.input} />
        </Field>

        <Field label="Bank IFSC Code" error={errors.bankIfsc}>
          <TextInput value={bankIfsc} onChangeText={setBankIfsc} placeholder="IFSC" autoCapitalize="characters" style={styles.input} />
        </Field>

        <Field label="Bank Account Number" error={errors.bankAccount}>
          <TextInput value={bankAccount} onChangeText={setBankAccount} placeholder="Account number" keyboardType="number-pad" style={styles.input} />
        </Field>

        <ThemedText style={[styles.label, { marginTop: 12 }]}>Upload KYC Documents</ThemedText>
        {!!errors.images && <ThemedText style={styles.error}>{errors.images}</ThemedText>}
        <View style={styles.row}>
          <Pressable onPress={() => panImage ? null : pickImage((u) => setPanImage(u))} style={({ pressed }) => [styles.imageButton, pressed && { opacity: 0.9 }]}>
            {panImage ? <Image source={{ uri: panImage }} style={styles.thumb} /> : <ThemedText type="defaultSemiBold" style={styles.imageButtonText}>Pick PAN</ThemedText>}
          </Pressable>
          <Pressable onPress={() => addressImage ? null : pickImage((u) => setAddressImage(u))} style={({ pressed }) => [styles.imageButton, pressed && { opacity: 0.9 }]}>
            {addressImage ? <Image source={{ uri: addressImage }} style={styles.thumb} /> : <ThemedText type="defaultSemiBold" style={styles.imageButtonText}>Pick Address</ThemedText>}
          </Pressable>
        </View>

        {!!errors.submit && <ThemedText style={styles.error}>{errors.submit}</ThemedText>}

        <Pressable disabled={submitting} onPress={handleSubmit} style={({ pressed }) => [styles.button, pressed && { opacity: 0.9 }, submitting && { opacity: 0.7 }]}>
          {submitting ? <ActivityIndicator color="#fff" /> : <ThemedText type="defaultSemiBold" style={styles.buttonText}>Submit KYC</ThemedText>}
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const PRIMARY = '#2563EB';

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 24,
  },
  card: {
    gap: 10,
  },
  title: { marginBottom: 8 },
  label: { marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    backgroundColor: '#fff',
  },
  error: { color: '#dc2626' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 8 },
  imageButton: {
    flex: 1,
    height: 96,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  imageButtonText: { color: PRIMARY },
  thumb: { width: '100%', height: '100%', borderRadius: 10 },
  button: {
    backgroundColor: PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff' },
});

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View>
      <ThemedText style={styles.label}>{label}</ThemedText>
      {children}
      {!!error && <ThemedText style={styles.error}>{error}</ThemedText>}
    </View>
  );
}


