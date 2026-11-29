import axios, { isAxiosError, isCancel as axiosIsCancel } from 'axios';
import type {
  Genre,
  MediaDetails,
  MediaSummary,
  MediaType,
  Paginated,
  PersonDetails,
  SeasonDetails,
} from '../types/tmdb';
import { buildDiscoverParams, DEFAULT_FILTERS, type MediaFilters, upcomingParams } from '../utils/filters';

const ACCESS_TOKEN = process.env.EXPO_PUBLIC_TMDB_ACCESS_TOKEN;
const API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY;

/** false quando o app foi gerado sem nenhuma chave do TMDB (ex.: build sem o .env). */
export const hasCredentials = Boolean(ACCESS_TOKEN || API_KEY);

/** Limite de páginas da API do TMDB. */
export const MAX_PAGES = 500;

if (__DEV__ && !ACCESS_TOKEN && !API_KEY) {
  console.warn('Defina EXPO_PUBLIC_TMDB_ACCESS_TOKEN no .env (veja .env.example).');
}

// eslint-disable-next-line import/no-named-as-default-member
const api = axios.create({
  baseURL: 'https://api.themoviedb.org/3',
  timeout: 12000,
  // Token v4 vai no header (não aparece na URL nem em logs de requisição).
  headers: ACCESS_TOKEN ? { Authorization: `Bearer ${ACCESS_TOKEN}` } : undefined,
});

api.interceptors.request.use((config) => {
  config.params = {
    language: 'pt-BR',
    ...(ACCESS_TOKEN ? null : { api_key: API_KEY }),
    ...config.params,
  };
  return config;
});

export const isCancel = axiosIsCancel;

export type ApiProblem = 'missing-key' | 'invalid-key' | 'offline' | 'server';

/** Classifica uma falha para a tela explicar o que aconteceu. */
export function apiProblem(error: unknown): ApiProblem {
  if (!hasCredentials) return 'missing-key';
  if (isAxiosError(error)) {
    if (error.response?.status === 401) return 'invalid-key';
    if (!error.response) return 'offline';
  }
  return 'server';
}

export type ImageSize = 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original';

export function imageUrl(path: string | null | undefined, size: ImageSize = 'w342') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

interface ListArgs {
  type: MediaType;
  query?: string;
  filters?: MediaFilters;
  page?: number;
  signal?: AbortSignal;
}

/** Busca por nome quando há texto; senão usa /discover com os filtros. */
export async function fetchList({ type, query, filters = DEFAULT_FILTERS, page = 1, signal }: ListArgs) {
  const trimmed = query?.trim();
  const url = trimmed ? `/search/${type}` : `/discover/${type}`;
  const params = trimmed ? { query: trimmed } : buildDiscoverParams(type, filters);
  const { data } = await api.get<Paginated<MediaSummary>>(url, {
    params: { ...params, page, include_adult: false },
    signal,
  });
  return data;
}

export async function fetchPopular({ type, signal }: { type: MediaType; signal?: AbortSignal }) {
  const { data } = await api.get<Paginated<MediaSummary>>(`/${type}/popular`, { signal });
  return data;
}

export async function fetchTrending({ signal }: { signal?: AbortSignal } = {}) {
  const { data } = await api.get<Paginated<MediaSummary>>('/trending/all/day', { signal });
  return data.results.filter((item) => item.media_type === 'movie' || item.media_type === 'tv');
}

export async function fetchDetails({ type, id, signal }: { type: MediaType; id: number; signal?: AbortSignal }) {
  const { data } = await api.get<MediaDetails>(`/${type}/${id}`, {
    params: {
      append_to_response: `credits,videos,watch/providers,recommendations,similar${type === 'movie' ? ',release_dates' : ''}`,
      include_video_language: 'pt,en,null',
    },
    signal,
  });
  return data;
}

/** Filmes que ainda vão estrear (de amanhã até `months` meses), dos mais aguardados para os menos. */
export async function fetchUpcoming({ months = 12, signal }: { months?: number; signal?: AbortSignal } = {}) {
  const { data } = await api.get<Paginated<MediaSummary>>('/discover/movie', {
    params: { ...upcomingParams(new Date(), months), include_adult: false },
    signal,
  });
  return data;
}

/** Pessoa com toda a filmografia. Sem biografia em português, usa a em inglês. */
export async function fetchPerson({ id, signal }: { id: number; signal?: AbortSignal }) {
  const { data } = await api.get<PersonDetails>(`/person/${id}`, {
    params: { append_to_response: 'combined_credits' },
    signal,
  });
  if (!data.biography?.trim()) {
    const { data: english } = await api.get<PersonDetails>(`/person/${id}`, { params: { language: 'en-US' }, signal });
    return { ...data, biography: english.biography ?? '' };
  }
  return data;
}

/** Episódios de uma temporada, com nota e sinopse de cada um. */
export async function fetchSeason({ tvId, seasonNumber, signal }: { tvId: number; seasonNumber: number; signal?: AbortSignal }) {
  const { data } = await api.get<SeasonDetails>(`/tv/${tvId}/season/${seasonNumber}`, { signal });
  return data;
}

export async function fetchGenres({ type, signal }: { type: MediaType; signal?: AbortSignal }) {
  const { data } = await api.get<{ genres: Genre[] }>(`/genre/${type}/list`, { signal });
  return data.genres;
}

export default api;
