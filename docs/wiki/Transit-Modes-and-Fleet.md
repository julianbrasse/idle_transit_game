# Transit Modes & Fleet

Idle Transit features **6 grounded transit modes** and **24 real-world vehicle models** (`v0.11.0`). Both **Research Tree → Modes & Fleet** and **Lines → Fleet** share the unified **`VehicleModelCard`** showing `Mk I–VI` progress, exact stat deltas, flat unit cost, unlock/equip actions, and switch delta pricing. Locked modes stay collapsed by default in Research.

## Transit Modes

| Mode | Infra / `100px` | Research Unlock | Default Fare | Fare Steps (`$0.25` `< $10`) | Routing & Traffic |
| --- | ---: | --- | ---: | --- | --- |
| **Bus** | `$40` | Starter | **`$3.75`** | `$0, 1.50, 2.25, 3, 3.75, 4.50, 5.50, 6.50` | Road graph (Shared Priority Lanes) |
| **Tram** | `$75` | `1 BP + $1,000` | **`$5`** | `$0, 2, 2.75, 3.50, 4.25, 5, 6, 7` | Road graph (Shared Priority Lanes) |
| **Ferry** | `$45` | `2 BP + $2,000` | **`$6.50`** | `$0, 2.50, 3.50, 4.50, 5.50, 6.50, 7.50, 9` | Ocean coasts, lakes & winding rivers (free) |
| **Cable Car** | `$95` | `2 BP + $2,500` | **`$7`** | `$0, 3, 4, 5, 6, 7, 8.50, 10` | Direct aerial span (traffic-immune) |
| **Metro** | `$185` | `4 BP + $5,000` | **`$7.50`** | `$0, 3.50, 4.50, 5.50, 6.50, 7.50, 9, 11` | Direct underground tunnel (traffic-immune) |
| **Elevated Rail** | `$140` | `6 BP + $10,000` | **`$10`** | `$0, 4.50, 6, 7.50, 9, 10, 12, 14` | Curved viaduct express (traffic-immune) |

> **Zero passive upkeep:** Operating vehicles never drains recurring cash maintenance taxes.

## Fleet Pricing & Flow

- **Flat Vehicle Pricing:** Every vehicle unit deploys at its flat listed cost (no escalating price curve per unit bought), bounded by your city's **physical Depot bay capacity** and per-line caps.
- **Express Skip-Stop (`EXP`):** Toggle inside **Lines → Route** on any `3+` stop line to skip non-interchange stops at **`+35%` speed** and **`+20%` ticket fare (`1.20×`)**.
- **River & Lake Ferries:** Ferry docks snap to **ocean coasts, lake shorelines, and riverbanks**. Ferries follow winding river channels and transition seamlessly across river mouths into connected lakes.
- **Dynamic Switch Pricing:** Equipping a pricier vehicle model on an existing line charges `75%` of the price delta × number of units on that line; switching to an equal or cheaper model is **Free**.
- **Equal Headway Distribution:** Buying multiple units automatically spaces them evenly along the route, and terminus turnaround keeps vehicles moving continuously.
- **Colorblind-Safe Line Palette:** Toggle the **Okabe-Ito 12-color palette** (`CB Palette`) inside **Settings & HQ → Preferences**.

## Research Tree Branches

- **Operations & Engineering:** *Deep Platforms*, *Signal Priority*, *Traffic Signals & Calming* (`-12%` road traffic/rank; Rank 1 unlocks Tier 3 *Separated Transitway* in City Hub), *Contactless Gates*, *Fleet Dispatch Slots* (`+2` bays/depot/lv), *Dispatch Overdrive*, *Seamless Transfers*, *Express Viaducts*, *Night-Shift Operations*, *High-Density Interiors*, and ***Offline Vault Cap*** (`2h → 6h → 12h → 24h → Unlimited`).
- **Civic & Global Network:** *Civic Charter*, *Airspace Radar*, *Tourism Promotion*, *Inter-City Clearing*, and *Company Prestige Yield*.

Every upgrade across Research, Vehicle `Mk` ranks, Station Level, International Gateways, and physical Depots uses one consistent `<UpgradeRow>` layout displaying single-line level progress, exact `Current → Next` delta, and clear cost.
