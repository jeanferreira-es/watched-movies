import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MediaSummary, MediaType } from '../types/tmdb';
import { getDate, getTitle } from '../utils/media';
import { setEpisodesWatched } from './progressSlice';

/** Status exclusivos (um título está em no máximo um deles). Favorito é independente. */
export type ListStatus = 'watchlist' | 'watching' | 'watched';
export type LibraryListKey = ListStatus | 'favorites';

export interface LibraryEntry {
  id: number;
  type: MediaType;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  date: string;
  status: ListStatus | null;
  favorite: boolean;
  updatedAt: number;
}

export interface LibraryState {
  entries: Record<string, LibraryEntry>;
  hydrated: boolean;
}

export const entryKey = (type: MediaType, id: number) => `${type}:${id}`;

const initialState: LibraryState = { entries: {}, hydrated: false };

interface ItemPayload {
  item: MediaSummary;
  type: MediaType;
  at: number;
}

function upsert(state: LibraryState, { item, type, at }: ItemPayload, change: (entry: LibraryEntry) => void) {
  const key = entryKey(type, item.id);
  const prev = state.entries[key];
  const entry: LibraryEntry = {
    id: item.id,
    type,
    title: getTitle(item) || prev?.title || '',
    poster_path: item.poster_path ?? prev?.poster_path ?? null,
    backdrop_path: item.backdrop_path ?? prev?.backdrop_path ?? null,
    vote_average: item.vote_average ?? prev?.vote_average ?? 0,
    date: getDate(item) || prev?.date || '',
    status: prev?.status ?? null,
    favorite: prev?.favorite ?? false,
    updatedAt: at,
  };
  change(entry);

  if (!entry.status && !entry.favorite) delete state.entries[key];
  else state.entries[key] = entry;
}

const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    /** Define o status; repetir o mesmo status remove o título da lista. */
    toggleStatus: {
      reducer(state, action: PayloadAction<ItemPayload & { status: ListStatus }>) {
        const { status } = action.payload;
        upsert(state, action.payload, (entry) => {
          entry.status = entry.status === status ? null : status;
        });
      },
      prepare(payload: { item: MediaSummary; type: MediaType; status: ListStatus }) {
        return { payload: { ...payload, at: Date.now() } };
      },
    },
    toggleFavorite: {
      reducer(state, action: PayloadAction<ItemPayload>) {
        upsert(state, action.payload, (entry) => {
          entry.favorite = !entry.favorite;
        });
      },
      prepare(payload: { item: MediaSummary; type: MediaType }) {
        return { payload: { ...payload, at: Date.now() } };
      },
    },
    clearLibrary(state) {
      state.entries = {};
    },
    hydrateLibrary(state, action: PayloadAction<Record<string, LibraryEntry> | null>) {
      if (action.payload && typeof action.payload === 'object') state.entries = action.payload;
      state.hydrated = true;
    },
  },
  extraReducers: (builder) => {
    // Marcou um episódio como visto: a série passa para "Assistindo" (a menos que já esteja em "Assistidos").
    builder.addCase(setEpisodesWatched, (state, action) => {
      const { show, watched, at } = action.payload;
      if (!watched) return;
      const item: MediaSummary = {
        id: show.id,
        name: show.name,
        poster_path: show.poster_path,
        backdrop_path: show.backdrop_path,
        vote_average: show.vote_average,
        first_air_date: show.first_air_date,
      };
      upsert(state, { item, type: 'tv', at }, (entry) => {
        if (entry.status !== 'watched') entry.status = 'watching';
      });
    });
  },
});

export const { toggleStatus, toggleFavorite, clearLibrary, hydrateLibrary } = librarySlice.actions;
export default librarySlice.reducer;

// Seletores
type WithLibrary = { library: LibraryState };

export const selectEntries = (state: WithLibrary) => state.library.entries;

export const selectEntry = (state: WithLibrary, type: MediaType, id: number) =>
  state.library.entries[entryKey(type, id)] as LibraryEntry | undefined;

export function entriesForList(entries: Record<string, LibraryEntry>, list: LibraryListKey) {
  return Object.values(entries)
    .filter((entry) => (list === 'favorites' ? entry.favorite : entry.status === list))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

/** Converte uma entrada salva no formato aceito pelos cards. */
export function entryToSummary(entry: LibraryEntry): MediaSummary {
  return {
    id: entry.id,
    media_type: entry.type,
    title: entry.title,
    poster_path: entry.poster_path,
    backdrop_path: entry.backdrop_path,
    vote_average: entry.vote_average,
    release_date: entry.date,
  };
}
