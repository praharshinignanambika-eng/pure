import { ArrowLeft, BriefcaseBusiness, MapPin, PackageCheck, Wrench } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { palette, useThemeMode } from '../services/theme';

const links = [
  { label: 'Track an order', detail: 'Review orders and their latest status.', route: '/orders', Icon: PackageCheck },
  { label: 'Book purifier service', detail: 'Send a service request to the PUREFLOW service desk.', route: '/service-booking', Icon: Wrench },
  { label: 'Manage delivery addresses', detail: 'Save or update a delivery location.', route: '/addresses', Icon: MapPin },
  { label: 'Dealer program', detail: 'View dealer application and wholesale access.', route: '/dealer', Icon: BriefcaseBusiness },
] as const;

export default function HelpScreen() {
  const { dark } = useThemeMode();
  const c = palette(dark);
  return <ScrollView style={[s.page, { backgroundColor: c.bg }]} contentContainerStyle={s.content}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={() => router.back()} style={s.back}><ArrowLeft size={17} color={c.navy}/><Text style={[s.backText, { color: c.muted }]}>Profile</Text></Pressable>
    <Text style={[s.kicker, { color: c.aqua }]}>PUREFLOW SUPPORT</Text><Text style={[s.title, { color: c.navy }]}>Help & support</Text>
    <Text style={[s.intro, { color: c.muted }]}>Choose the area you need help with. Your requests are linked to your signed-in account.</Text>
    {links.map(({ label, detail, route, Icon }) => <Pressable key={label} accessibilityRole="button" onPress={() => router.push(route)} style={[s.row, { backgroundColor: c.surface, borderColor: c.border }]}><View style={s.icon}><Icon size={18} color={c.aqua}/></View><View style={{ flex: 1 }}><Text style={[s.rowTitle, { color: c.text }]}>{label}</Text><Text style={[s.sub, { color: c.muted }]}>{detail}</Text></View></Pressable>)}
    <View style={[s.note, { backgroundColor: c.lightAqua }]}><Text style={[s.noteTitle, { color: c.navy }]}>Need product support?</Text><Text style={[s.sub, { color: c.muted }]}>Open a service request and the service desk can review it.</Text></View>
  </ScrollView>;
}

const s = StyleSheet.create({ page: { flex: 1 }, content: { padding: 22, paddingBottom: 36 }, back: { height: 38, flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }, backText: { fontSize: 11 }, kicker: { fontSize: 9, letterSpacing: 1.4, fontWeight: '700' }, title: { fontSize: 27, fontWeight: '700', marginTop: 6 }, intro: { fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 18 }, row: { borderWidth: 1, borderRadius: 15, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 10 }, icon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#E8F8F8', alignItems: 'center', justifyContent: 'center' }, rowTitle: { fontSize: 12, fontWeight: '700' }, sub: { fontSize: 10, lineHeight: 15, marginTop: 3 }, note: { marginTop: 7, padding: 14, borderRadius: 13 }, noteTitle: { fontSize: 12, fontWeight: '700', marginBottom: 3 } });
