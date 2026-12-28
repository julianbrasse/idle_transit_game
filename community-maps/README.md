# Community Maps

Drop validated custom map files exported from **[Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html)** here as `<map-id>.json` and open a Pull Request!

## Requirements
- Read **[`docs/MAP_STYLE_GUIDE.md`](../docs/MAP_STYLE_GUIDE.md)** before submitting.
- Filename must match the map's lowercase hyphenated `id` field (e.g. `alpine-fjord.json`).
- Automated CI (`.github/workflows/validate-community-map.yml`) runs `scripts/validate-map.ts` on every PR to verify:
  - Valid `CityDef` schema & zero elevation fields
  - Zero overlapping districts & balanced area ratio (`maxArea / minArea <= 2.5×`)
  - Landmarks `>= 85px` clear of road centerlines
  - `car-free` zones restricted strictly to `local` roads
  - Valid bridge endpoints & International Gateway

## Auto-Bundling
Any valid `.json` map merged into this directory is automatically loaded and registered via Vite `import.meta.glob` in `src/main.tsx` so every player can play it immediately — no manual TypeScript edits needed!
