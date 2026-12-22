import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPersistedState, makeStore, STORAGE_KEYS } from '../src/store';
import libraryReducer, {
  clearLibrary,
  entriesForList,
  hydrateLibrary,
  toggleFavorite,
  toggleStatus,
} from '../src/store/librarySlice';
import themeReducer, { hydrateTheme, setThemeMode } from '../src/store/themeSlice';
import type { MediaSummary } from '../src/types/tmdb';

const dune: MediaSummary = { id: 438631, title: 'Duna', poster_path: '/p.jpg', backdrop_path: null, vote_average: 7.8 };
const dark: MediaSummary = { id: 70523, name: 'Dark', poster_path: null, backdrop_path: null };

describe('librarySlice', () => {
  const initial = libraryReducer(undefined, { type: '@@init' });

  it('adiciona, troca e remove status', () => {
    let state = libraryReducer(initial, toggleStatus({ item: dune, type: 'movie', status: 'watchlist' }));
    expect(state.entries['movie:438631']).toMatchObject({ title: 'Duna', status: 'watchlist', favorite: false });

    // status são exclusivos: marcar "assistido" tira de "quero assistir"
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watched' }));
    expect(state.entries['movie:438631'].status).toBe('watched');

    // repetir o mesmo status remove; sem favorito, a entrada some
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watched' }));
    expect(state.entries['movie:438631']).toBeUndefined();
  });

  it('favorito é independente do status', () => {
    let state = libraryReducer(initial, toggleFavorite({ item: dark, type: 'tv' }));
    state = libraryReducer(state, toggleStatus({ item: dark, type: 'tv', status: 'watching' }));
    expect(state.entries['tv:70523']).toMatchObject({ title: 'Dark', favorite: true, status: 'watching' });

    state = libraryReducer(state, toggleStatus({ item: dark, type: 'tv', status: 'watching' }));
    expect(state.entries['tv:70523']).toMatchObject({ favorite: true, status: null });
  });

  it('separa filmes e séries com o mesmo id', () => {
    let state = libraryReducer(initial, toggleStatus({ item: { ...dune, id: 1 }, type: 'movie', status: 'watched' }));
    state = libraryReducer(state, toggleStatus({ item: { ...dark, id: 1 }, type: 'tv', status: 'watched' }));
    expect(entriesForList(state.entries, 'watched')).toHaveLength(2);
  });

  it('ordena a lista pelo mais recente', () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValueOnce(1).mockReturnValueOnce(2);
    let state = libraryReducer(initial, toggleStatus({ item: dune, type: 'movie', status: 'watchlist' }));
    state = libraryReducer(state, toggleStatus({ item: dark, type: 'tv', status: 'watchlist' }));
    now.mockRestore();

    expect(entriesForList(state.entries, 'watchlist').map((entry) => entry.title)).toEqual(['Dark', 'Duna']);
    expect(entriesForList(state.entries, 'favorites')).toEqual([]);
  });

  it('limpa e reidrata', () => {
    let state = libraryReducer(initial, toggleFavorite({ item: dune, type: 'movie' }));
    state = libraryReducer(state, clearLibrary());
    expect(state.entries).toEqual({});

    state = libraryReducer(initial, hydrateLibrary(null));
    expect(state).toMatchObject({ entries: {}, hydrated: true });
  });
});

describe('themeSlice', () => {
  it('aceita só modos válidos', () => {
    let state = themeReducer(undefined, setThemeMode('dark'));
    expect(state.mode).toBe('dark');
    state = themeReducer(state, hydrateTheme('roxo'));
    expect(state).toEqual({ mode: 'dark', hydrated: true });
  });
});

describe('persistência', () => {
  beforeEach(() => AsyncStorage.clear());

  it('salva e recarrega tema e listas', async () => {
    const store = makeStore();
    store.dispatch(setThemeMode('light'));
    store.dispatch(toggleFavorite({ item: dune, type: 'movie' }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await AsyncStorage.getItem(STORAGE_KEYS.theme)).toBe('light');

    const fresh = makeStore();
    await loadPersistedState(fresh);
    expect(fresh.getState().theme).toEqual({ mode: 'light', hydrated: true });
    expect(fresh.getState().library.entries['movie:438631']).toMatchObject({ favorite: true });
  });

  it('ignora JSON corrompido', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.library, '{quebrado');
    const store = makeStore();
    await loadPersistedState(store);
    expect(store.getState().library).toEqual({ entries: {}, folders: {}, orders: {}, hydrated: true });
  });
});
