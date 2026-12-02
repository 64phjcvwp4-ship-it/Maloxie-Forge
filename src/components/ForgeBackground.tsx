import FluxLines from '@/components/FluxLines';
import type { ToolId } from '../types/forge';

interface BackgroundThemeConfig {
  backgroundColor: string;
  colors: string[];
  lightMode: boolean;
  opacity: number;
}

export const TOOL_BACKGROUNDS: Record<ToolId, BackgroundThemeConfig> = {
  home: {
    backgroundColor: '#ffffff',
    colors: ['#09090b', '#52525b', '#a1a1aa'],
    lightMode: true,
    opacity: 0.28,
  },
  ai: {
    backgroundColor: '#ffffff',
    colors: ['#09090b', '#3f3f46', '#a1a1aa'],
    lightMode: true,
    opacity: 0.24,
  },
  planner: {
    backgroundColor: '#FBF6E8',
    colors: ['#7F011F', '#A3334B', '#2D5F4E'],
    lightMode: true,
    opacity: 0.34,
  },
  meals: {
    backgroundColor: '#F3F5EE',
    colors: ['#A84A28', '#2F5B39', '#C97B55'],
    lightMode: true,
    opacity: 0.34,
  },
  workout: {
    backgroundColor: '#0B0B0E',
    colors: ['#E89B3C', '#F5AD52', '#38BDF8'],
    lightMode: false,
    opacity: 0.48,
  },
  body: {
    backgroundColor: '#EFF4FA',
    colors: ['#1D4ED8', '#3B82F6', '#0F766E'],
    lightMode: true,
    opacity: 0.32,
  },
  habits: {
    backgroundColor: '#141022',
    colors: ['#A78BFA', '#34D399', '#38BDF8'],
    lightMode: false,
    opacity: 0.48,
  },
};

export function ForgeBackground({ activeTool }: { activeTool: ToolId }) {
  const theme = TOOL_BACKGROUNDS[activeTool];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-colors duration-300 no-print"
      style={{ backgroundColor: theme.backgroundColor }}
    >
      <FluxLines
        colors={theme.colors}
        lightMode={theme.lightMode}
        transparent
        dpr={1}
        maxFps={30}
        opacity={theme.opacity}
        speed={0.42}
        scale={1.55}
        turbulence={0.95}
        fluidity={0.12}
        rimWidth={0.22}
        sharpness={2.4}
        shimmer={1.35}
        glow={1.85}
        lineWidth={1.1}
        flowDirection="down"
        mouseInteraction
        mouseStrength={0.85}
        mouseRadius={0.32}
        clickSwirl
      />
    </div>
  );
}
