# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, European Multi-Zone Passes, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.13.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.13.0` Pre-release)

- **Game Modes, 4 Handcrafted Scenarios & Multi-Slot Saves:** Choose **Standard**, **Hard** (`1.35×` demand, `7s` grace, steeper fines/wear/costs), **Smooth** (zero crises/wear, all 6 modes/24 vehicles/districts/gateways unlocked, toggleable **Unlimited Cash**), or 4 **Scenarios** with permanent Charter Ribbons. Manage up to **6 independent save slots** (`Load`, `Clone`, `Delete`, `+ New Slot`) and use **Reset City** without losing Research, Blueprints, or other cities.
- **Blank-City Start & Build View Undo/Redo:** Start each city fresh, with a clear Build tray hint, always-visible Depot placement banner and error toasts, and **30-step Build Editor Undo/Redo** (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`).
- **Tunable Tariff Models, Surface Priority Lanes & Multi-Timeframe Sparklines:** Switch per city between **Flat** (`+5 Happiness`), **Zone** (Multi-Zone Passes with `+20% / +35% / +50%` extra-zone steps + `+0.35×` Gateway), and **Distance** (`$0.50 / $1.00 / $1.50` per km); upgrade city-wide **Surface Priority Lanes** (`Lv 0–3`); and inspect **`5m | 1h | 24h` history sparklines** plus per-line trends inside Line Details → Schedule.
- **Previous Highlights (`v0.12.0`):** Water-only Aurelia Cruise Port corridor with auto-orient guard, borderless icon & Android mipmaps, `@capacitor/haptics`, Biome linting, GitHub Pages CI deploy, network-first HTML `sw.js` (`idle-transit-v0-13-0`), and Map Studio Undo/Redo + Live Style Health.
- **6-Step Interactive Starter Guide & Lean Latin-Only IBM Plex:** Updated Step 1 for blank-city founding (Depot → 2–3 stops → first vehicle), collapsible & replayable, with latin-only `IBM Plex Sans Variable` + `IBM Plex Mono`.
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
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.13.0` → `1300`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)**, **[STYLEGUIDE.md](./STYLEGUIDE.md)** & **[CHANGELOG.md](./CHANGELOG.md)** — Current `v0.13.0` architecture, visual design system, and release notes.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
