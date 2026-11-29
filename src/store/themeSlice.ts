import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'system' | 'light' | 'dark';
export const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];

const isThemeMode = (value: unknown): value is ThemeMode => THEME_MODES.includes(value as ThemeMode);

interface ThemeState {
  mode: ThemeMode;
  hydrated: boolean;
}

const initialState: ThemeState = { mode: 'system', hydrated: false };

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      if (isThemeMode(action.payload)) state.mode = action.payload;
    },
    hydrateTheme(state, action: PayloadAction<string | null>) {
      if (isThemeMode(action.payload)) state.mode = action.payload;
      state.hydrated = true;
    },
  },
});

export const { setThemeMode, hydrateTheme } = themeSlice.actions;
export default themeSlice.reducer;
