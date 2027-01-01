import { describe, expect, it } from 'vitest';
import {
  MASTERPLAN_UPGRADES,
  MODE_DEPOT_META,
  RELOCATION_COST,
  SCENARIO_DEFS,
  STARTING_CASH_HARD,
  STARTING_CASH_STANDARD,
  TRANSIT_COLORS,
} from './catalog';
import { getCityDef } from './cities';
import {
  applyNetworkDraft,
  buyMasterplanUpgrade,
  buyVehicle,
  computeMoraleBreakdown,
  computeTrafficIndex,
  createLineWithStops,
  createNewGame,
  emergencyRelief,
  evaluateDepotPlacement,
  getLineTrafficSpeedMult,
  getMaxLineLaneLevel,
  getScaledCost,
  getScenarioProgress,
  getTariffPolicyEffects,
  moveDepot,
  moveStation,
  placeDepot,
  resetCity,
  setCityTariffPolicy,
  setModeFarePrice,
  tickSimulation,
  triggerCompanyPrestige,
} from './engine';
import { findOffRoadDepotSpot, generateStationName } from './placement';
import { parseGameState, serializeGameState } from './storage';
import type { NetworkDraft } from './types';

function makeStdGame(cityId: 'vespera-bay' | 'montclair-basin' | 'valenbrook-valley' = 'vespera-bay') {
  return createNewGame({
    companyName: 'v015 Transit Co',
    emblem: 'compass',
    liveryColor: TRANSIT_COLORS[0].hex,
    startingCityId: cityId,
    startingMode: 'bus',
    startingVariantId: 'solaris-urbino-12',
  });
}

describe('Idle Transit v0.15.0 Simulation & Data', () => {
  it('removes staff/dispatchers completely and strips legacy dispatchers on migration', () => {
    const state = makeStdGame();
    const city = state.cities['vespera-bay'];
    expect((city as unknown as Record<string, unknown>).dispatchers).toBeUndefined();

    // Inject legacy dispatchers array into serialized save and verify migration strips it
    const raw = JSON.parse(serializeGameState(state)) as Record<string, unknown>;
    const rawCities = raw.cities as Record<string, Record<string, unknown>>;
    rawCities['vespera-bay'].dispatchers = [
      {
        id: 'marta-vance',
        hired: true,
        level: 3,
        activeRemainingSec: 10,
        cooldownRemainingSec: 20,
        assignedTargetId: null,
      },
    ];
    const migrated = parseGameState(JSON.stringify(raw));
    expect(migrated).not.toBeNull();
    expect((migrated!.cities['vespera-bay'] as unknown as Record<string, unknown>).dispatchers).toBeUndefined();

    // emergencyRelief emits 'notice' instead of 'dispatcher'
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 10000;
    const lineRes = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos },
        { stationId: hub.id, pos: hub.pos },
      ],
    });
    expect(lineRes.ok).toBe(true);
    const st = city.stations.find((s) => !s.isHub && !s.isInternationalGateway)!;
    st.queue = st.capacity;
    st.crisisActive = true;
    const evs = emergencyRelief(state, st.id);
    expect(evs.length).toBe(1);
    expect(evs[0].kind).toBe('notice');
  });

  it('decouples Research dedicated-lanes from city sharedLaneLevel and uses -12% traffic calming', () => {
    const mpDef = MASTERPLAN_UPGRADES.find((u) => u.id === 'dedicated-lanes')!;
    expect(mpDef.name).toBe('Traffic Signals & Calming');
    expect(mpDef.perRankLabel).toBe('-12% Traffic');

    const state = makeStdGame();
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 20000;
    state.company!.blueprints = 10;

    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { pos: vbDef.starterStops[0].pos },
          { stationId: hub.id, pos: hub.pos },
        ],
      }).ok
    ).toBe(true);

    const b1 = city.lines[0];
    city.clockHour = 8.0; // morning rush so traffic is high
    const trafficBefore = computeTrafficIndex(city, state.company);
    city.trafficIndex = 80;
    const speedBefore = getLineTrafficSpeedMult(city, b1, state.company);

    expect(getMaxLineLaneLevel(state.company, 'bus')).toBe(2);
    expect(buyMasterplanUpgrade(state, 'dedicated-lanes').ok).toBe(true);
    expect(getMaxLineLaneLevel(state.company, 'bus')).toBe(3);

    // At identical traffic index with sharedLaneLevel=0 and line.upgrades.lanes=0,
    // research MUST NOT grant free priority-lane protection.
    city.trafficIndex = 80;
    const speedAfter = getLineTrafficSpeedMult(city, b1, state.company);
    expect(speedAfter).toBe(speedBefore);

    // Research still reduces ambient road congestion by -12% per rank
    const trafficAfter = computeTrafficIndex(city, state.company);
    expect(trafficAfter).toBeLessThan(trafficBefore);
  });

  it('uses $6,000 standard starting cash and $4,000 hard mode across new game, reset, and prestige', () => {
    expect(STARTING_CASH_STANDARD).toBe(6000);
    expect(STARTING_CASH_HARD).toBe(4000);
    for (const def of SCENARIO_DEFS) {
      expect(def.startingCash).toBe(STARTING_CASH_STANDARD);
    }

    const std = makeStdGame();
    expect(std.cities['vespera-bay'].cash).toBe(6000);
    expect(std.cities['aurelia-crossing'].cash).toBe(6000);

    const hard = createNewGame({
      companyName: 'Hard Mode Co',
      emblem: 'flame',
      liveryColor: TRANSIT_COLORS[2].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      gameMode: 'hard',
    });
    expect(hard.cities['vespera-bay'].cash).toBe(4000);
    expect(hard.cities['aurelia-crossing'].cash).toBe(4000);

    hard.cities['vespera-bay'].cash = 100;
    expect(resetCity(hard, 'vespera-bay').ok).toBe(true);
    expect(hard.cities['vespera-bay'].cash).toBe(4000);

    hard.cities['vespera-bay'].gatewayLevel = 1;
    hard.cities['aurelia-crossing'].gatewayLevel = 1;
    hard.cities['montclair-basin'].gatewayLevel = 1;
    hard.cities['vespera-bay'].lifetimeRiders = 20_000;
    hard.cities['vespera-bay'].lifetimeCashEarned = 2_000_000;
    expect(triggerCompanyPrestige(hard).ok).toBe(true);
    expect(hard.cities['vespera-bay'].cash).toBe(4000 + 300);
  });

  it('enforces max 1 station per landmark and max 1 per district prefix in generateStationName', () => {
    const vbDef = getCityDef('vespera-bay');
    const lm = vbDef.landmarks[0];
    const existing = new Set<string>();

    const first = generateStationName('Civic Center', existing, vbDef, { x: lm.pos.x + 10, y: lm.pos.y + 10 });
    existing.add(first);

    // Second station right next to the SAME landmark must NOT pick another candidate from that landmark
    const second = generateStationName('Civic Center', existing, vbDef, { x: lm.pos.x + 15, y: lm.pos.y + 15 });
    const lmShort = lm.name.replace(/^(St\.\s+\S+\s+|Grand\s+|Old\s+|Royal\s+|Central\s+)/i, '').split(' ')[0];
    expect(second.startsWith(`${lmShort} `)).toBe(false);
    expect(second).not.toBe(lm.name);

    // Generate 35 names with same district name — prefix count stays <= 1
    const prefixCounts = new Map<string, number>();
    for (let i = 0; i < 35; i++) {
      const name = generateStationName('Financial Core', existing, vbDef, {
        x: 350 + i * 85,
        y: 500 + (i % 4) * 160,
      });
      existing.add(name);
      const prefix = name.split(' ')[0];
      prefixCounts.set(prefix, (prefixCounts.get(prefix) ?? 0) + 1);
    }
    expect(prefixCounts.get('Financial') ?? 0).toBeLessThanOrEqual(1);
  });

  it('auto-renames non-custom stations moved > 60px in moveStation and applyNetworkDraft while preserving custom names', () => {
    const state = makeStdGame();
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 25000;

    const res = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos },
        { stationId: hub.id, pos: hub.pos },
      ],
    });
    expect(res.ok).toBe(true);
    const line = city.lines[0];
    const st = city.stations.find((s) => !s.isHub && !s.isInternationalGateway)!;
    const origName = st.name;

    // Move > 60px within same district via moveStation
    const targetX = st.pos.x + 160;
    const targetY = st.pos.y + 40;
    const mv = moveStation(state, st.id, targetX, targetY, true);
    expect(mv.ok).toBe(true);
    expect(st.name).not.toBe(origName);

    // Move > 60px via applyNetworkDraft auto-renames when !customNamed
    const nameBeforeDraft = st.name;
    const draft: NetworkDraft = {
      targetLineId: line.id,
      mode: 'bus',
      code: line.code,
      color: line.color,
      isLoop: false,
      stopRefs: [...line.stopIds],
      newStations: [],
      movedStations: [
        {
          stationId: st.id,
          pos: { x: st.pos.x - 160, y: st.pos.y - 30 },
        },
      ],
      segmentWaypoints: {},
    };
    const applied = applyNetworkDraft(state, draft);
    expect(applied.ok).toBe(true);
    expect(st.name).not.toBe(nameBeforeDraft);

    // Preserve customNamed station on moveStation and applyNetworkDraft
    st.customNamed = true;
    st.name = 'My Custom Terminal';
    expect(moveStation(state, st.id, st.pos.x + 140, st.pos.y + 20, true).ok).toBe(true);
    expect(st.name).toBe('My Custom Terminal');
    const draftCustom: NetworkDraft = {
      targetLineId: line.id,
      mode: 'bus',
      code: line.code,
      color: line.color,
      isLoop: false,
      stopRefs: [...line.stopIds],
      newStations: [],
      movedStations: [{ stationId: st.id, pos: { x: st.pos.x - 140, y: st.pos.y - 20 } }],
      segmentWaypoints: {},
    };
    expect(applyNetworkDraft(state, draftCustom).ok).toBe(true);
    expect(st.name).toBe('My Custom Terminal');
  });

  it('applies tariff policy trade-offs and keeps blank cities at 70% happiness even with $0 flat fares', () => {
    expect(getTariffPolicyEffects({ model: 'flat', extraZoneStep: 0.2, distanceRatePerKm: 0.5 })).toEqual({
      yieldHint: '1.00× base',
      demandMult: 1.0,
      moraleDelta: 5,
      moraleLabel: 'Flat fare simplicity',
    });
    expect(getTariffPolicyEffects({ model: 'zone', extraZoneStep: 0.5, distanceRatePerKm: 0.5 }).demandMult).toBe(0.89);
    expect(getTariffPolicyEffects({ model: 'zone', extraZoneStep: 0.35, distanceRatePerKm: 0.5 }).moraleDelta).toBe(-3);
    expect(getTariffPolicyEffects({ model: 'distance', extraZoneStep: 0.2, distanceRatePerKm: 0.5 }).moraleDelta).toBe(1);
    expect(getTariffPolicyEffects({ model: 'distance', extraZoneStep: 0.2, distanceRatePerKm: 1.0 }).moraleDelta).toBe(-2);
    expect(getTariffPolicyEffects({ model: 'distance', extraZoneStep: 0.2, distanceRatePerKm: 1.5 }).demandMult).toBe(0.88);

    const state = makeStdGame();
    const city = state.cities['vespera-bay'];
    setModeFarePrice(state, 'bus', 0);
    setCityTariffPolicy(state, { model: 'flat' });

    const blankMorale = computeMoraleBreakdown(city, state.company);
    expect(blankMorale.target).toBe(70);
    expect(blankMorale.factors.some((f) => f.label === 'No active service yet')).toBe(true);
    expect(blankMorale.factors.some((f) => f.label === 'Free fares')).toBe(false);
    expect(blankMorale.factors.some((f) => f.label === 'Flat fare simplicity')).toBe(false);

    // Once a line AND vehicle exist, tariff demandMult & morale factors apply
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 15000;
    expect(
      createLineWithStops(state, {
        mode: 'bus',
        stops: [
          { pos: vbDef.starterStops[0].pos },
          { stationId: hub.id, pos: hub.pos },
        ],
      }).ok
    ).toBe(true);
    const line = city.lines[0];
    const st = city.stations.find((s) => !s.isHub && !s.isInternationalGateway)!;
    const demandFlat = st.effectiveDemandPerMin;
    setCityTariffPolicy(state, { model: 'zone', extraZoneStep: 0.5 });
    expect(st.effectiveDemandPerMin).toBeLessThan(demandFlat);

    expect(buyVehicle(state, line.id).ok).toBe(true);
    const activeMorale = computeMoraleBreakdown(city, state.company);
    expect(activeMorale.factors.some((f) => f.label === 'Free fares')).toBe(true);
    expect(activeMorale.factors.some((f) => f.label === 'Steep zone surcharge' && f.delta === -7)).toBe(true);
  });

  it('evaluates multi-objective scenarios including odConnected and netIncome', () => {
    for (const def of SCENARIO_DEFS) {
      expect(def.goal.objectives?.length).toBeGreaterThanOrEqual(2);
    }

    const scen = createNewGame({
      companyName: 'Alpine Charter',
      emblem: 'tram',
      liveryColor: TRANSIT_COLORS[3].hex,
      startingCityId: 'valenbrook-valley',
      startingMode: 'tram',
      startingVariantId: 'stadler-tina',
      scenarioId: 'valenbrook-alpine',
    });
    const city = scen.cities['valenbrook-valley'];
    city.telemetry.odConnectedPct = 80;
    const p1 = getScenarioProgress(scen)!;
    expect(p1.objectives.length).toBe(2);
    expect(p1.objectives[0].met).toBe(false); // 4 lines unmet
    expect(p1.objectives[1].met).toBe(true); // 75% OD met
    expect(p1.completed).toBe(false);
    expect(p1.label).toBe('Operate 4 lines');
    tickSimulation(scen, 0.25, 2000);
    expect(scen.company?.scenarioCompleted).toBe(false);

    // Also verify netIncome objective in vespera-rush-sprint
    const rush = createNewGame({
      companyName: 'Rush Co',
      emblem: 'anchor',
      liveryColor: TRANSIT_COLORS[1].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      scenarioId: 'vespera-rush-sprint',
    });
    const rushCity = rush.cities['vespera-bay'];
    rushCity.morale = 95;
    rushCity.lifetimeRiders = 3500;
    rushCity.telemetry.netCashPerSec = 12;
    const rp = getScenarioProgress(rush)!;
    expect(rp.objectives.length).toBe(3);
    expect(rp.objectives[2].met).toBe(false);
    expect(rp.label).toBe('Earn $25/s net income');
    expect(rp.completed).toBe(false);
  });

  it('exposes pure evaluateDepotPlacement matching placeDepot and moveDepot rules', () => {
    const state = makeStdGame();
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    city.cash = 20000;

    // Out-of-bounds invalid site
    const badEval = evaluateDepotPlacement(state, { x: -500, y: -500 }, 'bus');
    expect(badEval.valid).toBe(false);
    expect(placeDepot(state, { x: -500, y: -500 }, 'bus').ok).toBe(false);

    // Valid off-road spot matches placeDepot cost & snapped pos without mutating state
    const hub = city.stations.find((s) => s.isHub)!;
    const spot = findOffRoadDepotSpot(vbDef, hub.pos, city.stations, city.depots, hub.districtId);
    const buildEval = evaluateDepotPlacement(state, spot, 'bus');
    expect(buildEval.valid).toBe(true);
    expect(buildEval.cost).toBe(MODE_DEPOT_META.bus.baseCost);
    expect(city.depots.length).toBe(0);

    const placed = placeDepot(state, spot, 'bus');
    expect(placed.ok).toBe(true);
    expect(city.depots.length).toBe(1);
    const depot = city.depots[0];
    expect(depot.pos).toEqual(buildEval.pos);

    // Moving onto itself is valid because movingDepotId is self-excluded
    const selfMoveEval = evaluateDepotPlacement(state, depot.pos, 'bus', depot.id);
    expect(selfMoveEval.valid).toBe(true);
    expect(selfMoveEval.cost).toBe(getScaledCost(RELOCATION_COST, state.company));
    const cashBeforeMove = city.cash;
    expect(moveDepot(state, depot.id, depot.pos).ok).toBe(true);
    expect(cashBeforeMove - city.cash).toBe(selfMoveEval.cost);

    // Placing a NEW depot on top of the existing depot is invalid
    const overlapBuild = evaluateDepotPlacement(state, depot.pos, 'bus');
    expect(overlapBuild.valid).toBe(false);
  });
});
