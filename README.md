# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.10.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads** — no interstitials, banners, rewarded videos, or tracking SDKs.
- **Zero IAP / premium currencies** — one transparent operating currency per city plus earned Blueprints.
- **Zero artificial wait timers & zero cash upkeep taxes** — upgrades, repairs, and route changes apply immediately with `$0` passive maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (expandable from `2h` up to **Unlimited** via Research) and never charge fines, drop Happiness, or break down vehicles offline.

---

## Features (v0.10.0 Pre-release)

- **IBM Plex Brand Typography & Accessible Light/Dark Themes:** Bundled 100% offline **`IBM Plex Sans Variable`** + **`IBM Plex Mono`** (Web, PWA, APK, Map Studio, and PixiJS canvas), WCAG-legible light-mode amber/gold/coral overrides, **zero undefined CSS variables** (enforced in tests & CI), and an optional **Okabe-Ito colorblind-safe 12-color transit line palette**.
- **Express Skip-Stop, Live Wear Telemetry & 5-Minute Sparkline:** Toggle **Express Skip-Stop** on multi-stop lines (`+35%` speed, `+20%` fare receipt bonus, serves Hub/Gateway/Terminus/Interchanges). View live **`%/min` wear rate & reasons**, **`Est. $/m`** fare stepper previews, **5-minute rolling `$/m` + `riders/m` sparklines**, translucent **175m station catchment rings**, and **Recall Worn / Dispatch All** depot quick actions.
- **VBZ Zone Tariff, `$0.25` Fare Rounding & Live Receipts:** Multi-district lines charge higher zone passes (`1Z 1.00×`, `2Z 1.35×`, `3Z 1.75×`, `4+Z 2.15×`, plus `+0.35×` Gateway Hub bonus) with `$0.25` steps below `$10` (Elevated Rail default `$10`) and expandable **Fare Receipts**.
- **Unified UI Kit & 100% Kit Modals:** Every modal (`Lines`, `Research`, `Contracts`, `Staff`, `Cities`, `Gazette`, `Offline`, `City Status`, `Settings & HQ`) and every upgrade row (incl. International Gateways & Depots) shares identical reusable `src/ui/kit/` anatomy. Fixed schedule matrix styling, opaque floating inspectors, 2×2 Depot stat grid, and unclipped mobile CTAs.
- **Clean Gateway Aprons & Balanced Valenbrook Valley:** Gateways & landmarks render **on top of** roads so approach roads cleanly meet airport aprons, cruise quays, and rail concourses. All 5 built-in cities now sit **`<= 2.5×` district area ratio** with deduplicated dashed borders and zoom-compensated labels.
- **Community Map Style Guide & Automated PR Validator:** Standardized cartography rules in **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** plus **`scripts/validate-map.ts`** and **`.github/workflows/validate-community-map.yml`** checking PRs into `community-maps/*.json`.
- **Reliable In-Place Android Updates & Node 24 CI:** Signed deterministically with `android/community-debug.keystore` (`0.10.0` / `versionCode 1000`), built on GitHub Actions using Node 24 action versions (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `action-gh-release@v3`, `setup-java@v5`).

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
npm run dev       # Start Vite dev server (game + /map-builder.html)
npm run typecheck # Run TypeScript check
npm test          # Run Vitest simulation suite
npm run build     # Build multi-page bundle into dist/
```

### Android APK
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

### Tech Stack
- **UI:** React 19, TypeScript 5.7, unified reusable component kit (`src/ui/kit/`), Lucide icons
- **Map & Rendering:** PixiJS v8 (WebGL2) with zero-`arc()` vector cartography & living commuter agents
- **Map Studio:** Standalone multi-page editor (`map-builder.html`) sharing design tokens & UI kit
- **Mobile & Testing:** Capacitor 7 Android, Vite 6, Vitest 3, PWA Service Worker (`public/sw.js`)

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Deep dives on economy math, all 24 vehicles, all 5 cities, and Map Studio modding.
- **[DESIGN.md](./DESIGN.md)** & **[STYLEGUIDE.md](./STYLEGUIDE.md)** — Architecture and visual design system specs.
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Submit bug reports, balance tweaks, PRs, or share custom `.idletransit-map.json` creations!
- **Community Sharing:** Export maps from **Map Studio** and share them in [GitHub Discussions](https://github.com/julianbrasse/idle_transit_game/discussions) or via the Custom Map issue template.

---

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*. You are free to use, study, share, and modify this project under the terms of GPL-3.0, keeping derivative works open source.
