import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon. */
  icon?: IconName;
  /** Trailing icon (e.g. a chevron on a menu button). */
  iconRight?: IconName;
  /** Shows a spinner, disables the button and sets aria-busy; the label stays for layout. */
  loading?: boolean;
  /** A keyboard hint rendered after the label, e.g. "⌘K". */
  kbd?: string;
  children?: ReactNode;
}

/** Class list shared by <Button> and the few places that style a <label> or <a> as a button. */
export function buttonClass(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  extra = '',
) {
  return ['btn', variant !== 'secondary' && variant, size !== 'md' && size, extra]
    .filter(Boolean)
    .join(' ');
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'md',
    icon,
    iconRight,
    loading,
    kbd,
    className = '',
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 18 : 16;
  return (
    <button
      ref={ref}
      type={type}
      className={buttonClass(variant, size, `${loading ? 'is-loading' : ''} ${className}`.trim())}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Icon name="loader" size={iconSize} className="spin" />
      ) : (
        icon && <Icon name={icon} size={iconSize} />
      )}
      {children}
      {kbd && (
        <kbd className="btn-kbd" aria-hidden="true">
          {kbd}
        </kbd>
      )}
      {iconRight && <Icon name={iconRight} size={iconSize} />}
    </button>
  );
});

/** Square icon-only button. `label` is required: it becomes the accessible name and tooltip. */
export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, 'icon' | 'children' | 'iconRight'> & {
    icon: IconName;
    label: string;
    filled?: boolean;
  }
>(function IconButton(
  { icon, label, variant = 'ghost', size = 'md', className = '', filled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={buttonClass(variant, size, `icon-only ${className}`.trim())}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 15 : size === 'lg' ? 20 : 17} filled={filled} />
    </button>
  );
});
