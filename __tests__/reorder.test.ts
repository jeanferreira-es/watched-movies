import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPersistedState, makeStore, STORAGE_KEYS } from '../src/store';
import libraryReducer, {
  clearLibrary,
  createFolder,
  deleteFolder,
  entriesForList,
  entriesInFolder,
  folderOrderKey,
  type LibraryState,
  reorderList,
  toggleInFolder,
  toggleStatus,
} from '../src/store/librarySlice';
import type { MediaSummary } from '../src/types/tmdb';

const movie = (id: number, title: string): MediaSummary => ({ id, title, poster_path: null, backdrop_path: null });
const dune = movie(1, 'Duna');
const barbie = movie(2, 'Barbie');
const oppenheimer = movie(3, 'Oppenheimer');
const wicked = movie(4, 'Wicked');

const titles = (state: LibraryState) => entriesForList(state.entries, 'watchlist', state.orders.watchlist).map((e) => e.title);

function watchlist(...items: MediaSummary[]) {
  let state = libraryReducer(undefined, { type: 'init' });
  let at = 1000;
  for (const item of items) {
    const action = toggleStatus({ item, type: 'movie', status: 'watchlist' });
    state = libraryReducer(state, { ...action, payload: { ...action.payload, at: at++ } });
  }
  return state;
}

describe('reorganizar arrastando', () => {
  it('sem ordem manual, mais recentes primeiro; depois segue a ordem arrastada', () => {
    let state = watchlist(dune, barbie, oppenheimer);
    expect(titles(state)).toEqual(['Oppenheimer', 'Barbie', 'Duna']);

    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:3', 'movie:2'] }));
    expect(titles(state)).toEqual(['Duna', 'Oppenheimer', 'Barbie']);
  });

  it('título novo entra no topo sem bagunçar a ordem', () => {
    let state = watchlist(dune, barbie);
    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:2'] }));
    state = libraryReducer(state, toggleStatus({ item: wicked, type: 'movie', status: 'watchlist' }));
    expect(titles(state)).toEqual(['Wicked', 'Duna', 'Barbie']);
  });

  it('quem sai da lista sai da ordem e, se voltar, volta no topo', () => {
    let state = watchlist(dune, barbie, oppenheimer);
    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:2', 'movie:3'] }));
    state = libraryReducer(state, toggleStatus({ item: oppenheimer, type: 'movie', status: 'watched' }));
    expect(state.orders.watchlist).toEqual(['movie:1', 'movie:2']);

    state = libraryReducer(state, toggleStatus({ item: oppenheimer, type: 'movie', status: 'watchlist' }));
    expect(titles(state)).toEqual(['Oppenheimer', 'Duna', 'Barbie']);
  });

  it('lista filtrada troca só os visíveis entre si', () => {
    let state = watchlist(dune, barbie, oppenheimer, wicked);
    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:2', 'movie:3', 'movie:4'] }));
    // Só Duna e Oppenheimer visíveis (ex.: filtro por pasta): inverte os dois, Barbie e Wicked ficam onde estão.
    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:3', 'movie:1'] }));
    expect(titles(state)).toEqual(['Oppenheimer', 'Barbie', 'Duna', 'Wicked']);
  });

  it('cada pasta tem sua ordem; excluir a pasta apaga a ordem', () => {
    const create = createFolder('Ver com amigos');
    const folderId = create.payload.id;
    let state = libraryReducer(undefined, create);
    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    state = libraryReducer(state, toggleInFolder({ item: barbie, type: 'movie', folderId }));
    state = libraryReducer(state, reorderList({ list: folderOrderKey(folderId), keys: ['movie:1', 'movie:2'] }));
    const inFolder = () => entriesInFolder(state.entries, folderId, state.orders[folderOrderKey(folderId)]).map((e) => e.title);
    expect(inFolder()).toEqual(['Duna', 'Barbie']);

    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    expect(state.orders[folderOrderKey(folderId)]).toEqual(['movie:2']);

    state = libraryReducer(state, deleteFolder(folderId));
    expect(state.orders[folderOrderKey(folderId)]).toBeUndefined();
  });

  it('"Apagar minhas listas" limpa as ordens', () => {
    let state = watchlist(dune, barbie);
    state = libraryReducer(state, reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:2'] }));
    state = libraryReducer(state, clearLibrary());
    expect(state.orders).toEqual({});
  });

  it('a ordem fica salva no aparelho', async () => {
    await AsyncStorage.clear();
    const store = makeStore();
    store.dispatch(toggleStatus({ item: dune, type: 'movie', status: 'watchlist' }));
    store.dispatch(toggleStatus({ item: barbie, type: 'movie', status: 'watchlist' }));
    store.dispatch(reorderList({ list: 'watchlist', keys: ['movie:1', 'movie:2'] }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS.orders)) ?? '{}')).toEqual({ watchlist: ['movie:1', 'movie:2'] });

    const fresh = makeStore();
    await loadPersistedState(fresh);
    expect(titles(fresh.getState().library)).toEqual(['Duna', 'Barbie']);
  });
});
