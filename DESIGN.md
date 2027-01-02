# Idle Transit — Game Design Document (`v0.16.0` Pre-release)

> **Single source of truth.** Previous per-release patch logs (`v1–v10`) have been consolidated into this accurate `v0.16.0` specification, with a concise milestone history table at the bottom.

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

| Mode | Station Cost | Infra / `100px` | Research Unlock | Default Fare | Traffic Rule |
| --- | ---: | ---: | --- | ---: | --- |
| **Bus** | `$300` | `$40` | Starter | **`$4`** | Road graph · Shared Priority Lanes |
| **Tram** | `$450` | `$95` | `1 BP + $1,000` | **`$5`** | Road graph · Shared Priority Lanes |
| **Ferry** | `$600` | `$55` | `2 BP + $2,000` | **`$6`** | Coasts, lakes & winding rivers (free) |
| **Cable Car** | `$750` | `$135` | `2 BP + $2,500` | **`$7`** | Direct aerial span (free) |
| **Metro** | `$1,100` | `$260` | `4 BP + $5,000` | **`$8`** | Underground tunnel (free) |
| **Elevated Rail** | `$1,300` | `$200` | `6 BP + $10,000` | **`$10`** | Viaduct express (free) |

- Each mode ships **4 real-world vehicle models** (2 starter unlocked, 2 unlocked with Blueprints + Cash), permanently upgradable `Mk I–VI`.
- **Flat Station & Vehicle Pricing:** Stations charge flat per-mode prices (`MODE_STATION_COST`), and units deploy at their listed flat cost (no escalating curve). Switching a line's vehicle model charges `75%` of any positive unit price delta across its fleet (`$0` if equal/cheaper).
- **Terrain Surcharges & Shared-Corridor Discount (`-50%`):** Corridors include terrain surcharges shown in the Build cost breakdown (`+Terrain $X`), while overlapping same-mode corridors (within `36px`) discount track construction up to **`50%`**. Gentle scaling applies to additional lines and depots.

---

## 3. Core Gameplay Systems

### 3.1 Three-Stage Throughput Pipeline (Clean `5%` Authored Steps)
- **Platforms (`concourseLevel`):** `+25%` station queue capacity & `+10%` fare yield per level.
- **Speed (`fleetLevel`):** Compounding `×1.15` fleet speed (`+15%/lv`) & `-5%` station dwell time per level (capped `-40%`).
- **Hub (`hubLevel`):** `+25%` Central Hub clearing rate & `+5%` transfer bonus per level on `2+` line stops.

### 3.2 Zone Tariff Models, Whole-Dollar Fares & Live Fare Receipts
- Whole-dollar fares across all modes (`MODE_FARE_PRESETS`) for crisp mental math.
- Per-city tunable tariff models in **Fares & Finance**:
  - **Flat:** Uniform mode fares across districts/lengths; grants **`+5 Happiness`** simplicity bonus.
  - **Zone (Multi-Zone Passes):** Tunable extra-zone step (`+20% | +35% | +50%` per extra district), plus **`+0.35×`** for an active International Gateway.
  - **Distance:** Tunable distance rate (`$0.50 | $1.00 | $1.50` per km, `1,000px = 1 km`).
- **OD Connectivity Bonus:** Connecting `50%–100%` of origin-destination stop pairs adds up to **`+30%` bonus fares** directly in ticket multipliers.
- Expandable **Fare Receipts** break down `Base → Zone/Distance Pass → Global Mults (incl. OD Bonus) → Rapid R&D → Night Surcharge = Net Fare`.
- **Fares & Finance** compares **`Actual (30s)`** real fares collected against **`Fleet Ceiling`** (max active capacity).
- A live **3-pill Trade-Off Preview** (**Yield**, **Demand**, **Happiness**) summarizes the exact impact of the selected Tariff Policy (`getTariffPolicyEffects`).

### 3.3 Unified City Hub, Unified Depot Build Tray, Priority Lanes & Schedules
- **Unified City Hub (`CityHubModal.tsx`, shortcut `U`):** Centralizes **Infrastructure** (`Surface Priority Lanes`, `International Gateway`, `Platforms / Fleet Speed / Hub Clearing`), sorted **Districts** (`Unlocked → Ready-to-Charter → Locked`), and **Stations & Depots** in one modal accessible from the `City` dock button (with an affordable-upgrade badge).
- **Unified Depot Build Tray:** Building or relocating (`Move`) a depot opens the unified `NetworkEditorTray` (`#editor-depot-panel`) with mode chips (locked when moving), live district validity/cost status, `Clear`, and **`Build Depot ($X)` / `Move Depot ($X)`** confirmation (replacing the legacy floating banner).
- **Build Mode UX & Automatic Heatmap:** One concise mode-aware hint per mode; `Snap: Road` appears only for Bus/Tram; live crowd/demand heatmap turns on automatically during Build Mode (no manual toggle button); mobile (`<= 768px`) hides the Gazette strip and top route quick-bar while editing. Deleting a station or depot outside Build Mode offers a **5-second Undo toast**.
- **Unified Station Level (`Lv 0–8`):** `+16` platform capacity and automatic `+12%` transfer bonus on `2+` line stops. Selecting a station reveals its live **`175m` catchment ring**.
- **City-Wide Surface Priority Lanes (`Lv 0–3`):** Upgraded inside **City Hub → Infrastructure** (`Mixed → Painted -35% → Signals -70% → Transitway 100% immune`). Tier 3 requires Rank 1 of **Traffic Signals & Calming** (`dedicated-lanes`, `-15%` road traffic/rank) in Research.
- **Per-Mode Physical Depots (`Lv 1–5`):** Provide fleet bay capacity, `Lv 2+` auto-repair, `Lv 3+` auto-track maintenance, and bulk **`Recall Worn` / `Dispatch All`** controls. Soft bay cap accelerates wear `1.5×` if exceeded.
- **Time-of-Day Schedule Matrix & Sorting:** 5 presets + 4-period matrix (`Morning`, `Midday`, `Evening`, `Night` at `35% / 65% / 85% / 100%`) + **Night Fare Surcharges** (`Off | +25% | +50% | +75%`). Top route quick-bar pills display subtle amber/coral pressure dots when congested or under-scheduled for rush hour, and `LinesModal` adds **`Code | Pressure | Income`** sorting.
- **Multi-Timeframe Telemetry:** `5m` (`30 × 10s`), `1h`, and `24h` city sparklines plus per-line `5m` `historyBuckets` inside Line Details → Schedule (stripped from lean backups).

### 3.4 Game Modes, Multi-Objective Scenarios, Save Slots & Onboarding
- **4 Game Modes:** **Standard** (`$6,000` start), **Hard** (`$4,000` start, `1.35×` demand, `7s` crisis grace, `1.75×` fines, `1.4×` wear, `1.25×` costs), **Smooth** (zero crises/wear, all 6 modes/24 vehicles/districts/gateways Lv 1 unlocked, toggleable **Unlimited Cash**), and **Scenario** (4 handcrafted multi-objective challenge charters with persistent Charter Ribbons).
- **Multi-Slot Saves, Overwrite Confirmation & Reset City:** Up to **6 independent save slots** (`Load`, `Clone`, `Delete`, `+ New Slot`) with a global profile tracking completed scenarios. Restoring via File Import, Paste JSON, Auto-Backup Snapshot, or GitHub Gist Pull opens an explicit **Overwrite Confirmation** comparison modal (`#overwrite-confirm-modal`). **Reset City** resets only the selected city to blank while keeping Research, Blueprints, modes, vehicles, Achievements, Prestige, and other cities.
- **Build View Undo/Redo:** 30-step undo/redo stack (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`) with gesture coalescing and always-visible depot banner/toast feedback.
- **Hold to Boost (`Space`):** Ramps speed, Hub clearing, and fare income up to `+100%+` with a **25% sustain floor** while held.
- **Courier & Golden Drones:** Instant cash bursts or Golden `2×` fare surges.
- **Daily Contracts:** 4 deterministic daily goals + **Daily Sweep Bonus (`$3,500 · +4 BP`)**.
- **6-Step Interactive Starter Guide (`OnboardingGuide.tsx`):** Step 1 guides blank-city founding (Depot preview/confirm → 2–3 stops → first vehicle); collapsible, replayable in Settings & HQ, and hidden after **City Switch** or **Prestige**.

### 3.5 Crisis & Anti-Soft-Lock Guarantees
- Nominal (`0–74%`) → Congested (`75–94%`) → Critical Grace (`95–100%`, `12s` Standard / `7s` Hard) → Active Crisis (fines down to `-$5,000` overdraft floor, local morale erosion, slowdown).
- `$0` Emergency Relief, `$0` Hold to Boost, `$0` Emergency Tow when `cash <= 0`, and automatic low-funds **Blank-City Recovery Banner** with `Reset City`.

### 3.6 Passenger OD Flows, Multi-Line Transfers & Pedestrian Walkways (`v0.14.0`)
- **Station Roles & Time-of-Day Demand:** Each station holds a functional `StationRole` (`residential`, `work`, `market`, `historic`, `hub`, or `gateway`) driving per-destination queue buckets weighted by role affinity and current rush phase.
- **Multi-Line Interchange Transfers:** Commuters compute shortest-path next hops across active lines and alighting transfers mid-trip to switch lines, earning an interchange bonus on trip completion.
- **Automatic Pedestrian Transfer Walkways (`<= 140px`):** Distinct stations within `140px` automatically form bidirectional walking links (e.g., Ferry pier ↔ Bus/Tram/Metro/Cable/Elevated stop) without merging stations, rendered as dashed teal connectors with clickable **Walk link** chips in the Station Inspector.
- **OD Telemetry & Flow Arcs:** Selecting a station displays its **Role badge**, **Top Destinations** bar breakdown, `Transfers waiting` badge, and live OD flow arcs on the map. **City Status → Network Telemetry** reports **OD Connected (`%`)**, **Transfers/min**, and **Avg Trip Hops**.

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

- **International Gateways (`Lv 1–5`):** Lv 1 (`$2,500`) unlocks switching across all 5 cities + custom maps, drives Population/Tourism growth, and unlocks inter-city cash wires. Mode-aware `<GatewayIcon />` matches each city's `airport`, `cruise-port`, `euro-rail`, or `highway-bridge` gateway.
- **Multi-City Civic Mastery Perks (`CITY_MASTERY_PERKS`):** Reaching **GW Lv 1 + 75% OD Connected** in any built-in city unlocks its permanent company-wide perk (e.g. *Harbor Express*, *Lagoon Heritage*, *Alpine Engineering*, *Sunbelt Metro*, *Continental Rail*), shown in **Worlds** and **City Status**.
- **Whole-Company Prestige:** Requires `3+` cities with `Lv 1+` Gateways plus rider/cash targets. **Research → Prestige** displays progress bars (`Active Gateways`, `Lifetime Riders` + next `+2 BP` milestone, `Lifetime Cash`) and Keep vs. Reset summary pills. Resets all cities for permanent Blueprints and **`+35%` global fares per Prestige**. Research, unlocked modes, vehicle models/ranks, and Achievements persist forever.
- **Save Schema `v14` (`idle-transit.save.v14`):** Migrates `v1–v13` saves seamlessly; supports lean file export/import (`@capacitor/filesystem` + `@capacitor/share` / Web picker), rolling Auto-Backup (`Off | Daily | Weekly | Monthly`), and optional GitHub Gist sync.
- **Tactile Haptics & PWA Shortcuts:** Native Android builds trigger subtle haptics (`@capacitor/haptics`) on Boost surge, drone collection, station/depot placement, applying build drafts, claims, and prestige; PWA adds manifest long-press shortcuts (`Map Studio`, `Fares`, `Contracts`).

---

## 6. Milestone & Version History

| Version | Highlights |
| --- | --- |
| `v0.1–v0.6` *(legacy v1–v7)* | Core PixiJS v8 engine, road-graph routing, parallel lines, founding screen, 6 consolidated modes, 24 real-world models, International Gateways, Research tree. |
| `v0.7.0` *(legacy v12–v13.1)* | Landlocked *Valenbrook Valley* (`4400×3200`), winding rivers + river ferries, infinite-edge aprons, adjacency district charters, Map Studio River tool, elevation removed. |
| `v0.8.0` | Versioning reset (`package.json` → Android `versionCode`), deterministic APK signing, lean backups/auto-backup/Gist sync, per-mode Depots, 4-period Schedule Matrix + Night Surcharges, 2-row Line cards & 3-tab details, all 5 cities as Map Studio templates. |
| `v0.9.0` | Multi-Zone Tariff & Fare Receipts, `$0.25` fare steps, transparent hidden stats, deduplicated locked borders, modular CSS (`6` files), PR CI checks. |
| `v0.10.0` | IBM Plex typography, Light-Mode WCAG contrast, zero undefined CSS vars gate, Express Skip-Stop (`EXP`), 5-min `HistorySparkline`, Okabe-Ito colorblind palette, Valenbrook `2.38×` balance, Gateway road layering, `175m` catchment ring, `docs/MAP_STYLE_GUIDE.md` + `scripts/validate-map.ts`, Node 24 CI actions. |
| `v0.11.0` | Latin-only IBM Plex (`< 500` APK entries), 6-step Starter Guide (fixed Prestige/City-Switch bug), upgraded airliner & forward taxi physics, `community-maps/` auto-bundling, docs/manual/wiki rewrite, weekly GitHub Maintainer schedule. |
| `v0.12.0` | Aurelia Cruise Port water-only fix + auto-orient guard, clean borderless icon/mipmaps, legacy home-screen & rail mini-cards retired, 47 dead CSS rules pruned, `@capacitor/haptics`, Biome lint + CI, automated GitHub Pages deploy & Dependabot, Vite `manualChunks` & network-first HTML `sw.js`, modular extractions, Map Studio Undo/Redo + Live Style Health, dedicated `roadGraph` & `maps-and-backups` test suites. |
| `v0.13.0` | Game Modes (Standard, Hard, Smooth w/ Unlimited Cash toggle), 4 Scenarios w/ Charter Ribbons, 6 Save Slots (`Load/Clone/Delete/+New`), Reset City + blank-city recovery banner, Build View 30-step Undo/Redo, always-visible Depot banner & toasts, tunable Flat/Zone/Distance Tariff Policy, city-wide Surface Priority Lanes (`Lv 0–3`), multi-timeframe (`5m/1h/24h`) & per-line sparklines, updated Starter Guide Step 1, 4-stage multi-agent workflow documented. |
| `v0.14.0` | Per-Station Passenger OD Flows (6 station roles, time-of-day demand buckets, Top Destinations inspector & live flow arcs), Multi-Line Interchange Transfers (mid-trip line switching with interchange bonus & Transfers Waiting badge), Automatic Pedestrian Transfer Walkways (`<= 140px`, dashed teal connectors & clickable Walk link chips), and City Status OD Telemetry (`OD Connected %`, `Transfers/min`, `Avg Trip Hops`). |
| `v0.15.0` | Streamlined core loop with unified `CityHubModal` (`U`) & `Worlds` dock (`Build \| Lines \| City \| Research \| Contracts \| Worlds`), decoupled Research `Traffic Signals & Calming` from city `Surface Priority Lanes`, tuned starting cash (`$6,000` Standard / `$4,000` Hard), Tariff Policy 3-pill Yield/Demand/Happiness preview, multi-objective Scenario checklists, Save Slot Overwrite Confirmation modal, and staged Depot placement preview/confirm UX. |
| **`v0.16.0`** | **Flat per-mode station pricing (`MODE_STATION_COST`), terrain surcharges & `-50%` shared-corridor discount, gentle line/depot scaling, whole-dollar fares & clean `5%` core upgrade constants (`+25% cap / +10% fare`, `+15% speed / -5% dwell`, `+25% clear / +5% xfer`), `dedicated-lanes` `-15%` Traffic/rank, Express Skip-Stop & manual heatmap toggle retired (auto-heatmap in Build Mode), unified Depot Build Tray, mobile Build Mode space saving, mode-aware `GatewayIcon`, `Fleet Ceiling` vs `Actual (30s)`, OD Connectivity Bonus (up to `+30%` fares), Multi-City Civic Mastery Perks, Prestige progress bars, quick-bar pressure dots, Lines sorting (`Code \| Pressure \| Income`), and 5s Delete Undo toast.** |
