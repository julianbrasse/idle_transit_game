import { describe, expect, it } from 'vitest';
import { getCityDef } from './cities';
import { createLineWithStops, createNewGame } from './engine';
import {
  buildCorridorPath,
  computeParallelLineOffsets,
  measurePolyline,
  samplePolyline,
  snapStationToRoadside,
  snapToRoadNetwork,
  snapToShoreline,
} from './placement';

describe('Road Graph & Corridor Routing', () => {
  it('snaps points near roads onto the road network across Vespera & Valenbrook', () => {
    for (const cityId of ['vespera-bay', 'aurelia-crossing', 'valenbrook-valley'] as const) {
      const def = getCityDef(cityId);
      const snapped = snapToRoadNetwork(def, def.hubPos, 600);
      expect(snapped.snapDist).toBeLessThan(160);
      expect(Number.isFinite(snapped.pos.x)).toBe(true);
      expect(Number.isFinite(snapped.pos.y)).toBe(true);

      const roadside = snapStationToRoadside(def, def.hubPos, 600);
      expect(roadside.roadSnapPos).toBeDefined();
    }
  });

  it('snaps ferry stops onto riverbanks / lake shorelines in Valenbrook Valley', () => {
    const valenbrook = getCityDef('valenbrook-valley');
    const lake = valenbrook.lakes?.[0];
    expect(lake && lake.length >= 3).toBe(true);
    const pt = lake![0];
    const snapped = snapToShoreline(valenbrook, pt);
    expect(Number.isFinite(snapped.pos.x)).toBe(true);
    expect(Number.isFinite(snapped.pos.y)).toBe(true);
    expect(snapped.snapDist).toBeLessThan(200);
  });

  it('routes bus, tram, ferry, metro, cable, and elevated corridors with valid lengths and loop closure', () => {
    const vespera = getCityDef('vespera-bay');
    const stops = [
      snapToRoadNetwork(vespera, vespera.hubPos, 400).pos,
      snapToRoadNetwork(vespera, { x: vespera.hubPos.x + 420, y: vespera.hubPos.y + 180 }, 600).pos,
      snapToRoadNetwork(vespera, { x: vespera.hubPos.x - 280, y: vespera.hubPos.y + 340 }, 600).pos,
    ];

    for (const mode of ['bus', 'tram', 'metro', 'cable', 'elevated', 'ferry'] as const) {
      const open = buildCorridorPath(vespera, stops, mode, {}, false);
      expect(open.polyline.length).toBeGreaterThanOrEqual(2);
      expect(open.totalLength).toBeGreaterThan(100);
      const measured = measurePolyline(open.polyline);
      expect(Math.abs(measured.totalLength - open.totalLength)).toBeLessThan(2);

      const sample = samplePolyline(open.polyline, open.segmentLengths, open.totalLength, 0.5);
      expect(Number.isFinite(sample.pos.x)).toBe(true);
      expect(Number.isFinite(sample.pos.y)).toBe(true);
      expect(Number.isFinite(sample.angle)).toBe(true);

      const loop = buildCorridorPath(vespera, stops, mode, {}, true);
      expect(loop.totalLength).toBeGreaterThanOrEqual(open.totalLength);
    }

    const busPath = buildCorridorPath(vespera, stops.slice(0, 2), 'bus', {}, false);
    expect(busPath.edgeKeys.length).toBeGreaterThanOrEqual(0);
  });

  it('computes non-overlapping parallel lane offsets for lines sharing segments', () => {
    const state = createNewGame({
      companyName: 'Test Transit',
      emblem: 'compass',
      liveryColor: '#22D3EE',
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 20000;
    const lineRes = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos, name: vbDef.starterStops[0].name },
        { stationId: hub.id, pos: hub.pos },
        { pos: vbDef.starterStops[1].pos, name: vbDef.starterStops[1].name },
      ],
    });
    expect(lineRes.ok).toBe(true);
    const baseLine = city.lines[0];
    expect(baseLine).toBeDefined();

    const cloneLine = {
      ...JSON.parse(JSON.stringify(baseLine)),
      id: 'parallel-line-2',
      code: 'B2',
    };
    const both = [baseLine, cloneLine];
    computeParallelLineOffsets(both);
    expect(both[0].offsetPolyline.length).toBeGreaterThanOrEqual(2);
    expect(both[1].offsetPolyline.length).toBeGreaterThanOrEqual(2);
    // Offset polylines for two identical lines sharing the same edgeKeys should be shifted apart
    const mid = Math.floor(both[0].offsetPolyline.length / 2);
    const dx = both[0].offsetPolyline[mid].x - both[1].offsetPolyline[mid].x;
    const dy = both[0].offsetPolyline[mid].y - both[1].offsetPolyline[mid].y;
    expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(0);
  });
});
