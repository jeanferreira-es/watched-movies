import type { MediaSummary, Video } from '../src/types/tmdb';
import {
  crewNames,
  dedupeById,
  formatRating,
  formatRuntime,
  getMediaType,
  getTitle,
  getYear,
  pickTrailer,
} from '../src/utils/media';

const movie: MediaSummary = { id: 1, title: 'Duna', release_date: '2021-10-21', poster_path: null, backdrop_path: null };
const show: MediaSummary = { id: 2, name: 'Dark', first_air_date: '2017-12-01', poster_path: null, backdrop_path: null };

describe('utils/media', () => {
  it('lê título e ano de filmes e séries', () => {
    expect(getTitle(movie)).toBe('Duna');
    expect(getTitle(show)).toBe('Dark');
    expect(getYear(movie)).toBe('2021');
    expect(getYear(show)).toBe('2017');
  });

  it('usa media_type quando existe e o fallback quando não', () => {
    expect(getMediaType({ ...movie, media_type: 'tv' }, 'movie')).toBe('tv');
    expect(getMediaType({ ...movie, media_type: 'person' }, 'movie')).toBe('movie');
    expect(getMediaType(show, 'tv')).toBe('tv');
  });

  it('formata duração', () => {
    expect(formatRuntime(null)).toBeNull();
    expect(formatRuntime(45)).toBe('45min');
    expect(formatRuntime(120)).toBe('2h');
    expect(formatRuntime(155)).toBe('2h 35min');
  });

  it('formata nota', () => {
    expect(formatRating(7.856)).toBe('7.9');
    expect(formatRating(0)).toBe('–');
  });

  it('remove itens duplicados mantendo a primeira ocorrência', () => {
    expect(dedupeById([{ id: 1, n: 'a' }, { id: 2, n: 'b' }, { id: 1, n: 'c' }])).toEqual([
      { id: 1, n: 'a' },
      { id: 2, n: 'b' },
    ]);
  });

  it('junta nomes únicos da equipe técnica', () => {
    const details = {
      ...movie,
      genres: [],
      credits: {
        cast: [],
        crew: [
          { id: 1, credit_id: 'a', name: 'Denis Villeneuve', job: 'Director', department: 'Directing' },
          { id: 1, credit_id: 'b', name: 'Denis Villeneuve', job: 'Screenplay', department: 'Writing' },
          { id: 2, credit_id: 'c', name: 'Jon Spaihts', job: 'Screenplay', department: 'Writing' },
        ],
      },
    };
    expect(crewNames(details, ['Director'])).toBe('Denis Villeneuve');
    expect(crewNames(details, ['Screenplay'])).toBe('Denis Villeneuve, Jon Spaihts');
    expect(crewNames(details, ['Editor'])).toBeNull();
  });

  it('prefere trailer oficial em português do YouTube', () => {
    const base = { id: 'x', name: 'v', official: false, iso_639_1: 'en' };
    const videos: Video[] = [
      { ...base, key: 'teaser-pt', site: 'YouTube', type: 'Teaser', iso_639_1: 'pt' },
      { ...base, key: 'trailer-en', site: 'YouTube', type: 'Trailer' },
      { ...base, key: 'trailer-pt', site: 'YouTube', type: 'Trailer', iso_639_1: 'pt', official: true },
      { ...base, key: 'vimeo', site: 'Vimeo', type: 'Trailer', iso_639_1: 'pt', official: true },
    ];
    expect(pickTrailer(videos)?.key).toBe('trailer-pt');
    expect(pickTrailer([])).toBeNull();
  });
});
