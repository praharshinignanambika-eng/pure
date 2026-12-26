import { useState } from 'react';
import { ArrowLeft, Bell, MapPin, Moon, Sun } from 'lucide-react-native';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { palette, useThemeMode } from '../services/theme';

export default function SettingsScreen() {
  const { dark, toggle } = useThemeMode();
  const c = palette(dark);
  const [error, setError] = useState('');
  async function openDeviceSettings() {
    setError('');
    try { await Linking.openSettings(); } catch { setError('Device settings could not be opened.'); }
  }
  return <ScrollView style={[s.page, { backgroundColor: c.bg }]} contentContainerStyle={s.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={() => router.back()} style={s.back}><ArrowLeft size={17} color={c.navy}/><Text style={[s.backText, { color: c.muted }]}>Profile</Text></Pressable>
    <Text style={[s.kicker, { color: c.aqua }]}>YOUR ACCOUNT</Text><Text style={[s.title, { color: c.navy }]}>Settings</Text>
    <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={s.icon}>{dark ? <Moon size={18} color={c.aqua}/> : <Sun size={18} color={c.aqua}/>}</View>
      <View style={{ flex: 1 }}><Text style={[s.rowTitle, { color: c.text }]}>Dark appearance</Text><Text style={[s.sub, { color: c.muted }]}>Saved on this device for future visits.</Text></View>
      <Switch accessibilityLabel="Dark appearance" value={dark} onValueChange={toggle} trackColor={{ false: '#DCE6EA', true: '#16B8C4' }} thumbColor="#fff"/>
    </View>
    <Pressable accessibilityRole="button" onPress={() => router.push('/addresses')} style={[s.row, { backgroundColor: c.surface, borderColor: c.border }]}><MapPin size={18} color={c.aqua}/><View style={{ flex: 1 }}><Text style={[s.rowTitle, { color: c.text }]}>Saved addresses</Text><Text style={[s.sub, { color: c.muted }]}>Manage delivery locations.</Text></View></Pressable>
    <Pressable accessibilityRole="button" onPress={() => void openDeviceSettings()} style={[s.row, { backgroundColor: c.surface, borderColor: c.border }]}><Bell size={18} color={c.aqua}/><View style={{ flex: 1 }}><Text style={[s.rowTitle, { color: c.text }]}>Notification permissions</Text><Text style={[s.sub, { color: c.muted }]}>Open this app’s notification settings.</Text></View></Pressable>
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </ScrollView>;
}

const s = StyleSheet.create({ page: { flex: 1 }, content: { padding: 22 }, back: { height: 38, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }, backText: { fontSize: 11 }, kicker: { fontSize: 9, letterSpacing: 1.4, fontWeight: '700' }, title: { fontSize: 27, fontWeight: '700', marginTop: 6, marginBottom: 17 }, card: { borderWidth: 1, borderRadius: 15, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 10 }, row: { borderWidth: 1, borderRadius: 15, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 10 }, icon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#E8F8F8', alignItems: 'center', justifyContent: 'center' }, rowTitle: { fontSize: 12, fontWeight: '700' }, sub: { fontSize: 10, lineHeight: 15, marginTop: 3 }, error: { color: '#C23C4D', fontSize: 11, marginTop: 8 } });
