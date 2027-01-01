import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_TARIFF_POLICY,
  MODE_ORDER,
  SCENARIO_DEFS,
  TRANSIT_COLORS,
  VEHICLE_VARIANTS,
  ZONE_MULTIPLIERS,
} from './catalog';
import { getCityDef } from './cities';
import {
  buyMasterplanUpgrade,
  buyVehicle,
  computeMoraleBreakdown,
  createLineWithStops,
  createNewGame,
  getCityPriorityLaneCost,
  getLineFareReceipt,
  getLineTicketFare,
  getLineZoneInfo,
  getScenarioProgress,
  placeDepot,
  resetCity,
  setCityTariffPolicy,
  tickSimulation,
  toggleUnlimitedCash,
  unlockDistrict,
  unlockTechMode,
  upgradeCityPriorityLanes,
  upgradeLine,
  upgradeStage,
} from './engine';
import { generateStationName } from './placement';
import {
  MAX_SAVE_SLOTS,
  PROFILE_KEY,
  SLOTS_INDEX_KEY,
  cloneSaveSlot,
  createNewSlotId,
  deleteSaveSlot,
  getActiveSlotId,
  getGlobalProfile,
  listSaveSlots,
  loadGameFromSlot,
  recordScenarioCompleted,
  saveGameToSlot,
  setActiveSlotId,
} from './slots';
import { SAVE_STORAGE_KEY, serializeGameState, serializeLeanBackup } from './storage';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

describe('Idle Transit v0.13.0 core systems', () => {
  const prevLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: prevLocalStorage,
      configurable: true,
      writable: true,
    });
  });

  it('starts every city completely blank (Hub + Gateway only, 0 lines, 0 vehicles, 0 depots)', () => {
    const state = createNewGame({
      companyName: 'Blank Canvas Transit',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });

    expect(ZONE_MULTIPLIERS).toEqual([1, 1.0, 1.35, 1.75, 2.15]);
    expect(DEFAULT_TARIFF_POLICY.model).toBe('zone');

    const startCity = state.cities['vespera-bay'];
    expect(startCity.lines.length).toBe(0);
    expect(startCity.vehicles.length).toBe(0);
    expect(startCity.depots.length).toBe(0);
    expect(startCity.stations.length).toBe(2);
    expect(startCity.stations.some((s) => s.isHub)).toBe(true);
    expect(startCity.stations.some((s) => s.isInternationalGateway)).toBe(true);
    expect(startCity.cash).toBe(6000);
    expect(startCity.tariffPolicy).toEqual(DEFAULT_TARIFF_POLICY);
    expect(startCity.sharedLaneLevel).toBe(0);

    const otherCity = state.cities['aurelia-crossing'];
    expect(otherCity.lines.length).toBe(0);
    expect(otherCity.vehicles.length).toBe(0);
    expect(otherCity.depots.length).toBe(0);
    expect(otherCity.cash).toBe(6000);
  });

  it('resetCity rebuilds only that city to blank while keeping company progress and other cities', () => {
    const state = createNewGame({
      companyName: 'Resettable Transit',
      emblem: 'tram',
      liveryColor: TRANSIT_COLORS[1].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const company = state.company!;
    company.blueprints = 20;
    company.prestigeCount = 2;
    company.unlockedAchievementIds = ['test-ach'];
    expect(buyMasterplanUpgrade(state, 'platform-cap').ok).toBe(true);
    expect(unlockTechMode(state, 'tram').ok).toBe(true);

    const vb = state.cities['vespera-bay'];
    const ac = state.cities['aurelia-crossing'];
    ac.cash = 77777;
    ac.lifetimeRiders = 4500;
    vb.cash = 50000;
    const vbDef = getCityDef('vespera-bay');
    const hub = vb.stations.find((s) => s.isHub)!;
    const lineRes = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos, name: 'Stop A' },
        { stationId: hub.id, pos: hub.pos },
        { pos: vbDef.starterStops[1].pos, name: 'Stop B' },
      ],
    });
    expect(lineRes.ok).toBe(true);
    expect(vb.lines.length).toBe(1);

    const blueprintsBefore = company.blueprints;
    const rankBefore = company.masterplanRanks['platform-cap'];
    const modesBefore = [...company.unlockedTechModes];

    const res = resetCity(state, 'vespera-bay');
    expect(res.ok).toBe(true);

    const vbAfter = state.cities['vespera-bay'];
    expect(vbAfter.lines.length).toBe(0);
    expect(vbAfter.vehicles.length).toBe(0);
    expect(vbAfter.depots.length).toBe(0);
    expect(vbAfter.stations.length).toBe(2);

    // Company progression & other city untouched
    expect(company.blueprints).toBe(blueprintsBefore);
    expect(company.prestigeCount).toBe(2);
    expect(company.unlockedAchievementIds).toEqual(['test-ach']);
    expect(company.masterplanRanks['platform-cap']).toBe(rankBefore);
    expect(company.unlockedTechModes).toEqual(modesBefore);
    expect(state.cities['aurelia-crossing'].cash).toBe(77777);
    expect(state.cities['aurelia-crossing'].lifetimeRiders).toBe(4500);
  });

  it('applies Hard, Smooth (allUnlocked + unlimitedCash toggle + noCrises/noWear), and Scenario modifiers', () => {
    // Hard mode
    const hard = createNewGame({
      companyName: 'Hard Rail',
      emblem: 'flame',
      liveryColor: TRANSIT_COLORS[2].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      gameMode: 'hard',
    });
    expect(hard.company?.gameMode).toBe('hard');
    expect(hard.company?.ruleModifiers?.demandMult).toBe(1.35);
    expect(hard.company?.ruleModifiers?.crisisGraceSec).toBe(7);
    expect(hard.company?.ruleModifiers?.fineMult).toBe(1.75);
    expect(hard.company?.ruleModifiers?.wearMult).toBe(1.4);
    expect(hard.company?.ruleModifiers?.costMult).toBe(1.25);

    // Smooth mode
    const smooth = createNewGame({
      companyName: 'Smooth Sandbox',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[3].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      gameMode: 'smooth',
    });
    const sc = smooth.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    expect(smooth.company?.ruleModifiers?.allUnlocked).toBe(true);
    expect(smooth.company?.ruleModifiers?.noCrises).toBe(true);
    expect(smooth.company?.ruleModifiers?.noWear).toBe(true);
    expect(smooth.company?.ruleModifiers?.unlimitedCash).toBe(true);
    expect(smooth.company?.unlockedTechModes).toEqual(MODE_ORDER);
    expect(smooth.company?.unlockedVariantIds.length).toBe(VEHICLE_VARIANTS.length);
    expect(sc.unlockedDistrictIds.length).toBe(vbDef.districts.length);
    expect(sc.gatewayLevel).toBe(1);
    expect(sc.cash).toBeGreaterThanOrEqual(999_999_999);

    // Unlimited cash never deducts below $999,999,999
    expect(upgradeStage(smooth, 'concourse').ok).toBe(true);
    expect(sc.cash).toBeGreaterThanOrEqual(999_999_999);

    // Toggle unlimited cash off -> finite budget deducts normally
    const togOff = toggleUnlimitedCash(smooth);
    expect(togOff.ok).toBe(true);
    expect(togOff.enabled).toBe(false);
    const cashBefore = sc.cash;
    expect(upgradeStage(smooth, 'hub').ok).toBe(true);
    expect(sc.cash).toBeLessThan(cashBefore);

    // Toggle back on -> floored at $999,999,999
    const togOn = toggleUnlimitedCash(smooth);
    expect(togOn.ok).toBe(true);
    expect(togOn.enabled).toBe(true);
    expect(sc.cash).toBeGreaterThanOrEqual(999_999_999);

    // Smooth mode prevents crisis & wear
    const gw = sc.stations.find((s) => s.isInternationalGateway)!;
    gw.queue = gw.capacity;
    for (let i = 0; i < 60; i++) tickSimulation(smooth, 0.25, 1000 + i * 250);
    expect(gw.crisisActive).toBe(false);
    expect(gw.finePerSec).toBe(0);

    // Scenario: aurelia-no-bus forbids buses
    expect(SCENARIO_DEFS.length).toBe(4);
    const scenNoBus = createNewGame({
      companyName: 'Lagoon Charter',
      emblem: 'anchor',
      liveryColor: TRANSIT_COLORS[4].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      scenarioId: 'aurelia-no-bus',
    });
    expect(scenNoBus.activeCityId).toBe('aurelia-crossing');
    expect(scenNoBus.cities['aurelia-crossing'].cash).toBe(6000);
    expect(scenNoBus.company?.unlockedTechModes).not.toContain('bus');
    const acDef = getCityDef('aurelia-crossing');
    const acHub = scenNoBus.cities['aurelia-crossing'].stations.find((s) => s.isHub)!;
    const busBlocked = createLineWithStops(scenNoBus, {
      mode: 'bus',
      stops: [
        { pos: acDef.starterStops[0].pos },
        { stationId: acHub.id, pos: acHub.pos },
      ],
    });
    expect(busBlocked.ok).toBe(false);
    expect(busBlocked.reason).toMatch(/restricted/i);

    // Scenario completion triggers recordScenarioCompleted & sets scenarioCompleted
    const scenCash = createNewGame({
      companyName: 'Frugal Metro',
      emblem: 'crown',
      liveryColor: TRANSIT_COLORS[5].hex,
      startingCityId: 'montclair-basin',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
      scenarioId: 'montclair-frugal',
    });
    expect(scenCash.cities['montclair-basin'].overdraftFloor).toBe(0);
    scenCash.cities['montclair-basin'].cash = 30000;
    tickSimulation(scenCash, 0.25, 1900);
    expect(getScenarioProgress(scenCash)?.completed).toBe(false);
    scenCash.cities['montclair-basin'].lifetimeRiders = 5000;
    tickSimulation(scenCash, 0.25, 2000);
    const prog = getScenarioProgress(scenCash);
    expect(prog?.completed).toBe(true);
    expect(scenCash.company?.scenarioCompleted).toBe(true);
    expect(getGlobalProfile().completedScenarioIds).toContain('montclair-frugal');

    // Scenario with unlimitedCash=false + placeDepot/buyVehicle/unlockDistrict coverage
    const lockedDist = getCityDef('montclair-basin').districts.find((d) => !d.starterUnlocked)!;
    expect(unlockDistrict(scenCash, lockedDist.id).ok).toBe(true);
    const depCheck = placeDepot(scenCash, { x: 0, y: 0 }, 'bus');
    expect(typeof depCheck.ok).toBe('boolean');
    expect(buyVehicle(scenCash, 'missing-line').ok).toBe(false);
  });

  it('manages multi-slot saves, cloning, deletion, global profile, and v14 legacy migration', () => {
    const legacyState = createNewGame({
      companyName: 'Legacy Operator',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    legacyState.cities['vespera-bay'].cash = 5432;
    globalThis.localStorage.setItem(SAVE_STORAGE_KEY, serializeGameState(legacyState));

    // Auto-migrates legacy v14 save into slot-1 when index is missing
    const migratedSlots = listSaveSlots();
    expect(migratedSlots.length).toBe(1);
    expect(migratedSlots[0].slotId).toBe('slot-1');
    expect(migratedSlots[0].companyName).toBe('Legacy Operator');
    expect(migratedSlots[0].cash).toBe(5432);
    expect(globalThis.localStorage.getItem(SLOTS_INDEX_KEY)).not.toBeNull();

    const loaded = loadGameFromSlot('slot-1');
    expect(loaded?.company?.name).toBe('Legacy Operator');
    expect(loaded?.cities['vespera-bay'].cash).toBe(5432);

    // Clone & switch active slot
    const cloned = cloneSaveSlot('slot-1', 'Branch Copy');
    expect(cloned).not.toBeNull();
    expect(cloned?.label).toBe('Branch Copy');
    setActiveSlotId(cloned!.slotId);
    expect(getActiveSlotId()).toBe(cloned!.slotId);

    // Create additional slots up to MAX_SAVE_SLOTS
    for (let i = listSaveSlots().length; i < MAX_SAVE_SLOTS; i++) {
      const id = createNewSlotId();
      const s = createNewGame({
        companyName: `Slot Co ${i + 1}`,
        emblem: 'tram',
        liveryColor: TRANSIT_COLORS[i % TRANSIT_COLORS.length].hex,
        startingCityId: 'vespera-bay',
        startingMode: 'bus',
        startingVariantId: 'solaris-urbino-12',
      });
      saveGameToSlot(s, id, `Save ${i + 1}`);
    }
    expect(listSaveSlots().length).toBe(MAX_SAVE_SLOTS);
    expect(cloneSaveSlot('slot-1')).toBeNull();

    // Delete active slot resets activeSlotId cleanly
    expect(deleteSaveSlot(cloned!.slotId)).toBe(true);
    expect(listSaveSlots().length).toBe(MAX_SAVE_SLOTS - 1);
    expect(getActiveSlotId()).not.toBe(cloned!.slotId);

    // Global profile records completed scenarios
    recordScenarioCompleted('vespera-rush-sprint');
    expect(getGlobalProfile().completedScenarioIds).toContain('vespera-rush-sprint');
    expect(globalThis.localStorage.getItem(PROFILE_KEY)).not.toBeNull();
  });

  it('supports flat, zone, and distance tariff policies matching receipts plus flat-fare happiness bonus', () => {
    const state = createNewGame({
      companyName: 'Tariff Policy Co',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 10000;
    const res = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos },
        { stationId: hub.id, pos: hub.pos },
        { pos: vbDef.starterStops[1].pos },
      ],
    });
    expect(res.ok).toBe(true);
    const line = city.lines[0];
    expect(buyVehicle(state, line.id).ok).toBe(true);

    // Flat tariff
    setCityTariffPolicy(state, { model: 'flat' });
    const flatInfo = getLineZoneInfo(city, line);
    expect(flatInfo.model).toBe('flat');
    expect(flatInfo.zoneMult).toBe(1.0);
    expect(flatInfo.label).toBe('Flat');
    const flatReceipt = getLineFareReceipt(city, state.company, line);
    expect(flatReceipt.rawNetFare).toBeCloseTo(getLineTicketFare(city, state.company, line), 4);
    const flatMorale = computeMoraleBreakdown(city, state.company);
    expect(flatMorale.factors.some((f) => f.label === 'Flat fare simplicity' && f.delta === 5)).toBe(true);

    // Zone tariff with custom extraZoneStep
    setCityTariffPolicy(state, { model: 'zone', extraZoneStep: 0.5 });
    const zoneInfo = getLineZoneInfo(city, line);
    expect(zoneInfo.model).toBe('zone');
    expect(zoneInfo.zones).toBeGreaterThanOrEqual(2);
    expect(zoneInfo.zoneMult).toBeCloseTo(1 + (zoneInfo.zones - 1) * 0.5, 2);
    const zoneReceipt = getLineFareReceipt(city, state.company, line);
    expect(zoneReceipt.rawNetFare).toBeCloseTo(getLineTicketFare(city, state.company, line), 4);

    // Distance tariff
    setCityTariffPolicy(state, { model: 'distance', distanceRatePerKm: 1.5 });
    const distInfo = getLineZoneInfo(city, line);
    expect(distInfo.model).toBe('distance');
    expect(distInfo.distanceKm).toBeGreaterThan(0);
    expect(distInfo.label).toContain('km');
    const distReceipt = getLineFareReceipt(city, state.company, line);
    expect(distReceipt.rawNetFare).toBeCloseTo(getLineTicketFare(city, state.company, line), 4);
    expect(distReceipt.zoneMult).toBe(distInfo.zoneMult);
  });

  it('upgrades city-wide Surface Priority Lanes Lv 0->3 gated by Research and syncs surface lines', () => {
    const state = createNewGame({
      companyName: 'Priority Lane Co',
      emblem: 'tram',
      liveryColor: TRANSIT_COLORS[1].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 50000;
    const res = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos },
        { stationId: hub.id, pos: hub.pos },
      ],
    });
    expect(res.ok).toBe(true);
    const b1 = city.lines[0];

    expect(getCityPriorityLaneCost(city, state.company)).toBe(1200);
    expect(upgradeCityPriorityLanes(state).ok).toBe(true);
    expect(city.sharedLaneLevel).toBe(1);
    expect(b1.upgrades.lanes).toBe(1);

    expect(getCityPriorityLaneCost(city, state.company)).toBe(3200);
    expect(upgradeLine(state, b1.id, 'lanes').ok).toBe(true);
    expect(city.sharedLaneLevel).toBe(2);
    expect(b1.upgrades.lanes).toBe(2);

    // Lv 3 gated behind Research dedicated-lanes >= 1
    const lv3Blocked = upgradeCityPriorityLanes(state);
    expect(lv3Blocked.ok).toBe(false);
    expect(lv3Blocked.reason).toContain('Research');

    state.company!.blueprints = 10;
    expect(buyMasterplanUpgrade(state, 'dedicated-lanes').ok).toBe(true);
    expect(getCityPriorityLaneCost(city, state.company)).toBe(7500);
    expect(upgradeCityPriorityLanes(state).ok).toBe(true);
    expect(city.sharedLaneLevel).toBe(3);
    expect(b1.upgrades.lanes).toBe(3);
    expect(upgradeCityPriorityLanes(state).ok).toBe(false);
  });

  it('generates landmark-aware, mode-neutral urban station names with zero mode suffixes or prefix spam', () => {
    const vbDef = getCityDef('vespera-bay');
    const existing = new Set<string>();

    // Near St. Jude Opera landmark (740, 940)
    const operaName = generateStationName('Botanic West', existing, vbDef, { x: 750, y: 950 });
    expect(operaName).toContain('Opera');
    existing.add(operaName);

    // Generate 30 more names across map — zero mode suffixes, district prefix capped <= 2
    const bannedSuffixes = ['Ferry Dock', 'Underground', 'Gondola', 'Subway', 'Tube', 'Skyway'];
    const districtPrefixes = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const name = generateStationName('Financial Core', existing, vbDef, {
        x: 300 + i * 90,
        y: 400 + (i % 5) * 180,
      });
      expect(existing.has(name)).toBe(false);
      for (const banned of bannedSuffixes) {
        expect(name).not.toContain(banned);
      }
      const prefix = name.split(' ')[0];
      districtPrefixes.set(prefix, (districtPrefixes.get(prefix) ?? 0) + 1);
      existing.add(name);
    }
    expect(districtPrefixes.get('Financial') ?? 0).toBeLessThanOrEqual(1);
  });

  it('records 5m, 1h, 24h sim-time, and per-line history buffers and strips them in lean backups', () => {
    const state = createNewGame({
      companyName: 'History Ledger Co',
      emblem: 'compass',
      liveryColor: TRANSIT_COLORS[0].hex,
      startingCityId: 'vespera-bay',
      startingMode: 'bus',
      startingVariantId: 'solaris-urbino-12',
    });
    const city = state.cities['vespera-bay'];
    const vbDef = getCityDef('vespera-bay');
    const hub = city.stations.find((s) => s.isHub)!;
    city.cash = 10000;
    const res = createLineWithStops(state, {
      mode: 'bus',
      stops: [
        { pos: vbDef.starterStops[0].pos },
        { stationId: hub.id, pos: hub.pos },
        { pos: vbDef.starterStops[1].pos },
      ],
    });
    expect(res.ok).toBe(true);

    // Run 65s of simulation (260 × 0.25s) to populate 5m (6), 1h (1), 24h (17), and line buckets (6)
    for (let i = 0; i < 260; i++) {
      tickSimulation(state, 0.25, 1000 + i * 250);
    }
    expect((city.historyBuckets ?? []).length).toBeGreaterThanOrEqual(5);
    expect((city.historyBuckets ?? []).length).toBeLessThanOrEqual(30);
    expect((city.history1h ?? []).length).toBeGreaterThanOrEqual(1);
    expect((city.history1h ?? []).length).toBeLessThanOrEqual(60);
    expect((city.history24h ?? []).length).toBeGreaterThanOrEqual(10);
    expect((city.history24h ?? []).length).toBeLessThanOrEqual(48);
    expect((city.lines[0].historyBuckets ?? []).length).toBeGreaterThanOrEqual(5);
    expect((city.lines[0].historyBuckets ?? []).length).toBeLessThanOrEqual(24);

    // Lean backup strips history1h, history24h, historyBuckets, and line.historyBuckets
    const lean = JSON.parse(serializeLeanBackup(state)) as {
      appVersion: string;
      state: typeof state;
    };
    expect(lean.appVersion).toBe('0.14.0');
    expect(lean.state.cities['vespera-bay'].historyBuckets).toEqual([]);
    expect(lean.state.cities['vespera-bay'].history1h).toEqual([]);
    expect(lean.state.cities['vespera-bay'].history24h).toEqual([]);
    expect(lean.state.cities['vespera-bay'].lines[0].historyBuckets).toEqual([]);
  });
});
