import { useState } from 'react';
import {
  DEPOT_AUTO_REPAIR_SEC,
  DEPOT_BAY_CAPACITY,
  DEPOT_TRACK_AUTO_MAINT_LEVEL,
  GATEWAY_MAX_LEVEL,
  GATEWAY_TRANSFER_LIMITS,
  GATEWAY_UPGRADE_COSTS,
  LANE_TIER_META,
  MAX_DEPOT_LEVEL,
  MAX_STATION_LEVEL,
  MODE_DEPOT_META,
  roundNiceCost,
} from '../sim/catalog';
import { getCityDef } from '../sim/cities';
import { getMasterplanBonus, getScaledCost } from '../sim/economy';
import {
  formatMoney,
  getCityDepotCapacity,
  getCityPriorityLaneCost,
  getDepotUpgradeCost,
  getLinesServingStation,
  getStationLevelUpgradeCost,
  getUpgradeCost,
} from '../sim/engine';
import { isDistrictUnlockable } from '../sim/placement';
import type { BottleneckStage, CityState, CompanyState, DistrictDef, Vec2 } from '../sim/types';
import { GatewayIcon, IconCity, IconLock, IconPlus, IconRecenter, ModeIcon } from './Icons';
import { Badge, Button, Card, Modal, SegmentedTabs, StatBar, UpgradeRow } from './kit';

export type CityHubTab = 'infra' | 'districts' | 'assets';

interface CityHubModalProps {
  company: CompanyState;
  city: CityState;
  initialTab?: CityHubTab;
  onClose: () => void;
  onUpgradePriorityLanes: () => void;
  onUpgradeGateway: () => void;
  onFocusGateway: () => void;
  onUpgradeStage: (stage: BottleneckStage) => void;
  onUnlockDistrict: (districtId: string) => void;
  onFocusDistrict: (pos: Vec2, districtId: string) => void;
  onUpgradeDepot: (depotId: string) => void;
  onFocusDepot: (depotId: string) => void;
  onStartBuildDepot: () => void;
  onUpgradeStation: (stationId: string) => void;
  onFocusStation: (stationId: string) => void;
}

const RESTRICTION_BADGE_MAP: Record<
  NonNullable<DistrictDef['modeRestriction']>,
  { label: string; tone: 'coral' | 'gold' | 'cyan' }
> = {
  'car-free': { label: 'Car-Free · No Bus', tone: 'coral' },
  'alpine-steep': { label: 'Alpine · No Tram', tone: 'gold' },
  'no-metro': { label: 'Waterfront Silt · No Metro', tone: 'cyan' },
  'no-elevated': { label: 'Height Limit · No Elev', tone: 'gold' },
};

const KIND_LABELS: Record<DistrictDef['kind'], string> = {
  core: 'Core',
  market: 'Market',
  industrial: 'Industrial',
  residential: 'Residential',
  campus: 'Campus',
  historic: 'Historic',
};

export function CityHubModal({
  company,
  city,
  initialTab = 'infra',
  onClose,
  onUpgradePriorityLanes,
  onUpgradeGateway,
  onFocusGateway,
  onUpgradeStage,
  onUnlockDistrict,
  onFocusDistrict,
  onUpgradeDepot,
  onFocusDepot,
  onStartBuildDepot,
  onUpgradeStation,
  onFocusStation,
}: CityHubModalProps) {
  const [tab, setTab] = useState<CityHubTab>(initialTab);
  const cityDef = getCityDef(city.cityId);
  const unlimited = Boolean(company.ruleModifiers?.unlimitedCash);
  const canAfford = (cost: number) => unlimited || city.cash >= cost;

  // Priority Lanes (Lv 0-3)
  const laneLevel = city.sharedLaneLevel ?? 0;
  const hasTier3Research = (company.masterplanRanks?.['dedicated-lanes'] ?? 0) >= 1;
  const curLaneTier = LANE_TIER_META[Math.min(3, laneLevel)];
  const nextLaneTier = LANE_TIER_META[Math.min(3, laneLevel + 1)];
  const laneCost = getCityPriorityLaneCost(city, company);
  const laneMaxed = laneLevel >= 3;
  const laneLockedText = laneLevel === 2 && !hasTier3Research ? 'Research Req.' : undefined;

  // International Gateway (Lv 0-5)
  const gwLvl = Math.min(GATEWAY_MAX_LEVEL, Math.max(0, city.gatewayLevel ?? 0));
  const gwMaxed = gwLvl >= GATEWAY_MAX_LEVEL;
  const gwCost = gwMaxed
    ? 0
    : getScaledCost(GATEWAY_UPGRADE_COSTS[gwLvl] ?? 150000, company);
  const wireMult = getMasterplanBonus(company, 'treasury-clearing', 0.5);
  const curWireCap = roundNiceCost((GATEWAY_TRANSFER_LIMITS[gwLvl] ?? 0) * wireMult);
  const nextWireCap = gwMaxed
    ? curWireCap
    : roundNiceCost((GATEWAY_TRANSFER_LIMITS[gwLvl + 1] ?? 250000) * wireMult);
  const curTourism = Math.round(city.tourismIndex ?? 25);
  const nextTourism = Math.min(100, curTourism + 8);
  const curPop = Math.round(city.population ?? 120000);
  const nextPop = curPop + 15000;

  // Core City Operations
  const curCapPct = Math.round((city.concourseLevel - 1) * 25);
  const nextCapPct = Math.round(city.concourseLevel * 25);
  const concourseCost = getScaledCost(getUpgradeCost('concourse', city.concourseLevel), company);

  const curSpdMult = Math.pow(1.15, city.fleetLevel - 1).toFixed(2);
  const nextSpdMult = Math.pow(1.15, city.fleetLevel).toFixed(2);
  const curDwellCut = Math.min(40, (city.fleetLevel - 1) * 5);
  const nextDwellCut = Math.min(40, city.fleetLevel * 5);
  const fleetCost = getScaledCost(getUpgradeCost('fleet', city.fleetLevel), company);

  const curHubPct = Math.round((city.hubLevel - 1) * 25);
  const nextHubPct = Math.round(city.hubLevel * 25);
  const curXferBonus = (city.hubLevel - 1) * 5;
  const nextXferBonus = city.hubLevel * 5;
  const hubCost = getScaledCost(getUpgradeCost('hub', city.hubLevel), company);

  // Districts sorted: Unlocked -> Ready-to-Charter (adjacent) -> Locked
  const unlockedSet = new Set(city.unlockedDistrictIds ?? []);
  const totalDemandWeight = Math.max(
    0.01,
    cityDef.districts.reduce((s, d) => s + d.demandDensity, 0)
  );
  const sortedDistricts = [...cityDef.districts]
    .map((d) => {
      const unlocked = unlockedSet.has(d.id);
      const adjacentOk = unlocked ? false : isDistrictUnlockable(cityDef, city, d.id).ok;
      const cost = getScaledCost(d.unlockCost, company);
      const group = unlocked ? 0 : adjacentOk ? 1 : 2;
      return { def: d, unlocked, adjacentOk, cost, group };
    })
    .sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      if (a.cost !== b.cost) return a.cost - b.cost;
      return a.def.name.localeCompare(b.def.name);
    });

  const unlockedCount = sortedDistricts.filter((x) => x.unlocked).length;
  const readyDistrictCount = sortedDistricts.filter((x) => x.adjacentOk && canAfford(x.cost)).length;

  // Assets: Depots & Stations
  const depots = city.depots ?? [];
  const cityBayCap = getCityDepotCapacity(city, company);
  const platformCapMult = getMasterplanBonus(company, 'platform-cap', 0.2);
  const concourseMult = 1 + (city.concourseLevel - 1) * 0.25;
  const capPerStationLv = Math.max(16, Math.round(16 * concourseMult * platformCapMult));

  const sortedStations = [...city.stations].sort((a, b) => {
    if (a.isHub !== b.isHub) return a.isHub ? -1 : 1;
    if (Boolean(a.isInternationalGateway) !== Boolean(b.isInternationalGateway)) {
      return a.isInternationalGateway ? -1 : 1;
    }
    const aFill = a.queue / Math.max(1, a.capacity);
    const bFill = b.queue / Math.max(1, b.capacity);
    if (Math.abs(bFill - aFill) > 0.005) return bFill - aFill;
    return a.name.localeCompare(b.name);
  });

  const infraAffordableCount =
    (!laneMaxed && !laneLockedText && canAfford(laneCost) ? 1 : 0) +
    (!gwMaxed && canAfford(gwCost) ? 1 : 0);

  return (
    <Modal
      id="city-hub-modal"
      title={`${cityDef.name} Hub`}
      icon={<IconCity size={18} />}
      onClose={onClose}
      closeLabel="Close City Hub"
    >
      <SegmentedTabs<CityHubTab>
        idPrefix="city-hub-tab"
        value={tab}
        onChange={setTab}
        options={[
          {
            id: 'infra',
            label: 'Infrastructure',
            badge: infraAffordableCount > 0 ? infraAffordableCount : undefined,
          },
          {
            id: 'districts',
            label: 'Districts',
            badge: readyDistrictCount > 0 ? readyDistrictCount : `${unlockedCount}/${cityDef.districts.length}`,
          },
          {
            id: 'assets',
            label: 'Stations & Depots',
            badge: city.stations.length + depots.length,
          },
        ]}
      />

      {tab === 'infra' && (
        <div className="city-hub-section">
          <Card>
            <div className="panel-row">
              <span className="section-label">City-Wide Transitway</span>
              <Badge tone={laneMaxed ? 'emerald' : 'cyan'}>Bus &amp; Tram</Badge>
            </div>
            <UpgradeRow
              id="city-hub-priority-lanes"
              title="Surface Priority Lanes"
              level={laneLevel}
              maxLevel={3}
              deltaText={
                laneMaxed
                  ? `${curLaneTier.shortName} · -100% traffic delay`
                  : `${curLaneTier.shortName} (-${Math.round(curLaneTier.delayReduction * 100)}%) → ${nextLaneTier.shortName} (-${Math.round(nextLaneTier.delayReduction * 100)}%)`
              }
              subtitle={
                laneMaxed
                  ? curLaneTier.description
                  : nextLaneTier.requiresResearch && !hasTier3Research
                    ? 'Requires Traffic Signals & Calming (Rank 1) in Research to unlock Tier 3 Separated Transitway.'
                    : nextLaneTier.description
              }
              costText={!laneMaxed ? formatMoney(laneCost) : undefined}
              canAfford={!laneMaxed && canAfford(laneCost)}
              maxed={laneMaxed}
              lockedText={laneLockedText}
              onUpgrade={onUpgradePriorityLanes}
            />
          </Card>

          <Card>
            <div className="panel-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <GatewayIcon kind={cityDef.gateway.kind} size={14} />
                <span className="section-label">{cityDef.gateway.name}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Badge tone={gwLvl >= 1 ? 'emerald' : 'gold'}>
                  {gwLvl >= 1 ? `Active · Lv ${gwLvl}` : 'Locked'}
                </Badge>
                <Button
                  id="city-hub-gateway-locate"
                  size="sm"
                  variant="surface"
                  icon={<IconRecenter size={12} />}
                  onClick={() => {
                    onClose();
                    onFocusGateway();
                  }}
                >
                  Locate
                </Button>
              </div>
            </div>
            <UpgradeRow
              id="city-hub-gateway"
              title="International Gateway"
              level={gwLvl}
              maxLevel={GATEWAY_MAX_LEVEL}
              deltaText={
                gwMaxed
                  ? `Tourism ${curTourism}% · Pop ${Math.round(curPop / 1000)}K · Wire ${formatMoney(curWireCap)}`
                  : `Tourism ${curTourism}%→${nextTourism}% · Pop ${Math.round(curPop / 1000)}K→${Math.round(nextPop / 1000)}K · Wire ${formatMoney(curWireCap)}→${formatMoney(nextWireCap)}`
              }
              subtitle={
                gwLvl === 0
                  ? 'Commission Lv 1 to unlock Worlds multi-city switching, inter-city transfers, and bonus tourism demand.'
                  : gwMaxed
                    ? 'Maximum international capacity commissioned.'
                    : `Next: +8% Tourism, +15,000 Population, and higher inter-city wire cap.`
              }
              costText={!gwMaxed ? formatMoney(gwCost) : undefined}
              canAfford={!gwMaxed && canAfford(gwCost)}
              maxed={gwMaxed}
              accentColor="var(--signal-gold)"
              onUpgrade={onUpgradeGateway}
            />
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Core City Operations</span>
              <Badge tone="cyan">3-Stage Pipeline</Badge>
            </div>
            <div className="city-hub-list">
              <UpgradeRow
                id="city-hub-stage-concourse"
                title="Platforms"
                subtitle="Station queue capacity & base fare yield across the city."
                level={city.concourseLevel}
                deltaText={`+${curCapPct}% → +${nextCapPct}% cap · +10% fare/lv`}
                costText={formatMoney(concourseCost)}
                canAfford={canAfford(concourseCost)}
                onUpgrade={() => onUpgradeStage('concourse')}
              />
              <UpgradeRow
                id="city-hub-stage-fleet"
                title="Fleet Speed"
                subtitle="Compounding vehicle speed and shorter stop dwell time."
                level={city.fleetLevel}
                deltaText={`+15% speed (${curSpdMult}× → ${nextSpdMult}×) · -5% dwell (${curDwellCut}% → ${nextDwellCut}%)`}
                costText={formatMoney(fleetCost)}
                canAfford={canAfford(fleetCost)}
                onUpgrade={() => onUpgradeStage('fleet')}
              />
              <UpgradeRow
                id="city-hub-stage-hub"
                title="Hub Clearing"
                subtitle="Central Hub gate throughput and multi-line transfer bonus."
                level={city.hubLevel}
                deltaText={`+${curHubPct}% → +${nextHubPct}% clear · +5% xfer (${curXferBonus}% → ${nextXferBonus}%)`}
                costText={formatMoney(hubCost)}
                canAfford={canAfford(hubCost)}
                onUpgrade={() => onUpgradeStage('hub')}
              />
            </div>
          </Card>
        </div>
      )}

      {tab === 'districts' && (
        <div className="city-hub-section">
          <div className="panel-row">
            <span className="section-label">District Charters</span>
            <Badge tone={unlockedCount === cityDef.districts.length ? 'emerald' : 'gold'}>
              {unlockedCount}/{cityDef.districts.length} Unlocked
            </Badge>
          </div>
          <div className="city-hub-list">
            {sortedDistricts.map(({ def: d, unlocked, adjacentOk, cost }) => {
              const restriction = d.modeRestriction
                ? RESTRICTION_BADGE_MAP[d.modeRestriction]
                : null;
              const sharePct = Math.round((d.demandDensity / totalDemandWeight) * 100);
              return (
                <Card
                  key={d.id}
                  id={`city-hub-district-${d.id}`}
                  tone={unlocked ? 'emerald' : adjacentOk ? 'highlight' : 'default'}
                >
                  <div className="city-hub-row-head">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="city-hub-row-title">
                        {!unlocked && <IconLock size={12} style={{ color: adjacentOk ? 'var(--signal-gold)' : 'var(--text-muted)', flexShrink: 0 }} />}
                        <span>{d.name}</span>
                        <Badge tone="muted">{KIND_LABELS[d.kind]}</Badge>
                        {unlocked && <Badge tone="emerald">Open</Badge>}
                        {!unlocked && adjacentOk && <Badge tone="gold">Ready</Badge>}
                      </div>
                      <div className="city-hub-badges">
                        <Badge tone="cyan">Demand {d.demandDensity.toFixed(2)}× · {sharePct}% share</Badge>
                        {restriction && (
                          <Badge tone={restriction.tone}>{restriction.label}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="city-hub-row-actions">
                      <Button
                        id={`city-hub-pan-district-${d.id}`}
                        size="sm"
                        variant="surface"
                        icon={<IconRecenter size={12} />}
                        onClick={() => {
                          onClose();
                          onFocusDistrict(d.labelPos, d.id);
                        }}
                      >
                        Pan
                      </Button>
                      {!unlocked && (
                        <Button
                          id={`city-hub-unlock-district-${d.id}`}
                          size="sm"
                          variant={adjacentOk && canAfford(cost) ? 'accent' : 'surface'}
                          disabled={!adjacentOk || !canAfford(cost)}
                          onClick={() => onUnlockDistrict(d.id)}
                        >
                          {adjacentOk ? `Unlock ${formatMoney(cost)}` : 'Unlock adjacent first'}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'assets' && (
        <div className="city-hub-section">
          <Card>
            <div className="panel-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span className="section-label">Depots</span>
                <Badge tone={city.vehicles.length >= cityBayCap ? 'coral' : 'emerald'}>
                  {city.vehicles.length} / {cityBayCap} bays
                </Badge>
              </div>
              <Button
                id="city-hub-build-depot-btn"
                size="sm"
                variant="primary"
                icon={<IconPlus size={12} />}
                onClick={() => {
                  onClose();
                  onStartBuildDepot();
                }}
              >
                Build Depot
              </Button>
            </div>
            {depots.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                No depots built yet. Place a roadside or shoreline depot to add bay capacity, auto-repair (Lv 2+), and track maintenance (Lv 3+).
              </div>
            ) : (
              <div className="city-hub-list">
                {depots.map((dp) => {
                  const mode = dp.mode ?? 'bus';
                  const meta = MODE_DEPOT_META[mode];
                  const isMax = dp.level >= MAX_DEPOT_LEVEL;
                  const upgCost = isMax ? 0 : getScaledCost(getDepotUpgradeCost(dp.level), company);
                  const curBays = DEPOT_BAY_CAPACITY[dp.level] ?? 4;
                  const nextBays = DEPOT_BAY_CAPACITY[Math.min(MAX_DEPOT_LEVEL, dp.level + 1)] ?? curBays;
                  const curRepair = DEPOT_AUTO_REPAIR_SEC[dp.level] ?? 0;
                  const nextRepair = DEPOT_AUTO_REPAIR_SEC[Math.min(MAX_DEPOT_LEVEL, dp.level + 1)] ?? 0;
                  const nextHasTrack = dp.level + 1 === DEPOT_TRACK_AUTO_MAINT_LEVEL;
                  return (
                    <div key={dp.id} className="city-hub-asset-item">
                      <div className="city-hub-asset-meta">
                        <div className="city-hub-row-title">
                          <ModeIcon mode={mode} size={13} />
                          <span>{dp.name ?? meta.name}</span>
                          <Badge tone="muted">{meta.name}</Badge>
                          {dp.level >= DEPOT_TRACK_AUTO_MAINT_LEVEL && (
                            <Badge tone="emerald">Auto Track</Badge>
                          )}
                        </div>
                        <Button
                          id={`city-hub-pan-depot-${dp.id}`}
                          size="sm"
                          variant="surface"
                          icon={<IconRecenter size={12} />}
                          onClick={() => {
                            onClose();
                            onFocusDepot(dp.id);
                          }}
                        >
                          Pan
                        </Button>
                      </div>
                      <UpgradeRow
                        id={`city-hub-upgrade-depot-${dp.id}`}
                        title="Expand Bays & Auto-Repair"
                        level={dp.level}
                        maxLevel={MAX_DEPOT_LEVEL}
                        deltaText={
                          isMax
                            ? `${curBays} bays · ${curRepair}s repair · Auto track`
                            : `${curBays} → ${nextBays} bays · ${
                                nextRepair > 0
                                  ? `${curRepair > 0 ? `${curRepair}s → ` : ''}${nextRepair}s repair`
                                  : 'Lv 2 auto-repair'
                              }${nextHasTrack ? ' · Auto track' : ''}`
                        }
                        costText={!isMax ? formatMoney(upgCost) : undefined}
                        canAfford={!isMax && canAfford(upgCost)}
                        maxed={isMax}
                        onUpgrade={() => onUpgradeDepot(dp.id)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            <div className="panel-row">
              <span className="section-label">Stations</span>
              <Badge tone="cyan">{city.stations.length} Stops</Badge>
            </div>
            <div className="city-hub-list">
              {sortedStations.map((st) => {
                const fillPct = Math.round((st.queue / Math.max(1, st.capacity)) * 100);
                const servingLines = getLinesServingStation(city, st.id);
                const fillColor =
                  fillPct >= 95
                    ? 'var(--signal-crimson)'
                    : fillPct >= 75
                      ? 'var(--signal-amber)'
                      : 'var(--signal-emerald)';
                if (st.isHub) {
                  return (
                    <div key={st.id} className="city-hub-asset-item">
                      <div className="city-hub-asset-meta">
                        <div className="city-hub-row-title">
                          <span>{st.name}</span>
                          <Badge tone="cyan">Central Hub</Badge>
                          <Badge tone="muted">{Math.round(st.queue)}/{st.capacity} ({fillPct}%)</Badge>
                        </div>
                        <Button
                          id={`city-hub-pan-station-${st.id}`}
                          size="sm"
                          variant="surface"
                          icon={<IconRecenter size={12} />}
                          onClick={() => {
                            onClose();
                            onFocusStation(st.id);
                          }}
                        >
                          Pan
                        </Button>
                      </div>
                      <StatBar pct={fillPct} color={fillColor} height={4} />
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Clearing speed is upgraded via Hub Clearing in the Infrastructure tab.
                      </div>
                    </div>
                  );
                }
                const isMax = st.localBoostLevel >= MAX_STATION_LEVEL;
                const upgCost = isMax ? 0 : getScaledCost(getStationLevelUpgradeCost(st), company);
                const isInterchange = servingLines.length >= 2;
                return (
                  <div key={st.id} className="city-hub-asset-item">
                    <div className="city-hub-asset-meta">
                      <div className="city-hub-row-title">
                        <span>{st.name}</span>
                        {st.isInternationalGateway && <Badge tone="gold">Gateway</Badge>}
                        {isInterchange && <Badge tone="emerald">Interchange</Badge>}
                        <Badge tone={fillPct >= 95 ? 'coral' : fillPct >= 75 ? 'gold' : 'muted'}>
                          {Math.round(st.queue)}/{st.capacity} ({fillPct}%)
                        </Badge>
                      </div>
                      <Button
                        id={`city-hub-pan-station-${st.id}`}
                        size="sm"
                        variant="surface"
                        icon={<IconRecenter size={12} />}
                        onClick={() => {
                          onClose();
                          onFocusStation(st.id);
                        }}
                      >
                        Pan
                      </Button>
                    </div>
                    <StatBar pct={fillPct} color={fillColor} height={4} />
                    <UpgradeRow
                      id={`city-hub-upgrade-station-${st.id}`}
                      title="Station Level"
                      level={st.localBoostLevel}
                      maxLevel={MAX_STATION_LEVEL}
                      deltaText={
                        isMax
                          ? `Cap ${st.capacity} · Maxed${isInterchange ? ' · +12%/lv Xfer' : ''}`
                          : `Cap ${st.capacity} → ${st.capacity + capPerStationLv} (+${capPerStationLv})${isInterchange ? ' · +12% Xfer' : ''}`
                      }
                      subtitle={
                        servingLines.length > 0
                          ? `Lines: ${servingLines.map((l) => l.code).join(', ')}`
                          : 'No lines assigned yet'
                      }
                      costText={!isMax ? formatMoney(upgCost) : undefined}
                      canAfford={!isMax && canAfford(upgCost)}
                      maxed={isMax}
                      onUpgrade={() => onUpgradeStation(st.id)}
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </Modal>
  );
}
