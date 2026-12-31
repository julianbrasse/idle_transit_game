# Idle Transit — Game Design Document (`v0.12.0` Pre-release)

> **Single source of truth.** Previous per-release patch logs (`v1–v10`) have been consolidated into this accurate `v0.12.0` specification, with a concise milestone history table at the bottom.

---

## 1. Vision & Zero-Dark-Patterns Charter

**Idle Transit** is an offline-first, zero-dark-patterns idle public transit tycoon rendered as a living cartographic metropolis. Players found a transit authority, place stations and off-road depots onto organic maps, link multi-mode corridors, balance a 3-stage throughput pipeline, and expand across 5 persistent cities + community maps.

- **100% offline-capable PWA & Android APK** — zero runtime server dependencies.
- **Zero ads, zero IAP, zero premium currencies** — per-city operating cash + earned Masterplan Blueprints.
- **Zero artificial wait timers & `$0` passive cash upkeep taxes** — upgrades, repairs, and route edits apply immediately.
- **Zero offline losses** — monotonic UTC timestamps calculate safe steady-state offline progress (`2h → 6h → 12h → 24h → Unlimited` via Research) with zero fines, morale drop, or breakdowns offline.

---

## 2. Transit Modes & Real-World Fleet (6 Modes · 24 Models)

All modes are grounded in real urban transit engineering (`elevated` consolidates Commuter Rail / HSR / Maglev):

| Mode | Infra / `100px` | Research Unlock | Default Fare | Fare Steps (`$0.25` `< $10`) | Traffic Rule |
| --- | ---: | --- | ---: | --- | --- |
| **Bus** | `$40` | Starter | **`$3.75`** | `$0, 1.50, 2.25, 3, 3.75, 4.50, 5.50, 6.50` | Road graph · Shared Priority Lanes |
| **Tram** | `$75` | `1 BP + $1,000` | **`$5`** | `$0, 2, 2.75, 3.50, 4.25, 5, 6, 7` | Road graph · Shared Priority Lanes |
| **Ferry** | `$45` | `2 BP + $2,000` | **`$6.50`** | `$0, 2.50, 3.50, 4.50, 5.50, 6.50, 7.50, 9` | Coasts, lakes & winding rivers (free) |
| **Cable Car** | `$95` | `2 BP + $2,500` | **`$7`** | `$0, 3, 4, 5, 6, 7, 8.50, 10` | Direct aerial span (free) |
| **Metro** | `$185` | `4 BP + $5,000` | **`$7.50`** | `$0, 3.50, 4.50, 5.50, 6.50, 7.50, 9, 11` | Underground tunnel (free) |
| **Elevated Rail** | `$140` | `6 BP + $10,000` | **`$10`** | `$0, 4.50, 6, 7.50, 9, 10, 12, 14` | Viaduct express (free) |

- Each mode ships **4 real-world vehicle models** (2 starter unlocked, 2 unlocked with Blueprints + Cash), permanently upgradable `Mk I–VI`.
- **Flat Vehicle Pricing:** Units deploy at their listed flat cost (no escalating curve). Switching a line's vehicle model charges `75%` of any positive unit price delta across its fleet (`$0` if equal/cheaper).
- **Shared-Corridor Discount (`-45%`):** Overlapping same-mode corridors (within `36px`) discount track construction up to `45%`.
- **Express Skip-Stop (`EXP`):** Available on any `3+` stop line — skips single-line intermediate stops for **`+35%` speed** and **`1.20×` fare**.

---

## 3. Core Gameplay Systems

### 3.1 Three-Stage Throughput Pipeline
- **Platforms (`concourseLevel`):** `+25%` station queue capacity & `+8%` fare yield per level.
- **Speed (`fleetLevel`):** Compounding `×1.12` fleet speed & `-5%` station dwell time per level (capped `-40%`).
- **Hub (`hubLevel`):** `+30%` Central Hub clearing rate & `+5%` transfer bonus per level on `2+` line stops.

### 3.2 VBZ Zone Tariff & Live Fare Receipts
- Multi-district lines multiply ticket yield automatically: **`1Z 1.00×`**, **`2Z 1.35×`**, **`3Z 1.75×`**, **`4+Z 2.15×`**, plus **`+0.35×`** when serving an active International Gateway and **`1.20×`** in Express mode.
- Expandable **Fare Receipts** break down `Base → Zone Pass → Express → Global Mults → Line Manager → Rapid R&D → Night Surcharge = Net Fare`.

### 3.3 Unified Station Level, Per-Mode Depots & Schedules
- **Unified Station Level (`Lv 0–8`):** `+16` platform capacity and automatic `+12%` transfer bonus on `2+` line stops. Selecting a station reveals its live **`175m` catchment ring**.
- **Per-Mode Physical Depots (`Lv 1–5`):** Built & moved inside Build mode beside roads (or waterfronts for *Marine Drydock*). Provide fleet bay capacity, `Lv 2+` auto-repair, `Lv 3+` auto-track maintenance, and bulk **`Recall Worn` / `Dispatch All`** controls. Soft bay cap accelerates wear `1.5×` if exceeded.
- **Time-of-Day Schedule Matrix:** 5 presets + 4-period matrix (`Morning`, `Midday`, `Evening`, `Night` at `35% / 65% / 85% / 100%`) + **Night Fare Surcharges** (`Off | +25% | +50% | +75%`).
- **Rolling 5-Min Telemetry:** `30 × 10s` `historyBuckets` power `HistorySparkline` in Stats and Settings (stripped from lean backups).

### 3.4 Active Tools, Staff, Contracts & Onboarding
- **Hold to Boost (`Space`):** Ramps speed, Hub clearing, and fare income up to `+100%+` with a **25% sustain floor** while held.
- **Courier & Golden Drones:** Instant cash bursts or Golden `2×` fare surges.
- **5 Staff Specialists (`Lv 1–5`):** *Marta Vance*, *Kenji Sato*, *Elena Rostova*, *Devon Brooks*, and *Henrik Lind* (*Depot Chief*).
- **Daily Contracts:** 4 deterministic daily goals + **Daily Sweep Bonus (`$3,500 · +4 BP`)**.
- **6-Step Interactive Starter Guide (`OnboardingGuide.tsx`):** Replaces the old 3-step pill; collapsible, auto-advances on first stage upgrade, replayable in Settings & HQ, and permanently hidden after **City Switch** or **Prestige**.

### 3.5 Crisis & Anti-Soft-Lock Guarantees
- Nominal (`0–74%`) → Congested (`75–94%`) → Critical Grace (`95–100%`, `12s` timer) → Active Crisis (fines down to `-$5,000` overdraft floor, local morale erosion, slowdown).
- `$0` Emergency Relief, `$0` Hold to Boost, and `$0` Emergency Tow when `cash <= 0`.

---

## 4. Built-In Cities & Community Maps

Every built-in city has **7 balanced, non-overlapping districts** (`maxArea / minArea <= 2.5×`; 2 starter + 5 adjacent charters priced `$600–$9,500`), deduplicated dashed locked borders, 6 landmarks (`>= 85px` clear of roads), infinite-edge road/river aprons, and an undeletable **International Gateway** rendered cleanly above approach roads:

1. **Vespera Bay** (`3600×2600` Island) — *Intl Airport* (`airport`), wide-body jetliner with forward tangent taxiways, gate pushback, wingtip nav strobes, landing lights & contrails.
2. **Aurelia Crossing** (`3600×2600` Island) — *Cruise Port* (`cruise-port`), animated liner on southern sea edge.
3. **Montclair Basin** (`3600×2600` Island) — *Euro-Rail* (`euro-rail`), glacial horseshoe lake & alpine ridges.
4. **Solara Peninsula** (`3600×2600` Island) — *Intl Airport* (`airport`), volcanic reef headland (`no-elevated` *Suncrest Mesa*).
5. **Valenbrook Valley** (`4400×3200` Landlocked) — *Central Rail* (`euro-rail`), 2 winding rivers seamlessly merging into a central lake (`2.38×` district balance).

**Community Maps:** Designed in standalone **Map Studio** (`map-builder.html`), validated via `scripts/validate-map.ts` + `.github/workflows/validate-community-map.yml`, and auto-bundled from `community-maps/*.json` via Vite `import.meta.glob`.

---

## 5. Multi-City, Gateways, Prestige & Persistence

- **International Gateways (`Lv 1–5`):** Lv 1 (`$2,500`) unlocks switching across all 5 cities + custom maps, drives Population/Tourism growth, and unlocks inter-city cash wires.
- **Whole-Company Prestige:** Requires `3+` cities with `Lv 1+` Gateways plus rider/cash targets. Resets all cities for permanent Blueprints and **`+35%` global fares per Prestige**. Research, unlocked modes, vehicle models/ranks, and Achievements persist forever.
- **Save Schema `v14` (`idle-transit.save.v14`):** Migrates `v1–v13` saves seamlessly; supports lean file export/import (`@capacitor/filesystem` + `@capacitor/share` / Web picker), rolling Auto-Backup (`Off | Daily | Weekly | Monthly`), and optional GitHub Gist sync.
- **Tactile Haptics & PWA Shortcuts:** Native Android builds trigger subtle haptics (`@capacitor/haptics`) on Boost surge, drone collection, station/depot placement, applying build drafts, claims, and prestige; PWA adds manifest long-press shortcuts (`Map Studio`, `Fares`, `Contracts`).

---

## 6. Milestone & Version History

| Version | Highlights |
| --- | --- |
| `v0.1–v0.6` *(legacy v1–v7)* | Core PixiJS v8 engine, road-graph routing, parallel lines, founding screen, 6 consolidated modes, 24 real-world models, International Gateways, Research tree. |
| `v0.7.0` *(legacy v12–v13.1)* | Landlocked *Valenbrook Valley* (`4400×3200`), winding rivers + river ferries, infinite-edge aprons, adjacency district charters, Map Studio River tool, elevation removed. |
| `v0.8.0` | Versioning reset (`package.json` → Android `versionCode`), deterministic APK signing, lean backups/auto-backup/Gist sync, per-mode Depots, 4-period Schedule Matrix + Night Surcharges, 2-row Line cards & 3-tab details, all 5 cities as Map Studio templates. |
| `v0.9.0` | VBZ Zone Tariff & Fare Receipts, `$0.25` fare steps, transparent hidden stats, deduplicated locked borders, modular CSS (`6` files), PR CI checks. |
| `v0.10.0` | IBM Plex typography, Light-Mode WCAG contrast, zero undefined CSS vars gate, Express Skip-Stop (`EXP`), 5-min `HistorySparkline`, Okabe-Ito colorblind palette, Valenbrook `2.38×` balance, Gateway road layering, `175m` catchment ring, `docs/MAP_STYLE_GUIDE.md` + `scripts/validate-map.ts`, Node 24 CI actions. |
| `v0.11.0` | Latin-only IBM Plex (`< 500` APK entries), 6-step Starter Guide (fixed Prestige/City-Switch bug), upgraded airliner & forward taxi physics, `community-maps/` auto-bundling, docs/manual/wiki rewrite, weekly GitHub Maintainer schedule. |
| **`v0.12.0`** | **Aurelia Cruise Port water-only fix + auto-orient guard, clean borderless icon/mipmaps, legacy home-screen & rail mini-cards retired, 47 dead CSS rules pruned, `@capacitor/haptics`, Biome lint + CI, automated GitHub Pages deploy & Dependabot, Vite `manualChunks` & network-first HTML `sw.js`, modular extractions (`gatewayRenderer`, `onboarding`, `contracts`, `migrations`, `mapStyleCheck`), Map Studio Undo/Redo + Live Style Health, dedicated `roadGraph` & `maps-and-backups` test suites.** |
