import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { readableTextColor, type Entry, type Status } from '@lorekeeper/shared';
import { coverUrl } from '../../lib/api';
import { CountUp } from '../CountUp';
import { Icon, type IconName } from './Icon';

/* ---------------- statuses ---------------- */

export const STATUS_ORDER: Status[] = [
  'in_progress',
  'planned',
  'completed',
  'on_hold',
  'dropped',
  'repeating',
];
export const GENERIC_STATUS: Record<Status, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  completed: 'Completed',
  on_hold: 'On hold',
  dropped: 'Dropped',
  repeating: 'Repeating',
};
/** Solid status colour for charts and dots (a CSS var, so it follows the theme). */
export const statusColor = (s: string) => `var(--status-${s}, var(--text-muted))`;

/* ---------------- badges & chips ---------------- */

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'violet';

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className = '',
  title,
}: {
  tone?: Tone;
  icon?: IconName;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span className={`badge tone-${tone} ${className}`.trim()} title={title}>
      {icon && <Icon name={icon} size={12} strokeWidth={2.4} />}
      {children}
    </span>
  );
}

/** Status pill with a coloured dot; label comes from the library's own status names. */
export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span className={`badge status status-${status}`}>
      <span className="dot" aria-hidden="true" />
      {label}
    </span>
  );
}

/** Tag-like chip, optionally removable. */
export function Chip({
  children,
  onRemove,
  removeLabel,
  color,
}: {
  children: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  color?: string;
}) {
  return (
    <span className="chip tag">
      {color && <span className="cat-dot" style={{ background: color }} aria-hidden="true" />}
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={removeLabel ?? 'Remove'}>
          <Icon name="close" size={12} />
        </button>
      )}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd>{children}</kbd>;
}

/* ---------------- progress ---------------- */

export function ProgressBar({
  value,
  max,
  label,
  tone = 'primary',
  size = 'md',
}: {
  value: number;
  max: number;
  label: string;
  tone?: 'primary' | 'success' | 'info' | 'warning';
  size?: 'sm' | 'md';
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <span
      className={`progress tone-${tone} ${size}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}

/* ---------------- covers & avatars ---------------- */

export function initials(title: string): string {
  const words = title
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  return ((words[0]?.[0] ?? '?') + (words[1]?.[0] ?? '')).toUpperCase();
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
const COVER_MIX = [
  'var(--accent)',
  'var(--secondary)',
  'var(--info)',
  'var(--violet)',
  'var(--shade)',
];

/**
 * Cover art. Real art when the title has a linked cover; otherwise a generated cover: the category
 * colour blended toward a per-title hue (so neighbours in one category still look different), a
 * soft light bloom and the title's initials.
 */
export function Cover({
  entry,
  color,
  size = 36,
  radius,
  className = '',
}: {
  entry: Pick<Entry, 'title'> & { external?: { cover?: string }; cover?: string | null };
  color: string;
  size?: number | 'fill';
  radius?: number;
  className?: string;
}) {
  const file = entry.external?.cover ?? entry.cover ?? null;
  const [failed, setFailed] = useState(false);
  const h = hash(entry.title);
  const angle = 120 + (h % 90);
  const mixWith = COVER_MIX[h % COVER_MIX.length];
  const amount = 42 + (h % 30);
  const fill = size === 'fill';
  const px = fill ? undefined : size;
  return (
    <span
      className={`cover ${fill ? 'fill' : ''} ${className}`.trim()}
      style={{
        width: px,
        height: px ? Math.round(px * 1.4) : undefined,
        borderRadius: radius,
        fontSize: px ? Math.max(10, Math.round(px * 0.34)) : undefined,
        background: `radial-gradient(120% 80% at 20% 0%, var(--art-shine), transparent 55%), linear-gradient(${angle}deg, ${color}, color-mix(in oklab, ${color} ${amount}%, ${mixWith}))`,
        color: readableTextColor(color),
      }}
      aria-hidden="true"
    >
      {file && !failed ? (
        <img src={coverUrl(file)} onError={() => setFailed(true)} alt="" loading="lazy" />
      ) : (
        <span className="cover-initials">{initials(entry.title)}</span>
      )}
    </span>
  );
}

/** Round initials avatar (used for AniList accounts and small identity marks). */
export function Avatar({ name, src, size = 32 }: { name: string; src?: string; size?: number }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

/* ---------------- cards ---------------- */

export function Card({
  title,
  icon,
  action,
  children,
  className = '',
  span,
  description,
}: {
  title?: ReactNode;
  icon?: IconName;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Column span inside a .card-grid. */
  span?: 1 | 2 | 3;
  description?: ReactNode;
}) {
  return (
    <section className={`card ${span ? `span-${span}` : ''} ${className}`.trim()}>
      {(title || action) && (
        <header className="card-head">
          <div className="card-title">
            {icon && (
              <span className="card-icon">
                <Icon name={icon} size={16} />
              </span>
            )}
            <div>
              {title && <h3>{title}</h3>}
              {description && <p className="card-desc">{description}</p>}
            </div>
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** Headline number. Clickable when onClick is given (then it's a real button). */
export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  onClick,
  children,
}: {
  label: string;
  value: number | string;
  hint?: ReactNode;
  icon?: IconName;
  tone?: Tone;
  onClick?: () => void;
  children?: ReactNode;
}) {
  const body = (
    <>
      <span className="stat-top">
        <span className="t-caption">{label}</span>
        {icon && (
          <span className={`stat-icon tone-${tone}`}>
            <Icon name={icon} size={16} />
          </span>
        )}
      </span>
      <span className={`stat-value t-num tone-${tone}`}>
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </span>
      {hint && <span className="stat-hint">{hint}</span>}
      {children}
    </>
  );
  return onClick ? (
    <button type="button" className="stat interactive" onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className="stat">{body}</div>
  );
}

/* ---------------- headers ---------------- */

export function PageHeader({
  title,
  eyebrow,
  description,
  actions,
  children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Optional row below the title (tabs, filters). */
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-main">
        <div className="page-header-text">
          {eyebrow && <div className="t-caption page-eyebrow">{eyebrow}</div>}
          <h1>{title}</h1>
          {description && <p className="page-desc">{description}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/* ---------------- tabs & segmented ---------------- */

/** Animated tablist. Content is rendered by the caller (keyed off `value`). */
export function Tabs<T extends string>({
  label,
  value,
  onChange,
  tabs,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: ReactNode; count?: number }[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el) setInd({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, tabs.length]);
  const move = (dir: 1 | -1) => {
    const i = tabs.findIndex((t) => t.value === value);
    const next = tabs[(i + dir + tabs.length) % tabs.length]!;
    onChange(next.value);
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus(),
    );
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={ref}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1}
          onClick={() => onChange(t.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') move(1);
            else if (e.key === 'ArrowLeft') move(-1);
          }}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-count t-num">{t.count}</span>}
        </button>
      ))}
      <span
        className="tab-indicator"
        style={{ transform: `translateX(${ind.left}px)`, width: ind.width }}
      />
    </div>
  );
}

/** Segmented control: a small group of mutually exclusive toggle buttons (aria-pressed). */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  size = 'md',
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: IconName; ariaLabel?: string }[];
  size?: 'sm' | 'md';
}) {
  return (
    <div className={`seg ${size}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          aria-label={o.ariaLabel}
          onClick={() => onChange(o.value)}
        >
          {o.icon && <Icon name={o.icon} size={15} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
