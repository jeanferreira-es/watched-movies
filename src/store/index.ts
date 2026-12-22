import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import libraryReducer, {
  clearLibrary,
  createFolder,
  deleteFolder,
  hydrateFolders,
  hydrateLibrary,
  hydrateOrders,
  renameFolder,
  reorderList,
  toggleFavorite,
  toggleInFolder,
  toggleStatus,
} from './librarySlice';
import progressReducer, { clearShowProgress, hydrateProgress, setEpisodesWatched } from './progressSlice';
import preferencesReducer, { hydratePreferences, setHideEpisodeSpoilers } from './preferencesSlice';
import remindersReducer, { addReminder, hydrateReminders, removeReminder } from './remindersSlice';
import themeReducer, { hydrateTheme, setThemeMode } from './themeSlice';

export const STORAGE_KEYS = {
  theme: '@watched-movies/theme-mode',
  library: '@watched-movies/library',
  folders: '@watched-movies/folders',
  orders: '@watched-movies/orders',
  reminders: '@watched-movies/reminders',
  preferences: '@watched-movies/preferences',
  progress: '@watched-movies/progress',
};

const rootReducer = combineReducers({
  theme: themeReducer,
  library: libraryReducer,
  reminders: remindersReducer,
  preferences: preferencesReducer,
  progress: progressReducer,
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
    matcher: isAnyOf(
      toggleStatus,
      toggleFavorite,
      clearLibrary,
      setEpisodesWatched,
      createFolder,
      renameFolder,
      deleteFolder,
      toggleInFolder,
      reorderList,
    ),
    effect: async (_action, api) => {
      const { entries, folders, orders } = api.getState().library;
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.library, JSON.stringify(entries)),
        AsyncStorage.setItem(STORAGE_KEYS.folders, JSON.stringify(folders)),
        AsyncStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders)),
      ]).catch(() => {});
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

  persistence.startListening({
    matcher: isAnyOf(setEpisodesWatched, clearShowProgress),
    effect: async (_action, api) => {
      const { shows } = api.getState().progress;
      await AsyncStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(shows)).catch(() => {});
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
  let progress: string | null = null;
  let folders: string | null = null;
  let orders: string | null = null;
  try {
    [theme, library, reminders, preferences, progress, folders, orders] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.theme),
      AsyncStorage.getItem(STORAGE_KEYS.library),
      AsyncStorage.getItem(STORAGE_KEYS.reminders),
      AsyncStorage.getItem(STORAGE_KEYS.preferences),
      AsyncStorage.getItem(STORAGE_KEYS.progress),
      AsyncStorage.getItem(STORAGE_KEYS.folders),
      AsyncStorage.getItem(STORAGE_KEYS.orders),
    ]);
  } catch {
    // sem dados salvos, segue com o padrão
  }
  target.dispatch(hydrateTheme(theme));
  target.dispatch(hydrateFolders(safeParse(folders)));
  target.dispatch(hydrateOrders(safeParse(orders)));
  target.dispatch(hydrateLibrary(safeParse(library)));
  target.dispatch(hydrateReminders(safeParse(reminders)));
  target.dispatch(hydratePreferences(safeParse(preferences)));
  target.dispatch(hydrateProgress(safeParse(progress)));
}
