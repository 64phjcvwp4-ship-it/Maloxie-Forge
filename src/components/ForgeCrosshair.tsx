import { useEffect, useState } from 'react';
import Crosshair from '@/components/Crosshair';
import type { ToolId } from '../types/forge';

const CROSSHAIR_COLORS: Record<ToolId, string> = {
  home: '#09090b',
  ai: '#09090b',
  planner: '#7F011F',
  meals: '#A84A28',
  workout: '#E89B3C',
  body: '#1D4ED8',
  habits: '#A78BFA',
};

export function ForgeCrosshair({ activeTool }: { activeTool: ToolId }) {
  const [finePointer, setFinePointer] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    if (!mq) return;
    const onChange = () => setFinePointer(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (!finePointer) return null;

  return (
    <Crosshair
      color={CROSSHAIR_COLORS[activeTool]}
      thickness={1}
      opacity={0.34}
      lineStyle="solid"
      gap={12}
      fade={0.5}
      smoothing={0.28}
      showCoordinates
      targetEffect="lock"
      targetSelector="a, button, [data-crosshair-target]"
      clickPulse
      hideCursor={false}
      className="no-print"
    />
  );
}
