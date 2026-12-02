import type { HabitItem, ToolId } from '../types/forge';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export interface ForgeAlertPayload {
  id: string;
  title: string;
  body: string;
  tool?: ToolId;
  tag?: string;
  createdAt: number;
}

export const FORGE_ALERT_EVENT = 'maloxie:alert';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function playSoftReminderChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.36);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore autoplay restrictions before interaction
  }
}

export async function sendForgeNotification(options: {
  title: string;
  body: string;
  tag?: string;
  tool?: ToolId;
  chime?: boolean;
}): Promise<boolean> {
  const { title, body, tag, tool, chime = false } = options;

  if (chime) {
    playSoftReminderChime();
  }

  if (typeof window !== 'undefined') {
    const detail: ForgeAlertPayload = {
      id: `${tag || 'alert'}-${Date.now()}`,
      title,
      body,
      tag,
      tool,
      createdAt: Date.now(),
    };
    window.dispatchEvent(new CustomEvent<ForgeAlertPayload>(FORGE_ALERT_EVENT, { detail }));
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function findDueHabitReminders(
  habits: HabitItem[],
  now: Date,
  alreadyFiredIds: ReadonlySet<string>,
  windowMinutes = 45,
): HabitItem[] {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const due: HabitItem[] = [];

  for (const habit of habits) {
    if (habit.completedToday || habit.frozenToday) continue;
    if (alreadyFiredIds.has(habit.id)) continue;
    if (!habit.reminderTime) continue;

    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(habit.reminderTime.trim());
    if (!match) continue;

    const targetMinutes = Number(match[1]) * 60 + Number(match[2]);
    const diff = nowMinutes - targetMinutes;
    if (diff >= 0 && diff <= windowMinutes) {
      due.push(habit);
    }
  }

  return due;
}

const FIRED_STORAGE_PREFIX = 'maloxie:habit-alerts:';

export function loadFiredHabitIds(dateKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${FIRED_STORAGE_PREFIX}${dateKey}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function saveFiredHabitIds(dateKey: string, ids: ReadonlySet<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${FIRED_STORAGE_PREFIX}${dateKey}`, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore private-mode storage quota errors
  }
}
