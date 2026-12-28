# Idle Transit — Map Style & Submission Guide

Every built-in city and accepted community map follows these cartographic, geometric, and visual rules so all maps look cohesive across both **Midnight Metro Control** (dark) and **Swiss Transit Atlas** (light) themes.

---

## 1. World Dimensions & Infinite Edges
- **Standard Canvas:** `3600 × 2600` (island or compact valley) or `4400 × 3200` (large continental valley).
- **Minimum Valid Size:** `1200 × 900` (enforced by `validateCustomCityDef`).
- **Play Bounds Inset:** `120px` inside outer world bounds (e.g., `120..3480 × 120..2480`).
- **Edge Continuation:** Highways, arterials, rivers, and Gateway rail/road corridors reaching within `140px` of an edge automatically extend **`3000px+` past the border** for an infinite-edge world feel.

---

## 2. Districts & Balance
- **Count:** **7 districts** for official/featured cities (**2 starter unlocked**, **5 expansion zones** priced `$600 → $1,500 → $3,000 → $5,500 → $9,500`).
- **Zero Overlaps:** No two district polygons may overlap.
- **Balanced Areas:** Target `maxArea / minArea <= 2.5×` across districts so every charter zone feels equally meaningful.
- **Flush Shared Borders:** Adjacent districts should share clean collinear edges; the renderer automatically merges & deduplicates dashed borders.
- **Adjacency Graph:** Every district must list valid symmetric `adjacentDistrictIds` so expansion proceeds organically outward.
- **Terrain Mode Restrictions (sparingly — 1–2 per city):**
  - `car-free` (No Bus — **local roads only**, zero `avenue`/`arterial`/`highway` points inside!)
  - `alpine-steep` (No Tram)
  - `no-metro` (Soft silt — No Metro)
  - `no-elevated` (Height limit — No Elevated Rail)

---

## 3. Roads, Bridges & Water
- **Zero Dead-End Grids:** Use curved/organic ring roads (`sampleQuadCurve`), diagonal avenues, and radial connectors. Never lay out pure rectangular grids.
- **Bridges:** Every road crossing a river, canal, or lake **must** have a matching `BridgeDef` whose `from`/`to` endpoints meet connected roads at the shoreline. Styles: `arch`, `suspension`, `cable-stayed`, `viaduct`.
- **3-Pass Seamless Water Merging:** Rivers and lakes share exact `pal.ocean` fill in three passes (shallow shelf halos → shore rims → water fills) so river mouths fuse invisibly into lakes.
- **Ferry Accessibility:** Place ferry starter docks directly on riverbanks, lake shores, or coastlines — never on outer map borders of landlocked maps.

---

## 4. Landmarks & International Gateways
- **Landmarks (6 per city):** Must stay **`>= 85px` clear** of every road segment centerline. **No surrounding circles** drawn around landmark silhouettes.
- **International Gateway (1 per city, undeletable):**
  - `airport` — dual-runway tarmac apron, eastbound takeoff corridor.
  - `cruise-port` — **must sit on water shoreline**, NO static moored cruise ship (animated liner docks live).
  - `euro-rail` — permanent rail viaduct extending past map edge with animated express train.
  - `highway-bridge` — border toll plaza extending past map edge.
  - Gateway footprint **always renders ON TOP of roads** so approach roads terminate cleanly at aprons/quays.

---

## 5. Rendering & Theme Standards
- **Zero PixiJS `Graphics.arc()` calls** anywhere in `src/render/` (use `circle()`, `roundRect()`, or `poly()`).
- **Light & Dark Theme Contrast:** Every map must remain crisp in both dark (`#060D17` ocean) and light (`#BDD4E7` atlas water) themes — no low-contrast yellow text on light backgrounds.
- **Typography:** **`IBM Plex Sans Variable`** (UI/map labels) and **`IBM Plex Mono`** (numeric telemetry).
- **Zero Elevation Mechanics:** Elevation contours and altitude rules are deprecated and stripped on import.

---

## 6. Submitting a Community Map (Pull Request)
1. Design or remix any built-in city in **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)**.
2. Export your `.json` file (lowercase hyphenated `id`, e.g., `alpine-fjord.json`).
3. Fork the repo and save it to **`community-maps/<id>.json`**.
4. Open a Pull Request — `.github/workflows/validate-community-map.yml` automatically validates schema, overlaps, balance ratio, landmark clearances, `car-free` road rules, and bridge endpoints!
5. Prefer not to use Git/PRs? Submit it via the **[Custom Map Submission issue template](https://github.com/julianbrasse/idle_transit_game/issues/new?template=custom_map.yml)**.
