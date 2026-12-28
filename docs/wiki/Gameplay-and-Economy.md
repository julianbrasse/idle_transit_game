# Gameplay & Economy

## 1. Compounding City Upgrades (3-Stage Bottleneck)

Every city balances three coupled throughput rates (`riders/min`):

1. **Platforms (`concourseLevel`):** **`+25%` station queue capacity** and **`+8%` ticket fare yield** per level.
2. **Speed (`fleetLevel`):** Compounding **`×1.12` fleet speed** and **`-5%` station dwell time** per level (capped at `-40%`).
3. **Hub (`hubLevel`):** **`+30%` Central Hub clearing rate** and **`+5%` transfer bonus** per level on `2+` line stops.

The tightest stage is highlighted automatically as the **Bottleneck** in the Command Console.

## 2. Unified Station Level (`Lv 0–8`)

Separate Platform Boost and Interchange Level are merged into one **Station Level** (`Lv 0–8`):
- **`+16` platform capacity** per level.
- Automatic **`+12%` transfer bonus** per level whenever **2 or more lines** serve the station (plus `+5%` per City Hub level).

## 3. Dynamic Infrastructure & Shared Priority Lanes

- **Distance-Based Corridor Pricing:** New and moved corridors scale with route length multiplied by each mode's infrastructure rate per `100px`.
- **Shared-Corridor Discount (`-45%`):** Overlapping an existing same-mode line's corridor (within `36px`) grants up to a **`45%` discount** on track construction.
- **Shared Priority Lanes (Bus & Tram):** Upgrading Priority Lanes on any surface line upgrades `city.sharedLaneLevel` across **all Bus & Tram lines** in the city:
  - `0` **Mixed Traffic** (`0%` delay cut)
  - `1` **Painted Transit Lane** (`-35%`)
  - `2` **Signal Priority** (`-70%`)
  - `3` **Separated Transitway** (`-100%` traffic-immune; requires **Dedicated Transitways** Research)
- **Flat Vehicle Pricing & Dynamic Switching:** Buying vehicles uses their **flat unit price** (no escalating cost curve). Switching a line's vehicle model charges `75%` of the positive unit price delta across its fleet (`$0` for equal/cheaper). Converting a line's mode charges the base + infrastructure + fleet delta.

## 4. Physical Off-Road Depots & Time-of-Day Schedule Matrix

Idle Transit charges **`$0` passive cash upkeep** — fleet logistics revolve around physical map planning and scheduling:

- **Physical Fleet Depots (`Lv 1–5`):** Build, move, rename, and upgrade Depots directly on the map inside unlocked districts. Depots must sit on **open solid land strictly off roads, bridges, rivers, and lakes** (real-time cyan/red placement ghost).
  - Starter *Central Depot* (`Lv 1`) provides **6 citywide fleet bays** (`+2` per level + **+2** per *Fleet Dispatch Slots* Research).
  - **Lv 2+ Depots** automatically repair stalled vehicles over time (`0` cash cost), and **Lv 3+** enables automatic track maintenance.
  - **Fleet Quick Actions:** Trigger bulk **Recall Worn** and **Dispatch All** straight from the **Depot Inspector** to manage fleet condition with one tap.
- **Express Skip-Stop (`EXP`):** Toggle **Express** mode on any line with **3+ stops** to skip local non-interchange stops at **`+35%` speed** and **`+20%` ticket fare (`1.20×`)**, shown cleanly in the **Fare Receipt** and live map line badge.
- **Time-of-Day Schedule Matrix (per line):** Choose from **5 presets** (*Balanced*, *Commuter Peak*, *Night Owl*, *Midday Express*, *Off-Peak Eco*) or dial individual frequencies across 4 periods (**Morning**, **Midday**, **Evening**, **Night**). Each line displays its live rolling **`$/m`** earnings readout plus estimated wear rate (`%/min`).

## 5. Adjacency District Charters

Outer districts expand outward organically from unlocked areas via **adjacency charters** (`adjacentDistrictIds`). The **District Charter Card** highlights adjacent districts ready to unlock and displays any terrain restrictions (`car-free`, `alpine-steep`, `no-metro`, `no-elevated`).

## 6. VBZ Zone Tariff, Fare Receipts, Network Telemetry & Offline Progress

- **VBZ Zone Tariff (Zurich-inspired):** Lines serving multiple districts automatically scale ticket yield (`1Z 1.00×`, `2Z 1.35×`, `3Z 1.75×`, `4+Z 2.15×`), plus **`+0.35×`** when serving an **International Gateway Hub** and **`1.20×`** in **Express** mode.
- **Clean `$0.25` Fare Steps & Receipts:** Mode base fares step in crisp **`$0.25` increments below `$10`** and whole dollars `>= $10` (Elevated Rail starts at `$10`). Tap the **Fare Receipt** pill inside **Line Details** or any row inside **Fares & Finance** to inspect the exact breakdown (`Base → Zone Pass → Express → Global Mults → Line Manager → Rapid R&D → Night Surcharge = Net Fare`).
- **5-Minute Earnings Sparklines & Transparent Telemetry:** **Fares & Finance** and **Settings & HQ** display a rolling **5-minute (`30 × 10s`)** cash/rider **History Sparkline**, plus per-mode **`Est. $/m`** projections. **Commuter Happiness** displays exact live simulation metrics: **Boarding rate (`/s`)**, **Stop Dwell (`s`)**, **Traffic Relief (`%`)**, and **Walk Catchment (`175m` base, visually highlighted when selecting a station)**.
- Non-Hub stops pay fares immediately on alighting; Central Hub fares escrow into `hubPendingCash` and clear through the Hub gates.
- **Per-Mode Ticket Pricing & Accessibility:** Tune ticket prices per mode with demand elasticity and live Happiness impact hints (`+10` free / `+5` affordable / `-6` higher / `-12` premium). Toggle the **Okabe-Ito colorblind-safe transit palette** (`CB Palette`) inside **Settings & HQ → Preferences**.
- **Hold-to-Boost:** Holding Boost (or **`Space`**) ramps smoothly up to **`+100%`** base (higher with *Dispatch Overdrive*), boosting speed, Hub clearing, and fare income; sustains a **25% floor** when energy depletes.
- **Offline Progress & Pause-Safe Planning:** Monotonic UTC timestamps guard offline earnings (`2h → 6h → 12h → 24h → Unlimited` via *Offline Vault Cap* Research). Zero offline losses or upkeep. Pan, zoom, and draft/drag-connect routes freely even while **Paused**.

## 7. Staff, Gateways, Daily Contracts & Company Prestige

- **5 Staff Specialists:** *Marta Vance*, *Kenji Sato*, *Elena Rostova*, *Devon Brooks*, and **Henrik Lind (*Depot Chief*, instant fleet-wide repair)** — assignable and promotable `Lv 1–5`.
- **International Gateways:** Upgrading to Lv 1 (`$2,500`) unlocks switching across all 5 built-in cities + custom maps and enables cash wires (`$3,000`–`$250,000` cap).
- **Daily Contracts:** 4 deterministic daily objectives (`Easy`, `Standard`, `Hard`, `Major`) + **Daily Sweep Bonus (`$3,500 · +4 BP`)**.
- **Whole-Company Prestige:** Requires 3+ cities with active Gateways (`Lv >= 1`) plus lifetime rider/cash thresholds; resets all cities for permanent Blueprints and **`+35%` global fares per Prestige**.

## 8. Widgets, PWA Shortcuts & 6-Step Starter Guide

- **6-Step Interactive Starter Guide:** Guides new players across the 3-stage pipeline, Hold to Boost/Drones, live Build Editor, Lines/Express/Schedules, Depots/VBZ Fares, and Districts/Research/Gateways. Collapsible to a compact pill, never re-appears after **City Switch** or **Prestige**, and replayable anytime via **Settings & HQ → Starter Guide**.
- **Android Home Screen Widgets:** Install **Idle Transit · Network Pulse** (city, happiness, cash, `$/s`, live Offline Vault status, daily contracts) and **Idle Transit · Gazette** (latest headline & contract summary), synced locally via `SharedPreferences`.
- **PWA Shortcuts & Desktop Live Sparkline:** Long-press the installed app icon for quick jumps (`Map Studio`, `Fares`, `Contracts`). On desktop (`>= 900px`), a clickable **5-Min Live Sparkline Mini-Widget** sits directly inside the right rail.
