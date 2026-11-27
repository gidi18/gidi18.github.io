import Feather from '@expo/vector-icons/Feather';
import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Animated, Keyboard, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNetworkState } from 'expo-network';
import DiscoveryStatus from './discovery-status';
import NavigationButton from './navigation-button';
import CityMap from './city-map';
import TripExperience from './trip-experience';
import JourneySearch from './journey-search';
import DeparturePlanner from './departure-planner';
import { useDeviceLocation } from './use-device-location';
import { resolveSheetSnap } from './sheet-gesture';
import { destinations, ranks } from './sample-data';
import { useExploreState, type Panel, type Service } from './use-explore-state';

type IconName = ComponentProps<typeof Feather>['name'];
const ocean = '#0B5497';
const ink = '#142d48';
const ivory = '#FFFEF9';
const pale = '#e5eff9';

function Icon({ name, size = 23, color = ocean }: { name: IconName; size?: number; color?: string }) {
  return <Feather name={name} size={size} color={color} />;
}
function Action({ children, onPress, secondary = false, icon }: { children: string; onPress: () => void; secondary?: boolean; icon?: IconName }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, secondary && styles.secondary, pressed && styles.pressed]}><Text style={[styles.actionText, secondary && { color: ocean }]}>{children}</Text>{icon && <Icon name={icon} size={20} color={secondary ? ocean : ivory} />}</Pressable>;
}
function Caption({ children }: { children: ReactNode }) { return <Text style={styles.caption}>{children}</Text>; }
function Description({ children }: { children: ReactNode }) { return <Text style={styles.description}>{children}</Text>; }

export default function ExploreExperience() {
  const location = useDeviceLocation({ autoStart: true });
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const m = useExploreState({ position: location.position, offline, locating: location.requesting });
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (event) => setKeyboardTop(event.endCoordinates.screenY));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardTop(null));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const availableHeight = Math.min(height, keyboardTop ?? height);
  const panelHeight = Math.max(0, Math.min(height * .8, availableHeight - insets.top - 90));
  const [fade] = useState(() => new Animated.Value(1));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const expandedHeight = Math.min(440 + insets.bottom, Math.max(250, height - insets.top - 180));
  const collapsedHeight = 128 + insets.bottom;
  const [sheetHeight] = useState(() => new Animated.Value(expandedHeight));
  const setCompact = m.setCompact;
  const drawerWidth = Math.min(width * .84, 360);
  const [drawerX] = useState(() => new Animated.Value(-360));
  useEffect(() => {
    if (m.panel !== 'menu') return;
    drawerX.setValue(-drawerWidth);
    const animation = Animated.timing(drawerX, { toValue: 0, duration: 230, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [m.panel, drawerWidth, drawerX]);
  useEffect(() => {
    const animation = Animated.spring(sheetHeight, { toValue: m.compact ? collapsedHeight : expandedHeight, useNativeDriver: false, overshootClamping: true, damping: 24, stiffness: 220 });
    animation.start();
    return () => animation.stop();
  }, [m.compact, expandedHeight, collapsedHeight, sheetHeight]);
  const sheetGesture = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderGrant: () => { sheetHeight.stopAnimation(); },
    onPanResponderMove: (_, gesture) => { sheetHeight.setValue(Math.max(collapsedHeight, Math.min(expandedHeight, (m.compact ? collapsedHeight : expandedHeight) - gesture.dy))); },
    onPanResponderRelease: (_, gesture) => {
      const next = resolveSheetSnap(m.compact, gesture.dy, gesture.vy);
      setCompact(next);
      Animated.spring(sheetHeight, { toValue: next ? collapsedHeight : expandedHeight, useNativeDriver: false, overshootClamping: true, damping: 24, stiffness: 220 }).start();
    },
    onPanResponderTerminate: () => { Animated.spring(sheetHeight, { toValue: m.compact ? collapsedHeight : expandedHeight, useNativeDriver: false }).start(); },
  }), [expandedHeight, collapsedHeight, m.compact, setCompact, sheetHeight]);
  useEffect(() => {
    const animation = Animated.sequence([Animated.delay(850), Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true })]);
    animation.start();
    return () => animation.stop();
  }, [fade]);
  function signIn() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) || password.length < 6) { setFormError('Use a made-up email and a password with at least 6 characters.'); return; }
    setFormError(''); setEmail(''); setPassword(''); m.completeSignIn();
  }
  function nav(panel: Panel) {
    if (!panel) { m.close(); m.setCompact(false); m.setService('core'); }
    else { m.setPanel(panel); if ((panel === 'saved' || panel === 'account') && !m.account) m.setAuth(true); }
  }
  function listItem(name: string, detail: string, icon: IconName, onPress: () => void) {
    return <Pressable key={name} accessibilityRole="button" onPress={onPress} style={styles.listItem}><View style={styles.listIcon}><Icon name={icon} size={21} /></View><View style={{ flex: 1 }}><Text style={styles.listTitle}>{name}</Text><Text style={styles.listDetail}>{detail}</Text></View><Icon name="arrow-right" size={19} /></Pressable>;
  }
  function feature(service: 'hire' | 'parcel') {
    return <View style={styles.feature}><Icon name={service === 'hire' ? 'truck' : 'package'} size={35} /><Text style={styles.sectionTitle}>{service === 'hire' ? 'Room for your whole crew.' : 'A new way to send.'}</Text><Description>{service === 'hire' ? 'Group trips, events and shared journeys. This is where the hire experience will live.' : 'Sending parcels by taxi is part of the Zilla idea. We’ll shape this experience next.'}</Description><Caption>EXPERIENCE PREVIEW</Caption><Action secondary onPress={() => { m.setService('core'); m.close(); }}>Back to Zilla</Action></View>;
  }
  function modalContent() {
    if (m.auth) return <>
      <Description>Save your favourite places and make every journey a little more yours.</Description>
      <View style={styles.authTabs}>{(['Create account', 'Log in'] as const).map((label, index) => <Pressable key={label} onPress={() => { m.setLogin(index === 1); setFormError(''); }} style={[styles.authTab, m.login === (index === 1) && styles.authTabSelected]}><Text style={styles.authTabText}>{label}</Text></Pressable>)}</View>
      <Text style={styles.inputLabel}>Email address</Text><TextInput accessibilityLabel="Email address" style={styles.input} value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8194a6" autoCapitalize="none" keyboardType="email-address" autoComplete="off" />
      <Text style={styles.inputLabel}>Password</Text><TextInput accessibilityLabel="Password" style={styles.input} value={password} onChangeText={setPassword} placeholder="At least 6 characters" placeholderTextColor="#8194a6" secureTextEntry autoComplete="off" />
      {!!formError && <Text accessibilityRole="alert" style={styles.error}>{formError}</Text>}
      <Action onPress={signIn} icon="arrow-right">{m.login ? 'Log in' : 'Create account'}</Action>
      <Text style={styles.note}>Preview account only. Use made-up details; nothing is sent or stored.</Text>
      <Pressable onPress={() => { m.setAuth(false); m.setPendingSave(null); if (m.panel === 'saved' || m.panel === 'account') m.setPanel(null); }} style={styles.textButton}><Text style={styles.textButtonText}>Maybe later</Text></Pressable>
    </>;
    switch (m.panel) {
      case 'planner': return <DeparturePlanner value={m.departureDraft} onChange={m.changeDeparture} onConfirm={m.applyDeparture} onNow={m.travelNow} error={m.plannerError} />;
      case 'rank': return <><Description>{m.rank.area}</Description><View style={styles.info}><Icon name="truck" size={28} /><View style={{ flex: 1 }}><Text style={styles.listTitle}>{m.rank.walk} walk from the sample starting point</Text><Text style={styles.listDetail}>Illustrative location and walking time.</Text></View></View><Text style={styles.sectionTitle}>Places you could go</Text><Description>{m.rank.destinations}</Description><Action onPress={() => m.search('Local travel')} icon="arrow-right">Explore routes</Action><Action secondary onPress={() => m.saveItem(m.rank.name)} icon="bookmark">{m.saved.includes(m.rank.name) ? 'Saved' : 'Save this rank'}</Action></>;
      case 'live': return <><Description>Ranks, routes and fares together in Zilla.</Description><Caption>SAMPLE NEARBY RANKS · NOT LIVE TRACKING</Caption>{ranks.map((item) => listItem(item.name, `${item.walk} walk · ${item.area}`, 'truck', () => m.openRank(item)))}</>;
      case 'ask': return <><Description>A little help before you head out. Try a preview question.</Description>{listItem('Where is the nearest taxi rank?', 'Find your starting point', 'star', () => m.openRank(ranks[0]))}{listItem('How do I get to Soweto?', 'See a sample journey', 'navigation', () => { m.setRoute(destinations[0]); m.setPanel('route'); })}{listItem('What should I know before I go?', 'A little travel know-how', 'info', () => m.setNotice('Confirm your destination and fare before boarding.'))}<Text style={styles.note}>Prepared preview answers. Live assistance comes later.</Text></>;
      case 'saved': return m.saved.length ? <>{m.saved.map((name) => <View key={name} style={styles.listItem}><Icon name="bookmark" /><Text style={[styles.listTitle, { flex: 1 }]}>{name}</Text><Pressable accessibilityLabel={`Remove ${name}`} onPress={() => m.setSaved((items) => items.filter((item) => item !== name))} style={styles.smallButton}><Icon name="x" size={20} /></Pressable></View>)}</> : <View style={styles.feature}><Icon name="bookmark" size={36} /><Text style={styles.sectionTitle}>Your places, all together.</Text><Description>Save a rank or a journey and find it here next time.</Description><Action onPress={() => m.search()}>Find somewhere to go</Action></View>;
      case 'activity': return <View style={styles.feature}><Icon name="file-text" size={36} /><Text style={styles.sectionTitle}>A fresh start.</Text><Description>Your journey activity will appear here. For now, take a look around.</Description><Action onPress={() => m.search()}>Explore local travel</Action></View>;
      case 'account': return <><View style={styles.info}><Icon name="user" size={30} /><View style={{ flex: 1 }}><Text style={styles.listTitle}>Your preview account</Text><Text style={styles.listDetail}>Exploring Zilla with sample data.</Text></View></View><Action secondary onPress={() => m.setPanel('saved')} icon="bookmark">Your saved places</Action><Action secondary onPress={() => { m.setAccount(false); m.setSaved([]); m.close(); m.setNotice('Signed out of your preview account'); }}>Log out</Action></>;
      case 'menu': return <><Description>Your city. Your journey. A little more know-how.</Description>{listItem('Local travel', 'Routes, fares and nearby ranks', 'navigation', () => m.search('Local travel'))}{listItem('Long distance', 'Plan the full trip', 'map-pin', () => m.search('Long distance'))}<Text style={styles.note}>Explore freely. Create a preview account when you want to save something.</Text></>;
      case 'hire': return feature('hire');
      case 'parcel': return feature('parcel');
      default: return null;
    }
  }

  return <View style={styles.page}>
    <View style={{ flex: 1 }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: pale }]}>
        <CityMap onRank={m.openRank} recenter={m.recenter} position={location.position} trip={m.tripMap} online={!offline} />
        {!m.panel && !m.auth && <View style={[styles.mapActions, { top: insets.top + 16, justifyContent: 'flex-end' }]} pointerEvents="box-none"><Text style={{ color: ocean, fontSize: 10, fontWeight: '700', backgroundColor: pale, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }}>Demo</Text></View>}
        {!m.panel && !m.auth && <View style={{ position: 'absolute', top: insets.top + 80, left: 22, right: 22 }}><DiscoveryStatus offline={offline} location={location} onManual={() => m.search()} /></View>}
      </View>
      {!m.panel && !m.auth && <Animated.View style={[styles.sheet, { height: sheetHeight, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View {...sheetGesture.panHandlers}><Pressable accessibilityLabel={m.compact ? 'Show travel options' : 'Show more map'} onPress={() => m.setCompact(!m.compact)} style={styles.handleButton}><View style={styles.handle} /></Pressable></View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} keyboardShouldPersistTaps="handled">
        {!m.compact && <><Text accessibilityRole="header" style={styles.heading}>Know before you go.</Text><Text style={styles.tagline}>YOUR NEXT JOURNEY STARTS HERE</Text></>}
        <View style={styles.search}><Pressable accessibilityRole="button" onPress={() => m.search()} style={styles.destinationAction}><Icon name="search" size={24} color={ocean} /><Text numberOfLines={1} adjustsFontSizeToFit style={styles.searchLabel}>Where to?</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Choose a future departure date and time" onPress={m.openPlanner} style={styles.laterButton}><Icon name="calendar" size={19} color={ocean} /><Text style={styles.laterText}>{m.plannedFor ? m.plannedFor.slice(11, 16) : 'Later'}</Text></Pressable></View>
        {!m.compact && m.plannedFor && <View style={styles.departureChip}><Pressable onPress={m.openPlanner} style={{ flex: 1 }}><Text style={styles.textButtonText}>{m.plannedLabel} SAST</Text></Pressable><Pressable accessibilityLabel="Clear future departure time" onPress={m.travelNow}><Icon name="x" size={16} /></Pressable></View>}
        {!m.compact && <>
          <View style={styles.services}>{([{ id: 'core', label: 'Zilla', icon: 'navigation' }, { id: 'hire', label: 'Hire', icon: 'truck' }, { id: 'parcel', label: 'Parcel', icon: 'package' }] as { id: Service; label: string; icon: IconName }[]).map((item) => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: m.service === item.id }} onPress={() => m.setService(item.id)} style={[styles.service, m.service === item.id && styles.serviceSelected]}><Icon name={item.icon} size={17} color={m.service === item.id ? ivory : ocean} /><Text style={[styles.serviceText, m.service === item.id && { color: ivory }]}>{item.label}</Text></Pressable>)}</View>
          {m.service === 'core' ? <>
            <View style={styles.coreCards}>{([{ label: 'Local travel', detail: 'Routes, fares, ranks', icon: 'navigation' }, { label: 'Long distance', detail: 'Plan the full trip', icon: 'map-pin' }] as const).map((item) => <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ selected: m.travelMode === item.label }} onPress={() => m.selectTravelMode(item.label)} style={[styles.coreCard, m.travelMode === item.label && styles.coreCardSelected]}><Text style={{ color: m.travelMode === item.label ? '#bdd9f2' : '#537b9d', fontSize: 9, fontWeight: '700', letterSpacing: .8 }}>ZILLA</Text><Text style={[styles.coreTitle, m.travelMode === item.label && styles.coreTextSelected]}>{item.label}</Text><View style={styles.coreBottom}><Text style={[styles.coreDetail, m.travelMode === item.label && styles.coreTextSelected]}>{item.detail}</Text><Icon name={item.icon} color={m.travelMode === item.label ? ivory : ocean} size={26} /></View></Pressable>)}</View>
          </> : feature(m.service)}
        </>}
        </ScrollView>
      </Animated.View>}
      {!m.panel && !m.auth && <NavigationButton model={m} />}
      {m.tripActive && <TripExperience model={m} />}
    </View>

    <Modal visible={m.panel === 'menu' && !m.auth} transparent animationType="fade" statusBarTranslucent onRequestClose={m.goBack}>
      <View accessibilityViewIsModal style={styles.drawerBackdrop}><Pressable accessibilityLabel="Dismiss menu" style={StyleSheet.absoluteFill} onPress={m.close} /><Animated.View style={[styles.drawer, { width: drawerWidth, paddingTop: insets.top + 88, paddingBottom: Math.max(insets.bottom, 24), transform: [{ translateX: drawerX }] }]}>

        <Pressable onPress={() => nav('account')} style={styles.drawerProfile}><View style={styles.drawerAvatar}><Icon name="user" size={31} /></View><View style={{ flex: 1 }}><Text style={styles.drawerName}>{m.account ? 'Your Zilla' : 'Welcome to Zilla'}</Text><Text style={styles.listDetail}>{m.account ? 'Your preview account' : 'Exploring as a guest'}</Text></View><Icon name="chevron-right" size={21} /></Pressable>
        <ScrollView style={{ flex: 1 }}>
          {([{ label: 'Home', icon: 'home', run: () => nav(null) }, { label: 'Local travel', icon: 'navigation', run: () => { m.selectTravelMode('Local travel'); m.setService('core'); m.setCompact(false); m.close(); } }, { label: 'Long distance', icon: 'map-pin', run: () => { m.selectTravelMode('Long distance'); m.setService('core'); m.setCompact(false); m.close(); } }, { label: 'Saved places', icon: 'bookmark', run: () => nav('saved') }, { label: 'Activity', icon: 'file-text', run: () => nav('activity') }, { label: 'Plan for later', icon: 'calendar', run: m.openPlanner }, { label: 'Account', icon: 'user', run: () => nav('account') }] as { label: string; icon: IconName; run: () => void }[]).map((item) => <Pressable accessibilityRole="button" key={item.label} onPress={item.run} style={styles.drawerLink}><Icon name={item.icon} size={23} /><Text style={styles.drawerLinkText}>{item.label}</Text>{item.label === 'Saved places' && m.saved.length > 0 && <Text style={styles.drawerCount}>{m.saved.length}</Text>}</Pressable>)}
        </ScrollView><View style={styles.drawerFooter}><Text style={styles.drawerLogo}>Zilla</Text><Text style={styles.listDetail}>Know Before You Go</Text></View>
      </Animated.View><NavigationButton model={m} /></View>
    </Modal>

    <Modal visible={(!!m.panel && m.panel !== 'menu' && !m.tripActive) || m.auth} transparent animationType="fade" statusBarTranslucent onRequestClose={m.goBack}>
      <View accessibilityViewIsModal style={{ flex: 1 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: Math.max(0, height - availableHeight), justifyContent: 'flex-end', backgroundColor: m.panel === 'search' && !m.auth ? 'transparent' : '#102c4766' }}>
          <Pressable accessibilityLabel="Dismiss panel" style={StyleSheet.absoluteFill} onPress={() => { Keyboard.dismiss(); m.close(); }} />
          <View style={[styles.modal, { paddingBottom: Math.max(insets.bottom, 16), maxHeight: panelHeight }, m.panel === 'search' && !m.auth && { height: panelHeight }]}>
            <View style={[styles.handle, { alignSelf: 'center', marginBottom: 20 }]} />
            {m.panel === 'search' && !m.auth ? <JourneySearch model={m} location={location} /> : <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}><Caption>{m.auth ? 'SAVE YOUR FAVOURITES' : 'ZILLA · KNOW BEFORE YOU GO'}</Caption><Text accessibilityRole="header" style={styles.modalTitle}>{m.title}</Text>{modalContent()}</ScrollView>}
          </View>
        </View>
        <NavigationButton model={m} />
      </View>
    </Modal>
    {!!m.notice && <View accessibilityLiveRegion="polite" style={[styles.toast, { bottom: insets.bottom + 24 }]}><Text style={styles.toastText}>{m.notice}</Text></View>}

    {m.splash && <Animated.View pointerEvents="none" style={[styles.splash, { opacity: fade }]}><View style={styles.logo}><Text style={styles.wordmark}>Zilla</Text></View><Text style={styles.splashTagline}>Know Before You Go</Text></Animated.View>}
  </View>;
}

const styles = StyleSheet.create({
  drawerBackdrop: { flex: 1, backgroundColor: '#102c4766' }, drawer: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: ivory, paddingHorizontal: 22, elevation: 15 }, drawerClose: { alignSelf: 'flex-end', padding: 8, marginBottom: 10 }, drawerProfile: { flexDirection: 'row', gap: 13, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#dce5ec', paddingBottom: 25, marginBottom: 16 }, drawerAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: pale, alignItems: 'center', justifyContent: 'center' }, drawerName: { color: ink, fontSize: 19, fontWeight: '700' }, drawerLink: { flexDirection: 'row', gap: 18, alignItems: 'center', paddingVertical: 17, paddingHorizontal: 3 }, drawerLinkText: { color: ink, fontSize: 17, fontWeight: '500' }, drawerCount: { marginLeft: 'auto', backgroundColor: pale, color: ocean, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, fontSize: 11 }, drawerFooter: { borderTopWidth: 1, borderTopColor: '#dce5ec', paddingTop: 23 }, drawerLogo: { fontSize: 29, fontWeight: '900', letterSpacing: -1, color: ocean },
  destinationAction: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 }, laterButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, backgroundColor: pale, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14 }, laterText: { color: ocean, fontSize: 15, fontWeight: '600' }, departureChip: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 13, paddingHorizontal: 4 }, planningBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, backgroundColor: pale, borderRadius: 15, marginBottom: 18 },
  locationBadge: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fffef9ee', borderRadius: 10 }, locationLabel: { color: ocean, fontSize: 11, fontWeight: '600', padding: 10 }, locationError: { position: 'absolute', left: 20, right: 72, backgroundColor: '#fffef9ee', borderRadius: 10, padding: 10 },
  page: { flex: 1, backgroundColor: ivory }, pressed: { opacity: .8 },
  mapActions: { position: 'absolute', left: 22, right: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 52, height: 52, borderRadius: 28, backgroundColor: ivory, justifyContent: 'center', alignItems: 'center', shadowColor: ink, shadowOpacity: .1, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  ask: { flexDirection: 'row', gap: 9, alignItems: 'center', backgroundColor: ocean, borderRadius: 35, paddingHorizontal: 21, paddingVertical: 17 }, askText: { color: ivory, fontSize: 16, fontWeight: '700' },
  city: { position: 'absolute', left: 16, bottom: 45, fontSize: 9, color: '#365877', backgroundColor: '#fffef9ed', padding: 6, borderRadius: 5 }, recenter: { position: 'absolute', right: 18, bottom: 53, width: 40, height: 40 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: ivory, paddingHorizontal: 22, paddingBottom: 12, overflow: 'hidden', elevation: 6, shadowColor: ink, shadowOpacity: .1, shadowRadius: 15, shadowOffset: { width: 0, height: -3 } }, handleButton: { height: 44, justifyContent: 'center', alignItems: 'center' }, handle: { width: 44, height: 5, borderRadius: 5, backgroundColor: '#c9d9e9' },
  heading: { color: ocean, fontSize: 30, fontWeight: '800', letterSpacing: -1, marginTop: 8 }, tagline: { color: '#6c8297', letterSpacing: 1.4, fontSize: 8, fontWeight: '600', marginTop: 8, marginBottom: 20 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 68, paddingVertical: 8, paddingLeft: 18, paddingRight: 9, backgroundColor: '#ffffff', borderRadius: 999, borderWidth: 1, borderColor: '#cddded', shadowColor: ink, shadowOpacity: .08, shadowRadius: 9, shadowOffset: { width: 0, height: 3 }, elevation: 2 }, searchLabel: { color: ink, fontSize: 18, fontWeight: '600', letterSpacing: -.3, flex: 1 }, searchArrow: { padding: 8, backgroundColor: 'white', borderRadius: 11 },
  services: { flexDirection: 'row', gap: 5, padding: 5, backgroundColor: '#edf3f8', borderRadius: 16, marginTop: 17, marginBottom: 15 }, service: { flex: 1, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12 }, serviceSelected: { backgroundColor: ocean }, serviceText: { color: ocean, fontSize: 12, fontWeight: '700' },
  coreCards: { flexDirection: 'row', gap: 12 }, coreCard: { flex: 1, backgroundColor: pale, borderRadius: 21, padding: 16, minHeight: 135 }, coreCardSelected: { backgroundColor: ocean }, coreTextSelected: { color: ivory }, coreTitle: { color: ocean, fontSize: 19, fontWeight: '700', letterSpacing: -.4, marginTop: 6 }, coreBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 25 }, coreDetail: { color: ocean, fontSize: 10, flex: 1, paddingRight: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25 }, nearbyTitle: { color: ink, fontSize: 18, fontWeight: '700' },
  nav: { flexDirection: 'row', backgroundColor: ivory, borderTopWidth: 1, borderTopColor: '#dce4eb', paddingTop: 10 }, navButton: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 6 }, navLabel: { color: '#526d88', fontSize: 10, fontWeight: '600' },
  caption: { fontSize: 9, fontWeight: '700', letterSpacing: .8, color: '#6c8297', marginVertical: 4 }, description: { color: '#5a6e80', fontSize: 14, lineHeight: 23, marginBottom: 18 },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 17, borderBottomColor: '#e5ebef', borderBottomWidth: 1 }, listIcon: { width: 41, height: 41, borderRadius: 13, backgroundColor: pale, alignItems: 'center', justifyContent: 'center' }, listTitle: { color: ink, fontSize: 14, fontWeight: '600' }, listDetail: { color: '#6c8297', fontSize: 11, lineHeight: 17, marginTop: 5 }, smallButton: { padding: 10 },
  action: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 11, width: '100%', minHeight: 53, backgroundColor: ocean, borderRadius: 15, padding: 15, marginTop: 14 }, actionText: { color: ivory, fontSize: 14, fontWeight: '700' }, secondary: { backgroundColor: pale },
  feature: { alignItems: 'center', paddingVertical: 25 }, sectionTitle: { fontSize: 19, color: ink, fontWeight: '700', marginTop: 20, marginBottom: 12 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#102c4766' }, modal: { backgroundColor: ivory, borderTopLeftRadius: 29, borderTopRightRadius: 29, padding: 24, paddingTop: 13 }, close: { position: 'absolute', right: 17, top: 27, zIndex: 1, width: 36, height: 36, borderRadius: 18, backgroundColor: pale, alignItems: 'center', justifyContent: 'center' }, modalTitle: { fontSize: 29, color: ink, fontWeight: '700', letterSpacing: -.8, paddingRight: 28, marginTop: 12, marginBottom: 15 },
  info: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: pale, borderRadius: 17, padding: 18, marginBottom: 19 }, journey: { flexDirection: 'row', gap: 15, alignItems: 'center', backgroundColor: '#f0f5fa', borderRadius: 12, padding: 17, marginBottom: 6 }, stats: { flexDirection: 'row', gap: 10, marginVertical: 15 }, stat: { flex: 1, padding: 15, borderColor: '#dce5ec', borderWidth: 1, borderRadius: 12 }, statValue: { color: ocean, fontSize: 19, fontWeight: '700', marginTop: 6 }, note: { color: '#7b8c9c', fontSize: 10, lineHeight: 16, marginTop: 8 },
  searchInput: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 58, backgroundColor: '#ffffff', borderRadius: 999, borderWidth: 1, borderColor: '#cddded', paddingHorizontal: 19, marginBottom: 20, shadowColor: ink, shadowOpacity: .06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 }, searchText: { flex: 1, paddingVertical: 16, fontSize: 16, fontWeight: '400', color: ink },
  authTabs: { flexDirection: 'row', backgroundColor: pale, borderRadius: 13, padding: 5, marginVertical: 10 }, authTab: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' }, authTabSelected: { backgroundColor: ivory }, authTabText: { color: ocean, fontWeight: '600', fontSize: 12 }, inputLabel: { color: '#49647d', fontSize: 12, fontWeight: '600', marginTop: 18, marginBottom: 8 }, input: { padding: 15, borderWidth: 1, borderColor: '#d5e0e9', backgroundColor: 'white', borderRadius: 12, color: ink, fontSize: 14 }, error: { color: '#a23f38', fontSize: 12, marginTop: 12 }, textButton: { padding: 18, alignItems: 'center' }, textButtonText: { color: ocean, fontWeight: '600', fontSize: 12 },
  toast: { position: 'absolute', left: 20, right: 20, backgroundColor: ink, padding: 16, borderRadius: 15, elevation: 10 }, toastText: { color: ivory, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  splash: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: ivory, alignItems: 'center', justifyContent: 'center', zIndex: 100 }, logo: { backgroundColor: ocean, width: 132, height: 132, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }, wordmark: { color: ivory, fontSize: 42, fontWeight: '900', letterSpacing: -2 }, splashTagline: { color: ocean, fontSize: 11, letterSpacing: 2, marginTop: 24 },
});
