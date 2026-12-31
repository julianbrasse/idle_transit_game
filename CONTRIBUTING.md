# Contributing to Idle Transit

Thanks for helping build **Idle Transit**! Like *Mindustry*, this project is open source under **GPL-3.0** and welcomes bug reports, balance improvements, UI polish, and **community-designed maps**.

## Ways to Contribute

- **Report bugs:** Use the [Bug Report](https://github.com/julianbrasse/idle_transit_game/issues/new?template=bug_report.yml) form. Attach your exported save `.json` if it helps reproduce a simulation or economy issue.
- **Suggest features & balance tweaks:** Start a [GitHub Discussion](https://github.com/julianbrasse/idle_transit_game/discussions) or open a [Feature Request](https://github.com/julianbrasse/idle_transit_game/issues/new?template=feature_request.yml).
- **Submit a Community Map (PR):** Export your `.json` from [Map Studio](https://julianbrasse.github.io/idle_transit_game/map-builder.html), follow [`docs/MAP_STYLE_GUIDE.md`](./docs/MAP_STYLE_GUIDE.md), place it in [`community-maps/<id>.json`](./community-maps/), and open a PR — CI validates it automatically, and merged maps auto-bundle into the game! You can also share map ideas via the [Custom Map issue template](https://github.com/julianbrasse/idle_transit_game/issues/new?template=custom_map.yml).
- **Submit code PRs:** Fork the repo, branch cleanly from `main`, and open a Pull Request.

## Non-Negotiable Project Rules

1. **Zero dark patterns:** Never add ads, telemetry/analytics SDKs, IAP hooks, premium currencies, passive cash upkeep taxes, or pay-to-skip wait timers.
2. **100% offline-first:** Bundle assets/fonts locally (`latin`-only subsets in `src/styles/fonts.css`) — zero external CDNs or runtime API calls.
3. **UI consistency:** Use `src/ui/kit/` (`Modal`, `UpgradeRow`, `Button`, `Badge`, `SegmentedTabs`, `ColorSwatchPicker`, `StatBar`, `Stack`) and `TRANSIT_COLORS`. Zero emojis in UI strings, zero undefined CSS variables, and zero Material You / M3 chrome.
4. **PixiJS v8 WebGL safety:** Zero `Graphics.arc()` calls inside `src/render/` — use pure polygon/line helpers (`circle()`, `roundRect()`, `poly()`).
5. **Save safety:** Preserve backwards-compatible migrations when changing `schemaVersion` in `src/sim/storage.ts`.

## Multi-Agent Workflow

Major feature waves follow a disciplined 4-stage process:
1. **Shared Contracts First:** Define types, catalog metadata, and exported signatures before parallel edits begin.
2. **Scoped Parallel Waves:** Specialists work concurrently inside disjoint directory scopes (`src/sim/`, `src/render/`, `src/ui/` + `src/styles/` + docs).
3. **Independent QA Review:** A dedicated reviewer audits regressions, zero-dark-patterns compliance, banned terms, and visual layout across dark/light themes.
4. **CI & Release Verification:** Run full typecheck, lint, test, build, and CSS token gates before tagging a pre-release.

## Development Checks

Before opening a PR, run:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

For UI or map rendering changes, include before/after screenshots (desktop `1280×800` and mobile `390×844` in both Dark and Light themes when applicable).

## License

By contributing code, maps, assets, or documentation, you agree that your contributions are licensed under the **GNU General Public License v3.0 (GPL-3.0)** as specified in [`LICENSE`](./LICENSE).
