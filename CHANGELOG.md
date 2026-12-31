# Changelog

All notable changes to **Idle Transit** are documented in this file.
This project follows a pre-1.0 semantic versioning cadence while core systems are refined.

## [0.12.0] — 2026-12-31 (Pre-release)

### Fixed
- **Aurelia Cruise Port route:** Reversed the cruise edge corridor so ships berth at the port and sail strictly south into open water—never crossing islands or land. Added an auto-orient safety guard in the gateway renderer and a Map Style Guide water-only invariant check.
- **App icon & logo:** Surgically removed the 303-pixel rounded-square corner outline from `icon-512.png`, updated `icon.svg` to a borderless full-bleed dark slate emblem, regenerated all Android adaptive mipmaps (`#0A1320` background), and compressed PNG assets (`icon-512.png` 338 KB → 165 KB, `icon-192.png` 55 KB → 26.5 KB).
- **Map Studio Finish button:** Fixed river polyline drawing not revealing the `Finish` button after 2+ points.

### Removed
- **Widgets removed:** Completely removed Android home screen widgets (`Network Pulse`, `Gazette`), `WidgetBridgePlugin`, `src/sim/widgets.ts`, and the desktop right-rail sparkline mini-widget (and cleaned all related code/docs).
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
- Unified station levels, refined VBZ zone fare transparency & whole-number/quarter rounding, and shipped visual/brand polish across all 5 cities.

## [0.8.0] — 2026-12-25 (Pre-release)
- Re-versioned to honest pre-1.0 cadence, added per-mode depots, schedule matrices, lean portable backups, and Map Studio city templates.

## [0.7.0] — 2026-12-25 (Pre-release)
- Added Valenbrook Valley landlocked map with rivers & lake ferries, standalone Map Studio, offline vault cap in Research, and local notifications.
