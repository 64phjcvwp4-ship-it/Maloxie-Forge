import { forwardRef, type ButtonHTMLAttributes, type CSSProperties } from 'react';

export type ForgeButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'nav';

export type ForgeButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: ForgeButtonSize;
  fullWidth?: boolean;
  tint?: string;
  opacity?: number;
  radius?: number;
};

const SIZE_CLASSES: Record<ForgeButtonSize, string> = {
  xs: 'min-h-7 px-2.5 gap-1.5 text-xs',
  sm: 'min-h-8 px-3.5 gap-1.5 text-xs',
  md: 'min-h-9.5 px-4 gap-2 text-xs',
  lg: 'min-h-11 px-5.5 gap-2 text-sm',
  nav: 'w-full min-h-10 px-3.5 gap-3 justify-start text-sm',
};

function hexToRgba(hex: string | undefined, alpha: number): string {
  if (!hex) return `rgba(244, 244, 245, ${alpha})`;
  const trimmed = hex.trim();
  if (!trimmed.startsWith('#')) return trimmed;
  let raw = trimmed.slice(1);
  if (raw.length === 3) {
    raw = raw
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (raw.length !== 6) return trimmed;
  const n = Number.parseInt(raw, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isDarkTint(hex: string | undefined): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  let raw = hex.slice(1);
  if (raw.length === 3) {
    raw = raw
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (raw.length !== 6) return false;
  const n = Number.parseInt(raw, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return r * 0.2126 + g * 0.7152 + b * 0.0722 < 140;
}

export const ForgeButton = forwardRef<HTMLButtonElement, ForgeButtonProps>(
  function ForgeButton(
    {
      size = 'md',
      fullWidth = false,
      tint = '#f4f4f5',
      opacity = 0.9,
      radius = 9999,
      type = 'button',
      className = '',
      style,
      disabled,
      children,
      ...props
    },
    ref,
  ) {
    const dark = isDarkTint(tint);
    const mergedStyle: CSSProperties = {
      backgroundColor: hexToRgba(tint, opacity),
      borderRadius: radius >= 999 ? '9999px' : `${radius}px`,
      border: dark ? '1px solid rgba(255, 255, 255, 0.16)' : '1px solid rgba(9, 9, 11, 0.1)',
      boxShadow: dark
        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 4px 12px -6px rgba(9, 9, 11, 0.45)'
        : 'inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 2px 8px -4px rgba(9, 9, 11, 0.14)',
      ...style,
    };

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        disabled={disabled}
        style={mergedStyle}
        className={`inline-flex items-center ${size === 'nav' ? 'justify-start' : 'justify-center'} font-medium tracking-[-0.005em] select-none cursor-pointer transition-[transform,opacity,filter,background-color] duration-150 ease-out hover:brightness-[1.04] active:scale-[0.985] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
      >
        {children}
      </button>
    );
  },
);

export type ForgeIconButtonProps = Omit<ForgeButtonProps, 'size' | 'fullWidth'> & {
  iconSize?: 'sm' | 'md';
  'aria-label': string;
};

export const ForgeIconButton = forwardRef<HTMLButtonElement, ForgeIconButtonProps>(
  function ForgeIconButton(
    {
      iconSize = 'sm',
      tint = '#ffffff',
      opacity = 0.88,
      radius = 9999,
      type = 'button',
      className = '',
      style,
      disabled,
      children,
      ...props
    },
    ref,
  ) {
    const dark = isDarkTint(tint);
    const mergedStyle: CSSProperties = {
      backgroundColor: hexToRgba(tint, opacity),
      borderRadius: radius >= 999 ? '9999px' : `${radius}px`,
      border: dark ? '1px solid rgba(255, 255, 255, 0.16)' : '1px solid rgba(9, 9, 11, 0.1)',
      boxShadow: dark
        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 3px 10px -5px rgba(9, 9, 11, 0.42)'
        : 'inset 0 1px 0 rgba(255, 255, 255, 0.88), 0 2px 6px -3px rgba(9, 9, 11, 0.12)',
      ...style,
    };

    return (
      <button
        {...props}
        ref={ref}
        type={type}
        disabled={disabled}
        style={mergedStyle}
        className={`inline-flex items-center justify-center shrink-0 select-none cursor-pointer transition-[transform,opacity,filter,background-color] duration-150 ease-out hover:brightness-[1.04] active:scale-[0.95] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${iconSize === 'sm' ? 'w-8 h-8' : 'w-9.5 h-9.5'} ${className}`.trim()}
      >
        {children}
      </button>
    );
  },
);
