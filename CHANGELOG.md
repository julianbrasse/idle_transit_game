# Changelog

All notable changes to **Idle Transit** are documented in this file.
This project follows a pre-1.0 semantic versioning cadence while core systems are refined.

## [0.17.0] — 2027-01-02 (Pre-release)

### Added
- **Expanded Shared UI Kit (`src/ui/kit/`):** Added 6 reusable primitives — `<SectionHeader>`, `<KpiGrid>`/`<KpiTile>`, `<PillChoiceGroup>`, `<ConfirmButton>` (2-step arming with `4s` auto-reset), `<KeyValueRow>`, and `<EmptyState>` — and adopted them across `FoundingScreen`, `CityStatsModal`, `CompanyModal`, `CitiesModal`, `ContractsModal`, `OfflineModal`, `StationInspector`, `DepotInspector`, `LineDetailsPanel`, and `LinesModal`.
- **Interactive Dual-Axis Telemetry Charts (`HistorySparkline`):** Upgraded all earnings/ridership charts with `Now · Avg · Peak` legends, dual-axis scale labels (emerald Cash/min left, cyan Riders/min right), subtle gradient area fill, 3 dashed guide lines, pointer/touch crosshair scrubbing with relative time offset readouts, sampling cadence footers (`5m` 10s, `1h` 2m avg, `24h` 1h avg), inline explanations in `CityStatsModal` & `CompanyModal`, and `<EmptyState compact>` while collecting initial samples.

### Changed
- **Interchange Transfer Bonus Tuned (`+15%/lv`):** Unified Station Level interchange transfer bonus increased from `+12%` to a clean **`+15%` Transfer** per level (updated in `StationInspector`, `CityHubModal`, and docs).
- **Streamlined Founding Screen:** Migrated Founding cards, headers, and launch buttons to the shared UI Kit; Scenario cards retain their own locked mode badges.
- Bumped `package.json` version to `0.17.0` and `public/sw.js` cache to `idle-transit-v0-17-0` (keeping `.webmanifest` network-first).

### Removed
- Removed obsolete Starting Transit Mode (`Bus`/`Tram`) and Starting Vehicle Variant pickers from `FoundingScreen`.
- Removed redundant `Pan` buttons from station rows inside `CityHubModal` (keeping `Locate` on Gateways and `Pan` on Districts/Depots) and `CommandConsole` Build → `Stations`.

## [0.16.0] — 2027-01-02 (Pre-release)

### Added
- **Unified Depot Build Tray:** Relocating (`Move`) or building a depot now uses the unified `NetworkEditorTray` (`#editor-depot-panel`) with mode chips (locked during Move), live district validity/cost status, `Clear`, and **`Build Depot ($X)` / `Move Depot ($X)`** confirmation.
- **Mode-Aware `<GatewayIcon />`:** Exported `GatewayIcon` mapping `airport`, `cruise-port`, `euro-rail`/`rail-bridge`, and `highway-bridge` gateways across `StationInspector`, `CitiesModal`, and `CityHubModal`.
- **OD Connectivity Bonus & Multi-City Civic Mastery Perks:** Displayed `+{odConnectivityBonusPct}% Fares` alongside `OD Connected %` and active `Civic Mastery Perks` in `CityStatsModal`, plus per-city Mastery Perk progress/unlocked badges (`GW Lv 1 + 75% OD Connected`) in `CitiesModal`.
- **Prestige Progress Bars & Keep/Reset Pills:** Wired `getCompanyPrestigeStatus` percentages (`Active Gateways`, `Lifetime Riders` + next `+2 BP` milestone, `Lifetime Cash`) and concise Keep vs. Reset summary pills in `ResearchModal`.
- **Quick-Bar Pressure Dots, Lines Sorting & 5s Delete Undo Toast:** Added amber/coral pressure indicator dots on route quick-bar pills for congested or under-scheduled rush lines, compact `Code | Pressure | Income` sorting in `LinesModal`, and a 5-second **Undo** toast (`#toast-undo-btn`) when deleting a station or depot outside Build Mode.

### Changed
- **Flat Station Pricing, Terrain Surcharges & Whole-Dollar Fares:** Switched to flat per-mode station prices (`MODE_STATION_COST`), `+Terrain $X` surcharge display in the Build cost breakdown, `-50%` shared-corridor discount, gentle line/depot scaling, whole-dollar fares across all modes, and clean `5%` authored upgrade constants (`+25% cap · +10% fare`, `+15% speed · -5% dwell`, `+25% clear · +5% xfer`, `Traffic Signals & Calming` `-15%` traffic/rank).
- **Build Tray & Mobile Polish:** Collapsed duplicate Build Tray hints into one concise mode-aware hint, hid `Snap: Road` for non-road modes, and hid the Gazette strip & top route quick-bar on mobile (`<= 768px`) during Build Mode.
- **Telemetry Labels:** Renamed `Projected` → **`Fleet Ceiling`** (`Max active capacity`) and `Actual (15s)` → **`Actual (30s)`** inside `CityStatsModal`.
- Bumped `package.json` version to `0.16.0` and `public/sw.js` cache to `idle-transit-v0-16-0`.

### Removed
- Removed Express Skip-Stop toggle, receipt lines, and copy from UI & docs.
- Removed `#heatmap-toggle-btn`, `showHeatmap` state, hotkey `H`, and floating `.depot-place-banner` (crowd/demand heatmap now activates automatically in Build Mode).

## [0.15.0] — 2027-01-01 (Pre-release)

### Added
- **Unified City Hub (`CityHubModal`, shortcut `U`):** Consolidated city infrastructure (**Surface Priority Lanes**, **International Gateway** with `Locate`, **Core City Operations**), sorted **District Charters** (`Unlocked → Ready-to-Charter → Locked`), and **Stations & Depots** into one tabbed modal with an affordable-upgrade badge on the **City** dock button.
- **Tariff Policy 3-Pill Trade-Off Preview:** Added a live **Yield / Demand / Happiness** summary strip inside **Fares & Finance** powered by `getTariffPolicyEffects`.
- **Multi-Objective Scenario Checklists:** Updated the Console goal bar, Founding screen scenario cards, and Settings & HQ inline progress block to display all scenario objectives with checkmarks and `current / target` counters.
- **Save Slot Overwrite Confirmation Modal:** Added `#overwrite-confirm-modal` comparing the current active slot against the incoming save before applying **File Import**, **Paste JSON**, **Auto-Backup Restore**, or **GitHub Gist Pull**.
- **Staged Depot Placement UX:** Tapping a map site during Depot build/move mode now previews validity, district name, and cost before requiring explicit **Build Depot** / **Move Depot** confirmation (or **Cancel**).

### Changed
- **Dock Updated (`Build | Lines | City | Research | Contracts | Worlds`):** Replaced the Staff button with **City** (`IconCity`) and renamed **Cities** to **Worlds** (`IconGlobe`).
- **Research vs. City Priority Lanes Decoupled:** Renamed `dedicated-lanes` to **Traffic Signals & Calming** (`-12%` ambient traffic/rank; Rank 1 unlocks Tier 3 *Separated Transitway* in City Hub without granting free city lane levels).
- **Starting Cash Rebalanced:** Set `STARTING_CASH_STANDARD = $6,000` and `STARTING_CASH_HARD = $4,000`.
- Bumped `package.json` version to `0.15.0` and `public/sw.js` cache to `idle-transit-v0-15-0`.

### Removed
- Completely removed the legacy Staff system (`DispatchersModal`, `DISPATCHERS`, passive/active crew UI, `lineMgrMult` receipt lines, crew overlay chips, and dead crew CSS).

## [0.14.0] — 2026-12-31 (Pre-release)

### Added
- **Per-Station Passenger OD Flows:** Added functional station roles (`Residential`, `Work`, `Market`, `Historic`, `Central Hub`, `Gateway`), role- and time-of-day-weighted destination queue buckets, live OD flow arcs on the map when inspecting a station, and a compact **Top Destinations** bar panel in `StationInspector`.
- **Multi-Line Interchange Transfers:** Commuters now route across multiple lines via a cached all-pairs next-hop Dijkstra table, alighting mid-trip to switch corridors and earning an interchange bonus on trip completion. Shows a live `Transfers waiting` badge inside `StationInspector`.
- **Automatic Pedestrian Transfer Walkways (`<= 140px`):** Distinct stations within `140px` (such as Ferry piers ↔ Bus/Tram/Metro/Cable/Elevated stops) automatically connect via bidirectional walking links rendered as dashed teal connectors, with clickable **Walk link** chips in `StationInspector` to jump directly across the link.
- **OD Network Telemetry:** Added **OD Connected (`%`)**, **Transfers/min**, and **Avg Trip Hops** KPI cards inside `CityStatsModal` **Network Telemetry**.

### Changed
- Bumped `package.json` version to `0.14.0` and `public/sw.js` cache to `idle-transit-v0-14-0`.
- Synchronized `ManualModal`, `README.md`, `DESIGN.md`, `STYLEGUIDE.md`, and `docs/wiki/` for `v0.14.0`.

## [0.13.0] — 2026-12-31 (Pre-release)

### Added
- **Game Modes & 4 Scenarios:** Added **Standard**, **Hard** (`1.35×` demand, `7s` crisis grace, steeper fines/wear/costs), **Smooth** (zero crises/wear, all modes/vehicles/districts/gateways unlocked, toggleable **Unlimited Cash**), and 4 **Scenario** charters with persistent completion medals.
- **Multi-Slot Saves & Reset City:** Added up to 6 independent save slots (`Load`, `Clone`, `Delete`, `+ New Slot` with Cancel back to active slot), per-city **Reset City** (2-step confirm, preserving Research/Blueprints/Prestige/other cities), and an automatic low-funds blank-city recovery banner.
- **Build View Undo/Redo:** Added 30-step Undo/Redo history (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`) and compact Undo/Redo buttons in the Build tray, plus a beginner hint when starting on a blank city.
- **Tunable Tariff Models & Surface Priority Lanes:** Replaced read-only zone multipliers with a per-city **Tariff Policy** switcher (**Flat** `+5 Happiness`, **Zone** `+20%/+35%/+50%` extra-zone steps, **Distance** `$0.50/$1.00/$1.50` per km) and a city-wide **Surface Priority Lanes** upgrade row (`Lv 0–3`).
- **Multi-Timeframe & Per-Line Sparklines:** Added `5m | 1h | 24h` tabs in Fares & Finance and per-line `5m` trend sparklines inside Line Details → Schedule.

### Fixed
- **Depot banner & toast visibility:** Kept `.depot-place-banner` visible during Build Editor mode and ensured `.toast-banner` always renders above inspectors, depot mode, and Build Editor (`z-index: 32`) so placement errors are never hidden.
- **Blank-city Build target & Starter Guide:** Defaulted `openEditor()` directly to `'new'` when a city has zero lines, updated Starter Guide Step 1 for blank-city founding, scrubbed all legacy zone-brand strings (renamed `.zone-tariff-grid` / `.zone-tariff-pill`), and bumped `sw.js` cache to `idle-transit-v0-13-0`.

### Docs
- Updated `CONTRIBUTING.md` with the 4-stage multi-agent workflow and `npm run lint`, and synchronized `README.md`, `DESIGN.md`, `STYLEGUIDE.md`, `ManualModal`, and `docs/wiki/` for `v0.13.0`.

## [0.12.0] — 2026-12-31 (Pre-release)

### Fixed
- **Aurelia Cruise Port route:** Reversed the cruise edge corridor so ships berth at the port and sail strictly south into open water—never crossing islands or land. Added an auto-orient safety guard in the gateway renderer and a Map Style Guide water-only invariant check.
- **App icon & logo:** Surgically removed the 303-pixel rounded-square corner outline from `icon-512.png`, updated `icon.svg` to a borderless full-bleed dark slate emblem, regenerated all Android adaptive mipmaps (`#0A1320` background), and compressed PNG assets (`icon-512.png` 338 KB → 165 KB, `icon-192.png` 55 KB → 26.5 KB).
- **Map Studio Finish button:** Fixed river polyline drawing not revealing the `Finish` button after 2+ points.

### Removed
- **Legacy home-screen & rail cards removed:** Completely removed Android home screen mini-cards (`Network Pulse`, `Gazette`), bridge plugin code, and the desktop right-rail sparkline panel (and cleaned all related code/docs).
- **Dead CSS pruned:** Removed 47 unused rules/selector groups across 32 legacy classes in `src/styles/modals.css` (2,109 → 1,773 lines).

### Added
- **Android tactile haptics:** Integrated `@capacitor/haptics` for subtle native feedback on Boost surge, drone collection, station/depot placement, applying build drafts, claims, and prestige.
- **Map Studio Undo/Redo & Live Style Health:** Added 40-step Undo/Redo history (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`), live `auditMapStyle` health checklist (balance ratio, overlaps, landmark clearance, car-free roads, bridges, cruise-port water check), and a PR Guide link.
- **Engineering & CI upgrades:** Added **Biome** linting (`npm run lint`) wired into CI, automated **GitHub Pages deployment** workflow (`deploy-pages.yml`), weekly **Dependabot** updates, Vite vendor `manualChunks` splitting (`pixi`, `react-vendor`), and network-first HTML / cache-first asset caching in `sw.js` (`idle-transit-v0-12-0`).
- **Modular architecture & tests:** Extracted `gatewayRenderer.ts`, `onboarding.ts`, `contracts.ts`, `migrations.ts`, and shared `mapStyleCheck.ts`; added dedicated `roadGraph.test.ts` and `maps-and-backups.test.ts` suites.

## [0.11.0] — 2026-12-28 (Pre-release)
- Added 6-step Starter Guide (fixed showing on Prestige/City Switch), upgraded airport airliner & forward-tangent taxiways, latin-only IBM Plex fonts (`< 500` APK entries), `community-maps/` auto-bundling, and full docs/wiki rewrite.

## [0.10.0] — 2026-12-28 (Pre-release)
- Switched typography to IBM Plex Sans & Mono, fixed Light-mode WCAG contrast, added Express Skip-Stop (`EXP`), 5-minute Sparklines, Okabe-Ito colorblind-safe palette, rebuilt Valenbrook Valley (`2.38×`), `175m` catchment ring, and `docs/MAP_STYLE_GUIDE.md`.

## [0.9.0] — 2026-12-27 (Pre-release)
- Unified station levels, refined Multi-Zone fare transparency & whole-number/quarter rounding, and shipped visual/brand polish across all 5 cities.

## [0.8.0] — 2026-12-25 (Pre-release)
- Re-versioned to honest pre-1.0 cadence, added per-mode depots, schedule matrices, lean portable backups, and Map Studio city templates.

## [0.7.0] — 2026-12-25 (Pre-release)
- Added Valenbrook Valley landlocked map with rivers & lake ferries, standalone Map Studio, offline vault cap in Research, and local notifications.
