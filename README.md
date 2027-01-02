# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, European Multi-Zone Passes, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.16.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.16.0` Pre-release)

- **Flat Per-Mode Station Pricing, Terrain & `-50%` Shared Infra:** Stations use flat per-mode prices (Bus `$300` → Elevated `$1,300`), corridors add terrain surcharges with a **`-50%` shared-corridor discount** and gentle line/depot scaling, and fares use **whole dollars** with clean **`5%` steps** (`+25% cap · +10% fare`, `+15% speed · -5% dwell`, `+25% clear · +5% xfer`).
- **Unified Depot Build Tray & Mobile Build Polish:** Build and Move depots now live directly inside the unified Build Editor tray (floating banner removed). Duplicate tray hints are collapsed into one mode-aware hint, `Snap: Road` hides for non-road modes, the heatmap runs automatically inside Build Mode, and mobile (`<= 768px`) hides the Gazette strip & quick-bar while building.
- **OD Connectivity Bonus & Multi-City Civic Mastery Perks:** Higher `OD Connected %` grants up to **`+30%` bonus fares**, and reaching **GW Lv 1 + 75% OD Connected** in any built-in city unlocks its permanent network-wide **Civic Mastery Perk** (tracked in **Worlds** and **City Status**).
- **HUD Telemetry, Sorting & Delete Undo:** Renamed `Projected` → **`Fleet Ceiling`** and `Actual (15s)` → **`Actual (30s)`**, added **Prestige progress bars** (`Active Gateways`, `Lifetime Riders`, `Lifetime Cash`), **mode-aware Gateway icons**, **Quick-Bar pressure dots**, **Lines sorting** (`Code | Pressure | Income`), and a **5-second Undo toast** for station/depot demolition.
- **Previous Highlights (`v0.15.0`):** Unified **City Hub (`U`)**, **Traffic Signals & Calming** vs. **Surface Priority Lanes**, Tariff Policy 3-pill trade-off preview, multi-objective Scenario checklists, Save Slot Overwrite Confirmation modal.
- **Previous Highlights (`v0.14.0`):** Per-station **OD Flows**, **Multi-Line Interchange Transfers**, automatic **Pedestrian Transfer Walkways (`<= 140px`)**, and OD telemetry (`OD Connected %`, `Transfers/min`, `Avg Trip Hops`).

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
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.16.0` → `1600`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)**, **[STYLEGUIDE.md](./STYLEGUIDE.md)** & **[CHANGELOG.md](./CHANGELOG.md)** — Current `v0.16.0` architecture, visual design system, and release notes.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
