import { useEffect, useMemo, useRef } from 'react';

import type { TripMapPreview } from './trip-options';
import type { DevicePosition } from './location-types';
import { createMapDocument } from './map-document';
import { ranks, type Rank } from './sample-data';

export default function CityMap({ onRank, recenter, position, trip = null, online = true, showParcelRanks = false, parcelRankId = '' }: { onRank: (rank: Rank) => void; recenter: number; position: DevicePosition | null; trip?: TripMapPreview | null; online?: boolean; showParcelRanks?: boolean; parcelRankId?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => createMapDocument(), []);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || !event.data?.zillaMap) return;
      if (event.data.type === 'ready') { frame.current?.contentWindow?.postMessage({ type: 'zilla-parcel-ranks', visible: showParcelRanks, rankId: parcelRankId }, window.location.origin); frame.current?.contentWindow?.postMessage({ type: 'zilla-online', online }, window.location.origin); frame.current?.contentWindow?.postMessage({ type: 'zilla-location', position }, window.location.origin); frame.current?.contentWindow?.postMessage({ type: 'zilla-trip', trip }, window.location.origin); }
      if (event.data.type === 'rank') {
        const rank = ranks.find((item) => item.id === event.data.id);
        if (rank) onRank(rank);
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onRank, position, trip, online, showParcelRanks, parcelRankId]);
  useEffect(() => { if (recenter) frame.current?.contentWindow?.postMessage({ type: 'zilla-recenter' }, window.location.origin); }, [recenter]);
  useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'zilla-location', position }, window.location.origin); }, [position]);
  useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'zilla-trip', trip }, window.location.origin); }, [trip]);
  useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'zilla-online', online }, window.location.origin); }, [online]);
  useEffect(() => { frame.current?.contentWindow?.postMessage({ type: 'zilla-parcel-ranks', visible: showParcelRanks, rankId: parcelRankId }, window.location.origin); }, [showParcelRanks, parcelRankId]);
  return <iframe ref={frame} srcDoc={html} title="Zilla map with taxi routes and pickup stops" className="zilla-map" style={{ border: 0, display: 'block' }} />;
}
