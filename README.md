# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, European Multi-Zone Passes, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.15.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.15.0` Pre-release)

- **Unified City Hub (`U`) & Worlds Dock:** Streamlined 6-button dock (`Build | Lines | City | Research | Contracts | Worlds`). The **City Hub** consolidates **Surface Priority Lanes**, **International Gateway**, **Core City Operations**, sorted **District Charters**, and all **Stations & Depots** in one place with live affordable upgrade badges.
- **Traffic Signals & Calming vs. Surface Priority Lanes:** Research `dedicated-lanes` is now **Traffic Signals & Calming** (`-12%` road traffic per rank; Rank 1 unlocks Tier 3 *Separated Transitway* in City Hub). Starting budgets are tuned to **`$6,000` Standard / `$4,000` Hard**.
- **Tariff Policy Trade-Offs, Multi-Objective Scenarios & Save Safety:** **Fares & Finance** now shows a crisp 3-pill **Yield / Demand / Happiness** preview per Tariff model. Scenarios track multi-objective checklists across the console, Founding screen, and Settings. Restoring saves via File Import, Paste JSON, Auto-Backup, or GitHub Gist now opens an explicit **Overwrite Confirmation** comparison dialog.
- **Staged Depot Placement:** Tapping a roadside or shoreline site previews validity, district name, and cost with explicit **Build Depot** / **Move Depot** confirmation before spending cash.
- **Previous Highlights (`v0.14.0`):** Per-station **OD Flows**, **Multi-Line Interchange Transfers**, automatic **Pedestrian Transfer Walkways (`<= 140px`)**, and OD telemetry (`OD Connected %`, `Transfers/min`, `Avg Trip Hops`).
- **Previous Highlights (`v0.13.0`):** Game Modes (**Standard**, **Hard**, **Smooth** w/ Unlimited Cash toggle), 4 **Scenarios**, **6 Save Slots**, **Reset City**, **30-step Build Editor Undo/Redo**, tunable **Flat / Zone / Distance Tariff Policy**, and multi-timeframe (`5m | 1h | 24h`) sparklines.

---

## Controls

| Action | Mobile | Desktop |
| --- | --- | --- |
| Pan / Zoom | Drag / Pinch | Drag / Scroll / `WASD` or Arrows / `+` `-` (works while paused) |
| Hold to Boost | Press & hold **Hold to Boost** bar | Hold **`Space`** |
| Pause / Resume | Tap Pause in header | `P` |
| Plan & Build Editor | Tap **Build** | `E` |
| City Hub | Tap **City** | `U` |
| Field Manual | Tap `?` in header | `?` |
| Close / Cancel | Tap X / Cancel | `Esc` |
| Build Undo / Redo | Tap Undo / Redo in Build | `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` (`Ctrl+Y`) |

---

## Local Development

```bash
npm install
npm run dev          # Start Vite dev server (game + /map-builder.html)
npm run typecheck    # Run TypeScript check
npm run lint         # Run Biome linter across src/ & scripts/
npm test             # Run Vitest simulation, map & CSS variable suite
npm run build        # Build multi-page bundle into dist/
npm run validate:map # Bundle scripts/validate-map.ts
```

### Android APK
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.15.0` → `1500`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)**, **[STYLEGUIDE.md](./STYLEGUIDE.md)** & **[CHANGELOG.md](./CHANGELOG.md)** — Current `v0.15.0` architecture, visual design system, and release notes.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
