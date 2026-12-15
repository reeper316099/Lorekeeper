import { useId, useState } from 'react';

/**
 * Small SVG/CSS charts coloured only from design tokens (--chart-*, --status-*), so they follow
 * the theme and the user's accent. Each chart has a text alternative (role="img" + label, titles
 * and a visible legend or value list).
 */

export function Sparkline({
  values,
  width = 120,
  height = 36,
  label = 'Activity over the last 30 days',
}: {
  values: number[];
  width?: number;
  height?: number;
  label?: string;
}) {
  const id = useId();
  const max = Math.max(1, ...values);
  const step = width / Math.max(1, values.length - 1);
  const pts = values.map(
    (v, i) => `${(i * step).toFixed(1)},${(height - 3 - (v / max) * (height - 6)).toFixed(1)}`,
  );
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${pts.join(' ')} ${width},${height}`} fill={`url(#${id})`} />
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke="var(--chart-1)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface Slice {
  label: string;
  value: number;
  color: string;
}

export function Donut({
  slices,
  size = 168,
  centerLabel,
  label = 'Status breakdown',
}: {
  slices: Slice[];
  size?: number;
  centerLabel?: string;
  label?: string;
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const stroke = 16;
  const r = size / 2 - stroke;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-hover)"
          strokeWidth={stroke}
        />
        {total > 0 &&
          slices
            .filter((s) => s.value > 0)
            .map((s) => {
              const len = (s.value / total) * c;
              const gap = slices.filter((x) => x.value > 0).length > 1 ? 3 : 0;
              const el = (
                <circle
                  key={s.label}
                  className="slice"
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={stroke}
                  strokeLinecap="butt"
                  strokeDasharray={`${Math.max(0, len - gap)} ${c - len + gap}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                >
                  <title>{`${s.label}: ${s.value}`}</title>
                </circle>
              );
              offset += len;
              return el;
            })}
        <text
          x="50%"
          y="49%"
          textAnchor="middle"
          fontSize="28"
          fontWeight="700"
          fill="var(--text)"
          fontFamily="var(--font-display)"
        >
          {total}
        </text>
        <text x="50%" y="62%" textAnchor="middle" fontSize="12" fill="var(--text-muted)">
          {centerLabel ?? 'titles'}
        </text>
      </svg>
      <ul className="chart-legend">
        {slices.map((s) => (
          <li key={s.label}>
            <span className="cat-dot" style={{ background: s.color }} aria-hidden="true" />
            {s.label}
            <span className="value">
              {s.value}
              {total > 0 && (
                <span className="sr-only"> ({Math.round((s.value / total) * 100)}%)</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VBars({
  data,
  height = 140,
  label = 'Distribution',
}: {
  data: { label: string; value: number }[];
  height?: number;
  label?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div
      className="vbars"
      role="img"
      aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
      style={{ height: height + 40 }}
    >
      {data.map((d, i) => (
        <div key={d.label} className="vbar" title={`${d.label}: ${d.value}`}>
          <span className="t-num">{d.value || ''}</span>
          <span
            className={`vbar-fill ${d.value ? 'on' : ''}`}
            style={
              { height: Math.max(4, (d.value / max) * height), '--i': i } as React.CSSProperties
            }
          />
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function HBars({
  data,
  onPick,
}: {
  data: { label: string; value: number; color?: string }[];
  onPick?: (label: string) => void;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="hbars">
      {data.map((d) => (
        <button
          key={d.label}
          type="button"
          className="hbar"
          onClick={() => onPick?.(d.label)}
          disabled={!onPick}
          title={`${d.label}: ${d.value}`}
        >
          <span className="truncate">{d.label}</span>
          <span className="progress sm" aria-hidden="true">
            <i style={{ width: `${(d.value / max) * 100}%`, background: d.color ?? undefined }} />
          </span>
          <span className="value">{d.value}</span>
        </button>
      ))}
    </div>
  );
}

const heat = (n: number, max: number) =>
  n
    ? `color-mix(in oklab, var(--chart-2) ${Math.round(25 + (n / max) * 75)}%, var(--surface-hover))`
    : 'var(--surface-hover)';

/** Activity heatmap (last ~26 weeks) from { 'YYYY-MM-DD': count }. */
export function Heatmap({ data, weeks = 26 }: { data: Record<string, number>; weeks?: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - (weeks * 7 - 1) - today.getDay());
  const max = Math.max(1, ...Object.values(data));
  const cols: { key: string; n: number }[][] = [];
  let total = 0;
  for (let w = 0; w < weeks + 1; w++) {
    const col: { key: string; n: number }[] = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setDate(start.getDate() + w * 7 + d);
      if (dt > today) break;
      const key = dt.toISOString().slice(0, 10);
      const n = data[key] ?? 0;
      total += n;
      col.push({ key, n });
    }
    cols.push(col);
  }
  return (
    <div>
      <div
        className="heatmap"
        style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`Activity heatmap: ${total} updates in the last ${weeks} weeks`}
      >
        {cols.map((col, i) => (
          <div key={i} className="heatmap-col">
            {col.map((c) => (
              <span
                key={c.key}
                className="heatmap-cell"
                onMouseEnter={() => setHover(`${c.key}: ${c.n} update${c.n === 1 ? '' : 's'}`)}
                onMouseLeave={() => setHover(null)}
                style={{ background: heat(c.n, max) }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heatmap-foot">
        <span>{hover ?? `${total} update${total === 1 ? '' : 's'} in ${weeks} weeks`}</span>
        <span className="heatmap-scale" aria-hidden="true">
          Less
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <i key={f} style={{ background: heat(f * max, max) }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
