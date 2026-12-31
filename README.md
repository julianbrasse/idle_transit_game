# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, European Multi-Zone Passes, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.14.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.14.0` Pre-release)

- **Per-Station Passenger OD Flows:** Every station carries a functional **Role** (`Residential`, `Work`, `Market`, `Historic`, `Central Hub`, or `Gateway`) with role- and time-of-day-weighted destination demand. Selecting a station reveals its **Top Destinations** bar breakdown and live OD flow arcs on the map, while **City Status** tracks **OD Connected (`%`)**, **Transfers/min**, and **Avg Trip Hops**.
- **Multi-Line Interchange Transfers:** Commuters dynamically route across multiple lines — alighting mid-trip to switch corridors and earning an interchange bonus on trip completion (`Transfers waiting` badge shown live in the Station Inspector).
- **Automatic Pedestrian Transfer Walkways (`<= 140px`):** Nearby stations (such as **Ferry piers ↔ Bus/Tram/Metro/Cable/Elevated stops**) link automatically via dashed teal walking paths without merging stations, with clickable **Walk link** chips in the Station Inspector to jump directly across the transfer.
- **Previous Highlights (`v0.13.0`):** Game Modes (**Standard**, **Hard**, **Smooth** w/ Unlimited Cash toggle), 4 **Scenarios** with Charter Ribbons, **6 Save Slots**, **Reset City** + blank-city recovery banner, **30-step Build Editor Undo/Redo**, tunable **Flat / Zone / Distance Tariff Policy**, city-wide **Surface Priority Lanes** (`Lv 0–3`), multi-timeframe (`5m | 1h | 24h`) & per-line sparklines, and updated Starter Guide Step 1.
- **Previous Highlights (`v0.12.0`):** Water-only Aurelia Cruise Port corridor with auto-orient guard, borderless icon & Android mipmaps, `@capacitor/haptics`, Biome linting, GitHub Pages CI deploy, network-first HTML `sw.js` (`idle-transit-v0-14-0`), and Map Studio Undo/Redo + Live Style Health.
- **Express Skip-Stop & 5 Infinite-Edge Cities:** `1.20×` Express Skip-Stop, `$0.25` fare steps below `$10`, **Fare Receipts**, **Okabe-Ito colorblind-safe palette**, `175m` catchment rings, and auto-bundled `community-maps/*.json`.

---

## Controls

| Action | Mobile | Desktop |
| --- | --- | --- |
| Pan / Zoom | Drag / Pinch | Drag / Scroll / `WASD` or Arrows / `+` `-` (works while paused) |
| Hold to Boost | Press & hold **Hold to Boost** bar | Hold **`Space`** |
| Pause / Resume | Tap Pause in header | `P` |
| Plan & Build Editor | Tap **Build** | `E` |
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
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.14.0` → `1400`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)**, **[STYLEGUIDE.md](./STYLEGUIDE.md)** & **[CHANGELOG.md](./CHANGELOG.md)** — Current `v0.14.0` architecture, visual design system, and release notes.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
