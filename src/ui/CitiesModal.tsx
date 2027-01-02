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
import { Badge, Modal } from './kit';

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
  const [confirmResetCityId, setConfirmResetCityId] = useState<CityId | null>(null);

  return (
    <Modal
      id="cities-modal"
      title="Worlds & Multi-City Network"
      icon={<IconGlobe size={18} />}
      onClose={onClose}
      closeLabel="Close Worlds"
    >
          {!switchingUnlocked && (
            <div className="gateway-banner" id="cities-gateway-lock-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 900, fontSize: 13, color: 'var(--signal-gold)' }}>
                <IconLock size={15} />
                International Travel Locked
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Commission <strong>{activeDef.gateway.name}</strong> (Lv 1) in {activeDef.name} to unlock switching across all {allCities.length} cities, boost tourism fares, and wire funds.
              </div>
              <button
                id="focus-gateway-btn"
                type="button"
                className="btn-amber btn-sm"
                onClick={onFocusGateway}
              >
                <GatewayIcon kind={activeDef.gateway.kind} size={14} />
                Go to {activeDef.gateway.name}
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <a
              id="cities-map-studio-link"
              className="btn-primary btn-sm"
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
              <button
                id="cities-import-map-btn"
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => mapInputRef.current?.click()}
              >
                <IconUpload size={13} />
                Import Map (.json)
              </button>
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
              <div
                key={def.id}
                className="panel-block"
                style={{
                  padding: 10,
                  borderColor: isActive ? 'var(--signal-cyan)' : undefined,
                }}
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
                  <button
                    id={`switch-city-${def.id}`}
                    type="button"
                    className={isActive || !switchingUnlocked ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}
                    style={{ flex: 1 }}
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
                  </button>

                  {!isActive && switchingUnlocked && (
                    <button
                      id={`wire-city-${def.id}`}
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={!canWire}
                      onClick={() => onSendTransfer(state.activeCityId, def.id, wireChunk)}
                      title={`Remaining wire cap from ${activeDef.name}: ${formatMoney(remainingWire)}`}
                    >
                      <IconTransfer size={13} />
                      {remainingWire > 0
                        ? `Wire ${formatMoney(wireChunk)} (${formatMoney(remainingWire)} left)`
                        : 'Wire Cap Reached'}
                    </button>
                  )}

                  {onResetCity && c.founded && (
                    confirmResetCityId === def.id ? (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          id={`confirm-reset-city-${def.id}`}
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => {
                            onResetCity(def.id);
                            setConfirmResetCityId(null);
                          }}
                          title="Wipes only this city to blank; keeps Research, Blueprints, modes, vehicles, Achievements, Prestige & other cities"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => setConfirmResetCityId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        id={`reset-city-${def.id}`}
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setConfirmResetCityId(def.id)}
                        title="Resets only this city to blank; keeps Research, Blueprints, modes, vehicles, Achievements, Prestige & other cities"
                      >
                        Reset City
                      </button>
                    )
                  )}
                </div>
                {confirmResetCityId === def.id && (
                  <div style={{ fontSize: 11, color: 'var(--signal-amber)' }}>
                    Resets only {def.name} to a blank city. Keeps Research, Blueprints, modes, vehicles, Achievements, Prestige &amp; other cities.
                  </div>
                )}
              </div>
            );
          })}
    </Modal>
  );
}
