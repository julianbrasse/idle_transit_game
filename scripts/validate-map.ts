import fs from 'node:fs';
import path from 'node:path';
import { validateCustomCityDef } from '../src/sim/customMaps';
import type { CityDef, Vec2 } from '../src/sim/types';

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 <= 1e-6) return a;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

function pointInPoly(p: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function auditMap(filePath: string): string[] {
  const errs: string[] = [];
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return [`Invalid JSON in ${filePath}: ${(e as Error).message}`];
  }

  const base = validateCustomCityDef(raw);
  if (!base.ok || !base.cityDef) {
    return base.errors.map((m) => `${path.basename(filePath)}: ${m}`);
  }
  const def: CityDef = base.cityDef;

  // 1. Zero district overlaps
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
            const pt = {
              x: minX + ((maxX - minX) * sx) / steps,
              y: minY + ((maxY - minY) * sy) / steps,
            };
            if (pointInPoly(pt, a.polygon) && pointInPoly(pt, b.polygon)) overlap = true;
          }
        }
        if (overlap) errs.push(`Overlapping districts: ${a.id} and ${b.id}`);
      }
    }
  }

  // 2. District balance warning/check (<= 3.0x hard cap for community maps, target <= 2.5x)
  if (def.districts.length >= 2) {
    const areas = def.districts.map((d) => {
      const xs = d.polygon.map((p) => p.x);
      const ys = d.polygon.map((p) => p.y);
      return Math.max(1, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)));
    });
    const ratio = Math.max(...areas) / Math.min(...areas);
    if (ratio > 3.0) {
      errs.push(`District area ratio ${ratio.toFixed(2)}× exceeds max 3.0× (target <= 2.5×).`);
    }
  }

  // 3. Landmark >= 85px clearance from all roads
  for (const lm of def.landmarks) {
    let minD = Infinity;
    for (const r of def.roads) {
      for (let i = 0; i < r.points.length - 1; i++) {
        minD = Math.min(minD, dist(lm.pos, closestPointOnSegment(lm.pos, r.points[i], r.points[i + 1])));
      }
    }
    if (minD < 85) {
      errs.push(`Landmark "${lm.name}" is only ${Math.round(minD)}px from a road (min 85px).`);
    }
  }

  // 4. Car-free districts: zero big roads inside
  for (const d of def.districts.filter((x) => x.modeRestriction === 'car-free')) {
    for (const r of def.roads) {
      if (r.tier === 'local') continue;
      if (r.points.some((p) => pointInPoly(p, d.polygon))) {
        errs.push(`Non-local road "${r.id}" (${r.tier}) enters car-free district "${d.id}".`);
      }
    }
  }

  // 5. Bridge endpoints should touch a road within 48px
  for (const br of def.bridges) {
    for (const [label, end] of [['from', br.from], ['to', br.to]] as const) {
      let minD = Infinity;
      for (const r of def.roads) {
        for (let i = 0; i < r.points.length - 1; i++) {
          minD = Math.min(minD, dist(end, closestPointOnSegment(end, r.points[i], r.points[i + 1])));
        }
      }
      if (minD > 48) {
        errs.push(`Bridge "${br.id}" ${label} endpoint is ${Math.round(minD)}px from nearest road (max 48px).`);
      }
    }
  }

  return errs;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.log('Usage: validate-map <path/to/map.json> [...]');
  process.exit(0);
}

let failed = false;
for (const file of files) {
  const issues = auditMap(file);
  if (issues.length > 0) {
    failed = true;
    console.error(`FAIL ${file}:`);
    for (const issue of issues) console.error(`  - ${issue}`);
  } else {
    console.log(`OK   ${file}`);
  }
}
process.exit(failed ? 1 : 0);
