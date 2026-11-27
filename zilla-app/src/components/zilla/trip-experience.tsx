import Feather from '@expo/vector-icons/Feather';
import { useEffect, type ComponentProps } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NavigationButton from './navigation-button';
import { demoWalk } from './trip-options';
import type { ExploreModel } from './use-explore-state';

const blue = '#0B5497', ink = '#142d48', pale = '#e5eff9', ivory = '#FFFEF9';
type Glyph = ComponentProps<typeof Feather>['name'];
function Icon({ name, size = 20, color = blue }: { name: Glyph; size?: number; color?: string }) { return <Feather name={name} size={size} color={color} />; }
function Button({ label, onPress, disabled = false, secondary = false }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) { return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button, secondary && { backgroundColor: pale }, disabled && { opacity: .45 }]}><Text style={[s.buttonText, secondary && { color: blue }]}>{label}</Text><Icon name="arrow-right" color={secondary ? blue : ivory} /></Pressable>; }

export default function TripExperience({ model: m }: { model: ExploreModel }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const summaryWidth = Math.max(0, Math.min(240, width - 172));
  const taxi = m.selectedTaxi;
  const match = m.selectedMatch;
  const detail = m.panel === 'taxi';
  const walking = m.panel === 'walk';
  const walk = demoWalk(m.origin, taxi);
  useEffect(() => { Keyboard.dismiss(); }, []);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { m.goBack(); return true; });
    return () => listener.remove();
  }, [m]);
  const noTaxis = !m.taxiResults.length;
  const selectedVisible = m.taxiResults.some((item) => item.id === taxi.id);
  return <View pointerEvents="box-none" style={s.overlay}>
    <NavigationButton model={m} />
    <View testID="journey-summary" style={[s.header, { top: insets.top + 16, left: '50%', width: summaryWidth, marginLeft: -summaryWidth / 2 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Change journey from ${m.origin?.name || 'Current location'} to ${m.route.name}`} onPress={m.editDestination} style={s.endpoints}>
        <View style={s.originLine}><Icon name="map-pin" size={12} color="#607386" /><Text numberOfLines={1} style={s.originName}>{m.origin?.name || 'Current location'}</Text></View>
        <Text numberOfLines={1} style={s.destination}>{m.route.name}</Text>
      </Pressable>
    </View>
    <View style={[s.demoPosition, { top: insets.top + 31 }]}><View style={s.demo}><Text style={s.demoText}>Demo</Text></View></View>
    <View style={[s.sheet, { height: detail ? '63%' : walking ? '40%' : '57%', paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={s.handle} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {m.offline ? <View accessibilityLiveRegion="polite" style={s.empty}><Icon name="wifi-off" size={30} /><Text style={s.heading}>You’re offline.</Text><Text style={s.description}>Reconnect to refresh taxi information. Your selected journey is kept here.</Text></View> : walking ? <View>
          <Text accessibilityRole="header" style={s.heading}>Your boarding stop</Text>
          <View style={s.pickup}><Icon name="map-pin" /><View style={{ flex: 1 }}><Text style={s.title}>Boarding stop {taxi.stop}</Text><Text style={s.description}>{walk.minutes} min walk · about {walk.metres} m</Text></View></View>
          <Text style={[s.description, { marginTop: 14 }]}>{taxi.name} · {taxi.plate} · R{taxi.fare} per person</Text>
          <Text style={s.note}>Illustrative stop and path. Confirm the route and fare before boarding.</Text>
        </View> : detail ? <>
          <View style={s.detailTitle}><View style={s.taxiIcon}><Icon name="truck" size={25} /></View><View style={{ flex: 1 }}><Text style={s.heading}>To {taxi.finalDestination}</Text><Text style={s.description}>{taxi.status === 'live' ? 'Live' : 'Scheduled'} · {taxi.plate}</Text></View></View>
          <Text style={s.description}>{taxi.description}</Text>
          <View style={s.metrics}>{[[`R${taxi.fare}`, 'Fare per person'], [`${taxi.seats}`, 'Seats available'], [`${taxi.pickupMinutes} min`, taxi.status === 'scheduled' ? 'Departs in' : 'At stop in']].map(([value, label]) => <View key={label} style={s.metric}><Text style={s.metricValue}>{value}</Text><Text style={s.small}>{label}</Text></View>)}</View>
          {[['Taxi’s final stop', match.finalDestination], ['Your drop-off', match.dropoffLabel], ['Walk after drop-off', match.arrivalWalkMinutes === null ? 'Unavailable' : match.arrivalWalkMinutes === 0 ? 'At your destination · no walk' : `${match.arrivalWalkMinutes} min · ${match.arrivalWalkMetres} m`], ['Plate number', taxi.plate], ['Boarding point', `Boarding stop ${taxi.stop}`], ['Walk to stop', `${walk.minutes} min · ${walk.metres} m`], ['Journey time', `${taxi.rideMinutes} min`], ['Taxi changes', taxi.transfers ? '1 change' : 'Direct']].map(([label, value]) => <View key={label} style={s.row}><Text style={s.description}>{label}</Text><Text style={s.rowValue}>{value}</Text></View>)}
          <Text style={s.note}>Illustrative routes, fares and walking estimates.</Text>
        </> : <>
          <Text accessibilityRole="header" style={s.heading}>Taxis heading your way</Text>
          <Text style={s.description}>Best match favours the shortest walk after drop-off.</Text>
          {m.plannedFor && <Text style={s.description}>{m.plannedLabel} SAST</Text>}
          <View accessibilityRole="tablist" style={s.filters}>{([{ id: 'all', label: 'All' }, { id: 'live', label: 'Live now' }, { id: 'scheduled', label: 'Scheduled' }] as const).map((filter) => <Pressable accessibilityRole="tab" accessibilityState={{ selected: m.taxiFilter === filter.id }} key={filter.id} onPress={() => m.changeTaxiFilter(filter.id)} style={[s.chip, m.taxiFilter === filter.id && s.activeChip]}><Text style={[s.chipText, m.taxiFilter === filter.id && { color: ivory }]}>{filter.label}</Text></Pressable>)}</View>
          {noTaxis ? <View style={s.empty}><Icon name="truck" size={30} /><Text style={s.title}>No taxis heading this way.</Text><Text style={s.description}>Try another departure time or destination.</Text><Pressable onPress={m.openPlanner} style={s.linkButton}><Text style={s.link}>Choose another time</Text></Pressable></View> : m.taxiResults.map((item, index) => <Pressable accessibilityRole="button" accessibilityState={{ selected: taxi.id === item.id }} accessibilityLabel={`To ${item.finalDestination}. Get off at ${item.match.dropoffLabel}. ${item.match.arrivalWalkMinutes === null ? 'Walk estimate unavailable' : item.match.arrivalWalkMinutes === 0 ? 'No walk after drop-off' : `${item.match.arrivalWalkMinutes} minute walk after drop-off, ${item.match.arrivalWalkMetres} metres`}. ${item.status === 'scheduled' ? 'Departs in' : 'At stop in'} ${item.pickupMinutes} minutes, ${item.status}, ${item.seats} seats, R${item.fare}${index === 0 ? ', Best match' : ''}`} key={item.id} onPress={() => m.selectTaxi(item.id)} style={[s.card, taxi.id === item.id && s.selectedCard]}>
            <View style={s.eta}><Text style={s.small}>{item.status === 'scheduled' ? 'Departs in' : 'At stop in'}</Text><Text style={s.etaNumber}>{item.pickupMinutes}</Text><Text style={s.small}>min</Text></View>
            <View style={{ flex: 1 }}><View style={s.cardHeading}><Icon name="truck" size={15} /><Text numberOfLines={1} style={[s.title, { flexShrink: 1 }]}>To {item.finalDestination}</Text></View><View style={s.tags}><Text style={[s.statusTag, item.status === 'scheduled' && { backgroundColor: '#edf0f4', color: '#607386' }]}>{item.status === 'live' ? 'Live' : 'Scheduled'}</Text>{index === 0 && <Text style={s.soonest}>Best match</Text>}</View><Text numberOfLines={1} style={s.dropoff}>Get off: {item.match.dropoffLabel}</Text><View style={s.walkLine}><Icon name="navigation" size={12} /><Text style={s.walkLabel}>{item.match.arrivalWalkMinutes === null ? 'Walk estimate unavailable' : item.match.arrivalWalkMinutes === 0 ? 'No walk after drop-off' : `${item.match.arrivalWalkMinutes} min walk · ${item.match.arrivalWalkMetres} m after drop-off`}</Text></View></View>
            <View style={s.fareColumn}><Text style={s.fare}>R{item.fare}</Text><Text style={s.small}>{item.seats} seats</Text></View>
          </Pressable>)}
        </>}
      </ScrollView>
      {!walking && <View style={s.footer}>{detail ? <Button label="See boarding stop" onPress={m.showBoardingStop} /> : noTaxis ? <Button secondary label="Change destination" onPress={m.editDestination} /> : <Button label="View taxi details" onPress={() => m.viewTaxi(taxi.id)} disabled={m.offline || !selectedVisible} />}</View>}
    </View>
  </View>;
}
const s = StyleSheet.create({ dropoff: { color: '#607386', fontSize: 11, lineHeight: 16, marginTop: 3 }, walkLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 }, walkLabel: { color: blue, fontSize: 10, fontWeight: '600', lineHeight: 15, flexShrink: 1 }, fareColumn: { alignItems: 'flex-end', gap: 5 },
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 8 }, header: { position: 'absolute', height: 52, backgroundColor: ivory, borderRadius: 26, paddingHorizontal: 13, paddingVertical: 6, justifyContent: 'center', elevation: 5, shadowColor: ink, shadowOpacity: .1, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } }, iconButton: { padding: 10 }, endpoints: { flex: 1, gap: 2, alignItems: 'center', justifyContent: 'center', minWidth: 0 }, originLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, maxWidth: '100%' }, originName: { color: '#607386', fontSize: 11, lineHeight: 14, flexShrink: 1 }, demoPosition: { position: 'absolute', right: 22 }, destination: { color: ink, fontSize: 14, lineHeight: 18, fontWeight: '700', textAlign: 'center', maxWidth: '100%' }, demo: { backgroundColor: pale, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 }, demoText: { color: blue, fontSize: 10, fontWeight: '700' }, sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: ivory, borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 8, shadowColor: ink, shadowOpacity: .1, shadowRadius: 14, shadowOffset: { width: 0, height: -3 } }, handle: { alignSelf: 'center', width: 44, height: 5, backgroundColor: '#cbdbe8', borderRadius: 5, marginTop: 12, marginBottom: 20 }, content: { paddingHorizontal: 22, paddingBottom: 12 }, heading: { color: blue, fontSize: 25, fontWeight: '800', letterSpacing: -.7, marginBottom: 10 }, description: { color: '#607386', fontSize: 13, lineHeight: 20 }, small: { color: '#74899a', fontSize: 10, lineHeight: 16 }, title: { color: ink, fontSize: 14, fontWeight: '700' }, filters: { flexDirection: 'row', gap: 8, marginVertical: 10 }, chip: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: pale }, activeChip: { backgroundColor: blue }, chipText: { color: blue, fontSize: 12, fontWeight: '600' }, card: { flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderColor: '#dce6ef', borderRadius: 19, padding: 14, marginTop: 10, backgroundColor: 'white' }, selectedCard: { borderColor: blue, backgroundColor: '#f1f7fc', borderWidth: 1.5 }, eta: { minWidth: 47, alignItems: 'center' }, etaNumber: { fontSize: 37, lineHeight: 42, color: blue, fontWeight: '800', letterSpacing: -1.5 }, cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 }, tags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 3, flexWrap: 'wrap' }, statusTag: { color: blue, backgroundColor: pale, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 3, fontSize: 9, fontWeight: '700' }, soonest: { color: blue, fontSize: 9, fontWeight: '700' }, fare: { color: ink, fontSize: 20, fontWeight: '700' }, footer: { paddingTop: 11, paddingHorizontal: 22, borderTopColor: '#e3ebf2', borderTopWidth: 1 }, button: { borderRadius: 999, backgroundColor: blue, padding: 15, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, buttonText: { color: ivory, fontWeight: '700', fontSize: 14 }, detailTitle: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 15 }, taxiIcon: { padding: 14, backgroundColor: pale, borderRadius: 17 }, metrics: { flexDirection: 'row', gap: 8, marginVertical: 20 }, metric: { flex: 1, alignItems: 'center', backgroundColor: pale, borderRadius: 16, paddingVertical: 15, gap: 6 }, metricValue: { color: blue, fontSize: 20, fontWeight: '700' }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: '#e3ebf2', paddingVertical: 12 }, rowValue: { color: ink, fontSize: 12, fontWeight: '600', flexShrink: 1 }, statusLine: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 }, statusText: { color: blue, fontSize: 16, fontWeight: '700', flexShrink: 1 }, plate: { fontSize: 34, fontWeight: '800', color: ink, letterSpacing: 1, marginBottom: 9 }, pickup: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 17 }, note: { color: '#8394a2', fontSize: 10, lineHeight: 16, marginTop: 15 }, empty: { alignItems: 'center', gap: 14, paddingVertical: 25 }, linkButton: { padding: 12 }, link: { color: blue, fontSize: 13, fontWeight: '600' },
});
