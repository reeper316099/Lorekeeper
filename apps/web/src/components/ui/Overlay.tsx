import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useFocusTrap } from '../../lib/focus';
import { useUI } from '../../lib/store';
import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';

/** Close on Escape while mounted (unless an open popover inside handles it first). */
function useEscape(onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    const key = (e: KeyboardEvent) =>
      e.key === 'Escape' &&
      !e.defaultPrevented &&
      !(e.target as HTMLElement | null)?.closest?.('.pop') &&
      onClose();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose, active]);
}

/* ---------------- modal ---------------- */

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  size = 'md',
  className = '',
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Action row, right-aligned; primary action last. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(ref, true);
  useEscape(onClose);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div
        ref={ref}
        className={`modal ${size} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="modal-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p className="modal-desc">{description}</p>}
          </div>
          <IconButton icon="close" label="Close dialog" size="sm" onClick={onClose} />
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </>
  );
}

/* ---------------- sheet (side drawer) ---------------- */

/** Side panel with a scrim. Renders header/body/footer slots; focus is trapped while open. */
export function Sheet({
  label,
  onClose,
  header,
  children,
  footer,
  side = 'right',
}: {
  label: string;
  onClose: () => void;
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
}) {
  const ref = useRef<HTMLElement>(null);
  useFocusTrap(ref, true);
  useEscape(onClose);
  return (
    <>
      <div className="scrim soft" onClick={onClose} />
      <aside
        ref={ref}
        className={`side-sheet ${side}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {header && <div className="side-sheet-head">{header}</div>}
        <div className="side-sheet-body">{children}</div>
        {footer && <div className="side-sheet-foot">{footer}</div>}
      </aside>
    </>
  );
}

/* ---------------- popover & menu ---------------- */

/** Popover that closes on outside click / Escape. */
export function Popover({
  trigger,
  children,
  align = 'left',
  className = '',
}: {
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="pop-wrap" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div className={`pop ${className}`.trim()} data-align={align}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export interface MenuItem {
  label: string;
  icon?: IconName;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

/** Dropdown menu (role="menu") with arrow-key navigation. */
export function Menu({
  label,
  items,
  trigger,
  align = 'right',
}: {
  label: string;
  items: MenuItem[];
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode;
  align?: 'left' | 'right';
}) {
  return (
    <Popover trigger={trigger} align={align} className="menu-pop">
      {(close) => (
        <div
          role="menu"
          aria-label={label}
          onKeyDown={(e) => {
            const btns = [
              ...e.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="menuitem"]:not(:disabled)',
              ),
            ];
            const i = btns.indexOf(document.activeElement as HTMLButtonElement);
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              btns[(i + 1) % btns.length]?.focus();
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              btns[(i - 1 + btns.length) % btns.length]?.focus();
            }
          }}
          ref={(el) => el?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()}
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              className={`menu-item ${it.danger ? 'danger' : ''}`}
              disabled={it.disabled}
              onClick={() => {
                close();
                it.onSelect();
              }}
            >
              {it.icon && <Icon name={it.icon} size={16} />}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}

/* ---------------- tooltip ---------------- */

/** Hover/focus tooltip linked with aria-describedby. Wrap a single focusable element. */
export function Tooltip({
  label,
  children,
  side = 'top',
}: {
  label: string;
  children: ReactElement<{ 'aria-describedby'?: string }>;
  side?: 'top' | 'bottom';
}) {
  const id = useId();
  return (
    <span className={`tip-wrap ${side}`}>
      {cloneElement(children, { 'aria-describedby': id })}
      <span role="tooltip" id={id} className="tip">
        {label}
      </span>
    </span>
  );
}

/* ---------------- multi-select ---------------- */

export interface Option {
  value: string;
  label: string;
  color?: string;
  count?: number;
}

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  searchable,
  icon,
}: {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (v: string[]) => void;
  searchable?: boolean;
  icon?: IconName;
}) {
  const [q, setQ] = useState('');
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  return (
    <Popover
      trigger={({ toggle, open }) => (
        <button
          type="button"
          className={`btn sm filter-btn ${selected.length ? 'is-active' : ''}`}
          onClick={toggle}
          aria-expanded={open}
          aria-haspopup="listbox"
        >
          {icon && <Icon name={icon} size={14} />}
          {label} {selected.length > 0 && <span className="badge-n">{selected.length}</span>}
          <Icon name="chevron-down" size={14} />
        </button>
      )}
    >
      {() => (
        <div role="listbox" aria-label={label} aria-multiselectable="true">
          {searchable && (
            <input
              className="input pop-search"
              placeholder={`Search ${label.toLowerCase()}…`}
              aria-label={`Search ${label.toLowerCase()}`}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          )}
          {shown.map((o) => (
            <label
              key={o.value}
              className="pop-item"
              role="option"
              aria-selected={selected.includes(o.value)}
            >
              <input
                type="checkbox"
                className="checkbox"
                checked={selected.includes(o.value)}
                onChange={() =>
                  onChange(
                    selected.includes(o.value)
                      ? selected.filter((x) => x !== o.value)
                      : [...selected, o.value],
                  )
                }
              />
              {o.color && <span className="cat-dot" style={{ background: o.color }} />}
              <span className="truncate">{o.label}</span>
              {o.count !== undefined && <span className="nav-count">{o.count}</span>}
            </label>
          ))}
          {shown.length === 0 && <div className="pop-empty">Nothing found</div>}
          {selected.length > 0 && (
            <button type="button" className="pop-clear" onClick={() => onChange([])}>
              Clear {label.toLowerCase()}
            </button>
          )}
        </div>
      )}
    </Popover>
  );
}

/* ---------------- toasts ---------------- */

const TOAST_ICON: Record<string, IconName> = {
  success: 'check-circle',
  error: 'error',
  info: 'info',
};

export function Toasts() {
  const { toasts, dismissToast } = useUI();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone ?? 'info'}`}>
          <Icon name={TOAST_ICON[t.tone ?? 'info'] ?? 'info'} size={18} className="toast-icon" />
          <span className="toast-msg">{t.message}</span>
          {t.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                t.action!.run();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(t.id)}
          >
            <Icon name="close" size={14} />
          </button>
          <span
            className="toast-timer"
            style={{ animationDuration: t.action ? '7s' : '4s' }}
            aria-hidden="true"
          />
        </div>
      ))}
    </div>
  );
}
