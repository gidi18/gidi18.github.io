import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { departureLabel, departureToDate, toDepartureValue } from './departure-time';

export default function DeparturePlanner({ value, onChange, onConfirm, onNow, error }: { value: string; onChange: (value: string) => void; onConfirm: () => void; onNow: () => void; error: string }) {
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);
  return <View>
    <Text style={styles.description}>Choose when you want to travel and explore sample taxi information for that time.</Text>
    <Text style={styles.label}>Departure date</Text><Pressable accessibilityRole="button" accessibilityLabel="Choose departure date" onPress={() => setPicker('date')} style={styles.input}><Text style={styles.value}>{value.slice(0, 10)}</Text></Pressable>
    <Text style={styles.label}>Departure time · South Africa</Text><Pressable accessibilityRole="button" accessibilityLabel="Choose departure time" onPress={() => setPicker('time')} style={styles.input}><Text style={styles.value}>{value.slice(11, 16)}</Text></Pressable>
    {picker && <><DateTimePicker value={departureToDate(value)} mode={picker} display={Platform.OS === 'ios' ? 'spinner' : 'default'} minimumDate={picker === 'date' ? new Date() : undefined} timeZoneName="Africa/Johannesburg" is24Hour onChange={(event, date) => { if (Platform.OS !== 'ios') setPicker(null); if (event.type === 'dismissed' || !date) return; const selected = toDepartureValue(date); onChange(picker === 'date' ? selected.slice(0, 10) + value.slice(10) : value.slice(0, 11) + selected.slice(11)); }} />{Platform.OS === 'ios' && <Pressable style={styles.done} onPress={() => setPicker(null)}><Text style={styles.link}>Done</Text></Pressable>}</>}
    <Text style={styles.summary}>{departureLabel(value)} SAST</Text>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <Pressable style={styles.primary} onPress={onConfirm}><Text style={styles.primaryText}>Check taxi info</Text></Pressable>
    <Pressable style={styles.done} onPress={onNow}><Text style={styles.link}>Travel now instead</Text></Pressable>
    <Text style={styles.note}>Future information is illustrative sample data, not a confirmed timetable or booking.</Text>
  </View>;
}

const styles = StyleSheet.create({ description: { color: '#5a6e80', fontSize: 14, lineHeight: 23, marginBottom: 16 }, label: { color: '#49647d', fontSize: 12, fontWeight: '600', marginTop: 15, marginBottom: 9 }, input: { padding: 16, backgroundColor: '#e5eff9', borderRadius: 13 }, value: { color: '#142d48', fontSize: 17, fontWeight: '600' }, summary: { color: '#0B5497', fontSize: 13, marginTop: 22 }, error: { color: '#a23f38', fontSize: 12, marginTop: 14 }, primary: { backgroundColor: '#0B5497', borderRadius: 15, padding: 17, alignItems: 'center', marginTop: 20 }, primaryText: { color: '#FFFEF9', fontSize: 15, fontWeight: '700' }, done: { padding: 17, alignItems: 'center' }, link: { color: '#0B5497', fontSize: 13, fontWeight: '600' }, note: { color: '#7b8c9c', fontSize: 11, lineHeight: 17, marginTop: 6 } });
