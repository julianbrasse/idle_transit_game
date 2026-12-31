import { closestPointOnSegment, dist, pointInPolygon } from './placement';
import type { CityDef, Vec2 } from './types';

export interface MapStyleAuditResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    districtCount: number;
    areaRatio: number;
    overlappingPairs: number;
    minLandmarkClearance: number;
    carFreeViolations: number;
    bridgeDisconnects: number;
    cruiseLandHits: number;
  };
}

/**
 * Pure Map Style Guide validator shared by both `scripts/validate-map.ts` (PR CI)
 * and the standalone Map Studio live health panel.
 */
export function auditMapStyle(def: CityDef): MapStyleAuditResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Zero district overlaps
  let overlappingPairs = 0;
  for (let i = 0; i < def.districts.length; i++) {
    for (let j = i + 1; j < def.districts.length; j++) {
      const a = def.districts[i];
      const b = def.districts[j];
      const minX = Math.max(Math.min(...a.polygon.map((p) => p.x)), Math.min(...b.polygon.map((p) => p.x)));
      const maxX = Math.min(Math.max(...a.polygon.map((p) => p.x)), Math.max(...b.polygon.map((p) => p.x)));
      const minY = Math.max(Math.min(...a.polygon.map((p) => p.y)), Math.min(...b.polygon.map((p) => p.y)));
      const maxY = Math.min(Math.max(...a.polygon.map((p) => p.y)), Math.max(...b.polygon.map((p) => p.y)));
      if (maxX > minX && maxY > minY) {
        const steps = 6;
        let overlap = false;
        for (let sx = 1; sx < steps && !overlap; sx++) {
          for (let sy = 1; sy < steps && !overlap; sy++) {
            const pt: Vec2 = {
              x: minX + ((maxX - minX) * sx) / steps,
              y: minY + ((maxY - minY) * sy) / steps,
            };
            if (pointInPolygon(pt, a.polygon) && pointInPolygon(pt, b.polygon)) overlap = true;
          }
        }
        if (overlap) {
          overlappingPairs += 1;
          errors.push(`Overlapping districts: ${a.id} and ${b.id}`);
        }
      }
    }
  }

  // 2. District balance ratio (target <= 2.5x, hard cap 3.0x)
  let areaRatio = 1;
  if (def.districts.length >= 2) {
    const areas = def.districts.map((d) => {
      const xs = d.polygon.map((p) => p.x);
      const ys = d.polygon.map((p) => p.y);
      return Math.max(1, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)));
    });
    areaRatio = Math.max(...areas) / Math.min(...areas);
    if (areaRatio > 3.0) {
      errors.push(`District area ratio ${areaRatio.toFixed(2)}× exceeds max 3.0× (target <= 2.5×).`);
    } else if (areaRatio > 2.5) {
      warnings.push(`District area ratio ${areaRatio.toFixed(2)}× exceeds target 2.5×.`);
    }
  }

  // 3. Landmark >= 85px clearance from all roads
  let minLandmarkClearance = Infinity;
  for (const lm of def.landmarks) {
    let minD = Infinity;
    for (const r of def.roads) {
      for (let i = 0; i < r.points.length - 1; i++) {
        minD = Math.min(minD, dist(lm.pos, closestPointOnSegment(lm.pos, r.points[i], r.points[i + 1])));
      }
    }
    if (minD < minLandmarkClearance) minLandmarkClearance = minD;
    if (minD < 85) {
      errors.push(`Landmark "${lm.name}" is only ${Math.round(minD)}px from a road (min 85px).`);
    }
  }
  if (!Number.isFinite(minLandmarkClearance)) minLandmarkClearance = 999;

  // 4. Car-free districts: zero big roads inside
  let carFreeViolations = 0;
  for (const d of def.districts.filter((x) => x.modeRestriction === 'car-free')) {
    for (const r of def.roads) {
      if (r.tier === 'local') continue;
      if (r.points.some((p) => pointInPolygon(p, d.polygon))) {
        carFreeViolations += 1;
        errors.push(`Non-local road "${r.id}" (${r.tier}) enters car-free district "${d.id}".`);
      }
    }
  }

  // 5. Bridge endpoints must touch a road within 48px
  let bridgeDisconnects = 0;
  for (const br of def.bridges) {
    for (const [label, end] of [
      ['from', br.from],
      ['to', br.to],
    ] as const) {
      let minD = Infinity;
      for (const r of def.roads) {
        for (let i = 0; i < r.points.length - 1; i++) {
          minD = Math.min(minD, dist(end, closestPointOnSegment(end, r.points[i], r.points[i + 1])));
        }
      }
      if (minD > 48) {
        bridgeDisconnects += 1;
        errors.push(`Bridge "${br.id}" ${label} endpoint is ${Math.round(minD)}px from nearest road (max 48px).`);
      }
    }
  }

  // 6. Cruise-port corridor must stay 100% over open water (never cross islands/land)
  let cruiseLandHits = 0;
  if (def.gateway.kind === 'cruise-port' && def.gateway.edgeCorridor && def.gateway.edgeCorridor.length >= 2) {
    const raw = def.gateway.edgeCorridor;
    const d0 = dist(raw[0], def.gateway.pos);
    const d1 = dist(raw[raw.length - 1], def.gateway.pos);
    const ec = d0 <= d1 ? [...raw] : [...raw].reverse();
    const last = ec[ec.length - 1];
    const prev = ec[ec.length - 2];
    const segD = Math.max(1, dist(last, prev));
    ec.push({
      x: last.x + ((last.x - prev.x) / segD) * 1600,
      y: last.y + ((last.y - prev.y) / segD) * 1600,
    });
    for (let i = 0; i < ec.length - 1; i++) {
      for (let s = 0; s <= 16; s++) {
        const t = s / 16;
        const pt: Vec2 = {
          x: ec[i].x + (ec[i + 1].x - ec[i].x) * t,
          y: ec[i].y + (ec[i + 1].y - ec[i].y) * t,
        };
        if (def.landPolygons.some((poly) => pointInPolygon(pt, poly))) {
          cruiseLandHits += 1;
        }
      }
    }
    if (cruiseLandHits > 0) {
      errors.push(`Cruise port corridor crosses land (${cruiseLandHits} sample hits).`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      districtCount: def.districts.length,
      areaRatio,
      overlappingPairs,
      minLandmarkClearance: Math.round(minLandmarkClearance),
      carFreeViolations,
      bridgeDisconnects,
      cruiseLandHits,
    },
  };
}
