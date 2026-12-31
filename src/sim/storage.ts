import { migrateParsedGameState } from './migrations';
import type { GameState } from './types';

export { migrateParsedGameState } from './migrations';

export const SAVE_STORAGE_KEY = 'idle-transit.save.v14';
const LEGACY_STORAGE_KEYS = [
  'idle-transit.save.v13',
  'idle-transit.save.v12',
  'idle-transit.save.v11',
  'idle-transit.save.v10',
  'idle-transit.save.v9',
  'idle-transit.save.v8',
  'idle-transit.save.v7',
  'idle-transit.save.v6',
  'idle-transit.save.v5',
  'idle-transit.save.v4',
  'idle-transit.save.v3',
];

export function serializeGameState(state: GameState): string {
  return JSON.stringify(state);
}

/**
 * Produces a lean, portable backup envelope that omits deterministically recomputable
 * geometry (polylines, offsets, edgeKeys) and transient UI/tick data (~70-80% smaller).
 */
export function serializeLeanBackup(state: GameState): string {
  const clone = JSON.parse(JSON.stringify(state)) as GameState;
  for (const city of Object.values(clone.cities)) {
    city.drones = [];
    city.historyBuckets = [];
    city.historyBucketAccumSec = 0;
    city.history1h = [];
    city.history1hAccumSec = 0;
    city.history24h = [];
    city.history24hAccumSec = 0;
    city.incomeLedger = (city.incomeLedger ?? []).slice(-12);
    if (city.analytics) {
      city.analytics.netCashHistory = (city.analytics.netCashHistory ?? []).slice(-16);
    }
    city.gazette = (city.gazette ?? []).slice(0, 12);
    for (const line of city.lines) {
      line.polyline = [];
      line.segmentLengths = [];
      line.totalLength = 0;
      line.offsetPolyline = [];
      line.offsetSegmentLengths = [];
      line.offsetTotalLength = 0;
      line.edgeKeys = [];
      line.recentEarnings = [];
      line.historyBuckets = [];
      line.historyBucketAccumSec = 0;
    }
  }
  return JSON.stringify({
    format: 'idle-transit-backup',
    backupVersion: 2,
    appVersion: '0.13.0',
    exportedAtUtcMs: Date.now(),
    state: clone,
  });
}

export function parseGameState(raw: string): GameState | null {
  try {
    const outer = JSON.parse(raw) as Record<string, unknown>;
    return migrateParsedGameState(outer);
  } catch {
    return null;
  }
}

export function saveGameToStorage(state: GameState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeGameState(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadGameFromStorage(): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (raw) return parseGameState(raw);
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacy = window.localStorage.getItem(legacyKey);
      if (legacy) {
        const migrated = parseGameState(legacy);
        if (migrated) {
          saveGameToStorage(migrated);
          return migrated;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function clearGameStorage(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }
  } catch {
    // Ignore
  }
}
