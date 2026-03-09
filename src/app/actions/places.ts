'use server';

import { revalidatePath } from 'next/cache';
import { getSupabase } from '@/lib/supabase';
import type { Place, PlaceCategory, PlaceSource } from '@/types/place';

// ─── Kakao Local Search ───────────────────────────────────────────────────────

export interface KakaoResult {
  id: string;
  place_name: string;
  category_name: string;
  address_name: string;
  road_address_name: string;
  phone: string;
  x: string; // longitude
  y: string; // latitude
}

export async function searchKakaoPlaces(query: string): Promise<KakaoResult[]> {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key || !query.trim()) return [];

  const url = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=10`;
  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${key}` },
    cache: 'no-store',
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { documents: KakaoResult[] };
  return data.documents ?? [];
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export async function toggleVisited(placeId: string, source: PlaceSource): Promise<void> {
  if (source === 'csv') {
    // Read current value then flip
    const { data } = await getSupabase()
      .from('place_overrides')
      .select('visited')
      .eq('place_id', placeId)
      .maybeSingle();
    const current = data?.visited ?? false;
    await getSupabase()
      .from('place_overrides')
      .upsert({ place_id: placeId, visited: !current }, { onConflict: 'place_id' });
  } else {
    const { data } = await getSupabase()
      .from('added_places')
      .select('visited')
      .eq('id', placeId)
      .maybeSingle();
    const current = data?.visited ?? false;
    await getSupabase().from('added_places').update({ visited: !current }).eq('id', placeId);
  }
  revalidatePath('/');
}

export async function toggleStatus(placeId: string, currentStatus: Place['status'], source: PlaceSource): Promise<void> {
  const next = currentStatus === 'saved' ? 'suggested' : 'saved';
  if (source === 'csv') {
    await getSupabase()
      .from('place_overrides')
      .upsert({ place_id: placeId, status: next }, { onConflict: 'place_id' });
  } else {
    await getSupabase().from('added_places').update({ status: next }).eq('id', placeId);
  }
  revalidatePath('/');
}

export async function archivePlace(placeId: string, note: string | undefined, source: PlaceSource): Promise<void> {
  if (source === 'csv') {
    await getSupabase()
      .from('place_overrides')
      .upsert(
        { place_id: placeId, archived: true, archive_note: note ?? null },
        { onConflict: 'place_id' }
      );
  } else {
    await getSupabase()
      .from('added_places')
      .update({ archived: true, archive_note: note ?? null })
      .eq('id', placeId);
  }
  revalidatePath('/');
}

export async function unarchivePlace(placeId: string, source: PlaceSource): Promise<void> {
  if (source === 'csv') {
    await getSupabase()
      .from('place_overrides')
      .upsert(
        { place_id: placeId, archived: false, archive_note: null },
        { onConflict: 'place_id' }
      );
  } else {
    await getSupabase()
      .from('added_places')
      .update({ archived: false, archive_note: null })
      .eq('id', placeId);
  }
  revalidatePath('/');
}

export async function addPlace(
  kakaoDoc: KakaoResult,
  category: PlaceCategory,
  subcategory: string,
  neighborhood: string,
): Promise<void> {
  const brandKey = kakaoDoc.place_name
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const id = `added-${kakaoDoc.id}`;

  await getSupabase().from('added_places').upsert(
    {
      id,
      brand_key: brandKey,
      name_ko: kakaoDoc.place_name,
      name_romanized: '',
      neighborhood,
      category,
      subcategory,
      known_for: '',
      kakao_query: kakaoDoc.place_name,
      kakao_place_id: kakaoDoc.id,
      address: kakaoDoc.road_address_name || kakaoDoc.address_name,
      phone: kakaoDoc.phone || null,
      lat: parseFloat(kakaoDoc.y) || null,
      lng: parseFloat(kakaoDoc.x) || null,
      status: 'saved',
    },
    { onConflict: 'id' }
  );
  revalidatePath('/');
}
