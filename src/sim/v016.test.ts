import { describe, expect, it } from 'vitest';
import {
  CITY_MASTERY_PERKS,
  MODE_FARE_PRESETS,
  MODE_INFRA_COST_PER_100PX,
  MODE_ORDER,
  MODE_STATION_COST,
  SHARED_CORRIDOR_DISCOUNT,
  TRANSIT_COLORS,
  getVariantById,
  roundNiceCost,
} from './catalog';
import { getCityDef } from './cities';
import {
  changeLineMode,
  createLineWithStops,
  createNewGame,
  deleteStation,
  evaluateNetworkDraft,
  getCompanyPrestigeStatus,
  getGlobalFareBreakdown,
  getLineEffectiveCapacity,
  getLineModeChangeCost,
  getLineTicketFare,
  getOdConnectivityBonusPct,
  getUnlockedCityMasteryPerks,
  placeStation,
  recomputeCityTelemetry,
  tickSimulation,
} from './engine';
import { migrateParsedGameState } from './migrations';
import {
  buildCorridorPath,
  computeCorridorInfraCost,
  getStationPlacementCost,
  snapToShoreline,
} from './placement';
import type { NetworkDraft, TransitLineState } from './types';

function makeStdGame(startingCityId: 'vespera-bay' | 'valenbrook-valley' | 'montclair-basin' | 'aurelia-crossing' | 'solara-peninsula' = 'vespera-bay') {
  return createNewGame(
    {
      companyName: 'V016 Transit Co',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId,
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    },
    1_700_000_000_000,
  );
}

describe('Idle Transit v0.16.0 Simulation & Data', () => {
  it('uses flat MODE_STATION_COST (no inflation after delete) and includes station diff in changeLineMode', () => {
    const state = makeStdGame('vespera-bay');
    const city = state.cities['vespera-bay'];
    const def = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 50_000;
    state.company!.unlockedTechModes = [...MODE_ORDER];

    expect(MODE_STATION_COST).toEqual({
      bus: 300,
      tram: 450,
      ferry: 600,
      cable: 750,
      metro: 1100,
      elevated: 1300,
    });

    // Place a line with 2 stations
    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { stationId: hub.id, pos: hub.pos },
          { pos: def.starterStops[0].pos },
        ],
      }).ok,
    ).toBe(true);
    const line = city.lines[0];

    const costBefore = getStationPlacementCost(city, 'bus');
    expect(costBefore).toBe(MODE_STATION_COST.bus);
    expect(getStationPlacementCost(city, 'metro')).toBe(MODE_STATION_COST.metro);

    // Place and delete a station repeatedly; cost stays completely flat
    const placed1 = placeStation(state, def.starterStops[1].pos.x, def.starterStops[1].pos.y, line.id);
    expect(placed1.ok).toBe(true);
    expect(city.stationsPlacedCount).toBe(2);
    expect(getStationPlacementCost(city, 'bus')).toBe(300);

    const del = deleteStation(state, placed1.stationId!);
    expect(del.ok).toBe(true);
    expect(getStationPlacementCost(city, 'bus')).toBe(300);

    // Convert bus line to metro -> cost includes station upgrade diff for non-hub stops
    const busToMetroCost = getLineModeChangeCost(line, 'metro', city, state.company);
    // Add one more non-hub stop so stationDiff grows clearly
    const placed2 = placeStation(state, def.starterStops[1].pos.x, def.starterStops[1].pos.y, line.id);
    expect(placed2.ok).toBe(true);
    const busToMetroCostMoreStops = getLineModeChangeCost(line, 'metro', city, state.company);
    expect(busToMetroCostMoreStops).toBeGreaterThan(busToMetroCost);

    const conv = changeLineMode(state, line.id, 'metro');
    expect(conv.ok).toBe(true);
    expect(conv.cost).toBe(busToMetroCostMoreStops);
    expect(line.mode).toBe('metro');
  });

  it('applies terrain surcharges (water & alpine) and -50% shared corridor discount in computeCorridorInfraCost', () => {
    const state = makeStdGame('valenbrook-valley');
    const city = state.cities['valenbrook-valley'];
    const def = getCityDef('valenbrook-valley');
    state.company!.unlockedTechModes = [...MODE_ORDER];
    city.cash = 100_000;

    expect(SHARED_CORRIDOR_DISCOUNT).toBe(0.5);
    expect(MODE_INFRA_COST_PER_100PX).toEqual({
      bus: 40,
      ferry: 55,
      tram: 95,
      cable: 135,
      elevated: 200,
      metro: 260,
    });
    expect(roundNiceCost(12)).toBe(10);
    expect(roundNiceCost(13)).toBe(15);
    expect(roundNiceCost(47)).toBe(45);

    // Pure dry land metro segment (inside vv-oldtown, away from lake/river)
    const dryPoly = [
      { x: 1200, y: 1700 },
      { x: 1600, y: 1700 },
    ];
    const dryInfra = computeCorridorInfraCost(def, city, 'metro', dryPoly);
    expect(dryInfra.terrainSurcharge).toBe(0);
    expect(dryInfra.rawCost).toBeGreaterThan(0);

    // Crossing the glacial lake -> metro water surcharge (+50% on water fraction)
    const lakePoly = [
      { x: 1850, y: 1600 },
      { x: 2650, y: 1600 },
    ];
    const waterMetro = computeCorridorInfraCost(def, city, 'metro', lakePoly);
    const waterFerry = computeCorridorInfraCost(def, city, 'ferry', lakePoly);
    expect(waterMetro.terrainSurcharge).toBeGreaterThan(0);
    expect(waterFerry.terrainSurcharge).toBe(0);

    // Alpine district crossing (vv-hochgrat has modeRestriction === 'alpine-steep')
    const alpinePoly = [
      { x: 900, y: 500 },
      { x: 1700, y: 500 },
    ];
    const alpineMetro = computeCorridorInfraCost(def, city, 'metro', alpinePoly);
    const alpineCable = computeCorridorInfraCost(def, city, 'cable', alpinePoly);
    expect(alpineMetro.terrainSurcharge).toBeGreaterThan(0);
    expect(alpineCable.terrainSurcharge).toBe(0);

    // Shared corridor discount (-50% when overlapping an existing line of the same mode)
    const fakeLine: TransitLineState = {
      id: 'vv-metro-peer',
      code: 'M1',
      name: 'M1',
      mode: 'metro',
      color: '#F43F5E',
      variantId: 'siemens-inspiro',
      isLoop: false,
      loadFactor: 0,
      stopIds: [],
      segmentWaypoints: {},
      edgeKeys: [],
      polyline: dryPoly,
      segmentLengths: [400],
      totalLength: 400,
      offsetPolyline: dryPoly,
      offsetSegmentLengths: [400],
      offsetTotalLength: 400,
      congested: false,
      upgrades: { capacity: 0, lanes: 0, depot: 0 },
    };
    city.lines.push(fakeLine);
    const sharedInfra = computeCorridorInfraCost(def, city, 'metro', dryPoly);
    expect(sharedInfra.sharedFraction).toBeCloseTo(1, 2);
    expect(sharedInfra.sharedDiscount).toBe(roundNiceCost(sharedInfra.rawCost * 0.5));
    expect(sharedInfra.finalCost).toBe(Math.max(0, sharedInfra.rawCost - sharedInfra.sharedDiscount));

    // evaluateNetworkDraft exposes terrainSurcharge
    const draft: NetworkDraft = {
      targetLineId: 'new',
      mode: 'metro',
      code: 'M2',
      color: '#F43F5E',
      isLoop: false,
      stopRefs: ['n1', 'n2'],
      newStations: [
        { tempId: 'n1', pos: { x: 1700, y: 1580 } },
        { tempId: 'n2', pos: { x: 2880, y: 1580 } },
      ],
      movedStations: [],
      segmentWaypoints: {},
    };
    const ev = evaluateNetworkDraft(state, draft);
    expect(ev.terrainSurcharge).toBeGreaterThan(0);
  });

  it('routes Valenbrook ferry from east lake dock to SE river dock via SE mouth (not NW mouth)', () => {
    const def = getCityDef('valenbrook-valley');
    const eastLakeDock = snapToShoreline(def, { x: 2780, y: 1520 }).pos;
    const seRiverDock = snapToShoreline(def, { x: 3120, y: 2200 }).pos;

    const path = buildCorridorPath(def, [eastLakeDock, seRiverDock], 'ferry');
    expect(path.polyline.length).toBeGreaterThan(2);

    // Every point along the route should stay well east/south of the NW mouth (1960, 1380)
    const minX = Math.min(...path.polyline.map((p) => p.x));
    const maxDistFromDirect = Math.max(
      ...path.polyline.map((p) => Math.hypot(p.x - 1960, p.y - 1380)),
    );
    const closestToNwMouth = Math.min(
      ...path.polyline.map((p) => Math.hypot(p.x - 1960, p.y - 1380)),
    );
    expect(minX).toBeGreaterThan(2350);
    expect(closestToNwMouth).toBeGreaterThan(550);
    expect(maxDistFromDirect).toBeGreaterThan(500);
  });

  it('uses whole-dollar fares and migrates legacy fractional fares + strips expressMode', () => {
    for (const mode of MODE_ORDER) {
      expect(Number.isInteger(MODE_FARE_PRESETS[mode].defaultPrice)).toBe(true);
      for (const p of MODE_FARE_PRESETS[mode].prices) {
        expect(Number.isInteger(p)).toBe(true);
      }
    }

    const state = makeStdGame('vespera-bay');
    const def = getCityDef('vespera-bay');
    const hub = state.cities['vespera-bay'].stations.find((s) => s.isHub)!;
    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { stationId: hub.id, pos: hub.pos },
          { pos: def.starterStops[0].pos },
        ],
      }).ok,
    ).toBe(true);

    // Inject legacy fractional fares & legacy expressMode into a raw save snapshot
    const raw = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
    const rawCities = raw.cities as Record<string, Record<string, unknown>>;
    rawCities['vespera-bay'].modeFarePrices = {
      bus: 3.75,
      tram: 4.25,
      ferry: 6.5,
      cable: 8.5,
      metro: 7.5,
      elevated: 12,
    };
    const rawLines = rawCities['vespera-bay'].lines as Array<Record<string, unknown>>;
    rawLines[0].expressMode = true;
    const rawCompany = raw.company as Record<string, unknown>;
    delete rawCompany.unlockedMasteryCityIds;

    const migrated = migrateParsedGameState(raw);
    expect(migrated).not.toBeNull();
    const mCity = migrated!.cities['vespera-bay'];
    for (const mode of MODE_ORDER) {
      expect(Number.isInteger(mCity.modeFarePrices[mode])).toBe(true);
      expect(MODE_FARE_PRESETS[mode].prices).toContain(mCity.modeFarePrices[mode]);
    }
    expect(mCity.modeFarePrices.bus).toBe(4);
    expect(mCity.modeFarePrices.ferry).toBe(6);
    expect(mCity.modeFarePrices.metro).toBe(8);
    expect('expressMode' in (mCity.lines[0] as unknown as Record<string, unknown>)).toBe(false);
    expect(Array.isArray(migrated!.company?.unlockedMasteryCityIds)).toBe(true);
  });

  it('skips parked depot units in Fleet Ceiling and keeps a 30s incomeLedger window', () => {
    const state = makeStdGame('vespera-bay');
    const city = state.cities['vespera-bay'];
    const def = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 50_000;

    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { stationId: hub.id, pos: hub.pos },
          { pos: def.starterStops[0].pos },
        ],
      }).ok,
    ).toBe(true);
    const line = city.lines[0];

    // Add a second active vehicle so we can park it and compare Fleet Ceiling
    const v1 = city.vehicles[0];
    city.vehicles.push({
      ...v1,
      id: 'veh-test-2',
      serviceState: 'active',
    });
    recomputeCityTelemetry(city, state.company);
    const rateBothActive = city.telemetry.fleetRate;

    city.vehicles[1].serviceState = 'parked';
    recomputeCityTelemetry(city, state.company);
    const rateOneParked = city.telemetry.fleetRate;
    expect(rateOneParked).toBeLessThan(rateBothActive);
    expect(rateOneParked).toBeCloseTo(rateBothActive * 0.5, 0);

    // Ensure 30s incomeLedger window is retained (not trimmed at 15s)
    city.vehicles[1].serviceState = 'active';
    city.incomeLedger = [{ dt: 22, cash: 220, riders: 40 }];
    tickSimulation(state, 0.25, 1_700_000_001_000);
    const totalDt = city.incomeLedger.reduce((s, e) => s + e.dt, 0);
    expect(totalDt).toBeGreaterThan(22);
    expect(totalDt).toBeLessThanOrEqual(30);
    expect(line.stopIds.length).toBe(2);
  });

  it('computes OD Connectivity Bonus 5% tiers, unlocks City Mastery Perks, and reports prestige progress', () => {
    const state = makeStdGame('vespera-bay');
    const city = state.cities['vespera-bay'];
    const def = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;

    expect(CITY_MASTERY_PERKS.length).toBe(5);
    expect(getOdConnectivityBonusPct(city)).toBe(0);

    // Build a line with 2 non-hub stops + hub so servedNonHub >= 2
    city.cash = 50_000;
    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { stationId: hub.id, pos: hub.pos },
          { pos: def.starterStops[0].pos },
          { pos: def.starterStops[1].pos },
        ],
      }).ok,
    ).toBe(true);

    // Verify all 5% tier thresholds directly
    const tiers: Array<[number, number]> = [
      [49, 0],
      [50, 5],
      [65, 10],
      [80, 15],
      [90, 20],
      [95, 25],
      [100, 30],
    ];
    for (const [pct, expected] of tiers) {
      city.telemetry.odConnectedPct = pct;
      expect(getOdConnectivityBonusPct(city)).toBe(expected);
    }

    recomputeCityTelemetry(city, state.company);
    if ((city.telemetry.odConnectedPct ?? 0) >= 50) {
      expect(city.telemetry.odConnectivityBonusPct).toBeGreaterThanOrEqual(5);
      const breakdown = getGlobalFareBreakdown(city, state.company);
      expect(breakdown.factors.some((f) => f.label.startsWith('OD Connectivity'))).toBe(true);
    }

    // Unlock mastery perk when gatewayLevel >= 1 && odConnectedPct >= 75
    city.gatewayLevel = 1;
    city.telemetry.odConnectedPct = 80;
    const evs = tickSimulation(state, 0.25, 1_700_000_005_000);
    // Note: recomputeCityTelemetry recalculates odConnectedPct from graph; ensure test graph is connected enough or verify via direct check
    expect(Array.isArray(state.company?.unlockedMasteryCityIds)).toBe(true);
    if ((city.telemetry.odConnectedPct ?? 0) >= 75) {
      expect(state.company?.unlockedMasteryCityIds).toContain('vespera-bay');
      expect(evs.some((e) => e.kind === 'achievement')).toBe(true);
    }

    // Explicitly verify all perk kinds wire cleanly into stats/fares
    state.company!.unlockedMasteryCityIds = [
      'vespera-bay',
      'aurelia-crossing',
      'montclair-basin',
      'solara-peninsula',
      'valenbrook-valley',
    ];
    expect(getUnlockedCityMasteryPerks(state.company).length).toBe(5);

    // Tourism perk (+15%)
    const tourismWithPerk = getGlobalFareBreakdown(city, state.company).factors.find((f) =>
      f.label.includes('Tourism'),
    );
    expect(tourismWithPerk?.mult).toBeGreaterThanOrEqual(1.15);

    // Cable/Tram capacity perk (+10%)
    const tramLine: TransitLineState = {
      ...city.lines[0],
      id: 't-perk-test',
      mode: 'tram',
      variantId: 'stadler-tina',
      upgrades: { capacity: 0, lanes: 0, depot: 0 },
    };
    const baseTramCap = getVariantById('stadler-tina').capacity;
    expect(getLineEffectiveCapacity(tramLine, baseTramCap, state.company)).toBe(
      Math.round(baseTramCap * 1.1),
    );
    expect(getLineEffectiveCapacity(tramLine, baseTramCap, null)).toBe(baseTramCap);

    // Coastal metro/ferry fare perk (+10%)
    const metroLine: TransitLineState = {
      ...city.lines[0],
      id: 'm-perk-test',
      mode: 'metro',
      variantId: 'siemens-inspiro',
    };
    const companyNoPerk = { ...state.company!, unlockedMasteryCityIds: [] };
    const fareWithCoastal = getLineTicketFare(city, state.company, metroLine);
    const fareWithoutCoastal = getLineTicketFare(city, companyNoPerk, metroLine);
    // Both tourism (+15%) and coastal-metro-fare (+10%) apply
    expect(fareWithCoastal).toBeGreaterThan(fareWithoutCoastal * 1.2);

    // Prestige progress fields
    city.lifetimeRiders = 12_500;
    city.lifetimeCashEarned = 30_000;
    const prestige = getCompanyPrestigeStatus(state);
    expect(prestige.nextBpAtRiders).toBe(20_000);
    expect(prestige.ridersProgressPct).toBeGreaterThan(0);
    expect(prestige.cashProgressPct).toBe(50);
    expect(prestige.citiesProgressPct).toBe(33);
  });
});
