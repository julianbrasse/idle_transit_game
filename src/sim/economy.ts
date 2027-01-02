import {
  ACHIEVEMENTS,
  BASE_LINE_VEHICLE_CAP,
  CATCHMENT_RADIUS,
  CITY_MASTERY_PERKS,
  COMPANY_PRESTIGE_REQ,
  DAY_PERIODS,
  DEFAULT_TARIFF_POLICY,
  DEPOT_AUTO_REPAIR_SEC,
  DEPOT_BAY_CAPACITY,
  DEPOT_BUILD_BASE_COST,
  DEPOT_TRACK_AUTO_MAINT_LEVEL,
  DEPOT_UPGRADE_COSTS,
  GATEWAY_MAX_LEVEL,
  GATEWAY_TRANSFER_LIMITS,
  GATEWAY_ZONE_BONUS,
  LANE_TIER_META,
  MAX_DEPOT_LEVEL,
  MAX_LINE_LANE_LEVEL,
  MODE_BASE_LINE_COST,
  MODE_DEPOT_META,
  MODE_FARE_PRESETS,
  MODE_META,
  MODE_STATION_COST,
  NEW_LINE_COST,
  OFFLINE_CAP_TIERS_SEC,
  PRIORITY_LANE_COSTS,
  SCHEDULE_FREQUENCIES,
  UPGRADE_COSTS,
  createDefaultModeFarePrices,
  createDefaultScheduleMatrix,
  getVariantById,
  getVariantsForMode,
  roundNiceCost,
} from './catalog';
import type {
  BottleneckStage,
  CityMasteryPerkDef,
  CityState,
  CompanyState,
  DayPeriod,
  GameState,
  MasterplanUpgradeId,
  MoraleFactor,
  RushPhase,
  ScheduleFrequency,
  StationState,
  TariffModel,
  TariffPolicy,
  TariffPolicyEffects,
  TransitLineState,
  TransitMode,
  VariantDef,
  Vec2,
} from './types';

export function formatMoney(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

export function formatRate(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1)}K/s`;
  return `${sign}$${abs.toFixed(abs >= 10 ? 0 : 1)}/s`;
}

export function roundDisplayFare(value: number): number {
  if (value <= 0) return 0;
  if (value < 10) return Math.round(value * 4) / 4;
  return Math.round(value);
}

export function formatFare(value: number): string {
  if (value <= 0) return '$0';
  const rounded = roundDisplayFare(value);
  if (rounded >= 1000) return `$${(rounded / 1000).toFixed(1)}K`;
  if (rounded >= 10 || Number.isInteger(rounded)) return `$${Math.round(rounded).toLocaleString()}`;
  return `$${rounded.toFixed(2)}`;
}

export function getMasterplanBonus(
  company: CompanyState | null,
  id: MasterplanUpgradeId,
  perRank: number,
): number {
  const rank = company?.masterplanRanks?.[id] ?? 0;
  return 1 + rank * perRank;
}

export function getOfflineCapSeconds(company: CompanyState | null): number | null {
  const rank = Math.max(0, Math.min(OFFLINE_CAP_TIERS_SEC.length - 1, company?.masterplanRanks?.['offline-cap'] ?? 0));
  const val = OFFLINE_CAP_TIERS_SEC[rank];
  return val === undefined ? 12 * 3600 : val;
}

export function getScaledCost(rawCost: number, company?: CompanyState | null): number {
  const mult = company?.ruleModifiers?.costMult ?? 1;
  return roundNiceCost(rawCost * mult);
}

export function getCityPriorityLaneCost(
  city: CityState,
  company?: CompanyState | null
): number {
  const nextLvl = (city.sharedLaneLevel ?? 0) + 1;
  if (nextLvl < 1 || nextLvl >= PRIORITY_LANE_COSTS.length) return 0;
  return getScaledCost(PRIORITY_LANE_COSTS[nextLvl], company);
}

export function getNewLineCost(city: CityState, mode: TransitMode): number {
  const existing = city.lines.filter((l) => l.mode === mode).length;
  const base = MODE_BASE_LINE_COST[mode] ?? NEW_LINE_COST;
  return roundNiceCost(base * Math.pow(1.25, existing));
}

export function getLineUpgradeCost(
  line: TransitLineState,
  kind: 'capacity' | 'lanes' | 'depot' | 'speed' | 'dwell',
): number {
  const lvl = line.upgrades?.[kind] ?? 0;
  const base = kind === 'depot' ? 500 : kind === 'lanes' ? 450 : kind === 'capacity' ? 350 : 300;
  const scale = kind === 'depot' ? 1.68 : kind === 'lanes' ? 1.8 : 1.58;
  const modeMult = Math.max(1, MODE_META[line.mode].fareBonus * 0.85);
  return roundNiceCost(base * modeMult * Math.pow(scale, lvl));
}

export function getStationLevelUpgradeCost(station: StationState): number {
  const unifiedLvl = (station.localBoostLevel ?? 0) + (station.interchangeLevel ?? 0);
  return roundNiceCost(220 * Math.pow(1.65, unifiedLvl));
}

export function getUpgradeCost(stage: BottleneckStage, level: number): number {
  const n = Math.max(0, level - 1);
  if (stage === 'concourse') {
    return roundNiceCost(UPGRADE_COSTS.concourseBase * Math.pow(UPGRADE_COSTS.concourseScale, n));
  }
  if (stage === 'fleet') {
    return roundNiceCost(UPGRADE_COSTS.fleetBase * Math.pow(UPGRADE_COSTS.fleetScale, n));
  }
  return roundNiceCost(UPGRADE_COSTS.hubBase * Math.pow(UPGRADE_COSTS.hubScale, n));
}

/** Flat unit pricing per vehicle (no exponential curve!) */
export function getVehicleDeployCost(
  _city: CityState,
  _line: TransitLineState,
  variant: VariantDef,
): number {
  return roundNiceCost(variant.vehicleCost);
}

export function getVariantSwitchCost(
  city: CityState,
  line: TransitLineState,
  newVariantId: string,
): number {
  if (newVariantId === line.variantId) return 0;
  const oldVar = getVariantById(line.variantId);
  const newVar = getVariantById(newVariantId);
  if (newVar.vehicleCost <= oldVar.vehicleCost) return 0;
  const vehCount = Math.max(1, city.vehicles.filter((v) => v.lineId === line.id).length);
  return roundNiceCost((newVar.vehicleCost - oldVar.vehicleCost) * vehCount * 0.75);
}

export function getLineModeChangeCost(
  line: TransitLineState,
  targetMode: TransitMode,
  city?: CityState | null,
  company?: CompanyState | null,
): number {
  if (targetMode === line.mode) return 0;
  const vehCount = city ? Math.max(1, city.vehicles.filter((v) => v.lineId === line.id).length) : 1;
  const oldVar = getVariantById(line.variantId);
  const unlocked = new Set(company?.unlockedVariantIds ?? []);
  const targetPool = getVariantsForMode(targetMode);
  const targetVar =
    targetPool.find((v) => v.starterUnlocked || unlocked.has(v.id)) ?? targetPool[0];
  const baseLineDiff = Math.max(
    0,
    (MODE_BASE_LINE_COST[targetMode] ?? NEW_LINE_COST) - (MODE_BASE_LINE_COST[line.mode] ?? NEW_LINE_COST),
  );
  const vehDiff = targetVar
    ? Math.max(0, targetVar.vehicleCost - oldVar.vehicleCost) * vehCount * 0.75
    : 0;
  const nonHubStops = city
    ? line.stopIds.filter((sid) => {
        const st = city.stations.find((s) => s.id === sid);
        return st && !st.isHub && !st.isInternationalGateway;
      }).length
    : Math.max(1, line.stopIds.length - 1);
  const stationDiff =
    Math.max(0, MODE_STATION_COST[targetMode] - MODE_STATION_COST[line.mode]) * nonHubStops * 0.75;
  return roundNiceCost(Math.max(180, baseLineDiff * 0.7 + vehDiff + stationDiff));
}

// Physical Per-Mode Depots (bay capacity, scheduling unlock, auto-recall & Lv 3+ track auto-maintenance)
export function getNextDepotBuildCost(city: CityState, mode: TransitMode = 'bus'): number {
  const modeCount = (city.depots ?? []).filter((d) => (d.mode ?? 'bus') === mode).length;
  const base = MODE_DEPOT_META[mode]?.baseCost ?? DEPOT_BUILD_BASE_COST;
  return roundNiceCost(base * Math.pow(1.65, modeCount));
}

export function getDepotUpgradeCost(level: number): number {
  const idx = Math.max(0, Math.min(DEPOT_UPGRADE_COSTS.length - 1, level));
  return DEPOT_UPGRADE_COSTS[idx] ?? 15000;
}

export function hasModeDepot(city: CityState, mode: TransitMode): boolean {
  return (city.depots ?? []).some((d) => (d.mode ?? 'bus') === mode);
}

export function getModeDepotCapacity(
  city: CityState,
  company: CompanyState | null | undefined,
  mode: TransitMode
): number {
  const depots = (city.depots ?? []).filter((d) => (d.mode ?? 'bus') === mode);
  if (depots.length === 0) return 0;
  let bays = 0;
  for (const d of depots) {
    const lvl = Math.max(1, Math.min(MAX_DEPOT_LEVEL, Math.round(d.level ?? 1)));
    bays += DEPOT_BAY_CAPACITY[lvl] ?? 4;
  }
  const researchBonus = (company?.masterplanRanks?.['line-fleet-cap'] ?? 0) * 2;
  return bays + researchBonus;
}

export function getModeDepotAutoRepairSec(city: CityState, mode: TransitMode): number {
  const depots = (city.depots ?? []).filter((d) => (d.mode ?? 'bus') === mode);
  let best = 0;
  for (const d of depots) {
    const lvl = Math.max(1, Math.min(MAX_DEPOT_LEVEL, Math.round(d.level ?? 1)));
    const sec = DEPOT_AUTO_REPAIR_SEC[lvl] ?? 0;
    if (sec > 0 && (best === 0 || sec < best)) best = sec;
  }
  return best;
}

export function hasModeTrackAutoMaint(city: CityState, mode: TransitMode): boolean {
  return (city.depots ?? []).some(
    (d) => (d.mode ?? 'bus') === mode && (d.level ?? 1) >= DEPOT_TRACK_AUTO_MAINT_LEVEL
  );
}

export function getCityDepotCapacity(city: CityState, company?: CompanyState | null): number {
  const depots = city.depots ?? [];
  let bays = 0;
  for (const d of depots) {
    const lvl = Math.max(1, Math.min(MAX_DEPOT_LEVEL, Math.round(d.level ?? 1)));
    bays += DEPOT_BAY_CAPACITY[lvl] ?? 4;
  }
  const researchBonus = (company?.masterplanRanks?.['line-fleet-cap'] ?? 0) * 2;
  return Math.max(4, bays + researchBonus);
}

export function getCityDepotAutoRepairSec(city: CityState): number {
  const depots = city.depots ?? [];
  let best = 0;
  for (const d of depots) {
    const lvl = Math.max(1, Math.min(MAX_DEPOT_LEVEL, Math.round(d.level ?? 1)));
    const sec = DEPOT_AUTO_REPAIR_SEC[lvl] ?? 0;
    if (sec > 0 && (best === 0 || sec < best)) best = sec;
  }
  return best;
}

export function getLineTrackServiceCost(line: TransitLineState): number {
  const missing = Math.max(0, 100 - (line.trackCondition ?? 100));
  if (missing < 1) return 0;
  const modeMult = Math.max(1, MODE_META[line.mode].fareBonus * 0.65);
  return roundNiceCost(Math.max(40, missing * 4.5 * modeMult));
}

export function getMaxLineLaneLevel(company: CompanyState | null, mode: TransitMode): number {
  if (!MODE_META[mode].isSurfaceRoad) return 0;
  const techRank = company?.masterplanRanks?.['dedicated-lanes'] ?? 0;
  return techRank >= 1 ? MAX_LINE_LANE_LEVEL : 2;
}

export function getVariantEffectiveStats(
  variant: VariantDef,
  company: CompanyState | null,
): { capacity: number; speedMult: number; reliability: number; rank: number } {
  const rank = company?.variantRanks?.[variant.id] ?? 0;
  return {
    capacity: Math.round(variant.capacity * (1 + rank * 0.15)),
    speedMult: Math.round(variant.speedMult * (1 + rank * 0.1) * 100) / 100,
    reliability: Math.min(99, Math.round((variant.reliability + rank * 1.5) * 10) / 10),
    rank,
  };
}

export function getUnlockedCityMasteryPerks(
  company?: CompanyState | null,
): CityMasteryPerkDef[] {
  const unlocked = company?.unlockedMasteryCityIds ?? [];
  if (unlocked.length === 0) return [];
  return CITY_MASTERY_PERKS.filter((perk) => unlocked.includes(perk.cityId));
}

export function getOdConnectivityBonusPct(city: CityState): number {
  const servedNonHub = city.stations.filter(
    (s) => !s.isHub && city.lines.some((l) => l.stopIds.includes(s.id)),
  ).length;
  if (servedNonHub < 2) return 0;
  const pct = city.telemetry?.odConnectedPct ?? 0;
  if (pct >= 100) return 30;
  if (pct >= 95) return 25;
  if (pct >= 90) return 20;
  if (pct >= 80) return 15;
  if (pct >= 65) return 10;
  if (pct >= 50) return 5;
  return 0;
}

export function getLineEffectiveCapacity(
  line: TransitLineState,
  variantCap: number,
  company?: CompanyState | null,
): number {
  const legacyCapLvl = line.upgrades?.capacity ?? 0;
  const researchCapRank = company?.masterplanRanks?.['unit-capacity'] ?? 0;
  const vRank = company?.variantRanks?.[line.variantId] ?? 0;
  const capMasteryMult =
    line.mode === 'tram' || line.mode === 'cable'
      ? getUnlockedCityMasteryPerks(company)
          .filter((p) => p.kind === 'cable-tram-cap')
          .reduce((acc, p) => acc * (1 + p.bonus), 1)
      : 1;
  return Math.round(
    variantCap *
      (1 + vRank * 0.15) *
      (1 + legacyCapLvl * 0.2) *
      (1 + researchCapRank * 0.15) *
      capMasteryMult
  );
}

export function getLineVehicleCap(
  line: TransitLineState,
  company: CompanyState | null,
  _city?: CityState | null,
): number {
  const depot = line.upgrades?.depot ?? 0;
  const researchBonus = company?.masterplanRanks?.['line-fleet-cap'] ?? 0;
  return BASE_LINE_VEHICLE_CAP + depot + researchBonus;
}

// Time-of-Day Schedule Matrix
export function getDayPeriodForHour(hour: number): DayPeriod {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 16) return 'midday';
  if (h >= 16 && h < 21) return 'evening';
  return 'night';
}

export function getLineActiveScheduleEffect(
  line: TransitLineState,
  hour: number,
  city?: CityState | null,
): {
  period: DayPeriod;
  periodLabel: string;
  frequency: ScheduleFrequency;
  freqLabel: string;
  speedMult: number;
  wearMult: number;
  reliabilityRegenBonus: number;
  activeFleetFraction: number;
  isNight: boolean;
} {
  const period = getDayPeriodForHour(hour);
  const periodMeta = DAY_PERIODS.find((p) => p.id === period) ?? DAY_PERIODS[1];
  const unlocked = city ? hasModeDepot(city, line.mode) : true;
  const matrix = line.scheduleMatrix ?? createDefaultScheduleMatrix();
  const freq = unlocked ? ((matrix[period] ?? 1.0) as ScheduleFrequency) : 1.0;
  const meta = SCHEDULE_FREQUENCIES.find((f) => f.value === freq) ?? SCHEDULE_FREQUENCIES[1];
  return {
    period,
    periodLabel: periodMeta.label,
    frequency: meta.value,
    freqLabel: meta.label,
    speedMult: meta.speedMult,
    wearMult: meta.wearMult,
    reliabilityRegenBonus: meta.regenPerSec,
    activeFleetFraction: meta.activeFleetFraction,
    isNight: period === 'night',
  };
}

export function getLineScheduleForecast(
  city: CityState,
  _company: CompanyState | null,
  line: TransitLineState
): {
  rushCoveragePct: number;
  nightActiveUnits: number;
  restingBaysUsed: number;
  nightFareMult: number;
  underScheduledRush: boolean;
} {
  const vehicles = city.vehicles.filter((v) => v.lineId === line.id).length;
  const matrix = line.scheduleMatrix ?? createDefaultScheduleMatrix();
  const mMeta = SCHEDULE_FREQUENCIES.find((f) => f.value === matrix.morning) ?? SCHEDULE_FREQUENCIES[1];
  const eMeta = SCHEDULE_FREQUENCIES.find((f) => f.value === matrix.evening) ?? SCHEDULE_FREQUENCIES[1];
  const nMeta = SCHEDULE_FREQUENCIES.find((f) => f.value === matrix.night) ?? SCHEDULE_FREQUENCIES[1];
  const avgRushFrac = (mMeta.activeFleetFraction + eMeta.activeFleetFraction) * 0.5;
  const rushCoveragePct = Math.round(avgRushFrac * 100);
  const nightActiveUnits = vehicles > 0 ? Math.max(1, Math.round(vehicles * nMeta.activeFleetFraction)) : 0;
  const restingBaysUsed = Math.max(0, vehicles - nightActiveUnits);
  const nightFareMult = 1 + (line.nightFareSurchargePct ?? 0) / 100;
  const underScheduledRush = hasModeDepot(city, line.mode) && avgRushFrac < 0.72 && line.loadFactor > 0.55;
  return { rushCoveragePct, nightActiveUnits, restingBaysUsed, nightFareMult, underScheduledRush };
}

export function getCityTransferLimit(city: CityState, company: CompanyState | null): number {
  const lvl = Math.min(GATEWAY_MAX_LEVEL, Math.max(0, city.gatewayLevel ?? 0));
  const base = GATEWAY_TRANSFER_LIMITS[lvl] ?? 0;
  const mult = getMasterplanBonus(company, 'treasury-clearing', 0.5);
  return roundNiceCost(base * mult);
}

export function getCityPopTourismMult(city: CityState): number {
  const pop = city.population ?? 120000;
  const tourism = city.tourismIndex ?? 25;
  const popFactor = Math.max(0.7, Math.min(2.4, pop / 120000));
  const tourismFactor = 1 + Math.max(0, tourism) / 120;
  return Math.round(popFactor * tourismFactor * 100) / 100;
}

export function isCitySwitchingUnlocked(state: GameState): boolean {
  return Object.values(state.cities).some((c) => (c.gatewayLevel ?? 0) >= 1);
}

export function getMaxSurgeBoostPct(company: CompanyState | null): number {
  return 100 + (company?.masterplanRanks?.['dispatch-overdrive'] ?? 0) * 50;
}

export function getMaxSurgeEnergy(company: CompanyState | null): number {
  return 100 + (company?.masterplanRanks?.['dispatch-overdrive'] ?? 0) * 25;
}

export function getModeFareElasticity(mode: TransitMode, price: number): number {
  const defPrice = MODE_FARE_PRESETS[mode].defaultPrice;
  if (price <= 0) return 1.45;
  const r = price / Math.max(1, defPrice);
  if (r < 1) return Math.round((1 + (1 - r) * 0.45) * 100) / 100;
  return Math.round(Math.max(0.55, 1 - (r - 1) * 0.42) * 100) / 100;
}

export function getLineTrafficSpeedMult(
  city: CityState,
  line: TransitLineState,
  _company?: CompanyState | null
): number {
  if (!MODE_META[line.mode].isSurfaceRoad) return 1.0;
  const traffic = Math.max(0, Math.min(100, city.trafficIndex ?? 35));
  const sharedLvl = city.sharedLaneLevel ?? 0;
  const laneLvl = Math.max(
    0,
    Math.min(MAX_LINE_LANE_LEVEL, Math.max(line.upgrades?.lanes ?? 0, sharedLvl))
  );
  const protection = LANE_TIER_META[laneLvl]?.delayReduction ?? 0;
  return Math.max(0.55, 1 - (traffic / 100) * 0.4 * (1 - protection));
}

export function isRapidMode(mode: TransitMode): boolean {
  return mode === 'metro' || mode === 'elevated';
}

export function getModeSpeedMult(mode: TransitMode): number {
  switch (mode) {
    case 'elevated':
      return 1.95;
    case 'metro':
      return 1.35;
    case 'ferry':
      return 1.1;
    case 'cable':
      return 1.05;
    case 'tram':
      return 1.08;
    default:
      return 1.0;
  }
}

export function getRushPhaseInfo(hour: number): {
  phase: RushPhase;
  label: string;
  demandMult: number;
} {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 7 && h < 10) return { phase: 'morning-rush', label: 'AM RUSH', demandMult: 1.32 };
  if (h >= 16.5 && h < 19.5) return { phase: 'evening-rush', label: 'PM RUSH', demandMult: 1.38 };
  if (h >= 22 || h < 5) return { phase: 'night', label: 'NIGHT', demandMult: 0.78 };
  if (h >= 5 && h < 7) return { phase: 'dawn', label: 'DAWN', demandMult: 0.96 };
  return { phase: 'midday', label: 'MIDDAY', demandMult: 1.0 };
}

export function getStationInterchangeMult(city: CityState, stationId: string): number {
  const serving = city.lines.filter((l) => l.stopIds.includes(stationId));
  if (serving.length < 2) return 1.0;
  const st = city.stations.find((s) => s.id === stationId);
  const unifiedLvl = (st?.localBoostLevel ?? 0) + (st?.interchangeLevel ?? 0);
  const extraLines = Math.min(3, serving.length - 1);
  const hubBonus = Math.max(0, (city.hubLevel ?? 1) - 1) * 0.05;
  let mult = 1 + extraLines * 0.2 + unifiedLvl * 0.15 + hubBonus;
  const hasSurface = serving.some((l) => MODE_META[l.mode].isSurfaceRoad);
  const hasRapid = serving.some((l) => !MODE_META[l.mode].isSurfaceRoad);
  if (hasSurface && hasRapid) mult += 0.25;
  return Math.round(mult * 100) / 100;
}

export function getCityInterchangeBonusPct(city: CityState): number {
  const interchanges = city.stations.filter(
    (s) => city.lines.filter((l) => l.stopIds.includes(s.id)).length >= 2,
  );
  if (interchanges.length === 0) return 0;
  const sumBonus = interchanges.reduce((acc, s) => acc + (getStationInterchangeMult(city, s.id) - 1), 0);
  return Math.round((sumBonus / interchanges.length) * 100);
}

export function getMoraleMultiplier(morale: number): number {
  return Math.round(Math.max(0.75, Math.min(1.25, 0.75 + (morale / 100) * 0.5)) * 100) / 100;
}

export function getAchievementFareMultiplier(company: CompanyState | null): number {
  if (!company) return 1;
  const tiersMap = company.achievementTiers ?? {};
  let pct = 0;
  for (const ach of ACHIEVEMENTS) {
    const unlockedCount = Math.min(ach.tiers.length, tiersMap[ach.id] ?? 0);
    for (let i = 0; i < unlockedCount; i++) {
      pct += ach.tiers[i].bonusFarePct;
    }
  }
  return 1 + pct / 100;
}

export function getRepairCost(city: CityState, variantId: string): number {
  if (city.cash <= 0) return 0;
  const v = getVariantById(variantId);
  return Math.round(Math.max(45, v.vehicleCost * 0.16));
}

export function getCompanyPrestigeStatus(state: GameState): {
  unlockedCities: number;
  requiredCities: number;
  totalRiders: number;
  requiredRiders: number;
  totalCash: number;
  requiredCash: number;
  eligible: boolean;
  rewardBp: number;
  nextFareMultPct: number;
  nextBpAtRiders: number;
  ridersProgressPct: number;
  cashProgressPct: number;
  citiesProgressPct: number;
} {
  const company = state.company;
  const pCount = company?.prestigeCount ?? 0;
  const allCities = Object.values(state.cities);
  const unlockedCities = allCities.filter((c) => (c.gatewayLevel ?? 0) >= 1).length;
  const totalRiders = allCities.reduce((s, c) => s + (c.lifetimeRiders ?? 0), 0);
  const totalCash = allCities.reduce((s, c) => s + (c.lifetimeCashEarned ?? 0), 0);
  const scale = Math.pow(1.6, pCount);
  const requiredRiders = Math.round(COMPANY_PRESTIGE_REQ.minLifetimeRiders * scale);
  const requiredCash = roundNiceCost(COMPANY_PRESTIGE_REQ.minLifetimeCash * scale);
  const eligible =
    unlockedCities >= COMPANY_PRESTIGE_REQ.minCitiesActive &&
    totalRiders >= requiredRiders &&
    totalCash >= requiredCash;
  const baseBp = 10 + pCount * 5 + Math.floor(totalRiders / 10000) * 2;
  const researchMult = getMasterplanBonus(company ?? null, 'charter-prestige', 0.25);
  const nextBpAtRiders = (Math.floor(totalRiders / 10000) + 1) * 10000;
  const ridersProgressPct = Math.min(100, Math.round((totalRiders / Math.max(1, requiredRiders)) * 100));
  const cashProgressPct = Math.min(100, Math.round((totalCash / Math.max(1, requiredCash)) * 100));
  const citiesProgressPct = Math.min(
    100,
    Math.round((unlockedCities / Math.max(1, COMPANY_PRESTIGE_REQ.minCitiesActive)) * 100),
  );
  return {
    unlockedCities,
    requiredCities: COMPANY_PRESTIGE_REQ.minCitiesActive,
    totalRiders: Math.round(totalRiders),
    requiredRiders,
    totalCash: Math.round(totalCash),
    requiredCash,
    eligible,
    rewardBp: Math.round(baseBp * researchMult),
    nextFareMultPct: (pCount + 1) * 35,
    nextBpAtRiders,
    ridersProgressPct,
    cashProgressPct,
    citiesProgressPct,
  };
}

export function getGlobalFareBreakdown(
  city: CityState,
  company: CompanyState | null,
): { totalMult: number; factors: Array<{ label: string; mult: number }> } {
  const factors: Array<{ label: string; mult: number }> = [];
  const moraleMult = getMoraleMultiplier(city.morale);
  factors.push({ label: 'Commuter Happiness', mult: moraleMult });

  const concourseFareMult = Math.round((1 + Math.max(0, (city.concourseLevel ?? 1) - 1) * 0.1) * 100) / 100;
  if (concourseFareMult > 1.001) {
    factors.push({ label: `Platforms Lv ${city.concourseLevel}`, mult: concourseFareMult });
  }

  const odBonusPct = getOdConnectivityBonusPct(city);
  if (odBonusPct > 0) {
    factors.push({
      label: `OD Connectivity (${odBonusPct}%)`,
      mult: Math.round((1 + odBonusPct / 100) * 100) / 100,
    });
  }

  const achMult = getAchievementFareMultiplier(company);
  if (achMult > 1.001) factors.push({ label: 'Achievements', mult: Math.round(achMult * 100) / 100 });

  const mpMult = getMasterplanBonus(company, 'civic-charter', 0.1);
  if (mpMult > 1.001) factors.push({ label: 'Civic Charter R&D', mult: Math.round(mpMult * 100) / 100 });

  const pCount = company?.prestigeCount ?? 0;
  if (pCount > 0) {
    const prestigeMult = 1 + pCount * 0.35;
    factors.push({ label: `Company Prestige ×${pCount}`, mult: Math.round(prestigeMult * 100) / 100 });
  } else if ((city.charterTier ?? 0) > 0) {
    const legacyMult = 1 + (city.charterTier ?? 0) * 0.25;
    factors.push({ label: `Legacy Charter T${city.charterTier}`, mult: Math.round(legacyMult * 100) / 100 });
  }

  const tourismMasteryMult = getUnlockedCityMasteryPerks(company)
    .filter((p) => p.kind === 'tourism')
    .reduce((acc, p) => acc * (1 + p.bonus), 1);
  const tourismBase = 1 + Math.max(0, (city.tourismIndex ?? 25) - 25) / 187.5;
  const tourismFareMult = Math.round(tourismBase * tourismMasteryMult * 100) / 100;
  if (tourismFareMult > 1.001) {
    factors.push({
      label: tourismMasteryMult > 1 ? 'Tourism + Lagoon Heritage' : 'Tourism',
      mult: tourismFareMult,
    });
  }

  const surgeMult = Math.round((1 + (city.surgeBoostPct ?? 0) / 100) * 100) / 100;
  if (surgeMult > 1.001) {
    factors.push({ label: `Dispatch Boost (+${Math.round(city.surgeBoostPct)}%)`, mult: surgeMult });
  }

  const goldenMult = city.goldenBoostRemainingSec > 0 ? 2.0 : 1.0;
  if (goldenMult > 1.001) factors.push({ label: 'Golden Drone', mult: goldenMult });

  const eventMult =
    city.activeCivicEvent?.status === 'active' ? city.activeCivicEvent.fareMult : 1.0;
  if (eventMult > 1.001 && city.activeCivicEvent) {
    factors.push({ label: city.activeCivicEvent.title, mult: eventMult });
  }

  const totalMult = factors.reduce((acc, f) => acc * f.mult, 1);
  return { totalMult: Math.round(totalMult * 100) / 100, factors };
}

export function getTariffPolicyEffects(policy?: TariffPolicy): TariffPolicyEffects {
  const p = policy ?? DEFAULT_TARIFF_POLICY;
  if (p.model === 'zone') {
    const step = p.extraZoneStep ?? 0.2;
    if (step <= 0.21) {
      return {
        yieldHint: '+20%/zone',
        demandMult: 0.95,
        moraleDelta: 0,
        moraleLabel: 'Zone fare balance',
      };
    }
    if (step <= 0.36) {
      return {
        yieldHint: '+35%/zone',
        demandMult: 0.95,
        moraleDelta: -5,
        moraleLabel: 'Zone fare surcharge',
      };
    }
    return {
      yieldHint: '+50%/zone',
      demandMult: 0.9,
      moraleDelta: -10,
      moraleLabel: 'Steep zone surcharge',
    };
  }
  if (p.model === 'distance') {
    const rate = p.distanceRatePerKm ?? 0.5;
    if (rate <= 0.55) {
      return {
        yieldHint: '$0.50/km',
        demandMult: 1.0,
        moraleDelta: 0,
        moraleLabel: 'Fair distance pricing',
      };
    }
    if (rate <= 1.05) {
      return {
        yieldHint: '$1.00/km',
        demandMult: 0.95,
        moraleDelta: -5,
        moraleLabel: 'Distance fare cost',
      };
    }
    return {
      yieldHint: '$1.50/km',
      demandMult: 0.9,
      moraleDelta: -10,
      moraleLabel: 'High distance rate',
    };
  }
  return {
    yieldHint: '1.00× base',
    demandMult: 1.0,
    moraleDelta: 5,
    moraleLabel: 'Flat fare simplicity',
  };
}

export function getLineZoneInfo(
  city: CityState,
  line: TransitLineState,
): {
  zones: number;
  zoneMult: number;
  hasGateway: boolean;
  label: string;
  model: TariffModel;
  distanceKm: number;
} {
  const policy = city.tariffPolicy ?? DEFAULT_TARIFF_POLICY;
  const districtSet = new Set<string>();
  let hasGateway = false;
  for (const sid of line.stopIds) {
    const st = city.stations.find((s) => s.id === sid);
    if (!st) continue;
    if (st.districtId) districtSet.add(st.districtId);
    if (st.isInternationalGateway) hasGateway = true;
  }
  const zones = Math.max(1, districtSet.size);
  const distanceKm = Math.round(Math.max(0.2, (line.totalLength || 200) / 1000) * 100) / 100;

  if (policy.model === 'flat') {
    return {
      zones,
      zoneMult: 1.0,
      hasGateway,
      label: 'Flat',
      model: 'flat',
      distanceKm,
    };
  }

  if (policy.model === 'distance') {
    const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
    const basePrice = Math.max(1, fares[line.mode] ?? MODE_FARE_PRESETS[line.mode].defaultPrice);
    const mult = Math.max(0.75, 1 + (distanceKm * policy.distanceRatePerKm) / basePrice);
    const zoneMult = Math.round(mult * 100) / 100;
    return {
      zones,
      zoneMult,
      hasGateway,
      label: `${distanceKm.toFixed(1)} km`,
      model: 'distance',
      distanceKm,
    };
  }

  const extraZones = Math.max(0, zones - 1);
  const zoneMult =
    Math.round((1 + extraZones * policy.extraZoneStep + (hasGateway ? GATEWAY_ZONE_BONUS : 0)) * 100) / 100;
  const label = `${zones >= 4 ? '4+' : zones} Zone${zones > 1 ? 's' : ''}${hasGateway ? ' + Hub' : ''}`;
  return { zones, zoneMult, hasGateway, label, model: 'zone', distanceKm };
}

function getCoastalMetroFarePerkMult(
  mode: TransitMode,
  company?: CompanyState | null,
): number {
  if (mode !== 'metro' && mode !== 'ferry') return 1;
  return getUnlockedCityMasteryPerks(company)
    .filter((p) => p.kind === 'coastal-metro-fare')
    .reduce((acc, p) => acc * (1 + p.bonus), 1);
}

export function getLineTicketFare(
  city: CityState,
  company: CompanyState | null,
  line: TransitLineState,
): number {
  const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
  const basePrice = fares[line.mode] ?? MODE_FARE_PRESETS[line.mode].defaultPrice;
  const zone = getLineZoneInfo(city, line);
  const { totalMult } = getGlobalFareBreakdown(city, company);
  const expressMpMult = getMasterplanBonus(company, 'express-routing', 0.15);
  const rapidMult = isRapidMode(line.mode) ? expressMpMult : 1;
  const isNight = getDayPeriodForHour(city.clockHour ?? 7.5) === 'night';
  const nightMult = isNight ? 1 + (line.nightFareSurchargePct ?? 0) / 100 : 1;
  const masteryFareMult = getCoastalMetroFarePerkMult(line.mode, company);
  return basePrice * zone.zoneMult * totalMult * rapidMult * nightMult * masteryFareMult;
}

/**
 * Computes the exact Origin → Destination fare for an alighting OD trip under the
 * city's active tariff policy (`flat`, `zone`, or `distance`).
 */
export function computeOdTripFare(
  city: CityState,
  company: CompanyState | null,
  line: TransitLineState,
  originDistrictId: string,
  originPos: Vec2,
  destDistrictId: string,
  destPos: Vec2,
  options?: {
    hasGateway?: boolean;
    transferred?: boolean;
    interchangeBoost?: number;
  }
): number {
  const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
  const basePrice = fares[line.mode] ?? MODE_FARE_PRESETS[line.mode].defaultPrice;
  const policy = city.tariffPolicy ?? DEFAULT_TARIFF_POLICY;

  let zoneMult = 1.0;
  if (policy.model === 'zone') {
    const crossedZone = Boolean(
      originDistrictId && destDistrictId && originDistrictId !== destDistrictId
    );
    const extraZone = crossedZone ? policy.extraZoneStep : 0;
    const gwBonus = options?.hasGateway ? GATEWAY_ZONE_BONUS : 0;
    zoneMult = Math.round((1 + extraZone + gwBonus) * 100) / 100;
  } else if (policy.model === 'distance') {
    const distKm = Math.max(
      0.2,
      Math.hypot(destPos.x - originPos.x, destPos.y - originPos.y) / 1000
    );
    zoneMult =
      Math.round(
        Math.max(0.75, 1 + (distKm * policy.distanceRatePerKm) / Math.max(1, basePrice)) * 100
      ) / 100;
  }

  const { totalMult } = getGlobalFareBreakdown(city, company);
  const expressMpMult = getMasterplanBonus(company, 'express-routing', 0.15);
  const rapidMult = isRapidMode(line.mode) ? expressMpMult : 1;
  const isNight = getDayPeriodForHour(city.clockHour ?? 7.5) === 'night';
  const nightMult = isNight ? 1 + (line.nightFareSurchargePct ?? 0) / 100 : 1;
  const masteryFareMult = getCoastalMetroFarePerkMult(line.mode, company);
  const transferBonus = options?.transferred
    ? Math.max(1.2, options?.interchangeBoost ?? 1.2)
    : 1.0;

  return (
    basePrice *
    zoneMult *
    totalMult *
    rapidMult *
    nightMult *
    masteryFareMult *
    transferBonus
  );
}

export function getLineFareReceipt(
  city: CityState,
  company: CompanyState | null,
  line: TransitLineState,
): {
  basePrice: number;
  zoneLabel: string;
  zoneMult: number;
  globalFactors: Array<{ label: string; mult: number }>;
  globalMult: number;
  rapidMult: number;
  nightMult: number;
  rawNetFare: number;
  displayFare: number;
} {
  const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
  const basePrice = fares[line.mode] ?? MODE_FARE_PRESETS[line.mode].defaultPrice;
  const zone = getLineZoneInfo(city, line);
  const global = getGlobalFareBreakdown(city, company);
  const expressMpMult = getMasterplanBonus(company, 'express-routing', 0.15);
  const rapidMult = isRapidMode(line.mode) ? expressMpMult : 1;
  const isNight = getDayPeriodForHour(city.clockHour ?? 7.5) === 'night';
  const nightMult = isNight ? 1 + (line.nightFareSurchargePct ?? 0) / 100 : 1;
  const masteryFareMult = getCoastalMetroFarePerkMult(line.mode, company);
  const rawNetFare =
    basePrice * zone.zoneMult * global.totalMult * rapidMult * nightMult * masteryFareMult;
  return {
    basePrice,
    zoneLabel: zone.label,
    zoneMult: zone.zoneMult,
    globalFactors: global.factors,
    globalMult: global.totalMult,
    rapidMult: Math.round(rapidMult * 100) / 100,
    nightMult: Math.round(nightMult * 100) / 100,
    rawNetFare,
    displayFare: roundDisplayFare(rawNetFare),
  };
}

export function getCityHiddenStats(
  city: CityState,
  company: CompanyState | null,
): {
  boardingRatePerSec: number;
  dwellTimeSec: number;
  trafficReliefPct: number;
  baseCatchmentPx: number;
} {
  const fleetLv = Math.max(1, city.fleetLevel ?? 1);
  const dwellUpg = Math.max(0.6, 1 - Math.max(0, fleetLv - 1) * 0.05);
  const dwellTimeSec = Math.round(0.65 * dwellUpg * 100) / 100;
  const boardingRatePerSec = Math.round((12 + (fleetLv - 1) * 2) * 10) / 10;
  const rawRelief = Math.min(35, city.stations.length * 1.8 + city.vehicles.length * 1.4);
  const laneRank = company?.masterplanRanks?.['dedicated-lanes'] ?? 0;
  const laneMult = Math.max(0.4, 1 - laneRank * 0.15);
  const trafficReliefPct = Math.round(
    Math.min(75, rawRelief + (1 - laneMult) * 100 * 0.45),
  );
  return {
    boardingRatePerSec,
    dwellTimeSec,
    trafficReliefPct,
    baseCatchmentPx: CATCHMENT_RADIUS,
  };
}

export function getAverageFarePerRider(city: CityState, company: CompanyState | null): number {
  if (city.lines.length === 0) {
    return MODE_FARE_PRESETS.bus.defaultPrice * getGlobalFareBreakdown(city, company).totalMult;
  }
  const sum = city.lines.reduce((s, l) => s + getLineTicketFare(city, company, l), 0);
  return sum / city.lines.length;
}

export function computeTrafficIndex(city: CityState, company: CompanyState | null): number {
  const rush = getRushPhaseInfo(city.clockHour ?? 7.5);
  const rushBase =
    rush.phase === 'morning-rush'
      ? 78
      : rush.phase === 'evening-rush'
        ? 82
        : rush.phase === 'midday'
          ? 48
          : rush.phase === 'dawn'
            ? 35
            : 18;
  const popAdd = Math.min(15, Math.max(0, ((city.population ?? 120000) - 120000) / 80000));
  const relief = Math.min(35, city.stations.length * 1.8 + city.vehicles.length * 1.4);
  const laneRank = company?.masterplanRanks?.['dedicated-lanes'] ?? 0;
  const laneMult = Math.max(0.4, 1 - laneRank * 0.15);
  return Math.max(15, Math.min(95, Math.round((rushBase + popAdd - relief) * laneMult)));
}

export function computeMoraleBreakdown(
  city: CityState,
  company: CompanyState | null,
): { target: number; factors: MoraleFactor[] } {
  const factors: MoraleFactor[] = [{ label: 'Base service', delta: 70 }];
  const nonHub = city.stations.filter((s) => !s.isHub);
  const crisisCount = nonHub.filter((s) => s.crisisActive).length;
  const congestedCount = nonHub.filter(
    (s) => !s.crisisActive && (s.alertLevel === 'congested' || s.alertLevel === 'critical'),
  ).length;
  const avgFill =
    nonHub.length > 0
      ? nonHub.reduce((s, st) => s + st.queue / Math.max(1, st.capacity), 0) / nonHub.length
      : 0;

  const hasActiveService = city.lines.length > 0 && city.vehicles.length > 0;

  if (crisisCount > 0) {
    factors.push({ label: `Crisis stops (${crisisCount})`, delta: -15 * crisisCount });
  } else if (congestedCount > 0) {
    factors.push({ label: `Busy platforms (${congestedCount})`, delta: -Math.min(16, congestedCount * 4) });
  } else if (!hasActiveService) {
    factors.push({ label: 'No active service yet', delta: 0 });
  } else if (avgFill < 0.5) {
    factors.push({ label: 'Short wait times', delta: 10 });
  } else {
    factors.push({ label: 'Steady queues', delta: 4 });
  }

  const interchanges = nonHub.filter(
    (s) => city.lines.filter((l) => l.stopIds.includes(s.id)).length >= 2,
  ).length;
  if (interchanges > 0) {
    factors.push({ label: `Interchanges (${interchanges})`, delta: Math.min(12, interchanges * 4) });
  }

  if (hasActiveService) {
    const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
    const activeModes = city.unlockedModes.length > 0 ? city.unlockedModes : (['bus'] as TransitMode[]);
    const avgPriceRatio =
      activeModes.reduce(
        (s, m) => s + (fares[m] ?? MODE_FARE_PRESETS[m].defaultPrice) / Math.max(1, MODE_FARE_PRESETS[m].defaultPrice),
        0,
      ) / activeModes.length;
    if (avgPriceRatio <= 0.05) factors.push({ label: 'Free fares', delta: 10 });
    else if (avgPriceRatio < 0.9) factors.push({ label: 'Affordable fares', delta: 5 });
    else if (avgPriceRatio > 1.3) factors.push({ label: 'Premium fares', delta: -12 });
    else if (avgPriceRatio > 1.05) factors.push({ label: 'Higher fares', delta: -6 });

    const tariffEffects = getTariffPolicyEffects(city.tariffPolicy);
    if (tariffEffects.moraleDelta !== 0) {
      factors.push({ label: tariffEffects.moraleLabel, delta: tariffEffects.moraleDelta });
    }
  }

  const traffic = city.trafficIndex ?? 40;
  if (hasActiveService && traffic >= 55) {
    const tPenalty = -Math.min(10, Math.round((traffic - 50) / 4.5));
    factors.push({ label: `Street traffic (${traffic}%)`, delta: tPenalty });
  }

  const broken = city.vehicles.filter((v) => v.brokenDown).length;
  if (broken > 0) {
    factors.push({ label: `Stalled units (${broken})`, delta: -5 * broken });
  }

  const rush = getRushPhaseInfo(city.clockHour ?? 7.5);
  if (rush.phase === 'morning-rush' || rush.phase === 'evening-rush') {
    const underSched = city.lines.filter(
      (l) => getLineScheduleForecast(city, company, l).underScheduledRush
    ).length;
    if (underSched > 0) {
      factors.push({ label: `Under-scheduled rush (${underSched})`, delta: -Math.min(12, underSched * 4) });
    }
  }

  const wornTracks = city.lines.filter((l) => (l.trackCondition ?? 100) < 55).length;
  if (wornTracks > 0) {
    factors.push({ label: `Worn tracks (${wornTracks})`, delta: -Math.min(10, wornTracks * 3) });
  }

  if ((city.gatewayLevel ?? 0) === 0) {
    const lockedGw = nonHub.find(
      (s) => s.isInternationalGateway && s.queue / Math.max(1, s.capacity) >= 0.75,
    );
    if (lockedGw) {
      factors.push({ label: 'Unserved Intl Gateway', delta: -4 });
    }
  }

  const charterRank = company?.masterplanRanks?.['civic-charter'] ?? 0;
  if (charterRank > 0) {
    factors.push({ label: 'Civic Charter R&D', delta: charterRank * 2 });
  }

  const rawTarget = factors.reduce((s, f) => s + f.delta, 0);
  const target = Math.max(15, Math.min(100, Math.round(rawTarget)));
  return { target, factors };
}

export function getLineWearRateInfo(
  city: CityState,
  company: CompanyState | null,
  line: TransitLineState,
): { wearPctPerMin: number; overBays: boolean; modeHasDepot: boolean; reasons: string[] } {
  const modeHas = hasModeDepot(city, line.mode);
  const modeBays = getModeDepotCapacity(city, company, line.mode);
  const modeVehCount = city.vehicles.filter((v) => v.mode === line.mode).length;
  const overBays = modeHas && modeVehCount > modeBays;
  const vStats = getVariantEffectiveStats(getVariantById(line.variantId), company);
  const schedEff = getLineActiveScheduleEffect(line, city.clockHour ?? 7.5, city);
  const heavyLoad = line.congested && line.loadFactor >= 0.9;
  const baseWear = heavyLoad
    ? (100 - vStats.reliability) * 0.12 + 0.55
    : (100 - vStats.reliability) * 0.015 + 0.08;
  const overBayMult = overBays ? 1.5 : 1.0;
  const rawPerSec = baseWear * overBayMult * schedEff.wearMult;
  const reasons: string[] = [];
  if (!modeHas) reasons.push('No depot');
  else if (overBays) reasons.push('1.5× over bays');
  if (heavyLoad) reasons.push('Heavy load');
  if (schedEff.wearMult > 1.1) reasons.push(`${schedEff.freqLabel} sched`);
  if (reasons.length === 0) reasons.push(modeHas ? 'Normal wear' : 'No depot');
  return {
    wearPctPerMin: Math.round(rawPerSec * 60 * 10) / 10,
    overBays,
    modeHasDepot: modeHas,
    reasons,
  };
}

export function getModeEstimatedCashPerMin(
  city: CityState,
  company: CompanyState | null,
  mode: TransitMode,
  price: number,
): number {
  const modeLines = city.lines.filter((l) => l.mode === mode);
  if (modeLines.length === 0) return 0;
  const { totalMult } = getGlobalFareBreakdown(city, company);
  const elasticity = getModeFareElasticity(mode, price);
  const masteryFareMult = getCoastalMetroFarePerkMult(mode, company);
  let totalPerMin = 0;
  for (const ln of modeLines) {
    const zone = getLineZoneInfo(city, ln);
    const vehs = city.vehicles.filter((v) => v.lineId === ln.id && !v.brokenDown && v.serviceState !== 'parked').length;
    const cap = getLineEffectiveCapacity(ln, getVariantById(ln.variantId).capacity, company);
    const estRidersPerMin = Math.max(0.5, vehs * cap * Math.max(0.25, ln.loadFactor || 0.45) * elasticity * 0.55);
    const ticket = price * zone.zoneMult * totalMult * masteryFareMult;
    totalPerMin += estRidersPerMin * ticket;
  }
  return Math.round(totalPerMin);
}
