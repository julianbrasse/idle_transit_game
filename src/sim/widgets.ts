import { Capacitor, registerPlugin } from '@capacitor/core';
import { getCityDef } from './cities';
import { formatMoney, getOfflineCapSeconds } from './economy';
import type { GameState } from './types';

export interface WidgetSnapshot {
  companyName: string;
  cityName: string;
  cashText: string;
  cashPerSecText: string;
  happinessPct: number;
  blueprints: number;
  activeLines: number;
  activeVehicles: number;
  contractsDone: number;
  contractsTotal: number;
  gazetteHeadline: string;
  offlineCapHours: number;
  savedAtMs: number;
  theme: 'dark' | 'light';
}

interface WidgetBridgePlugin {
  syncSnapshot(opts: WidgetSnapshot): Promise<void>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

let lastWidgetSyncMs = 0;

export function buildWidgetSnapshot(state: GameState, nowMs: number = Date.now()): WidgetSnapshot | null {
  const company = state.company;
  if (!company) return null;
  const city = state.cities[state.activeCityId];
  if (!city) return null;
  const def = getCityDef(city.cityId);
  const capSec = getOfflineCapSeconds(company);
  const offlineCapHours = capSec === null ? 0 : Math.round(capSec / 3600);
  const contractsDone = city.contracts.filter((c) => c.claimed).length;
  const contractsTotal = Math.max(1, city.contracts.length);
  const latestHeadline =
    city.gazette[0]?.headline ?? `${def.name} network running smoothly.`;

  return {
    companyName: company.name,
    cityName: def.name,
    cashText: formatMoney(city.cash),
    cashPerSecText: `${formatMoney(city.telemetry.netCashPerSec)}/s`,
    happinessPct: Math.round(city.morale),
    blueprints: company.blueprints,
    activeLines: city.lines.length,
    activeVehicles: city.vehicles.length,
    contractsDone,
    contractsTotal,
    gazetteHeadline: latestHeadline,
    offlineCapHours,
    savedAtMs: nowMs,
    theme: company.theme,
  };
}

export function syncAndroidWidgets(state: GameState, force = false): void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  const now = Date.now();
  if (!force && now - lastWidgetSyncMs < 4000) return;
  const snap = buildWidgetSnapshot(state, now);
  if (!snap) return;
  lastWidgetSyncMs = now;
  WidgetBridge.syncSnapshot(snap).catch(() => undefined);
}
