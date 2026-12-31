import { describe, expect, it } from 'vitest';
import { CITY_LIST, getCityDef } from './cities';
import { createLineWithStops, createNewGame } from './engine';
import { auditMapStyle } from './mapStyleCheck';
import { dist, pointInPolygon } from './placement';
import { migrateParsedGameState, parseGameState, serializeLeanBackup } from './storage';
import type { CityDef, Vec2 } from './types';

describe('Map Style Health & Cruise-Port Water Invariant', () => {
  it('passes auditMapStyle with zero cruise land hits for all 5 built-in cities', () => {
    for (const def of CITY_LIST) {
      const result = auditMapStyle(def);
      expect(result.errors, `${def.id}: ${result.errors.join('; ')}`).toEqual([]);
      expect(result.ok).toBe(true);
      expect(result.stats.overlappingPairs).toBe(0);
      expect(result.stats.carFreeViolations).toBe(0);
      expect(result.stats.bridgeDisconnects).toBe(0);
      expect(result.stats.cruiseLandHits).toBe(0);
      expect(result.stats.minLandmarkClearance).toBeGreaterThanOrEqual(85);
    }
  });

  it('keeps Aurelia Crossing cruise ship berth and extended sea lane 100% over open water', () => {
    const aurelia = getCityDef('aurelia-crossing');
    expect(aurelia.gateway.kind).toBe('cruise-port');
    const corridor = aurelia.gateway.edgeCorridor;
    expect(corridor && corridor.length >= 2).toBe(true);

    // First point must be nearest the berth (oriented outward toward the south edge)
    const d0 = dist(corridor![0], aurelia.gateway.pos);
    const dLast = dist(corridor![corridor!.length - 1], aurelia.gateway.pos);
    expect(d0).toBeLessThan(dLast);

    const last = corridor![corridor!.length - 1];
    const prev = corridor![corridor!.length - 2];
    const segLen = Math.max(1, dist(last, prev));
    const extended: Vec2[] = [
      ...corridor!,
      {
        x: last.x + ((last.x - prev.x) / segLen) * 1800,
        y: last.y + ((last.y - prev.y) / segLen) * 1800,
      },
    ];
    for (let i = 0; i < extended.length - 1; i++) {
      for (let s = 0; s <= 20; s++) {
        const t = s / 20;
        const pt: Vec2 = {
          x: extended[i].x + (extended[i + 1].x - extended[i].x) * t,
          y: extended[i].y + (extended[i + 1].y - extended[i].y) * t,
        };
        const hitsLand = aurelia.landPolygons.some((poly) => pointInPolygon(pt, poly));
        expect(hitsLand, `Cruise lane hit land at (${Math.round(pt.x)}, ${Math.round(pt.y)})`).toBe(false);
      }
    }
  });

  it('catches synthetic bad fixtures in auditMapStyle', () => {
    const clone: CityDef = JSON.parse(JSON.stringify(getCityDef('vespera-bay')));
    // 1. Overlapping districts
    clone.districts[1].polygon = clone.districts[0].polygon.map((p) => ({ x: p.x + 20, y: p.y + 20 }));
    // 2. Landmark too close to road
    clone.landmarks[0].pos = { ...clone.roads[0].points[0] };
    // 3. Non-local road in car-free district
    const carFree = clone.districts.find((d) => d.modeRestriction === 'car-free')!;
    clone.roads.push({ id: 'bad-arterial', tier: 'arterial', points: [carFree.labelPos, { x: carFree.labelPos.x + 80, y: carFree.labelPos.y }] });
    // 4. Disconnected bridge
    clone.bridges.push({ id: 'bad-bridge', name: 'Bad', style: 'cable-stayed', from: { x: 10, y: 10 }, to: { x: 20, y: 20 }, width: 24 });
    // 5. Cruise-port corridor crossing land
    clone.gateway = {
      ...clone.gateway,
      kind: 'cruise-port',
      edgeCorridor: [clone.hubPos, { x: clone.hubPos.x + 400, y: clone.hubPos.y }],
    };

    const res = auditMapStyle(clone);
    expect(res.ok).toBe(false);
    expect(res.stats.overlappingPairs).toBeGreaterThan(0);
    expect(res.stats.minLandmarkClearance).toBeLessThan(85);
    expect(res.stats.carFreeViolations).toBeGreaterThan(0);
    expect(res.stats.bridgeDisconnects).toBeGreaterThan(0);
    expect(res.stats.cruiseLandHits).toBeGreaterThan(0);
  });
});

describe('Lean Backups & Save Migrations', () => {
  it('round-trips serializeLeanBackup -> parseGameState preserving state and recomputing polylines', () => {
    const state = createNewGame({
      companyName: 'Alpine Rail Co',
      emblem: 'tram',
      liveryColor: '#38BDF8',
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const city = state.cities['vespera-bay'];
    const hub = city.stations.find((s) => s.isHub)!;
    const vbDef = getCityDef('vespera-bay');
    city.cash = 12345;
    const lineRes = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos, name: vbDef.starterStops[0].name },
        { stationId: hub.id, pos: hub.pos },
        { pos: vbDef.starterStops[1].pos, name: vbDef.starterStops[1].name },
      ],
    });
    expect(lineRes.ok).toBe(true);
    city.cash = 12345;
    state.company!.blueprints = 77;
    state.company!.prestigeCount = 2;
    city.historyBuckets = [{ cashPerMin: 720, ridersPerMin: 180 }];
    city.history1h = [{ cashPerMin: 640, ridersPerMin: 150 }];
    city.history24h = [{ cashPerMin: 590, ridersPerMin: 140 }];
    city.lines[0].historyBuckets = [{ cashPerMin: 300, ridersPerMin: 80 }];

    const lean = serializeLeanBackup(state);
    const parsedEnvelope = JSON.parse(lean) as { format: string; appVersion: string; state: typeof state };
    expect(parsedEnvelope.format).toBe('idle-transit-backup');
    expect(parsedEnvelope.appVersion).toBe('0.13.0');
    expect(parsedEnvelope.state.cities['vespera-bay'].historyBuckets).toEqual([]);
    expect(parsedEnvelope.state.cities['vespera-bay'].history1h).toEqual([]);
    expect(parsedEnvelope.state.cities['vespera-bay'].history24h).toEqual([]);
    expect(parsedEnvelope.state.cities['vespera-bay'].lines[0].historyBuckets).toEqual([]);
    expect(parsedEnvelope.state.cities['vespera-bay'].lines[0].polyline).toEqual([]);

    const restored = parseGameState(lean);
    expect(restored).not.toBeNull();
    expect(restored!.cities['vespera-bay'].cash).toBe(12345);
    expect(restored!.company!.blueprints).toBe(77);
    expect(restored!.company!.prestigeCount).toBe(2);
    expect(restored!.cities['vespera-bay'].stations.length).toBe(city.stations.length);
    expect(restored!.cities['vespera-bay'].depots.length).toBe(city.depots.length);
    expect(restored!.cities['vespera-bay'].lines[0].polyline.length).toBeGreaterThan(1);
  });

  it('migrates legacy v10/v13 saves and rejects invalid schema versions', () => {
    expect(migrateParsedGameState({ schemaVersion: 999 })).toBeNull();
    expect(migrateParsedGameState({ schemaVersion: 0 })).toBeNull();

    const fresh = createNewGame({
      companyName: 'Legacy Metro',
      emblem: 'compass',
      liveryColor: '#22D3EE',
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const legacy = JSON.parse(JSON.stringify(fresh)) as Record<string, unknown> & {
      schemaVersion: number;
      cities: Record<string, Record<string, unknown>>;
    };
    legacy.schemaVersion = 10;
    delete (legacy.company as Record<string, unknown>).autoBackupCadence;
    const migrated = migrateParsedGameState(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(14);
    expect(migrated!.company!.autoBackupCadence).toBe('off');
    expect(migrated!.cities['valenbrook-valley']).toBeDefined();
  });
});
