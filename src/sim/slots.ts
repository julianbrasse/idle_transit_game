import { SAVE_STORAGE_KEY, parseGameState, serializeGameState } from './storage';
import type { GameState, GlobalProfile, SaveSlotMeta } from './types';

export const MAX_SAVE_SLOTS = 6;
export const SLOTS_INDEX_KEY = 'idle-transit.slots.v1';
export const PROFILE_KEY = 'idle-transit.profile.v1';
const SLOT_KEY_PREFIX = 'idle-transit.slot.';

function getSlotStorageKey(slotId: string): string {
  return `${SLOT_KEY_PREFIX}${slotId}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const ls = (globalThis as { localStorage?: Storage }).localStorage;
      if (ls) return ls;
    }
  } catch {
    return null;
  }
  return null;
}

function buildSlotMeta(state: GameState, slotId: string, label?: string): SaveSlotMeta {
  const activeCity = state.cities[state.activeCityId];
  const companyName = state.company?.name ?? 'Untitled Network';
  return {
    slotId,
    label: label?.trim() || companyName,
    companyName,
    gameMode: state.company?.gameMode ?? 'standard',
    scenarioId: state.company?.scenarioId,
    scenarioCompleted: state.company?.scenarioCompleted,
    activeCityId: state.activeCityId,
    cash: activeCity ? Math.round(activeCity.cash) : 0,
    prestigeCount: state.company?.prestigeCount ?? 0,
    lastSavedAtMs: state.lastSavedAtMs || Date.now(),
  };
}

function readSlotsIndexRaw(storage: Storage): SaveSlotMeta[] | null {
  try {
    const raw = storage.getItem(SLOTS_INDEX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (entry): entry is SaveSlotMeta =>
        Boolean(entry && typeof entry === 'object' && typeof (entry as SaveSlotMeta).slotId === 'string')
    );
  } catch {
    return null;
  }
}

function writeSlotsIndex(storage: Storage, slots: SaveSlotMeta[]): void {
  try {
    storage.setItem(SLOTS_INDEX_KEY, JSON.stringify(slots.slice(0, MAX_SAVE_SLOTS)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function saveGlobalProfile(storage: Storage, profile: GlobalProfile): void {
  try {
    storage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function ensureMigratedLegacySlot(storage: Storage): SaveSlotMeta[] {
  const existing = readSlotsIndexRaw(storage);
  if (existing !== null) return existing;

  const legacyRaw = storage.getItem(SAVE_STORAGE_KEY);
  if (legacyRaw) {
    const parsed = parseGameState(legacyRaw);
    if (parsed) {
      const slotId = 'slot-1';
      try {
        storage.setItem(getSlotStorageKey(slotId), serializeGameState(parsed));
      } catch {
        // Ignore quota errors
      }
      const meta = buildSlotMeta(parsed, slotId);
      const list = [meta];
      writeSlotsIndex(storage, list);
      const profile = getGlobalProfile();
      if (!profile.activeSlotId) {
        profile.activeSlotId = slotId;
        saveGlobalProfile(storage, profile);
      }
      return list;
    }
  }
  return [];
}

export function getGlobalProfile(): GlobalProfile {
  const storage = getStorage();
  const fallback: GlobalProfile = { completedScenarioIds: [], activeSlotId: 'slot-1' };
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(PROFILE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GlobalProfile>;
    return {
      completedScenarioIds: Array.isArray(parsed.completedScenarioIds)
        ? Array.from(new Set(parsed.completedScenarioIds.filter((s): s is string => typeof s === 'string')))
        : [],
      activeSlotId:
        typeof parsed.activeSlotId === 'string' && parsed.activeSlotId.trim()
          ? parsed.activeSlotId
          : 'slot-1',
    };
  } catch {
    return fallback;
  }
}

export function recordScenarioCompleted(scenarioId: string): void {
  const storage = getStorage();
  if (!storage || !scenarioId) return;
  const profile = getGlobalProfile();
  if (!profile.completedScenarioIds.includes(scenarioId)) {
    profile.completedScenarioIds.push(scenarioId);
    saveGlobalProfile(storage, profile);
  }
}

export function listSaveSlots(): SaveSlotMeta[] {
  const storage = getStorage();
  if (!storage) return [];
  const slots = ensureMigratedLegacySlot(storage);
  return [...slots].sort((a, b) => b.lastSavedAtMs - a.lastSavedAtMs);
}

export function getActiveSlotId(): string {
  return getGlobalProfile().activeSlotId || 'slot-1';
}

export function setActiveSlotId(slotId: string): void {
  const storage = getStorage();
  if (!storage || !slotId.trim()) return;
  const profile = getGlobalProfile();
  profile.activeSlotId = slotId;
  saveGlobalProfile(storage, profile);
}

export function createNewSlotId(): string {
  const storage = getStorage();
  const existingIds = new Set(
    storage ? ensureMigratedLegacySlot(storage).map((s) => s.slotId) : []
  );
  for (let i = 1; i <= MAX_SAVE_SLOTS; i++) {
    const candidate = `slot-${i}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `slot-${Date.now()}`;
}

export function saveGameToSlot(state: GameState, slotId?: string, label?: string): void {
  const storage = getStorage();
  if (!storage) return;
  const resolvedSlotId = slotId || getActiveSlotId() || 'slot-1';
  const slots = ensureMigratedLegacySlot(storage);
  const existingIdx = slots.findIndex((s) => s.slotId === resolvedSlotId);
  if (existingIdx < 0 && slots.length >= MAX_SAVE_SLOTS) {
    return;
  }
  const existingLabel = existingIdx >= 0 ? slots[existingIdx].label : undefined;
  const meta = buildSlotMeta(state, resolvedSlotId, label ?? existingLabel);
  try {
    storage.setItem(getSlotStorageKey(resolvedSlotId), serializeGameState(state));
  } catch {
    return;
  }
  if (existingIdx >= 0) {
    slots[existingIdx] = meta;
  } else {
    slots.push(meta);
  }
  writeSlotsIndex(storage, slots);
  if (slotId) {
    setActiveSlotId(resolvedSlotId);
  }
}

export function loadGameFromSlot(slotId: string): GameState | null {
  const storage = getStorage();
  if (!storage) return null;
  ensureMigratedLegacySlot(storage);
  try {
    const raw = storage.getItem(getSlotStorageKey(slotId));
    if (!raw) return null;
    return parseGameState(raw);
  } catch {
    return null;
  }
}

export function cloneSaveSlot(sourceSlotId: string, label?: string): SaveSlotMeta | null {
  const storage = getStorage();
  if (!storage) return null;
  const slots = ensureMigratedLegacySlot(storage);
  if (slots.length >= MAX_SAVE_SLOTS) return null;
  const sourceState = loadGameFromSlot(sourceSlotId);
  if (!sourceState) return null;
  const sourceMeta = slots.find((s) => s.slotId === sourceSlotId);
  const newSlotId = createNewSlotId();
  const cloneState = JSON.parse(JSON.stringify(sourceState)) as GameState;
  cloneState.lastSavedAtMs = Date.now();
  const cloneLabel =
    label?.trim() || `${sourceMeta?.label ?? cloneState.company?.name ?? 'Network'} Copy`;
  const meta = buildSlotMeta(cloneState, newSlotId, cloneLabel);
  try {
    storage.setItem(getSlotStorageKey(newSlotId), serializeGameState(cloneState));
  } catch {
    return null;
  }
  slots.push(meta);
  writeSlotsIndex(storage, slots);
  return meta;
}

export function deleteSaveSlot(slotId: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  const slots = ensureMigratedLegacySlot(storage);
  const next = slots.filter((s) => s.slotId !== slotId);
  if (next.length === slots.length) return false;
  try {
    storage.removeItem(getSlotStorageKey(slotId));
  } catch {
    // Ignore
  }
  writeSlotsIndex(storage, next);
  const profile = getGlobalProfile();
  if (profile.activeSlotId === slotId) {
    profile.activeSlotId = next[0]?.slotId ?? 'slot-1';
    saveGlobalProfile(storage, profile);
  }
  return true;
}
