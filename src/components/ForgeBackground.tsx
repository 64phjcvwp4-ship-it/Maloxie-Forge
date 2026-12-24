import type { ToolId } from '../types/forge';

interface BackgroundThemeConfig {
  backgroundColor: string;
  mesh: string;
  colors: string[];
  lightMode: boolean;
  opacity: number;
}

export const TOOL_BACKGROUNDS: Record<ToolId, BackgroundThemeConfig> = {
  home: {
    backgroundColor: '#f8f8fa',
    mesh: 'radial-gradient(62% 58% at 14% 12%, rgba(24,24,27,0.08) 0%, rgba(24,24,27,0) 70%), radial-gradient(56% 52% at 88% 18%, rgba(113,113,122,0.12) 0%, rgba(113,113,122,0) 72%), radial-gradient(54% 48% at 72% 92%, rgba(161,161,170,0.12) 0%, rgba(161,161,170,0) 72%)',
    colors: ['#09090b', '#52525b', '#a1a1aa'],
    lightMode: true,
    opacity: 1,
  },
  ai: {
    backgroundColor: '#f7f7fa',
    mesh: 'radial-gradient(60% 56% at 18% 16%, rgba(9,9,11,0.09) 0%, rgba(9,9,11,0) 72%), radial-gradient(52% 50% at 86% 24%, rgba(63,63,70,0.11) 0%, rgba(63,63,70,0) 72%), radial-gradient(58% 52% at 52% 94%, rgba(161,161,170,0.14) 0%, rgba(161,161,170,0) 72%)',
    colors: ['#09090b', '#3f3f46', '#a1a1aa'],
    lightMode: true,
    opacity: 1,
  },
  planner: {
    backgroundColor: '#FBF6E8',
    mesh: 'radial-gradient(58% 54% at 12% 10%, rgba(127,1,31,0.11) 0%, rgba(127,1,31,0) 72%), radial-gradient(54% 52% at 90% 18%, rgba(45,95,78,0.12) 0%, rgba(45,95,78,0) 72%), radial-gradient(52% 50% at 62% 94%, rgba(163,51,75,0.09) 0%, rgba(163,51,75,0) 72%)',
    colors: ['#7F011F', '#A3334B', '#2D5F4E'],
    lightMode: true,
    opacity: 1,
  },
  meals: {
    backgroundColor: '#F3F5EE',
    mesh: 'radial-gradient(58% 54% at 14% 12%, rgba(168,74,40,0.11) 0%, rgba(168,74,40,0) 72%), radial-gradient(56% 52% at 86% 20%, rgba(47,91,57,0.13) 0%, rgba(47,91,57,0) 72%), radial-gradient(54% 50% at 48% 92%, rgba(201,123,85,0.11) 0%, rgba(201,123,85,0) 72%)',
    colors: ['#A84A28', '#2F5B39', '#C97B55'],
    lightMode: true,
    opacity: 1,
  },
  workout: {
    backgroundColor: '#0B0B0E',
    mesh: 'radial-gradient(58% 54% at 12% 12%, rgba(232,155,60,0.22) 0%, rgba(232,155,60,0) 72%), radial-gradient(54% 50% at 88% 20%, rgba(56,189,248,0.12) 0%, rgba(56,189,248,0) 72%), radial-gradient(58% 50% at 52% 96%, rgba(245,173,82,0.14) 0%, rgba(245,173,82,0) 72%)',
    colors: ['#E89B3C', '#F5AD52', '#38BDF8'],
    lightMode: false,
    opacity: 1,
  },
  body: {
    backgroundColor: '#EFF4FA',
    mesh: 'radial-gradient(58% 54% at 14% 12%, rgba(29,78,216,0.11) 0%, rgba(29,78,216,0) 72%), radial-gradient(54% 52% at 88% 18%, rgba(15,118,110,0.11) 0%, rgba(15,118,110,0) 72%), radial-gradient(52% 48% at 55% 94%, rgba(59,130,246,0.11) 0%, rgba(59,130,246,0) 72%)',
    colors: ['#1D4ED8', '#3B82F6', '#0F766E'],
    lightMode: true,
    opacity: 1,
  },
  habits: {
    backgroundColor: '#141022',
    mesh: 'radial-gradient(58% 54% at 14% 12%, rgba(167,139,250,0.22) 0%, rgba(167,139,250,0) 72%), radial-gradient(54% 50% at 86% 22%, rgba(52,211,153,0.12) 0%, rgba(52,211,153,0) 72%), radial-gradient(56% 52% at 50% 94%, rgba(56,189,248,0.14) 0%, rgba(56,189,248,0) 72%)',
    colors: ['#A78BFA', '#34D399', '#38BDF8'],
    lightMode: false,
    opacity: 1,
  },
};

export function ForgeBackground({ activeTool }: { activeTool: ToolId }) {
  const theme = TOOL_BACKGROUNDS[activeTool];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 transition-colors duration-300 no-print"
      style={{
        backgroundColor: theme.backgroundColor,
        backgroundImage: theme.mesh,
      }}
    />
  );
}
