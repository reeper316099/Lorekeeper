import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Icon } from './Icon';

/**
 * Label + control + hint/error, wired with ids so screen readers announce all three.
 * Pass a render function to receive the generated id and describedby.
 */
export function Field({
  label,
  hint,
  error,
  children,
  className = '',
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: (p: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedby = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`.trim()}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children({ id, 'aria-describedby': describedby, 'aria-invalid': error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="field-error" role="alert">
          <Icon name="error" size={14} /> {error}
        </p>
      )}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = '', ...rest }, ref) {
    return <input ref={ref} className={`input ${className}`.trim()} {...rest} />;
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = '', ...rest }, ref) {
  return <textarea ref={ref} className={`textarea ${className}`.trim()} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = '', children, ...rest }, ref) {
    return (
      <span className={`select-wrap ${className.includes('inline') ? 'inline' : ''}`}>
        <select ref={ref} className={`select ${className}`.trim()} {...rest}>
          {children}
        </select>
        <Icon name="chevron-down" size={14} className="select-caret" />
      </span>
    );
  },
);

/** Search box with a leading icon, optional shortcut hint and a clear button. */
export const SearchInput = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
    kbd?: string;
    onClear?: () => void;
  }
>(function SearchInput({ kbd, onClear, className = '', value, ...rest }, ref) {
  const hasValue = typeof value === 'string' ? value.length > 0 : false;
  return (
    <div className={`search-input ${className}`.trim()}>
      <Icon name="search" size={16} className="search-icon" />
      <input ref={ref} type="search" value={value} {...rest} />
      {hasValue && onClear ? (
        <button type="button" className="search-clear" aria-label="Clear search" onClick={onClear}>
          <Icon name="close" size={14} />
        </button>
      ) : (
        kbd && (
          <kbd className="search-kbd" aria-hidden="true">
            {kbd}
          </kbd>
        )
      )}
    </div>
  );
});

/** On/off switch (role="switch"). Use for settings that apply immediately. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="toggle-row">
      <span className="toggle-text">
        <span id={`${id}-l`} className="toggle-label">
          {label}
        </span>
        {description && (
          <span id={`${id}-d`} className="toggle-desc">
            {description}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        className="toggle"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-thumb" />
      </button>
    </div>
  );
}

/** Styled native checkbox with an optional inline label. */
export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: ReactNode }
>(function Checkbox({ label, className = '', ...rest }, ref) {
  const box = (
    <input ref={ref} type="checkbox" className={`checkbox ${className}`.trim()} {...rest} />
  );
  if (!label) return box;
  return (
    <label className="check-row">
      {box}
      <span>{label}</span>
    </label>
  );
});

/** Range slider with a visible value. */
export function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = useId();
  const pct = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    <div className="slider-field">
      <div className="slider-head">
        <label htmlFor={id} className="field-label">
          {label}
        </label>
        <output htmlFor={id} className="slider-value t-num">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="slider"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--pct': `${pct}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
