import type { Graphics } from 'pixi.js';
import type { CityDef, ThemeMode, Vec2 } from '../sim/types';

/**
 * Renders animated gateway traffic (wide-body airliner, euro-rail express,
 * luxury cruise liner, and highway bridge cars) past the visible viewport edge.
 * Strictly zero Graphics.arc() calls for mobile WebGL driver safety.
 */
export function renderGatewayTrafficLayer(
  g: Graphics,
  def: CityDef,
  theme: ThemeMode,
  animTime: number,
  vp: { x: number; y: number; w: number; h: number }
): void {
      g.clear();
  const gw = def.gateway;
  const rawEc = gw.edgeCorridor;
  if (!rawEc || rawEc.length < 2) return;
  // Safety guard: always orient corridor so index 0 is closest to gateway pos
  // and extendFar always projects outward away from land/islands.
  const dStart = Math.hypot(rawEc[0].x - gw.pos.x, rawEc[0].y - gw.pos.y);
  const dEnd = Math.hypot(rawEc[rawEc.length - 1].x - gw.pos.x, rawEc[rawEc.length - 1].y - gw.pos.y);
  const baseEc = dStart <= dEnd ? rawEc : [...rawEc].reverse();
      const vpMargin = 500;
  const needDist = Math.max(1600, Math.hypot(vp.w, vp.h) + vpMargin * 2);

  const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
  const easeIn = (t: number) => t * t;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

  const extendFar = (pts: Vec2[], bothSides: boolean): Vec2[] => {
    const out = pts.map((p) => ({ ...p }));
    const last = out[out.length - 1];
    const prev = out[out.length - 2];
    const d = Math.max(1, Math.hypot(last.x - prev.x, last.y - prev.y));
    out.push({
      x: last.x + ((last.x - prev.x) / d) * needDist,
      y: last.y + ((last.y - prev.y) / d) * needDist,
    });
    if (bothSides) {
      const p0 = out[0];
      const p1 = out[1];
      const d0 = Math.max(1, Math.hypot(p0.x - p1.x, p0.y - p1.y));
      out.unshift({
        x: p0.x + ((p0.x - p1.x) / d0) * needDist,
        y: p0.y + ((p0.y - p1.y) / d0) * needDist,
      });
    }
    return out;
  };

  const samplePoly = (pts: Vec2[], tRaw: number): { pos: Vec2; angle: number } => {
    const t = Math.max(0, Math.min(1, tRaw));
    let total = 0;
    const lens: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      lens.push(l);
      total += l;
    }
    let target = t * Math.max(1, total);
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] || i === lens.length - 1) {
        const frac = lens[i] > 0.001 ? target / lens[i] : 0;
        const a = pts[i];
        const b = pts[i + 1];
        return {
          pos: { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac },
          angle: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      target -= lens[i];
    }
    return { pos: pts[0], angle: 0 };
  };

  if (gw.kind === 'airport') {
    // Multi-phase 26s cycle with true forward-tangent taxiways & realistic gate pushback:
    // Approach -> Touchdown/Brake -> Forward Curved Exit Taxi -> Gate Dwell -> Pushback -> Forward Departure Taxi -> Takeoff Roll -> Climb-Out
    const cycle = ((animTime / 26) + 0.26) % 1;
    const gx = gw.pos.x;
    const gy = gw.pos.y;
    let px = gx;
    let py = gy - 48;
    let ang = 0;
    let altScale = 1;
    let showBeacon = false;
    let showLandingLights = false;
    let showContrails = false;

    const farLeft = gx - needDist;
    const farRight = gx + needDist;
    const exitTaxiPts: Vec2[] = [
      { x: gx + 128, y: gy - 48 },
      { x: gx + 150, y: gy - 32 },
      { x: gx + 132, y: gy - 18 },
      { x: gx + 38, y: gy - 18 },
      { x: gx + 16, y: gy - 12 },
    ];
    const departTaxiPts: Vec2[] = [
      { x: gx + 36, y: gy + 14 },
      { x: gx - 130, y: gy + 18 },
      { x: gx - 154, y: gy + 36 },
      { x: gx - 142, y: gy + 52 },
    ];

    if (cycle < 0.22) {
      // Final approach from west descending onto north runway
      const u = cycle / 0.22;
      px = lerp(farLeft, gx - 155, u);
      py = gy - 48;
      ang = 0;
      altScale = lerp(1.85, 1.0, u);
      showLandingLights = true;
    } else if (cycle < 0.34) {
      // Touchdown & smooth ease-out deceleration along north runway
      const u = easeOut((cycle - 0.22) / 0.12);
      px = lerp(gx - 155, gx + 128, u);
      py = gy - 48;
      ang = 0;
      altScale = 1.0;
      showLandingLights = u < 0.4;
    } else if (cycle < 0.46) {
      // Forward curved exit taxiway into terminal gate apron (nose tracks tangent)
      const u = (cycle - 0.34) / 0.12;
      const samp = samplePoly(exitTaxiPts, u);
      px = samp.pos.x;
      py = samp.pos.y;
      ang = samp.angle;
      altScale = 0.96;
      showBeacon = true;
    } else if (cycle < 0.58) {
      // Gate dwell facing terminal
      px = gx + 16;
      py = gy - 12;
      ang = Math.PI;
      altScale = 0.96;
      showBeacon = Math.sin(animTime * 6) > 0;
    } else if (cycle < 0.64) {
      // Realistic slow pushback onto inner taxiway (nose stays pointed at terminal)
      const u = (cycle - 0.58) / 0.06;
      px = lerp(gx + 16, gx + 36, u);
      py = lerp(gy - 12, gy + 14, u);
      ang = lerp(Math.PI, Math.PI * 0.92, u);
      altScale = 0.97;
      showBeacon = Math.sin(animTime * 9) > 0;
    } else if (cycle < 0.76) {
      // Forward taxi west along inner taxiway & U-turn onto south runway threshold
      const u = (cycle - 0.64) / 0.12;
      const samp = samplePoly(departTaxiPts, u);
      px = samp.pos.x;
      py = samp.pos.y;
      ang = samp.angle;
      altScale = 0.98;
      showBeacon = true;
    } else if (cycle < 0.84) {
      // Ease-in takeoff roll east along south runway
      const u = easeIn((cycle - 0.76) / 0.08);
      px = lerp(gx - 142, gx + 150, u);
      py = gy + 52;
      ang = 0;
      altScale = lerp(1.0, 1.07, Math.max(0, (u - 0.6) / 0.4));
      showLandingLights = true;
    } else {
      // Lift-off & climb-out past east map edge with faint contrails
      const u = (cycle - 0.84) / 0.16;
      px = lerp(gx + 150, farRight, u);
      py = gy + 52;
      ang = 0;
      altScale = lerp(1.07, 1.9, u);
      showContrails = true;
      showLandingLights = u < 0.3;
    }

    const drawScale = altScale * 1.24;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const xf = (lx: number, ly: number, sc = drawScale): [number, number] => [
      px + (lx * c - ly * s) * sc,
      py + (lx * s + ly * c) * sc,
    ];
    const shOff = 4 + (altScale - 0.96) * 40;
    const shAlpha = Math.max(0.12, 0.28 - (altScale - 1) * 0.14);

    // Subtle twin contrails during climb-out
    if (showContrails) {
      const trailLen = 140;
      g.beginPath();
      g.moveTo(...xf(-6, -9.5));
      g.lineTo(...xf(-6 - trailLen, -10.5));
      g.moveTo(...xf(-6, 9.5));
      g.lineTo(...xf(-6 - trailLen, 10.5));
      g.stroke({ width: 3.4, color: 0xf8fafc, alpha: theme === 'dark' ? 0.26 : 0.48, cap: 'round' });
    }

    // Grounded converging shadow (fuselage + swept wings + tail)
    g.beginPath();
    g.poly([
      px + shOff + (23 * c) * drawScale, py + shOff + (23 * s) * drawScale,
      px + shOff + (7 * c - 3 * s) * drawScale, py + shOff + (7 * s + 3 * c) * drawScale,
      px + shOff + (-10 * c - 24 * s) * drawScale, py + shOff + (-10 * s + 24 * c) * drawScale,
      px + shOff + (-13 * c - 22 * s) * drawScale, py + shOff + (-13 * s + 22 * c) * drawScale,
      px + shOff + (-6 * c - 3 * s) * drawScale, py + shOff + (-6 * s + 3 * c) * drawScale,
      px + shOff + (-16 * c - 2.6 * s) * drawScale, py + shOff + (-16 * s + 2.6 * c) * drawScale,
      px + shOff + (-22 * c - 10 * s) * drawScale, py + shOff + (-22 * s + 10 * c) * drawScale,
      px + shOff + (-23 * c) * drawScale, py + shOff + (-23 * s) * drawScale,
      px + shOff + (-22 * c + 10 * s) * drawScale, py + shOff + (-22 * s - 10 * c) * drawScale,
      px + shOff + (-16 * c + 2.6 * s) * drawScale, py + shOff + (-16 * s - 2.6 * c) * drawScale,
      px + shOff + (-6 * c + 3 * s) * drawScale, py + shOff + (-6 * s - 3 * c) * drawScale,
      px + shOff + (-13 * c + 22 * s) * drawScale, py + shOff + (-13 * s - 22 * c) * drawScale,
      px + shOff + (-10 * c + 24 * s) * drawScale, py + shOff + (-10 * s - 24 * c) * drawScale,
      px + shOff + (7 * c + 3 * s) * drawScale, py + shOff + (7 * s - 3 * c) * drawScale,
    ], true);
    g.fill({ color: 0x020617, alpha: shAlpha });

    // Warm forward landing light cones on approach & takeoff
    if (showLandingLights) {
      g.beginPath();
      g.poly([...xf(19, -2), ...xf(54, -14), ...xf(54, 14), ...xf(19, 2)], true);
      g.fill({ color: 0xfef08a, alpha: theme === 'dark' ? 0.22 : 0.14 });
    }

    // Wide-body swept main wings with wing-root fairings
    g.beginPath();
    g.poly([
      ...xf(7, 0),
      ...xf(4.5, -4.5),
      ...xf(-9.5, -24.5),
      ...xf(-13.8, -24.5),
      ...xf(-11.2, -19.5),
      ...xf(-5.8, -4.5),
      ...xf(-5.8, 4.5),
      ...xf(-11.2, 19.5),
      ...xf(-13.8, 24.5),
      ...xf(-9.5, 24.5),
      ...xf(4.5, 4.5),
    ], true);
    g.fill({ color: 0xe2e8f0, alpha: 0.99 });
    g.stroke({ width: 1.0, color: 0x475569, alpha: 0.65 });

    // Trailing-edge flap seams & upturned livery winglets
    g.beginPath();
    g.moveTo(...xf(-4.8, -5.5));
    g.lineTo(...xf(-10.8, -19.5));
    g.moveTo(...xf(-4.8, 5.5));
    g.lineTo(...xf(-10.8, 19.5));
    g.stroke({ width: 0.85, color: 0x64748b, alpha: 0.55 });
    g.beginPath();
    g.poly([...xf(-10.5, -24.5), ...xf(-13.8, -24.5), ...xf(-13.2, -22.2), ...xf(-10.0, -22.2)], true);
    g.poly([...xf(-10.5, 24.5), ...xf(-13.8, 24.5), ...xf(-13.2, 22.2), ...xf(-10.0, 22.2)], true);
    g.fill(0x0284c7);

    // Under-wing twin turbofan nacelles (pylon + cowl + dark fan core + exhaust)
    for (const side of [-1, 1]) {
      const ey = side * 9.5;
      g.beginPath();
      g.poly([...xf(2.6, ey - 1.7), ...xf(-4.8, ey - 1.4), ...xf(-4.8, ey + 1.4), ...xf(2.6, ey + 1.7)], true);
      g.fill(0xcbd5e1);
      g.stroke({ width: 0.8, color: 0x334155, alpha: 0.7 });
      g.beginPath();
      g.poly([...xf(2.8, ey - 1.25), ...xf(1.6, ey - 1.25), ...xf(1.6, ey + 1.25), ...xf(2.8, ey + 1.25)], true);
      g.fill(0x0f172a);
      g.beginPath();
      g.poly([...xf(-4.8, ey - 1.0), ...xf(-6.2, ey - 0.7), ...xf(-6.2, ey + 0.7), ...xf(-4.8, ey + 1.0)], true);
      g.fill(0x475569);
    }

    // Swept horizontal tailplane stabilizers
    g.beginPath();
    g.poly([
      ...xf(-14, 0),
      ...xf(-20.5, -10.5),
      ...xf(-23, -10.5),
      ...xf(-19.5, 0),
      ...xf(-23, 10.5),
      ...xf(-20.5, 10.5),
    ], true);
    g.fill(0xe2e8f0);
    g.stroke({ width: 0.9, color: 0x475569, alpha: 0.6 });

    // Wide-body tapered fuselage
    g.beginPath();
    g.poly([
      ...xf(23, 0),
      ...xf(19.5, -2.2),
      ...xf(13, -3.5),
      ...xf(6, -3.8),
      ...xf(-12, -3.4),
      ...xf(-18, -2.1),
      ...xf(-23, 0),
      ...xf(-18, 2.1),
      ...xf(-12, 3.4),
      ...xf(6, 3.8),
      ...xf(13, 3.5),
      ...xf(19.5, 2.2),
    ], true);
    g.fill(0xf8fafc);
    g.stroke({ width: 1.05, color: 0x475569, alpha: 0.6 });

    // Subtle fuselage crown highlight + cyan livery cheatline stripes
    g.beginPath();
    g.poly([...xf(16, -0.9), ...xf(-13, -0.9), ...xf(-13, 0.9), ...xf(16, 0.9)], true);
    g.fill({ color: 0xffffff, alpha: 0.9 });
    g.beginPath();
    g.poly([...xf(13.5, -3.1), ...xf(-12.5, -2.8), ...xf(-12.5, -2.1), ...xf(13.5, -2.4)], true);
    g.poly([...xf(13.5, 3.1), ...xf(-12.5, 2.8), ...xf(-12.5, 2.1), ...xf(13.5, 2.4)], true);
    g.fill({ color: 0x0284c7, alpha: 0.78 });

    // Multi-pane dark cockpit windshield
    g.beginPath();
    g.poly([...xf(19.8, 0), ...xf(16.6, -2.2), ...xf(15.6, -1.6), ...xf(17.1, 0), ...xf(15.6, 1.6), ...xf(16.6, 2.2)], true);
    g.fill(0x0f172a);

    // Vertical tailfin with livery dorsal accent
    g.beginPath();
    g.poly([...xf(-11.5, 0), ...xf(-22.5, -1.7), ...xf(-23.2, 0), ...xf(-22.5, 1.7)], true);
    g.fill(0x0284c7);

    // Navigation strobes: port red, starboard green, white tail strobe
    const strobeOn = Math.sin(animTime * 9) > 0.35;
    g.beginPath();
    g.circle(...xf(-11.5, -24.0), 1.6 * drawScale);
    g.fill(0xef4444);
    g.beginPath();
    g.circle(...xf(-11.5, 24.0), 1.6 * drawScale);
    g.fill(0x10b981);
    if (strobeOn || showBeacon) {
      g.beginPath();
      g.circle(...xf(-22.6, 0), 1.5 * drawScale);
      g.fill(showBeacon ? 0xfbbf24 : 0xffffff);
    }
    return;
  }

  if (gw.kind === 'euro-rail') {
    // Multi-phase 16s cycle: Arrive -> Ease-out Brake -> Platform Dwell -> Ease-in Accelerate Out
    const ec = extendFar(baseEc, false);
    const cycle = (animTime / 16) % 1;
    let t = 0;
    let dirFlip = false;
    if (cycle < 0.34) {
      t = 1 - easeOut(cycle / 0.34);
      dirFlip = true;
    } else if (cycle < 0.62) {
      t = 0;
    } else {
      t = easeIn((cycle - 0.62) / 0.38);
    }
    const { pos, angle } = samplePoly(ec, t);
    const ang = dirFlip ? angle + Math.PI : angle;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const xf = (lx: number, ly: number): [number, number] => [pos.x + lx * c - ly * s, pos.y + lx * s + ly * c];
    // 4-car sleek articulated Euro-Rail express matching in-game rail aesthetic
    const cars = [-46, -15, 16, 47];
    for (let i = 0; i < cars.length; i++) {
      const off = cars[i];
      const isHead = i === cars.length - 1;
      const isTail = i === 0;
      const nosePts: [number, number] = isHead ? xf(off + 17, 0) : xf(off + 13, 0);
      g.beginPath();
      if (isHead) {
        g.poly([...xf(off - 13, -5.8), ...xf(off + 10, -5.8), ...nosePts, ...xf(off + 10, 5.8), ...xf(off - 13, 5.8)], true);
      } else if (isTail) {
        g.poly([...xf(off - 16, 0), ...xf(off - 10, -5.8), ...xf(off + 13, -5.8), ...xf(off + 13, 5.8), ...xf(off - 10, 5.8)], true);
      } else {
        g.poly([...xf(off - 13, -5.8), ...xf(off + 13, -5.8), ...xf(off + 13, 5.8), ...xf(off - 13, 5.8)], true);
      }
      g.fill({ color: 0xe2e8f0, alpha: 0.98 });
      g.stroke({ width: 1.5, color: 0xf59e0b, alpha: 0.95 });
      // Dark window ribbon
      g.beginPath();
      g.poly([...xf(off - 9, -2.5), ...xf(off + 9, -2.5), ...xf(off + 9, 2.5), ...xf(off - 9, 2.5)], true);
      g.fill({ color: 0x0f172a, alpha: 0.78 });
    }
    return;
  }

  if (gw.kind === 'cruise-port') {
    // Multi-phase 22s cycle: Sail In -> Ease-out Dock at berth (y+72) -> Dwell -> Depart Out
    const ec = extendFar(baseEc, false);
    const cycle = (animTime / 22) % 1;
    let t = 0;
    let moving = 0;
    let inbound = true;
    if (cycle < 0.36) {
      const u = cycle / 0.36;
      t = 1 - easeOut(u);
      moving = 1 - u;
      inbound = true;
    } else if (cycle < 0.64) {
      t = 0;
      moving = 0;
      inbound = true;
    } else {
      const u = (cycle - 0.64) / 0.36;
      t = easeIn(u);
      moving = u;
      inbound = false;
    }
    const { pos, angle } = samplePoly(ec, t);
    const dockedPos = t < 0.002 ? { x: gw.pos.x, y: gw.pos.y + 72 } : pos;
    const ang = t < 0.002 ? 0 : inbound ? angle + Math.PI : angle;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const xf = (lx: number, ly: number): [number, number] => [
      dockedPos.x + lx * c - ly * s,
      dockedPos.y + lx * s + ly * c,
    ];
    // Dynamic V-wake fading out when docked
    if (moving > 0.08) {
      g.beginPath();
      g.moveTo(...xf(-46, -8)).lineTo(...xf(-46 - 44 * moving, -22 * moving));
      g.moveTo(...xf(-46, 8)).lineTo(...xf(-46 - 44 * moving, 22 * moving));
      g.stroke({ width: 2.4, color: 0xe0f2fe, alpha: 0.45 * moving });
    }
    // Drop shadow
    const shx = 4;
    const shy = 6;
    const xfs = (lx: number, ly: number): [number, number] => [
      dockedPos.x + lx * c - ly * s + shx,
      dockedPos.y + lx * s + ly * c + shy,
    ];
    g.beginPath();
    g.poly([...xfs(-54, -14), ...xfs(38, -14), ...xfs(62, 0), ...xfs(38, 14), ...xfs(-54, 14)], true);
    g.fill({ color: 0x02060c, alpha: theme === 'dark' ? 0.36 : 0.16 });
    // Full luxury cruise liner hull matching in-game ferry aesthetic
    g.beginPath();
    g.poly([...xf(-54, -14), ...xf(38, -14), ...xf(62, 0), ...xf(38, 14), ...xf(-54, 14)], true);
    g.fill({ color: 0xf8fafc, alpha: 0.98 });
    g.stroke({ width: 2.0, color: 0xfbbf24, alpha: 0.9 });
    // Tiered upper deck
    g.beginPath();
    g.poly([...xf(-44, -9.5), ...xf(30, -9.5), ...xf(40, 0), ...xf(30, 9.5), ...xf(-44, 9.5)], true);
    g.fill({ color: 0xe2e8f0, alpha: 0.98 });
    // Pool decks (teal)
    g.beginPath();
    g.poly([...xf(-16, -5.5), ...xf(6, -5.5), ...xf(6, 5.5), ...xf(-16, 5.5)], true);
    g.fill(0x0d9488);
    // Twin funnels
    for (const fx of [-36, -24]) {
      g.beginPath();
      g.poly([...xf(fx, -4.5), ...xf(fx + 8, -4.5), ...xf(fx + 8, 4.5), ...xf(fx, 4.5)], true);
      g.fill(0x1e3a5f);
      g.stroke({ width: 1.2, color: 0xfbbf24 });
    }
    // Bridge glass
    g.beginPath();
    g.poly([...xf(26, -7), ...xf(33, -5), ...xf(33, 5), ...xf(26, 7)], true);
    g.fill(0x0f172a);
    return;
  }

  if (gw.kind === 'highway-bridge') {
    const ec = extendFar(baseEc, false);
    // Continuous staggered bidirectional traffic streams entering & exiting off-screen
    for (let i = 0; i < 6; i++) {
      const outgoing = i % 2 === 0;
      const speed = outgoing ? 0.13 : 0.115;
      const rawT = (animTime * speed + i * 0.17) % 1;
      const pT = outgoing ? rawT : 1 - rawT;
      const { pos, angle } = samplePoly(ec, pT);
      const dirAng = outgoing ? angle : angle + Math.PI;
      const c = Math.cos(dirAng);
      const s = Math.sin(dirAng);
      const laneOff = outgoing ? 8 : -8;
      const cx = pos.x - Math.sin(angle) * laneOff;
      const cy = pos.y + Math.cos(angle) * laneOff;
      g.beginPath();
      g.poly([
        cx + c * -7 - s * -3.1, cy + s * -7 + c * -3.1,
        cx + c * 7 - s * -3.1, cy + s * 7 + c * -3.1,
        cx + c * 7 - s * 3.1, cy + s * 7 + c * 3.1,
        cx + c * -7 - s * 3.1, cy + s * -7 + c * 3.1,
      ], true);
      g.fill({ color: outgoing ? 0x38bdf8 : 0xfbbf24, alpha: 0.94 });
    }
  }
}
