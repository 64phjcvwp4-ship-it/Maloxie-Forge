import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, X } from 'lucide-react';
import type { ToolId } from '../types/forge';
import { FORGE_ALERT_EVENT, type ForgeAlertPayload } from '../lib/notifications';

interface AlertCenterProps {
  activeTool: ToolId;
  onOpenTool: (tool: ToolId) => void;
}

export function AlertCenter({ activeTool, onOpenTool }: AlertCenterProps) {
  const [alerts, setAlerts] = useState<ForgeAlertPayload[]>([]);

  useEffect(() => {
    const handleAlert = (event: Event) => {
      const custom = event as CustomEvent<ForgeAlertPayload>;
      if (!custom.detail) return;
      const item = custom.detail;
      setAlerts((prev) => [item, ...prev.filter((a) => a.tag !== item.tag)].slice(0, 3));
      window.setTimeout(() => {
        setAlerts((prev) => prev.filter((a) => a.id !== item.id));
      }, 9000);
    };

    window.addEventListener(FORGE_ALERT_EVENT, handleAlert);
    return () => window.removeEventListener(FORGE_ALERT_EVENT, handleAlert);
  }, []);

  if (alerts.length === 0 || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-[70] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] pointer-events-none no-print"
    >
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="pointer-events-auto rounded-2xl glass-board px-4 py-3.5 shadow-lg border border-zinc-200/90 text-zinc-950 flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-xs font-semibold text-zinc-950 truncate">{alert.title}</div>
            <p className="text-xs text-zinc-600 leading-relaxed">{alert.body}</p>
            {alert.tool && alert.tool !== activeTool && (
              <button
                type="button"
                onClick={() => {
                  onOpenTool(alert.tool!);
                  setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
                }}
                className="mt-1 inline-flex items-center px-2.5 py-1 rounded-lg bg-zinc-950 text-white text-[11px] font-medium hover:bg-zinc-800 transition whitespace-nowrap shrink-0"
              >
                Open tool
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss alert"
            onClick={() => setAlerts((prev) => prev.filter((a) => a.id !== alert.id))}
            className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
