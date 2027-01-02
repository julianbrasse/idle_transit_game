# Idle Transit — Style Guide (`v0.17.0`)

**Idle Transit** pairs two crisp cartographic control themes — **Midnight Metro Control** (default dark) and **Swiss Transit Atlas** (light) — deliberately rejecting default Material You / M3 app chrome, emojis, pastel bento boxes, decorative thick left borders, and CDN fonts.

---

## 1. Typography (100% Offline, Latin-Only Subset)

- **Bundled Locally (`src/styles/fonts.css` + `src/main.tsx`):** Only `latin` (+ essential symbol/arrow) `.woff2` subsets are bundled (`6` font files total, keeping the Android APK comfortably under `500` zip entries).
- **UI & Signage (`--font-sans`):** `'IBM Plex Sans Variable'` (weights `100–700`, tight `-0.015em` titles, `0.08em` uppercase micro-labels).
- **Numeric Telemetry (`--font-mono`):** `'IBM Plex Mono'` (`400/500/600/700`) with `font-variant-numeric: tabular-nums` enforced on **every** live counter (cash, `$/s`, `riders/min`, fare receipts, cooldowns, sparklines).
- **Strict Type Scale (`src/styles/tokens.css`):** `--text-xs: 11px` floor, `--text-sm: 12px`, `--text-md: 13px`, `--text-lg: 15px`, `--text-xl: 18px`.
- **Spacing Scale:** `--sp-1: 4px` through `--sp-6: 24px`.

---

## 2. Color Tokens & Accessible Contrast

### 2.1 Dark Theme — *Midnight Metro Control* (Default)
| Token | Hex | Usage |
| --- | --- | --- |
| `--bg-ocean` | `#070E18` | Viewport canvas & water floor |
| `--surface-console` | `#0B131F` | Command console & modal base |
| `--surface-card` | `#111C2D` | Opaque cards, floating inspectors & Starter Guide |
| `--surface-card-hi` | `#17253B` | Active/pressed controls & hover states |
| `--border-steel` | `#24364F` | Primary crisp `1px` specular hardware edge |
| `--text-primary` | `#E6EEF7` | Primary labels & counters |
| `--text-secondary` | `#8EA4C0` | Supporting telemetry & captions |
| `--text-muted` | `#5F7592` | Units & inactive tags |

### 2.2 Light Theme — *Swiss Transit Atlas*
- High-contrast alabaster terrain (`#ECF0F4`), calm steel-blue waterways (`#BDD4E7`), botanical parks (`#C7E0D0`), crisp light-paper console (`#F2F5F9`), and dark ink (`#0F1D2E`).
- **WCAG Signal Overrides (`[data-theme='light']`):** `--signal-gold`/`--signal-amber: #B45309`, `--signal-coral: #E11D48`, `--signal-teal: #0F766E`, `--signal-sky: #0369A1`, `--signal-emerald: #047857`, `--text-muted: #58708A`.
- **Light-Mode Gateway Labels:** `#92400E` amber / `#047857` emerald with light `#F8FAFC` stroke in PixiJS.

### 2.3 Unified 12-Color Line Palette & Colorblind Mode
- `TRANSIT_COLORS` (`src/sim/catalog.ts`) is the single palette shared across Founding, Company Livery (`6×2` grid on mobile), Line Creation, and Line Details.
- Optional **Okabe-Ito colorblind-safe 12-color palette** (`CB Palette` toggle in Settings & HQ) applies live across map corridors, badges, and swatch pickers.

---

## 3. UI Component Kit & Modular CSS

- **Zero undefined CSS variables:** Verified automatically in both Vitest (`src/sim/engine.test.ts`) and GitHub Actions CI (`.github/workflows/ci.yml`).
- **Modular Stylesheets (`src/styles/`):** `tokens.css` → `kit.css` → `fonts.css` → `app.css` (`base.css`, `topbar.css`, `inspectors.css`, `console.css`, `modals.css`, `editor.css`) — pruned of dead legacy classes.
- **Shared Primitives (`src/ui/kit/`):** `<Modal>`, `<Card>`, `<UpgradeRow>` (single-line `Lv x/y` badge + explicit `Current → Next` delta), `<Button>` (`primary | accent | surface | danger`), `<IconButton>`, `<Badge>`, `<SegmentedTabs>`, `<ColorSwatchPicker>`, `<StatBar>`, `<Stack>`, `<Cluster>`, `<SectionHeader>`, `<KpiGrid>`/`<KpiTile>`, `<PillChoiceGroup>`, `<ConfirmButton>` (2-step armed danger action with `4s` auto-reset), `<KeyValueRow>`, and `<EmptyState>`.
- **Interactive Dual-Axis Telemetry (`src/ui/HistorySparkline.tsx`):** Dual-series `Now · Avg · Peak` legends (emerald Cash/min left axis, cyan Riders/min right axis), unique gradient area fill, 3 dashed guide lines, pointer/touch crosshair scrubbing with relative time offset readout, sampling cadence footer (`5m` 10s, `1h` 2m avg, `24h` 1h avg), and `<EmptyState compact>` when collecting initial samples.
- **Zero thick decorative `border-left` stripes** — use crisp `1px` hairlines, border tints, and semantic badges.
- **Icons & App Icon:** `lucide-react` crisp stroke SVGs (zero emojis anywhere in UI strings) + borderless full-bleed dark slate tram-hub emblem (`public/icon.svg`, `192px`, `512px`, adaptive Android mipmaps on `#0A1320`).

---

## 4. Layout & Cartographic Standards

- **Mobile Portrait (`390×844`):** Compact single-row TopBar (`32px` uniform controls), tappable Gazette ticker, live PixiJS map (`~58%`), slim 3-stage upgrade row, Hold to Boost bar, and 6-button dock (`Build | Lines | City | Research | Contracts | Worlds`).
- **Desktop (`>= 900px`):** Interactive world fills left `~68–72%`; `360px` right rail shows **City Pulse**, `Space` keycap badge on Boost, and City Depots overview when `+ Depot` is active.
- **PixiJS v8 Rules:** **Zero `Graphics.arc()` calls** in `src/render/` (use `circle()`, `roundRect()`, `poly()`). Gateways & landmarks always render on top of roads/bridges (extracted in `src/render/gatewayRenderer.ts`). Automatic pedestrian transfer walkways (`<= 140px`) render as dashed teal connectors (`#5EEAD4` dark / `#0F766E` light), and selected stations display live OD flow arcs matching their **Top Destinations** bar breakdown (`StatBar` + theme tokens, zero thick `border-left` stripes).
- **Map Style Rules:** Standardized in **[`docs/MAP_STYLE_GUIDE.md`](./docs/MAP_STYLE_GUIDE.md)** and checked live in Map Studio and PR CI via `src/sim/mapStyleCheck.ts` / `scripts/validate-map.ts`.

---

## 5. Audio (Sparse & Event-Only)

Pure Web Audio API cues fired only on discrete events (place station, upgrade, boost start, drone collect, rate-limited crisis alert `>= 20s`, UI clicks). Zero ambient beds or tick-spam; persisted Mute toggle inside Settings & HQ.
