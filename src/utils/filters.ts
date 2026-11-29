import type { MediaType } from '../types/tmdb';

export type SortKey = 'popularity' | 'rating' | 'recent';
export type PeriodKey = 'any' | 'thisYear' | '2020s' | '2010s' | '2000s' | '1990s' | 'older';

export interface MediaFilters {
  sortBy: SortKey;
  genres: number[];
  period: PeriodKey;
  minRating: number | null;
}

export const DEFAULT_FILTERS: MediaFilters = {
  sortBy: 'popularity',
  genres: [],
  period: 'any',
  minRating: null,
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'popularity', label: 'Populares' },
  { value: 'rating', label: 'Mais bem avaliados' },
  { value: 'recent', label: 'Lançamentos' },
];

export const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: 'any', label: 'Qualquer época' },
  { value: 'thisYear', label: 'Este ano' },
  { value: '2020s', label: 'Anos 2020' },
  { value: '2010s', label: 'Anos 2010' },
  { value: '2000s', label: 'Anos 2000' },
  { value: '1990s', label: 'Anos 90' },
  { value: 'older', label: 'Antes de 1990' },
];

export const RATING_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Qualquer nota' },
  { value: 6, label: '6+' },
  { value: 7, label: '7+' },
  { value: 8, label: '8+' },
];

const toISODate = (date: Date) => date.toISOString().slice(0, 10);

export function periodRange(period: PeriodKey, now = new Date()): { gte?: string; lte?: string } {
  const year = now.getFullYear();
  switch (period) {
    case 'thisYear':
      return { gte: `${year}-01-01`, lte: `${year}-12-31` };
    case '2020s':
      return { gte: '2020-01-01', lte: '2029-12-31' };
    case '2010s':
      return { gte: '2010-01-01', lte: '2019-12-31' };
    case '2000s':
      return { gte: '2000-01-01', lte: '2009-12-31' };
    case '1990s':
      return { gte: '1990-01-01', lte: '1999-12-31' };
    case 'older':
      return { lte: '1989-12-31' };
    default:
      return {};
  }
}

/** Converte os filtros da UI em parâmetros do endpoint /discover do TMDB. */
export function buildDiscoverParams(type: MediaType, filters: MediaFilters, now = new Date()) {
  const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date';
  const params: Record<string, string | number> = {};
  let minVotes = 0;
  let { gte, lte } = periodRange(filters.period, now);

  switch (filters.sortBy) {
    case 'rating':
      params.sort_by = 'vote_average.desc';
      minVotes = 300; // evita títulos obscuros com nota 10 e 2 votos
      break;
    case 'recent': {
      params.sort_by = `${dateField}.desc`;
      const today = toISODate(now);
      lte = !lte || lte > today ? today : lte; // só o que já estreou
      minVotes = 20;
      break;
    }
    default:
      params.sort_by = 'popularity.desc';
  }

  if (filters.genres.length) params.with_genres = filters.genres.join(',');
  if (filters.minRating) {
    params['vote_average.gte'] = filters.minRating;
    minVotes = Math.max(minVotes, 50);
  }
  if (minVotes) params['vote_count.gte'] = minVotes;
  if (gte) params[`${dateField}.gte`] = gte;
  if (lte) params[`${dateField}.lte`] = lte;

  return params;
}

export function countActiveFilters(filters: MediaFilters) {
  return (
    Number(filters.sortBy !== DEFAULT_FILTERS.sortBy) +
    Number(filters.genres.length > 0) +
    Number(filters.period !== DEFAULT_FILTERS.period) +
    Number(filters.minRating !== DEFAULT_FILTERS.minRating)
  );
}
