# Knoko — Know Korea

A curated guide to Seoul places. Filterable by neighborhood, category, subcategory, and tags. Built to later add a Kakao Map view with live enrichment.

## CSV Schema

Both `data/places_saved.csv` and `data/places_suggested.csv` use the same columns:

| Column | Type | Description |
|---|---|---|
| `status` | `saved` \| `suggested` | Source list |
| `brand_key` | string | Slug key for the brand (e.g. `nieeh`) — groups multi-location entries |
| `location_label` | string | Location disambiguator (e.g. `Seongsu`) — leave blank if single location |
| `fav_group` | string | Curated group label (e.g. `Cafes`, `Beauty-Shop`) |
| `name_romanized` | string | Romanized name (e.g. `Blue Bottle Coffee`) |
| `name_ko` | string | Korean name (e.g. `블루보틀 커피`) |
| `neighborhood` | string | e.g. `Hongdae`, `Seongsu`, `Itaewon` |
| `category` | enum | `Shopping`, `Beauty`, `Cafe`, `Food`, `Experience`, `Culture`, `Drinks`, `Health` |
| `subcategory` | string | More specific type (e.g. `Dessert Cafe`, `Shopping-Clothing`) |
| `tags` | string | **Comma-separated** (e.g. `coffee,minimal,laptop-friendly`) |
| `known_for` | string | Short description of what the place is known for |
| `notes` | string | Internal notes (not shown on cards) |
| `priority` | number | 1–5, used for visual priority dots |
| `visited` | `True` \| `False` | Shows a checkmark on the card if visited |
| `kakao_query` | string | Search query for KakaoMap (e.g. `블루보틀 성수`) |
| `place_url_kakao` | string | Direct KakaoMap place URL — takes priority over `kakao_query` |
| `kakao_place_id` | string | _(optional)_ Kakao Local API place ID |
| `address` | string | _(optional)_ Full Korean address |
| `phone` | string | _(optional)_ Phone number |
| `lat` | number | _(optional)_ Latitude |
| `lng` | number | _(optional)_ Longitude |
| `rating` | number | _(optional)_ Kakao rating (0–5) |
| `rating_count` | number | _(optional)_ Number of ratings |
| `open_now` | `True` \| `False` | _(optional)_ Currently open |
| `hours_json` | string | _(optional)_ Raw hours JSON from Kakao API |

## Local Development

```bash
cd knoko
npm install
npm run dev
```

App runs at [http://localhost:3000](http://localhost:3000). Changes to CSV files are picked up on the next page reload (no hot reload for data files — restart the dev server if data doesn't update).

## Adding Places

1. Open `data/places_saved.csv` or `data/places_suggested.csv`
2. Add a row following the schema above
3. Reload the browser (or restart `npm run dev`)

For multi-location brands, use the same `brand_key` with different `location_label` values (e.g. `brand_key: blue-bottle`, `location_label: Seongsu` and `location_label: Gangnam`).

## Deploying to Vercel

```bash
npm install -g vercel
vercel deploy
```

**Important**: The CSVs in `data/` are read at build time. Re-deploy whenever you update them:
```bash
vercel deploy --prod
```

For future Kakao API enrichment, add this environment variable in Vercel project settings:
```
KAKAO_REST_API_KEY=your_key_here
NEXT_PUBLIC_KAKAO_JS_KEY=your_key_here  # for the future Map view
```

## Roadmap

- **Kakao Local API enrichment** — see stubs in [`src/lib/kakao.ts`](src/lib/kakao.ts). Populate `lat`, `lng`, `rating`, `address`, `phone` automatically from `kakao_query`.
- **Map view** — Kakao Map JS SDK embed with markers at each `lat`/`lng`. Switch between list and map with a toggle. The `Place` type already includes all needed fields.
