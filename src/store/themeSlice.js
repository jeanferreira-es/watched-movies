import { createSlice } from '@reduxjs/toolkit';

export const THEME_MODES = ['system', 'light', 'dark'];

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: 'system',
    hydrated: false,
  },
  reducers: {
    setThemeMode(state, action) {
      if (THEME_MODES.includes(action.payload)) state.mode = action.payload;
    },
    hydrateTheme(state, action) {
      if (THEME_MODES.includes(action.payload)) state.mode = action.payload;
      state.hydrated = true;
    },
  },
});

export const { setThemeMode, hydrateTheme } = themeSlice.actions;
export default themeSlice.reducer;
