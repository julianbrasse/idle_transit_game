import { useState } from 'react';
import {
  CRISIS_GRACE_SEC,
  GATEWAY_MAX_LEVEL,
  GATEWAY_UPGRADE_COSTS,
  MAX_STATION_LEVEL,
  getVariantById,
  roundNiceCost,
} from '../sim/catalog';
import { getCityDef } from '../sim/cities';
import {
  formatMoney,
  formatRate,
  getCityHiddenStats,
  getCityTransferLimit,
  getLineVehicleCap,
  getLinesServingStation,
  getStationInterchangeMult,
  getStationLevelUpgradeCost,
  getTopStationDestinations,
  getVehicleDeployCost,
  inferStationRole,
} from '../sim/engine';
import type { CityState, CompanyState, StationRole, StationState } from '../sim/types';
import {
  GatewayIcon,
  IconCheck,
  IconClose,
  IconGlobe,
  IconLock,
  IconMove,
  IconPlus,
  IconRename,
  IconTransfer,
  IconTrash,
  IconWarning,
} from './Icons';
import { Badge, Button, IconButton, StatBar, UpgradeRow } from './kit';

const STATION_ROLE_META: Record<
  StationRole,
  { label: string; tone: 'cyan' | 'emerald' | 'gold' | 'coral' | 'muted' }
> = {
  residential: { label: 'Residential', tone: 'emerald' },
  work: { label: 'Work', tone: 'cyan' },
  market: { label: 'Market', tone: 'gold' },
  historic: { label: 'Historic', tone: 'coral' },
  hub: { label: 'Central Hub', tone: 'cyan' },
  gateway: { label: 'Gateway', tone: 'gold' },
};

interface StationInspectorProps {
  company: CompanyState;
  city: CityState;
  station: StationState;
  onClose: () => void;
  onBoostPlatform: (stationId: string) => void;
  onEmergencyRelief: (stationId: string) => void;
  onMoveStation: (stationId: string) => void;
  onDeleteStation: (stationId: string) => void;
  onRenameStation: (stationId: string, name: string) => void;
  onToggleLineMembership: (lineId: string, stationId: string, add: boolean) => void;
  onDeployVehicleOnLine: (lineId: string, stationId: string) => void;
  onConnectNearest: (stationId: string) => void;
  onUpgradeGateway: () => void;
  onSelectStation?: (stationId: string) => void;
}

export function StationInspector({
  company,
  city,
  station,
  onClose,
  onBoostPlatform,
  onEmergencyRelief,
  onMoveStation,
  onDeleteStation,
  onRenameStation,
  onToggleLineMembership,
  onDeployVehicleOnLine,
  onConnectNearest,
  onUpgradeGateway,
  onSelectStation,
}: StationInspectorProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(station.name);

  const cityDef = getCityDef(city.cityId);
  const isGw = Boolean(station.isInternationalGateway);
  const gwLvl = city.gatewayLevel ?? 0;
  const gwMaxed = gwLvl >= GATEWAY_MAX_LEVEL;
  const gwCost = GATEWAY_UPGRADE_COSTS[gwLvl] ?? 150000;
  const transferLimit = getCityTransferLimit(city, company);
  const gwKindLabel =
    cityDef.gateway.kind === 'airport'
      ? 'International Airport'
      : cityDef.gateway.kind === 'cruise-port'
        ? 'Cruise Port Terminal'
        : cityDef.gateway.kind === 'highway-bridge'
          ? 'Highway Gate'
          : 'Euro-Rail Terminus';

  const fillPct = station.isHub
    ? Math.min(100, Math.round((city.hubQueue / Math.max(1, city.hubCapacity)) * 100))
    : Math.min(100, Math.round((station.queue / Math.max(1, station.capacity)) * 100));
  const stLvl = station.localBoostLevel ?? 0;
  const stMaxed = stLvl >= MAX_STATION_LEVEL;
  const boostCost = getStationLevelUpgradeCost(station);
  const servingLines = getLinesServingStation(city, station.id);
  const isInterchange = servingLines.length >= 2;
  const icMult = getStationInterchangeMult(city, station.id);
  const primaryLine = servingLines[0] ?? city.lines.find((l) => l.id === station.lineId) ?? city.lines[0];
  const primaryVar = primaryLine ? getVariantById(primaryLine.variantId) : null;
  const lineUnitCost = primaryLine && primaryVar ? getVehicleDeployCost(city, primaryLine, primaryVar) : 480;
  const lineUnitsCount = primaryLine
    ? city.vehicles.filter((v) => v.lineId === primaryLine.id).length
    : 0;
  const lineCap = primaryLine ? getLineVehicleCap(primaryLine, company, city) : 3;
  const lineAtCap = lineUnitsCount >= lineCap;
  const lineUpg = primaryLine?.upgrades;
  const lineUpgTotal = lineUpg ? lineUpg.capacity + (lineUpg.lanes ?? 0) + (lineUpg.depot ?? 0) : 0;
  const refund = roundNiceCost(Math.max(80, station.buildCostPaid * 0.5));
  const servingLabel =
    servingLines.length > 0 ? servingLines.map((l) => l.code).join(', ') : primaryLine?.code ?? '-';

  const handleSaveName = () => {
    const clean = draftName.trim();
    if (clean) onRenameStation(station.id, clean);
    setEditingName(false);
  };

  const hiddenStats = getCityHiddenStats(city, company);
  const catchmentM = Math.round(station.catchmentRadius || hiddenStats.baseCatchmentPx);
  const stationRole: StationRole = station.role ?? inferStationRole(cityDef, station);
  const roleMeta = STATION_ROLE_META[stationRole];
  const walkLinks = (station.pedestrianLinkIds ?? [])
    .map((id) => city.stations.find((s) => s.id === id))
    .filter((s): s is StationState => Boolean(s && s.id !== station.id));
  const topDestinations = getTopStationDestinations(city, station, 4);
  const rawTransferWait = station.transferWaitCount ?? 0;
  const showTransferWait = rawTransferWait >= 0.5;
  const transferWaitLabel = String(Math.max(1, Math.round(rawTransferWait)));

  return (
    <div className="inspector-card" id="station-inspector" role="dialog" aria-label={station.name}>
      <div className="inspector-head">
        <div style={{ minWidth: 0, flex: 1 }}>
          {editingName && !isGw ? (
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <input
                id="station-rename-input"
                type="text"
                className="inline-rename-input"
                value={draftName}
                maxLength={28}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                autoFocus
              />
              <button id="station-rename-save" type="button" className="seq-btn" onClick={handleSaveName} aria-label="Save station name">
                <IconCheck size={14} />
              </button>
            </div>
          ) : (
            <div className="inspector-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {isGw && (
                <GatewayIcon
                  kind={cityDef.gateway.kind}
                  size={15}
                  style={{ color: 'var(--signal-gold)', flexShrink: 0 }}
                />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {station.name}
              </span>
              {!isGw && (
                <button
                  id="station-rename-btn"
                  type="button"
                  className="inline-pencil-btn"
                  onClick={() => {
                    setDraftName(station.name);
                    setEditingName(true);
                  }}
                  aria-label="Rename station"
                >
                  <IconRename size={12} />
                </button>
              )}
            </div>
          )}
          <div className="inspector-sub">
            <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
            <span>
              {isGw
                ? `${gwKindLabel} · ${gwLvl === 0 ? 'Locked' : `Active Lv ${gwLvl}/${GATEWAY_MAX_LEVEL}`}`
                : station.isHub
                  ? `Lines ${servingLabel}`
                  : `${station.districtName} · ${isInterchange ? 'Interchange ' : 'Line '}${servingLabel}`}
            </span>
          </div>
        </div>
        <IconButton size="sm" onClick={onClose} aria-label="Close inspector">
          <IconClose size={15} />
        </IconButton>
      </div>

      {isGw && (
        <div className="gateway-panel" id="gateway-inspector-panel">
          <div className="gateway-panel-row">
            <Badge tone="gold">
              {gwLvl === 0 ? <IconLock size={12} /> : <IconGlobe size={12} />}{' '}
              {gwLvl === 0 ? 'MULTI-CITY LOCKED' : `GATEWAY LV ${gwLvl}/${GATEWAY_MAX_LEVEL}`}
            </Badge>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              Pop <strong>{Math.round(city.population ?? 120000).toLocaleString()}</strong> · Tourism <strong>{Math.round(city.tourismIndex ?? 25)}%</strong>
            </span>
          </div>
          <UpgradeRow
            id="gateway-upgrade-btn"
            title={gwLvl === 0 ? 'Commission Gateway' : 'Expand International Gateway'}
            level={gwLvl}
            maxLevel={GATEWAY_MAX_LEVEL}
            deltaText={
              gwMaxed
                ? `Max wire cap ${formatMoney(transferLimit)}`
                : `+15K Pop · +8% Tourism · Higher wire cap`
            }
            subtitle={
              gwLvl === 0
                ? 'Unlocks switching across all 5 built-in cities & custom maps.'
                : `Wire limit: ${formatMoney(transferLimit)} · Sent: ${formatMoney(city.transfersSentTotal ?? 0)}`
            }
            costText={formatMoney(gwCost)}
            canAfford={city.cash >= gwCost}
            maxed={gwMaxed}
            accentColor="var(--signal-gold)"
            onUpgrade={onUpgradeGateway}
          />
        </div>
      )}

      <div className="inspector-metrics">
        <span>
          Load:{' '}
          <strong
            style={{
              color:
                fillPct >= 95
                  ? 'var(--signal-crimson)'
                  : fillPct >= 75
                    ? 'var(--signal-amber)'
                    : 'var(--signal-cyan)',
            }}
          >
            {station.isHub
              ? `${Math.round(city.hubQueue)}/${city.hubCapacity}`
              : `${Math.round(station.queue)}/${station.capacity}`}{' '}
            ({fillPct}%)
          </strong>
        </span>
        {!station.isHub && (
          <span>
            Demand: <strong>{station.effectiveDemandPerMin}/m</strong>
          </span>
        )}
        <span>
          Catchment: <strong>~{catchmentM}m</strong>
        </span>
        <span>
          Boarding: <strong>{hiddenStats.boardingRatePerSec}/s</strong>
        </span>
        {icMult > 1.0 && (
          <Badge tone="emerald">
            Transfer +{Math.round((icMult - 1) * 100)}%
          </Badge>
        )}
        {primaryLine && (
          <span>
            {primaryLine.code}: <strong>{lineUnitsCount}/{lineCap} units</strong>
            {lineUpgTotal > 0 ? ` · +${lineUpgTotal} upg` : ''}
          </span>
        )}
        {station.alertLevel === 'critical' && (
          <span style={{ color: 'var(--signal-coral)' }}>
            Crisis in {Math.max(0, Math.ceil(CRISIS_GRACE_SEC - station.crisisTimer))}s
          </span>
        )}
        {station.crisisActive && (
          <span style={{ color: 'var(--signal-crimson)', fontWeight: 800 }}>
            Fine {formatRate(-station.finePerSec)}
          </span>
        )}
      </div>

      {walkLinks.length > 0 && (
        <div className="inspector-walk-links" aria-label="Pedestrian transfer walkways">
          {walkLinks.map((linked) => (
            <button
              key={linked.id}
              id={`station-walk-link-${linked.id}`}
              type="button"
              className="walk-link-chip"
              disabled={!onSelectStation}
              onClick={() => onSelectStation?.(linked.id)}
              title={`Jump to ${linked.name} via automatic pedestrian walkway`}
            >
              <IconTransfer size={11} />
              <span>Walk link: {linked.name}</span>
            </button>
          ))}
        </div>
      )}

      {(topDestinations.length > 0 || showTransferWait) && (
        <div className="inspector-od-section" id="station-od-section">
          <div className="inspector-od-head">
            <span className="section-label" style={{ fontSize: 11 }}>
              Top Destinations
            </span>
            {showTransferWait && (
              <Badge tone="gold">Transfers waiting: {transferWaitLabel}</Badge>
            )}
          </div>
          {topDestinations.length > 0 && (
            <div className="od-dest-list">
              {topDestinations.map((dest) => (
                <div key={dest.destId} className="od-dest-row">
                  <div className="od-dest-meta">
                    <button
                      type="button"
                      className="od-dest-name"
                      disabled={!onSelectStation}
                      onClick={() => onSelectStation?.(dest.destId)}
                      title={`Inspect ${dest.destName}`}
                    >
                      {dest.destName}
                    </button>
                    <span className="od-dest-stats mono">
                      {dest.sharePct}% · {Math.max(1, Math.round(dest.count))}
                    </span>
                  </div>
                  <StatBar pct={dest.sharePct} color="var(--signal-cyan)" height={4} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!station.isHub && !isGw && servingLines.length === 0 && (
        <div className="orphan-warning-box" id="orphan-station-warning">
          <span>Unserved station — earning reduced demand until linked.</span>
          <Button
            id="connect-nearest-line-btn"
            variant="accent"
            size="sm"
            onClick={() => onConnectNearest(station.id)}
          >
            Connect Nearest
          </Button>
        </div>
      )}

      {/* Multi-line membership toggles */}
      <div className="inspector-lines-row" aria-label="Lines serving this station">
        <span className="section-label" style={{ fontSize: 11, marginRight: 2 }}>
          Lines
        </span>
        {city.lines
          .filter((ln) => (station.isDock ? ln.mode === 'ferry' : ln.mode !== 'ferry'))
          .map((ln) => {
            const isMember = ln.stopIds.includes(station.id);
            const canRemove = !isMember || ln.stopIds.length > 2;
            return (
              <button
                key={ln.id}
                id={`station-line-toggle-${ln.code}`}
                type="button"
                className={`line-toggle-chip ${isMember ? 'active' : ''}`}
                style={
                  isMember
                    ? { borderColor: ln.color, background: `${ln.color}26`, color: 'var(--text-primary)' }
                    : undefined
                }
                disabled={isMember && !canRemove}
                onClick={() => onToggleLineMembership(ln.id, station.id, !isMember)}
                title={
                  isMember
                    ? canRemove
                      ? `Remove ${station.name} from ${ln.code}`
                      : `${ln.code} needs at least 2 stops`
                    : `Add ${station.name} to ${ln.code}`
                }
              >
                <span className="line-toggle-dot" style={{ background: ln.color }} />
                {isMember ? <IconCheck size={12} strokeWidth={2.6} /> : <IconPlus size={12} strokeWidth={2.6} />}
                {ln.code}
              </button>
            );
          })}
      </div>

      {!station.isHub && !isGw && (
        <UpgradeRow
          id="inspector-station-level-row"
          title="Station Level"
          level={stLvl}
          maxLevel={MAX_STATION_LEVEL}
          deltaText={
            stMaxed
              ? isInterchange
                ? `Max · Transfer +${Math.round((icMult - 1) * 100)}%`
                : 'Max Capacity'
              : isInterchange
                ? '+16 Cap · +12% Transfer'
                : '+16 Cap'
          }
          subtitle={
            isInterchange
              ? 'Higher Station Level raises platform capacity and interchange transfer fare bonus.'
              : 'Connect 2+ lines to also earn +12% transfer fare bonus per Station Level.'
          }
          costText={formatMoney(boostCost)}
          canAfford={city.cash >= boostCost}
          maxed={stMaxed}
          accentColor="var(--signal-cyan)"
          onUpgrade={() => onBoostPlatform(station.id)}
        />
      )}

      <div className="inspector-actions">
        {primaryLine && (
          <Button
            id="inspector-deploy-unit-btn"
            variant="primary"
            size="sm"
            icon={<IconPlus size={14} />}
            disabled={lineAtCap || city.cash < lineUnitCost}
            onClick={() => onDeployVehicleOnLine(primaryLine.id, station.id)}
            title={lineAtCap ? `${primaryLine.code} at cap (${lineUnitsCount}/${lineCap}). Upgrade Depot.` : undefined}
          >
            {lineAtCap ? `Full (${lineUnitsCount}/${lineCap})` : `Unit (${formatMoney(lineUnitCost)})`}
          </Button>
        )}

        {!station.isHub && !isGw && (
          <>
            <Button
              id="inspector-move-btn"
              variant="surface"
              size="sm"
              icon={<IconMove size={13} />}
              onClick={() => onMoveStation(station.id)}
            >
              Move
            </Button>

            {!confirmDelete ? (
              <Button
                id="inspector-delete-btn"
                variant="surface"
                size="sm"
                icon={<IconTrash size={13} />}
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </Button>
            ) : (
              <Button
                id="inspector-confirm-delete-btn"
                variant="danger"
                size="sm"
                onClick={() => onDeleteStation(station.id)}
              >
                Confirm (+{formatMoney(refund)})
              </Button>
            )}

            {(station.crisisActive || station.alertLevel === 'critical' || fillPct >= 75) && (
              <Button
                variant="danger"
                size="sm"
                icon={<IconWarning size={13} />}
                onClick={() => onEmergencyRelief(station.id)}
              >
                Free Relief
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
