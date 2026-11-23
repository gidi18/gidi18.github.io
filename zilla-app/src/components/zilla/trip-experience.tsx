import Feather from '@expo/vector-icons/Feather';
import { useEffect, type ComponentProps } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { demoTaxis, demoWalk, type DemoTaxi } from './trip-options';
import type { ExploreModel } from './use-explore-state';

const blue = '#0B5497', ink = '#142d48', pale = '#e5eff9', ivory = '#FFFEF9';
type Glyph = ComponentProps<typeof Feather>['name'];
function Icon({ name, color = blue, size = 20 }: { name: Glyph; color?: string; size?: number }) { return <Feather name={name} color={color} size={size} />; }
function TaxiArt({ large = false }: { large?: boolean }) {
  return <View accessibilityElementsHidden style={[s.art, large && { transform: [{ scale: 1.8 }], marginVertical: 28 }]}><View style={s.bus}><View style={s.busStripe} /><View style={s.windows}>{[0, 1, 2, 3].map((i) => <View key={i} style={[s.window, i === 3 && { borderTopRightRadius: 10 }]} />)}</View><View style={s.door} /><View style={s.light} /></View><View style={[s.wheel, { left: 16 }]} /><View style={[s.wheel, { right: 14 }]} /></View>;
}
function Button({ children, onPress, secondary = false }: { children: string; onPress: () => void; secondary?: boolean }) { return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.button, secondary && { backgroundColor: pale }, pressed && { opacity: .8 }]}><Text style={[s.buttonLabel, secondary && { color: blue }]}>{children}</Text><Icon name="arrow-right" color={secondary ? blue : ivory} /></Pressable>; }
function Metric({ icon, value, label }: { icon: Glyph; value: string; label: string }) { return <View style={s.metric}><Icon name={icon} /><Text style={s.metricValue}>{value}</Text><Text style={s.small}>{label}</Text></View>; }

/** Shared, sample-data journey flow for Expo Go and the web preview. */
export default function TripExperience({ model: m }: { model: ExploreModel }) {
  const insets = useSafeAreaInsets();
  useEffect(() => { Keyboard.dismiss(); }, []);
  const taxi = m.selectedTaxi;
  const walking = m.panel === 'walk';
  const detail = m.panel === 'taxi';
  const walk = demoWalk(m.origin, taxi);
  function back() { if (walking || detail) m.setPanel('route'); else m.editDestination(); }
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { if (m.panel === 'route') m.editDestination(); else m.setPanel('route'); return true; });
    return () => listener.remove();
  }, [m]);
  return <View pointerEvents="box-none" style={s.overlay}>
    <View style={[s.tripHeader, { top: Math.max(insets.top, 12) + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={walking || detail ? 'Back to taxi options' : 'Change destination'} onPress={back} style={s.iconButton}><Icon name="arrow-left" color={ink} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit journey destination" onPress={m.editDestination} style={s.endpoints}><Text numberOfLines={1} style={s.from}>{m.origin?.name || 'Your start'}</Text><View style={s.endLine}><Icon name="arrow-right" size={14} /><Text numberOfLines={1} style={s.to}>{m.route.name}</Text></View></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Close journey preview" onPress={m.close} style={s.iconButton}><Icon name="x" /></Pressable>
    </View>
    {walking && <View pointerEvents="none" style={[s.walkHint, { top: Math.max(insets.top, 12) + 94 }]}><Icon name="navigation" /><Text style={s.hintText}>{walk.minutes} min walk · {walk.metres} m · demo</Text></View>}
    <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16), height: detail ? '74%' : walking ? '38%' : '58%' }]}>
      <View style={s.handle} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {walking ? <>
          <Text style={s.kicker}>YOUR WALK TO PICKUP · DEMO</Text><Text accessibilityRole="header" style={s.heading}>You’re on your way.</Text>
          <View style={s.walkRow}><View style={s.walkIcon}><Icon name="map-pin" size={26} /></View><View style={{ flex: 1 }}><Text style={s.title}>Demo pickup stop {taxi.stop}</Text><Text style={s.description}>{walk.minutes} min walk · about {walk.metres} m</Text></View><TaxiArt /></View>
          <Text style={s.description}>{taxi.name} · R{taxi.fare} per person · {taxi.seats} seats</Text>
          {!m.tripMap && <Text style={s.note}>Choose a starting place with a map location to see the walking preview.</Text>}
          <Text style={s.note}>Illustrative stop and path, not walking directions or a booking.</Text>
        </> : detail ? <>
          <View style={s.hero}><View style={s.demoTag}><Text style={s.tagText}>ZILLA · DEMO TAXI</Text></View><TaxiArt large /></View>
          <Text accessibilityRole="header" style={s.heading}>{taxi.name}</Text><Text style={s.description}>{taxi.description}</Text>
          <View style={s.metrics}><Metric icon="credit-card" value={`R${taxi.fare}`} label="per person" /><Metric icon="users" value={`${taxi.seats} seats`} label="available · demo" /><Metric icon="clock" value={`${taxi.pickupMinutes} min`} label="pickup ETA · demo" /></View>
          <View style={s.detailRows}>{[['Pickup point', `Demo pickup stop ${taxi.stop}`], ['Walk to pickup', `${walk.minutes} min · ${walk.metres} m`], ['Taxi journey', `${taxi.rideMinutes} min`], ['Taxi changes', taxi.transfers ? '1 change' : 'Direct · no changes']].map(([label, value]) => <View style={s.detailRow} key={label}><Text style={s.description}>{label}</Text><Text style={s.detailValue}>{value}</Text></View>)}</View>
          <Text style={s.note}>Example fare, seats and timings. No live availability or reservation.</Text>
        </> : <>
          <View style={s.headingRow}><View style={{ flex: 1 }}><Text style={s.kicker}>FIND YOUR WAY</Text><Text accessibilityRole="header" style={s.heading}>Choose your taxi.</Text></View><View style={s.demoTag}><Text style={s.tagText}>DEMO</Text></View></View>
          <Text style={s.description}>{m.plannedFor ? `${m.plannedLabel} SAST · example options` : 'Compare a few ways to get there.'}</Text>
          {demoTaxis.map((item: DemoTaxi, index) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`${item.name}, R${item.fare}, ${item.seats} seats, pickup in ${item.pickupMinutes} minutes. View details.`} onPress={() => m.viewTaxi(item.id)} style={({ pressed }) => [s.taxiCard, index === 0 && s.recommended, pressed && { backgroundColor: pale }]}><TaxiArt /><View style={{ flex: 1 }}><Text style={s.title}>{item.name}</Text><Text style={s.small}>{item.pickupMinutes} min pickup · {item.seats} seats</Text><Text style={s.optionBadge}>{item.badge}</Text></View><View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={s.price}>R{item.fare}</Text><Icon name="chevron-right" size={18} /></View></Pressable>)}
          <Text style={s.note}>Sample taxis, fares and timings. The suggestion is a demo, not a live route ranking.</Text>
        </>}
      </ScrollView>
      <View style={s.footer}>{walking ? <Button secondary onPress={() => m.setPanel('route')}>Compare other taxis</Button> : detail ? <Button onPress={m.confirmTaxi}>Choose this taxi · See pickup</Button> : <Button onPress={() => m.viewTaxi('direct')}>View suggested taxi</Button>}</View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 8 }, tripHeader: { position: 'absolute', left: 16, right: 16, backgroundColor: ivory, borderRadius: 23, flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, elevation: 5, shadowColor: ink, shadowOpacity: .12, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } }, iconButton: { padding: 12 }, endpoints: { flex: 1, gap: 5 }, from: { color: '#607b94', fontSize: 11 }, endLine: { flexDirection: 'row', alignItems: 'center', gap: 7 }, to: { color: ink, flex: 1, fontSize: 14, fontWeight: '700' }, sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: ivory, borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 8, shadowColor: ink, shadowOpacity: .1, shadowRadius: 15, shadowOffset: { width: 0, height: -3 } }, handle: { height: 5, width: 44, backgroundColor: '#ccdae5', borderRadius: 5, alignSelf: 'center', marginTop: 12, marginBottom: 19 }, content: { paddingHorizontal: 22, paddingBottom: 10 }, kicker: { color: '#718aa0', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginBottom: 7 }, heading: { color: blue, fontSize: 27, fontWeight: '800', letterSpacing: -.9, marginBottom: 9 }, headingRow: { flexDirection: 'row', alignItems: 'center' }, description: { color: '#607386', fontSize: 13, lineHeight: 20 }, small: { color: '#718598', fontSize: 11, lineHeight: 18 }, title: { color: ink, fontSize: 16, fontWeight: '700', marginBottom: 3 }, demoTag: { backgroundColor: pale, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10, alignSelf: 'flex-start' }, tagText: { color: blue, fontSize: 9, fontWeight: '800', letterSpacing: .8 }, taxiCard: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, paddingHorizontal: 10, borderWidth: 1, borderColor: '#e0e8ef', borderRadius: 20, marginTop: 12, backgroundColor: 'white' }, recommended: { borderColor: blue, borderWidth: 1.5, backgroundColor: '#f5f9fd' }, price: { fontSize: 20, fontWeight: '800', color: ink }, optionBadge: { fontSize: 9, color: blue, fontWeight: '700', marginTop: 6 }, footer: { paddingHorizontal: 22, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e8eef3' }, button: { minHeight: 52, padding: 15, borderRadius: 999, backgroundColor: blue, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }, buttonLabel: { fontSize: 14, fontWeight: '700', color: ivory }, note: { fontSize: 10, lineHeight: 16, color: '#7b8c9c', marginTop: 14 }, hero: { backgroundColor: '#eaf1f7', borderRadius: 22, minHeight: 130, alignItems: 'center', justifyContent: 'center', marginBottom: 20, paddingTop: 12 }, metrics: { flexDirection: 'row', gap: 7, marginVertical: 20 }, metric: { flex: 1, backgroundColor: pale, borderRadius: 16, alignItems: 'center', paddingVertical: 14, gap: 6 }, metricValue: { color: blue, fontSize: 17, fontWeight: '700' }, detailRows: { gap: 4 }, detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#e3ebf2' }, detailValue: { color: ink, fontSize: 12, fontWeight: '600', flexShrink: 1, textAlign: 'right' }, walkHint: { position: 'absolute', alignSelf: 'center', backgroundColor: ivory, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, flexDirection: 'row', gap: 8, elevation: 3 }, hintText: { color: blue, fontSize: 12, fontWeight: '700' }, walkRow: { flexDirection: 'row', alignItems: 'center', gap: 11, marginVertical: 14 }, walkIcon: { backgroundColor: pale, borderRadius: 16, padding: 12 },
  art: { width: 82, height: 46, justifyContent: 'center', flexShrink: 0 }, bus: { height: 34, backgroundColor: '#fff', borderColor: '#c5d5e3', borderWidth: 1, borderRadius: 8, borderTopRightRadius: 14, overflow: 'hidden' }, busStripe: { position: 'absolute', backgroundColor: blue, height: 8, left: 0, right: 0, bottom: 4 }, windows: { position: 'absolute', left: 5, right: 5, top: 4, flexDirection: 'row', gap: 3 }, window: { height: 11, flex: 1, backgroundColor: '#1d3e59', borderRadius: 2 }, door: { position: 'absolute', width: 15, height: 26, borderWidth: 1, borderColor: '#afc6d8', right: 5, top: 3, borderRadius: 3 }, wheel: { position: 'absolute', bottom: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: ink, borderWidth: 3, borderColor: '#3d5367' }, light: { position: 'absolute', right: 0, top: 21, width: 4, height: 4, backgroundColor: '#f6d277' },
});
