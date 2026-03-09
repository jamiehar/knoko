import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import Papa from 'papaparse';
import type { Place, PlaceCategory, PlaceStatus } from '@/types/place';

// Raw shape of a CSV row — all values are strings from papaparse
interface RawPlaceRow {
  status: string;
  brand_key: string;
  location_label: string;
  fav_group: string;
  name_romanized: string;
  name_ko: string;
  neighborhood: string;
  category: string;
  subcategory: string;
  tags: string;           // comma-separated, e.g. "coffee,cozy,laptop-friendly"
  known_for: string;
  notes: string;
  priority: string;       // numeric string, e.g. "3"
  visited: string;        // "True" | "False"
  kakao_query: string;
  place_url_kakao: string;
  kakao_place_id: string;
  address: string;
  phone: string;
  lat: string;
  lng: string;
  rating: string;
  rating_count: string;
  open_now: string;
  hours_json: string;
}

function parseBoolean(val: string): boolean {
  return val?.trim().toLowerCase() === 'true';
}

function parseOptionalFloat(val: string): number | undefined {
  const n = Number.parseFloat(val);
  return Number.isNaN(n) ? undefined : n;
}

function parseOptionalInt(val: string): number | undefined {
  const n = Number.parseInt(val, 10);
  return Number.isNaN(n) ? undefined : n;
}

function parseCsv(filePath: string, fallbackStatus: PlaceStatus): Place[] {
  const absolutePath = path.resolve(process.cwd(), filePath);

  if (!fs.existsSync(absolutePath)) return [];

  const content = fs.readFileSync(absolutePath, 'utf-8');

  const result = Papa.parse<RawPlaceRow>(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (result.errors.length > 0) {
    console.warn(`[csv] Parse warnings for ${filePath}:`, result.errors);
  }

  return result.data.map((row, i): Place => {
    const brandKey = row.brand_key?.trim() || `place-${i}`;
    const locationLabel = row.location_label?.trim() || '';
    const status = (row.status?.trim() as PlaceStatus) || fallbackStatus;
    const locationSlug = locationLabel ? `-${locationLabel.toLowerCase().replaceAll(/\s+/g, '-')}` : '';
    const id = `${status}-${brandKey}${locationSlug}`;

    return {
      id,
      brand_key: brandKey,
      location_label: locationLabel,
      fav_group: row.fav_group?.trim() ?? '',
      name_romanized: row.name_romanized?.trim() ?? '',
      name_ko: row.name_ko?.trim() ?? '',
      neighborhood: row.neighborhood?.trim() ?? '',
      category: (row.category?.trim() as PlaceCategory) ?? 'Cafe',
      subcategory: row.subcategory?.trim() ?? '',
      tags: row.tags
        ? row.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [],
      known_for: row.known_for?.trim() ?? '',
      notes: row.notes?.trim() ?? '',
      priority: parseOptionalInt(row.priority) ?? 0,
      visited: parseBoolean(row.visited),
      status,
      source: 'csv' as const,
      kakao_query: row.kakao_query?.trim() ?? '',
      place_url_kakao: row.place_url_kakao?.trim() ?? '',
      // Optional Kakao enrichment
      kakao_place_id: row.kakao_place_id?.trim() || undefined,
      address: row.address?.trim() || undefined,
      phone: row.phone?.trim() || undefined,
      lat: parseOptionalFloat(row.lat),
      lng: parseOptionalFloat(row.lng),
      rating: parseOptionalFloat(row.rating),
      rating_count: parseOptionalInt(row.rating_count),
      open_now: row.open_now?.trim() ? parseBoolean(row.open_now) : undefined,
      hours_json: row.hours_json?.trim() || undefined,
    };
  });
}

export function loadCsvPlaces(): Place[] {
  const saved = parseCsv('data/places_saved.csv', 'saved');
  const suggested = parseCsv('data/places_suggested.csv', 'suggested');
  return [...saved, ...suggested];
}
