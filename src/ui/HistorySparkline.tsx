interface HistorySparklineProps {
  buckets?: Array<{ cashPerMin: number; ridersPerMin: number }>;
  height?: number;
  label?: string;
}

export function HistorySparkline({
  buckets = [],
  height = 64,
  label = '5-min',
}: HistorySparklineProps) {
  if (buckets.length < 2) {
    return (
      <div className="sparkline-empty mono">
        Collecting {label} telemetry ({buckets.length}/2 samples)...
      </div>
    );
  }
  const w = 320;
  const pad = 6;
  const innerW = w - pad * 2;
  const innerH = height - pad * 2;
  const maxCash = Math.max(10, ...buckets.map((b) => b.cashPerMin));
  const maxRiders = Math.max(10, ...buckets.map((b) => b.ridersPerMin));

  const toPath = (vals: number[], maxVal: number) =>
    vals
      .map((val, i) => {
        const x = pad + (i / Math.max(1, vals.length - 1)) * innerW;
        const y = pad + innerH - (Math.max(0, val) / maxVal) * innerH;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const cashPath = toPath(buckets.map((b) => b.cashPerMin), maxCash);
  const riderPath = toPath(buckets.map((b) => b.ridersPerMin), maxRiders);
  const last = buckets[buckets.length - 1];

  return (
    <div className="sparkline-wrap">
      <div className="sparkline-legend mono">
        <span style={{ color: 'var(--signal-emerald)' }}>
          ● ${last.cashPerMin.toLocaleString()}/m <em style={{ opacity: 0.7 }}>(pk ${maxCash.toLocaleString()})</em>
        </span>
        <span style={{ color: 'var(--signal-cyan)' }}>
          ● {last.ridersPerMin.toLocaleString()} r/m <em style={{ opacity: 0.7 }}>(pk {maxRiders.toLocaleString()})</em>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${height}`}
        className="sparkline-svg"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${label} cash and ridership history`}
      >
        <line x1={pad} y1={pad + innerH * 0.5} x2={w - pad} y2={pad + innerH * 0.5} stroke="var(--border-steel)" strokeDasharray="3 4" strokeWidth="1" />
        <path d={riderPath} fill="none" stroke="var(--signal-cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />
        <path d={cashPath} fill="none" stroke="var(--signal-emerald)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
