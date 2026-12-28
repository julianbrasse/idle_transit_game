# Idle Transit

An offline-first, **zero-dark-patterns** idle public transit tycoon built with React, TypeScript, and PixiJS v8 — inspired by *Mini Metro*, *Egg, Inc.*, *Idle Miner Tycoon*, *Idle Flight Manager*, *Cookie Clicker*, *Cities: Skylines*, *VBZ Zurich*, and the open-source spirit of *Mindustry*.

**[Play Live on GitHub Pages](https://julianbrasse.github.io/idle_transit_game/)** | **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** | **[Download Android APK](https://github.com/julianbrasse/idle_transit_game/releases/latest)** | **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** | **[Discussions](https://github.com/julianbrasse/idle_transit_game/discussions)** | **[Issues](https://github.com/julianbrasse/idle_transit_game/issues)**

![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)
![Version](https://img.shields.io/badge/Pre--release-v0.11.0-22D3EE.svg)

---

## Zero-Dark-Patterns Charter

- **100% offline-capable PWA & Android APK** — installs and runs locally with zero server dependency after initial load.
- **Zero ads & zero IAP** — no interstitials, banners, rewarded videos, premium currencies, or tracking SDKs.
- **Zero artificial wait timers & `$0` passive upkeep** — upgrades, repairs, and route edits apply immediately with zero recurring cash maintenance drain.
- **Zero offline punishment** — offline earnings use monotonic UTC timestamps (`2h → 6h → 12h → 24h → Unlimited` via Research) and never charge fines, lower Happiness, or break down vehicles offline.

---

## Highlights (`v0.11.0` Pre-release)

- **Android Home Screen Widgets, PWA Shortcuts & Desktop Live Sparkline:** Native Android `Network Pulse` (cash, `$/s`, happiness, live Offline Vault status, contracts) and `Gazette` widgets synced via `WidgetBridgePlugin`, PWA long-press shortcuts (`Map Studio`, `Fares`, `Contracts`), and a compact clickable 5-minute **Live Sparkline Mini-Widget** on desktop.
- **6-Step Interactive Starter Guide:** Replaces the tiny 3-step pill with a collapsible, step-by-step **Starter Guide** (with quick-jump buttons & **Replay Starter Guide** in Settings). Never re-appears on **City Switch** or **Prestige**.
- **Lean Latin-Only IBM Plex Bundle (`< 500` APK Entries):** Bundles only `latin` (+ essential symbol/arrow) subsets of **`IBM Plex Sans Variable`** and **`IBM Plex Mono`**, dropping `.woff2` files from `35 → 6` and keeping the signed APK attachable and lean.
- **Upgraded Commercial Airliner & Forward Taxi Physics:** Detailed wide-body jetliner (livery cheatline, swept wings, winglets, turbofan nacelles, landing lights, nav strobes, climb-out contrails) with continuous tangent-following curved taxiways and realistic gate pushback.
- **VBZ Zone Tariff, Express Skip-Stop & 5-Min Telemetry:** Multi-district passes (`1Z 1.00×` → `4+Z 2.15×`, `+0.35×` Gateway, `1.20×` Express), `$0.25` fare steps below `$10` (Elevated Rail `$10`), expandable **Fare Receipts**, per-mode `Est. $/m`, wear rate (`%/min`), **Okabe-Ito colorblind-safe palette**, and translucent `175m` station catchment rings.
- **5 Infinite-Edge Cities + Auto-Bundled Community Maps:** *Vespera Bay*, *Aurelia Crossing*, *Montclair Basin*, *Solara Peninsula*, and `4400×3200` landlocked *Valenbrook Valley* (`<= 2.5×` district balance). Validated `.json` PRs merged into `community-maps/` auto-bundle into the game via Vite `import.meta.glob`.
- **Clean Docs & Automated CI:** Fully rewritten `DESIGN.md`, `STYLEGUIDE.md`, `README.md`, `CONTRIBUTING.md`, Wiki, and in-game Field Manual matching `v0.11.0`, plus **zero undefined CSS variables** and **zero `g.arc()`** gates in Vitest & GitHub Actions.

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
npm test             # Run Vitest simulation & CSS variable suite
npm run build        # Build multi-page bundle into dist/
npm run validate:map # Bundle scripts/validate-map.ts
```

### Android APK
Signed deterministically with `android/community-debug.keystore` (`versionName` & `versionCode` parsed from `package.json`, e.g. `0.11.0` → `1100`):
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

---

## Documentation & Community

- **[Wiki](https://github.com/julianbrasse/idle_transit_game/wiki)** — Economy formulas, all 24 vehicles, all 5 cities, and modding guide.
- **[DESIGN.md](./DESIGN.md)** & **[STYLEGUIDE.md](./STYLEGUIDE.md)** — Current `v0.11.0` architecture & visual design system.
- **[docs/MAP_STYLE_GUIDE.md](./docs/MAP_STYLE_GUIDE.md)** & **[community-maps/](./community-maps/)** — Submit custom maps via automated PR validation!
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Bug reports, balance PRs, and project rules.

## License

Licensed under the **[GNU General Public License v3.0 (GPL-3.0)](./LICENSE)** — inspired by *Mindustry*.
