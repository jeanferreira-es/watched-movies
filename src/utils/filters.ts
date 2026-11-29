import type { MediaType } from '../types/tmdb';

export type SortKey = 'popularity' | 'rating' | 'recent';
export type PeriodKey =
  | 'any'
  | 'upcoming'
  | 'nextYear'
  | 'thisYear'
  | '2020s'
  | '2010s'
  | '2000s'
  | '1990s'
  | 'older';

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
  { value: 'upcoming', label: 'Em breve' },
  { value: 'nextYear', label: 'Próximo ano' },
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

/** Data no fuso do aparelho no formato AAAA-MM-DD (toISOString usaria UTC e erraria o dia à noite). */
export function toLocalISODate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

/** Períodos que olham para o futuro (títulos que ainda não estrearam). */
export const isFuturePeriod = (period: PeriodKey) => period === 'upcoming' || period === 'nextYear';

export function periodRange(period: PeriodKey, now = new Date()): { gte?: string; lte?: string } {
  const year = now.getFullYear();
  switch (period) {
    case 'upcoming':
      return { gte: toLocalISODate(addDays(now, 1)) };
    case 'nextYear':
      return { gte: `${year + 1}-01-01`, lte: `${year + 1}-12-31` };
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
  const future = isFuturePeriod(filters.period);
  const params: Record<string, string | number> = {};
  let minVotes = 0;
  let { gte, lte } = periodRange(filters.period, now);

  switch (filters.sortBy) {
    case 'rating':
      params.sort_by = 'vote_average.desc';
      minVotes = 300; // evita títulos obscuros com nota 10 e 2 votos
      break;
    case 'recent':
      if (future) {
        // no futuro, "lançamentos" = o que estreia primeiro
        params.sort_by = `${dateField}.asc`;
      } else {
        params.sort_by = `${dateField}.desc`;
        const today = toLocalISODate(now);
        lte = !lte || lte > today ? today : lte; // só o que já estreou
        minVotes = 20;
      }
      break;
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

/** Filmes que estreiam de amanhã até `months` meses à frente, em cinema ou digital. */
export function upcomingParams(now = new Date(), months = 12) {
  return {
    sort_by: 'popularity.desc',
    'primary_release_date.gte': toLocalISODate(addDays(now, 1)),
    'primary_release_date.lte': toLocalISODate(addMonths(now, months)),
    with_release_type: '2|3|4',
  };
}

export function countActiveFilters(filters: MediaFilters) {
  return (
    Number(filters.sortBy !== DEFAULT_FILTERS.sortBy) +
    Number(filters.genres.length > 0) +
    Number(filters.period !== DEFAULT_FILTERS.period) +
    Number(filters.minRating !== DEFAULT_FILTERS.minRating)
  );
}
