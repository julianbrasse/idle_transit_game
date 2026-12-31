import { CONTRACT_TEMPLATES } from './catalog';
import type { CityState, ContractState, GameState } from './types';

export function getContractMetric(city: CityState, kind: ContractState['kind']): number {
  switch (kind) {
    case 'riders':
      return city.lifetimeRiders;
    case 'stations':
      return city.stationsPlacedCount;
    case 'vehicles':
      return city.vehicles.length;
    case 'drones':
      return city.dronesCollected;
    case 'morale':
      return city.morale;
    case 'upgrades':
      return city.totalUpgradesPurchased;
  }
}

export function getLocalDateKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildDailyContractsForCity(city: CityState, dateKey: string): ContractState[] {
  const tiers: Array<'easy' | 'standard' | 'hard' | 'major'> = ['easy', 'standard', 'hard', 'major'];
  const usedKinds = new Set<ContractState['kind']>();
  const out: ContractState[] = [];
  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti];
    const pool = CONTRACT_TEMPLATES.filter((t) => t.tier === tier);
    if (pool.length === 0) continue;
    const h = hashSeed(`${dateKey}:${city.cityId}:${tier}`);
    let picked = pool[h % pool.length];
    if (usedKinds.has(picked.kind)) {
      const alt = pool.find((p) => !usedKinds.has(p.kind));
      if (alt) picked = alt;
    }
    usedKinds.add(picked.kind);
    const isMorale = picked.kind === 'morale';
    const baseline = isMorale ? 0 : getContractMetric(city, picked.kind);
    city.contractSeq += 1;
    out.push({
      id: `${city.cityId}-daily-${dateKey}-${tier}`,
      kind: picked.kind,
      tier,
      dateKey,
      title: picked.title,
      description: picked.description,
      baselineValue: baseline,
      target: picked.target,
      progress: isMorale ? Math.round(city.morale) : 0,
      rewardCash: picked.rewardCash,
      rewardBlueprints: picked.rewardBlueprints,
      completed: isMorale ? city.morale >= picked.target : false,
      claimed: false,
    });
  }
  return out;
}

export function ensureDailyContracts(state: GameState, nowMs: number = Date.now()): void {
  const company = state.company;
  const dateKey = getLocalDateKey(nowMs);
  for (const city of Object.values(state.cities)) {
    const hasToday =
      city.contracts.length === 4 && city.contracts.every((c) => c.dateKey === dateKey);
    if (!hasToday) {
      city.contracts = buildDailyContractsForCity(city, dateKey);
    }
  }
  if (company && company.dailyContractDate !== dateKey) {
    company.dailyContractDate = dateKey;
    company.dailySweepClaimedDate = undefined;
  }
}

export function ensureContracts(city: CityState, nowMs: number = Date.now()): void {
  const dateKey = getLocalDateKey(nowMs);
  const hasToday = city.contracts.length === 4 && city.contracts.every((c) => c.dateKey === dateKey);
  if (!hasToday) {
    city.contracts = buildDailyContractsForCity(city, dateKey);
  }
}

export function updateContractProgress(city: CityState): void {
  for (const ct of city.contracts) {
    if (ct.claimed) continue;
    const raw = getContractMetric(city, ct.kind);
    ct.progress = ct.kind === 'morale' ? Math.round(raw) : Math.max(0, Math.round(raw - ct.baselineValue));
    if (ct.progress >= ct.target) ct.completed = true;
  }
}
