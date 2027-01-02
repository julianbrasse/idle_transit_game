import { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/sfx';
import { WorldStage } from '../render/WorldStage';
import { MODE_DEPOT_META, TRANSIT_COLORS, getVariantById } from '../sim/catalog';
import { maybeRunScheduledAutoBackup } from '../sim/backups';
import { getCityDef, registerCustomCityDefs } from '../sim/cities';
import { loadCustomCityDefs, saveCustomCityDef, validateCustomCityDef } from '../sim/customMaps';
import { getLineScheduleForecast } from '../sim/economy';
import {
  cancelPendingNotifications,
  requestNotificationPermission,
  scheduleBackgroundNotifications,
} from '../platform/notifications';
import { triggerHaptic } from '../platform/haptics';
import {
  addStationToLine,
  advanceOnboarding,
  applyNetworkDraft,
  boostStationPlatform,
  buyMasterplanUpgrade,
  buyVehicle,
  changeLineMode,
  claimAllContracts,
  claimContract,
  claimDailySweepBonus,
  collectDrone,
  connectStationToNearestLine,
  createNewGame,
  deleteDepot,
  dispatchAllParkedVehicles,
  getScenarioProgress,
  recallWornVehicles,
  resetCity,
  setCityTariffPolicy,
  toggleColorblindPalette,
  toggleUnlimitedCash,
  deleteStation,
  dismissOnboarding,
  emergencyRelief,
  ensureAllRegisteredCities,
  evaluateDepotPlacement,
  evaluateNetworkDraft,
  formatMoney,
  getLineVehicleCap,
  getNextDepotBuildCost,
  getVehicleDeployCost,
  moveDepot,
  placeDepot,
  rebuildAllLines,
  recallVehicleToDepot,
  recomputeCityTelemetry,
  removeStationFromLine,
  renameCompany,
  renameDepot,
  renameStation,
  reorderLineStop,
  ONBOARDING_TOTAL_STEPS,
  repairAllVehicles,
  repairVehicle,
  resetOnboarding,
  respondToCivicEvent,
  retreatOnboarding,
  sellVehicle,
  sendCityTransfer,
  serviceLineTrack,
  setAutoBackupCadence,
  setLineAutoRecall,
  setLineCode,
  setLineColor,
  setLineNightFareSurcharge,
  setLinePeriodFrequency,
  setLineSchedulePreset,
  setLineVariant,
  setModeFarePrice,
  setSurgeHolding,
  switchCity,
  tickSimulation,
  toggleLineLoop,
  triggerCompanyPrestige,
  unlockDistrict,
  unlockTechMode,
  unlockVariant,
  upgradeCityPriorityLanes,
  upgradeDepot,
  upgradeInternationalGateway,
  upgradeStage,
  upgradeVariant,
  type SimEvent,
} from '../sim/engine';
import { snapStationToRoadside, snapToShoreline } from '../sim/placement';
import {
  createNewSlotId,
  getActiveSlotId,
  loadGameFromSlot,
  saveGameToSlot,
  setActiveSlotId,
} from '../sim/slots';
import { saveGameToStorage } from '../sim/storage';
import type {
  BottleneckStage,
  CityId,
  DepotPlacementEvaluation,
  DepotState,
  FoundingConfig,
  GameState,
  NetworkDraft,
  OfflineReport,
  DayPeriod,
  ScheduleFrequency,
  SchedulePresetId,
  StationState,
  TariffPolicy,
  TransitMode,
  Vec2,
} from '../sim/types';
import { CitiesModal } from './CitiesModal';
import { CityHubModal, type CityHubTab } from './CityHubModal';
import { CityStatsModal } from './CityStatsModal';
import { CommandConsole } from './CommandConsole';
import { CompanyModal } from './CompanyModal';
import { ContractsModal } from './ContractsModal';
import { FoundingScreen } from './FoundingScreen';
import { GazetteModal } from './GazetteModal';
import { OnboardingGuide } from './OnboardingGuide';
import {
  IconMiniMap,
  IconMinus,
  IconPlus,
  IconWarning,
  ModeIcon,
} from './Icons';
import { LinesModal } from './LinesModal';
import { ManualModal } from './ManualModal';
import { MiniMap } from './MiniMap';
import { OfflineModal } from './OfflineModal';
import { ResearchModal } from './ResearchModal';
import { DepotInspector } from './DepotInspector';
import { DistrictCharterCard } from './DistrictCharterCard';
import { StationInspector } from './StationInspector';
import { TopBar } from './TopBar';

type ActiveModal =
  | null
  | 'gazette'
  | 'lines'
  | 'city'
  | 'research'
  | 'contracts'
  | 'cities'
  | 'company'
  | 'stats'
  | 'manual';

interface GameShellProps {
  initialState: GameState;
  initialOfflineReport: OfflineReport | null;
  onResetGame: () => void;
  onImportSave: (imported: GameState) => void;
}

export function GameShell({
  initialState,
  initialOfflineReport,
  onResetGame,
  onImportSave,
}: GameShellProps) {
  const activeSlotIdRef = useRef<string>(getActiveSlotId());
  const stateRef = useRef<GameState>(initialState);
  const stageRef = useRef<WorldStage | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastFarePopupAtRef = useRef<number>(0);

  const [, setUiTick] = useState(0);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [cityHubTab, setCityHubTab] = useState<CityHubTab>('infra');
  const [showNewSlotFounding, setShowNewSlotFounding] = useState(false);
  const [statsTab, setStatsTab] = useState<'morale' | 'finance'>('morale');
  const [expandedLineId, setExpandedLineId] = useState<string | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(initialOfflineReport);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [networkDraft, setNetworkDraft] = useState<NetworkDraft | null>(null);
  const [draftPast, setDraftPast] = useState<NetworkDraft[]>([]);
  const [draftFuture, setDraftFuture] = useState<NetworkDraft[]>([]);
  const [snapToRoad, setSnapToRoad] = useState(true);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [replayingGuide, setReplayingGuide] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [undoDeleteState, setUndoDeleteState] = useState<
    | {
        kind: 'station';
        cityId: CityId;
        station: StationState;
        refund: number;
        lineRefs: Array<{
          lineId: string;
          index: number;
          isLoop: boolean;
          segmentWaypoints: Record<number, Vec2>;
        }>;
      }
    | {
        kind: 'depot';
        cityId: CityId;
        depot: DepotState;
        refund: number;
      }
    | null
  >(null);

  const pausedRef = useRef(false);
  const networkDraftRef = useRef<NetworkDraft | null>(null);
  const draftPastRef = useRef<NetworkDraft[]>([]);
  const draftFutureRef = useRef<NetworkDraft[]>([]);
  const lastDraftCoalesceRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const snapToRoadRef = useRef(true);
  const draftSeqRef = useRef(1);
  pausedRef.current = paused;
  snapToRoadRef.current = snapToRoad;
  networkDraftRef.current = networkDraft;
  draftPastRef.current = draftPast;
  draftFutureRef.current = draftFuture;

  const MAX_DRAFT_HISTORY = 30;
  const cloneDraft = (d: NetworkDraft): NetworkDraft => ({
    ...d,
    stopRefs: [...d.stopRefs],
    newStations: d.newStations.map((n) => ({
      ...n,
      pos: { ...n.pos },
      roadSnapPos: n.roadSnapPos ? { ...n.roadSnapPos } : undefined,
    })),
    movedStations: d.movedStations.map((m) => ({
      ...m,
      pos: { ...m.pos },
      roadSnapPos: m.roadSnapPos ? { ...m.roadSnapPos } : undefined,
    })),
    segmentWaypoints: Object.fromEntries(
      Object.entries(d.segmentWaypoints ?? {}).map(([k, v]) => [k, { ...v }])
    ),
  });

  const resetDraftHistory = () => {
    draftPastRef.current = [];
    draftFutureRef.current = [];
    lastDraftCoalesceRef.current = { key: '', at: 0 };
    setDraftPast([]);
    setDraftFuture([]);
  };

  const pushDraftSnapshot = (prev: NetworkDraft, coalesceKey?: string, windowMs = 450) => {
    const now = performance.now();
    if (
      coalesceKey &&
      lastDraftCoalesceRef.current.key === coalesceKey &&
      now - lastDraftCoalesceRef.current.at < windowMs
    ) {
      lastDraftCoalesceRef.current.at = now;
      return;
    }
    lastDraftCoalesceRef.current = { key: coalesceKey ?? '', at: now };
    const nextPast = [...draftPastRef.current, cloneDraft(prev)];
    if (nextPast.length > MAX_DRAFT_HISTORY) {
      nextPast.splice(0, nextPast.length - MAX_DRAFT_HISTORY);
    }
    draftPastRef.current = nextPast;
    draftFutureRef.current = [];
    setDraftPast(nextPast);
    setDraftFuture([]);
  };

  const undoDraft = () => {
    const cur = networkDraftRef.current;
    const past = draftPastRef.current;
    if (!cur || past.length === 0) return;
    sfx.playClick();
    const prev = past[past.length - 1];
    const nextPast = past.slice(0, -1);
    const nextFuture = [cloneDraft(cur), ...draftFutureRef.current].slice(0, MAX_DRAFT_HISTORY);
    draftPastRef.current = nextPast;
    draftFutureRef.current = nextFuture;
    networkDraftRef.current = prev;
    lastDraftCoalesceRef.current = { key: '', at: 0 };
    setDraftPast(nextPast);
    setDraftFuture(nextFuture);
    setNetworkDraft(prev);
    stageRef.current?.setNetworkDraft(prev, evaluateNetworkDraft(stateRef.current, prev));
  };

  const redoDraft = () => {
    const cur = networkDraftRef.current;
    const future = draftFutureRef.current;
    if (!cur || future.length === 0) return;
    sfx.playClick();
    const next = future[0];
    const nextFuture = future.slice(1);
    const nextPast = [...draftPastRef.current, cloneDraft(cur)].slice(-MAX_DRAFT_HISTORY);
    draftPastRef.current = nextPast;
    draftFutureRef.current = nextFuture;
    networkDraftRef.current = next;
    lastDraftCoalesceRef.current = { key: '', at: 0 };
    setDraftPast(nextPast);
    setDraftFuture(nextFuture);
    setNetworkDraft(next);
    stageRef.current?.setNetworkDraft(next, evaluateNetworkDraft(stateRef.current, next));
  };

  const persistState = (st: GameState) => {
    saveGameToSlot(st, activeSlotIdRef.current);
    saveGameToStorage(st);
  };

  const [selectedDepotId, setSelectedDepotId] = useState<string | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(null);
  const [depotPlaceMode, setDepotPlaceMode] = useState(false);
  const [depotBuildMode, setDepotBuildMode] = useState<TransitMode>('bus');
  const [movingDepotId, setMovingDepotId] = useState<string | null>(null);
  const [stagedDepotPos, setStagedDepotPos] = useState<Vec2 | null>(null);
  const [stagedDepotEval, setStagedDepotEval] = useState<DepotPlacementEvaluation | null>(null);
  const depotBuildModeRef = useRef<TransitMode>('bus');
  const movingDepotIdRef = useRef<string | null>(null);
  const stagedDepotPosRef = useRef<Vec2 | null>(null);
  depotBuildModeRef.current = depotBuildMode;
  movingDepotIdRef.current = movingDepotId;
  stagedDepotPosRef.current = stagedDepotPos;

  const clearStagedDepot = () => {
    setStagedDepotPos(null);
    setStagedDepotEval(null);
    stagedDepotPosRef.current = null;
    stageRef.current?.setStagedDepotPos(null);
  };

  const forceUiSync = () => setUiTick((t) => t + 1);

  const releaseSurge = () => {
    setSurgeHolding(stateRef.current, false);
  };

  const showToast = (msg: string, durationMs = 2600, keepUndo = false) => {
    setToast(msg);
    if (!keepUndo) setUndoDeleteState(null);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      setUndoDeleteState(null);
    }, durationMs);
  };

  const handleUndoDelete = () => {
    if (!undoDeleteState) return;
    const targetCity = stateRef.current.cities[undoDeleteState.cityId];
    if (!targetCity) {
      setUndoDeleteState(null);
      setToast(null);
      return;
    }
    const unlimited = Boolean(stateRef.current.company?.ruleModifiers?.unlimitedCash);
    if (!unlimited && targetCity.cash < undoDeleteState.refund) {
      showToast(`Need ${formatMoney(undoDeleteState.refund)} to undo deletion`);
      return;
    }
    if (!unlimited) {
      targetCity.cash -= undoDeleteState.refund;
    }
    if (undoDeleteState.kind === 'station') {
      if (!targetCity.stations.some((s) => s.id === undoDeleteState.station.id)) {
        targetCity.stations.push(undoDeleteState.station);
      }
      for (const ref of undoDeleteState.lineRefs) {
        const line = targetCity.lines.find((l) => l.id === ref.lineId);
        if (!line || line.stopIds.includes(undoDeleteState.station.id)) continue;
        const insertAt = Math.max(0, Math.min(line.stopIds.length, ref.index));
        line.stopIds.splice(insertAt, 0, undoDeleteState.station.id);
        line.isLoop = ref.isLoop;
        line.segmentWaypoints = { ...ref.segmentWaypoints };
      }
      const def = getCityDef(undoDeleteState.cityId);
      rebuildAllLines(def, targetCity);
      recomputeCityTelemetry(targetCity, stateRef.current.company);
      setSelectedStationId(undoDeleteState.station.id);
      sfx.playPlaceStation();
      setUndoDeleteState(null);
      showToast(`Restored ${undoDeleteState.station.name}`);
    } else {
      if (!Array.isArray(targetCity.depots)) targetCity.depots = [];
      if (!targetCity.depots.some((d) => d.id === undoDeleteState.depot.id)) {
        targetCity.depots.push(undoDeleteState.depot);
      }
      recomputeCityTelemetry(targetCity, stateRef.current.company);
      setSelectedDepotId(undoDeleteState.depot.id);
      stageRef.current?.setSelectedDepotId(undoDeleteState.depot.id);
      sfx.playPlaceStation();
      setUndoDeleteState(null);
      showToast(`Restored ${undoDeleteState.depot.name}`);
    }
    persistState(stateRef.current);
    forceUiSync();
  };

  const performDeleteStation = (id: string) => {
    const curCity = stateRef.current.cities[stateRef.current.activeCityId];
    const st = curCity.stations.find((s) => s.id === id);
    const snapshot = st
      ? {
          station: {
            ...st,
            pos: { ...st.pos },
            roadSnapPos: st.roadSnapPos ? { ...st.roadSnapPos } : undefined,
            queuesByDest: st.queuesByDest ? { ...st.queuesByDest } : undefined,
            pedestrianLinkIds: st.pedestrianLinkIds ? [...st.pedestrianLinkIds] : undefined,
          },
          lineRefs: curCity.lines
            .map((line) => ({ line, idx: line.stopIds.indexOf(id) }))
            .filter((x) => x.idx >= 0)
            .map(({ line, idx }) => ({
              lineId: line.id,
              index: idx,
              isLoop: line.isLoop,
              segmentWaypoints: Object.fromEntries(
                Object.entries(line.segmentWaypoints ?? {}).map(([k, v]) => [k, { ...v }])
              ),
            })),
        }
      : null;
    const res = deleteStation(stateRef.current, id);
    handleSimEvents(res.events);
    if (res.ok) {
      setSelectedStationId((cur) => (cur === id ? null : cur));
      if (!networkDraftRef.current && snapshot) {
        setUndoDeleteState({
          kind: 'station',
          cityId: stateRef.current.activeCityId,
          station: snapshot.station,
          refund: res.refund,
          lineRefs: snapshot.lineRefs,
        });
        showToast(
          `Demolished ${snapshot.station.name} (+${formatMoney(res.refund)})`,
          5000,
          true
        );
      }
    } else if (res.reason) {
      showToast(res.reason);
    }
    persistState(stateRef.current);
    forceUiSync();
  };

  // Handle PWA shortcut deep links (e.g. /?open=stats or /?open=contracts)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const openParam = params.get('open');
      if (openParam === 'stats') {
        setStatsTab('finance');
        setActiveModal('stats');
      } else if (openParam === 'contracts') {
        setActiveModal('contracts');
      } else if (openParam === 'gazette') {
        setActiveModal('gazette');
      }
      if (openParam) {
        params.delete('open');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore query parsing failures
    }
  }, []);

  // Auto-release Boost whenever a modal opens, simulation pauses, or editor opens
  useEffect(() => {
    if (activeModal || paused || networkDraft) {
      releaseSurge();
    }
  }, [activeModal, paused, networkDraft]);

  // Keep DOM data-theme synchronized with company.theme
  useEffect(() => {
    const theme = stateRef.current.company?.theme ?? 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  });

  // Desktop keyboard shortcuts (strictly ignores text inputs)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if ((e.metaKey || e.ctrlKey) && networkDraftRef.current && !activeModal) {
        const lk = e.key.toLowerCase();
        if (lk === 'z' && e.shiftKey) {
          e.preventDefault();
          redoDraft();
          return;
        }
        if (lk === 'z' && !e.shiftKey) {
          e.preventDefault();
          undoDraft();
          return;
        }
        if (lk === 'y') {
          e.preventDefault();
          redoDraft();
          return;
        }
      }
      if (e.key === 'Escape') {
        if (activeModal) {
          setActiveModal(null);
        } else if (networkDraftRef.current) {
          closeEditor();
        } else if (depotPlaceMode) {
          clearStagedDepot();
          setDepotPlaceMode(false);
          setMovingDepotId(null);
          stageRef.current?.setDepotPlaceMode(false);
        } else if (selectedDepotId) {
          setSelectedDepotId(null);
          stageRef.current?.setSelectedDepotId(null);
        } else if (selectedDistrictId) {
          setSelectedDistrictId(null);
        } else if (selectedStationId) {
          setSelectedStationId(null);
        }
        return;
      }
      if (e.code === 'Space' && !activeModal && !pausedRef.current) {
        e.preventDefault();
        if (!e.repeat) {
          const ev = setSurgeHolding(stateRef.current, true);
          handleSimEvents(ev);
          forceUiSync();
        }
        return;
      }
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'p') {
        handleTogglePause();
      } else if ((k === 'e' || k === 'b' || k === 'c') && !activeModal) {
        if (networkDraftRef.current) {
          closeEditor();
        } else {
          const curCity = stateRef.current.cities[stateRef.current.activeCityId];
          openEditor(curCity.lines[0]?.id ?? 'new');
        }
      } else if (k === 'u') {
        setActiveModal((prev) => (prev === 'city' ? null : 'city'));
      } else if (k === 'l') {
        setActiveModal((prev) => (prev === 'lines' ? null : 'lines'));
      } else if (k === 'r') {
        setActiveModal((prev) => (prev === 'research' ? null : 'research'));
      } else if (k === 'f') {
        setStatsTab('finance');
        setActiveModal((prev) => (prev === 'stats' ? null : 'stats'));
      } else if (e.key === '?') {
        setActiveModal((prev) => (prev === 'manual' ? null : 'manual'));
      } else if (k === 'arrowleft' || k === 'a') {
        const vp = stageRef.current?.getViewportWorldRect();
        if (vp) stageRef.current?.panTo({ x: vp.x + vp.w * 0.35, y: vp.y + vp.h * 0.5 });
      } else if (k === 'arrowright' || k === 'd') {
        const vp = stageRef.current?.getViewportWorldRect();
        if (vp) stageRef.current?.panTo({ x: vp.x + vp.w * 0.65, y: vp.y + vp.h * 0.5 });
      } else if (k === 'arrowup' || k === 'w') {
        const vp = stageRef.current?.getViewportWorldRect();
        if (vp) stageRef.current?.panTo({ x: vp.x + vp.w * 0.5, y: vp.y + vp.h * 0.35 });
      } else if (k === 'arrowdown' || k === 's') {
        const vp = stageRef.current?.getViewportWorldRect();
        if (vp) stageRef.current?.panTo({ x: vp.x + vp.w * 0.5, y: vp.y + vp.h * 0.65 });
      } else if (k === '+' || k === '=') {
        stageRef.current?.adjustZoom(1.24);
      } else if (k === '-') {
        stageRef.current?.adjustZoom(0.8);
      } else if (k === '0') {
        stageRef.current?.recenter();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        releaseSurge();
        forceUiSync();
      }
    };
    const onBlur = () => {
      releaseSurge();
      forceUiSync();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeModal, depotPlaceMode, selectedDepotId, selectedDistrictId, selectedStationId]);

  useEffect(() => {
    stageRef.current?.setSelectedStationId(selectedStationId);
  }, [selectedStationId]);

  const handleSimEvents = (events: SimEvent[]) => {
    const now = performance.now();
    for (const ev of events) {
      if (
        ev.kind === 'station-placed' ||
        ev.kind === 'station-moved' ||
        ev.kind === 'line-created' ||
        ev.kind === 'district-unlocked'
      ) {
        sfx.playPlaceStation();
        if (ev.pos) stageRef.current?.spawnSurgeRipple(ev.pos.x, ev.pos.y, 0x22d3ee, 180);
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'station-deleted' || ev.kind === 'vehicle-sold') {
        sfx.playClick();
        if (ev.pos && ev.amount) {
          stageRef.current?.spawnPopup(ev.pos, `+${formatMoney(ev.amount)}`, '#10B981');
        }
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'vehicle-deployed') {
        sfx.playUpgrade();
        if (ev.pos) {
          stageRef.current?.spawnSurgeRipple(ev.pos.x, ev.pos.y, 0x10b981, 130);
          stageRef.current?.spawnPopup(ev.pos, '+1 UNIT', '#10B981');
        }
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'fare-cleared') {
        if (ev.pos && ev.amount && now - lastFarePopupAtRef.current > 2400) {
          lastFarePopupAtRef.current = now;
          stageRef.current?.spawnPopup(ev.pos, `+${formatMoney(ev.amount)}`, '#22D3EE');
        }
      } else if (
        ev.kind === 'upgrade' ||
        ev.kind === 'repair' ||
        ev.kind === 'mode-unlocked' ||
        ev.kind === 'masterplan' ||
        ev.kind === 'variant-unlocked' ||
        ev.kind === 'variant-upgraded' ||
        ev.kind === 'gateway-upgraded' ||
        ev.kind === 'interchange-upgraded' ||
        ev.kind === 'transfer-sent'
      ) {
        if (ev.kind === 'upgrade' && ev.message?.includes('Lv')) {
          sfx.playLineUpgrade();
        } else if (ev.kind === 'gateway-upgraded' || ev.kind === 'interchange-upgraded') {
          sfx.playDrone(true);
        } else {
          sfx.playUpgrade();
        }
        if (ev.pos) stageRef.current?.spawnSurgeRipple(ev.pos.x, ev.pos.y, 0xf59e0b, 185);
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'error') {
        sfx.playCrisisAlert();
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'notice' || ev.kind === 'depot-placed' || ev.kind === 'depot-moved' || ev.kind === 'depot-upgraded') {
        if (ev.kind === 'depot-placed' || ev.kind === 'depot-moved') {
          sfx.playPlaceStation();
          triggerHaptic('medium');
          if (ev.pos) stageRef.current?.spawnSurgeRipple(ev.pos.x, ev.pos.y, 0x22d3ee, 160);
        } else if (ev.kind === 'depot-upgraded') {
          sfx.playLineUpgrade();
        }
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'contract-claimed') {
        sfx.playContractClaim();
        triggerHaptic('success');
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'civic-event' || ev.kind === 'prestige') {
        sfx.playDrone(true);
        triggerHaptic('success');
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'surge-start') {
        sfx.playSurgeStart();
        triggerHaptic('light');
      } else if (ev.kind === 'drone-collected') {
        sfx.playDrone(false);
        triggerHaptic('light');
        if (ev.pos && ev.amount) {
          stageRef.current?.spawnPopup(ev.pos, `+${formatMoney(ev.amount)}`, '#38BDF8');
        }
        if (ev.message) showToast(`Courier Drone ${ev.message}`);
      } else if (ev.kind === 'golden-drone') {
        sfx.playDrone(true);
        triggerHaptic('success');
        if (ev.pos && ev.amount) {
          stageRef.current?.spawnPopup(ev.pos, `GOLDEN +${formatMoney(ev.amount)}`, '#FBBF24');
          stageRef.current?.spawnSurgeRipple(ev.pos.x, ev.pos.y, 0xfbbf24, 240);
        }
        showToast(`Golden Drone ${ev.message ?? ''} · 2x Fares!`);
      } else if (ev.kind === 'crisis-entered') {
        sfx.playCrisisAlert();
        if (ev.message) showToast(ev.message);
      } else if (ev.kind === 'achievement') {
        sfx.playDrone(true);
        if (ev.message) showToast(`Achievement: ${ev.message}`);
      } else if (ev.kind === 'city-switched') {
        sfx.playCitySwitch();
        if (ev.message) showToast(`Switched to ${ev.message}`);
      }
    }
  };


  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    sfx.setMuted(Boolean(stateRef.current.company?.muted));
    persistState(stateRef.current);
    maybeRunScheduledAutoBackup(stateRef.current, Date.now());

    const stage = new WorldStage(host, {
      onStationTap: (stationId) => {
        sfx.playClick();
        setSelectedDepotId(null);
        stageRef.current?.setSelectedDepotId(null);
        setSelectedDistrictId(null);
        setSelectedStationId((prev) => (prev === stationId ? null : stationId));
      },
      onDepotTap: (depotId) => {
        sfx.playClick();
        setSelectedStationId(null);
        setSelectedDistrictId(null);
        setSelectedDepotId((prev) => {
          const next = prev === depotId ? null : depotId;
          stageRef.current?.setSelectedDepotId(next);
          return next;
        });
      },
      onDepotPlaceTap: (worldPos) => {
        sfx.playClick();
        const relocateId = movingDepotIdRef.current;
        const evalRes = evaluateDepotPlacement(
          stateRef.current,
          worldPos,
          depotBuildModeRef.current,
          relocateId
        );
        setStagedDepotPos(evalRes.pos);
        setStagedDepotEval(evalRes);
        stagedDepotPosRef.current = evalRes.pos;
        stageRef.current?.setStagedDepotPos(evalRes.pos, relocateId);
      },
      onDistrictTap: (districtId) => {
        sfx.playClick();
        setSelectedStationId(null);
        setSelectedDepotId(null);
        stageRef.current?.setSelectedDepotId(null);
        setSelectedDistrictId(districtId);
      },
      onDraftTapMap: (worldPos) => {
        sfx.playClick();
        const tempId = `draft-${Date.now()}-${draftSeqRef.current++}`;
        const raw = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
        const cityDef = getCityDef(stateRef.current.activeCityId);
        setNetworkDraft((prev) => {
          if (!prev) return prev;
          pushDraftSnapshot(prev);
          const isDock = prev.mode === 'ferry';
          let pos = raw;
          let roadSnapPos: Vec2 | undefined;
          if (isDock) {
            const sh = snapToShoreline(cityDef, raw);
            if (sh.snapDist <= 160) pos = sh.pos;
          } else if (snapToRoadRef.current) {
            const sn = snapStationToRoadside(cityDef, raw, prev.mode === 'cable' ? 48 : 110);
            pos = sn.pos;
            roadSnapPos = sn.roadSnapPos;
          }
          return {
            ...prev,
            newStations: [...prev.newStations, { tempId, pos, roadSnapPos, isDock }],
            stopRefs: [...prev.stopRefs, tempId],
          };
        });
      },
      onDraftTapStation: (ref) => {
        if (!ref.startsWith('draft-')) {
          setSelectedStationId(ref);
        }
        sfx.playClick();
        setNetworkDraft((prev) => {
          if (!prev) return prev;
          if (prev.stopRefs.includes(ref)) {
            pushDraftSnapshot(prev);
            return {
              ...prev,
              stopRefs: prev.stopRefs.filter((r) => r !== ref),
              newStations: ref.startsWith('draft-')
                ? prev.newStations.filter((n) => n.tempId !== ref)
                : prev.newStations,
            };
          }
          const curCity = stateRef.current.cities[stateRef.current.activeCityId];
          const existingSt = curCity.stations.find((s) => s.id === ref);
          if (existingSt) {
            if (prev.mode === 'ferry' && !existingSt.isDock) {
              showToast('Ferry lines only connect waterfront docks');
              return prev;
            }
            if (prev.mode !== 'ferry' && existingSt.isDock) {
              showToast('Land lines cannot use ferry docks');
              return prev;
            }
          }
          pushDraftSnapshot(prev);
          return { ...prev, stopRefs: [...prev.stopRefs, ref] };
        });
      },
      onDraftMoveStation: (ref, worldPos) => {
        const raw = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
        const cityDef = getCityDef(stateRef.current.activeCityId);
        setNetworkDraft((prev) => {
          if (!prev) return prev;
          pushDraftSnapshot(prev, `move:${ref}`, 450);
          let pos = raw;
          let roadSnapPos: Vec2 | undefined;
          const isDraftDock =
            ref.startsWith('draft-') &&
            prev.newStations.find((n) => n.tempId === ref)?.isDock;
          const curCity = stateRef.current.cities[stateRef.current.activeCityId];
          const isExistingDock = curCity.stations.find((s) => s.id === ref)?.isDock;
          if (isDraftDock || isExistingDock) {
            const sh = snapToShoreline(cityDef, raw);
            if (sh.snapDist <= 160) pos = sh.pos;
          } else if (snapToRoadRef.current) {
            const sn = snapStationToRoadside(cityDef, raw, prev.mode === 'cable' ? 48 : 110);
            pos = sn.pos;
            roadSnapPos = sn.roadSnapPos;
          }
          if (ref.startsWith('draft-')) {
            return {
              ...prev,
              newStations: prev.newStations.map((n) =>
                n.tempId === ref ? { ...n, pos, roadSnapPos } : n
              ),
            };
          }
          const exists = prev.movedStations.some((m) => m.stationId === ref);
          return {
            ...prev,
            movedStations: exists
              ? prev.movedStations.map((m) =>
                  m.stationId === ref ? { stationId: ref, pos, roadSnapPos } : m
                )
              : [...prev.movedStations, { stationId: ref, pos, roadSnapPos }],
          };
        });
      },
      onDraftWaypointDrag: (legIndex, worldPos) => {
        const rounded = { x: Math.round(worldPos.x), y: Math.round(worldPos.y) };
        setNetworkDraft((prev) => {
          if (!prev) return prev;
          pushDraftSnapshot(prev, `wp:${legIndex}`, 450);
          return {
            ...prev,
            segmentWaypoints: { ...prev.segmentWaypoints, [legIndex]: rounded },
          };
        });
      },
      onDroneTap: (droneId) => {
        const res = collectDrone(stateRef.current, droneId, Date.now());
        handleSimEvents(res.events);
        persistState(stateRef.current);
        forceUiSync();
      },
      onVehicleTap: (vehicleId) => {
        const res = repairVehicle(stateRef.current, vehicleId);
        handleSimEvents(res.events);
        forceUiSync();
      },
      onDraftConnectStations: (fromRef, toRef) => {
        sfx.playClick();
        setNetworkDraft((prev) => {
          if (!prev) return prev;
          const refs = [...prev.stopRefs];
          const fromIdx = refs.indexOf(fromRef);
          const toIdx = refs.indexOf(toRef);
          if (fromIdx === -1 && toIdx === -1) {
            pushDraftSnapshot(prev);
            return { ...prev, stopRefs: [...refs, fromRef, toRef] };
          }
          if (fromIdx !== -1 && toIdx === -1) {
            pushDraftSnapshot(prev);
            if (fromIdx === 0) return { ...prev, stopRefs: [toRef, ...refs] };
            return { ...prev, stopRefs: [...refs, toRef] };
          }
          if (fromIdx === -1 && toIdx !== -1) {
            pushDraftSnapshot(prev);
            return { ...prev, stopRefs: [...refs, fromRef] };
          }
          if (
            !prev.isLoop &&
            refs.length >= 3 &&
            ((fromIdx === 0 && toIdx === refs.length - 1) ||
              (fromIdx === refs.length - 1 && toIdx === 0))
          ) {
            pushDraftSnapshot(prev);
            return { ...prev, isLoop: true };
          }
          return prev;
        });
      },
    });
    stageRef.current = stage;
    stage.init(stateRef.current.activeCityId, stateRef.current.company?.theme ?? 'dark').catch(() => {
      showToast('WebGL map unavailable in this browser');
    });

    let rafId = 0;
    let lastFrame = performance.now();
    let uiAcc = 0;
    let saveAcc = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      if (!pausedRef.current) {
        const events = tickSimulation(stateRef.current, dt, Date.now());
        if (events.length > 0) handleSimEvents(events);
      }
      stage.render(stateRef.current, pausedRef.current ? 0 : dt, dt);

      const curCity = stateRef.current.cities[stateRef.current.activeCityId];
      const uiInterval = curCity?.surgeHolding ? 0.06 : 0.14;
      uiAcc += dt;
      if (uiAcc >= uiInterval) {
        uiAcc = 0;
        forceUiSync();
      }
      saveAcc += dt;
      if (saveAcc >= 8) {
        saveAcc = 0;
        const nowMs = Date.now();
        stateRef.current.lastSavedAtMs = nowMs;
        persistState(stateRef.current);
        maybeRunScheduledAutoBackup(stateRef.current, nowMs);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    const persistOnHide = () => {
      stateRef.current.lastSavedAtMs = Date.now();
      persistState(stateRef.current);
      if (document.visibilityState === 'hidden') {
        void scheduleBackgroundNotifications(stateRef.current);
      } else {
        void cancelPendingNotifications();
      }
    };
    window.addEventListener('pagehide', persistOnHide);
    document.addEventListener('visibilitychange', persistOnHide);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pagehide', persistOnHide);
      document.removeEventListener('visibilitychange', persistOnHide);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      stage.destroy();
      stageRef.current = null;
    };
  }, []);

  const state = stateRef.current;
  const company = state.company!;
  const city = state.cities[state.activeCityId];
  const selectedStation = selectedStationId
    ? city.stations.find((s) => s.id === selectedStationId) ?? null
    : null;
  const readyContractsCount = city.contracts.filter((c) => c.completed && !c.claimed).length;
  const networkDraftEval = networkDraft ? evaluateNetworkDraft(state, networkDraft) : null;

  // Keep WorldStage draft overlay synchronized with latest draft & reactive cash evaluation
  useEffect(() => {
    stageRef.current?.setNetworkDraft(networkDraft, networkDraftEval);
  });

  const buildDraftForTarget = (targetId: string | 'new'): NetworkDraft => {
    const curCity = stateRef.current.cities[stateRef.current.activeCityId];
    const curComp = stateRef.current.company!;
    if (targetId === 'new') {
      const unlocked = curComp.unlockedTechModes ?? ['bus'];
      const mode: TransitMode = unlocked[0] ?? 'bus';
      return {
        targetLineId: 'new',
        mode,
        code: '',
        color: TRANSIT_COLORS[curCity.lines.length % TRANSIT_COLORS.length].hex,
        isLoop: false,
        stopRefs: [],
        newStations: [],
        movedStations: [],
        segmentWaypoints: {},
      };
    }
    const line = curCity.lines.find((l) => l.id === targetId);
    if (!line) return buildDraftForTarget('new');
    return {
      targetLineId: line.id,
      mode: line.mode,
      code: line.code,
      color: line.color,
      isLoop: Boolean(line.isLoop),
      stopRefs: [...line.stopIds],
      newStations: [],
      movedStations: [],
      segmentWaypoints: { ...(line.segmentWaypoints ?? {}) },
    };
  };

  const closeEditor = () => {
    setNetworkDraft(null);
    networkDraftRef.current = null;
    resetDraftHistory();
    stageRef.current?.setNetworkDraft(null, null);
    setDepotPlaceMode(false);
    setMovingDepotId(null);
    stageRef.current?.setDepotPlaceMode(false);
    persistState(stateRef.current);
  };

  const openEditor = (targetLineId?: string | 'new') => {
    sfx.playClick();
    setSelectedStationId(null);
    setSelectedDepotId(null);
    stageRef.current?.setSelectedDepotId(null);
    setActiveModal(null);
    setDepotPlaceMode(false);
    setMovingDepotId(null);
    stageRef.current?.setDepotPlaceMode(false);
    const curCity = stateRef.current.cities[stateRef.current.activeCityId];
    const chosen =
      curCity.lines.length === 0 ? 'new' : (targetLineId ?? curCity.lines[0]?.id ?? 'new');
    const nextDraft = buildDraftForTarget(chosen);
    resetDraftHistory();
    setNetworkDraft(nextDraft);
    networkDraftRef.current = nextDraft;
    stageRef.current?.setNetworkDraft(nextDraft, evaluateNetworkDraft(stateRef.current, nextDraft));
  };

  const selectDraftTarget = (targetId: string | 'new') => {
    sfx.playClick();
    setDepotPlaceMode(false);
    setMovingDepotId(null);
    stageRef.current?.setDepotPlaceMode(false);
    const nextDraft = buildDraftForTarget(targetId);
    resetDraftHistory();
    setNetworkDraft(nextDraft);
    networkDraftRef.current = nextDraft;
    stageRef.current?.setNetworkDraft(nextDraft, evaluateNetworkDraft(stateRef.current, nextDraft));
  };

  const handleResetCity = (cityId: CityId) => {
    const res = resetCity(stateRef.current, cityId, Date.now());
    handleSimEvents(res.events);
    if (res.ok) {
      if (cityId === stateRef.current.activeCityId) {
        closeEditor();
        setSelectedStationId(null);
        setSelectedDepotId(null);
        setSelectedDistrictId(null);
        stageRef.current?.setSelectedDepotId(null);
        stageRef.current?.recenter();
      }
      persistState(stateRef.current);
    } else if (res.reason) {
      showToast(res.reason);
    }
    forceUiSync();
  };

  const handleToggleUnlimitedCash = () => {
    const res = toggleUnlimitedCash(stateRef.current);
    handleSimEvents(res.events);
    if (!res.ok && res.reason) showToast(res.reason);
    else showToast(res.enabled ? 'Unlimited Cash enabled' : 'Unlimited Cash disabled');
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleLoadSlot = (slotId: string) => {
    const loaded = loadGameFromSlot(slotId);
    if (!loaded || !loaded.company) {
      showToast('Could not load selected save slot');
      return;
    }
    activeSlotIdRef.current = slotId;
    setActiveSlotId(slotId);
    saveGameToStorage(loaded);
    onImportSave(loaded);
  };

  const handleLaunchNewSlot = (config: FoundingConfig) => {
    const newSlotId = createNewSlotId();
    const next = createNewGame(config, Date.now());
    activeSlotIdRef.current = newSlotId;
    saveGameToSlot(next, newSlotId);
    setActiveSlotId(newSlotId);
    saveGameToStorage(next);
    setShowNewSlotFounding(false);
    onImportSave(next);
  };

  const applyDraft = () => {
    if (!networkDraft) return;
    const res = applyNetworkDraft(stateRef.current, networkDraft, Date.now());
    handleSimEvents(res.events);
    if (res.ok) {
      triggerHaptic('medium');
      closeEditor();
      persistState(stateRef.current);
      forceUiSync();
    } else if (res.reason) {
      showToast(res.reason);
    }
  };

  const handleTogglePause = () => {
    sfx.playClick();
    setPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      if (next) releaseSurge();
      return next;
    });
  };

  const handleUnlockDistrict = (districtId: string) => {
    const res = unlockDistrict(stateRef.current, districtId);
    handleSimEvents(res.events);
    if (!res.ok && res.reason) {
      showToast(res.reason);
    } else {
      persistState(stateRef.current);
    }
    forceUiSync();
  };

  const handleToggleTheme = () => {
    company.theme = company.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', company.theme);
    stageRef.current?.setTheme(company.theme);
    sfx.playClick();
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleToggleMute = () => {
    company.muted = !company.muted;
    sfx.setMuted(company.muted);
    if (!company.muted) sfx.playClick();
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleToggleNotifications = () => {
    sfx.playClick();
    if (company.notificationsEnabled) {
      company.notificationsEnabled = false;
      void cancelPendingNotifications();
      showToast('Notifications disabled');
      persistState(stateRef.current);
      forceUiSync();
      return;
    }
    void requestNotificationPermission().then((granted) => {
      if (!stateRef.current.company) return;
      if (granted) {
        stateRef.current.company.notificationsEnabled = true;
        showToast('Notifications enabled');
      } else {
        stateRef.current.company.notificationsEnabled = false;
        showToast('Notification permission denied');
      }
      persistState(stateRef.current);
      forceUiSync();
    });
  };

  const handleChangeLineMode = (lineId: string, mode: TransitMode) => {
    const res = changeLineMode(stateRef.current, lineId, mode);
    handleSimEvents(res.events);
    if (res.ok) {
      sfx.playLineUpgrade();
      setNetworkDraft((prev) =>
        prev && prev.targetLineId === lineId ? { ...prev, mode, segmentWaypoints: {} } : prev
      );
    } else if (res.reason) {
      showToast(res.reason);
    }
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleConfirmStagedDepot = () => {
    const pos = stagedDepotPosRef.current;
    if (!pos) return;
    const relocateId = movingDepotIdRef.current;
    if (relocateId) {
      const res = moveDepot(stateRef.current, relocateId, pos);
      handleSimEvents(res.events);
      if (res.ok) {
        closeEditor();
        setSelectedDepotId(relocateId);
        stageRef.current?.setSelectedDepotId(relocateId);
        persistState(stateRef.current);
      } else if (res.reason) {
        showToast(res.reason);
      }
      forceUiSync();
      return;
    }
    const res = placeDepot(stateRef.current, pos, depotBuildModeRef.current);
    handleSimEvents(res.events);
    if (res.ok) {
      clearStagedDepot();
      setDepotPlaceMode(false);
      stageRef.current?.setDepotPlaceMode(false);
      if (res.depotId) {
        setSelectedDepotId(res.depotId);
        stageRef.current?.setSelectedDepotId(res.depotId);
      }
      persistState(stateRef.current);
    } else if (res.reason) {
      showToast(res.reason);
    }
    forceUiSync();
  };

  const handleStartBuildDepot = (mode?: TransitMode) => {
    const nextMode: TransitMode = mode ?? depotBuildModeRef.current ?? 'bus';
    clearStagedDepot();
    setActiveModal(null);
    setSelectedStationId(null);
    setSelectedDistrictId(null);
    setSelectedDepotId(null);
    stageRef.current?.setSelectedDepotId(null);
    const chosen = city.lines[0]?.id ?? 'new';
    const nextDraft = buildDraftForTarget(chosen);
    setNetworkDraft(nextDraft);
    networkDraftRef.current = nextDraft;
    stageRef.current?.setNetworkDraft(nextDraft, evaluateNetworkDraft(stateRef.current, nextDraft));
    setMovingDepotId(null);
    setDepotBuildMode(nextMode);
    setDepotPlaceMode(true);
    stageRef.current?.setDepotPlaceMode(true, nextMode);
    showToast(`Tap site to preview ${MODE_DEPOT_META[nextMode].name}`);
  };

  const handleToggleDepotBuild = () => {
    sfx.playClick();
    clearStagedDepot();
    setMovingDepotId(null);
    setDepotPlaceMode((prev) => {
      const next = !prev;
      if (next) {
        setSelectedDepotId(null);
        stageRef.current?.setSelectedDepotId(null);
      }
      stageRef.current?.setDepotPlaceMode(next, depotBuildModeRef.current);
      return next;
    });
  };

  const handleSelectDepotBuildMode = (mode: TransitMode) => {
    sfx.playClick();
    clearStagedDepot();
    setMovingDepotId(null);
    setSelectedDepotId(null);
    stageRef.current?.setSelectedDepotId(null);
    setDepotBuildMode(mode);
    setDepotPlaceMode(true);
    stageRef.current?.setDepotPlaceMode(true, mode);
  };

  const handleMoveDepot = (depotId: string) => {
    const dp = city.depots?.find((d) => d.id === depotId);
    if (!dp) return;
    const mode = dp.mode ?? 'bus';
    sfx.playClick();
    clearStagedDepot();
    setActiveModal(null);
    setSelectedStationId(null);
    setSelectedDistrictId(null);
    setSelectedDepotId(null);
    stageRef.current?.setSelectedDepotId(null);
    if (!networkDraftRef.current) {
      const chosen = city.lines[0]?.id ?? 'new';
      const nextDraft = buildDraftForTarget(chosen);
      resetDraftHistory();
      setNetworkDraft(nextDraft);
      networkDraftRef.current = nextDraft;
      stageRef.current?.setNetworkDraft(
        nextDraft,
        evaluateNetworkDraft(stateRef.current, nextDraft)
      );
    }
    setMovingDepotId(depotId);
    setDepotBuildMode(mode);
    setDepotPlaceMode(true);
    stageRef.current?.setDepotPlaceMode(true, mode);
    showToast(`Tap a new site to move ${dp.name} ($75)`);
  };

  const handleRecallVehicle = (vehicleId: string) => {
    const res = recallVehicleToDepot(stateRef.current, vehicleId);
    handleSimEvents(res.events);
    if (res.ok) sfx.playClick();
    else if (res.reason) showToast(res.reason);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleServiceTrack = (lineId: string) => {
    const res = serviceLineTrack(stateRef.current, lineId);
    handleSimEvents(res.events);
    if (res.ok) sfx.playUpgrade();
    else if (res.reason) showToast(res.reason);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleSetAutoRecall = (lineId: string, pct: number) => {
    const res = setLineAutoRecall(stateRef.current, lineId, pct);
    handleSimEvents(res.events);
    if (res.ok) sfx.playClick();
    else if (res.reason) showToast(res.reason);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleSetNightFareSurcharge = (lineId: string, pct: number) => {
    const res = setLineNightFareSurcharge(stateRef.current, lineId, pct);
    handleSimEvents(res.events);
    if (res.ok) sfx.playClick();
    else if (res.reason) showToast(res.reason);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleUpgradeDepot = (depotId: string) => {
    const res = upgradeDepot(stateRef.current, depotId);
    handleSimEvents(res.events);
    if (res.ok) sfx.playLineUpgrade();
    else if (res.reason) showToast(res.reason);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleRenameDepot = (depotId: string, name: string) => {
    const res = renameDepot(stateRef.current, depotId, name);
    handleSimEvents(res.events);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleDeleteDepot = (depotId: string) => {
    const curCity = stateRef.current.cities[stateRef.current.activeCityId];
    const dp = curCity.depots?.find((d) => d.id === depotId);
    const snapshot = dp
      ? {
          ...dp,
          pos: { ...dp.pos },
          drivewayPos: dp.drivewayPos ? { ...dp.drivewayPos } : undefined,
          roadSnapPos: dp.roadSnapPos ? { ...dp.roadSnapPos } : undefined,
        }
      : null;
    const res = deleteDepot(stateRef.current, depotId);
    handleSimEvents(res.events);
    if (res.ok) {
      setSelectedDepotId(null);
      stageRef.current?.setSelectedDepotId(null);
      if (!networkDraftRef.current && snapshot) {
        setUndoDeleteState({
          kind: 'depot',
          cityId: stateRef.current.activeCityId,
          depot: snapshot,
          refund: res.refund,
        });
        showToast(
          `Demolished ${snapshot.name} (+${formatMoney(res.refund)})`,
          5000,
          true
        );
      }
    } else if (res.reason) {
      showToast(res.reason);
    }
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleSetLineSchedulePreset = (lineId: string, presetId: SchedulePresetId) => {
    const res = setLineSchedulePreset(stateRef.current, lineId, presetId);
    handleSimEvents(res.events);
    if (res.ok) sfx.playClick();
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleSetLinePeriodFrequency = (lineId: string, period: DayPeriod, freq: ScheduleFrequency) => {
    const res = setLinePeriodFrequency(stateRef.current, lineId, period, freq);
    handleSimEvents(res.events);
    if (res.ok) sfx.playClick();
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleImportCustomMap = (rawJson: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      const val = validateCustomCityDef(parsed);
      if (!val.ok || !val.cityDef) {
        const msg = val.errors[0] ?? 'Invalid map JSON';
        showToast(msg);
        return { ok: false, message: msg };
      }
      const saved = saveCustomCityDef(val.cityDef);
      if (!saved.ok) {
        const msg = saved.errors[0] ?? 'Failed to save custom map';
        showToast(msg);
        return { ok: false, message: msg };
      }
      registerCustomCityDefs(loadCustomCityDefs());
      ensureAllRegisteredCities(stateRef.current, Date.now());
      persistState(stateRef.current);
      forceUiSync();
      const msg = `Imported map: ${val.cityDef.name}`;
      showToast(msg);
      return { ok: true, message: msg };
    } catch {
      const msg = 'Could not parse map JSON file';
      showToast(msg);
      return { ok: false, message: msg };
    }
  };

  const handleChangeLiveryColor = (hex: string) => {
    company.liveryColor = hex;
    sfx.playClick();
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleUpgrade = (stageKey: BottleneckStage) => {
    const res = upgradeStage(stateRef.current, stageKey);
    if (res.ok && (stateRef.current.company?.onboardingStep ?? 6) === 0) {
      advanceOnboarding(stateRef.current);
    }
    handleSimEvents(res.events);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleSwitchCity = (cityId: CityId) => {
    const events = switchCity(stateRef.current, cityId, Date.now());
    const blocked = events.some((e) => e.kind === 'error');
    handleSimEvents(events);
    if (blocked) return;
    closeEditor();
    setSelectedStationId(null);
    setActiveModal(null);
    persistState(stateRef.current);
    forceUiSync();
  };

  const handleOpenLineDetails = (lineId: string) => {
    sfx.playClick();
    closeEditor();
    setSelectedStationId(null);
    setExpandedLineId(lineId);
    setActiveModal('lines');
  };

  const handleFocusGateway = () => {
    sfx.playClick();
    setActiveModal(null);
    closeEditor();
    const gw = city.stations.find((s) => s.isInternationalGateway);
    if (gw) {
      setSelectedStationId(gw.id);
      stageRef.current?.panTo(gw.pos, 0.72, true);
    }
  };

  const openStatsModal = (tab: 'morale' | 'finance') => {
    sfx.playClick();
    setStatsTab(tab);
    setActiveModal('stats');
  };

  return (
    <div className={`game-shell ${networkDraft ? 'is-editing' : ''}`}>
      <TopBar
        company={company}
        city={city}
        paused={paused}
        onTogglePause={handleTogglePause}
        onOpenStats={openStatsModal}
        onOpenResearch={() => setActiveModal('research')}
        onOpenGazette={() => setActiveModal('gazette')}
        onOpenCompany={() => setActiveModal('company')}
        onOpenManual={() => setActiveModal('manual')}
      />

      <div className={`workspace-body ${networkDraft ? 'editing' : ''}`}>
        <main className="map-pane" aria-label="Interactive city transit map">
          <div ref={hostRef} className="pixi-host" />

          {/* Floating Route HUD Strip */}
          <div className="map-badges-floating">
            {city.lines.map((line) => {
              const count = city.vehicles.filter((v) => v.lineId === line.id).length;
              const cap = getLineVehicleCap(line, company, city);
              const vDef = getVariantById(line.variantId);
              const deployCost = getVehicleDeployCost(city, line, vDef);
              const loadPct = Math.round(line.loadFactor * 100);
              const canDeploy = count < cap && city.cash >= deployCost;
              const isEditing = networkDraft?.targetLineId === line.id;
              const forecast = getLineScheduleForecast(city, company, line);
              const pressureTone = line.congested
                ? 'coral'
                : forecast.underScheduledRush
                  ? 'amber'
                  : null;
              return (
                <div key={line.id} className={`route-hud-pill ${isEditing ? 'editing' : ''}`}>
                  <button
                    id={`route-badge-edit-${line.code}`}
                    type="button"
                    className="route-hud-badge-btn"
                    onClick={() => openEditor(line.id)}
                    title={isEditing ? `Editing ${line.code}` : `Edit ${line.code} on map`}
                    aria-label={`Edit route ${line.code}`}
                  >
                    <span className="route-code" style={{ background: line.color }}>
                      {line.code}
                    </span>
                  </button>
                  {pressureTone && (
                    <span
                      className={`route-pressure-dot ${pressureTone}`}
                      title={
                        line.congested
                          ? `${line.code} is congested`
                          : `${line.code} is under-scheduled for rush hour`
                      }
                      aria-label={
                        line.congested
                          ? `${line.code} congested`
                          : `${line.code} under-scheduled`
                      }
                    />
                  )}
                  <span className="route-unit-count" title={`${count}/${cap} active ${line.mode} units`}>
                    <ModeIcon mode={line.mode} size={13} />
                    {count}/{cap}
                  </span>
                  <div className="route-mini-load" title={`Load factor ${loadPct}%`}>
                    <div
                      className="route-mini-load-fill"
                      style={{
                        width: `${Math.max(6, loadPct)}%`,
                        background:
                          loadPct >= 88
                            ? 'var(--signal-crimson)'
                            : loadPct >= 65
                              ? 'var(--signal-amber)'
                              : line.color,
                      }}
                    />
                  </div>
                  <button
                    id={`quick-deploy-${line.code}`}
                    type="button"
                    className="route-quick-add"
                    disabled={!canDeploy}
                    onClick={() => {
                      const res = buyVehicle(stateRef.current, line.id);
                      handleSimEvents(res.events);
                      if (!res.ok && res.reason) showToast(res.reason);
                      persistState(stateRef.current);
                      forceUiSync();
                    }}
                    title={
                      count >= cap
                        ? `${line.code} fleet cap reached (${count}/${cap}). Upgrade Depot.`
                        : `Deploy +1 ${vDef.name} (${formatMoney(deployCost)})`
                    }
                    aria-label={`Deploy vehicle on ${line.code}`}
                  >
                    <IconPlus size={13} strokeWidth={3} />
                  </button>
                </div>
              );
            })}
            {city.goldenBoostRemainingSec > 0 && (
              <div className="boost-chip mono">
                2x Fares {Math.ceil(city.goldenBoostRemainingSec)}s
              </div>
            )}
            {city.telemetry.crisisStationCount > 0 && (
              <button
                type="button"
                className="crisis-banner-chip"
                onClick={() => {
                  const st = city.stations.find((s) => s.crisisActive);
                  if (st) {
                    setSelectedStationId(st.id);
                    stageRef.current?.panTo(st.pos, 0.85);
                  }
                }}
              >
                <IconWarning size={14} />
                {city.telemetry.crisisStationCount} Crisis
              </button>
            )}
          </div>

          <div className="map-controls-floating">
            <button
              type="button"
              className="map-ctrl-btn"
              onClick={() => stageRef.current?.adjustZoom(1.24)}
              aria-label="Zoom in"
            >
              <IconPlus size={16} />
            </button>
            <button
              type="button"
              className="map-ctrl-btn"
              onClick={() => stageRef.current?.adjustZoom(0.8)}
              aria-label="Zoom out"
            >
              <IconMinus size={16} />
            </button>
            <button
              id="minimap-toggle-btn"
              type="button"
              className={`map-ctrl-btn ${showMiniMap ? 'active' : ''}`}
              onClick={() => {
                sfx.playClick();
                setShowMiniMap((v) => !v);
              }}
              aria-label={showMiniMap ? 'Hide mini-map' : 'Show mini-map'}
              title="Toggle overview mini-map"
            >
              <IconMiniMap size={16} />
            </button>
          </div>

          {showMiniMap && !networkDraft && (
            <MiniMap
              city={city}
              theme={company.theme}
              viewport={
                stageRef.current?.getViewportWorldRect() ?? {
                  x: 0,
                  y: 0,
                  w: getCityDef(city.cityId).worldWidth,
                  h: getCityDef(city.cityId).worldHeight,
                }
              }
              onPanTo={(pos) => {
                sfx.playClick();
                stageRef.current?.panTo(pos);
              }}
            />
          )}

          {(company.onboardingStep ?? ONBOARDING_TOTAL_STEPS) < ONBOARDING_TOTAL_STEPS &&
            ((company.prestigeCount ?? 0) === 0 || replayingGuide) &&
            !selectedStation &&
            !networkDraft &&
            !activeModal && (
              <OnboardingGuide
                step={company.onboardingStep ?? 0}
                onPrev={() => {
                  sfx.playClick();
                  retreatOnboarding(stateRef.current);
                  persistState(stateRef.current);
                  forceUiSync();
                }}
                onNext={() => {
                  sfx.playClick();
                  advanceOnboarding(stateRef.current);
                  persistState(stateRef.current);
                  forceUiSync();
                }}
                onDismiss={() => {
                  sfx.playClick();
                  dismissOnboarding(stateRef.current);
                  setReplayingGuide(false);
                  persistState(stateRef.current);
                  forceUiSync();
                }}
                onOpenBuild={() => openEditor('new')}
                onOpenLines={() => setActiveModal('lines')}
                onOpenFares={() => openStatsModal('finance')}
                onOpenManual={() => setActiveModal('manual')}
              />
            )}

          {selectedStation && !networkDraft && (
            <StationInspector
              key={selectedStation.id}
              company={company}
              city={city}
              station={selectedStation}
              onClose={() => setSelectedStationId(null)}
              onBoostPlatform={(id) => {
                const res = boostStationPlatform(stateRef.current, id);
                handleSimEvents(res.events);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onEmergencyRelief={(id) => {
                const ev = emergencyRelief(stateRef.current, id);
                handleSimEvents(ev);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onMoveStation={(id) => {
                const st = city.stations.find((s) => s.id === id);
                openEditor(st?.lineId ?? city.lines[0]?.id ?? 'new');
                showToast(`Drag ${st?.name ?? 'station'} on the map to move`);
              }}
              onDeleteStation={performDeleteStation}
              onRenameStation={(id, name) => {
                const res = renameStation(stateRef.current, id, name);
                handleSimEvents(res.events);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onToggleLineMembership={(lineId, stationId, add) => {
                const res = add
                  ? addStationToLine(stateRef.current, lineId, stationId)
                  : removeStationFromLine(stateRef.current, lineId, stationId);
                sfx.playClick();
                handleSimEvents(res.events);
                if (!res.ok && res.reason) showToast(res.reason);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onDeployVehicleOnLine={(lineId, stId) => {
                const res = buyVehicle(stateRef.current, lineId, stId);
                handleSimEvents(res.events);
                if (!res.ok && res.reason) showToast(res.reason);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onConnectNearest={(stId) => {
                const res = connectStationToNearestLine(stateRef.current, stId);
                handleSimEvents(res.events);
                if (res.ok && res.lineCode) {
                  showToast(`Connected to ${res.lineCode}`);
                } else if (res.reason) {
                  showToast(res.reason);
                }
                persistState(stateRef.current);
                forceUiSync();
              }}
              onUpgradeGateway={() => {
                const res = upgradeInternationalGateway(stateRef.current, Date.now());
                handleSimEvents(res.events);
                if (!res.ok && res.reason) showToast(res.reason);
                persistState(stateRef.current);
                forceUiSync();
              }}
              onSelectStation={(stId) => {
                sfx.playClick();
                setSelectedStationId(stId);
              }}
            />
          )}

          {selectedDepotId && (() => {
            const dp = city.depots?.find((d) => d.id === selectedDepotId);
            if (!dp) return null;
            return (
              <DepotInspector
                depot={dp}
                city={city}
                company={company}
                onClose={() => {
                  setSelectedDepotId(null);
                  stageRef.current?.setSelectedDepotId(null);
                }}
                onUpgrade={handleUpgradeDepot}
                onRename={handleRenameDepot}
                onMove={handleMoveDepot}
                onDelete={handleDeleteDepot}
              />
            );
          })()}

          {selectedDistrictId && (() => {
            const def = getCityDef(city.cityId);
            const distDef = def.districts.find((d) => d.id === selectedDistrictId);
            if (!distDef) return null;
            return (
              <DistrictCharterCard
                district={distDef}
                cityDef={def}
                city={city}
                onClose={() => setSelectedDistrictId(null)}
                onUnlock={(did) => {
                  const res = unlockDistrict(stateRef.current, did);
                  handleSimEvents(res.events);
                  if (res.ok) {
                    setSelectedDistrictId(null);
                    persistState(stateRef.current);
                  } else if (res.reason) {
                    showToast(res.reason);
                  }
                  forceUiSync();
                }}
              />
            );
          })()}

          {toast && (
            <div className={`toast-banner ${undoDeleteState ? 'has-action' : ''}`}>
              <span className="toast-msg">{toast}</span>
              {undoDeleteState && (
                <button
                  id="toast-undo-btn"
                  type="button"
                  className="toast-undo-btn"
                  onClick={handleUndoDelete}
                >
                  Undo
                </button>
              )}
            </div>
          )}
        </main>

        <CommandConsole
          company={company}
          city={city}
          paused={paused}
          networkDraft={networkDraft}
          networkDraftEval={networkDraftEval}
          snapToRoad={snapToRoad}
          onToggleSnapToRoad={() => setSnapToRoad((v) => !v)}
          readyContractsCount={readyContractsCount}
          onUpgrade={handleUpgrade}
          onRepairAll={() => {
            const res = repairAllVehicles(stateRef.current);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onFocusBrokenVehicle={() => {
            const v = city.vehicles.find((veh) => veh.brokenDown);
            if (v) {
              sfx.playClick();
              stageRef.current?.panTo(v.pos, 0.85);
            }
          }}
          onSurgeDown={() => {
            if (pausedRef.current) return;
            const ev = setSurgeHolding(stateRef.current, true);
            handleSimEvents(ev);
            forceUiSync();
          }}
          onSurgeUp={() => {
            releaseSurge();
            forceUiSync();
          }}
          onOpenEditor={openEditor}
          onSelectDraftTarget={selectDraftTarget}
          onChangeDraftMode={(m) => {
            sfx.playClick();
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return { ...prev, mode: m, stopRefs: [], newStations: [], segmentWaypoints: {} };
            });
          }}
          onChangeDraftCode={(code) =>
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev, 'code', 600);
              return { ...prev, code };
            })
          }
          onChangeDraftColor={(color) =>
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return { ...prev, color };
            })
          }
          onToggleDraftLoop={() =>
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return { ...prev, isLoop: !prev.isLoop };
            })
          }
          onResetDraftWaypoints={() => {
            sfx.playClick();
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return { ...prev, segmentWaypoints: {} };
            });
          }}
          onRemoveDraftStopRef={(ref) =>
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return {
                ...prev,
                stopRefs: prev.stopRefs.filter((r) => r !== ref),
                newStations: ref.startsWith('draft-')
                  ? prev.newStations.filter((n) => n.tempId !== ref)
                  : prev.newStations,
              };
            })
          }
          onClearDraft={() => {
            sfx.playClick();
            setNetworkDraft((prev) => {
              if (!prev) return prev;
              pushDraftSnapshot(prev);
              return buildDraftForTarget(prev.targetLineId);
            });
          }}
          canUndo={draftPast.length > 0}
          canRedo={draftFuture.length > 0}
          onUndo={undoDraft}
          onRedo={redoDraft}
          scenarioProgress={company.gameMode === 'scenario' ? getScenarioProgress(state) : null}
          onResetCity={() => handleResetCity(city.cityId)}
          onUnlockDistrict={handleUnlockDistrict}
          onApplyDraft={applyDraft}
          onCloseEditor={closeEditor}
          onOpenLineDetails={handleOpenLineDetails}
          selectedStationId={selectedStationId}
          onBuyVehicle={(lineId) => {
            const res = buyVehicle(stateRef.current, lineId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSellVehicle={(lineId) => {
            const res = sellVehicle(stateRef.current, lineId);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onRecallVehicle={handleRecallVehicle}
          onServiceTrack={handleServiceTrack}
          onSetAutoRecall={handleSetAutoRecall}
          onSetNightFareSurcharge={handleSetNightFareSurcharge}
          depotBuildActive={depotPlaceMode}
          depotBuildMode={depotBuildMode}
          depotBuildCost={getNextDepotBuildCost(city, depotBuildMode)}
          movingDepotId={movingDepotId}
          stagedDepotEval={stagedDepotEval}
          onToggleDepotBuild={handleToggleDepotBuild}
          onSelectDepotBuildMode={handleSelectDepotBuildMode}
          onClearStagedDepot={clearStagedDepot}
          onConfirmDepotPlace={handleConfirmStagedDepot}
          onStartBuildDepot={handleStartBuildDepot}
          onFocusDepot={(depotId) => {
            const dp = city.depots?.find((d) => d.id === depotId);
            if (!dp) return;
            setSelectedDepotId(depotId);
            stageRef.current?.setSelectedDepotId(depotId);
            stageRef.current?.panTo(dp.pos, 0.78, true);
          }}
          onMoveDepot={handleMoveDepot}
          onRecallWorn={() => {
            const r = recallWornVehicles(stateRef.current);
            showToast(r.count > 0 ? `Recalled ${r.count} worn unit${r.count > 1 ? 's' : ''} to depot` : 'No worn active units (<65%) to recall');
            persistState(stateRef.current);
            forceUiSync();
          }}
          onDispatchAllParked={() => {
            const r = dispatchAllParkedVehicles(stateRef.current);
            showToast(r.count > 0 ? `Dispatched ${r.count} ready unit${r.count > 1 ? 's' : ''}` : 'No rested units (>=50%) parked');
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSelectVariant={(lineId, variantId) => {
            const res = setLineVariant(stateRef.current, lineId, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUnlockVariant={(variantId) => {
            const res = unlockVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUpgradeVariant={(variantId) => {
            const res = upgradeVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onToggleLoop={(lineId) => {
            const res = toggleLineLoop(stateRef.current, lineId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSetLineCode={(lineId, code) => {
            const res = setLineCode(stateRef.current, lineId, code);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSetLineColor={(lineId, hex) => {
            const res = setLineColor(stateRef.current, lineId, hex);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onReorderStop={(lineId, fromIdx, toIdx) => {
            const res = reorderLineStop(stateRef.current, lineId, fromIdx, toIdx);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onRemoveStop={(lineId, stationId) => {
            const res = removeStationFromLine(stateRef.current, lineId, stationId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onChangeLineMode={handleChangeLineMode}
          onSetLineSchedulePreset={handleSetLineSchedulePreset}
          onSetLinePeriodFrequency={handleSetLinePeriodFrequency}
          onFocusStation={(id) => {
            const st = stateRef.current.cities[stateRef.current.activeCityId].stations.find(
              (s) => s.id === id
            );
            if (st) {
              sfx.playClick();
              setSelectedStationId(st.id);
              stageRef.current?.panTo(st.pos, 0.9);
            }
          }}
          onRenameStation={(id, name) => {
            const res = renameStation(stateRef.current, id, name);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onBoostStation={(id) => {
            const res = boostStationPlatform(stateRef.current, id);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onDeleteStation={performDeleteStation}
          onOpenStats={openStatsModal}
          onOpenLines={() => {
            setExpandedLineId(null);
            setActiveModal('lines');
          }}
          onOpenResearch={() => setActiveModal('research')}
          onOpenContracts={() => setActiveModal('contracts')}
          onOpenCityHub={() => {
            setCityHubTab('infra');
            setActiveModal('city');
          }}
          onOpenCities={() => setActiveModal('cities')}
        />
      </div>

      {activeModal === 'stats' && (
        <CityStatsModal
          company={company}
          city={city}
          initialTab={statsTab}
          onClose={() => setActiveModal(null)}
          onSetModeFare={(mode, price) => {
            const res = setModeFarePrice(stateRef.current, mode, price);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSetTariffPolicy={(patch: Partial<TariffPolicy>) => {
            const res = setCityTariffPolicy(stateRef.current, patch);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onOpenCityHub={(tab) => {
            setCityHubTab(tab ?? 'infra');
            setActiveModal('city');
          }}
          onUnlockDistrict={handleUnlockDistrict}
        />
      )}
      {activeModal === 'gazette' && (
        <GazetteModal
          city={city}
          companyName={company.name}
          onClose={() => setActiveModal(null)}
          onRespondEvent={(accept) => {
            const res = respondToCivicEvent(stateRef.current, accept);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
        />
      )}
      {activeModal === 'lines' && (
        <LinesModal
          company={company}
          city={city}
          initialExpandedLineId={expandedLineId}
          onClose={() => {
            setActiveModal(null);
            setExpandedLineId(null);
          }}
          onFocusStation={(stId) => {
            const st = city.stations.find((s) => s.id === stId);
            if (!st) return;
            setActiveModal(null);
            setExpandedLineId(null);
            setSelectedStationId(stId);
            stageRef.current?.panTo(st.pos);
          }}
          onBuyVehicle={(lineId) => {
            const res = buyVehicle(stateRef.current, lineId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSellVehicle={(lineId) => {
            const res = sellVehicle(stateRef.current, lineId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onRecallVehicle={handleRecallVehicle}
          onServiceTrack={handleServiceTrack}
          onSetAutoRecall={handleSetAutoRecall}
          onSetNightFareSurcharge={handleSetNightFareSurcharge}
          onSelectVariant={(lineId, variantId) => {
            const res = setLineVariant(stateRef.current, lineId, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUnlockVariant={(variantId) => {
            const res = unlockVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUpgradeVariant={(variantId) => {
            const res = upgradeVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onCreateNewLine={() => openEditor('new')}
          onPlaceOnLine={(lineId) => openEditor(lineId)}
          onEditLineRoute={(lineId) => openEditor(lineId)}
          onToggleLoop={(lineId) => {
            const res = toggleLineLoop(stateRef.current, lineId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSetLineCode={(lineId, code) => {
            const res = setLineCode(stateRef.current, lineId, code);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onSetLineColor={(lineId, hex) => {
            const res = setLineColor(stateRef.current, lineId, hex);
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onReorderStop={(lineId, fromIdx, toIdx) => {
            const res = reorderLineStop(stateRef.current, lineId, fromIdx, toIdx);
            sfx.playClick();
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onRemoveStop={(lineId, stationId) => {
            const res = removeStationFromLine(stateRef.current, lineId, stationId);
            sfx.playClick();
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onChangeLineMode={handleChangeLineMode}
          onStartBuildDepot={handleStartBuildDepot}
          onSetLineSchedulePreset={handleSetLineSchedulePreset}
          onSetLinePeriodFrequency={handleSetLinePeriodFrequency}
          onOpenResearch={() => setActiveModal('research')}
          onOpenFares={() => openStatsModal('finance')}
        />
      )}
      {activeModal === 'research' && (
        <ResearchModal
          state={state}
          onClose={() => setActiveModal(null)}
          onBuyMasterplan={(id) => {
            const res = buyMasterplanUpgrade(stateRef.current, id);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUnlockTechMode={(mode) => {
            const res = unlockTechMode(stateRef.current, mode, Date.now());
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUnlockVariant={(variantId) => {
            const res = unlockVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUpgradeVariant={(variantId) => {
            const res = upgradeVariant(stateRef.current, variantId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onTriggerPrestige={() => {
            const res = triggerCompanyPrestige(stateRef.current, Date.now());
            handleSimEvents(res.events);
            if (res.ok) {
              setSelectedStationId(null);
              setReplayingGuide(false);
              stageRef.current?.recenter();
              setActiveModal(null);
            } else if (res.reason) {
              showToast(res.reason);
            }
            persistState(stateRef.current);
            forceUiSync();
          }}
        />
      )}
      {activeModal === 'contracts' && (
        <ContractsModal
          company={company}
          city={city}
          onClose={() => setActiveModal(null)}
          onClaim={(ctId) => {
            const res = claimContract(stateRef.current, ctId, Date.now());
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onClaimAll={() => {
            const res = claimAllContracts(stateRef.current, Date.now());
            handleSimEvents(res.events);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onClaimSweep={() => {
            const res = claimDailySweepBonus(stateRef.current, Date.now());
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
        />
      )}
      {activeModal === 'city' && (
        <CityHubModal
          company={company}
          city={city}
          initialTab={cityHubTab}
          onClose={() => setActiveModal(null)}
          onUpgradePriorityLanes={() => {
            const res = upgradeCityPriorityLanes(stateRef.current);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUpgradeGateway={() => {
            const res = upgradeInternationalGateway(stateRef.current);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onFocusGateway={handleFocusGateway}
          onUpgradeStage={(stage) => {
            const res = upgradeStage(stateRef.current, stage);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onUnlockDistrict={handleUnlockDistrict}
          onFocusDistrict={(pos, districtId) => {
            setSelectedStationId(null);
            setSelectedDepotId(null);
            stageRef.current?.setSelectedDepotId(null);
            setSelectedDistrictId(districtId);
            stageRef.current?.panTo(pos, 0.72);
          }}
          onUpgradeDepot={handleUpgradeDepot}
          onFocusDepot={(depotId) => {
            const dp = city.depots?.find((d) => d.id === depotId);
            if (!dp) return;
            setSelectedStationId(null);
            setSelectedDistrictId(null);
            setSelectedDepotId(depotId);
            stageRef.current?.setSelectedDepotId(depotId);
            stageRef.current?.panTo(dp.pos, 0.9);
          }}
          onStartBuildDepot={() => handleStartBuildDepot()}
          onUpgradeStation={(stationId) => {
            const res = boostStationPlatform(stateRef.current, stationId);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onFocusStation={(stationId) => {
            const st = city.stations.find((s) => s.id === stationId);
            if (!st) return;
            setSelectedDepotId(null);
            stageRef.current?.setSelectedDepotId(null);
            setSelectedDistrictId(null);
            setSelectedStationId(stationId);
            stageRef.current?.panTo(st.pos, 0.9);
          }}
        />
      )}
      {activeModal === 'cities' && (
        <CitiesModal
          state={state}
          onClose={() => setActiveModal(null)}
          onSwitchCity={handleSwitchCity}
          onSendTransfer={(fromId, toId, amount) => {
            const res = sendCityTransfer(stateRef.current, fromId, toId, amount);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            saveGameToStorage(stateRef.current);
            forceUiSync();
          }}
          onFocusGateway={handleFocusGateway}
          onImportCustomMap={handleImportCustomMap}
          onResetCity={handleResetCity}
        />
      )}
      {activeModal === 'company' && (
        <CompanyModal
          state={state}
          activeSlotId={activeSlotIdRef.current}
          onClose={() => setActiveModal(null)}
          onOpenResearch={() => setActiveModal('research')}
          onOpenManual={() => setActiveModal('manual')}
          onReplayGuide={() => {
            resetOnboarding(stateRef.current);
            setReplayingGuide(true);
            setActiveModal(null);
            setSelectedStationId(null);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onRenameCompany={(newName) => {
            const res = renameCompany(stateRef.current, newName);
            handleSimEvents(res.events);
            if (!res.ok && res.reason) showToast(res.reason);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onToggleTheme={handleToggleTheme}
          onToggleColorblind={() => {
            toggleColorblindPalette(stateRef.current);
            showToast(stateRef.current.company?.colorblindPalette ? 'Colorblind-safe line palette enabled' : 'Standard line palette restored');
            persistState(stateRef.current);
            forceUiSync();
          }}
          onToggleMute={handleToggleMute}
          onToggleNotifications={handleToggleNotifications}
          onToggleUnlimitedCash={handleToggleUnlimitedCash}
          onSetAutoBackupCadence={(cad) => {
            setAutoBackupCadence(stateRef.current, cad);
            persistState(stateRef.current);
            forceUiSync();
          }}
          onImportCustomMap={handleImportCustomMap}
          onChangeLiveryColor={handleChangeLiveryColor}
          onImportSave={(imported) => {
            persistState(imported);
            onImportSave(imported);
          }}
          onLoadSlot={handleLoadSlot}
          onNewSlot={() => {
            setActiveModal(null);
            setShowNewSlotFounding(true);
          }}
          onResetCity={handleResetCity}
          onResetGame={onResetGame}
        />
      )}
      {activeModal === 'manual' && (
        <ManualModal onClose={() => setActiveModal(null)} />
      )}
      {offlineReport && (
        <OfflineModal report={offlineReport} onClose={() => setOfflineReport(null)} />
      )}
      {showNewSlotFounding && (
        <div className="new-slot-founding-overlay" id="new-slot-founding-overlay">
          <FoundingScreen
            onLaunch={handleLaunchNewSlot}
            onCancel={() => setShowNewSlotFounding(false)}
            cancelLabel="Cancel"
          />
        </div>
      )}
    </div>
  );
}
