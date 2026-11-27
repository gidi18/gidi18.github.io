import Feather from '@expo/vector-icons/Feather';
import { Keyboard, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ExploreModel } from './use-explore-state';

export default function NavigationButton({ model: m }: { model: ExploreModel }) {
  const insets = useSafeAreaInsets();
  const home = !m.panel && !m.auth;
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 22, top: insets.top + 16, width: 52, height: 52, zIndex: 100, elevation: 30 }}><Pressable accessibilityRole="button" accessibilityLabel={home ? 'Open menu' : 'Go back'} onPress={(event) => { event.stopPropagation(); Keyboard.dismiss(); if (home) m.setPanel('menu'); else m.goBack(); }} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFFEF9', alignItems: 'center', justifyContent: 'center', shadowColor: '#142d48', shadowOpacity: .12, shadowRadius: 12, shadowOffset: { width: 0, height: 3 }, elevation: 6 }}><Feather name={home ? 'menu' : 'arrow-left'} size={25} color="#142d48" /></Pressable></View>;
}
