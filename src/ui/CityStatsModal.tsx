import { useState } from 'react';
import {
  DEFAULT_TARIFF_POLICY,
  GATEWAY_ZONE_BONUS,
  MODE_FARE_PRESETS,
  MODE_META,
  MODE_ORDER,
  ZONE_MULTIPLIERS,
  createDefaultModeFarePrices,
  resolveDisplayLineColor,
} from '../sim/catalog';
import { getCityDef } from '../sim/cities';
import {
  formatFare,
  formatMoney,
  formatRate,
  getCityHiddenStats,
  getLineFareReceipt,
  getLineTrafficSpeedMult,
  getModeEstimatedCashPerMin,
  getModeFareElasticity,
  getOdConnectivityBonusPct,
  getTariffPolicyEffects,
  getUnlockedCityMasteryPerks,
} from '../sim/engine';
import type { CityState, CompanyState, TariffModel, TariffPolicy, TransitMode } from '../sim/types';
import { IconAnalytics, IconChevronDown, IconChevronUp, IconLock, IconMinus, IconPlus, ModeIcon } from './Icons';
import { HistorySparkline } from './HistorySparkline';
import { Badge, Button, Card, IconButton, Modal, SegmentedTabs } from './kit';

interface CityStatsModalProps {
  company: CompanyState;
  city: CityState;
  initialTab?: 'morale' | 'finance';
  onClose: () => void;
  onSetModeFare: (mode: TransitMode, price: number) => void;
  onSetTariffPolicy?: (patch: Partial<TariffPolicy>) => void;
  onOpenCityHub?: (tab?: 'infra' | 'districts' | 'assets') => void;
  onUnlockDistrict: (districtId: string) => void;
}

export function CityStatsModal({
  company,
  city,
  initialTab = 'morale',
  onClose,
  onSetModeFare,
  onSetTariffPolicy,
  onOpenCityHub,
  onUnlockDistrict,
}: CityStatsModalProps) {
  const [tab, setTab] = useState<'morale' | 'finance'>(initialTab);
  const [historyRange, setHistoryRange] = useState<'5m' | '1h' | '24h'>('5m');
  const [expandedReceiptId, setExpandedReceiptId] = useState<string | null>(null);
  const cityDef = getCityDef(city.cityId);
  const t = city.telemetry;
  const fares = city.modeFarePrices ?? createDefaultModeFarePrices();
  const unlockedSet = new Set(city.unlockedDistrictIds ?? []);
  const lockedDistricts = cityDef.districts.filter((d) => !unlockedSet.has(d.id));
  const activeModes = MODE_ORDER.filter(
    (m) => city.unlockedModes.includes(m) || (company.unlockedTechModes ?? []).includes(m)
  );
  const hiddenStats = getCityHiddenStats(city, company);
  const tariffPolicy: TariffPolicy = city.tariffPolicy ?? DEFAULT_TARIFF_POLICY;
  const tariffEffects = getTariffPolicyEffects(tariffPolicy);
  const demandDeltaPct = Math.round((tariffEffects.demandMult - 1) * 100);
  const activeBuckets =
    historyRange === '1h'
      ? city.history1h
      : historyRange === '24h'
        ? city.history24h
        : city.historyBuckets;
  const historyBadge =
    historyRange === '1h' ? 'Rolling 2m' : historyRange === '24h' ? 'Rolling 48m' : 'Rolling 10s';
  const odBonusPct = t.odConnectivityBonusPct ?? getOdConnectivityBonusPct(city);
  const unlockedPerks = getUnlockedCityMasteryPerks(company);

  return (
    <Modal
      id="city-stats-modal"
      title={`${cityDef.name} Status`}
      icon={<IconAnalytics size={18} />}
      onClose={onClose}
      closeLabel="Close City Stats"
    >
      <SegmentedTabs
        idPrefix="stats-tab"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'morale', label: 'Commuter Happiness' },
          { id: 'finance', label: 'Fares & Finance' },
        ]}
      />

      {tab === 'morale' ? (
        <>
          <div className="stats-kpi-grid">
            <div className="stats-kpi">
              <span className="stats-kpi-label">Happiness</span>
              <span className="stats-kpi-val" style={{ color: city.morale < 45 ? 'var(--signal-crimson)' : city.morale < 65 ? 'var(--signal-amber)' : 'var(--signal-emerald)' }}>
                {Math.round(city.morale)}%
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Target {t.moraleTarget}%</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Population</span>
              <span className="stats-kpi-val">{Math.round((city.population ?? 120000) / 1000)}K</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{Math.round(city.population ?? 120000).toLocaleString()}</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Tourism</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-gold)' }}>
                {Math.round(city.tourismIndex ?? 25)}%
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Fare boost</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Traffic</span>
              <span className="stats-kpi-val" style={{ color: t.trafficIndex >= 65 ? 'var(--signal-coral)' : t.trafficIndex >= 45 ? 'var(--signal-amber)' : 'var(--signal-emerald)' }}>
                {Math.round(t.trafficIndex)}%
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {t.trafficIndex >= 65 ? 'Heavy jam' : t.trafficIndex >= 45 ? 'Moderate' : 'Flowing'}
              </span>
            </div>
          </div>

          <Card>
            <div className="panel-row">
              <span className="section-label">Network Telemetry</span>
              <Badge tone="cyan">Live Mechanics</Badge>
            </div>
            <div className="stats-kpi-grid" style={{ marginTop: 2 }}>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Boarding</span>
                <span className="stats-kpi-val">{hiddenStats.boardingRatePerSec}/s</span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Fleet Lv {city.fleetLevel ?? 1}</span>
              </div>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Stop Dwell</span>
                <span className="stats-kpi-val">{hiddenStats.dwellTimeSec}s</span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Normal platform</span>
              </div>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Traffic Relief</span>
                <span className="stats-kpi-val" style={{ color: 'var(--signal-emerald)' }}>
                  -{hiddenStats.trafficReliefPct}%
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Stops + Lanes</span>
              </div>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Catchment</span>
                <span className="stats-kpi-val">~{hiddenStats.baseCatchmentPx}m</span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Walk radius</span>
              </div>
            </div>
            <div className="stats-kpi-grid stats-kpi-grid--3" style={{ marginTop: 6 }}>
              <div className="stats-kpi">
                <span className="stats-kpi-label">OD Connected</span>
                <span
                  className="stats-kpi-val"
                  style={{
                    color:
                      (t.odConnectedPct ?? 0) >= 85
                        ? 'var(--signal-emerald)'
                        : (t.odConnectedPct ?? 0) >= 50
                          ? 'var(--signal-cyan)'
                          : 'var(--signal-amber)',
                  }}
                >
                  {Math.round(t.odConnectedPct ?? 0)}%
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Reachable pairs</span>
                <div style={{ marginTop: 4 }}>
                  <Badge tone={odBonusPct > 0 ? 'emerald' : 'muted'}>+{odBonusPct}% Fares</Badge>
                </div>
              </div>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Transfers/min</span>
                <span className="stats-kpi-val" style={{ color: 'var(--signal-gold)' }}>
                  {(t.transferRatePerMin ?? 0).toFixed(1)}/m
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Interchange flow</span>
              </div>
              <div className="stats-kpi">
                <span className="stats-kpi-label">Avg Trip Hops</span>
                <span className="stats-kpi-val" style={{ color: 'var(--signal-cyan)' }}>
                  {(t.avgTripHops ?? 1).toFixed(2)}
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Shortest path</span>
              </div>
            </div>
          </Card>

          {onOpenCityHub && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                id="stats-manage-infra-btn"
                variant="surface"
                size="sm"
                onClick={() => onOpenCityHub('infra')}
              >
                Manage Infrastructure →
              </Button>
            </div>
          )}

          <Card>
            <div className="panel-row">
              <span className="section-label">Commuter Happiness Breakdown</span>
              <Badge tone="emerald">Target {t.moraleTarget}%</Badge>
            </div>
            <div className="factor-list">
              {(t.moraleFactors ?? []).map((f, idx) => (
                <div key={idx} className="factor-row">
                  <span style={{ color: 'var(--text-secondary)' }}>{f.label}</span>
                  <span
                    className="mono"
                    style={{
                      fontWeight: 800,
                      color: f.delta > 0 ? 'var(--signal-emerald)' : f.delta < 0 ? 'var(--signal-coral)' : 'var(--text-primary)',
                    }}
                  >
                    {f.delta > 0 ? `+${f.delta}` : f.delta}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Active Fare Multipliers</span>
              <Badge tone="cyan">{t.globalFareMult.toFixed(2)}× Total</Badge>
            </div>
            <div className="factor-list">
              {(t.fareBreakdown ?? []).map((f, idx) => (
                <div key={idx} className="factor-row">
                  <span style={{ color: 'var(--text-secondary)' }}>{f.label}</span>
                  <span className="mono" style={{ fontWeight: 800, color: 'var(--signal-cyan)' }}>
                    {f.mult.toFixed(2)}×
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card id="stats-mastery-perks-card">
            <div className="panel-row">
              <span className="section-label">Civic Mastery Perks</span>
              <Badge tone={unlockedPerks.length > 0 ? 'emerald' : 'muted'}>
                {unlockedPerks.length}/5 Active
              </Badge>
            </div>
            {unlockedPerks.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                No mastery perks unlocked yet. Open <strong>Worlds</strong> to reach GW Lv 1 + 75% OD Connected in each city for permanent network bonuses.
              </div>
            ) : (
              <div className="factor-list">
                {unlockedPerks.map((perk) => (
                  <div key={perk.cityId} className="factor-row">
                    <span style={{ fontWeight: 800, color: 'var(--signal-emerald)' }}>{perk.title}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-primary)' }}>
                      {perk.effectLabel}
                    </span>
                  </div>
                ))}
                {unlockedPerks.length < 5 && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    Open <strong>Worlds</strong> to unlock more city mastery perks.
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">District Charters</span>
              <Badge tone="gold">
                {cityDef.districts.length - lockedDistricts.length}/{cityDef.districts.length} Open
              </Badge>
            </div>
            {lockedDistricts.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--signal-emerald)' }}>
                All districts across {cityDef.name} are unlocked!
              </div>
            ) : (
              <div className="district-unlock-list">
                {lockedDistricts
                  .sort((a, b) => a.unlockCost - b.unlockCost)
                  .map((d) => (
                    <div key={d.id} className="district-unlock-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <IconLock size={12} style={{ color: 'var(--signal-gold)' }} />
                          <span>{d.name}</span>
                          {d.modeRestriction === 'car-free' && (
                            <Badge tone="coral">Car-Free · No Bus</Badge>
                          )}
                          {d.modeRestriction === 'alpine-steep' && (
                            <Badge tone="gold">Steep · No Tram</Badge>
                          )}
                          {d.modeRestriction === 'no-metro' && (
                            <Badge tone="cyan">Soft Silt · No Metro</Badge>
                          )}
                          {d.modeRestriction === 'no-elevated' && (
                            <Badge tone="gold">Height Limit · No Elev</Badge>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {d.kind} · Demand {d.demandDensity.toFixed(1)}×
                        </div>
                      </div>
                      <Button
                        id={`unlock-district-${d.id}`}
                        variant={city.cash >= d.unlockCost ? 'accent' : 'surface'}
                        size="sm"
                        disabled={city.cash < d.unlockCost}
                        onClick={() => onUnlockDistrict(d.id)}
                      >
                        {formatMoney(d.unlockCost)}
                      </Button>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </>
      ) : (
        <>
          <div className="stats-kpi-grid">
            <div className="stats-kpi">
              <span className="stats-kpi-label">Actual (30s)</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-emerald)' }}>
                {formatRate(t.actualCashPerSec)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Real fares paid</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Fleet Ceiling</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-cyan)' }}>
                {formatRate(t.projectedCashPerSec)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Max active capacity</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Hub Escrow</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-gold)' }}>
                {formatMoney(city.hubPendingCash ?? 0)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{Math.round(city.hubQueue)} riders clearing</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Fines</span>
              <span className="stats-kpi-val" style={{ color: t.finesPerSec > 0 ? 'var(--signal-crimson)' : 'var(--text-secondary)' }}>
                {formatRate(-t.finesPerSec)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Total {formatMoney(city.lifetimeFinesPaid)}</span>
            </div>
          </div>

          <Card>
            <div className="panel-row">
              <span className="section-label">History Telemetry</span>
              <Badge tone="cyan">{historyBadge}</Badge>
            </div>
            <SegmentedTabs<'5m' | '1h' | '24h'>
              idPrefix="history-range"
              value={historyRange}
              onChange={setHistoryRange}
              options={[
                { id: '5m', label: '5m' },
                { id: '1h', label: '1h' },
                { id: '24h', label: '24h' },
              ]}
            />
            <HistorySparkline buckets={activeBuckets} label={historyRange} />
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Tariff Policy</span>
              <Badge tone="gold">
                {tariffPolicy.model === 'zone'
                  ? `+${Math.round(GATEWAY_ZONE_BONUS * 100)}% Gateway Hub`
                  : tariffPolicy.model === 'distance'
                    ? `$${tariffPolicy.distanceRatePerKm.toFixed(2)}/km`
                    : '+5 Happiness'}
              </Badge>
            </div>
            <SegmentedTabs<TariffModel>
              idPrefix="tariff-model"
              value={tariffPolicy.model}
              onChange={(model) => onSetTariffPolicy?.({ model })}
              options={[
                { id: 'flat', label: 'Flat' },
                { id: 'zone', label: 'Zone' },
                { id: 'distance', label: 'Distance' },
              ]}
            />
            {tariffPolicy.model === 'zone' && (
              <>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Multi-Zone Passes automatically scale ticket yield as lines cross more city districts.
                </div>
                <div className="panel-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Extra Zone Step</span>
                  <div className="pill-choice-row" style={{ width: 'auto' }}>
                    {([0.2, 0.35, 0.5] as const).map((step) => (
                      <button
                        key={step}
                        id={`tariff-zone-step-${Math.round(step * 100)}`}
                        type="button"
                        className={`pill-choice-btn ${tariffPolicy.extraZoneStep === step ? 'is-active active' : ''}`}
                        onClick={() => onSetTariffPolicy?.({ extraZoneStep: step })}
                      >
                        +{Math.round(step * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
                <div className="zone-tariff-grid">
                  {[
                    { label: '1 Zone', mult: ZONE_MULTIPLIERS[1] },
                    { label: '2 Zones', mult: 1 + tariffPolicy.extraZoneStep },
                    { label: '3 Zones', mult: 1 + tariffPolicy.extraZoneStep * 2 },
                    { label: '4+ Zones', mult: 1 + tariffPolicy.extraZoneStep * 3 },
                  ].map((z) => (
                    <div key={z.label} className="zone-tariff-pill">
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>{z.label}</span>
                      <span className="mono" style={{ fontSize: 13, fontWeight: 900, color: 'var(--signal-cyan)' }}>
                        {z.mult.toFixed(2)}×
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tariffPolicy.model === 'distance' && (
              <>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Charges riders by route distance (1,000px = 1.0 km). Longer corridors earn higher multipliers automatically.
                </div>
                <div className="panel-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>Distance Rate</span>
                  <div className="pill-choice-row" style={{ width: 'auto' }}>
                    {([0.5, 1.0, 1.5] as const).map((rate) => (
                      <button
                        key={rate}
                        id={`tariff-dist-rate-${Math.round(rate * 100)}`}
                        type="button"
                        className={`pill-choice-btn ${tariffPolicy.distanceRatePerKm === rate ? 'is-active active' : ''}`}
                        onClick={() => onSetTariffPolicy?.({ distanceRatePerKm: rate })}
                      >
                        ${rate.toFixed(2)}/km
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
            {tariffPolicy.model === 'flat' && (
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                Single flat fare per mode across all districts and route lengths. Grants a <strong style={{ color: 'var(--signal-emerald)' }}>+5 Happiness</strong> simplicity bonus.
              </div>
            )}
            <div className="tariff-tradeoff-strip" id="tariff-tradeoff-strip">
              <div className="tariff-tradeoff-pill">
                <span className="tariff-tradeoff-label">Yield</span>
                <span className="tariff-tradeoff-val mono" style={{ color: 'var(--signal-cyan)' }}>
                  {tariffEffects.yieldHint}
                </span>
              </div>
              <div className="tariff-tradeoff-pill">
                <span className="tariff-tradeoff-label">Demand</span>
                <span
                  className="tariff-tradeoff-val mono"
                  style={{
                    color:
                      demandDeltaPct > 0
                        ? 'var(--signal-emerald)'
                        : demandDeltaPct < 0
                          ? 'var(--signal-coral)'
                          : 'var(--text-secondary)',
                  }}
                >
                  {demandDeltaPct === 0 ? 'Baseline' : `${demandDeltaPct > 0 ? '+' : ''}${demandDeltaPct}%`}
                </span>
              </div>
              <div className="tariff-tradeoff-pill">
                <span className="tariff-tradeoff-label">Happiness</span>
                <span
                  className="tariff-tradeoff-val mono"
                  style={{
                    color:
                      tariffEffects.moraleDelta > 0
                        ? 'var(--signal-emerald)'
                        : tariffEffects.moraleDelta < 0
                          ? 'var(--signal-coral)'
                          : 'var(--text-muted)',
                  }}
                >
                  {tariffEffects.moraleDelta > 0 ? `+${tariffEffects.moraleDelta}` : `${tariffEffects.moraleDelta}`}
                </span>
              </div>
            </div>
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Ticket Pricing by Mode</span>
              <Badge tone="cyan">{t.globalFareMult.toFixed(2)}× Mult</Badge>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Whole-dollar fares across all modes. Lower fares raise demand &amp; Happiness; higher fares boost ticket yield.
            </div>
            <div className="factor-list">
              {activeModes.map((m) => {
                const preset = MODE_FARE_PRESETS[m];
                const cur = fares[m] ?? preset.defaultPrice;
                let idx = preset.prices.indexOf(cur);
                if (idx < 0) {
                  let bestDiff = Infinity;
                  idx = 0;
                  preset.prices.forEach((p, i) => {
                    const diff = Math.abs(p - cur);
                    if (diff < bestDiff) {
                      bestDiff = diff;
                      idx = i;
                    }
                  });
                }
                const demandMult = getModeFareElasticity(m, cur);
                const estPerMin = getModeEstimatedCashPerMin(city, company, m, cur);
                const ratio = cur / Math.max(1, preset.defaultPrice);
                const happyHint =
                  ratio <= 0.05 ? '+10 Happiness' : ratio < 0.9 ? '+5 Happiness' : ratio > 1.3 ? '-12 Happiness' : ratio > 1.05 ? '-6 Happiness' : 'Neutral';
                return (
                  <div key={m} className="fare-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <ModeIcon mode={m} size={16} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13 }}>{MODE_META[m].label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          Demand {Math.round(demandMult * 100)}% · Est. {formatMoney(estPerMin)}/m · Net {formatFare(cur * t.globalFareMult)} (1Z) ·{' '}
                          <span style={{ color: ratio < 0.9 ? 'var(--signal-emerald)' : ratio > 1.05 ? 'var(--signal-coral)' : 'var(--text-muted)' }}>
                            {happyHint}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="fare-stepper">
                      <IconButton
                        id={`fare-dec-${m}`}
                        size="sm"
                        disabled={idx <= 0}
                        onClick={() => onSetModeFare(m, preset.prices[idx - 1])}
                        aria-label={`Decrease ${MODE_META[m].label} fare`}
                      >
                        <IconMinus size={13} />
                      </IconButton>
                      <span className="fare-price" id={`fare-val-${m}`}>
                        {formatFare(cur)}
                      </span>
                      <IconButton
                        id={`fare-inc-${m}`}
                        size="sm"
                        disabled={idx >= preset.prices.length - 1}
                        onClick={() => onSetModeFare(m, preset.prices[idx + 1])}
                        aria-label={`Increase ${MODE_META[m].label} fare`}
                      >
                        <IconPlus size={13} />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Per-Line Fare Receipts</span>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Tap a line to inspect</span>
            </div>
            <div className="factor-list">
              {city.lines.map((ln) => {
                const receipt = getLineFareReceipt(city, company, ln);
                const earned = city.analytics?.lineEarnings?.[ln.id] ?? 0;
                const trafMult = getLineTrafficSpeedMult(city, ln, company);
                const isOpen = expandedReceiptId === ln.id;
                return (
                  <div key={ln.id} className="fare-receipt-wrap">
                    <button
                      type="button"
                      id={`fare-receipt-toggle-${ln.code}`}
                      className="factor-row fare-receipt-head"
                      onClick={() => setExpandedReceiptId(isOpen ? null : ln.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexWrap: 'wrap' }}>
                        <span className="line-toggle-dot" style={{ background: resolveDisplayLineColor(ln.color, company.colorblindPalette) }} />
                        <strong className="mono">{ln.code}</strong>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {formatFare(receipt.displayFare)} · {receipt.zoneLabel} · {Math.round(ln.loadFactor * 100)}% load
                          {trafMult < 0.99 ? ` · -${Math.round((1 - trafMult) * 100)}% traffic` : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span className="mono" style={{ fontWeight: 900, color: 'var(--signal-emerald)' }}>
                          {formatMoney(earned)}
                        </span>
                        {isOpen ? <IconChevronUp size={13} /> : <IconChevronDown size={13} />}
                      </div>
                    </button>
                    {isOpen && (
                      <div className="fare-receipt-body" id={`fare-receipt-body-${ln.code}`}>
                        <div className="receipt-line">
                          <span>Base ticket ({MODE_META[ln.mode].label})</span>
                          <span className="mono">{formatFare(receipt.basePrice)}</span>
                        </div>
                        <div className="receipt-line">
                          <span>Zone pass ({receipt.zoneLabel})</span>
                          <span className="mono">{receipt.zoneMult.toFixed(2)}×</span>
                        </div>
                        <div className="receipt-line">
                          <span>City &amp; global multipliers</span>
                          <span className="mono">{receipt.globalMult.toFixed(2)}×</span>
                        </div>
                        {receipt.rapidMult > 1.001 && (
                          <div className="receipt-line">
                            <span>Express Routing R&amp;D</span>
                            <span className="mono">{receipt.rapidMult.toFixed(2)}×</span>
                          </div>
                        )}
                        {receipt.nightMult > 1.001 && (
                          <div className="receipt-line">
                            <span>Night surcharge</span>
                            <span className="mono">{receipt.nightMult.toFixed(2)}×</span>
                          </div>
                        )}
                        <div className="receipt-line receipt-total">
                          <span>Net fare / rider</span>
                          <span className="mono" style={{ color: 'var(--signal-emerald)' }}>
                            {formatFare(receipt.displayFare)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </Modal>
  );
}
