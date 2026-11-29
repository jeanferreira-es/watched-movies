import preferencesReducer, { hydratePreferences, setHideEpisodeSpoilers } from '../src/store/preferencesSlice';
import type { Episode, PersonCredit, PersonDetails, SeasonSummary } from '../src/types/tmdb';
import { bestEpisode, isAired, ratingTone, seasonAverage, seasonLabel, sortSeasons } from '../src/utils/episodes';
import { crewPeople } from '../src/utils/media';
import { creditSubtitle, filmography, formatLifespan } from '../src/utils/people';

const credit = (over: Partial<PersonCredit>): PersonCredit => ({
  id: 1,
  media_type: 'movie',
  credit_id: Math.random().toString(36),
  poster_path: null,
  backdrop_path: null,
  ...over,
});

describe('utils/people', () => {
  const person: PersonDetails = {
    id: 9,
    name: 'Greta Gerwig',
    biography: '',
    birthday: '1983-08-04',
    deathday: null,
    place_of_birth: null,
    profile_path: null,
    combined_credits: {
      cast: [
        credit({ id: 1, title: 'Frances Ha', release_date: '2012-09-01', character: 'Frances' }),
        credit({ id: 2, media_type: 'tv', name: 'Talk Show', first_air_date: '2015-01-01', character: 'Self', genre_ids: [10767] }),
        credit({ id: 3, title: 'Anunciado', character: 'Ela' }),
        credit({ id: 1, title: 'Frances Ha', release_date: '2012-09-01', character: 'Narradora' }),
      ],
      crew: [
        credit({ id: 10, title: 'Lady Bird', release_date: '2017-11-03', job: 'Director', department: 'Directing' }),
        credit({ id: 11, title: 'Barbie', release_date: '2023-07-21', job: 'Director', department: 'Directing' }),
        credit({ id: 11, title: 'Barbie', release_date: '2023-07-21', job: 'Screenplay', department: 'Writing' }),
        credit({ id: 12, title: 'Produzido', release_date: '2020-01-01', job: 'Producer', department: 'Production' }),
      ],
    },
  };

  it('separa atuação, direção e roteiro, sem talk shows nem duplicatas', () => {
    const groups = filmography(person);
    // sem data primeiro ("anunciado"), depois do mais recente ao mais antigo
    expect(groups.acting.map((item) => item.id)).toEqual([3, 1]);
    expect(groups.acting[1].roles).toEqual(['Frances', 'Narradora']);
    expect(groups.directing.map((item) => item.title)).toEqual(['Barbie', 'Lady Bird']);
    expect(groups.writing).toHaveLength(1);
    expect(groups.writing[0].roles).toEqual(['Roteiro']);
  });

  it('monta a legenda do card com ano e papel', () => {
    const [announced, frances] = filmography(person).acting;
    expect(creditSubtitle(frances)).toBe('2012 · Frances, Narradora');
    expect(creditSubtitle(announced)).toBe('Em breve · Ela');
  });

  it('calcula idade e período de vida', () => {
    const now = new Date(2026, 10, 29);
    expect(formatLifespan('1983-08-04', null, now)).toBe('43 anos');
    expect(formatLifespan('1983-12-25', null, now)).toBe('42 anos');
    expect(formatLifespan('1946-01-08', '2020-03-01', now)).toBe('1946–2020 (74 anos)');
    expect(formatLifespan(null, null, now)).toBeNull();
  });

  it('lista pessoas da equipe sem repetir', () => {
    const details = {
      id: 1,
      genres: [],
      poster_path: null,
      backdrop_path: null,
      credits: {
        cast: [],
        crew: [
          { id: 7, credit_id: 'a', name: 'Lilly', job: 'Director', department: 'Directing' },
          { id: 8, credit_id: 'b', name: 'Lana', job: 'Director', department: 'Directing' },
          { id: 7, credit_id: 'c', name: 'Lilly', job: 'Screenplay', department: 'Writing' },
        ],
      },
    };
    expect(crewPeople(details, ['Director', 'Screenplay'])).toEqual([
      { id: 7, name: 'Lilly' },
      { id: 8, name: 'Lana' },
    ]);
  });
});

describe('utils/episodes', () => {
  const now = new Date(2026, 10, 29, 12);
  const ep = (n: number, vote: number, votes: number, air: string | null): Episode => ({
    id: n,
    season_number: 1,
    episode_number: n,
    name: `Ep ${n}`,
    overview: '',
    still_path: null,
    air_date: air,
    runtime: 50,
    vote_average: vote,
    vote_count: votes,
  });
  const episodes = [ep(1, 8, 100, '2026-10-01'), ep(2, 9.2, 80, '2026-10-08'), ep(3, 0, 0, '2026-12-20')];

  it('classifica as notas em faixas', () => {
    expect(ratingTone(9)).toBe('great');
    expect(ratingTone(7.9)).toBe('good');
    expect(ratingTone(6.6)).toBe('ok');
    expect(ratingTone(5)).toBe('low');
    expect(ratingTone(8, 0)).toBe('none');
  });

  it('considera só episódios exibidos e com votos', () => {
    expect(isAired(episodes[2], now)).toBe(false);
    expect(seasonAverage(episodes, now)).toBeCloseTo(8.6);
    expect(bestEpisode(episodes, now)?.episode_number).toBe(2);
    expect(seasonAverage([episodes[2]], now)).toBeNull();
  });

  it('ordena temporadas com especiais no fim e sem temporadas vazias', () => {
    const season = (n: number, count = 10): SeasonSummary => ({
      id: n,
      season_number: n,
      name: `S${n}`,
      episode_count: count,
      air_date: null,
      poster_path: null,
    });
    expect(sortSeasons([season(0), season(2), season(1), season(3, 0)]).map((s) => s.season_number)).toEqual([1, 2, 0]);
    expect(seasonLabel(season(0))).toBe('Especiais');
    expect(seasonLabel(season(2))).toBe('Temporada 2');
  });
});

describe('preferencesSlice', () => {
  it('começa em modo sem spoiler e respeita o que foi salvo', () => {
    let state = preferencesReducer(undefined, hydratePreferences(null));
    expect(state).toEqual({ hideEpisodeSpoilers: true, hydrated: true });
    state = preferencesReducer(state, setHideEpisodeSpoilers(false));
    expect(state.hideEpisodeSpoilers).toBe(false);
    expect(preferencesReducer(undefined, hydratePreferences({ hideEpisodeSpoilers: false })).hideEpisodeSpoilers).toBe(false);
  });
});
