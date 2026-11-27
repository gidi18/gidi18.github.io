import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { JourneyLocation } from './journey-places';
export default function DiscoveryStatus({ offline, location, onManual }: { offline: boolean; location: JourneyLocation; onManual: () => void }) {
  if (!offline && location.position) return null;
  return <View style={s.box} accessibilityLiveRegion="polite"><Feather name={offline ? 'wifi-off' : 'map-pin'} color="#0B5497" size={20} /><View style={{ flex: 1 }}><Text style={s.title}>{offline ? 'You’re offline' : location.requesting ? 'Finding your location…' : 'Location is off'}</Text><Text style={s.note}>{offline ? 'Reconnect to refresh taxis and search places.' : location.requesting ? 'The map will centre on you when ready.' : 'Enable location or choose your starting point.'}</Text>{!offline && !location.requesting && <View style={s.actions}><Pressable onPress={() => void location.request()}><Text style={s.link}>Enable location</Text></Pressable><Pressable onPress={onManual}><Text style={s.link}>Enter start</Text></Pressable></View>}</View></View>;
}
const s = StyleSheet.create({ box: { backgroundColor: '#fffef9f5', borderRadius: 16, padding: 14, flexDirection: 'row', gap: 10 }, title: { color: '#142d48', fontWeight: '700', fontSize: 12 }, note: { color: '#71899e', fontSize: 11, lineHeight: 17, marginTop: 4 }, actions: { flexDirection: 'row', gap: 23, marginTop: 10 }, link: { color: '#0B5497', fontWeight: '600', fontSize: 11 } });
