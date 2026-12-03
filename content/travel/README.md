# Travel content

`content/travel/<id>/` contains files a person edits: the hub card and each
trip's narrative. The folder name matches `card.json`'s `id` and the URL segment
(`/travel/<id>/` and `/travel/zh/<id>/`). `lib/travel/trips.ts` discovers cards
from these folders; no central card registry is needed.

```
content/travel/
  gallery/items.json        gallery text and photo metadata
  flights/                 index.json, per-trip flight records, README.md
  ptes-2025/               card.json, trip.json, scenes.json, attractions.json
  just-because/            card.json, story.json
  guatemala-2026/          card.json, story.json
  france-2024/             card.json, story.json
  egypt-2026/              card.json, story.json, gps.json

generated/travel/
  ptes-2025/               sanitized track.json, diagnostics.json
  just-because/            page.json, route.json, anitabi-212278.json
  guatemala-2026/          data.json
  france-2024/             places.json, routes.json, archived research data
  egypt-2026/              trip.json, track.json, diagnostics.json

public/data/travel/
  ptes-2025/track.json     ignored runtime copy of the generated track
  egypt-2026/track.json    ignored runtime copy of the generated track
```

`generated/` is checked in: some inputs are private GPS or historical snapshots,
so a clean CI checkout cannot recreate every derivative. It is **not** a place
to edit prose. `out/` is Next.js's final static export and must not be used as a
source directory. `public/` holds assets the browser fetches by URL; the PTES
track keeps its existing URL because its 1.6 MB payload is too large to import
into the initial page bundle. `npm run sync:data` mirrors it byte for byte from
`generated/` during `predev` and `prebuild`.

## Editing a trip

个人航线档案另存于 `flights/`，入口是 `flights/index.json`，录入说明见 [Flightly 航线档案](flights/README.md)。每趟旅行一个 JSON，正式航段与恢复研究分别保留在 `journeys[].legs` 和 `research` 中。该目录没有 `card.json`，不作为 Wanderlogue 注册；服务端派生正式历史航线地图，显示在中英文 Travel 的 Stories & frames 前，原始档案不发布。

The journeys are called **Wanderlogues**, with the shared CTA **Read the Wanderlogue** (Chinese: 阅读碎碎念) in `lib/i18n.ts`. Keep the descriptive line above the link in each trip's `cardMeta`; it can describe a 3D terrain map or pilgrimage. The title, cover, stops, flags and optional `cardFacts` also stay in `card.json`; `cardCta` no longer overrides the reading link. `getTripCards()` reads the cards when a server page renders, so refreshing a development page picks up new cover and metadata values without restarting Next.

| Trip | Edit | Generated data used by the page |
|---|---|---|
| PTES | `card.json`, `trip.json`, `scenes.json`, `attractions.json` | `generated/travel/ptes-2025/track.json` (fetched through the unchanged public URL) |
| Just Because! | `card.json`, `story.json` (title, overview, ending, per-stop notes) | `generated/travel/just-because/page.json` (stops, route, attribution) |
| Guatemala | `card.json`, `story.json` (chapters, prose, captions, camera) | `generated/travel/guatemala-2026/data.json` (GPS and photo placement) |
| France 2024 | `card.json`, `story.json` | `generated/travel/france-2024/places.json` and `routes.json` (marker positions and visit order) |
| Egypt 2026 | `card.json`, `story.json`, `gps.json` | `generated/travel/egypt-2026/trip.json`, `track.json`, `diagnostics.json` |

The definition in `lib/travel/log/definitions/<id>.ts` combines the authored
and generated files at build time. The two route files for each trip select that
definition and a language. Shared components do not import trip-specific data.

For new trips, add a `card.json`, a definition, and the thin English and Chinese
route pages. Keep prose in `content/`, derived map data in `generated/`, and
browser-fetched assets in `public/`. Preserve private GPS and original media in
ignored `assets-src/`; sanitize any coordinates before committing derivatives.

The common shell, layouts, transitions and mobile split are documented in
`structure_file/FEATURE_TRAVEL_LOG.md`. Trip-specific generation and privacy
rules are in `FEATURE_PILGRIMAGE.md`, `FEATURE_GUATEMALA_TERRAIN_LOG.md`, and
`content/travel/france-2024/README.md`.

## Research in progress

[Japan Kengaku](japan-kengaku/README.md) stores the author’s outline, editable place records, official booking research and coordinate provenance. Its routes are `/travel/japan-kengaku/` and `/travel/zh/japan-kengaku/`, using the shared travel-log shell with a `places` adapter. Its Travel tile uses the Haneda Airport gallery photo (`img-2933`); the author chose that photo’s date, June 19, 2025, as the post date. Archived candidates do not enter the page.
