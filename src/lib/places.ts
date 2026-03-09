import 'server-only';
import { loadCsvPlaces } from '@/lib/csv';
import { getSupabase } from '@/lib/supabase';
import type { Place, PlaceCategory } from '@/types/place';

interface PlaceOverride {
  place_id: string;
  visited: boolean;
  archived: boolean;
  archive_note: string | null;
  status: string | null;
}

interface AddedPlaceRow {
  id: string;
  brand_key: string | null;
  location_label: string | null;
  name_romanized: string | null;
  name_ko: string | null;
  neighborhood: string | null;
  category: string | null;
  subcategory: string | null;
  tags: string | null;
  known_for: string | null;
  kakao_query: string | null;
  kakao_place_id: string | null;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  visited: boolean;
  archived: boolean;
  archive_note: string | null;
  status: string | null;
}

function addedRowToPlace(row: AddedPlaceRow): Place {
  return {
    id: row.id,
    brand_key: row.brand_key ?? row.id,
    location_label: row.location_label ?? '',
    fav_group: '',
    name_romanized: row.name_romanized ?? '',
    name_ko: row.name_ko ?? '',
    neighborhood: row.neighborhood ?? '',
    category: (row.category as PlaceCategory) ?? 'Shopping',
    subcategory: row.subcategory ?? '',
    tags: row.tags ? row.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
    known_for: row.known_for ?? '',
    notes: '',
    priority: 0,
    visited: row.visited,
    status: (row.status as Place['status']) ?? 'saved',
    source: 'added',
    archived: row.archived,
    archive_note: row.archive_note ?? undefined,
    kakao_query: row.kakao_query ?? '',
    place_url_kakao: '',
    kakao_place_id: row.kakao_place_id ?? undefined,
    address: row.address ?? undefined,
    phone: row.phone ?? undefined,
    lat: row.lat ?? undefined,
    lng: row.lng ?? undefined,
  };
}

export async function loadAllPlaces(): Promise<{ active: Place[]; archived: Place[] }> {
  // Gracefully handle missing Supabase config (e.g. local dev without .env)
  const hasSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);

  const csvPlaces = loadCsvPlaces();

  if (!hasSupabase) {
    return { active: csvPlaces, archived: [] };
  }

  const [overridesResult, addedResult] = await Promise.all([
    getSupabase().from('place_overrides').select('*'),
    getSupabase().from('added_places').select('*'),
  ]);

  const overrides = new Map<string, PlaceOverride>(
    (overridesResult.data ?? []).map((o: PlaceOverride) => [o.place_id, o])
  );

  // Apply overrides to CSV places
  const allPlaces: Place[] = csvPlaces.map((place) => {
    const override = overrides.get(place.id);
    if (!override) return place;
    return {
      ...place,
      visited: override.visited,
      archived: override.archived,
      archive_note: override.archive_note ?? undefined,
      status: (override.status as Place['status']) ?? place.status,
    };
  });

  // Append added places
  const addedPlaces = (addedResult.data ?? []).map((row: AddedPlaceRow) =>
    addedRowToPlace(row)
  );
  allPlaces.push(...addedPlaces);

  return {
    active: allPlaces.filter((p) => !p.archived),
    archived: allPlaces.filter((p) => p.archived),
  };
}
