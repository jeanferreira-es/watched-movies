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
  /** Pastas do usuário onde o título está. Só saem por ação manual. */
  folders?: string[];
  updatedAt: number;
}

/** Pasta criada pelo usuário (ex.: "Ver com amigos"). */
export interface Folder {
  id: string;
  name: string;
  createdAt: number;
}

/** Lista que pode ser reordenada pelo usuário: uma das listas fixas ou uma pasta (`folder:<id>`). */
export type OrderKey = LibraryListKey | `folder:${string}`;

export interface LibraryState {
  entries: Record<string, LibraryEntry>;
  folders: Record<string, Folder>;
  /** Ordem manual (chaves de `entryKey`) de cada lista que o usuário organizou arrastando. */
  orders: Partial<Record<OrderKey, string[]>>;
  hydrated: boolean;
}

export const FOLDER_NAME_MAX = 40;

export const entryKey = (type: MediaType, id: number) => `${type}:${id}`;

export const folderOrderKey = (folderId: string): OrderKey => `folder:${folderId}`;

const initialState: LibraryState = { entries: {}, folders: {}, orders: {}, hydrated: false };

/** O título aparece nessa lista? */
function belongsTo(entry: LibraryEntry, list: OrderKey) {
  if (list.startsWith('folder:')) return !!entry.folders?.includes(list.slice('folder:'.length));
  return list === 'favorites' ? entry.favorite : entry.status === list;
}

/** Tira o título da ordem manual das listas em que ele não está mais (se voltar, entra no topo). */
function pruneOrders(state: LibraryState, key: string, entry: LibraryEntry | null) {
  for (const list of Object.keys(state.orders) as OrderKey[]) {
    const order = state.orders[list];
    if (order?.includes(key) && (!entry || !belongsTo(entry, list))) state.orders[list] = order.filter((item) => item !== key);
  }
}

/** Um título continua salvo enquanto tiver status, favorito ou alguma pasta. */
const isEmpty = (entry: LibraryEntry) => !entry.status && !entry.favorite && !entry.folders?.length;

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
    folders: prev?.folders ?? [],
    updatedAt: at,
  };
  change(entry);

  if (isEmpty(entry)) delete state.entries[key];
  else state.entries[key] = entry;
  pruneOrders(state, key, isEmpty(entry) ? null : entry);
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
      state.folders = {};
      state.orders = {};
    },
    /**
     * Salva a ordem arrastada. `keys` são os títulos visíveis na nova ordem; se a lista estava filtrada
     * (ex.: "Quero assistir" de uma pasta), eles trocam de lugar só entre si e o resto fica onde estava.
     */
    reorderList(state, action: PayloadAction<{ list: OrderKey; keys: string[] }>) {
      const { list, keys } = action.payload;
      const current = sortByOrder(
        Object.values(state.entries).filter((entry) => belongsTo(entry, list)),
        state.orders[list],
      ).map((entry) => entryKey(entry.type, entry.id));
      const visible = new Set(keys.filter((key) => current.includes(key)));
      const moved = keys.filter((key) => visible.has(key));
      let next = 0;
      state.orders[list] = current.map((key) => (visible.has(key) ? moved[next++] : key));
    },
    hydrateOrders(state, action: PayloadAction<LibraryState['orders'] | null>) {
      if (action.payload && typeof action.payload === 'object') state.orders = action.payload;
    },
    createFolder: {
      reducer(state, action: PayloadAction<Folder>) {
        state.folders[action.payload.id] = action.payload;
      },
      prepare(name: string) {
        const at = Date.now();
        const id = `f_${at.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        return { payload: { id, name: name.trim().slice(0, FOLDER_NAME_MAX), createdAt: at } };
      },
    },
    renameFolder(state, action: PayloadAction<{ id: string; name: string }>) {
      const folder = state.folders[action.payload.id];
      const name = action.payload.name.trim().slice(0, FOLDER_NAME_MAX);
      if (folder && name) folder.name = name;
    },
    /** Exclui a pasta. Os títulos continuam nas outras listas; os que só estavam nela saem da biblioteca. */
    deleteFolder(state, action: PayloadAction<string>) {
      const id = action.payload;
      delete state.folders[id];
      delete state.orders[folderOrderKey(id)];
      for (const [key, entry] of Object.entries(state.entries)) {
        if (!entry.folders?.includes(id)) continue;
        entry.folders = entry.folders.filter((folder) => folder !== id);
        if (isEmpty(entry)) {
          delete state.entries[key];
          pruneOrders(state, key, null);
        }
      }
    },
    /** Põe ou tira o título de uma pasta (sempre por ação do usuário). */
    toggleInFolder: {
      reducer(state, action: PayloadAction<ItemPayload & { folderId: string }>) {
        const { folderId } = action.payload;
        if (!state.folders[folderId]) return;
        upsert(state, action.payload, (entry) => {
          const folders = entry.folders ?? [];
          entry.folders = folders.includes(folderId) ? folders.filter((id) => id !== folderId) : [...folders, folderId];
        });
      },
      prepare(payload: { item: MediaSummary; type: MediaType; folderId: string }) {
        return { payload: { ...payload, at: Date.now() } };
      },
    },
    hydrateFolders(state, action: PayloadAction<Record<string, Folder> | null>) {
      if (action.payload && typeof action.payload === 'object') state.folders = action.payload;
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

export const {
  toggleStatus,
  toggleFavorite,
  clearLibrary,
  hydrateLibrary,
  createFolder,
  renameFolder,
  deleteFolder,
  toggleInFolder,
  hydrateFolders,
  reorderList,
  hydrateOrders,
} = librarySlice.actions;
export default librarySlice.reducer;

// Seletores
type WithLibrary = { library: LibraryState };

export const selectEntries = (state: WithLibrary) => state.library.entries;
export const selectFolderMap = (state: WithLibrary) => state.library.folders;
export const selectOrders = (state: WithLibrary) => state.library.orders;

/**
 * Ordena pela ordem manual; títulos que ainda não estão nela (recém-adicionados) vêm antes,
 * dos mais recentes para os mais antigos.
 */
function sortByOrder(list: LibraryEntry[], order?: string[]) {
  const byRecent = list.sort((a, b) => b.updatedAt - a.updatedAt);
  if (!order?.length) return byRecent;
  const position = new Map(order.map((key, index) => [key, index]));
  const at = (entry: LibraryEntry) => position.get(entryKey(entry.type, entry.id)) ?? -1;
  return byRecent.sort((a, b) => at(a) - at(b));
}

/** Pastas em ordem de criação. */
export function sortedFolders(folders: Record<string, Folder>) {
  return Object.values(folders).sort((a, b) => a.createdAt - b.createdAt);
}

/** Títulos de uma pasta, na ordem que o usuário arrastou (novos e não organizados primeiro). */
export function entriesInFolder(entries: Record<string, LibraryEntry>, folderId: string, order?: string[]) {
  return sortByOrder(
    Object.values(entries).filter((entry) => entry.folders?.includes(folderId)),
    order,
  );
}

/** Já existe outra pasta com esse nome (sem diferenciar maiúsculas e acentos)? */
export function folderNameTaken(folders: Record<string, Folder>, name: string, exceptId?: string) {
  const normalize = (value: string) =>
    value
      .trim()
      .toLocaleLowerCase('pt-BR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const target = normalize(name);
  return Object.values(folders).some((folder) => folder.id !== exceptId && normalize(folder.name) === target);
}

export const selectEntry = (state: WithLibrary, type: MediaType, id: number) =>
  state.library.entries[entryKey(type, id)] as LibraryEntry | undefined;

export function entriesForList(entries: Record<string, LibraryEntry>, list: LibraryListKey, order?: string[]) {
  return sortByOrder(
    Object.values(entries).filter((entry) => belongsTo(entry, list)),
    order,
  );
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
