# Gameplay & Economy

## 1. Compounding City Upgrades (3-Stage Bottleneck)

Every city balances three coupled throughput rates (`riders/min`):

1. **Platforms (`concourseLevel`):** **`+25%` station queue capacity** and **`+10%` ticket fare yield** per level.
2. **Speed (`fleetLevel`):** Compounding **`×1.15` fleet speed (`+15%/lv`)** and **`-5%` station dwell time** per level (capped at `-40%`).
3. **Hub (`hubLevel`):** **`+25%` Central Hub clearing rate** and **`+5%` transfer bonus** per level on `2+` line stops.

The tightest stage is highlighted automatically as the **Bottleneck** in the Command Console.

## 2. Unified Station Level (`Lv 0–8`)

Separate Platform Boost and Interchange Level are merged into one **Station Level** (`Lv 0–8`):
- **`+16` platform capacity** per level.
- Automatic **`+15%` transfer bonus** per level whenever **2 or more lines** serve the station (plus `+5%` per City Hub level).

## 3. Dynamic Infrastructure & Shared Priority Lanes

- **Flat Station & Distance-Based Corridor Pricing:** Stations charge flat per-mode prices (`MODE_STATION_COST`, Bus `$300` → Elevated `$1,300`). New and moved corridors scale with route length multiplied by each mode's infrastructure rate per `100px` plus terrain surcharges (`+Terrain $X`).
- **Shared-Corridor Discount (`-50%`):** Overlapping an existing same-mode line's corridor (within `36px`) grants up to a **`50%` discount** on track construction, with gentle scaling on additional lines and depots.
- **City-Wide Surface Priority Lanes (Bus & Tram):** Upgrade `city.sharedLaneLevel` inside **City Hub → Infrastructure** across **all Bus & Tram lines** in the city:
  - `0` **Mixed Traffic** (`0%` delay cut)
  - `1` **Painted Transit Lane** (`-35%`)
  - `2` **Signal Priority** (`-70%`)
  - `3` **Separated Transitway** (`-100%` traffic-immune; requires **Traffic Signals & Calming** Rank 1 in Research)
- **Flat Vehicle Pricing & Dynamic Switching:** Buying vehicles uses their **flat unit price** (no escalating cost curve). Switching a line's vehicle model charges `75%` of the positive unit price delta across its fleet (`$0` for equal/cheaper). Converting a line's mode charges the base + infrastructure + fleet delta.

## 4. Physical Off-Road Depots & Time-of-Day Schedule Matrix

Idle Transit charges **`$0` passive cash upkeep** — fleet logistics revolve around physical map planning and scheduling:

- **Physical Fleet Depots (`Lv 1–5`) & Unified Build Tray:** Build, move, rename, and upgrade Depots directly inside the unified Build Editor tray (`#editor-depot-panel`) with mode chips (locked when moving), live district validity and cost status, `Clear`, and **`Build Depot ($X)` / `Move Depot ($X)`** confirmation.
  - New cities start completely blank with **4 baseline fleet bays** (`+2` per *Fleet Dispatch Slots* Research); building your first **Depot (`Lv 1`)** adds dedicated bays (`+2` per level).
  - **Lv 2+ Depots** automatically repair stalled vehicles over time (`0` cash cost), and **Lv 3+** enables automatic track maintenance.
  - **Fleet Quick Actions:** Trigger bulk **Recall Worn** and **Dispatch All** from the desktop **Build → `+ Depot`** panel to manage fleet condition with one tap.
- **Automatic Build Heatmap & Delete Undo:** The live crowd & demand heatmap turns on automatically inside Build Mode (no manual toggle button). Mobile (`<= 768px`) hides the Gazette strip & top quick-bar while editing. Deleting a station or depot outside Build Mode displays a **5-second Undo toast** (`#toast-undo-btn`).
- **Time-of-Day Schedule Matrix & Sorting:** Choose from **5 presets** (*Balanced*, *Commuter Peak*, *Night Owl*, *All-Out*, *Saver*) or dial individual frequencies across 4 periods (**Morning**, **Midday**, **Evening**, **Night**). Quick-bar pills display subtle amber/coral pressure dots for congested or under-scheduled rush lines, and **Lines** supports sorting by **`Code | Pressure | Income`**.

## 5. Adjacency District Charters

Outer districts expand outward organically from unlocked areas via **adjacency charters** (`adjacentDistrictIds`). The **District Charter Card** highlights adjacent districts ready to unlock and displays any terrain restrictions (`car-free`, `alpine-steep`, `no-metro`, `no-elevated`).

## 6. Zone Tariff Models, Fare Receipts, Network Telemetry & Offline Progress

- **Switchable Tariff Policy (per city):** Choose your fare model inside **Fares & Finance** with a live **3-pill Yield / Demand / Happiness** trade-off strip:
  - **Flat:** Flat per-mode fares across all districts and route lengths; grants a **`+5 Happiness`** simplicity bonus.
  - **Zone (Multi-Zone Passes):** Tunable extra-zone step (**`+20%` | `+35%` | `+50%`** per extra district crossed), plus **`+0.35×`** when serving an **International Gateway Hub**.
  - **Distance:** Tunable per-kilometer rate (**`$0.50/km` | `$1.00/km` | `$1.50/km`**, `1,000px = 1.0 km`).
- **Whole-Dollar Fares, `OD` Bonus & Receipts:** All mode base fares use clean **whole-dollar steps**. Connecting `50%–100%` of origin-destination stop pairs adds up to **`+30%` bonus fares** directly in your ticket multipliers. Tap the **Fare Receipt** pill inside **Line Details** or any row inside **Fares & Finance** to inspect the exact breakdown (`Base → Zone/Distance Pass → Global Mults (incl. OD Bonus) → Rapid R&D → Night Surcharge = Net Fare`).
- **Interactive Dual-Axis Telemetry & Transparent Stats:** **Fares & Finance** compares **`Actual (30s)`** real fares collected against **`Fleet Ceiling`** (max active capacity) and displays switchable **`5m | 1h | 24h`** interactive dual-axis charts (**Cash/min** emerald left scale vs. **Riders/min** cyan right scale, `Now · Avg · Peak` legends, hover/tap crosshair scrubbing, and sampling cadence footers), plus compact per-line **`5m`** trends inside **Line Details → Schedule**. **Commuter Happiness** displays **Boarding rate (`/s`)**, **Stop Dwell (`s`)**, **Traffic Relief (`%`)**, **Walk Catchment (`175m` base)**, **`OD Connected %` (+ fare bonus chip)**, and unlocked **Civic Mastery Perks**.
- Non-Hub stops pay fares immediately on alighting; Central Hub fares escrow into `hubPendingCash` and clear through the Hub gates.
- **Per-Mode Ticket Pricing & Accessibility:** Tune ticket prices per mode with demand elasticity and live Happiness impact hints (`+10` free / `+5` affordable / `-6` higher / `-12` premium). Toggle the **Okabe-Ito colorblind-safe transit palette** (`CB Palette`) inside **Settings & HQ → Preferences**.
- **Hold-to-Boost:** Holding Boost (or **`Space`**) ramps smoothly up to **`+100%`** base (higher with *Dispatch Overdrive*), boosting speed, Hub clearing, and fare income; sustains a **25% floor** when energy depletes.
- **Offline Progress & Pause-Safe Planning:** Monotonic UTC timestamps guard offline earnings (`2h → 6h → 12h → 24h → Unlimited` via *Offline Vault Cap* Research). Zero offline losses or upkeep. Pan, zoom, and draft/drag-connect routes freely even while **Paused**.

## 7. City Hub, Gateways, Daily Contracts & Company Prestige

- **Unified City Hub (`U`):** One tabbed dialog for **Infrastructure** (Surface Priority Lanes, International Gateway with `Locate`, Core City Operations), sorted **District Charters** (`Pan`), and **Stations & Depots** (`Pan` on Depots). Redundant station `Pan` buttons are removed in `v0.17.0`.
- **International Gateways:** Upgrading to Lv 1 (`$2,500`) unlocks switching across all 5 built-in cities + custom maps in **Worlds** and enables cash wires (`$3,000`–`$250,000` cap).
- **Daily Contracts:** 4 deterministic daily objectives (`Easy`, `Standard`, `Hard`, `Major`) + **Daily Sweep Bonus (`$3,500 · +4 BP`)**.
- **Multi-City Civic Mastery Perks & Whole-Company Prestige:** Reach **GW Lv 1 + 75% OD Connected** in any built-in city to unlock its permanent network-wide **Civic Mastery Perk** (tracked in **Worlds** and **City Status**). **Research → Prestige** features progress bars for **Active Gateways**, **Lifetime Riders** (plus next `+2 BP` milestone), and **Lifetime Cash**, with Keep vs. Reset summary pills; resetting all cities grants permanent Blueprints and **`+35%` global fares per Prestige**.

## 8. Game Modes, Multi-Objective Scenarios, Save Safety & Starter Guide

- **4 Game Modes & 4 Scenarios:** Start a company in **Standard** (`$6,000` start), **Hard** (`$4,000` start, `1.35×` demand, `7s` crisis grace, steeper fines/wear/costs), **Smooth** (zero crises/wear, all 6 modes + 24 vehicles + districts + gateways Lv 1 unlocked, toggleable **Unlimited Cash**), or **Scenario** (4 multi-objective challenge charters awarding permanent Charter Ribbons).
- **6 Save Slots, Overwrite Confirmation & Reset City:** Manage up to 6 independent save slots (`Load`, `Clone`, `Delete`, `+ New Slot`) inside **Settings & HQ**. Restoring saves from File Import, Paste JSON, Auto-Backup Snapshot, or GitHub Gist Pull always shows a side-by-side **Overwrite Confirmation** dialog first. **Reset City** resets only that city to blank while keeping Research, Blueprints, modes, vehicles, Achievements, Prestige & other cities.
- **Build View Undo/Redo:** Every Build draft mutation pushes onto a 30-step Undo/Redo stack (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`) with compact tray buttons and unified Depot Build Tray controls.
- **6-Step Interactive Starter Guide:** Step 1 guides blank-city founding (open **Build**, preview & confirm a **Depot**, place **2–3 stops** connected to Central Hub, deploy your first vehicle), followed by Hold to Boost/Drones, live Build Editor, Lines/Schedules/Pressure dots, Depots/Zone Fares, and City Hub/Research/Worlds. Collapsible, hidden after **City Switch** or **Prestige**, and replayable anytime via **Settings & HQ → Starter Guide**.
- **Android Tactile Haptics & PWA Shortcuts:** Native Android builds trigger subtle haptics (`@capacitor/haptics`) on Boost surge, drone collection, station/depot placement, applying build drafts, claims, and prestige. Long-press the installed PWA icon for quick jumps (`Map Studio`, `Fares`, `Contracts`).

## 9. Passenger OD Flows, Multi-Line Transfers & Pedestrian Walkways (`v0.14.0`)

- **Station Roles & Time-of-Day OD Demand:** Every station is assigned a functional role (**Residential**, **Work**, **Market**, **Historic**, **Central Hub**, or **Gateway**). Commuters pick specific destination stations weighted by role affinity and time-of-day rush phase, queuing in per-destination buckets.
- **Multi-Line Interchange Transfers:** Riders follow cached shortest-path routes across your transit graph, alighting mid-trip to transfer between lines and earning an interchange bonus on trip completion. Active transfer queues appear as a **`Transfers waiting`** badge inside the **Station Inspector**.
- **Automatic Pedestrian Transfer Walkways (`<= 140px`):** Any two distinct stations placed within **`140px`** (for example, a **Ferry Pier** beside a **Bus**, **Tram**, **Metro**, **Cable Car**, or **Elevated Rail** stop) automatically connect via dashed teal walking paths without merging stations. Tap a **`Walk link`** chip inside the **Station Inspector** to jump straight to the linked stop.
- **Top Destinations, Flow Arcs & OD Telemetry:** Selecting a station shows its **Role badge**, **Top Destinations** bar breakdown, and live **OD flow arcs** on the map. **City Status → Network Telemetry** reports **OD Connected (`%`)**, **Transfers/min**, and **Avg Trip Hops**.
