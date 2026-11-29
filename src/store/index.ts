import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import libraryReducer, { clearLibrary, hydrateLibrary, toggleFavorite, toggleStatus } from './librarySlice';
import preferencesReducer, { hydratePreferences, setHideEpisodeSpoilers } from './preferencesSlice';
import remindersReducer, { addReminder, hydrateReminders, removeReminder } from './remindersSlice';
import themeReducer, { hydrateTheme, setThemeMode } from './themeSlice';

export const STORAGE_KEYS = {
  theme: '@watched-movies/theme-mode',
  library: '@watched-movies/library',
  reminders: '@watched-movies/reminders',
  preferences: '@watched-movies/preferences',
};

const rootReducer = combineReducers({
  theme: themeReducer,
  library: libraryReducer,
  reminders: remindersReducer,
  preferences: preferencesReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloadedState?: Partial<RootState>) {
  // Persiste preferências, listas e lembretes no AsyncStorage sempre que mudam.
  const persistence = createListenerMiddleware<RootState>();

  persistence.startListening({
    actionCreator: setThemeMode,
    effect: async (action) => {
      await AsyncStorage.setItem(STORAGE_KEYS.theme, action.payload).catch(() => {});
    },
  });

  persistence.startListening({
    matcher: isAnyOf(toggleStatus, toggleFavorite, clearLibrary),
    effect: async (_action, api) => {
      const { entries } = api.getState().library;
      await AsyncStorage.setItem(STORAGE_KEYS.library, JSON.stringify(entries)).catch(() => {});
    },
  });

  persistence.startListening({
    matcher: isAnyOf(addReminder, removeReminder),
    effect: async (_action, api) => {
      const { items } = api.getState().reminders;
      await AsyncStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(items)).catch(() => {});
    },
  });

  persistence.startListening({
    actionCreator: setHideEpisodeSpoilers,
    effect: async (_action, api) => {
      const { hideEpisodeSpoilers } = api.getState().preferences;
      await AsyncStorage.setItem(STORAGE_KEYS.preferences, JSON.stringify({ hideEpisodeSpoilers })).catch(() => {});
    },
  });

  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(persistence.middleware),
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

function safeParse<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function loadPersistedState(target: AppStore = store) {
  let theme: string | null = null;
  let library: string | null = null;
  let reminders: string | null = null;
  let preferences: string | null = null;
  try {
    [theme, library, reminders, preferences] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.theme),
      AsyncStorage.getItem(STORAGE_KEYS.library),
      AsyncStorage.getItem(STORAGE_KEYS.reminders),
      AsyncStorage.getItem(STORAGE_KEYS.preferences),
    ]);
  } catch {
    // sem dados salvos, segue com o padrão
  }
  target.dispatch(hydrateTheme(theme));
  target.dispatch(hydrateLibrary(safeParse(library)));
  target.dispatch(hydrateReminders(safeParse(reminders)));
  target.dispatch(hydratePreferences(safeParse(preferences)));
}
