export type PlaceStatus = 'saved' | 'suggested';

export type PlaceSource = 'csv' | 'added';

export type PlaceCategory =
  | 'Shopping'
  | 'Beauty'
  | 'Cafe'
  | 'Food'
  | 'Experience'
  | 'Culture'
  | 'Drinks'
  | 'Health';

export const PLACE_CATEGORIES: PlaceCategory[] = [
  'Shopping',
  'Beauty',
  'Cafe',
  'Food',
  'Experience',
  'Culture',
  'Drinks',
  'Health',
];

export const CATEGORY_TAXONOMY: Record<PlaceCategory, string[]> = {
  Shopping:   ['Shopping-Bags', 'Shopping-Clothing', 'Shopping-Accessories', 'Shopping-Shoes', 'Shopping-Stationery'],
  Beauty:     ['Shop', 'Clinic'],
  Cafe:       ['Coffee', 'Dessert Cafe', 'Theme Cafe'],
  Food:       ['Restaurant', 'Street Food'],
  Experience: ['Workshop', 'Photo Booth', 'Activity'],
  Culture:    ['Museum', 'Gallery'],
  Drinks:     ['Bar', 'Makgeolli Bar'],
  Health:     ['Gym', 'Spa'],
};

export interface Place {
  // Identity
  id: string;               // auto-generated: `${status}-${brand_key}-${location_label}`
  brand_key: string;        // slug key for the brand, e.g. "nieeh" — groups multi-location brands
  location_label: string;   // distinguishes locations for the same brand, e.g. "Seongsu"
  fav_group: string;        // curated group label, e.g. "Beauty-Shop", "Cafes"

  // Names
  name_romanized: string;
  name_ko: string;

  // Location
  neighborhood: string;

  // Classification
  category: PlaceCategory;
  subcategory: string;

  // Content
  tags: string[];           // from CSV: comma-separated, e.g. "coffee,cozy,laptop-friendly"
  known_for: string;        // short description
  notes: string;            // internal notes (e.g. "Confirm Hangul via Kakao")

  // Curation metadata
  priority: number;         // 1–5, higher = more important
  visited: boolean;
  status: PlaceStatus;
  source: PlaceSource;      // 'csv' = from CSV files, 'added' = added via app
  archived?: boolean;
  archive_note?: string;

  // Kakao
  kakao_query: string;
  place_url_kakao: string;

  // Kakao enrichment (populated later via Kakao Local API)
  kakao_place_id?: string;
  address?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  rating?: number;
  rating_count?: number;
  open_now?: boolean;
  hours_json?: string;      // raw hours JSON from Kakao API
}
