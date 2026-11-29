import libraryReducer from '../src/store/librarySlice';
import progressReducer, {
  clearShowProgress,
  episodeCode,
  isWatched,
  lastWatched,
  nextEpisode,
  progressCounts,
  setEpisodesWatched,
  type ShowSnapshot,
} from '../src/store/progressSlice';
import { buildDiscoverParams, DEFAULT_FILTERS, matchesCategory } from '../src/utils/filters';

const show: ShowSnapshot = {
  id: 1399,
  name: 'Ruptura',
  poster_path: '/p.jpg',
  backdrop_path: null,
  vote_average: 8.4,
  first_air_date: '2022-02-18',
  seasons: [
    { id: 0, season_number: 0, name: 'Especiais', episode_count: 3, air_date: null, poster_path: null },
    { id: 1, season_number: 1, name: 'T1', episode_count: 9, air_date: '2022-02-18', poster_path: null },
    { id: 2, season_number: 2, name: 'T2', episode_count: 10, air_date: '2025-01-17', poster_path: null },
  ],
  last_episode_to_air: { air_date: '2025-02-07', season_number: 2, episode_number: 4 },
};

const mark = (state: ReturnType<typeof progressReducer> | undefined, season: number, episodes: number[], watched = true) =>
  progressReducer(state, setEpisodesWatched({ show, season, episodes, watched }));

describe('progressSlice', () => {
  it('registra episódios vistos e calcula onde você parou e o próximo', () => {
    let state = mark(undefined, 1, [1, 2, 3]);
    const progress = state.shows['1399'];
    expect(isWatched(progress, 1, 2)).toBe(true);
    expect(lastWatched(progress)).toEqual({ season: 1, episode: 3 });
    expect(nextEpisode(progress)).toEqual({ season: 1, episode: 4 });

    // fim da temporada 1 → próximo é T2E1
    state = mark(state, 1, [4, 5, 6, 7, 8, 9]);
    expect(episodeCode(nextEpisode(state.shows['1399'])!)).toBe('T2E1');
  });

  it('fica "em dia" quando o próximo episódio ainda não foi exibido', () => {
    let state = mark(undefined, 1, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    state = mark(state, 2, [1, 2, 3, 4]);
    const progress = state.shows['1399'];
    expect(nextEpisode(progress)).toBeNull();
    expect(progressCounts(progress)).toEqual({ watched: 13, aired: 13 });
  });

  it('ignora especiais no "onde parei" e na contagem', () => {
    let state = mark(undefined, 1, [1]);
    state = mark(state, 0, [1, 2]);
    expect(lastWatched(state.shows['1399'])).toEqual({ season: 1, episode: 1 });
    expect(progressCounts(state.shows['1399']).watched).toBe(1);
  });

  it('desmarcar tudo remove a série', () => {
    let state = mark(undefined, 1, [1, 2]);
    state = mark(state, 1, [1, 2], false);
    expect(state.shows).toEqual({});
    state = progressReducer(mark(undefined, 1, [1]), clearShowProgress(1399));
    expect(state.shows).toEqual({});
  });

  it('sem nada marcado, sugere começar do T1E1', () => {
    const state = mark(mark(undefined, 2, [1]), 2, [1], false);
    expect(nextEpisode(state.shows['1399'])).toBeNull(); // série removida
    const fresh = mark(undefined, 0, [1]);
    expect(nextEpisode(fresh.shows['1399'])).toEqual({ season: 1, episode: 1 });
  });

  it('marcar episódio coloca a série em "Assistindo", sem tirar de "Assistidos"', () => {
    const action = setEpisodesWatched({ show, season: 1, episodes: [1], watched: true });
    let library = libraryReducer(undefined, action);
    expect(library.entries['tv:1399']).toMatchObject({ status: 'watching', title: 'Ruptura' });

    library = { ...library, entries: { 'tv:1399': { ...library.entries['tv:1399'], status: 'watched' } } };
    expect(libraryReducer(library, action).entries['tv:1399'].status).toBe('watched');
  });
});

describe('categorias', () => {
  it('documentários e realities viram gêneros no /discover', () => {
    expect(buildDiscoverParams('tv', { ...DEFAULT_FILTERS, category: 'reality' })).toMatchObject({ with_genres: '10764' });
    expect(buildDiscoverParams('movie', { ...DEFAULT_FILTERS, category: 'documentary', genres: [36] })).toMatchObject({
      with_genres: '99,36',
      'vote_count.gte': 20,
    });
    // reality não existe para filmes
    expect(buildDiscoverParams('movie', { ...DEFAULT_FILTERS, category: 'reality' })).not.toHaveProperty('with_genres');
  });

  it('filtra resultados de busca pela categoria', () => {
    expect(matchesCategory({ genre_ids: [99, 18] }, 'movie', 'documentary')).toBe(true);
    expect(matchesCategory({ genre_ids: [18] }, 'movie', 'documentary')).toBe(false);
    expect(matchesCategory({ genre_ids: [18] }, 'tv', 'all')).toBe(true);
  });
});
