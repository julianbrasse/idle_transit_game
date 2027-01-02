import { useId, useState, type PointerEvent } from 'react';
import { EmptyState } from './kit';

export type HistoryRange = '5m' | '1h' | '24h';

interface HistorySparklineProps {
  buckets?: Array<{ cashPerMin: number; ridersPerMin: number }>;
  height?: number;
  range?: HistoryRange;
  label?: string;
  compact?: boolean;
}

const RANGE_META: Record<
  HistoryRange,
  { stepSec: number; updateLabel: string; leftAxis: string; centerLabel: string }
> = {
  '5m': {
    stepSec: 10,
    updateLabel: '10s',
    leftAxis: '-5m',
    centerLabel: '10s samples · dual-axis',
  },
  '1h': {
    stepSec: 120,
    updateLabel: '2m',
    leftAxis: '-1h',
    centerLabel: '2m avg · dual-axis',
  },
  '24h': {
    stepSec: 3600,
    updateLabel: '1h',
    leftAxis: '-24h',
    centerLabel: '1h avg · dual-axis',
  },
};

function formatOffset(stepsFromEnd: number, stepSec: number): string {
  if (stepsFromEnd <= 0) return 'Now';
  const totalSec = stepsFromEnd * stepSec;
  if (totalSec < 60) return `-${totalSec}s`;
  if (totalSec < 3600) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return secs === 0 ? `-${mins}m` : `-${mins}m ${secs}s`;
  }
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.round((totalSec % 3600) / 60);
  return mins === 0 ? `-${hrs}h` : `-${hrs}h ${mins}m`;
}

export function HistorySparkline({
  buckets = [],
  height = 88,
  range = '5m',
  label,
  compact = false,
}: HistorySparklineProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, '');
  const meta = RANGE_META[range];
  const displayLabel = label ?? range;

  if (buckets.length < 2) {
    return (
      <EmptyState
        compact
        title={`Collecting ${displayLabel} data (${buckets.length}/2) — updates every ${meta.updateLabel}`}
      />
    );
  }

  const w = 320;
  const padX = 6;
  const padY = 6;
  const innerW = w - padX * 2;
  const innerH = height - padY * 2;

  const cashVals = buckets.map((b) => Math.max(0, Math.round(b.cashPerMin)));
  const riderVals = buckets.map((b) => Math.max(0, Math.round(b.ridersPerMin)));

  const peakCashRaw = Math.max(...cashVals);
  const peakRidersRaw = Math.max(...riderVals);
  const maxCash = Math.max(10, peakCashRaw);
  const maxRiders = Math.max(10, peakRidersRaw);

  const avgCash = Math.round(cashVals.reduce((s, v) => s + v, 0) / cashVals.length);
  const avgRiders = Math.round(riderVals.reduce((s, v) => s + v, 0) / riderVals.length);

  const last = buckets[buckets.length - 1];
  const lastCash = Math.round(last.cashPerMin);
  const lastRiders = Math.round(last.ridersPerMin);

  const getX = (i: number) => padX + (i / Math.max(1, buckets.length - 1)) * innerW;
  const getY = (val: number, maxVal: number) =>
    padY + innerH - (Math.max(0, val) / maxVal) * innerH;

  const toPath = (vals: number[], maxVal: number) =>
    vals
      .map((val, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(val, maxVal).toFixed(1)}`)
      .join(' ');

  const cashPath = toPath(cashVals, maxCash);
  const riderPath = toPath(riderVals, maxRiders);
  const baselineY = padY + innerH;
  const areaPath = `${cashPath} L${getX(cashVals.length - 1).toFixed(1)},${baselineY.toFixed(1)} L${getX(0).toFixed(1)},${baselineY.toFixed(1)} Z`;

  const handlePointer = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(rel * (buckets.length - 1));
    setHoverIdx(idx);
  };

  const activeIdx = hoverIdx !== null ? Math.max(0, Math.min(buckets.length - 1, hoverIdx)) : null;
  const activeX = activeIdx !== null ? getX(activeIdx) : 0;
  const activeCash = activeIdx !== null ? cashVals[activeIdx] : 0;
  const activeRiders = activeIdx !== null ? riderVals[activeIdx] : 0;
  const activeOffsetLabel =
    activeIdx !== null ? formatOffset(buckets.length - 1 - activeIdx, meta.stepSec) : '';

  return (
    <div className="it-spark">
      <div className="it-spark-legend mono">
        <span className="it-spark-series">
          <span className="it-spark-dot it-spark-dot--cash" aria-hidden="true" />
          <span className="it-spark-series-name">Cash/min:</span>
          <span className="it-spark-series-stats">
            <strong style={{ color: 'var(--signal-emerald)' }}>Now ${lastCash.toLocaleString()}</strong>
            {!compact && <> · Avg ${avgCash.toLocaleString()}</>}
            {' · '}Peak ${peakCashRaw.toLocaleString()}
          </span>
        </span>
        <span className="it-spark-series">
          <span className="it-spark-dot it-spark-dot--riders" aria-hidden="true" />
          <span className="it-spark-series-name">Riders/min:</span>
          <span className="it-spark-series-stats">
            <strong style={{ color: 'var(--signal-cyan)' }}>Now {lastRiders.toLocaleString()}</strong>
            {!compact && <> · Avg {avgRiders.toLocaleString()}</>}
            {' · '}Peak {peakRidersRaw.toLocaleString()}
          </span>
        </span>
      </div>

      <div className="it-spark-frame">
        <div className="it-spark-axis-row mono" aria-hidden="true">
          <span style={{ color: 'var(--signal-emerald)' }}>${maxCash.toLocaleString()}/m</span>
          <span style={{ color: 'var(--signal-cyan)' }}>{maxRiders.toLocaleString()} r/m</span>
        </div>
        <svg
          viewBox={`0 0 ${w} ${height}`}
          style={{ height }}
          className="it-spark-svg"
          preserveAspectRatio="none"
          role="img"
          aria-label={`${displayLabel} cash per minute and riders per minute dual-axis history`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--signal-emerald)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--signal-emerald)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1={padX} y1={padY} x2={w - padX} y2={padY} stroke="var(--border-steel)" strokeDasharray="3 4" strokeWidth="1" />
          <line x1={padX} y1={padY + innerH * 0.5} x2={w - padX} y2={padY + innerH * 0.5} stroke="var(--border-steel)" strokeDasharray="3 4" strokeWidth="1" />
          <line x1={padX} y1={baselineY} x2={w - padX} y2={baselineY} stroke="var(--border-steel)" strokeDasharray="3 4" strokeWidth="1" />
          <path d={areaPath} fill={`url(#${gradId})`} />
          <path d={riderPath} fill="none" stroke="var(--signal-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
          <path d={cashPath} fill="none" stroke="var(--signal-emerald)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          {activeIdx !== null && (
            <>
              <line
                x1={activeX}
                y1={padY}
                x2={activeX}
                y2={baselineY}
                stroke="var(--text-secondary)"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
              <circle
                cx={activeX}
                cy={getY(activeRiders, maxRiders)}
                r="3.5"
                fill="var(--signal-cyan)"
                stroke="var(--surface-well)"
                strokeWidth="1.5"
              />
              <circle
                cx={activeX}
                cy={getY(activeCash, maxCash)}
                r="4"
                fill="var(--signal-emerald)"
                stroke="var(--surface-well)"
                strokeWidth="1.5"
              />
            </>
          )}
        </svg>
      </div>

      {activeIdx !== null && (
        <div className="it-spark-scrub mono" aria-live="polite">
          <span style={{ color: 'var(--text-secondary)' }}>{activeOffsetLabel}</span>
          <span style={{ color: 'var(--signal-emerald)' }}>${activeCash.toLocaleString()}/m</span>
          <span style={{ color: 'var(--signal-cyan)' }}>{activeRiders.toLocaleString()} r/m</span>
        </div>
      )}

      <div className="it-spark-footer mono">
        <span>{meta.leftAxis}</span>
        <span className="it-spark-footer-mid">{meta.centerLabel}</span>
        <span>Now</span>
      </div>
    </div>
  );
}
