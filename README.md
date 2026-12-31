# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, *VBZ Zurich*, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.12.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.12.0` Pre-release)

- **Aurelia Cruise Port Water-Only Route & Safety Guard:** Fixed the reversed sea corridor so cruise ships sail strictly south into open water (never crossing islands/land), protected by an auto-orient guard in `gatewayRenderer.ts` and automated invariant tests.
- **Clean Borderless Icon, Haptics & Leaner Bundle:** Removed the rounded-square corner outline from `icon-512.png` / `icon.svg` and regenerated all Android mipmaps (`icon-512.png` `338 KB → 165 KB`), retired legacy home-screen & rail mini-card add-ons, pruned 47 unused CSS rules, added `@capacitor/haptics` tactile feedback on Android, and split Vite vendor chunks (`pixi`, `react-vendor`).
- **Map Studio Undo/Redo & Live Style Health:** Added 40-step Undo/Redo history (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`), a live `auditMapStyle` health checklist (balance ratio, overlaps, landmark clearance, car-free roads, bridges, cruise-port water check), river `Finish` button fix, and a Community Map PR Guide link.
- **Modular Architecture & Automated CI/CD:** Extracted `gatewayRenderer.ts`, `onboarding.ts`, `contracts.ts`, `migrations.ts`, and shared `mapStyleCheck.ts`; added **Biome** linting (`npm run lint`), automated **GitHub Pages deployment** (`deploy-pages.yml`), weekly **Dependabot** updates, network-first HTML service worker (`idle-transit-v0-12-0`), and dedicated `roadGraph` + `maps-and-backups` test suites.
- **6-Step Interactive Starter Guide & Lean Latin-Only IBM Plex:** Collapsible step-by-step onboarding (never re-appears on City Switch or Prestige) and latin-only `IBM Plex Sans Variable` + `IBM Plex Mono` (`< 500` APK entries).
- **VBZ Zone Tariff, Express Skip-Stop & 5 Infinite-Edge Cities:** Multi-district passes (`1Z 1.00×` → `4+Z 2.15×`, `+0.35×` Gateway, `1.20×` Express), `$0.25` fare steps below `$10`, **Fare Receipts**, **Okabe-Ito colorblind-safe palette**, `175m` catchment rings, and auto-bundled `community-maps/*.json`.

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
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.12.0` → `1200`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)**, **[STYLEGUIDE.md](./STYLEGUIDE.md)** & **[CHANGELOG.md](./CHANGELOG.md)** — Current `v0.12.0` architecture, visual design system, and release notes.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
