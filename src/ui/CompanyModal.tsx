import { getActiveTransitColors } from '../sim/catalog';
import { HistorySparkline } from './HistorySparkline';
import { useRef, useState } from 'react';
import { ACHIEVEMENTS, MASTERPLAN_UPGRADES } from '../sim/catalog';
import { getAllCities, getCityDef } from '../sim/cities';
import {
  formatMoney,
  formatRate,
  getAchievementFareMultiplier,
  getAchievementMetricValue,
  getScenarioProgress,
} from '../sim/engine';
import {
  MAX_SAVE_SLOTS,
  cloneSaveSlot,
  deleteSaveSlot,
  listSaveSlots,
} from '../sim/slots';
import {
  exportBackupToFile,
  loadAutoBackups,
  loadGistSyncConfig,
  pullSaveFromGist,
  pushSaveToGist,
  saveAutoBackupSnapshot,
  saveGistSyncConfig,
  type AutoBackupSnapshot,
} from '../sim/backups';
import { parseGameState, serializeLeanBackup } from '../sim/storage';
import type { AutoBackupCadence, CityId, GameModeId, GameState, SaveSlotMeta } from '../sim/types';
import {
  IconAnalytics,
  IconBook,
  IconCheck,
  IconCopy,
  IconDownload,
  IconEmblem,
  IconMedal,
  IconMoon,
  IconMute,
  IconPlus,
  IconResearch,
  IconSettings,
  IconSound,
  IconSun,
  IconTrash,
  IconTrophy,
  IconUpload,
} from './Icons';
import { Button, Card, ColorSwatchPicker, StatBar, Modal, Badge } from './kit';

interface CompanyModalProps {
  state: GameState;
  activeSlotId?: string;
  onClose: () => void;
  onOpenResearch: () => void;
  onOpenManual: () => void;
  onReplayGuide?: () => void;
  onRenameCompany: (name: string) => void;
  onToggleTheme: () => void;
  onToggleColorblind?: () => void;
  onToggleMute: () => void;
  onToggleNotifications: () => void;
  onToggleUnlimitedCash?: () => void;
  onSetAutoBackupCadence?: (cadence: AutoBackupCadence) => void;
  onImportCustomMap?: (rawJson: string) => { ok: boolean; message: string };
  onChangeLiveryColor: (hex: string) => void;
  onImportSave: (imported: GameState) => void;
  onLoadSlot?: (slotId: string) => void;
  onNewSlot?: () => void;
  onResetCity?: (cityId: CityId) => void;
  onResetGame: () => void;
}

const MODE_BADGE_LABELS: Record<GameModeId, string> = {
  standard: 'STD',
  hard: 'HARD',
  smooth: 'SMOOTH',
  scenario: 'SCENARIO',
};

export function CompanyModal({
  state,
  activeSlotId,
  onClose,
  onOpenResearch,
  onOpenManual,
  onReplayGuide,
  onRenameCompany,
  onToggleTheme,
  onToggleColorblind,
  onToggleMute,
  onToggleNotifications,
  onToggleUnlimitedCash,
  onSetAutoBackupCadence,
  onImportCustomMap,
  onChangeLiveryColor,
  onImportSave,
  onLoadSlot,
  onNewSlot,
  onResetCity,
  onResetGame,
}: CompanyModalProps) {
  const company = state.company!;
  const mapFileInputRef = useRef<HTMLInputElement | null>(null);
  const city = state.cities[state.activeCityId];
  const cityDef = getCityDef(city.cityId);
  const allCities = getAllCities();
  const fareMult = getAchievementFareMultiplier(company);
  const scenarioProgress = company.gameMode === 'scenario' ? getScenarioProgress(state) : null;
  const [nameDraft, setNameDraft] = useState(company.name);
  const [importText, setImportText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmResetCity, setConfirmResetCity] = useState(false);
  const [slots, setSlots] = useState<SaveSlotMeta[]>(() => listSaveSlots());
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState<string | null>(null);
  const [autoSnaps, setAutoSnaps] = useState<AutoBackupSnapshot[]>(() => loadAutoBackups());
  const [gistCfg, setGistCfg] = useState(() => loadGistSyncConfig());
  const [gistBusy, setGistBusy] = useState(false);
  const [pendingOverwrite, setPendingOverwrite] = useState<{
    incoming: GameState;
    sourceLabel: string;
    feedbackOnDone: string;
    gistSyncDone?: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const confirmOverwriteApply = () => {
    if (!pendingOverwrite) return;
    onImportSave(pendingOverwrite.incoming);
    if (pendingOverwrite.gistSyncDone) {
      setGistCfg((prev) => ({ ...prev, lastSyncUtcMs: Date.now() }));
    }
    setFeedback(pendingOverwrite.feedbackOnDone);
    setPendingOverwrite(null);
  };

  const handleCloneSlot = (slotId: string) => {
    const cloned = cloneSaveSlot(slotId);
    if (!cloned) {
      setFeedback(`Cannot clone — max ${MAX_SAVE_SLOTS} save slots reached.`);
      return;
    }
    setSlots(listSaveSlots());
    setFeedback(`Cloned slot: ${cloned.companyName}.`);
  };

  const handleDeleteSlot = (slotId: string) => {
    if (slots.length <= 1) return;
    const ok = deleteSaveSlot(slotId);
    if (ok) {
      const nextSlots = listSaveSlots();
      setSlots(nextSlots);
      setConfirmDeleteSlotId(null);
      if (slotId === activeSlotId && nextSlots[0] && onLoadSlot) {
        onLoadSlot(nextSlots[0].slotId);
      }
      setFeedback('Deleted save slot.');
    }
  };

  const busiestStation = city.stations
    .filter((s) => !s.isHub)
    .sort((a, b) => b.queue / Math.max(1, b.capacity) - a.queue / Math.max(1, a.capacity))[0];
  const topLineEntry = Object.entries(city.analytics?.lineEarnings ?? {}).sort((a, b) => b[1] - a[1])[0];
  const topLine = topLineEntry ? city.lines.find((l) => l.id === topLineEntry[0]) : city.lines[0];
  const totalRanks = MASTERPLAN_UPGRADES.reduce(
    (s, d) => s + (company.masterplanRanks[d.id] ?? 0),
    0
  );
  const maxRanks = MASTERPLAN_UPGRADES.reduce((s, d) => s + d.maxRank, 0);
  const totalAchTiers = ACHIEVEMENTS.reduce((s, a) => s + a.tiers.length, 0);
  const unlockedAchTiers = ACHIEVEMENTS.reduce(
    (s, a) => s + Math.min(a.tiers.length, company.achievementTiers?.[a.id] ?? 0),
    0
  );

  const handleRenameSubmit = () => {
    const clean = nameDraft.trim().slice(0, 28);
    if (!clean) {
      setNameDraft(company.name);
      return;
    }
    if (clean !== company.name) {
      onRenameCompany(clean);
      setFeedback(`Company renamed to ${clean}.`);
    }
  };

  const handleExportFile = async () => {
    const res = await exportBackupToFile(state);
    setFeedback(res.message);
    if (res.method === 'fallback') setImportText(res.json);
  };

  const handleSnapshotNow = () => {
    const snap = saveAutoBackupSnapshot(state);
    if (snap) {
      setAutoSnaps(loadAutoBackups());
      setFeedback(`Saved snapshot (${Math.max(1, Math.round(snap.sizeBytes / 1024))} KB).`);
    }
  };

  const handleRestoreSnap = (snap: AutoBackupSnapshot) => {
    const parsed = parseGameState(snap.payload);
    if (!parsed || !parsed.company) {
      setFeedback('Could not parse selected snapshot.');
      return;
    }
    setPendingOverwrite({
      incoming: parsed,
      sourceLabel: 'Auto-Backup Snapshot',
      feedbackOnDone: `Restored snapshot from ${new Date(snap.createdAtUtcMs).toLocaleString()}.`,
    });
  };

  const handleGistPush = async () => {
    setGistBusy(true);
    saveGistSyncConfig(gistCfg);
    const res = await pushSaveToGist(state, gistCfg);
    setGistBusy(false);
    if (res.gistId) {
      setGistCfg((prev) => ({ ...prev, gistId: res.gistId!, lastSyncUtcMs: Date.now() }));
    }
    setFeedback(res.message);
  };

  const handleGistPull = async () => {
    setGistBusy(true);
    saveGistSyncConfig(gistCfg);
    const res = await pullSaveFromGist(gistCfg);
    setGistBusy(false);
    if (res.ok && res.state && res.state.company) {
      setPendingOverwrite({
        incoming: res.state,
        sourceLabel: 'GitHub Gist',
        feedbackOnDone: res.message,
        gistSyncDone: true,
      });
      return;
    }
    setFeedback(res.message);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseGameState(text.trim());
      if (!parsed || !parsed.company) {
        setFeedback(`Invalid Idle Transit save file (${file.name}).`);
        return;
      }
      setPendingOverwrite({
        incoming: parsed,
        sourceLabel: 'Imported File',
        feedbackOnDone: `Restored ${parsed.company.name} from ${file.name}.`,
      });
    } catch {
      setFeedback(`Failed to read ${file.name}.`);
    }
  };

  const handleCopyExport = async () => {
    const json = serializeLeanBackup(state);
    try {
      await navigator.clipboard.writeText(json);
      setFeedback(`Lean backup JSON (${Math.max(1, Math.round(json.length / 1024))} KB) copied.`);
    } catch {
      setImportText(json);
      setFeedback('Lean backup JSON placed below for manual copy.');
    }
  };

  const handleImport = () => {
    const parsed = parseGameState(importText.trim());
    if (!parsed || !parsed.company) {
      setFeedback('Invalid Idle Transit save JSON.');
      return;
    }
    setPendingOverwrite({
      incoming: parsed,
      sourceLabel: 'Pasted JSON',
      feedbackOnDone: `Restored ${parsed.company.name} from pasted JSON.`,
    });
  };

  const incomingCompany = pendingOverwrite?.incoming.company ?? null;
  const incomingCity = pendingOverwrite
    ? pendingOverwrite.incoming.cities[pendingOverwrite.incoming.activeCityId]
    : null;
  const incomingCityName = pendingOverwrite
    ? allCities.find((c) => c.id === pendingOverwrite.incoming.activeCityId)?.name ??
      pendingOverwrite.incoming.activeCityId
    : '';
  const currentModeTone = (m?: GameModeId) =>
    m === 'hard' ? 'coral' : m === 'smooth' ? 'emerald' : m === 'scenario' ? 'gold' : 'cyan';

  return (
    <>
    <Modal
      id="company-modal"
      title="Settings & HQ"
      icon={<IconSettings size={18} />}
      onClose={onClose}
      closeLabel="Close Settings and HQ"
    >
          <div className="panel-block">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    border: `2px solid ${company.liveryColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: company.liveryColor,
                    background: 'var(--surface-well)',
                    flexShrink: 0,
                  }}
                >
                  <IconEmblem id={company.emblem} size={20} />
                </div>
                <input
                  id="company-rename-input"
                  type="text"
                  className="text-input"
                  style={{ height: 34, fontSize: 13.5, fontWeight: 800, padding: '0 10px', flex: 1, minWidth: 0 }}
                  value={nameDraft}
                  maxLength={28}
                  aria-label="Company Name"
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit()}
                />
                <Button
                  id="company-rename-save-btn"
                  variant={nameDraft.trim() && nameDraft.trim() !== company.name ? 'primary' : 'surface'}
                  size="sm"
                  disabled={!nameDraft.trim() || nameDraft.trim() === company.name}
                  onClick={handleRenameSubmit}
                >
                  Save
                </Button>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <Badge tone="cyan">{MODE_BADGE_LABELS[company.gameMode ?? 'standard']}</Badge>
                <Badge tone="gold">{company.blueprints} BP</Badge>
                <Badge tone="gold">Prestige ×{company.prestigeCount ?? 0} (+{(company.prestigeCount ?? 0) * 35}%)</Badge>
                <Badge tone="emerald">Ach +{Math.round((fareMult - 1) * 100)}%</Badge>
              </div>
              {scenarioProgress && (
                <div className="scenario-progress-inline" id="settings-scenario-progress">
                  <div className="scenario-goal-head">
                    <span style={{ fontWeight: 800, fontSize: 12 }}>
                      {scenarioProgress.completed ? 'Scenario Completed' : 'Scenario Objectives'}
                    </span>
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 800, color: scenarioProgress.completed ? 'var(--signal-gold)' : 'var(--signal-cyan)' }}>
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
            </div>

            <div className="settings-card" id="company-settings-card">
              <div className="settings-row settings-row-stack">
                <span className="section-label" style={{ alignSelf: 'flex-start' }}>Preferences</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, width: '100%' }}>
                  <button id="settings-theme-btn" type="button" className="btn-secondary btn-sm" style={{ justifyContent: 'center' }} onClick={onToggleTheme}>
                    {company.theme === 'dark' ? <IconSun size={14} /> : <IconMoon size={14} />}
                    {company.theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
                  </button>
                  <button id="settings-mute-btn" type="button" className="btn-secondary btn-sm" style={{ justifyContent: 'center' }} onClick={onToggleMute}>
                    {company.muted ? <IconMute size={14} /> : <IconSound size={14} />}
                    {company.muted ? 'Muted' : 'Sound On'}
                  </button>
                  <button id="settings-notif-btn" type="button" className="btn-secondary btn-sm" style={{ justifyContent: 'center' }} onClick={onToggleNotifications}>
                    {company.notificationsEnabled ? 'Alerts On' : 'Alerts Off'}
                  </button>
                  {onToggleColorblind && (
                    <button
                      id="settings-colorblind-btn"
                      type="button"
                      className={`btn-secondary btn-sm ${company.colorblindPalette ? 'active' : ''}`}
                      style={{ justifyContent: 'center', borderColor: company.colorblindPalette ? 'var(--signal-cyan)' : undefined }}
                      onClick={onToggleColorblind}
                    >
                      {company.colorblindPalette ? 'CB Palette: On' : 'CB Palette: Off'}
                    </button>
                  )}
                  <button id="settings-manual-btn" type="button" className="btn-secondary btn-sm" style={{ justifyContent: 'center', gridColumn: onReplayGuide ? undefined : '1 / -1' }} onClick={onOpenManual}>
                    <IconBook size={14} />
                    Field Manual
                  </button>
                  {onReplayGuide && (
                    <button id="settings-replay-guide-btn" type="button" className="btn-secondary btn-sm" style={{ justifyContent: 'center' }} onClick={onReplayGuide}>
                      Starter Guide
                    </button>
                  )}
                  {company.gameMode === 'smooth' && onToggleUnlimitedCash && (
                    <button
                      id="settings-unlimited-cash-btn"
                      type="button"
                      className={`btn-secondary btn-sm ${company.ruleModifiers?.unlimitedCash ? 'active' : ''}`}
                      style={{
                        justifyContent: 'center',
                        gridColumn: '1 / -1',
                        borderColor: company.ruleModifiers?.unlimitedCash ? 'var(--signal-emerald)' : undefined,
                      }}
                      onClick={onToggleUnlimitedCash}
                    >
                      Unlimited Cash: {company.ruleModifiers?.unlimitedCash ? 'On' : 'Off'}
                    </button>
                  )}
                </div>
              </div>
              <div className="settings-row settings-row-stack">
                <span className="section-label" style={{ alignSelf: 'flex-start' }}>Custom Maps</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, width: '100%' }}>
                  <a
                    id="settings-map-studio-link"
                    className="btn-primary btn-sm"
                    style={{ textDecoration: 'none' }}
                    href="./map-builder.html"
                  >
                    Open Map Studio
                  </a>
                  <input
                    ref={mapFileInputRef}
                    id="import-map-file-input"
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file || !onImportCustomMap) return;
                      try {
                        const text = await file.text();
                        const res = onImportCustomMap(text);
                        setFeedback(res.message);
                      } catch {
                        setFeedback(`Failed to read map file (${file.name}).`);
                      }
                    }}
                  />
                  <button
                    id="import-map-file-btn"
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => mapFileInputRef.current?.click()}
                  >
                    <IconUpload size={14} />
                    Import Map (.json)
                  </button>
                </div>
              </div>
              <div className="settings-row">
                <span className="section-label">Company Livery</span>
                <ColorSwatchPicker
                  colors={getActiveTransitColors(company.colorblindPalette)}
                  value={company.liveryColor}
                  onChange={onChangeLiveryColor}
                />
              </div>
              <div className="settings-row settings-row-stack" id="company-github-links">
                <span className="section-label" style={{ alignSelf: 'flex-start', textAlign: 'left' }}>Community &amp; GitHub</span>
                <div className="github-links-grid">
                  <a
                    className="btn-secondary btn-sm github-link-btn"
                    href="https://github.com/julianbrasse/idle_transit_game/wiki"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Wiki &amp; Docs
                  </a>
                  <a
                    className="btn-secondary btn-sm github-link-btn"
                    href="https://github.com/julianbrasse/idle_transit_game/issues/new?template=bug_report.yml"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Report Bug
                  </a>
                  <a
                    className="btn-secondary btn-sm github-link-btn"
                    href="https://github.com/julianbrasse/idle_transit_game/issues/new?template=feature_request.yml"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Feature Request
                  </a>
                  <a
                    className="btn-secondary btn-sm github-link-btn"
                    href="https://github.com/julianbrasse/idle_transit_game/discussions"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Questions &amp; Chat
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Network Analytics Sparkline */}
          <div className="panel-block" id="hq-analytics-panel">
            <div className="panel-row">
              <span className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <IconAnalytics size={14} />
                {cityDef.name} Analytics
              </span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--signal-cyan)', fontWeight: 800 }}>
                {formatRate(city.telemetry.netCashPerSec)}
              </span>
            </div>
            <HistorySparkline buckets={city.historyBuckets} />
            <div className="analytics-grid">
              <div className="analytics-cell">
                <span className="stat-name">Population</span>
                <span className="mono" style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                  {Math.round(city.population ?? 120000).toLocaleString()}
                </span>
              </div>
              <div className="analytics-cell">
                <span className="stat-name">Tourism</span>
                <span className="mono" style={{ fontWeight: 800, color: 'var(--signal-gold)' }}>
                  {Math.round(city.tourismIndex ?? 25)}% · GW L{city.gatewayLevel ?? 0}
                </span>
              </div>
              <div className="analytics-cell">
                <span className="stat-name">Interchanges</span>
                <span className="mono" style={{ fontWeight: 800, color: 'var(--signal-emerald)' }}>
                  +{city.telemetry.interchangeBonusPct ?? 0}%
                </span>
              </div>
              <div className="analytics-cell">
                <span className="stat-name">Company Prestige</span>
                <span className="mono" style={{ fontWeight: 800, color: 'var(--signal-gold)' }}>
                  ×{company.prestigeCount ?? 0} (+{(company.prestigeCount ?? 0) * 35}%)
                </span>
              </div>
              <div className="analytics-cell">
                <span className="stat-name">Busiest Stop</span>
                <span style={{ fontWeight: 800, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {busiestStation?.name ?? 'Hub'}
                </span>
              </div>
              <div className="analytics-cell">
                <span className="stat-name">Top Line</span>
                <span style={{ fontWeight: 800, fontSize: 12, color: topLine?.color }}>
                  {topLine ? `${topLine.code} (${formatMoney(topLineEntry?.[1] ?? 0)})` : '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Research Tree & Prestige Shortcut */}
          <div className="panel-block" style={{ borderColor: 'rgba(34, 211, 238, 0.35)' }}>
            <div className="panel-row">
              <div style={{ minWidth: 0 }}>
                <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--signal-cyan)' }}>
                  <IconResearch size={14} />
                  Research Tree &amp; Prestige
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {totalRanks}/{maxRanks} Research ranks · {(company.unlockedVariantIds ?? []).length}/24 vehicle models
                </div>
              </div>
              <button
                id="company-open-research-btn"
                type="button"
                className="btn-primary btn-sm"
                onClick={onOpenResearch}
              >
                Open Tree
              </button>
            </div>
          </div>

          {/* 8 Hard 5-Tier Achievements (I–V) */}
          <div className="panel-block" id="hq-achievements-panel">
            <div className="section-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <IconTrophy size={14} />
              Tiered Achievements ({unlockedAchTiers}/{totalAchTiers} tiers)
            </div>
            {ACHIEVEMENTS.map((ach) => {
              const tierDone = Math.min(ach.tiers.length, company.achievementTiers?.[ach.id] ?? 0);
              const maxed = tierDone >= ach.tiers.length;
              const nextTier = maxed ? ach.tiers[ach.tiers.length - 1] : ach.tiers[tierDone];
              const currentVal = getAchievementMetricValue(state, ach.conditionKind);
              const pct = maxed
                ? 100
                : Math.min(100, Math.round((currentVal / Math.max(1, nextTier.target)) * 100));
              const earnedPct = ach.tiers.slice(0, tierDone).reduce((s, t) => s + t.bonusFarePct, 0);

              return (
                <div key={ach.id} className="ach-tier-row">
                  <div className="panel-row" style={{ gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ color: tierDone > 0 ? 'var(--signal-gold)' : 'var(--text-primary)' }}>
                          {ach.name}
                        </span>
                        <span className="ach-pips">
                          {ach.tiers.map((t, idx) => (
                            <span
                              key={t.label}
                              className={`ach-pip mono ${idx < tierDone ? 'done' : ''}`}
                              title={`Tier ${t.label}: ${t.target.toLocaleString()} (+${t.bonusFarePct}% fare, +${t.blueprintReward} BP)`}
                            >
                              {t.label}
                            </span>
                          ))}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {ach.description}
                      </div>
                    </div>
                    <div className="mono" style={{ fontSize: 11, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ color: earnedPct > 0 ? 'var(--signal-emerald)' : 'var(--text-muted)', fontWeight: 800 }}>
                        {earnedPct > 0 ? `+${earnedPct}%` : `+${nextTier.bonusFarePct}%`}
                      </div>
                      <div style={{ color: 'var(--signal-gold)' }}>
                        {maxed ? 'MAX' : `${nextTier.blueprintReward} BP`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <div style={{ flex: 1 }}>
                      <StatBar pct={pct} color={maxed ? 'var(--signal-emerald)' : 'var(--signal-gold)'} height={4} />
                    </div>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {maxed ? 'COMPLETE' : `${currentVal.toLocaleString()} / ${nextTier.target.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {(onLoadSlot || onNewSlot) && (
            <div className="panel-block" id="hq-save-slots-panel">
              <div className="panel-row">
                <span className="section-label">Save Slots ({slots.length}/{MAX_SAVE_SLOTS})</span>
                {onNewSlot && (
                  <Button
                    id="new-save-slot-btn"
                    variant="primary"
                    size="sm"
                    icon={<IconPlus size={13} />}
                    disabled={slots.length >= MAX_SAVE_SLOTS}
                    onClick={onNewSlot}
                  >
                    New Slot
                  </Button>
                )}
              </div>
              <div className="slots-list">
                {slots.map((slot) => {
                  const isActive = slot.slotId === activeSlotId;
                  const cityLabel =
                    allCities.find((c) => c.id === slot.activeCityId)?.name ?? slot.activeCityId;
                  const modeTone =
                    slot.gameMode === 'hard'
                      ? 'coral'
                      : slot.gameMode === 'smooth'
                        ? 'emerald'
                        : slot.gameMode === 'scenario'
                          ? 'gold'
                          : 'cyan';
                  return (
                    <div
                      key={slot.slotId}
                      id={`save-slot-${slot.slotId}`}
                      className={`slot-row ${isActive ? 'is-active' : ''}`}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 13 }}>{slot.companyName}</strong>
                          <Badge tone={modeTone}>{MODE_BADGE_LABELS[slot.gameMode ?? 'standard']}</Badge>
                          {slot.scenarioCompleted && (
                            <Badge tone="gold">
                              <IconMedal size={10} /> Done
                            </Badge>
                          )}
                          {isActive && <Badge tone="emerald">Active</Badge>}
                        </div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          {cityLabel} · {formatMoney(slot.cash)} · P{slot.prestigeCount ?? 0}
                        </div>
                      </div>
                      <div className="slot-actions">
                        {onLoadSlot && (
                          <Button
                            id={`slot-load-${slot.slotId}`}
                            size="sm"
                            variant={isActive ? 'surface' : 'primary'}
                            disabled={isActive}
                            onClick={() => onLoadSlot(slot.slotId)}
                          >
                            Load
                          </Button>
                        )}
                        <Button
                          id={`slot-clone-${slot.slotId}`}
                          size="sm"
                          variant="surface"
                          icon={<IconCopy size={12} />}
                          disabled={slots.length >= MAX_SAVE_SLOTS}
                          onClick={() => handleCloneSlot(slot.slotId)}
                        >
                          Clone
                        </Button>
                        {confirmDeleteSlotId === slot.slotId ? (
                          <Button
                            id={`slot-confirm-delete-${slot.slotId}`}
                            size="sm"
                            variant="danger"
                            onClick={() => handleDeleteSlot(slot.slotId)}
                          >
                            Confirm
                          </Button>
                        ) : (
                          <Button
                            id={`slot-delete-${slot.slotId}`}
                            size="sm"
                            variant="danger"
                            icon={<IconTrash size={12} />}
                            disabled={slots.length <= 1}
                            onClick={() => setConfirmDeleteSlotId(slot.slotId)}
                            aria-label={`Delete slot ${slot.companyName}`}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="panel-block" id="hq-backups-panel">
            <div className="section-label">Offline Save Backup</div>
            <input
              ref={fileInputRef}
              id="import-save-file-input"
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <div className="backup-grid">
              <button
                id="export-save-file-btn"
                type="button"
                className="btn-primary btn-sm"
                onClick={handleExportFile}
              >
                <IconDownload size={14} />
                Export File
              </button>
              <button
                id="import-save-file-btn"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <IconUpload size={14} />
                Import File
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={handleCopyExport}>
                Copy JSON
              </button>
              <button id="toggle-paste-json-btn" type="button" className="btn-secondary btn-sm" onClick={() => setShowPasteBox((v) => !v)}>
                {showPasteBox ? 'Hide Paste' : 'Paste JSON'}
              </button>
            </div>

            {onSetAutoBackupCadence && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                <div className="panel-row">
                  <span style={{ fontSize: 12, fontWeight: 700 }}>Auto-Backup Schedule</span>
                  <button
                    id="backup-snapshot-now-btn"
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={handleSnapshotNow}
                  >
                    Save Snapshot
                  </button>
                </div>
                <div className="pill-choice-row" id="backup-cadence-row">
                  {(['off', 'daily', 'weekly', 'monthly'] as AutoBackupCadence[]).map((cad) => (
                    <button
                      key={cad}
                      id={`backup-cadence-${cad}`}
                      type="button"
                      className={`pill-choice-btn ${(company.autoBackupCadence ?? 'off') === cad ? 'active' : ''}`}
                      onClick={() => {
                        onSetAutoBackupCadence(cad);
                        setFeedback(`Auto-backup set to ${cad}.`);
                      }}
                    >
                      {cad[0].toUpperCase() + cad.slice(1)}
                    </button>
                  ))}
                </div>
                {autoSnaps.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }} id="backup-snapshots-list">
                    {autoSnaps.map((snap) => (
                      <div key={snap.id} className="backup-snap-row">
                        <div style={{ minWidth: 0 }}>
                          <div className="mono" style={{ fontSize: 11, fontWeight: 700 }}>
                            {new Date(snap.createdAtUtcMs).toLocaleString()}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {snap.companyName} · {Math.max(1, Math.round(snap.sizeBytes / 1024))} KB
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => handleRestoreSnap(snap)}
                        >
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {showPasteBox && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <textarea
                  className="text-input"
                  style={{ height: 72, padding: 8, fontSize: 12, fontFamily: 'var(--font-mono)', resize: 'none' }}
                  placeholder="Paste exported JSON save here to restore..."
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                />
                <Button variant="primary" size="sm" onClick={handleImport}>
                  Restore Pasted Save
                </Button>
              </div>
            )}
            {feedback && <div style={{ fontSize: 12, color: 'var(--signal-cyan)' }}>{feedback}</div>}
          </div>

          <details className="panel-block gist-details" id="hq-gist-sync-panel">
            <summary className="gist-summary">
              <span className="section-label" style={{ margin: 0 }}>Cloud Sync (GitHub Gist · Optional)</span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {gistCfg.gistId ? 'Linked' : 'Off'} ▾
              </span>
            </summary>
            <div className="gist-details-body">
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Zero-server cross-device sync using your own private GitHub Gist. Your token stays strictly on this device.
              </div>
              <input
                id="gist-token-input"
                type="password"
                className="text-input mono"
                placeholder="GitHub token (gist scope)"
                value={gistCfg.token}
                onChange={(e) => {
                  const next = { ...gistCfg, token: e.target.value };
                  setGistCfg(next);
                  saveGistSyncConfig(next);
                }}
              />
              <input
                id="gist-id-input"
                type="text"
                className="text-input mono"
                placeholder="Gist ID (auto-created on first push)"
                value={gistCfg.gistId}
                onChange={(e) => {
                  const next = { ...gistCfg, gistId: e.target.value.trim() };
                  setGistCfg(next);
                  saveGistSyncConfig(next);
                }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  id="gist-push-btn"
                  type="button"
                  className="btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  disabled={gistBusy || !gistCfg.token.trim()}
                  onClick={handleGistPush}
                >
                  {gistBusy ? 'Syncing...' : 'Push to Gist'}
                </button>
                <button
                  id="gist-pull-btn"
                  type="button"
                  className="btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  disabled={gistBusy || !gistCfg.gistId.trim()}
                  onClick={handleGistPull}
                >
                  {gistBusy ? 'Syncing...' : 'Pull from Gist'}
                </button>
              </div>
              {gistCfg.lastSyncUtcMs && (
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Last synced: {new Date(gistCfg.lastSyncUtcMs).toLocaleString()}
                </div>
              )}
            </div>
          </details>

          {onResetCity && (
            <div className="panel-block">
              <div className="panel-row" style={{ gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>Reset {cityDef.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Resets only this city to blank. Keeps Research, Blueprints, modes, vehicles, Achievements, Prestige &amp; other cities.
                  </div>
                </div>
                {!confirmResetCity ? (
                  <button
                    id="settings-reset-city-btn"
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setConfirmResetCity(true)}
                  >
                    Reset City
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      id="settings-confirm-reset-city-btn"
                      type="button"
                      className="btn-danger btn-sm"
                      onClick={() => {
                        onResetCity(city.cityId);
                        setConfirmResetCity(false);
                      }}
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setConfirmResetCity(false)}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="panel-block">
            <div className="panel-row">
              <div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>Reset Save Data</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Starts a fresh company from the Founding screen.
                </div>
              </div>
              {!confirmReset ? (
                <button type="button" className="btn-danger btn-sm" onClick={() => setConfirmReset(true)}>
                  Reset
                </button>
              ) : (
                <button type="button" className="btn-danger btn-sm" onClick={onResetGame}>
                  Confirm Wipe
                </button>
              )}
            </div>
          </div>
    </Modal>

    {pendingOverwrite && incomingCompany && (
      <div
        className="modal-backdrop overwrite-backdrop"
        onClick={() => setPendingOverwrite(null)}
      >
        <div
          id="overwrite-confirm-modal"
          className="modal-sheet overwrite-sheet"
          role="dialog"
          aria-label="Confirm Save Overwrite"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-header">
            <div className="modal-title">Overwrite Active Save Slot?</div>
          </div>
          <div className="modal-body">
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Restoring from <strong>{pendingOverwrite.sourceLabel}</strong> will replace your active save slot. Review both slots before continuing:
            </div>
            <div className="overwrite-compare-grid">
              <Card tone="danger">
                <div className="section-label" style={{ color: 'var(--signal-coral)' }}>
                  Current Active Slot (Will Be Overwritten)
                </div>
                <div className="overwrite-slot-name">{company.name}</div>
                <div className="overwrite-slot-meta">
                  <Badge tone={currentModeTone(company.gameMode)}>
                    {MODE_BADGE_LABELS[company.gameMode ?? 'standard']}
                  </Badge>
                  <Badge tone="muted">P{company.prestigeCount ?? 0}</Badge>
                </div>
                <div className="mono overwrite-slot-stats">
                  <span>{cityDef.name}</span>
                  <span>{formatMoney(city.cash)}</span>
                </div>
              </Card>
              <Card tone="highlight">
                <div className="section-label" style={{ color: 'var(--signal-cyan)' }}>
                  Incoming Save ({pendingOverwrite.sourceLabel})
                </div>
                <div className="overwrite-slot-name">{incomingCompany.name}</div>
                <div className="overwrite-slot-meta">
                  <Badge tone={currentModeTone(incomingCompany.gameMode)}>
                    {MODE_BADGE_LABELS[incomingCompany.gameMode ?? 'standard']}
                  </Badge>
                  <Badge tone="muted">P{incomingCompany.prestigeCount ?? 0}</Badge>
                </div>
                <div className="mono overwrite-slot-stats">
                  <span>{incomingCityName}</span>
                  <span>{formatMoney(incomingCity?.cash ?? 0)}</span>
                </div>
              </Card>
            </div>
            <div className="overwrite-actions">
              <Button
                id="overwrite-cancel-btn"
                variant="surface"
                onClick={() => setPendingOverwrite(null)}
              >
                Cancel
              </Button>
              <Button
                id="overwrite-confirm-btn"
                variant="danger"
                onClick={confirmOverwriteApply}
              >
                Overwrite Active Slot
              </Button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
