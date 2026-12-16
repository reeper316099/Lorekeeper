import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Friendly empty state: an illustrated icon badge, a title, a line of help and actions. */
export function Empty({
  title,
  children,
  icon = 'book',
  actions,
  compact,
}: {
  title: string;
  children?: ReactNode;
  icon?: IconName;
  actions?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty ${compact ? 'compact' : ''}`}>
      <div className="empty-art" aria-hidden="true">
        <span className="empty-ring" />
        <span className="empty-badge">
          <Icon name={icon} size={compact ? 20 : 26} />
        </span>
      </div>
      <h2>{title}</h2>
      {children && <div className="empty-text">{children}</div>}
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  );
}

/** Error state with a retry action. Announced politely to screen readers. */
export function ErrorState({
  title,
  children,
  actions,
  icon = 'warning',
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="empty error-state" role="alert">
      <div className="empty-art" aria-hidden="true">
        <span className="empty-badge danger">
          <Icon name={icon} size={26} />
        </span>
      </div>
      <h2>{title}</h2>
      {children && <div className="empty-text">{children}</div>}
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  );
}

/** A placeholder block that pulses. */
export function Skeleton({
  height = 16,
  width,
  radius,
  className = '',
}: {
  height?: number | string;
  width?: number | string;
  radius?: number;
  className?: string;
}) {
  return (
    <span
      className={`skeleton ${className}`.trim()}
      style={{ height, width, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

/** Wraps skeletons so assistive tech hears one "Loading …" instead of many blank shapes. */
export function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Placeholder table rows (cover + lines), used while a list loads. */
export function SkeletonRows({ rows = 8 }: { rows?: number }) {
  return (
    <div className="skeleton-rows">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton-row" style={{ opacity: 1 - i * (0.7 / rows) }}>
          <Skeleton width={34} height={46} radius={8} />
          <div className="skeleton-lines">
            <Skeleton width={`${40 + ((i * 17) % 35)}%`} height={12} />
            <Skeleton width={`${20 + ((i * 11) % 20)}%`} height={10} />
          </div>
          <Skeleton width={88} height={22} radius={999} />
        </div>
      ))}
    </div>
  );
}
