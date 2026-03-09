'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { MapPin, ExternalLink, X } from 'lucide-react';
import type { Place } from '@/types/place';
import { getKakaoMapUrl } from '@/lib/kakao';

const SEOUL_CENTER = { lat: 37.5665, lng: 126.978 };
const DEFAULT_LEVEL = 7;

// Pastel pin colors per category
const CATEGORY_PIN_COLORS: Record<string, string> = {
  shopping:   '#F5E070',
  beauty:     '#F0CECE',
  cafe:       '#A8C9A2',
  food:       '#F4A87A',
  experience: '#B8D8E8',
  culture:    '#9CCCE0',
  drinks:     '#E898A0',
  health:     '#B5CEB0',
};
const SUGGESTED_PIN_COLOR = '#D4C8BE';

const CATEGORY_LETTERS: Record<string, string> = {
  shopping:   'S',
  beauty:     'B',
  cafe:       'C',
  food:       'F',
  experience: 'E',
  culture:    'K',
  drinks:     'D',
  health:     'H',
};

function makePinDataUri(fill: string, letter: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="38" viewBox="0 0 30 38">` +
    `<path d="M15 37C4 29 1 22 1 15C1 7.27 7.27 1 15 1C22.73 1 29 7.27 29 15C29 22 26 29 15 37Z" fill="${fill}" stroke="white" stroke-width="1.5"/>` +
    `<text x="15" y="15" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="white">${letter}</text>` +
    `</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

declare global {
  // eslint-disable-next-line no-var, @typescript-eslint/no-explicit-any
  var kakao: any;
}

interface MapViewProps {
  places: Place[];
}

export function MapView({ places }: Readonly<MapViewProps>) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const clustererRef = useRef<any>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

  const appKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

  useEffect(() => {
    // Handle remount after SDK already loaded (e.g. hot reload)
    if (typeof globalThis.kakao?.maps?.load === 'function') {
      globalThis.kakao.maps.load(() => setSdkReady(true));
    }
  }, []);

  useEffect(() => {
    if (!sdkReady || !containerRef.current || mapRef.current) return;
    const center = new globalThis.kakao.maps.LatLng(SEOUL_CENTER.lat, SEOUL_CENTER.lng);
    mapRef.current = new globalThis.kakao.maps.Map(containerRef.current, {
      center,
      level: DEFAULT_LEVEL,
    });
  }, [sdkReady]);

  useEffect(() => {
    if (!sdkReady || !mapRef.current) return;

    clustererRef.current?.clear();
    clustererRef.current = null;
    markersRef.current = [];

    const visibleIds = new Set<string>();
    const newMarkers: typeof markersRef.current = [];

    places.forEach((place) => {
      if (!place.lat || !place.lng) return;

      const position = new globalThis.kakao.maps.LatLng(place.lat, place.lng);
      const catKey = place.category.toLowerCase();
      const pinColor = place.status === 'saved'
        ? (CATEGORY_PIN_COLORS[catKey] ?? '#D8CFC8')
        : SUGGESTED_PIN_COLOR;
      const pinLetter = CATEGORY_LETTERS[catKey] ?? '·';
      const markerImage = new globalThis.kakao.maps.MarkerImage(
        makePinDataUri(pinColor, pinLetter),
        new globalThis.kakao.maps.Size(30, 38),
        { offset: new globalThis.kakao.maps.Point(15, 38) }
      );
      const marker = new globalThis.kakao.maps.Marker({ position, image: markerImage });

      globalThis.kakao.maps.event.addListener(marker, 'click', () => {
        setSelectedPlace(place);
      });

      newMarkers.push(marker);
      visibleIds.add(place.id);
    });

    markersRef.current = newMarkers;

    if (newMarkers.length > 0) {
      clustererRef.current = new globalThis.kakao.maps.MarkerClusterer({
        map: mapRef.current,
        markers: newMarkers,
        averageCenter: true,
        minLevel: 5,
        disableClickZoom: false,
      });
    }

    setSelectedPlace((prev) => (prev && visibleIds.has(prev.id) ? prev : null));
  }, [places, sdkReady]);

  const countWithCoords = places.filter((p) => p.lat && p.lng).length;
  const countMissing = places.length - countWithCoords;

  if (!appKey) {
    return <MissingKeyNotice />;
  }

  const placePlural = countMissing === 1 ? 'place' : 'places';
  const missingNotice = countMissing === places.length
    ? 'no coordinates yet — enrich via kakao local api to show markers'
    : `${countMissing} ${placePlural} missing coordinates`;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-sand">
      <Script
        src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&libraries=clusterer&autoload=false`}
        strategy="afterInteractive"
        onLoad={() => globalThis.kakao.maps.load(() => setSdkReady(true))}
      />

      <div ref={containerRef} className="h-full w-full" />

      {/* Loading overlay */}
      {!sdkReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-stone">
          <p className="font-accent text-xl text-muted">loading map…</p>
        </div>
      )}

      {/* Selected place info panel */}
      {selectedPlace && (
        <PlaceInfoPanel place={selectedPlace} onClose={() => setSelectedPlace(null)} />
      )}

      {/* Missing-coordinates notice */}
      {sdkReady && countMissing > 0 && (
        <div className="absolute bottom-3 right-3 rounded-full bg-cream/90 px-3 py-1.5 text-xs text-muted shadow-sm backdrop-blur-sm lowercase">
          {missingNotice}
        </div>
      )}
    </div>
  );
}

function PlaceInfoPanel({
  place,
  onClose,
}: Readonly<{
  place: Place;
  onClose: () => void;
}>) {
  const displayName = place.name_romanized || place.name_ko;
  const hasKorean = place.name_ko && place.name_ko !== place.name_romanized;

  return (
    <div className="map-panel-enter absolute bottom-8 left-4 z-10 w-64 overflow-hidden rounded-2xl border border-sand bg-cream shadow-lg">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 p-4 pb-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
          {hasKorean && (
            <p className="mt-0.5 text-xs text-muted">{place.name_ko}</p>
          )}
        </div>
        <button
          onClick={onClose}
          className="mt-0.5 shrink-0 text-ghost hover:text-ink transition-colors"
          aria-label="Close"
        >
          <X size={14} />
        </button>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-2 px-4 pb-2 text-xs text-muted">
        <MapPin size={11} />
        <span>{place.neighborhood}</span>
        <span className="text-sand">·</span>
        <span>{place.category}</span>
      </div>

      {/* Known for */}
      {place.known_for && (
        <p className="px-4 pb-3 text-xs text-muted line-clamp-2">{place.known_for}</p>
      )}

      {/* CTA */}
      <div className="border-t border-sand p-3">
        <a
          href={getKakaoMapUrl(place)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-kakao px-3 py-2 text-xs font-medium text-kakao-fg transition-all hover:brightness-95"
        >
          <ExternalLink size={12} />
          Open in KakaoMap
        </a>
      </div>
    </div>
  );
}

function MissingKeyNotice() {
  return (
    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-sand bg-stone">
      <div className="space-y-1.5 text-center">
        <p className="text-sm font-medium text-muted">kakao maps key not configured</p>
        <p className="text-xs text-ghost">
          Add{' '}
          <code className="rounded bg-beige px-1 py-0.5">
            NEXT_PUBLIC_KAKAO_JS_KEY
          </code>{' '}
          to your{' '}
          <code className="rounded bg-beige px-1 py-0.5">.env.local</code>
        </p>
      </div>
    </div>
  );
}
