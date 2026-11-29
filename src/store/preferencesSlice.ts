import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface PreferencesState {
  /** Modo sem spoiler: esconde sinopses e imagens dos episódios até o usuário tocar. */
  hideEpisodeSpoilers: boolean;
  hydrated: boolean;
}

const initialState: PreferencesState = { hideEpisodeSpoilers: true, hydrated: false };

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    setHideEpisodeSpoilers(state, action: PayloadAction<boolean>) {
      state.hideEpisodeSpoilers = action.payload;
    },
    hydratePreferences(state, action: PayloadAction<Partial<PreferencesState> | null>) {
      if (typeof action.payload?.hideEpisodeSpoilers === 'boolean') {
        state.hideEpisodeSpoilers = action.payload.hideEpisodeSpoilers;
      }
      state.hydrated = true;
    },
  },
});

export const { setHideEpisodeSpoilers, hydratePreferences } = preferencesSlice.actions;
export default preferencesSlice.reducer;
