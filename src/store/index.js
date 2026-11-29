import AsyncStorage from '@react-native-async-storage/async-storage';
import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import themeReducer, { hydrateTheme, setThemeMode } from './themeSlice';

const THEME_KEY = '@watched-movies/theme-mode';

// Persiste a preferência de tema sempre que ela muda.
const persistence = createListenerMiddleware();
persistence.startListening({
  actionCreator: setThemeMode,
  effect: async (action) => {
    try {
      await AsyncStorage.setItem(THEME_KEY, action.payload);
    } catch {
      // sem persistência, o app continua funcionando
    }
  },
});

export const store = configureStore({
  reducer: {
    theme: themeReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(persistence.middleware),
});

export async function loadPersistedState() {
  let mode = null;
  try {
    mode = await AsyncStorage.getItem(THEME_KEY);
  } catch {
    // ignora e usa o padrão
  }
  store.dispatch(hydrateTheme(mode));
}
