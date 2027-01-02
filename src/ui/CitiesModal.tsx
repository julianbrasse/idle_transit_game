import { useRef, useState } from 'react';
import { CITY_MASTERY_PERKS } from '../sim/catalog';
import { getAllCities, getCityDef } from '../sim/cities';
import {
  formatMoney,
  formatRate,
  getCityTransferLimit,
  isCitySwitchingUnlocked,
} from '../sim/engine';
import type { CityId, GameState } from '../sim/types';
import { CityMapPreview } from './CityMapPreview';
import { GatewayIcon, IconGlobe, IconLock, IconTransfer, IconUpload } from './Icons';
import { Badge, Button, Card, ConfirmButton, Modal, SectionHeader } from './kit';

interface CitiesModalProps {
  state: GameState;
  onClose: () => void;
  onSwitchCity: (cityId: CityId) => void;
  onSendTransfer: (fromId: CityId, toId: CityId, amount: number) => void;
  onFocusGateway: () => void;
  onImportCustomMap?: (rawJson: string) => { ok: boolean; message: string };
  onResetCity?: (cityId: CityId) => void;
}

export function CitiesModal({
  state,
  onClose,
  onSwitchCity,
  onSendTransfer,
  onFocusGateway,
  onImportCustomMap,
  onResetCity,
}: CitiesModalProps) {
  const activeCity = state.cities[state.activeCityId];
  const activeDef = getCityDef(state.activeCityId);
  const switchingUnlocked = isCitySwitchingUnlocked(state);
  const company = state.company;
  const allCities = getAllCities();
  const mapInputRef = useRef<HTMLInputElement | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  return (
    <Modal
      id="cities-modal"
      title="Worlds & Multi-City Network"
      icon={<IconGlobe size={18} />}
      onClose={onClose}
      closeLabel="Close Worlds"
    >
          {!switchingUnlocked && (
            <Card tone="gold" className="gateway-banner" id="cities-gateway-lock-banner">
              <SectionHeader
                title="International Travel Locked"
                icon={<IconLock size={15} />}
              />
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Commission <strong>{activeDef.gateway.name}</strong> (Lv 1) in {activeDef.name} to unlock switching across all {allCities.length} cities, boost tourism fares, and wire funds.
              </div>
              <Button
                id="focus-gateway-btn"
                variant="accent"
                size="sm"
                icon={<GatewayIcon kind={activeDef.gateway.kind} size={14} />}
                onClick={onFocusGateway}
              >
                Go to {activeDef.gateway.name}
              </Button>
            </Card>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <a
              id="cities-map-studio-link"
              className="it-btn it-btn--primary it-btn--sm"
              style={{ textDecoration: 'none' }}
              href="./map-builder.html"
            >
              Open Map Studio
            </a>
            <input
              ref={mapInputRef}
              id="cities-import-map-input"
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file || !onImportCustomMap) return;
                try {
                  const res = onImportCustomMap(await file.text());
                  setImportMsg(res.message);
                } catch {
                  setImportMsg(`Failed to read ${file.name}`);
                }
              }}
            />
            {onImportCustomMap && (
              <Button
                id="cities-import-map-btn"
                variant="surface"
                size="sm"
                icon={<IconUpload size={13} />}
                onClick={() => mapInputRef.current?.click()}
              >
                Import Map (.json)
              </Button>
            )}
            {importMsg && (
              <span style={{ fontSize: 11.5, color: 'var(--signal-cyan)' }}>{importMsg}</span>
            )}
          </div>

          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Operating Cash, Fleet, Stations, Population, and Tourism stay per-city and never wipe on switch. Inactive cities run safely in the background with zero losses.
          </div>

          {allCities.map((def) => {
            const c = state.cities[def.id];
            if (!c) return null;
            const isActive = def.id === state.activeCityId;
            const gwLvl = c.gatewayLevel ?? 0;
            const transferCap = Math.max(
              getCityTransferLimit(activeCity, company),
              getCityTransferLimit(c, company)
            );
            const remainingWire = Math.max(0, transferCap - (activeCity.transfersSentTotal ?? 0));
            const wireChunk = Math.min(1500, remainingWire);
            const canWire = !isActive && switchingUnlocked && wireChunk > 0 && activeCity.cash >= wireChunk;
            const masteryPerk = CITY_MASTERY_PERKS.find((p) => p.cityId === def.id);
            const masteryUnlocked = Boolean(
              masteryPerk && (company?.unlockedMasteryCityIds ?? []).includes(def.id)
            );

            return (
              <Card
                key={def.id}
                tone={isActive ? 'highlight' : 'default'}
              >
                <div className="city-modal-preview">
                  <CityMapPreview
                    cityId={def.id}
                    city={c}
                    theme={company?.theme ?? 'dark'}
                    className="city-modal-minimap"
                    compact
                  />
                  <span className="city-modal-tier mono">
                    {(company?.prestigeCount ?? 0) > 0 ? `P${company?.prestigeCount}` : 'P0'}
                  </span>
                  <span
                    className="city-modal-gw mono"
                    style={{
                      color: gwLvl >= 1 ? '#34D399' : '#FBBF24',
                      borderColor: gwLvl >= 1 ? 'rgba(52,211,153,0.45)' : 'rgba(251,191,36,0.45)',
                    }}
                  >
                    {gwLvl >= 1 ? <IconGlobe size={10} /> : <IconLock size={10} />}
                    {gwLvl >= 1 ? `GW L${gwLvl}` : 'GW LOCKED'}
                  </span>
                </div>

                <div className="panel-row" style={{ marginTop: 4 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{def.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {def.regionLabel}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontWeight: 800, color: c.cash < 0 ? 'var(--signal-crimson)' : 'var(--text-primary)' }}>
                      {formatMoney(c.cash)}
                    </div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--signal-emerald)' }}>
                      {c.founded ? formatRate(c.telemetry.netCashPerSec) : 'Not launched'}
                    </div>
                  </div>
                </div>

                <div className="panel-row" style={{ fontSize: 11, flexWrap: 'wrap', gap: 6 }}>
                  <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                    Pop <strong>{Math.round(c.population ?? 120000).toLocaleString()}</strong> · Tourism <strong>{Math.round(c.tourismIndex ?? 25)}%</strong>
                  </span>
                  <span className="mono" style={{ color: 'var(--text-muted)' }}>
                    {c.stations.length} stops · {c.vehicles.length} units · Happiness <strong style={{ color: c.morale < 50 ? 'var(--signal-crimson)' : 'var(--signal-emerald)' }}>{Math.round(c.morale)}%</strong>
                  </span>
                </div>

                {masteryPerk && (
                  <div
                    className="panel-row"
                    style={{
                      fontSize: 11.5,
                      padding: '6px 8px',
                      borderRadius: 8,
                      background: 'var(--surface-well)',
                      border: `1px solid ${masteryUnlocked ? 'var(--signal-emerald)' : 'var(--border-steel)'}`,
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ color: masteryUnlocked ? 'var(--signal-emerald)' : 'var(--text-primary)' }}>
                        {masteryPerk.title}
                      </strong>
                      <span style={{ color: 'var(--text-secondary)' }}> · {masteryPerk.effectLabel}</span>
                    </div>
                    {masteryUnlocked ? (
                      <Badge tone="emerald">Unlocked</Badge>
                    ) : (
                      <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        GW Lv 1 + 75% OD Connected
                      </span>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Button
                    id={`switch-city-${def.id}`}
                    variant={isActive || !switchingUnlocked ? 'surface' : 'primary'}
                    size="sm"
                    fullWidth
                    disabled={isActive || !switchingUnlocked}
                    onClick={() => onSwitchCity(def.id)}
                  >
                    {isActive
                      ? 'Active City'
                      : !switchingUnlocked
                        ? 'Gateway Locked'
                        : c.founded
                          ? `Switch to ${def.name}`
                          : `Launch ${def.name}`}
                  </Button>

                  {!isActive && switchingUnlocked && (
                    <Button
                      id={`wire-city-${def.id}`}
                      variant="surface"
                      size="sm"
                      icon={<IconTransfer size={13} />}
                      disabled={!canWire}
                      onClick={() => onSendTransfer(state.activeCityId, def.id, wireChunk)}
                      title={`Remaining wire cap from ${activeDef.name}: ${formatMoney(remainingWire)}`}
                    >
                      {remainingWire > 0
                        ? `Wire ${formatMoney(wireChunk)} (${formatMoney(remainingWire)} left)`
                        : 'Wire Cap Reached'}
                    </Button>
                  )}

                  {onResetCity && c.founded && (
                    <ConfirmButton
                      id={`reset-city-${def.id}`}
                      confirmId={`confirm-reset-city-${def.id}`}
                      label="Reset City"
                      confirmLabel="Confirm Reset"
                      variant="surface"
                      size="sm"
                      onConfirm={() => onResetCity(def.id)}
                    />
                  )}
                </div>
              </Card>
            );
          })}
    </Modal>
  );
}
