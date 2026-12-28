import { useState } from 'react';
import {
  GATEWAY_ZONE_BONUS,
  MODE_FARE_PRESETS,
  MODE_META,
  MODE_ORDER,
  VBZ_ZONE_MULTIPLIERS,
  resolveDisplayLineColor,
  createDefaultModeFarePrices,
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
} from '../sim/engine';
import type { CityState, CompanyState, TransitMode } from '../sim/types';
import { IconAnalytics, IconChevronDown, IconChevronUp, IconLock, IconMinus, IconPlus, ModeIcon } from './Icons';
import { HistorySparkline } from './HistorySparkline';
import { Badge, Button, Card, IconButton, Modal, SegmentedTabs } from './kit';

interface CityStatsModalProps {
  company: CompanyState;
  city: CityState;
  initialTab?: 'morale' | 'finance';
  onClose: () => void;
  onSetModeFare: (mode: TransitMode, price: number) => void;
  onUnlockDistrict: (districtId: string) => void;
}

export function CityStatsModal({
  company,
  city,
  initialTab = 'morale',
  onClose,
  onSetModeFare,
  onUnlockDistrict,
}: CityStatsModalProps) {
  const [tab, setTab] = useState<'morale' | 'finance'>(initialTab);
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
          </Card>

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
              <span className="stats-kpi-label">Actual (15s)</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-emerald)' }}>
                {formatRate(t.actualCashPerSec)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Real fares paid</span>
            </div>
            <div className="stats-kpi">
              <span className="stats-kpi-label">Projected</span>
              <span className="stats-kpi-val" style={{ color: 'var(--signal-cyan)' }}>
                {formatRate(t.projectedCashPerSec)}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Fleet capacity</span>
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
              <span className="section-label">5-Minute History</span>
              <Badge tone="cyan">Rolling 10s</Badge>
            </div>
            <HistorySparkline buckets={city.historyBuckets} />
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">VBZ Zone Tariff</span>
              <Badge tone="gold">+{Math.round(GATEWAY_ZONE_BONUS * 100)}% Gateway Hub</Badge>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Lines crossing more city districts automatically charge a higher zone pass — inspired by Zurich&apos;s VBZ fare zones.
            </div>
            <div className="vbz-zone-grid">
              {[
                { label: '1 Zone', mult: VBZ_ZONE_MULTIPLIERS[1] },
                { label: '2 Zones', mult: VBZ_ZONE_MULTIPLIERS[2] },
                { label: '3 Zones', mult: VBZ_ZONE_MULTIPLIERS[3] },
                { label: '4+ Zones', mult: VBZ_ZONE_MULTIPLIERS[4] },
              ].map((z) => (
                <div key={z.label} className="vbz-zone-pill">
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>{z.label}</span>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 900, color: 'var(--signal-cyan)' }}>
                    {z.mult.toFixed(2)}×
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Ticket Pricing by Mode</span>
              <Badge tone="cyan">{t.globalFareMult.toFixed(2)}× Mult</Badge>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              Fares use clean $0.25 steps below $10. Lower fares raise demand &amp; Happiness; higher fares boost ticket yield.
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
                        {receipt.lineMgrMult > 1.001 && (
                          <div className="receipt-line">
                            <span>Assigned line manager</span>
                            <span className="mono">{receipt.lineMgrMult.toFixed(2)}×</span>
                          </div>
                        )}
                        {receipt.rapidMult > 1.001 && (
                          <div className="receipt-line">
                            <span>Express Routing R&amp;D</span>
                            <span className="mono">{receipt.rapidMult.toFixed(2)}×</span>
                          </div>
                        )}
                        {receipt.expressMult > 1.001 && (
                          <div className="receipt-line">
                            <span>Express Skip-Stop</span>
                            <span className="mono">{receipt.expressMult.toFixed(2)}×</span>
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
