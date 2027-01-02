# Transit Modes & Fleet

Idle Transit features **6 grounded transit modes** and **24 real-world vehicle models** (`v0.11.0`). Both **Research Tree → Modes & Fleet** and **Lines → Fleet** share the unified **`VehicleModelCard`** showing `Mk I–VI` progress, exact stat deltas, flat unit cost, unlock/equip actions, and switch delta pricing. Locked modes stay collapsed by default in Research.

## Transit Modes

| Mode | Station Cost | Infra / `100px` | Research Unlock | Default Fare | Routing & Traffic |
| --- | ---: | ---: | --- | ---: | --- |
| **Bus** | `$300` | `$40` | Starter | **`$4`** | Road graph (Shared Priority Lanes) |
| **Tram** | `$450` | `$95` | `1 BP + $1,000` | **`$5`** | Road graph (Shared Priority Lanes) |
| **Ferry** | `$600` | `$55` | `2 BP + $2,000` | **`$6`** | Ocean coasts, lakes & winding rivers (free) |
| **Cable Car** | `$750` | `$135` | `2 BP + $2,500` | **`$7`** | Direct aerial span (traffic-immune) |
| **Metro** | `$1,100` | `$260` | `4 BP + $5,000` | **`$8`** | Direct underground tunnel (traffic-immune) |
| **Elevated Rail** | `$1,300` | `$200` | `6 BP + $10,000` | **`$10`** | Curved viaduct express (traffic-immune) |

> **Zero passive upkeep:** Operating vehicles never drains recurring cash maintenance taxes.

## Fleet Pricing & Flow

- **Flat Station & Vehicle Pricing:** Stations charge flat per-mode prices (`MODE_STATION_COST`), and every vehicle unit deploys at its flat listed cost (bounded by your city's **physical Depot bay capacity** and per-line caps).
- **River & Lake Ferries:** Ferry docks snap to **ocean coasts, lake shorelines, and riverbanks**. Ferries follow winding river channels and transition seamlessly across river mouths into connected lakes.
- **Dynamic Switch Pricing:** Equipping a pricier vehicle model on an existing line charges `75%` of the price delta × number of units on that line; switching to an equal or cheaper model is **Free**.
- **Equal Headway Distribution:** Buying multiple units automatically spaces them evenly along the route, and terminus turnaround keeps vehicles moving continuously.
- **Colorblind-Safe Line Palette:** Toggle the **Okabe-Ito 12-color palette** (`CB Palette`) inside **Settings & HQ → Preferences**.

## Research Tree Branches

- **Operations & Engineering:** *Deep Platforms*, *Signal Priority*, *Traffic Signals & Calming* (`-15%` road traffic/rank; Rank 1 unlocks Tier 3 *Separated Transitway* in City Hub), *Contactless Gates*, *Fleet Dispatch Slots* (`+2` bays/depot/lv), *Dispatch Overdrive*, *Seamless Transfers*, *Express Viaducts*, *Night-Shift Operations*, *High-Density Interiors*, and ***Offline Vault Cap*** (`2h → 6h → 12h → 24h → Unlimited`).
- **Civic & Global Network:** *Civic Charter*, *Airspace Radar*, *Tourism Promotion*, *Inter-City Clearing*, and *Company Prestige Yield*.

Every upgrade across Research, Vehicle `Mk` ranks, Station Level (`+15%` Transfer/lv on interchanges), International Gateways, and physical Depots uses one consistent `<UpgradeRow>` layout inside the expanded `v0.17.0` UI kit (`<SectionHeader>`, `<KpiGrid>`/`<KpiTile>`, `<PillChoiceGroup>`, `<ConfirmButton>`, `<KeyValueRow>`, `<EmptyState>`).
