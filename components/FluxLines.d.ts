import type { CSSProperties, HTMLAttributes } from 'react';

export interface FluxLinesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'color'> {
  colors?: string[];
  speed?: number;
  scale?: number;
  turbulence?: number;
  fluidity?: number;
  rimWidth?: number;
  sharpness?: number;
  shimmer?: number;
  glow?: number;
  lineWidth?: number;
  flowDirection?: 'up' | 'down' | 'left' | 'right';
  opacity?: number;
  mouseInteraction?: boolean;
  mouseStrength?: number;
  mouseRadius?: number;
  mouseDampening?: number;
  clickSwirl?: boolean;
  intro?: boolean;
  lightMode?: boolean;
  transparent?: boolean;
  backgroundColor?: string;
  paused?: boolean;
  dpr?: number;
  maxFps?: number;
  mixBlendMode?: CSSProperties['mixBlendMode'];
}

declare const FluxLines: (props: FluxLinesProps) => React.JSX.Element;

export default FluxLines;
