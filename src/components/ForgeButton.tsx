import { forwardRef } from 'react';
import {
  SoapBubbleButton,
  SoapBubbleIconButton,
  type SoapBubbleButtonProps,
  type SoapBubbleIconButtonProps,
  type SoapBubbleMaterialProps,
} from '@/components/soap-bubble';

export type ForgeButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'nav';

export type ForgeButtonProps = SoapBubbleButtonProps & {
  size?: ForgeButtonSize;
  fullWidth?: boolean;
};

const SIZE_CLASSES: Record<ForgeButtonSize, string> = {
  xs: 'forge-btn-xs',
  sm: 'forge-btn-sm',
  md: 'forge-btn-md',
  lg: 'forge-btn-lg',
  nav: 'forge-btn-nav',
};

const SUBTLE_GLASS_DEFAULTS: Partial<SoapBubbleMaterialProps> = {
  glass: 0.92,
  iridescence: 0.75,
  oilOpacity: 0.52,
  oilCoverage: 0.85,
  oilEdge: 12,
  clearCenter: 0.35,
  reflectivity: 0.72,
  mirage: 0.38,
  seeThrough: 0,
  refraction: 0.08,
  dispersion: 0.45,
  bevel: 9,
  floorLight: 0.45,
  glintIntensity: 0.5,
  windowIntensity: 0.55,
  windowTwin: true,
  swirl: 0.14,
  speed: 0.5,
  tilt: 0.35,
  wobble: 0.16,
  paused: true,
  maxDpr: 1.5,
};

export const ForgeButton = forwardRef<HTMLButtonElement, ForgeButtonProps>(
  function ForgeButton(
    { size = 'md', fullWidth = false, className = '', radius = 9999, opacity = 0.9, ...props },
    ref,
  ) {
    return (
      <SoapBubbleButton
        {...SUBTLE_GLASS_DEFAULTS}
        {...props}
        ref={ref}
        radius={radius}
        opacity={opacity}
        className={`forge-btn-subtle ${SIZE_CLASSES[size]} ${fullWidth ? 'forge-btn-full' : ''} ${className}`.trim()}
      />
    );
  },
);

export type ForgeIconButtonProps = SoapBubbleIconButtonProps & {
  iconSize?: 'sm' | 'md';
};

export const ForgeIconButton = forwardRef<HTMLButtonElement, ForgeIconButtonProps>(
  function ForgeIconButton(
    { iconSize = 'sm', className = '', radius = 9999, opacity = 0.88, ...props },
    ref,
  ) {
    return (
      <SoapBubbleIconButton
        {...SUBTLE_GLASS_DEFAULTS}
        {...props}
        ref={ref}
        radius={radius}
        opacity={opacity}
        className={`forge-btn-subtle ${iconSize === 'sm' ? 'forge-icon-sm' : 'forge-icon-md'} ${className}`.trim()}
      />
    );
  },
);
