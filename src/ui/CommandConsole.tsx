import { useState } from 'react';
import {
  DEPOT_BAY_CAPACITY,
  GATEWAY_MAX_LEVEL,
  GATEWAY_UPGRADE_COSTS,
  MAX_DEPOT_LEVEL,
  MODE_DEPOT_META,
  MODE_META,
  getVariantsForMode,
} from '../sim/catalog';
import { getCityDef } from '../sim/cities';
import { getScaledCost } from '../sim/economy';
import {
  formatMoney,
  getCityDepotCapacity,
  getCityPriorityLaneCost,
  getGlobalFareBreakdown,
  getMaxSurgeEnergy,
  getRepairCost,
  getStationLevelUpgradeCost,
  getUpgradeCost,
} from '../sim/engine';
import { isDistrictUnlockable } from '../sim/placement';
import type {
  BottleneckStage,
  CityState,
  CompanyState,
  DayPeriod,
  DepotPlacementEvaluation,
  NetworkDraft,
  NetworkDraftEvaluation,
  ScenarioProgress,
  ScheduleFrequency,
  SchedulePresetId,
  TransitMode,
} from '../sim/types';
import {
  IconBolt,
  IconBus,
  IconCheck,
  IconCity,
  IconConcourse,
  IconContracts,
  IconTrash,
  IconEditRoute,
  IconGlobe,
  IconLines,
  IconMove,
  IconPlus,
  IconRecenter,
  IconRename,
  IconResearch,
  IconWarning,
  IconWrench,
  ModeIcon,
} from './Icons';
import { LineDetailsPanel } from './LineDetailsPanel';
import { NetworkEditorTray } from './NetworkEditorTray';
import { VehicleModelCard } from './VehicleModelCard';
import { Badge, Button, SegmentedTabs, StatBar } from './kit';

interface CommandConsoleProps {
  company: CompanyState;
  city: CityState;
  paused: boolean;
  networkDraft: NetworkDraft | null;
  networkDraftEval: NetworkDraftEvaluation | null;
  snapToRoad: boolean;
  selectedStationId: string | null;
  onToggleSnapToRoad: () => void;
  readyContractsCount: number;
  onUpgrade: (stage: BottleneckStage) => void;
  onRepairAll: () => void;
  onFocusBrokenVehicle: () => void;
  onSurgeDown: () => void;
  onSurgeUp: () => void;
  onOpenEditor: (targetLineId?: string | 'new') => void;
  onSelectDraftTarget: (targetId: string | 'new') => void;
  onChangeDraftMode: (mode: TransitMode) => void;
  onChangeDraftCode: (code: string) => void;
  onChangeDraftColor: (hex: string) => void;
  onToggleDraftLoop: () => void;
  onResetDraftWaypoints: () => void;
  onRemoveDraftStopRef: (ref: string) => void;
  onClearDraft: () => void;
  onUnlockDistrict: (districtId: string) => void;
  onApplyDraft: () => void;
  onCloseEditor: () => void;
  onOpenLineDetails: (lineId: string) => void;
  onBuyVehicle: (lineId: string) => void;
  onSellVehicle: (lineId: string) => void;
  onRecallVehicle?: (vehicleId: string) => void;
  onServiceTrack?: (lineId: string) => void;
  onSetAutoRecall?: (lineId: string, pct: number) => void;
  onSetNightFareSurcharge?: (lineId: string, pct: number) => void;
  onSelectVariant: (lineId: string, variantId: string) => void;
  onUnlockVariant: (variantId: string) => void;
  onUpgradeVariant: (variantId: string) => void;
  onToggleLoop: (lineId: string) => void;
  onSetLineCode: (lineId: string, code: string) => void;
  onSetLineColor: (lineId: string, hex: string) => void;
  onReorderStop: (lineId: string, fromIdx: number, toIdx: number) => void;
  onRemoveStop: (lineId: string, stationId: string) => void;
  onChangeLineMode: (lineId: string, mode: TransitMode) => void;
  onSetLineSchedulePreset?: (lineId: string, presetId: SchedulePresetId) => void;
  onSetLinePeriodFrequency?: (lineId: string, period: DayPeriod, freq: ScheduleFrequency) => void;
  depotBuildActive?: boolean;
  depotBuildMode?: TransitMode;
  depotBuildCost?: number;
  movingDepotId?: string | null;
  stagedDepotEval?: DepotPlacementEvaluation | null;
  onToggleDepotBuild?: () => void;
  onSelectDepotBuildMode?: (mode: TransitMode) => void;
  onClearStagedDepot?: () => void;
  onConfirmDepotPlace?: () => void;
  onStartBuildDepot?: (mode?: TransitMode) => void;
  onFocusDepot?: (depotId: string) => void;
  onMoveDepot?: (depotId: string) => void;
  onRecallWorn?: () => void;
  onDispatchAllParked?: () => void;
  onFocusStation: (stationId: string) => void;
  onRenameStation: (stationId: string, name: string) => void;
  onBoostStation: (stationId: string) => void;
  onDeleteStation: (stationId: string) => void;
  onOpenStats: (tab: 'morale' | 'finance') => void;
  onOpenLines: () => void;
  onOpenResearch: () => void;
  onOpenContracts: () => void;
  onOpenCityHub: () => void;
  onOpenCities: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  scenarioProgress?: ScenarioProgress | null;
  onResetCity?: () => void;
}

function formatCompactPop(pop: number): string {
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(2)}M`;
  return `${Math.round(pop / 1000)}K`;
}

export function CommandConsole({
  company,
  city,
  paused,
  networkDraft,
  networkDraftEval,
  snapToRoad,
  selectedStationId,
  onToggleSnapToRoad,
  readyContractsCount,
  onUpgrade,
  onRepairAll,
  onFocusBrokenVehicle,
  onSurgeDown,
  onSurgeUp,
  onOpenEditor,
  onSelectDraftTarget,
  onChangeDraftMode,
  onChangeDraftCode,
  onChangeDraftColor,
  onToggleDraftLoop,
  onResetDraftWaypoints,
  onRemoveDraftStopRef,
  onClearDraft,
  onUnlockDistrict,
  onApplyDraft,
  onCloseEditor,
  onOpenLineDetails,
  onBuyVehicle,
  onSellVehicle,
  onRecallVehicle,
  onServiceTrack,
  onSetAutoRecall,
  onSetNightFareSurcharge,
  onSelectVariant,
  onUnlockVariant,
  onUpgradeVariant,
  onToggleLoop,
  onSetLineCode,
  onSetLineColor,
  onReorderStop,
  onRemoveStop,
  onChangeLineMode,
  onSetLineSchedulePreset,
  onSetLinePeriodFrequency,
  depotBuildActive,
  depotBuildMode,
  depotBuildCost,
  movingDepotId,
  stagedDepotEval,
  onToggleDepotBuild,
  onSelectDepotBuildMode,
  onClearStagedDepot,
  onConfirmDepotPlace,
  onStartBuildDepot,
  onFocusDepot,
  onMoveDepot,
  onRecallWorn,
  onDispatchAllParked,
  onFocusStation,
  onRenameStation,
  onBoostStation,
  onDeleteStation,
  onOpenStats,
  onOpenLines,
  onOpenResearch,
  onOpenContracts,
  onOpenCityHub,
  onOpenCities,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  scenarioProgress = null,
  onResetCity,
}: CommandConsoleProps) {
  const [editorTab, setEditorTab] = useState<'line' | 'stations'>('line');
  const [renamingStationId, setRenamingStationId] = useState<string | null>(null);
  const [stationNameDraft, setStationNameDraft] = useState('');

  const { bottleneckStage, concourseRate, fleetRate, hubRate, brokenVehicleCount, totalVehicles } =
    city.telemetry;
  const maxRate = Math.max(1, concourseRate, fleetRate, hubRate);

  const unlimitedCash = Boolean(company.ruleModifiers?.unlimitedCash);
  const canAffordCity = (cost: number) => unlimitedCash || city.cash >= cost;
  const cityDef = getCityDef(city.cityId);
  const laneLevel = city.sharedLaneLevel ?? 0;
  const hasTier3Research = (company.masterplanRanks?.['dedicated-lanes'] ?? 0) >= 1;
  const canBuyLane =
    laneLevel < 3 &&
    !(laneLevel === 2 && !hasTier3Research) &&
    canAffordCity(getCityPriorityLaneCost(city, company));
  const gwLvl = Math.min(GATEWAY_MAX_LEVEL, Math.max(0, city.gatewayLevel ?? 0));
  const canBuyGateway =
    gwLvl < GATEWAY_MAX_LEVEL &&
    canAffordCity(getScaledCost(GATEWAY_UPGRADE_COSTS[gwLvl] ?? 150000, company));
  const unlockedSet = new Set(city.unlockedDistrictIds ?? []);
  const affordableDistrictCount = cityDef.districts.filter((d) => {
    if (unlockedSet.has(d.id)) return false;
    if (!isDistrictUnlockable(cityDef, city, d.id).ok) return false;
    return canAffordCity(getScaledCost(d.unlockCost, company));
  }).length;
  const affordableCityUpgradesCount =
    (canBuyLane ? 1 : 0) + (canBuyGateway ? 1 : 0) + affordableDistrictCount;

  const brokenCost = city.vehicles
    .filter((v) => v.brokenDown)
    .reduce((sum, v) => sum + getRepairCost(city, v.variantId), 0);

  if (networkDraft && networkDraftEval) {
    const editingLine =
      networkDraft.targetLineId !== 'new'
        ? city.lines.find((l) => l.id === networkDraft.targetLineId) ?? null
        : null;
    const activeTab: 'line' | 'stations' = editingLine ? editorTab : 'stations';
    const routeStopSet = new Set(networkDraft.stopRefs);
    const sortedStations = [...city.stations].sort((a, b) => {
      const aSel = a.id === selectedStationId ? 1 : 0;
      const bSel = b.id === selectedStationId ? 1 : 0;
      if (aSel !== bSel) return bSel - aSel;
      const aOn = routeStopSet.has(a.id) ? 1 : 0;
      const bOn = routeStopSet.has(b.id) ? 1 : 0;
      if (aOn !== bOn) return bOn - aOn;
      if (a.isHub !== b.isHub) return a.isHub ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
      const newLineVariants = getVariantsForMode(networkDraft.mode);
  
    const saveStationName = (stationId: string) => {
      const clean = stationNameDraft.trim();
      if (clean) onRenameStation(stationId, clean);
      setRenamingStationId(null);
    };

    return (
      <section className="console-pane editor-active" aria-label="Plan and Build Editor">
        <NetworkEditorTray
          company={company}
          city={city}
          draft={networkDraft}
          evaluation={networkDraftEval}
          snapToRoad={snapToRoad}
          onToggleSnapToRoad={onToggleSnapToRoad}
          onSelectTargetLine={onSelectDraftTarget}
          onChangeMode={onChangeDraftMode}
          onChangeCode={onChangeDraftCode}
          onChangeColor={onChangeDraftColor}
          onToggleLoop={onToggleDraftLoop}
          onResetWaypoints={onResetDraftWaypoints}
          onRemoveStopRef={onRemoveDraftStopRef}
          onClearDraft={onClearDraft}
          onUnlockDistrict={onUnlockDistrict}
          onOpenLineDetails={onOpenLineDetails}
          onApply={onApplyDraft}
          onClose={onCloseEditor}
          depotBuildActive={depotBuildActive}
          depotBuildMode={depotBuildMode}
          depotBuildCost={depotBuildCost}
          movingDepotId={movingDepotId}
          stagedDepotEval={stagedDepotEval}
          onToggleDepotBuild={onToggleDepotBuild}
          onSelectDepotBuildMode={onSelectDepotBuildMode}
          onClearStagedDepot={onClearStagedDepot}
          onConfirmDepotPlace={onConfirmDepotPlace}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
        />

        <div className="desktop-editor-details" id="desktop-editor-details">
          {depotBuildActive ? (
            <div className="depot-overview-panel" id="desktop-city-depots">
              <div className="panel-row">
                <span className="section-label" style={{ margin: 0 }}>City Depots ({(city.depots ?? []).length})</span>
                <Badge tone="cyan">{getCityDepotCapacity(city, company)} bays total</Badge>
              </div>
              {(city.depots ?? []).length > 0 && (onRecallWorn || onDispatchAllParked) && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                  {onRecallWorn && (
                    <Button id="depot-recall-worn-btn" size="sm" variant="surface" onClick={onRecallWorn}>
                      Recall Worn
                    </Button>
                  )}
                  {onDispatchAllParked && (
                    <Button id="depot-dispatch-all-btn" size="sm" variant="surface" onClick={onDispatchAllParked}>
                      Dispatch All
                    </Button>
                  )}
                </div>
              )}
              {(city.depots ?? []).length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  No depots built yet. Pick a mode above and tap a roadside site (or waterfront for Marine Drydock) to place your first depot.
                </div>
              ) : (
                <div className="depot-overview-list">
                  {(city.depots ?? []).map((dp) => {
                    const mode = dp.mode ?? 'bus';
                    const lvl = Math.max(1, Math.min(MAX_DEPOT_LEVEL, Math.round(dp.level ?? 1)));
                    const bays = DEPOT_BAY_CAPACITY[lvl] ?? 4;
                    return (
                      <div key={dp.id} className="depot-overview-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span className="depot-mode-icon">
                            <ModeIcon mode={mode} size={14} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {dp.name}
                            </div>
                            <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                              {MODE_DEPOT_META[mode].shortName} · Lv {lvl} · {bays} bays
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                          {onFocusDepot && (
                            <Button
                              size="sm"
                              variant="surface"
                              icon={<IconRecenter size={12} />}
                              onClick={() => onFocusDepot(dp.id)}
                            >
                              Pan
                            </Button>
                          )}
                          {onMoveDepot && (
                            <Button
                              size="sm"
                              variant="surface"
                              icon={<IconMove size={12} />}
                              onClick={() => onMoveDepot(dp.id)}
                            >
                              Move
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {editingLine && (
                <SegmentedTabs
                  idPrefix="desktop-editor-tab"
                  value={activeTab}
                  onChange={setEditorTab}
                  options={[
                    { id: 'line', label: `${editingLine.code} Details` },
                    { id: 'stations', label: `Stations (${city.stations.length})` },
                  ]}
                />
              )}

              {editingLine && activeTab === 'line' && (
                <LineDetailsPanel
                  company={company}
                  city={city}
                  line={editingLine}
                  hideIdentityControls
                  onBuyVehicle={onBuyVehicle}
                  onSellVehicle={onSellVehicle}
                  onRecallVehicle={onRecallVehicle}
                  onServiceTrack={onServiceTrack}
                  onSetAutoRecall={onSetAutoRecall}
                  onSetNightFareSurcharge={onSetNightFareSurcharge}
                  onSelectVariant={onSelectVariant}
                  onUnlockVariant={onUnlockVariant}
                  onUpgradeVariant={onUpgradeVariant}
                  onToggleLoop={onToggleLoop}
                  onSetLineCode={onSetLineCode}
                  onSetLineColor={onSetLineColor}
                  onReorderStop={onReorderStop}
                  onRemoveStop={onRemoveStop}
                  onChangeLineMode={onChangeLineMode}
                  onSetLineSchedulePreset={onSetLineSchedulePreset}
                  onSetLinePeriodFrequency={onSetLinePeriodFrequency}
                  onStartBuildDepot={onStartBuildDepot}
                  onOpenResearch={onOpenResearch}
                  onFocusStation={onFocusStation}
                  onOpenFares={() => onOpenStats('finance')}
                />
              )}

              {!editingLine && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="section-label">
                {MODE_META[networkDraft.mode].shortLabel} Fleet Models
              </div>
              <div className="variant-list">
                {newLineVariants.map((v) => (
                  <VehicleModelCard
                    key={v.id}
                    variant={v}
                    company={company}
                    cityCash={city.cash}
                    onUnlock={onUnlockVariant}
                    onUpgrade={onUpgradeVariant}
                    compact
                  />
                ))}
              </div>
            </div>
          )}

          {activeTab === 'stations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="section-label">
                Stations ({city.stations.length})
              </div>
              <div className="editor-station-list">
                {sortedStations.map((st) => {
                  const isSel = st.id === selectedStationId;
                  const onLine = routeStopSet.has(st.id);
                  const stLvl = st.localBoostLevel ?? 0;
                  const expandCost = getStationLevelUpgradeCost(st);
                  const canDelete = !st.isHub && !st.isInternationalGateway;
                  const fillPct = Math.round((st.queue / Math.max(1, st.capacity)) * 100);
                  return (
                    <div
                      key={st.id}
                      className={`editor-station-row ${isSel ? 'is-selected' : ''}`}
                    >
                      <div className="editor-station-top">
                        {renamingStationId === st.id ? (
                          <>
                            <input
                              type="text"
                              className="editor-station-rename-input"
                              value={stationNameDraft}
                              maxLength={28}
                              onChange={(e) => setStationNameDraft(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveStationName(st.id)}
                              autoFocus
                            />
                            <button
                              type="button"
                              className="seq-btn"
                              onClick={() => saveStationName(st.id)}
                              aria-label="Save station name"
                            >
                              <IconCheck size={13} />
                            </button>
                          </>
                        ) : (
                          <>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 800, fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                                <span>{st.name}</span>
                                {st.isHub && <Badge tone="cyan">Hub</Badge>}
                                {st.isInternationalGateway && <Badge tone="gold">Gateway</Badge>}
                                {onLine && !st.isHub && <Badge tone="emerald">On Line</Badge>}
                              </div>
                              <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                {Math.round(st.queue)}/{st.capacity} ({fillPct}%) · Lv {stLvl}/8
                              </div>
                            </div>
                            <button
                              type="button"
                              className="seq-btn"
                              onClick={() => {
                                setStationNameDraft(st.name);
                                setRenamingStationId(st.id);
                              }}
                              title="Rename station"
                              aria-label={`Rename ${st.name}`}
                            >
                              <IconRename size={12} />
                            </button>
                          </>
                        )}
                      </div>
                      <div className="editor-station-actions">
                        <Button
                          variant="surface"
                          size="sm"
                          icon={<IconRecenter size={12} />}
                          onClick={() => onFocusStation(st.id)}
                        >
                          Pan
                        </Button>
                        {!st.isHub && (
                          <Button
                            variant={stLvl < 8 && city.cash >= expandCost ? 'primary' : 'surface'}
                            size="sm"
                            icon={<IconPlus size={12} />}
                            disabled={stLvl >= 8 || city.cash < expandCost}
                            onClick={() => onBoostStation(st.id)}
                          >
                            {stLvl >= 8 ? 'MAX' : `Lv ${stLvl + 1} (${formatMoney(expandCost)})`}
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="danger"
                            size="sm"
                            icon={<IconTrash size={12} />}
                            onClick={() => onDeleteStation(st.id)}
                            aria-label={`Delete ${st.name}`}
                          >
                            Del
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </section>
    );
  }

  const curCapPct = Math.round((city.concourseLevel - 1) * 25);
  const nextCapPct = Math.round(city.concourseLevel * 25);
  const curSpdMult = Math.pow(1.15, city.fleetLevel - 1).toFixed(2);
  const nextSpdMult = Math.pow(1.15, city.fleetLevel).toFixed(2);
  const curHubPct = Math.round((city.hubLevel - 1) * 25);
  const nextHubPct = Math.round(city.hubLevel * 25);

  const stages: Array<{
    key: BottleneckStage;
    label: string;
    fullTitle: string;
    rate: number;
    level: number;
    cost: number;
    delta: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'concourse',
      label: 'Platforms',
      fullTitle: 'Station Platforms (+25% cap · +10% fare)',
      rate: concourseRate,
      level: city.concourseLevel,
      cost: getUpgradeCost('concourse', city.concourseLevel),
      delta: `+${curCapPct}→${nextCapPct}% · +10% fare`,
      icon: <IconConcourse size={12} />,
    },
    {
      key: 'fleet',
      label: 'Speed',
      fullTitle: 'Fleet Speed (+15% speed · -5% dwell)',
      rate: fleetRate,
      level: city.fleetLevel,
      cost: getUpgradeCost('fleet', city.fleetLevel),
      delta: `${curSpdMult}→${nextSpdMult}× · -5% dwell`,
      icon: <IconBus size={12} />,
    },
    {
      key: 'hub',
      label: 'Hub',
      fullTitle: 'Hub Clearing (+25% clear · +5% xfer)',
      rate: hubRate,
      level: city.hubLevel,
      cost: getUpgradeCost('hub', city.hubLevel),
      delta: `+${curHubPct}→${nextHubPct}% · +5% xfer`,
      icon: <IconRecenter size={12} />,
    },
  ];

  const surgePct = Math.round(city.surgeBoostPct ?? 0);
  const maxEnergy = getMaxSurgeEnergy(company);
  const energyFillPct = Math.max(0, Math.min(100, (city.surgeEnergy / Math.max(1, maxEnergy)) * 100));
  const fareBreakdown = getGlobalFareBreakdown(city, company);
  const fareMult = fareBreakdown.totalMult;
  const popStr = formatCompactPop(city.population ?? 120000);
  const tourismPct = Math.round(city.tourismIndex ?? 25);
  const trafficPct = Math.round(city.trafficIndex ?? 45);
  const cityBayCap = getCityDepotCapacity(city, company);
  const baysFull = city.vehicles.length >= cityBayCap;

  return (
    <section className="console-pane" aria-label="Transit Command Console">
      {company.gameMode === 'scenario' && scenarioProgress && (
        <div
          className={`scenario-goal-bar ${scenarioProgress.completed ? 'is-complete' : ''}`}
          id="console-scenario-goal"
        >
          <div className="scenario-goal-head">
            <span className="scenario-goal-title">
              {scenarioProgress.completed ? 'Scenario Complete' : 'Scenario Objectives'}
            </span>
            <span className="mono scenario-goal-summary">
              {scenarioProgress.objectives.filter((o) => o.met).length}/{scenarioProgress.objectives.length}
            </span>
          </div>
          <div className="scenario-obj-list">
            {scenarioProgress.objectives.map((obj, idx) => (
              <div key={idx} className={`scenario-obj-row ${obj.met ? 'is-met' : ''}`}>
                <span className="scenario-obj-label">
                  <IconCheck size={12} />
                  <span>{obj.label}</span>
                </span>
                <span className="mono scenario-obj-val">
                  {obj.met
                    ? 'DONE'
                    : `${obj.current.toLocaleString()} / ${obj.target.toLocaleString()}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {city.lines.length === 0 &&
        city.cash < 400 &&
        !company.ruleModifiers?.unlimitedCash &&
        onResetCity && (
          <div className="recovery-banner" id="blank-city-recovery-banner">
            <span style={{ fontSize: 11.5, fontWeight: 700 }}>
              Low funds on blank city — reset city to restore starting budget.
            </span>
            <Button id="recovery-reset-city-btn" variant="accent" size="sm" onClick={onResetCity}>
              Reset City
            </Button>
          </div>
        )}

      {brokenVehicleCount > 0 && (
        <div className="breakdown-bar">
          <button
            type="button"
            className="breakdown-jump-btn"
            onClick={onFocusBrokenVehicle}
            title="Pan camera to stalled unit"
          >
            <IconWarning size={14} />
            {brokenVehicleCount} stalled unit{brokenVehicleCount > 1 ? 's' : ''} (Jump)
          </button>
          <Button
            variant="danger"
            size="sm"
            icon={<IconWrench size={13} />}
            onClick={onRepairAll}
          >
            {brokenCost === 0 ? 'Free Tow' : `Fix ${formatMoney(brokenCost)}`}
          </Button>
        </div>
      )}

      {/* Slim 1-row City Upgrade Strip */}
      <div className="stage-strip" aria-label="City upgrades">
        {stages.map((st) => {
          const isBottleneck = bottleneckStage === st.key;
          const canAfford = city.cash >= st.cost;
          const barPct = Math.max(10, Math.min(100, Math.round((st.rate / maxRate) * 100)));
          return (
            <div
              key={st.key}
              className={`stage-mini ${isBottleneck ? 'is-bottleneck' : ''}`}
              title={`${st.fullTitle} Lv ${st.level} (${st.delta}) — ${Math.round(st.rate)} riders/m`}
            >
              <div className="stage-mini-top">
                <span className="stage-mini-label">
                  {st.icon}
                  {st.label}
                </span>
                <span className="mono">L{st.level}</span>
              </div>
              <div className="stage-mini-effect mono">
                {st.delta}{isBottleneck ? ' · Slow' : ''}
              </div>
              <StatBar
                pct={barPct}
                height={4}
                color={isBottleneck ? 'var(--signal-amber)' : 'var(--signal-cyan)'}
              />
              <button
                id={`upgrade-${st.key}-btn`}
                type="button"
                className={`stage-mini-btn ${canAfford ? 'ready' : ''}`}
                disabled={!canAfford}
                onClick={() => onUpgrade(st.key)}
              >
                {formatMoney(st.cost)}
              </button>
            </div>
          );
        })}
      </div>

      {/* Compact clickable City Pulse bar (Pop, Tourism, Traffic, Fare Mult) */}
      <button
        id="city-pulse-bar"
        type="button"
        className="city-pulse-bar"
        onClick={() => onOpenStats('morale')}
        title="Open City Stats, Happiness breakdown & Fare tuning"
        aria-label="City Pulse stats"
      >
        <div className="pulse-cell">
          <span className="pulse-label">Pop</span>
          <span className="pulse-val mono">{popStr}</span>
        </div>
        <div className="pulse-cell">
          <span className="pulse-label">Tourism</span>
          <span className="pulse-val mono" style={{ color: 'var(--signal-gold)' }}>{tourismPct}%</span>
        </div>
        <div className="pulse-cell">
          <span className="pulse-label">Traffic</span>
          <span
            className="pulse-val mono"
            style={{ color: trafficPct >= 65 ? 'var(--signal-crimson)' : trafficPct >= 48 ? 'var(--signal-amber)' : 'var(--signal-emerald)' }}
          >
            {trafficPct}%
          </span>
        </div>
        <div className="pulse-cell">
          <span className="pulse-label">Fares</span>
          <span className="pulse-val mono" style={{ color: 'var(--signal-cyan)' }}>{fareMult.toFixed(2)}x</span>
        </div>
        <div className="pulse-cell" title="Citywide physical Depot bay capacity">
          <span className="pulse-label">Bays</span>
          <span
            className="pulse-val mono"
            style={{ color: baysFull ? 'var(--signal-crimson)' : 'var(--signal-emerald)' }}
          >
            {city.vehicles.length}/{cityBayCap}
          </span>
        </div>
      </button>

      <button
        id="surge-dispatch-btn"
        type="button"
        className={`surge-bar ${city.surgeHolding ? 'holding' : ''} ${paused ? 'is-paused' : ''}`}
        disabled={paused}
        onPointerDown={(e) => {
          if (paused) return;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic events
          }
          onSurgeDown();
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore
          }
          onSurgeUp();
        }}
        onPointerCancel={onSurgeUp}
        onLostPointerCapture={onSurgeUp}
        onContextMenu={(e) => e.preventDefault()}
        title={paused ? 'Resume simulation to boost' : 'Hold button or Spacebar to boost speed, hub clearing, and fare income'}
      >
        <div className="surge-fill" style={{ width: `${energyFillPct}%` }} />
        <div className="surge-content">
          <span className="surge-left">
            <IconBolt size={16} strokeWidth={2.5} />
            {paused
              ? 'Simulation Paused'
              : city.surgeHolding
                ? surgePct > 0
                  ? 'Boosting Fleet & Fares...'
                  : 'Spinning up...'
                : 'Hold to Boost'}
            {!paused && <span className="desktop-kbd-hint">Space</span>}
          </span>
          <span className="surge-mult">+{surgePct}%</span>
        </div>
      </button>

      <nav className="action-dock" aria-label="Primary actions">
        <button
          id="dock-build-btn"
          type="button"
          className="dock-btn primary"
          onClick={() => onOpenEditor(city.lines[0]?.id ?? 'new')}
          title="Open Plan & Build Editor (E)"
        >
          <IconEditRoute size={17} strokeWidth={2.3} />
          <span>Build</span>
        </button>
        <button
          id="dock-lines-btn"
          type="button"
          className="dock-btn"
          onClick={onOpenLines}
        >
          <span className="dock-badge">{totalVehicles}</span>
          <IconLines size={17} strokeWidth={2.1} />
          <span>Lines</span>
        </button>
        <button
          id="dock-city-btn"
          type="button"
          className="dock-btn"
          onClick={onOpenCityHub}
          title="City Hub: Infrastructure, Districts, Stations & Depots (U)"
        >
          {affordableCityUpgradesCount > 0 && (
            <span className="dock-badge" style={{ background: 'var(--signal-cyan)', color: 'var(--surface-console)' }}>
              {affordableCityUpgradesCount}
            </span>
          )}
          <IconCity size={17} strokeWidth={2.1} />
          <span>City</span>
        </button>
        <button
          id="dock-research-btn"
          type="button"
          className="dock-btn"
          onClick={onOpenResearch}
        >
          {company.blueprints > 0 && (
            <span className="dock-badge" style={{ background: 'var(--signal-cyan)', color: 'var(--surface-console)' }}>
              {company.blueprints >= 10000 ? `${Math.floor(company.blueprints / 1000)}K` : company.blueprints >= 1000 ? '999+' : company.blueprints}
            </span>
          )}
          <IconResearch size={17} strokeWidth={2.1} />
          <span>Research</span>
        </button>
        <button
          id="dock-contracts-btn"
          type="button"
          className="dock-btn"
          onClick={onOpenContracts}
        >
          {readyContractsCount > 0 && (
            <span className="dock-badge gold">{readyContractsCount}</span>
          )}
          <IconContracts size={17} strokeWidth={2.1} />
          <span>Contracts</span>
        </button>
        <button
          id="dock-cities-btn"
          type="button"
          className="dock-btn"
          onClick={onOpenCities}
          title="Worlds & Multi-City Network"
        >
          <IconGlobe size={17} strokeWidth={2.1} />
          <span>Worlds</span>
        </button>
      </nav>
    </section>
  );
}
