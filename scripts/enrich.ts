/**
 * Enrich places CSVs with lat/lng from Kakao Local Search API.
 *
 * Usage:
 *   KAKAO_REST_API_KEY=<key> npx tsx scripts/enrich.ts
 *   KAKAO_REST_API_KEY=<key> npx tsx scripts/enrich.ts --dry-run
 *
 * Only rows missing lat/lng are updated. Existing values are preserved.
 * Requires KAKAO_REST_API_KEY — get it from https://developers.kakao.com
 * (Enable "키워드로 장소 검색" under 카카오 로컬 API in the console)
 */

import * as fs from 'fs';
import * as path from 'path';
import Papa from 'papaparse';

const DRY_RUN = process.argv.includes('--dry-run');
const REST_KEY = process.env.KAKAO_REST_API_KEY;

if (!REST_KEY) {
  console.error('Error: KAKAO_REST_API_KEY is not set.');
  console.error('Usage: KAKAO_REST_API_KEY=<key> npx tsx scripts/enrich.ts');
  process.exit(1);
}

const DATA_DIR = path.join(process.cwd(), 'data');
const CSV_FILES = ['places_saved.csv', 'places_suggested.csv'];

interface KakaoLocalDocument {
  id: string;
  place_name: string;
  x: string; // longitude
  y: string; // latitude
  address_name: string;
  road_address_name: string;
  phone: string;
}

async function searchKakao(query: string): Promise<KakaoLocalDocument | null> {
  const url = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=1`;
  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${REST_KEY}` },
  });
  if (!res.ok) {
    console.warn(`  Kakao API error ${res.status} for query: "${query}"`);
    return null;
  }
  const data = (await res.json()) as { documents: KakaoLocalDocument[] };
  return data.documents[0] ?? null;
}

function buildQueries(row: Record<string, string>): string[] {
  const queries: string[] = [];
  if (row.kakao_place_id) queries.push(row.kakao_place_id);
  const nameQuery = row.kakao_query || row.name_ko || row.name_romanized;
  if (nameQuery) queries.push(nameQuery);
  return queries;
}

async function resolvePlace(
  queries: string[],
  knownId: string,
): Promise<KakaoLocalDocument | null> {
  for (const query of queries) {
    process.stdout.write(`  Searching: "${query}" ... `);
    await new Promise((r) => setTimeout(r, 110));
    const candidate = await searchKakao(query);

    if (!candidate) { console.log('no result'); continue; }

    // When searching by ID, verify the result matches exactly
    if (knownId && query === knownId && candidate.id !== knownId) {
      console.log(`id mismatch (got ${candidate.id}), trying name...`);
      continue;
    }

    return candidate;
  }
  return null;
}

async function enrichCsv(filename: string) {
  const filepath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filepath)) {
    console.log(`Skipping ${filename} (not found)`);
    return;
  }

  const raw = fs.readFileSync(filepath, 'utf-8');
  const { data, meta } = Papa.parse<Record<string, string>>(raw, {
    header: true,
    skipEmptyLines: true,
  });

  let updated = 0;
  let skipped = 0;

  for (const row of data) {
    if (row.lat && row.lng) { skipped++; continue; }

    const queries = buildQueries(row);
    if (queries.length === 0) {
      console.warn(`  No query for row: ${row.name_romanized || row.name_ko}`);
      continue;
    }

    const result = await resolvePlace(queries, row.kakao_place_id ?? '');
    if (!result) continue;

    console.log(`found: ${result.place_name}`);
    row.lat = result.y;
    row.lng = result.x;
    row.kakao_place_id = result.id;
    row.address = result.road_address_name || result.address_name;
    if (result.phone) row.phone = result.phone;
    updated++;
  }

  console.log(`  ${updated} updated, ${skipped} already had coords`);

  if (DRY_RUN) {
    console.log('  (dry run — not writing)');
    return;
  }

  const output = Papa.unparse(data, { columns: meta.fields });
  fs.writeFileSync(filepath, output + '\n', 'utf-8');
  console.log(`  Wrote ${filepath}`);
}

async function main() {
  console.log(DRY_RUN ? 'Dry run mode\n' : '');
  for (const file of CSV_FILES) {
    console.log(`\nProcessing ${file}...`);
    await enrichCsv(file);
  }
  console.log('\nDone.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
