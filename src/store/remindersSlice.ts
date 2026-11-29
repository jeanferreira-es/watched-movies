import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MediaType } from '../types/tmdb';
import type { ReminderKind } from '../utils/reminders';
import { entryKey } from './librarySlice';

export interface Reminder {
  id: number;
  type: MediaType;
  title: string;
  kind: ReminderKind;
  /** Momento agendado, ISO 8601. */
  date: string;
  /** Identificador da notificação local (para cancelar). */
  notificationId: string;
}

export interface RemindersState {
  items: Record<string, Reminder>;
  hydrated: boolean;
}

const initialState: RemindersState = { items: {}, hydrated: false };

const remindersSlice = createSlice({
  name: 'reminders',
  initialState,
  reducers: {
    /** Um lembrete por título: agendar de novo substitui o anterior. */
    addReminder(state, action: PayloadAction<Reminder>) {
      const reminder = action.payload;
      state.items[entryKey(reminder.type, reminder.id)] = reminder;
    },
    removeReminder(state, action: PayloadAction<{ type: MediaType; id: number }>) {
      delete state.items[entryKey(action.payload.type, action.payload.id)];
    },
    /** Carrega do armazenamento descartando lembretes que já passaram. */
    hydrateReminders: {
      reducer(state, action: PayloadAction<{ items: Record<string, Reminder> | null; now: number }>) {
        const { items, now } = action.payload;
        state.items = {};
        if (items && typeof items === 'object') {
          for (const [key, reminder] of Object.entries(items)) {
            if (new Date(reminder.date).getTime() > now) state.items[key] = reminder;
          }
        }
        state.hydrated = true;
      },
      prepare(items: Record<string, Reminder> | null) {
        return { payload: { items, now: Date.now() } };
      },
    },
  },
});

export const { addReminder, removeReminder, hydrateReminders } = remindersSlice.actions;
export default remindersSlice.reducer;

type WithReminders = { reminders: RemindersState };

export const selectReminders = (state: WithReminders) => state.reminders.items;

export const selectReminder = (state: WithReminders, type: MediaType, id: number) =>
  state.reminders.items[entryKey(type, id)] as Reminder | undefined;
