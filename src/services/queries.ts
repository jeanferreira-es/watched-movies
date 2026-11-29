import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import type { MediaType } from '../types/tmdb';
import { type Category, DEFAULT_FILTERS, matchesCategory, type MediaFilters } from '../utils/filters';
import { dedupeById } from '../utils/media';
import {
  fetchDetails,
  fetchGenres,
  fetchList,
  fetchPerson,
  fetchPopular,
  fetchSeason,
  fetchTrending,
  fetchUpcoming,
  MAX_PAGES,
} from './api';

export const queryKeys = {
  trending: ['trending'] as const,
  upcoming: ['upcoming'] as const,
  popular: (type: MediaType) => ['popular', type] as const,
  list: (type: MediaType, query: string, filters: MediaFilters) => ['list', type, query, filters] as const,
  details: (type: MediaType, id: number) => ['details', type, id] as const,
  genres: (type: MediaType) => ['genres', type] as const,
  person: (id: number) => ['person', id] as const,
  season: (tvId: number, seasonNumber: number) => ['season', tvId, seasonNumber] as const,
};

export function useTrending() {
  return useQuery({
    queryKey: queryKeys.trending,
    queryFn: ({ signal }) => fetchTrending({ signal }),
    select: (items) => items.slice(0, 10),
  });
}

/** Filmes que estreiam nos próximos 12 meses. */
export function useUpcoming() {
  return useQuery({
    queryKey: queryKeys.upcoming,
    queryFn: ({ signal }) => fetchUpcoming({ signal }),
    select: (page) => page.results.filter((item) => item.poster_path),
  });
}

export function usePopular(type: MediaType) {
  return useQuery({
    queryKey: queryKeys.popular(type),
    queryFn: ({ signal }) => fetchPopular({ type, signal }),
    select: (page) => page.results,
  });
}

export function useGenres(type: MediaType) {
  return useQuery({
    queryKey: queryKeys.genres(type),
    queryFn: ({ signal }) => fetchGenres({ type, signal }),
    staleTime: Infinity,
  });
}

export function useDetails(type: MediaType, id: number) {
  return useQuery({
    queryKey: queryKeys.details(type, id),
    queryFn: ({ signal }) => fetchDetails({ type, id, signal }),
  });
}

export function usePerson(id: number) {
  return useQuery({
    queryKey: queryKeys.person(id),
    queryFn: ({ signal }) => fetchPerson({ id, signal }),
  });
}

export function useSeason(tvId: number, seasonNumber: number) {
  return useQuery({
    queryKey: queryKeys.season(tvId, seasonNumber),
    queryFn: ({ signal }) => fetchSeason({ tvId, seasonNumber, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Primeira página de uma categoria (realities, documentários) para as fileiras da Início. */
export function useCategory(type: MediaType, category: Exclude<Category, 'all'>) {
  const filters: MediaFilters = { ...DEFAULT_FILTERS, category };
  return useQuery({
    queryKey: queryKeys.list(type, '', filters),
    queryFn: ({ signal }) => fetchList({ type, filters, signal }),
    select: (page) => page.results.filter((item) => item.poster_path),
  });
}

/** Lista infinita: busca por nome (ignora filtros) ou /discover com filtros. */
export function useMediaInfinite(type: MediaType, query: string, filters: MediaFilters) {
  // Busca por nome ignora filtros (a API não os aceita), mas mantém a categoria, filtrada localmente.
  const effectiveFilters = query ? { ...DEFAULT_FILTERS, category: filters.category } : filters;

  const result = useInfiniteQuery({
    queryKey: queryKeys.list(type, query, effectiveFilters),
    queryFn: ({ pageParam, signal }) => fetchList({ type, query, filters: effectiveFilters, page: pageParam, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < Math.min(last.total_pages, MAX_PAGES) ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

  const items = useMemo(() => {
    const all = dedupeById(result.data?.pages.flatMap((page) => page.results) ?? []);
    return query ? all.filter((item) => matchesCategory(item, type, filters.category)) : all;
  }, [result.data, query, type, filters.category]);

  return { ...result, items };
}

/** Estado de "puxar para atualizar" separado dos refetches automáticos. */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);
  return { refreshing, onRefresh };
}
