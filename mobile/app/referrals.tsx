import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowLeft, Gift, Share2, UsersRound } from 'lucide-react-native';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { auth } from '../services/firebase';
import { palette, useThemeMode } from '../services/theme';

type ReferralSummary = { code: string; referralCount: number; rewardAvailable: false };
const apiBase = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export default function ReferralsScreen() {
  const { dark } = useThemeMode();
  const c = palette(dark);
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => auth ? onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser);
    setBusy(Boolean(nextUser));
    if (!nextUser) { setSummary(null); setError(''); setMessage(''); }
  }) : undefined, []);

  async function request(path: string, method: 'GET' | 'POST', referralCode?: string) {
    if (!apiBase || !auth?.currentUser) throw new Error('Sign in to use referrals.');
    const token = await auth.currentUser.getIdToken();
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(method === 'POST' ? { body: JSON.stringify({ code: referralCode }) } : {}),
    });
    const payload = await response.json() as ReferralSummary & { error?: string; reused?: boolean };
    if (!response.ok) throw new Error(payload.error || 'Referral service is temporarily unavailable.');
    return payload;
  }

  useEffect(() => {
    let active = true;
    if (!user) return;
    void request('/api/referrals', 'GET').then((result) => {
      if (active) setSummary(result as ReferralSummary);
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : 'Could not load referral details.');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [user]);

  async function applyCode() {
    setError(''); setMessage(''); setBusy(true);
    try {
      const result = await request('/api/referrals', 'POST', code);
      setMessage(result.reused ? 'This referral is already linked to your account.' : 'Referral code linked to your account.');
      setCode('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not apply referral code.');
    } finally { setBusy(false); }
  }

  async function shareCode() {
    if (!summary) return;
    await Share.share({ message: `Try PUREFLOW water care. Use my referral code ${summary.code} when you register.` });
  }

  return <ScrollView style={[s.page, { backgroundColor: c.bg }]} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={() => router.back()} style={s.back}><ArrowLeft size={17} color={c.navy}/><Text style={[s.backText, { color: c.muted }]}>Profile</Text></Pressable>
    <Text style={[s.kicker, { color: c.aqua }]}>PUREFLOW COMMUNITY</Text>
    <Text style={[s.title, { color: c.navy }]}>Refer a friend</Text>
    <Text style={[s.subtitle, { color: c.muted }]}>Share your code and help someone find the right water-care product.</Text>
    {!user ? <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[s.copy, { color: c.text }]}>Sign in to create and track your referral code.</Text><Pressable onPress={() => router.push('/auth')} style={s.primary}><Text style={s.primaryText}>Sign in</Text></Pressable></View> : <>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={s.icon}><Gift size={22} color={c.aqua}/></View>
        <Text style={[s.cardTitle, { color: c.text }]}>Your referral code</Text>
        <Text accessibilityLabel="Referral code" style={[s.code, { color: c.navy }]}>{busy && !summary ? 'Loading…' : summary?.code || 'Unavailable'}</Text>
        <Pressable accessibilityRole="button" disabled={!summary} onPress={() => void shareCode()} style={[s.primary, !summary && s.disabled]}><Share2 color="#fff" size={16}/><Text style={s.primaryText}>Share code</Text></Pressable>
        <View style={s.count}><UsersRound size={17} color={c.aqua}/><Text style={[s.copy, { color: c.text }]}>{summary?.referralCount ?? 0} registrations linked</Text></View>
        <Text style={[s.note, { color: c.muted }]}>Referral tracking is enabled. No discount or cash reward is applied automatically.</Text>
      </View>
      <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[s.cardTitle, { color: c.text }]}>Have a referral code?</Text>
        <TextInput value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={14} accessibilityLabel="Referral code to apply" placeholder="PUREXXXXXXXXXX" placeholderTextColor={c.muted} style={[s.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]}/>
        <Pressable accessibilityRole="button" disabled={busy || code.trim().length < 4} onPress={() => void applyCode()} style={[s.primary, (busy || code.trim().length < 4) && s.disabled]}><Text style={s.primaryText}>{busy ? 'Please wait…' : 'Apply code'}</Text></Pressable>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        {!!message && <Text accessibilityRole="status" style={s.success}>{message}</Text>}
      </View>
    </>}
  </ScrollView>;
}

const s = StyleSheet.create({
  page: { flex: 1 }, content: { padding: 22, paddingBottom: 36 },
  back: { height: 38, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }, backText: { fontSize: 11 },
  kicker: { fontSize: 9, letterSpacing: 1.4, fontWeight: '700' }, title: { fontSize: 27, fontWeight: '700', marginTop: 6 }, subtitle: { fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 18 },
  card: { borderWidth: 1, borderRadius: 16, padding: 17, marginBottom: 14 }, icon: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#E8F8F8', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '700' }, code: { fontSize: 20, fontWeight: '800', letterSpacing: 1.1, marginTop: 12, marginBottom: 15 },
  copy: { fontSize: 12, lineHeight: 18 }, count: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 15 }, note: { fontSize: 10, lineHeight: 15, marginTop: 13 },
  input: { borderWidth: 1, borderRadius: 11, height: 46, paddingHorizontal: 12, fontSize: 12, marginTop: 12 },
  primary: { minHeight: 44, borderRadius: 11, backgroundColor: '#102B46', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 14, marginTop: 11 }, primaryText: { color: '#fff', fontWeight: '700', fontSize: 12 }, disabled: { opacity: 0.45 },
  error: { color: '#C23C4D', fontSize: 11, marginTop: 10 }, success: { color: '#208B67', fontSize: 11, marginTop: 10 },
});
