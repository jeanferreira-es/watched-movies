import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadPersistedState, makeStore } from '../src/store';
import libraryReducer, {
  clearLibrary,
  createFolder,
  deleteFolder,
  entriesInFolder,
  folderNameTaken,
  renameFolder,
  toggleFavorite,
  toggleInFolder,
  toggleStatus,
} from '../src/store/librarySlice';
import { setEpisodesWatched } from '../src/store/progressSlice';
import type { MediaSummary } from '../src/types/tmdb';

const dune: MediaSummary = { id: 438631, title: 'Duna', poster_path: null, backdrop_path: null };
const barbie: MediaSummary = { id: 346698, title: 'Barbie', poster_path: null, backdrop_path: null };

function withFolder(name = 'Ver com amigos') {
  const action = createFolder(name);
  return { state: libraryReducer(undefined, action), folderId: action.payload.id };
}

describe('pastas', () => {
  it('cria, renomeia e guarda títulos numa pasta', () => {
    let { state, folderId } = withFolder('  Ver com amigos  ');
    expect(state.folders[folderId].name).toBe('Ver com amigos');

    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    state = libraryReducer(state, toggleInFolder({ item: barbie, type: 'movie', folderId }));
    expect(entriesInFolder(state.entries, folderId).map((entry) => entry.title).sort()).toEqual(['Barbie', 'Duna']);

    state = libraryReducer(state, renameFolder({ id: folderId, name: 'Com amigos' }));
    expect(state.folders[folderId].name).toBe('Com amigos');
  });

  it('pasta é opcional e independente do "Quero ver"', () => {
    let { state, folderId } = withFolder();
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watchlist' }));
    expect(state.entries['movie:438631'].folders).toEqual([]);

    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    expect(state.entries['movie:438631']).toMatchObject({ status: 'watchlist', folders: [folderId] });
  });

  it('só sai da pasta manualmente: assistir ou sair do "Quero ver" não tira', () => {
    let { state, folderId } = withFolder();
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watchlist' }));
    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));

    // marcou como assistido (sai do "Quero ver")
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watched' }));
    expect(state.entries['movie:438631']).toMatchObject({ status: 'watched', folders: [folderId] });

    // desmarcou tudo: continua salvo por causa da pasta
    state = libraryReducer(state, toggleStatus({ item: dune, type: 'movie', status: 'watched' }));
    expect(state.entries['movie:438631']).toMatchObject({ status: null, folders: [folderId] });

    // série: marcar episódio também não tira da pasta
    state = libraryReducer(state, toggleInFolder({ item: { ...dune, id: 1, name: 'Dark' }, type: 'tv', folderId }));
    state = libraryReducer(
      state,
      setEpisodesWatched({
        show: { id: 1, name: 'Dark', poster_path: null, backdrop_path: null, seasons: [] },
        season: 1,
        episodes: [1],
        watched: true,
      }),
    );
    expect(state.entries['tv:1']).toMatchObject({ status: 'watching', folders: [folderId] });

    // remoção manual: aí sim sai
    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    expect(state.entries['movie:438631']).toBeUndefined();
  });

  it('excluir a pasta mantém os títulos que estão em outras listas', () => {
    let { state, folderId } = withFolder();
    state = libraryReducer(state, toggleFavorite({ item: dune, type: 'movie' }));
    state = libraryReducer(state, toggleInFolder({ item: dune, type: 'movie', folderId }));
    state = libraryReducer(state, toggleInFolder({ item: barbie, type: 'movie', folderId }));

    state = libraryReducer(state, deleteFolder(folderId));
    expect(state.folders).toEqual({});
    expect(state.entries['movie:438631']).toMatchObject({ favorite: true, folders: [] });
    expect(state.entries['movie:346698']).toBeUndefined();
  });

  it('ignora pasta inexistente e "apagar listas" limpa as pastas', () => {
    let state = libraryReducer(undefined, toggleInFolder({ item: dune, type: 'movie', folderId: 'nao-existe' }));
    expect(state.entries).toEqual({});
    state = libraryReducer(withFolder().state, clearLibrary());
    expect(state.folders).toEqual({});
  });

  it('detecta nome repetido sem diferenciar maiúsculas e acentos', () => {
    const { state, folderId } = withFolder('Assistir com a família');
    expect(folderNameTaken(state.folders, 'assistir com a FAMILIA')).toBe(true);
    expect(folderNameTaken(state.folders, 'assistir com a familia', folderId)).toBe(false);
    expect(folderNameTaken(state.folders, 'Ver com amigos')).toBe(false);
  });

  it('salva e recarrega pastas', async () => {
    await AsyncStorage.clear();
    const store = makeStore();
    const { payload } = store.dispatch(createFolder('Família'));
    store.dispatch(toggleInFolder({ item: dune, type: 'movie', folderId: payload.id }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const fresh = makeStore();
    await loadPersistedState(fresh);
    expect(fresh.getState().library.folders[payload.id].name).toBe('Família');
    expect(fresh.getState().library.entries['movie:438631'].folders).toEqual([payload.id]);
  });
});
