import { isExpressStop } from './economy';
import type { CityDef, CityState, RushPhase, StationRole, StationState } from './types';

export const PEDESTRIAN_LINK_MAX_DIST = 140;

export interface OdHop {
  firstLineId: string | 'walk';
  nextStopId: string;
  hops: number;
  distPx: number;
  districtsCrossed: number;
}

const MAX_CACHE_ENTRIES = 24;
const routingTableCache = new Map<string, Map<string, Map<string, OdHop>>>();

/**
 * Infers a station's functional OD role from Hub/Gateway flags and district kind.
 */
export function inferStationRole(cityDef: CityDef, station: StationState): StationRole {
  if (station.isHub) return 'hub';
  if (station.isInternationalGateway) return 'gateway';
  const distDef = cityDef.districts.find((d) => d.id === station.districtId);
  switch (distDef?.kind) {
    case 'residential':
      return 'residential';
    case 'market':
      return 'market';
    case 'historic':
      return 'historic';
    case 'core':
    case 'campus':
    case 'industrial':
      return 'work';
    default:
      return 'work';
  }
}

/**
 * Symmetrically links any two distinct stations within `maxDist` pixels via automatic
 * pedestrian transfer walkways and writes sorted `pedestrianLinkIds` onto each station.
 */
export function computePedestrianLinks(
  stations: StationState[],
  maxDist: number = PEDESTRIAN_LINK_MAX_DIST
): Record<string, string[]> {
  const links: Record<string, string[]> = {};
  for (const st of stations) {
    links[st.id] = [];
  }
  for (let i = 0; i < stations.length; i++) {
    const a = stations[i];
    for (let j = i + 1; j < stations.length; j++) {
      const b = stations[j];
      const d = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
      if (d <= maxDist) {
        links[a.id].push(b.id);
        links[b.id].push(a.id);
      }
    }
  }
  for (const st of stations) {
    const sorted = links[st.id].sort();
    links[st.id] = sorted;
    st.pedestrianLinkIds = sorted;
  }
  return links;
}

interface GraphEdge {
  toId: string;
  lineId: string | 'walk';
  distPx: number;
  districtChanged: boolean;
}

interface DijkstraNode {
  stationId: string;
  arrivedVia: string | 'walk' | null;
  cost: number;
  hops: number;
  distPx: number;
  districtsCrossed: number;
  firstLineId: string | 'walk' | null;
  nextStopId: string | null;
}

function buildTopologyCacheKey(city: CityState): string {
  const stParts = city.stations
    .map(
      (s) =>
        `${s.id}:${s.districtId}:${s.isHub ? 1 : 0}:${s.isInternationalGateway ? 1 : 0}:${Math.round(s.pos.x)},${Math.round(s.pos.y)}:${(s.pedestrianLinkIds ?? []).join('+')}`
    )
    .sort()
    .join(';');
  const lnParts = city.lines
    .map((l) => `${l.id}:${l.isLoop ? 1 : 0}:${l.expressMode ? 1 : 0}:${l.stopIds.join(',')}`)
    .sort()
    .join(';');
  return `${city.cityId}|${stParts}|${lnParts}`;
}

/**
 * Builds (or retrieves from topology cache) an all-pairs next-hop routing table over
 * active transit lines and pedestrian transfer walkways.
 *
 * Cost model ensures:
 * - Direct rides beat pedestrian walkways between the same stations.
 * - Staying on one line beats transferring across multiple lines.
 * - Pedestrian walkways cleanly bridge disconnected modes (e.g. Ferry dock <-> Bus stop).
 */
export function buildTransitRoutingTable(city: CityState): Map<string, Map<string, OdHop>> {
  const key = buildTopologyCacheKey(city);
  const cached = routingTableCache.get(key);
  if (cached) return cached;

  const table = new Map<string, Map<string, OdHop>>();
  const stationById = new Map<string, StationState>();
  const adjacency = new Map<string, GraphEdge[]>();

  for (const st of city.stations) {
    stationById.set(st.id, st);
    adjacency.set(st.id, []);
    table.set(st.id, new Map<string, OdHop>());
  }

  const addBidirectionalEdge = (a: StationState, b: StationState, lineId: string | 'walk') => {
    if (a.id === b.id) return;
    const distPx = Math.hypot(b.pos.x - a.pos.x, b.pos.y - a.pos.y);
    const districtChanged = Boolean(a.districtId && b.districtId && a.districtId !== b.districtId);
    adjacency.get(a.id)?.push({ toId: b.id, lineId, distPx, districtChanged });
    adjacency.get(b.id)?.push({ toId: a.id, lineId, distPx, districtChanged });
  };

  // Add transit edges for active lines (respecting expressMode & isLoop)
  for (const line of city.lines) {
    const servedIds = line.stopIds.filter((sid) => {
      if (!stationById.has(sid)) return false;
      return !line.expressMode || isExpressStop(city, line, sid);
    });
    if (servedIds.length < 2) continue;

    for (let i = 0; i < servedIds.length - 1; i++) {
      const a = stationById.get(servedIds[i]);
      const b = stationById.get(servedIds[i + 1]);
      if (a && b) addBidirectionalEdge(a, b, line.id);
    }
    if (line.isLoop && servedIds.length >= 3) {
      const first = stationById.get(servedIds[0]);
      const last = stationById.get(servedIds[servedIds.length - 1]);
      if (first && last) addBidirectionalEdge(last, first, line.id);
    }
  }

  // Add pedestrian walkway edges (deduplicated symmetrically)
  const seenWalk = new Set<string>();
  for (const st of city.stations) {
    const links = st.pedestrianLinkIds;
    if (!links || links.length === 0) continue;
    for (const linkedId of links) {
      const other = stationById.get(linkedId);
      if (!other || other.id === st.id) continue;
      const pairKey = st.id < other.id ? `${st.id}|${other.id}` : `${other.id}|${st.id}`;
      if (seenWalk.has(pairKey)) continue;
      seenWalk.add(pairKey);
      addBidirectionalEdge(st, other, 'walk');
    }
  }

  // Run state-expanded Dijkstra per origin so line-change transfer penalties are exact
  for (const origin of city.stations) {
    const originTable = table.get(origin.id)!;
    const bestByState = new Map<string, number>();
    const bestDest = new Map<string, { cost: number; hop: OdHop }>();

    const queue: DijkstraNode[] = [
      {
        stationId: origin.id,
        arrivedVia: null,
        cost: 0,
        hops: 0,
        distPx: 0,
        districtsCrossed: 0,
        firstLineId: null,
        nextStopId: null,
      },
    ];
    bestByState.set(`${origin.id}|__start__`, 0);

    while (queue.length > 0) {
      // Pick minimum-cost node (station count is small, linear scan is fast & zero-alloc)
      let minIdx = 0;
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].cost < queue[minIdx].cost) minIdx = i;
      }
      const cur = queue[minIdx];
      queue[minIdx] = queue[queue.length - 1];
      queue.pop();

      const curStateKey = `${cur.stationId}|${cur.arrivedVia ?? '__start__'}`;
      const recordedStateCost = bestByState.get(curStateKey);
      if (recordedStateCost !== undefined && cur.cost > recordedStateCost + 1e-9) {
        continue;
      }

      if (cur.stationId !== origin.id && cur.firstLineId && cur.nextStopId) {
        const existing = bestDest.get(cur.stationId);
        if (!existing || cur.cost < existing.cost - 1e-9) {
          bestDest.set(cur.stationId, {
            cost: cur.cost,
            hop: {
              firstLineId: cur.firstLineId,
              nextStopId: cur.nextStopId,
              hops: cur.hops,
              distPx: Math.round(cur.distPx),
              districtsCrossed: cur.districtsCrossed,
            },
          });
        }
      }

      const edges = adjacency.get(cur.stationId);
      if (!edges) continue;

      for (const edge of edges) {
        if (edge.toId === origin.id) continue;

        let stepCost: number;
        if (edge.lineId === 'walk') {
          // Walk penalty (0.6 + dist) lets walkways bridge modes cleanly,
          // while remaining strictly more expensive than a direct ride between the same stops.
          stepCost = 0.6 + edge.distPx * 0.003;
        } else if (cur.arrivedVia === edge.lineId) {
          // Continuing on the same transit line
          stepCost = 0.25 + edge.distPx * 0.0004;
        } else if (cur.arrivedVia === null || cur.arrivedVia === 'walk') {
          // Boarding a transit line (initial or after a pedestrian transfer)
          stepCost = 0.5 + edge.distPx * 0.0004;
        } else {
          // Transferring between two different transit lines
          stepCost = 2.45 + edge.distPx * 0.0004;
        }

        const nextCost = cur.cost + stepCost;
        const nextStateKey = `${edge.toId}|${edge.lineId}`;
        const prevStateCost = bestByState.get(nextStateKey);
        if (prevStateCost !== undefined && nextCost >= prevStateCost - 1e-9) {
          continue;
        }
        bestByState.set(nextStateKey, nextCost);

        queue.push({
          stationId: edge.toId,
          arrivedVia: edge.lineId,
          cost: nextCost,
          hops: cur.hops + 1,
          distPx: cur.distPx + edge.distPx,
          districtsCrossed: cur.districtsCrossed + (edge.districtChanged ? 1 : 0),
          firstLineId: cur.firstLineId ?? edge.lineId,
          nextStopId: cur.nextStopId ?? edge.toId,
        });
      }
    }

    for (const [destId, entry] of bestDest.entries()) {
      originTable.set(destId, entry.hop);
    }
  }

  if (routingTableCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = routingTableCache.keys().next().value;
    if (oldestKey !== undefined) routingTableCache.delete(oldestKey);
  }
  routingTableCache.set(key, table);
  return table;
}

/**
 * Computes destination demand weights for an origin station given role & time-of-day rush phase.
 * Strongly boosts reachable destinations (4×) so early networks earn briskly without starving,
 * while retaining a gentle share for unconnected stations to motivate expansion.
 */
export function computeStationOdWeights(
  cityDef: CityDef,
  city: CityState,
  origin: StationState,
  rushPhase: RushPhase,
  routingTable: Map<string, Map<string, OdHop>>
): Array<{ destId: string; weight: number }> {
  const originRole = origin.role ?? inferStationRole(cityDef, origin);
  const originRoutes = routingTable.get(origin.id);
  const out: Array<{ destId: string; weight: number }> = [];

  for (const dest of city.stations) {
    if (dest.id === origin.id) continue;
    const destRole = dest.role ?? inferStationRole(cityDef, dest);
    let weight = 1.0;

    if (dest.isHub) weight *= 1.45;
    if (dest.isInternationalGateway) {
      weight *= (city.gatewayLevel ?? 0) >= 1 ? 1.35 : 0.7;
    }

    // Time-of-day directional OD shifts
    if (rushPhase === 'morning-rush' || rushPhase === 'dawn') {
      const peak = rushPhase === 'morning-rush';
      if (originRole === 'residential') {
        if (destRole === 'work') weight *= peak ? 3.5 : 2.2;
        else if (destRole === 'hub') weight *= peak ? 2.8 : 1.9;
        else if (destRole === 'gateway') weight *= peak ? 2.2 : 1.6;
        else if (destRole === 'market') weight *= 1.0;
        else if (destRole === 'residential') weight *= 0.45;
      } else if (originRole === 'gateway') {
        if (destRole === 'work' || destRole === 'hub' || destRole === 'historic') {
          weight *= peak ? 2.2 : 1.7;
        }
      } else if (originRole === 'work') {
        if (destRole === 'hub') weight *= 1.6;
        else if (destRole === 'residential') weight *= 0.65;
      } else {
        if (destRole === 'work' || destRole === 'hub') weight *= peak ? 2.0 : 1.4;
      }
    } else if (rushPhase === 'evening-rush') {
      if (originRole === 'work' || originRole === 'market') {
        if (destRole === 'residential') weight *= 3.5;
        else if (destRole === 'hub') weight *= 2.6;
        else if (destRole === 'gateway') weight *= 1.3;
        else if (destRole === 'work') weight *= 0.5;
      } else if (originRole === 'historic') {
        if (destRole === 'residential') weight *= 2.6;
        else if (destRole === 'hub') weight *= 2.0;
      } else if (originRole === 'hub') {
        if (destRole === 'residential') weight *= 2.8;
      } else {
        if (destRole === 'residential' || destRole === 'hub') weight *= 2.0;
      }
    } else if (rushPhase === 'night') {
      if (originRole === 'gateway' || originRole === 'work') {
        if (destRole === 'residential') weight *= 3.6;
        else if (destRole === 'hub') weight *= 2.0;
        else if (destRole === 'market' || destRole === 'historic') weight *= 0.5;
      } else {
        if (destRole === 'residential') weight *= 2.2;
        else if (destRole === 'hub') weight *= 1.5;
        else weight *= 0.6;
      }
    } else {
      // Midday mixed travel, with strong gateway -> historic/market/work tourism flow
      if (originRole === 'gateway') {
        if (destRole === 'historic') weight *= 3.2;
        else if (destRole === 'market') weight *= 2.8;
        else if (destRole === 'work') weight *= 2.2;
        else if (destRole === 'hub') weight *= 2.0;
      } else if (destRole === 'market' || destRole === 'historic' || destRole === 'hub') {
        weight *= 1.4;
      }
    }

    const reachable = Boolean(originRoutes?.has(dest.id));
    if (reachable) {
      weight *= 4.0;
    } else if (dest.isInternationalGateway && (city.gatewayLevel ?? 0) === 0) {
      // Locked unserved gateway gets only a very light pull so 2-stop starters don't clog
      weight *= 0.08;
    } else {
      weight *= 0.28;
    }

    out.push({ destId: dest.id, weight: Math.max(0.01, weight) });
  }

  return out;
}

/**
 * Pure UI/renderer helper returning top destination queues waiting at a station.
 */
export function getTopStationDestinations(
  city: CityState,
  station: StationState,
  limit = 4
): Array<{ destId: string; destName: string; count: number; sharePct: number }> {
  const buckets = station.queuesByDest;
  if (!buckets) return [];

  const stationById = new Map<string, StationState>();
  for (const s of city.stations) stationById.set(s.id, s);

  const entries: Array<{ destId: string; destName: string; count: number }> = [];
  let total = 0;
  for (const [destId, rawCount] of Object.entries(buckets)) {
    if (destId === station.id || rawCount <= 0.001) continue;
    const dest = stationById.get(destId);
    if (!dest) continue;
    entries.push({ destId, destName: dest.name, count: rawCount });
    total += rawCount;
  }

  if (total <= 0) return [];
  entries.sort((a, b) => (b.count !== a.count ? b.count - a.count : a.destId.localeCompare(b.destId)));

  return entries.slice(0, Math.max(0, limit)).map((e) => ({
    destId: e.destId,
    destName: e.destName,
    count: Math.round(e.count * 10) / 10,
    sharePct: Math.round((e.count / total) * 100),
  }));
}

/**
 * Computes network-wide OD connectivity percentage and average shortest-path hop count.
 */
export function computeOdConnectivityStats(
  city: CityState,
  routingTable: Map<string, Map<string, OdHop>>
): { odConnectedPct: number; avgTripHops: number } {
  const n = city.stations.length;
  if (n < 2) return { odConnectedPct: 100, avgTripHops: 0 };

  const validIds = new Set(city.stations.map((s) => s.id));
  const totalPairs = n * (n - 1);
  let connectedPairs = 0;
  let hopSum = 0;

  for (const st of city.stations) {
    const destMap = routingTable.get(st.id);
    if (!destMap) continue;
    for (const [destId, hop] of destMap.entries()) {
      if (destId === st.id || !validIds.has(destId)) continue;
      connectedPairs += 1;
      hopSum += hop.hops;
    }
  }

  return {
    odConnectedPct: Math.round((connectedPairs / totalPairs) * 100),
    avgTripHops: connectedPairs > 0 ? Math.round((hopSum / connectedPairs) * 100) / 100 : 0,
  };
}
