import { useEffect, useMemo, useRef } from 'react';
import { Linking } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TripMapPreview } from './trip-options';
import type { DevicePosition } from './location-types';
import { createMapDocument } from './map-document';
import { ranks, type Rank } from './sample-data';

export default function CityMap({ onRank, recenter, position, trip = null, online = true }: { onRank: (rank: Rank) => void; recenter: number; position: DevicePosition | null; trip?: TripMapPreview | null; online?: boolean }) {
  const webview = useRef<WebView<object>>(null);
  const insets = useSafeAreaInsets();
  const source = useMemo(() => ({ html: createMapDocument(insets.top + 126) }), [insets.top]);
  useEffect(() => { if (recenter) webview.current?.injectJavaScript('window.zillaRecenter?.(); true;'); }, [recenter]);

  useEffect(() => { webview.current?.injectJavaScript(`window.zillaSetLocation?.(${JSON.stringify(position)}); true;`); }, [position]);

  useEffect(() => { webview.current?.injectJavaScript(`window.zillaSetTrip?.(${JSON.stringify(trip)}); true;`); }, [trip]);

  useEffect(() => { webview.current?.injectJavaScript(`window.zillaSetOnline?.(${JSON.stringify(online)}); true;`); }, [online]);

  return <WebView<object>
    ref={webview}
    source={source}
    originWhitelist={['*']}
    javaScriptEnabled
    userAgent="ZillaPrototype/1.0 (Expo Go; OpenStreetMap preview)"
    scrollEnabled={false}
    style={{ flex: 1, backgroundColor: '#e5eff7' }}
    onMessage={(event) => {
      try {
        const message = JSON.parse(event.nativeEvent.data);
        if (message.type === 'ready') webview.current?.injectJavaScript(`window.zillaSetOnline?.(${JSON.stringify(online)}); window.zillaSetLocation?.(${JSON.stringify(position)}); window.zillaSetTrip?.(${JSON.stringify(trip)}); true;`);
        const rank = ranks.find((item) => item.id === message.id);
        if (message.type === 'rank' && rank) onRank(rank);
      } catch { /* Ignore messages outside the map bridge. */ }
    }}
    onShouldStartLoadWithRequest={(request) => {
      if (request.url === 'about:blank' || request.url.startsWith('about:srcdoc')) return true;
      if (request.isTopFrame === false) return true;
      if (/^https:\/\/(www\.)?(maptiler\.com|openstreetmap\.org)\//.test(request.url)) void Linking.openURL(request.url);
      return false;
    }}
    onOpenWindow={(event) => {
      if (/^https:\/\/(www\.)?(maptiler\.com|openstreetmap\.org)\//.test(event.nativeEvent.targetUrl)) void Linking.openURL(event.nativeEvent.targetUrl);
    }}
  />;
}
