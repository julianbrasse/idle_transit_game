# Cities & Maps

Idle Transit includes **5 built-in infinite-edge persistent cities** (4 coastal islands + 1 landlocked river valley) plus full support for **custom player-built maps** created in the standalone [Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html).

Every built-in city features **7 balanced, non-overlapping districts** (`maxArea / minArea <= 2.5×`; 2 starter unlocked + 5 unlocked via **adjacency charters** priced `$600`–`$9,500`) with **deduplicated dashed perimeter borders** (shared borders draw once, amber/gold for adjacent unlockable zones over steel for distant ones), **6 landmarks** placed `>= 85px` clear of roads, infinite-edge aprons & road/river extensions, and an undeletable **International Gateway** rendered cleanly above approach roads with **animated vehicles continuing past the screen edge**.

## 1. Vespera Bay (Island)
- **Biome:** Oceanic Coastal Estuary
- **International Gateway:** **Vespera Intl Airport** (`airport`, `$2,500` Lv 1) — upgraded wide-body commercial airliner with forward-tangent curved taxiways, gate pushback, landing lights, nav strobes & climb-out contrails.
- **Terrain Restrictions:** *East Docks* (`no-metro` · No Metro), *Harbor Island* (`car-free` · No Bus, local lanes only).

## 2. Aurelia Crossing (Island)
- **Biome:** Grand Canal Lagoon (Venetian sandstone & terracotta)
- **International Gateway:** **Aurelia Cruise Port** (`cruise-port`, `$2,500` Lv 1) — animated cruise ship berthing at the port and sailing strictly south into open water (auto-oriented water-only invariant).
- **Terrain Restrictions:** *Rialto Isle* (`car-free` · No Bus), *Glassworks Isle* (`no-metro` · No Metro).

## 3. Montclair Basin (Island)
- **Biome:** Swiss Alpine Horseshoe Lake (glacial sapphire lake & conifer slopes)
- **International Gateway:** **Montclair Euro-Rail** (`euro-rail`, `$2,500` Lv 1) — permanent viaduct & animated 3-car express train running past the eastern edge.
- **Terrain Restrictions:** *Chapel Islet* (`car-free` · No Bus), *Glacier Islet* (`alpine-steep` · No Tram).

## 4. Solara Peninsula (Island)
- **Biome:** Volcanic Headland & Reef Archipelago
- **International Gateway:** **Solara Intl Airport** (`airport`, `$2,500` Lv 1) — animated jetliner corridor eastward.
- **Terrain Restrictions:** *Lighthouse Cay* (`car-free` · No Bus), *Suncrest Mesa* (`no-elevated` · No Elevated Rail).

## 5. Valenbrook Valley (`4400×3200` Landlocked River Valley)
- **Biome:** Continuous Continental Valley (`terrainMode: 'landlocked'`) carved by **2 winding rivers** (*Valenbrook River* & *Hochgrat Brook*) seamlessly merging into a central glacial lake, surrounded by organic curved ring roads.
- **River & Lake Ferries:** Ferry docks snap directly onto riverbanks and lake shorelines; boats sail along the winding river channel and across river mouths into the lake.
- **International Gateway:** **Valenbrook Central Rail** (`euro-rail`, `$2,500` Lv 1) — permanent rail viaduct & animated 3-car train extending past `x = 4400`.
- **Terrain Restrictions:** *Timber Village* (`car-free` · No Bus, local roads only), *Hochgrat Ridge* (`alpine-steep` · No Tram).
