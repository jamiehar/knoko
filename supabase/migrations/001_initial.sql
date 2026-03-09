-- Mutable overrides for CSV-sourced places
CREATE TABLE IF NOT EXISTS place_overrides (
  place_id     TEXT PRIMARY KEY,
  visited      BOOLEAN DEFAULT FALSE,
  archived     BOOLEAN DEFAULT FALSE,
  archive_note TEXT,
  status       TEXT CHECK (status IN ('saved', 'suggested')),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Places added via the in-app Kakao search
CREATE TABLE IF NOT EXISTS added_places (
  id             TEXT PRIMARY KEY,
  brand_key      TEXT,
  location_label TEXT DEFAULT '',
  name_romanized TEXT DEFAULT '',
  name_ko        TEXT DEFAULT '',
  neighborhood   TEXT DEFAULT '',
  category       TEXT DEFAULT 'Shopping',
  subcategory    TEXT DEFAULT '',
  tags           TEXT DEFAULT '',
  known_for      TEXT DEFAULT '',
  kakao_query    TEXT DEFAULT '',
  kakao_place_id TEXT,
  address        TEXT,
  phone          TEXT,
  lat            DOUBLE PRECISION,
  lng            DOUBLE PRECISION,
  visited        BOOLEAN DEFAULT FALSE,
  archived       BOOLEAN DEFAULT FALSE,
  archive_note   TEXT,
  status         TEXT DEFAULT 'saved' CHECK (status IN ('saved', 'suggested')),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
