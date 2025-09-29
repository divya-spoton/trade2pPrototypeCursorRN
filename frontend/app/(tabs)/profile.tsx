import { StyleSheet, Pressable, View, TextInput } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuthStore } from '@/src/store/auth';
import { useEffect, useState } from 'react';
import { getProfile, updateProfile } from '@/src/services/api';
import { router } from 'expo-router';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const login = useAuthStore((s) => s.login);
  const token = useAuthStore((s) => s.token);

  const [profile, setProfile] = useState<any>(user);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const p = await getProfile().catch(() => null);
        if (p) {
          setProfile(p);
          setUsername(p.username ?? '');
        }
      } catch {}
    })();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      const updated = await updateProfile({ username });
      // refresh auth store user (keep existing token)
      await login(token ?? '', {
        id: updated.id,
        name: updated.name,
        phone: updated.phone,
      });
      setProfile(updated);
      setEditing(false);
    } catch {
      setError('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">Profile</ThemedText>
      <ThemedText>Name: {profile?.name ?? user?.name ?? 'Guest'}</ThemedText>
      <ThemedText>Email: {profile?.email ?? '-'}</ThemedText>
      <ThemedText>Phone: {profile?.phone ?? user?.phone ?? '-'}</ThemedText>
      <ThemedText>Username: {profile?.username ?? '-'}</ThemedText>
      <ThemedText>
        KYC Status: <Badge status={profile?.kycStatus ?? 'PENDING'} />
      </ThemedText>
      <ThemedText>Available Balance: ₹{(profile?.balance ?? 0).toFixed(2)}</ThemedText>

      {editing ? (
        <View style={{ gap: 8 }}>
          <TextInput value={username} onChangeText={setUsername} style={styles.input} placeholder="New username" autoCapitalize="none" />
          {!!error && <ThemedText style={{ color: '#dc2626' }}>{error}</ThemedText>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable disabled={saving} onPress={handleSave} style={({ pressed }) => [styles.buttonPrimary, pressed && { opacity: 0.9 }, saving && { opacity: 0.7 }]}>
              <ThemedText type="defaultSemiBold" style={styles.buttonText}>Save</ThemedText>
            </Pressable>
            <Pressable onPress={() => setEditing(false)} style={({ pressed }) => [styles.buttonSecondary, pressed && { opacity: 0.9 }]}>
              <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>Cancel</ThemedText>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable onPress={() => setEditing(true)} style={({ pressed }) => [styles.buttonSecondary, pressed && { opacity: 0.9 }]}>
          <ThemedText type="defaultSemiBold" style={{ color: '#2563EB' }}>Edit Username</ThemedText>
        </Pressable>
      )}

      <Pressable onPress={async () => { await logout(); router.replace('/'); }} style={({ pressed }) => [styles.button, pressed && { opacity: 0.9 }]}>
        <ThemedText type="defaultSemiBold" style={styles.buttonText}>Logout</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

function Badge({ status }: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | undefined }) {
  const map: Record<string, { bg: string; fg: string; label: string }> = {
    PENDING: { bg: '#FEF3C7', fg: '#92400E', label: 'Pending' },
    APPROVED: { bg: '#DCFCE7', fg: '#166534', label: 'Approved' },
    REJECTED: { bg: '#FEE2E2', fg: '#991B1B', label: 'Rejected' },
  };
  const v = map[status ?? 'PENDING'];
  return (
    <View style={{ backgroundColor: v.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 }}>
      <ThemedText style={{ color: v.fg }}>{v.label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  buttonPrimary: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
  },
  buttonSecondary: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  button: {
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff' },
});


