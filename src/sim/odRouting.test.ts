import { describe, expect, it } from 'vitest';
import { getCityDef } from './cities';
import { TRANSIT_COLORS } from './catalog';
import { computeOdTripFare } from './economy';
import { createNewGame, rebuildAllLines, tickSimulation } from './engine';
import {
  PEDESTRIAN_LINK_MAX_DIST,
  buildTransitRoutingTable,
  computeOdConnectivityStats,
  computePedestrianLinks,
  computeStationOdWeights,
  getTopStationDestinations,
  inferStationRole,
} from './odRouting';
import { parseGameState, serializeLeanBackup } from './storage';
import type { CityState, StationState, TransitLineState, VehicleState } from './types';

function makeStation(overrides: Partial<StationState> & { id: string; name: string; x: number; y: number }): StationState {
  return {
    id: overrides.id,
    name: overrides.name,
    districtId: overrides.districtId ?? 'dist-a',
    districtName: overrides.districtName ?? 'District A',
    pos: { x: overrides.x, y: overrides.y },
    isHub: overrides.isHub ?? false,
    isInternationalGateway: overrides.isInternationalGateway ?? false,
    role: overrides.role,
    lineId: overrides.lineId ?? null,
    queue: overrides.queue ?? 0,
    queuesByDest: overrides.queuesByDest ?? {},
    transferWaitCount: overrides.transferWaitCount ?? 0,
    pedestrianLinkIds: overrides.pedestrianLinkIds ?? [],
    capacity: overrides.capacity ?? 60,
    baseDemandPerMin: overrides.baseDemandPerMin ?? 12,
    effectiveDemandPerMin: overrides.effectiveDemandPerMin ?? 12,
    catchmentRadius: overrides.catchmentRadius ?? 100,
    alertLevel: overrides.alertLevel ?? 'nominal',
    crisisTimer: overrides.crisisTimer ?? 0,
    crisisActive: overrides.crisisActive ?? false,
    finePerSec: overrides.finePerSec ?? 0,
    localBoostLevel: overrides.localBoostLevel ?? 0,
    buildCostPaid: overrides.buildCostPaid ?? 0,
    isDock: overrides.isDock ?? false,
  };
}

function makeLine(
  id: string,
  code: string,
  mode: TransitLineState['mode'],
  stopIds: string[],
  opts?: Partial<TransitLineState>
): TransitLineState {
  return {
    id,
    code,
    name: code,
    mode,
    color: TRANSIT_COLORS[0].hex,
    variantId: mode === 'ferry' ? 'damen-waterbus' : 'solaris-urbino-12',
    isLoop: opts?.isLoop ?? false,
    expressMode: opts?.expressMode ?? false,
    loadFactor: 0,
    stopIds,
    segmentWaypoints: {},
    edgeKeys: [],
    polyline: [],
    segmentLengths: [],
    totalLength: 0,
    offsetPolyline: [],
    offsetSegmentLengths: [],
    offsetTotalLength: 0,
    congested: false,
    upgrades: { capacity: 0, lanes: 0, depot: 0 },
  };
}

function makeBaseState() {
  return createNewGame(
    {
      companyName: 'OD Routing Co',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    },
    1_700_000_000_000
  );
}

function assertConservationInvariants(city: CityState) {
  for (const st of city.stations) {
    const bucketSum = Object.values(st.queuesByDest ?? {}).reduce((a, b) => a + b, 0);
    expect(Math.abs(bucketSum - st.queue)).toBeLessThan(1e-3);
    expect(st.transferWaitCount ?? 0).toBeGreaterThanOrEqual(-1e-6);
    expect(st.transferWaitCount ?? 0).toBeLessThanOrEqual(st.queue + 1e-3);
  }
  for (const v of city.vehicles) {
    const tripSum = (v.onboardTrips ?? []).reduce((a, t) => a + t.count, 0);
    expect(tripSum).toBe(v.passengers);
    const byDestSum = Object.values(v.onboardByDest ?? {}).reduce((a, b) => a + b, 0);
    expect(byDestSum).toBe(v.passengers);
  }
}

describe('OD Routing, Transfers & Pedestrian Walkways (v0.14.0)', () => {
  it('routes direct, 1-transfer, and 2-transfer multi-line journeys and prefers direct rides over walking', () => {
    const state = makeBaseState();
    const city = state.cities['vespera-bay'];
    city.stations = [
      makeStation({ id: 'A', name: 'A', x: 100, y: 100, districtId: 'd1' }),
      makeStation({ id: 'B', name: 'B', x: 200, y: 100, districtId: 'd1' }),
      makeStation({ id: 'C', name: 'C', x: 500, y: 100, districtId: 'd2' }),
      makeStation({ id: 'D', name: 'D', x: 800, y: 100, districtId: 'd3' }),
      makeStation({ id: 'E', name: 'E', x: 1100, y: 100, districtId: 'd4' }),
    ];
    city.lines = [
      makeLine('L1', 'B1', 'bus', ['A', 'B', 'C']),
      makeLine('L2', 'B2', 'bus', ['C', 'D']),
      makeLine('L3', 'B3', 'bus', ['D', 'E']),
    ];

    // A and B are 100px apart (<= 140px), so linked by walkway, yet direct ride L1 must win!
    computePedestrianLinks(city.stations, PEDESTRIAN_LINK_MAX_DIST);
    expect(city.stations[0].pedestrianLinkIds).toEqual(['B']);
    expect(city.stations[1].pedestrianLinkIds).toEqual(['A']);

    const table = buildTransitRoutingTable(city);

    // Direct ride beats pedestrian walkway between A and B
    const ab = table.get('A')?.get('B');
    expect(ab?.firstLineId).toBe('L1');
    expect(ab?.hops).toBe(1);

    // 1-transfer journey: A -> D (L1 then L2)
    const ad = table.get('A')?.get('D');
    expect(ad?.firstLineId).toBe('L1');
    expect(ad?.nextStopId).toBe('B');
    expect(ad?.hops).toBe(3);
    expect(ad?.districtsCrossed).toBe(2);

    // 2-transfer journey: A -> E (L1 -> L2 -> L3)
    const ae = table.get('A')?.get('E');
    expect(ae?.firstLineId).toBe('L1');
    expect(ae?.hops).toBe(4);
    expect(ae?.districtsCrossed).toBe(3);

    // Transfer hop at C goes via L2
    const ce = table.get('C')?.get('E');
    expect(ce?.firstLineId).toBe('L2');
    expect(ce?.nextStopId).toBe('D');

    // Transfer hop at D goes via L3
    const de = table.get('D')?.get('E');
    expect(de?.firstLineId).toBe('L3');
    expect(de?.nextStopId).toBe('E');

    const stats = computeOdConnectivityStats(city, table);
    expect(stats.odConnectedPct).toBe(100);
    expect(stats.avgTripHops).toBeGreaterThan(1.5);
  });

  it('auto-links Ferry dock and Bus stop <= 140px (not > 140px) and walks transferring riders across modes without merging stations', () => {
    const state = makeBaseState();
    const cityDef = getCityDef('vespera-bay');
    const city = state.cities['vespera-bay'];
    const hub = cityDef.hubPos;

    // Distinct Ferry dock F1 (80px from Bus stop B1) and distant stop FAR (220px from B1)
    const f1 = makeStation({ id: 'F1', name: 'Ferry Pier', x: hub.x, y: hub.y, isDock: true, districtId: cityDef.hubDistrictId });
    const f2 = makeStation({ id: 'F2', name: 'Island Pier', x: hub.x, y: hub.y + 420, isDock: true, districtId: cityDef.hubDistrictId });
    const b1 = makeStation({ id: 'B1', name: 'Pier Square', x: hub.x + 80, y: hub.y, districtId: cityDef.hubDistrictId });
    const b2 = makeStation({ id: 'B2', name: 'Uptown Stop', x: hub.x + 480, y: hub.y, districtId: cityDef.hubDistrictId });
    const far = makeStation({ id: 'FAR', name: 'Far Stop', x: hub.x + 80, y: hub.y + 220, districtId: cityDef.hubDistrictId });

    city.stations = [f1, f2, b1, b2, far];
    city.lines = [
      makeLine('LF', 'F1', 'ferry', ['F1', 'F2']),
      makeLine('LB', 'B1', 'bus', ['B1', 'B2']),
    ];

    rebuildAllLines(cityDef, city);

    // Stations remain completely separate
    expect(city.stations.length).toBe(5);
    expect(f1.pedestrianLinkIds).toEqual(['B1']);
    expect(b1.pedestrianLinkIds).toEqual(['F1']);
    expect(far.pedestrianLinkIds).toEqual([]);

    const table = buildTransitRoutingTable(city);
    // Rider at F1 heading to B2 must walk to B1 first
    expect(table.get('F1')?.get('B2')).toMatchObject({
      firstLineId: 'walk',
      nextStopId: 'B1',
    });
    // Rider at F2 heading to B2 must ride Ferry LF first
    expect(table.get('F2')?.get('B2')?.firstLineId).toBe('LF');

    // Seed 6 riders waiting at Ferry dock F1 bound for Bus stop B2
    f1.queuesByDest = { B2: 6 };
    f1.queue = 6;
    f1.transferWaitCount = 0;

    // Place a bus on LB ready to pick up from B1 and carry to B2
    const bus: VehicleState = {
      id: 'veh-bus-test',
      lineId: 'LB',
      mode: 'bus',
      variantId: 'solaris-urbino-12',
      segmentIndex: 0,
      segmentProgress: 0.05,
      direction: 1,
      passengers: 0,
      onboardTrips: [],
      onboardByDest: {},
      dwellTimer: 0,
      pendingBoard: false,
      reliability: 95,
      brokenDown: false,
      serviceState: 'active',
      atStationId: null,
      pos: { ...b1.pos },
      angle: 0,
      lastBoardedCount: 0,
      lastBoardedTick: 0,
    };
    city.vehicles = [bus];
    city.droneSpawnTimer = 9999;
    city.nextCivicEventTimer = 9999;
    city.ambientGazetteTimer = 9999;

    // Disable external arrivals for clean deterministic transfer assertion
    for (const s of city.stations) s.effectiveDemandPerMin = 0;

    tickSimulation(state, 0.25, 1_700_000_000_250);
    tickSimulation(state, 0.25, 1_700_000_000_500);
    // All 6 riders should have walked from F1 -> B1 and been flagged as transfer waits
    expect(f1.queue).toBeCloseTo(0, 3);
    expect(b1.queuesByDest?.B2 ?? 0).toBeCloseTo(6, 3);
    expect(b1.transferWaitCount ?? 0).toBeCloseTo(6, 3);
    expect(city.telemetry.transferRatePerMin ?? 0).toBeGreaterThan(0);

    // Ensure conservation holds
    assertConservationInvariants(city);
  });

  it('maintains queue and onboard trip conservation invariants over 60s of active simulation', () => {
    const state = makeBaseState();
    const cityDef = getCityDef('vespera-bay');
    const city = state.cities['vespera-bay'];
    const hub = city.stations.find((s) => s.isHub)!;
    const d1 = cityDef.districts.find((d) => d.starterUnlocked) ?? cityDef.districts[0];
    const s1 = makeStation({
      id: 'st-1',
      name: 'Midtown',
      x: hub.pos.x + 220,
      y: hub.pos.y,
      districtId: d1.id,
      districtName: d1.name,
      effectiveDemandPerMin: 20,
    });
    const s2 = makeStation({
      id: 'st-2',
      name: 'Westgate',
      x: hub.pos.x + 480,
      y: hub.pos.y + 80,
      districtId: d1.id,
      districtName: d1.name,
      effectiveDemandPerMin: 18,
    });
    city.stations.push(s1, s2);
    city.lines.push(makeLine('L-main', 'B1', 'bus', [hub.id, s1.id, s2.id]));
    rebuildAllLines(cityDef, city);
    city.vehicles.push({
      id: 'v-1',
      lineId: 'L-main',
      mode: 'bus',
      variantId: 'solaris-urbino-12',
      segmentIndex: 0,
      segmentProgress: 0.1,
      direction: 1,
      passengers: 0,
      onboardTrips: [],
      onboardByDest: {},
      dwellTimer: 0,
      reliability: 95,
      brokenDown: false,
      serviceState: 'active',
      atStationId: null,
      pos: { ...hub.pos },
      angle: 0,
      lastBoardedCount: 0,
      lastBoardedTick: 0,
    });
    city.droneSpawnTimer = 9999;
    city.nextCivicEventTimer = 9999;
    city.ambientGazetteTimer = 9999;

    const startCash = city.cash;
    for (let i = 0; i < 240; i++) {
      tickSimulation(state, 0.25, 1_700_000_000_000 + i * 250);
      if (i % 20 === 0) assertConservationInvariants(city);
    }
    assertConservationInvariants(city);
    expect(city.cash).toBeGreaterThan(startCash);
    expect(city.lifetimeRiders).toBeGreaterThan(0);

    const top = getTopStationDestinations(city, s1, 4);
    expect(Array.isArray(top)).toBe(true);
    if (top.length > 0) {
      expect(top[0].sharePct).toBeGreaterThan(0);
    }
  });

  it('computes exact Origin → Destination fare under flat, zone, and distance tariffs plus transfer bonus', () => {
    const state = makeBaseState();
    const city = state.cities['vespera-bay'];
    city.morale = 50; // Morale mult = 1.0 exactly
    city.tourismIndex = 25;
    city.clockHour = 12; // Midday (no night surcharge)
    const line = makeLine('L1', 'B1', 'bus', ['A', 'B']);
    city.modeFarePrices.bus = 4;

    // 1. Flat tariff: same fare regardless of zone or distance, bonus when transferred
    city.tariffPolicy = { model: 'flat', extraZoneStep: 0.35, distanceRatePerKm: 1.0 };
    const flatShort = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd1', { x: 200, y: 0 });
    const flatLong = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd2', { x: 2000, y: 0 });
    const flatTransfer = computeOdTripFare(
      city,
      state.company,
      line,
      'd1',
      { x: 0, y: 0 },
      'd2',
      { x: 2000, y: 0 },
      { transferred: true }
    );
    expect(flatShort).toBeCloseTo(4, 3);
    expect(flatLong).toBeCloseTo(4, 3);
    expect(flatTransfer).toBeGreaterThan(flatLong);

    // 2. Zone tariff: cross-district pays extraZoneStep more than intra-district
    city.tariffPolicy = { model: 'zone', extraZoneStep: 0.35, distanceRatePerKm: 1.0 };
    const zoneSame = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd1', { x: 500, y: 0 });
    const zoneCross = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd2', { x: 500, y: 0 });
    expect(zoneSame).toBeCloseTo(4, 3);
    expect(zoneCross).toBeCloseTo(4 * 1.35, 3);

    // 3. Distance tariff: 2.0 km trip earns strictly more than 0.2 km trip
    city.tariffPolicy = { model: 'distance', extraZoneStep: 0.35, distanceRatePerKm: 1.5 };
    const distShort = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd1', { x: 200, y: 0 });
    const distLong = computeOdTripFare(city, state.company, line, 'd1', { x: 0, y: 0 }, 'd1', { x: 2000, y: 0 });
    expect(distLong).toBeGreaterThan(distShort);
    expect(distLong).toBeCloseTo(4 + 2.0 * 1.5, 2);
  });

  it('shifts OD destination weights by time of day (morning-rush vs evening-rush vs midday)', () => {
    const state = makeBaseState();
    const cityDef = getCityDef('vespera-bay');
    const city = state.cities['vespera-bay'];
    const resSt = makeStation({ id: 'res', name: 'Suburbs', x: 100, y: 100, role: 'residential' });
    const workSt = makeStation({ id: 'work', name: 'Downtown', x: 400, y: 100, role: 'work' });
    const histSt = makeStation({ id: 'hist', name: 'Old Quarter', x: 700, y: 100, role: 'historic' });
    const gwSt = makeStation({
      id: 'gw',
      name: 'Airport',
      x: 1000,
      y: 100,
      isInternationalGateway: true,
      role: 'gateway',
    });
    city.gatewayLevel = 1;
    city.stations = [resSt, workSt, histSt, gwSt];
    city.lines = [makeLine('L1', 'B1', 'bus', ['res', 'work', 'hist', 'gw'])];
    const table = buildTransitRoutingTable(city);

    expect(inferStationRole(cityDef, city.stations[3])).toBe('gateway');

    const amRes = computeStationOdWeights(cityDef, city, resSt, 'morning-rush', table);
    const pmRes = computeStationOdWeights(cityDef, city, resSt, 'evening-rush', table);
    const amWorkShare = amRes.find((w) => w.destId === 'work')!.weight / amRes.reduce((s, w) => s + w.weight, 0);
    const pmWorkShare = pmRes.find((w) => w.destId === 'work')!.weight / pmRes.reduce((s, w) => s + w.weight, 0);
    expect(amWorkShare).toBeGreaterThan(pmWorkShare);

    const pmWork = computeStationOdWeights(cityDef, city, workSt, 'evening-rush', table);
    const amWork = computeStationOdWeights(cityDef, city, workSt, 'morning-rush', table);
    const pmHomeShare = pmWork.find((w) => w.destId === 'res')!.weight / pmWork.reduce((s, w) => s + w.weight, 0);
    const amHomeShare = amWork.find((w) => w.destId === 'res')!.weight / amWork.reduce((s, w) => s + w.weight, 0);
    expect(pmHomeShare).toBeGreaterThan(amHomeShare);

    const midGw = computeStationOdWeights(cityDef, city, gwSt, 'midday', table);
    const midHistW = midGw.find((w) => w.destId === 'hist')!.weight;
    const midResW = midGw.find((w) => w.destId === 'res')!.weight;
    expect(midHistW).toBeGreaterThan(midResW);
  });

  it('migrates legacy saves with unbucketed queues and vehicles without stalling, and bumps lean backup appVersion to 0.14.0', () => {
    const state = makeBaseState();
    const cityDef = getCityDef('vespera-bay');
    const city = state.cities['vespera-bay'];
    const hub = city.stations.find((s) => s.isHub)!;
    const legacyStop = makeStation({
      id: 'leg-1',
      name: 'Legacy Stop',
      x: hub.pos.x + 240,
      y: hub.pos.y,
      districtId: cityDef.hubDistrictId,
      queue: 18,
    });
    delete legacyStop.queuesByDest;
    delete legacyStop.role;
    delete legacyStop.pedestrianLinkIds;
    delete legacyStop.transferWaitCount;
    city.stations.push(legacyStop);
    city.lines.push(makeLine('L-leg', 'B1', 'bus', [hub.id, legacyStop.id]));
    city.vehicles.push({
      id: 'v-leg',
      lineId: 'L-leg',
      mode: 'bus',
      variantId: 'solaris-urbino-12',
      segmentIndex: 0,
      segmentProgress: 0.4,
      direction: 1,
      passengers: 7,
      dwellTimer: 0,
      reliability: 90,
      brokenDown: false,
      atStationId: null,
      pos: { ...hub.pos },
      angle: 0,
      lastBoardedCount: 0,
      lastBoardedTick: 0,
    });

    const leanJson = serializeLeanBackup(state);
    const envelope = JSON.parse(leanJson) as { appVersion: string };
    expect(envelope.appVersion).toBe('0.14.0');

    const migrated = parseGameState(leanJson);
    expect(migrated).not.toBeNull();
    const mCity = migrated!.cities['vespera-bay'];
    const mStop = mCity.stations.find((s) => s.id === 'leg-1')!;
    const mVeh = mCity.vehicles.find((v) => v.id === 'v-leg')!;

    expect(mStop.role).toBeDefined();
    expect(Array.isArray(mStop.pedestrianLinkIds)).toBe(true);
    expect(mStop.queue).toBeCloseTo(18, 2);
    const bucketSum = Object.values(mStop.queuesByDest ?? {}).reduce((a, b) => a + b, 0);
    expect(bucketSum).toBeCloseTo(18, 2);

    expect(mVeh.passengers).toBe(7);
    expect((mVeh.onboardTrips ?? []).reduce((s, t) => s + t.count, 0)).toBe(7);

    // Ensure ticking migrated save progresses cleanly
    tickSimulation(migrated!, 1.0, 1_700_000_001_000);
    assertConservationInvariants(mCity);
  });
});
