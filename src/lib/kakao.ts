import type { Place } from '@/types/place';

/**
 * Returns the best KakaoMap URL for a place.
 * Uses the direct place URL if available, otherwise falls back to a search query.
 */
export function getKakaoMapUrl(
  place: Pick<Place, 'place_url_kakao' | 'kakao_query'>
): string {
  if (place.place_url_kakao) return place.place_url_kakao;
  return `https://map.kakao.com/?q=${encodeURIComponent(place.kakao_query)}`;
}

// ─── Future: Kakao Local API ──────────────────────────────────────────────────
// Docs: https://developers.kakao.com/docs/latest/ko/local/dev-guide
// Set KAKAO_REST_API_KEY in your Vercel environment variables.

// interface KakaoLocalPlace {
//   id: string;
//   place_name: string;
//   x: string; // longitude
//   y: string; // latitude
//   rating_average?: number;
//   review_count?: number;
// }

// export async function searchKakaoPlace(query: string): Promise<KakaoLocalPlace[]> {
//   const res = await fetch(
//     `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}`,
//     { headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` } }
//   );
//   if (!res.ok) throw new Error(`Kakao API error: ${res.status}`);
//   const data = await res.json();
//   return data.documents;
// }

// export async function enrichPlace(place: Place): Promise<Partial<Place>> {
//   const results = await searchKakaoPlace(place.kakao_query || place.name_ko);
//   const match = results[0];
//   if (!match) return {};
//   return {
//     kakao_place_id: match.id,
//     lat: parseFloat(match.y),
//     lng: parseFloat(match.x),
//     rating: match.rating_average,
//     review_count: match.review_count,
//   };
// }

// ─── Future: Kakao Map JS SDK (Map view) ─────────────────────────────────────
// Load via Next.js <Script>:
//   <Script src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_JS_KEY}`} />
// Then create a map and drop markers from places where lat/lng are defined.
