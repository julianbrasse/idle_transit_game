export type TransitMode = 'bus' | 'tram' | 'ferry' | 'cable' | 'metro' | 'elevated';

export type ThemeMode = 'dark' | 'light';

export type BottleneckStage = 'concourse' | 'fleet' | 'hub';

export type AlertLevel = 'nominal' | 'congested' | 'critical' | 'crisis';

export type BuiltInCityId =
  | 'vespera-bay'
  | 'aurelia-crossing'
  | 'montclair-basin'
  | 'solara-peninsula'
  | 'valenbrook-valley';

export type CityId = BuiltInCityId | (string & {});

export type TerrainMode = 'island' | 'landlocked';

export type DayPeriod = 'morning' | 'midday' | 'evening' | 'night';

export type ScheduleFrequency = 0.5 | 1.0 | 1.3 | 1.6;

export type SchedulePresetId =
  | 'balanced'
  | 'commuter-peak'
  | 'night-owl'
  | 'express-surge'
  | 'gentle-saver';

export type LineScheduleMatrix = Record<DayPeriod, ScheduleFrequency>;

export type GatewayKind = 'airport' | 'cruise-port' | 'euro-rail' | 'highway-bridge';

export interface RiverDef {
  id: string;
  name: string;
  points: Vec2[];
  width: number;
  extendsPastEdges?: boolean;
}

export interface DepotState {
  id: string;
  name: string;
  mode: TransitMode;
  pos: Vec2;
  drivewayPos?: Vec2;
  roadSnapPos?: Vec2;
  level: number; // 1..5
  isStarter?: boolean;
  districtId: string;
}

export type EmblemId = 'compass' | 'tram' | 'anchor' | 'crown' | 'flame' | 'navigation';

export type RushPhase = 'dawn' | 'morning-rush' | 'midday' | 'evening-rush' | 'night';

export type ResearchBranch = 'operations' | 'civic';

export type AutoBackupCadence = 'off' | 'daily' | 'weekly' | 'monthly';

export type GameModeId = 'standard' | 'hard' | 'smooth' | 'scenario';

export type TariffModel = 'flat' | 'zone' | 'distance';

export interface TariffPolicy {
  model: TariffModel;
  extraZoneStep: 0.2 | 0.35 | 0.5; // Extra multiplier per additional district crossed in 'zone' mode
  distanceRatePerKm: 0.5 | 1.0 | 1.5; // Cash per km in 'distance' mode (1000px = 1km)
}

export interface TariffPolicyEffects {
  yieldHint: string;
  demandMult: number;
  moraleDelta: number;
  moraleLabel: string;
}

export interface DepotPlacementEvaluation {
  valid: boolean;
  reason?: string;
  pos: Vec2;
  drivewayPos?: Vec2;
  districtId?: string;
  districtName?: string;
  cost: number;
}

export interface HistoryBucket {
  cashPerMin: number;
  ridersPerMin: number;
}

export interface RuleModifiers {
  demandMult: number; // 1.0 standard, 1.35 hard
  crisisGraceSec: number; // 12 standard, 7 hard
  fineMult: number; // 1.0 standard, 1.75 hard
  wearMult: number; // 1.0 standard, 1.4 hard
  costMult: number; // 1.0 standard, 1.25 hard
  noCrises: boolean; // true in smooth
  noWear: boolean; // true in smooth
  unlimitedCash: boolean; // toggleable in smooth
  allUnlocked: boolean; // true in smooth
  allowedModes?: TransitMode[]; // optional scenario restriction
  noOverdraft?: boolean; // optional scenario challenge
}

export type ScenarioObjectiveKind =
  | 'riders'
  | 'morale'
  | 'stations'
  | 'cash'
  | 'lines'
  | 'odConnected'
  | 'netIncome';

export interface ScenarioObjective {
  kind: ScenarioObjectiveKind;
  target: number;
  label: string;
}

export interface ScenarioGoal {
  kind: ScenarioObjectiveKind;
  target: number;
  label: string;
  objectives?: ScenarioObjective[];
}

export interface ScenarioObjectiveStatus {
  label: string;
  current: number;
  target: number;
  met: boolean;
}

export interface ScenarioProgress {
  current: number;
  target: number;
  label: string;
  completed: boolean;
  objectives: ScenarioObjectiveStatus[];
}

export interface ScenarioDef {
  id: string;
  name: string;
  subtitle: string;
  cityId: BuiltInCityId;
  startingCash: number;
  startingMode: 'bus' | 'tram';
  modifiers: RuleModifiers;
  goal: ScenarioGoal;
  rewardLabel: string;
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  companyName: string;
  gameMode: GameModeId;
  scenarioId?: string;
  scenarioCompleted?: boolean;
  activeCityId: CityId;
  cash: number;
  prestigeCount: number;
  lastSavedAtMs: number;
}

export interface GlobalProfile {
  completedScenarioIds: string[];
  activeSlotId: string;
}

export type MasterplanUpgradeId =
  | 'platform-cap'
  | 'fleet-speed'
  | 'unit-capacity'
  | 'line-fleet-cap'
  | 'hub-clearing'
  | 'interchange-flow'
  | 'express-routing'
  | 'dedicated-lanes'
  | 'dispatch-overdrive'
  | 'night-shift'
  | 'offline-cap'
  | 'civic-charter'
  | 'drone-radar'
  | 'tourism-promo'
  | 'treasury-clearing'
  | 'charter-prestige';

export interface Vec2 {
  x: number;
  y: number;
}

export interface ColorOption {
  id: string;
  label: string;
  hex: string;
}

export interface VariantDef {
  id: string;
  mode: TransitMode;
  manufacturer: string;
  name: string;
  tagline: string;
  capacity: number;
  speedMult: number;
  maxStops: number;
  reliability: number; // 0..100
  vehicleCost: number;
  starterUnlocked: boolean;
  unlockBlueprints: number;
  unlockCash: number;
}

export interface MasterplanUpgradeDef {
  id: MasterplanUpgradeId;
  branch: ResearchBranch;
  tier: 1 | 2 | 3;
  prereqIds: MasterplanUpgradeId[];
  name: string;
  description: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  perRankLabel: string;
}

export interface ContractDef {
  id: string;
  kind:
    | 'riders'
    | 'stations'
    | 'vehicles'
    | 'drones'
    | 'morale'
    | 'upgrades';
  title: string;
  description: string;
  target: number;
  tier?: 'easy' | 'standard' | 'hard' | 'major';
  rewardCash: number;
  rewardBlueprints: number;
}

export interface ContractState {
  id: string;
  kind: ContractDef['kind'];
  title: string;
  description: string;
  baselineValue: number;
  target: number;
  progress: number;
  tier?: 'easy' | 'standard' | 'hard' | 'major';
  dateKey?: string;
  rewardCash: number;
  rewardBlueprints: number;
  completed: boolean;
  claimed: boolean;
}

export interface CivicEventTemplate {
  id: string;
  title: string;
  description: string;
  demandMult: number;
  fareMult: number;
  durationSec: number;
  rewardCashBase: number;
  rewardBlueprints: number;
}

export interface CivicEventState {
  id: string;
  title: string;
  description: string;
  districtId: string;
  districtName: string;
  demandMult: number;
  fareMult: number;
  durationSec: number;
  remainingSec: number;
  status: 'offered' | 'active' | 'completed' | 'declined';
  rewardCash: number;
  rewardBlueprints: number;
}

export interface CityAnalytics {
  sampleTimerSec: number;
  netCashHistory: number[];
  ridersPerMinHistory: number[];
  moraleHistory: number[];
  lineEarnings: Record<string, number>;
}

export interface AchievementTierDef {
  target: number;
  bonusFarePct: number;
  blueprintReward: number;
  label: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  conditionKind:
    | 'total-riders'
    | 'stations-placed'
    | 'drones-collected'
    | 'modes-in-city'
    | 'interchange-count'
    | 'cities-active'
    | 'gateway-levels'
    | 'prestige-count'
    | 'daily-contracts';
  tiers: AchievementTierDef[];
}

export interface DistrictDef {
  id: string;
  name: string;
  kind: 'core' | 'market' | 'industrial' | 'residential' | 'campus' | 'historic';
  polygon: Vec2[];
  demandDensity: number;
  blockDensity: number;
  baseHeight: number;
  labelPos: Vec2;
  starterUnlocked?: boolean;
  unlockCost: number;
  adjacentDistrictIds?: string[];
  modeRestriction?: 'car-free' | 'alpine-steep' | 'no-metro' | 'no-elevated';
}

export interface ParkDef {
  id: string;
  name: string;
  polygon: Vec2[];
}

export interface LandmarkDef {
  id: string;
  name: string;
  kind:
    | 'cathedral'
    | 'stadium'
    | 'campus'
    | 'lighthouse'
    | 'citadel'
    | 'observatory'
    | 'market-hall'
    | 'botanical-dome'
    | 'opera-house'
    | 'thermal-spa'
    | 'tech-spire'
    | 'castle';
  pos: Vec2;
  radius: number;
  demandBonus: number;
}

export interface InternationalGatewayDef {
  kind: GatewayKind;
  name: string;
  pos: Vec2;
  districtId: string;
  unlockCost: number;
  edgeCorridor?: Vec2[];
}

export interface BridgeDef {
  id: string;
  name: string;
  from: Vec2;
  to: Vec2;
  width: number;
  style: 'suspension' | 'cable-stayed' | 'viaduct' | 'arch';
}

export interface RoadSegment {
  id: string;
  points: Vec2[];
  tier: 'highway' | 'arterial' | 'avenue' | 'local';
}

export interface CityDef {
  id: CityId;
  name: string;
  regionLabel: string;
  subtitle: string;
  worldWidth: number;
  worldHeight: number;
  playBounds: { minX: number; minY: number; maxX: number; maxY: number };
  terrainMode?: TerrainMode;
  lakes?: Vec2[][];
  rivers?: RiverDef[];
  isCustom?: boolean;
  hubPos: Vec2;
  hubName: string;
  hubDistrictId: string;
  waterShallowPolygons: Vec2[][];
  waterDeepPaths: Vec2[][];
  landPolygons: Vec2[][];
  parks: ParkDef[];
  districts: DistrictDef[];
  landmarks: LandmarkDef[];
  gateway: InternationalGatewayDef;
  roads: RoadSegment[];
  bridges: BridgeDef[];
  starterStops: Array<{
    name: string;
    districtId: string;
    pos: Vec2;
  }>;
  ferryStarterStops: [
    { name: string; districtId: string; pos: Vec2 },
    { name: string; districtId: string; pos: Vec2 },
  ];
  metroStarterStop: { name: string; districtId: string; pos: Vec2 };
  cableStarterStops: [
    { name: string; districtId: string; pos: Vec2 },
    { name: string; districtId: string; pos: Vec2 },
  ];
  elevatedStarterStop: { name: string; districtId: string; pos: Vec2 };
  waterDecorPaths: Vec2[][];
  pierRects?: Array<{ x: number; y: number; w: number; h: number; angle: number }>;
  seed: number;
}

export type StationRole = 'residential' | 'work' | 'market' | 'historic' | 'hub' | 'gateway';

export interface OnboardTrip {
  destId: string;
  originDistrictId: string;
  originPos: Vec2;
  count: number;
  transferred?: boolean;
}

export interface StationState {
  id: string;
  name: string;
  districtId: string;
  districtName: string;
  pos: Vec2;
  roadSnapPos?: Vec2;
  isHub: boolean;
  isInternationalGateway?: boolean;
  role?: StationRole;
  lineId: string | null;
  queue: number;
  queuesByDest?: Record<string, number>;
  transferWaitCount?: number;
  pedestrianLinkIds?: string[];
  capacity: number;
  baseDemandPerMin: number;
  effectiveDemandPerMin: number;
  catchmentRadius: number;
  alertLevel: AlertLevel;
  crisisTimer: number;
  crisisActive: boolean;
  finePerSec: number;
  localBoostLevel: number;
  interchangeLevel?: number;
  buildCostPaid: number;
  isDock?: boolean;
  isMetroPortal?: boolean;
  customNamed?: boolean;
}

export interface VehicleState {
  id: string;
  lineId: string;
  mode: TransitMode;
  variantId: string;
  segmentIndex: number;
  segmentProgress: number;
  direction: 1 | -1;
  passengers: number;
  onboardByDest?: Record<string, number>;
  onboardTrips?: OnboardTrip[];
  dwellTimer: number;
  pendingBoard?: boolean;
  reliability: number;
  brokenDown: boolean;
  serviceState?: 'active' | 'parked' | 'servicing' | 'broken';
  servicingDepotId?: string;
  atStationId: string | null;
  pos: Vec2;
  angle: number;
  lastBoardedCount: number;
  lastBoardedTick: number;
  headwayPaceSec?: number;
  headwaySpeedMult?: number;
  autoRepairProgress?: number;
}

export interface LineUpgrades {
  capacity: number;
  lanes: number; // Shared surface transitway tier (bus/tram), Lv 0..3
  depot: number; // +1 Max vehicle per level, Lv 0..5
  speed?: number; // Legacy migration
  dwell?: number; // Legacy migration
}

export interface TransitLineState {
  id: string;
  code: string;
  name: string;
  mode: TransitMode;
  color: string;
  variantId: string;
  scheduleMatrix?: LineScheduleMatrix;
  schedulePreset?: SchedulePresetId | 'custom';
  trackCondition?: number; // 0..100
  autoRecallPct?: number; // 0 | 25 | 40 | 55
  nightFareSurchargePct?: number; // 0 | 25 | 50 | 75
  recentEarnings?: Array<{ tSec: number; amount: number }>;
  cashPerMin?: number;
  isLoop: boolean;
  loadFactor: number;
  stopIds: string[];
  segmentWaypoints: Record<number, Vec2>;
  edgeKeys: string[];
  polyline: Vec2[];
  segmentLengths: number[];
  totalLength: number;
  offsetPolyline: Vec2[];
  offsetSegmentLengths: number[];
  offsetTotalLength: number;
  congested: boolean;
  upgrades: LineUpgrades;
  historyBuckets?: HistoryBucket[];
  historyBucketAccumSec?: number;
}

export interface DroneState {
  id: string;
  kind: 'standard' | 'golden';
  pos: Vec2;
  start: Vec2;
  end: Vec2;
  progress: number;
  speed: number;
  rewardCash: number;
  goldenBoostSec: number;
}

export interface GazetteArticle {
  id: string;
  cityId: CityId;
  headline: string;
  body: string;
  category: 'milestone' | 'crisis' | 'expansion' | 'drone' | 'morale' | 'founding' | 'event' | 'ambient';
  timestampMs: number;
  editionNumber: number;
}

export interface MoraleFactor {
  label: string;
  delta: number;
}

export interface IncomeLedgerEntry {
  dt: number;
  cash: number;
  riders: number;
}

export interface CityTelemetry {
  concourseRate: number;
  fleetRate: number;
  hubRate: number;
  demandRate: number;
  bottleneckStage: BottleneckStage;
  grossCashPerSec: number;
  projectedCashPerSec: number;
  actualCashPerSec: number;
  finesPerSec: number;
  netCashPerSec: number;
  avgLoadFactor: number;
  crisisStationCount: number;
  congestedStationCount: number;
  brokenVehicleCount: number;
  totalQueue: number;
  totalCapacity: number;
  moraleMultiplier: number;
  moraleTarget: number;
  moraleFactors: MoraleFactor[];
  trafficIndex: number;
  globalFareMult: number;
  fareBreakdown: Array<{ label: string; mult: number }>;
  totalVehicles: number;
  interchangeBonusPct: number;
  rushPhase: RushPhase;
  rushDemandMult: number;
  transferRatePerMin?: number;
  avgTripHops?: number;
  odConnectedPct?: number;
  odConnectivityBonusPct?: number;
}

export interface CityMasteryPerkDef {
  cityId: BuiltInCityId;
  title: string;
  effectLabel: string;
  kind: 'ferry-bus-speed' | 'tourism' | 'cable-tram-cap' | 'coastal-metro-fare' | 'rail-speed';
  bonus: number;
}

export interface CityState {
  cityId: CityId;
  founded: boolean;
  cash: number;
  overdraftFloor: number;
  morale: number;
  lifetimeRiders: number;
  lifetimeCashEarned: number;
  lifetimeFinesPaid: number;
  stationsPlacedCount: number;
  dronesCollected: number;
  totalUpgradesPurchased: number;
  contractsCompletedCount: number;
  concourseLevel: number;
  fleetLevel: number;
  hubLevel: number;
  sharedLaneLevel?: number;
  depots: DepotState[];
  hubQueue: number;
  hubPendingCash: number;
  hubCapacity: number;
  unlockedModes: TransitMode[];
  unlockedDistrictIds: string[];
  modeFarePrices: Record<TransitMode, number>;
  tariffPolicy?: TariffPolicy;
  stations: StationState[];
  lines: TransitLineState[];
  vehicles: VehicleState[];
  drones: DroneState[];
  contracts: ContractState[];
  contractSeq: number;
  droneSpawnTimer: number;
  surgeHolding: boolean;
  surgeHoldElapsedSec: number;
  surgeEnergy: number;
  surgeBoostPct: number;
  surgeMultiplier: number;
  goldenBoostRemainingSec: number;
  trafficIndex: number;
  clockHour: number;
  charterTier: number;
  activeCivicEvent: CivicEventState | null;
  nextCivicEventTimer: number;
  ambientGazetteTimer: number;
  incomeLedger: IncomeLedgerEntry[];
  analytics: CityAnalytics;
  gazette: GazetteArticle[];
  gazetteEdition: number;
  lastCrisisHeadlineAtMs: number;
  lastDroneGazetteAtSec?: number;
  lastSafeBackgroundCashPerSec: number;
  telemetry: CityTelemetry;
  nextEntitySeq: number;
  seedGrantReceived: boolean;
  gatewayLevel: number; // 0 = locked, 1..5 = active & upgraded
  population: number;
  tourismIndex: number;
  transfersSentTotal: number;
  historyBuckets?: HistoryBucket[];
  historyBucketAccumSec?: number;
  history1h?: HistoryBucket[];
  history1hAccumSec?: number;
  history24h?: HistoryBucket[];
  history24hAccumSec?: number;
}

export interface CompanyState {
  name: string;
  emblem: EmblemId;
  liveryColor: string;
  foundedAtMs: number;
  unlockedAchievementIds: string[];
  blueprints: number;
  totalBlueprintsEarned: number;
  masterplanRanks: Record<MasterplanUpgradeId, number>;
  unlockedTechModes: TransitMode[];
  unlockedVariantIds: string[];
  variantRanks: Record<string, number>;
  theme: ThemeMode;
  muted: boolean;
  notificationsEnabled?: boolean;
  colorblindPalette?: boolean;
  autoBackupCadence?: AutoBackupCadence;
  lastAutoBackupUtcMs?: number;
  corporateGrantSentCount: number;
  onboardingStep: number;
  prestigeCount: number;
  achievementTiers: Record<string, number>;
  dailyContractDate?: string;
  dailySweepClaimedDate?: string;
  gameMode?: GameModeId;
  ruleModifiers?: RuleModifiers;
  scenarioId?: string;
  scenarioCompleted?: boolean;
  unlockedMasteryCityIds?: CityId[];
}

export interface GameState {
  schemaVersion: 14;
  company: CompanyState | null;
  activeCityId: CityId;
  cities: Record<CityId, CityState>;
  lastSavedAtMs: number;
  maxSeenUtcMs?: number;
  lastTickAtMs: number;
  simTimeSec: number;
}

export interface OfflineReport {
  elapsedSec: number;
  capSec: number | null;
  wasCapped: boolean;
  cityEarnings: Array<{
    cityId: CityId;
    cityName: string;
    cashEarned: number;
    ridersServed: number;
  }>;
  totalCashEarned: number;
  totalRidersServed: number;
}

export interface PlacementEvaluation {
  valid: boolean;
  reason: string | null;
  snappedPos: Vec2;
  roadSnapPos?: Vec2;
  districtId: string | null;
  districtName: string;
  lockedDistrictId?: string;
  lockedDistrictCost?: number;
  catchmentRadius: number;
  baseDemandPerMin: number;
  effectiveDemandPerMin: number;
  overlapCount: number;
  cost: number;
  targetLineId: string;
  targetLineCode: string;
  targetMode: TransitMode;
  stopCountAfter: number;
  maxStops: number;
  previewPolyline: Vec2[];
  relocateStationId?: string;
}

export interface DraftLineStop {
  stationId?: string;
  pos: Vec2;
  name?: string;
}

export interface DraftNewStation {
  tempId: string;
  pos: Vec2;
  roadSnapPos?: Vec2;
  isDock?: boolean;
  name?: string;
}

export interface DraftMovedStation {
  stationId: string;
  pos: Vec2;
  roadSnapPos?: Vec2;
}

export interface NetworkDraft {
  targetLineId: string | 'new';
  mode: TransitMode;
  code: string;
  color: string;
  isLoop: boolean;
  stopRefs: string[]; // existing stationIds or tempIds from newStations
  newStations: DraftNewStation[];
  movedStations: DraftMovedStation[];
  segmentWaypoints: Record<number, Vec2>;
}

export interface NetworkDraftEvaluation {
  valid: boolean;
  reason: string | null;
  canAfford: boolean;
  totalCost: number;
  lineFee: number;
  newStationsCost: number;
  moveCost: number;
  moveCount: number;
  trackInfraCost: number;
  terrainSurcharge?: number;
  sharedDiscount: number;
  lockedDistrictId?: string;
  lockedDistrictName?: string;
  lockedDistrictCost?: number;
  resolvedCode: string;
  nonHubStops: number;
  maxStops: number;
}

export interface FoundingConfig {
  companyName: string;
  emblem: EmblemId;
  liveryColor: string;
  startingCityId: CityId;
  startingMode?: 'bus' | 'tram';
  startingVariantId?: string;
  gameMode?: GameModeId;
  scenarioId?: string;
  unlimitedCash?: boolean;
}
