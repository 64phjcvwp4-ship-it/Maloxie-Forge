import { useEffect } from 'react';
import type { HabitItem } from '../types/forge';
import {
  findDueHabitReminders,
  getLocalDateKey,
  loadFiredHabitIds,
  saveFiredHabitIds,
  sendForgeNotification,
} from '../lib/notifications';

export function useHabitReminders(habits: HabitItem[]): void {
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const dateKey = getLocalDateKey(now);
      const fired = loadFiredHabitIds(dateKey);
      const due = findDueHabitReminders(habits, now, fired);
      if (due.length === 0) return;

      for (const habit of due) {
        fired.add(habit.id);
        void sendForgeNotification({
          title: `Habit Reminder: ${habit.name}`,
          body: `Scheduled for ${habit.reminderTime}. Keep your ${habit.streak}-day streak going.`,
          tag: `habit-${habit.id}-${dateKey}`,
          tool: 'habits',
          chime: true,
        });
      }
      saveFiredHabitIds(dateKey, fired);
    };

    checkReminders();
    const intervalId = window.setInterval(checkReminders, 20_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [habits]);
}
