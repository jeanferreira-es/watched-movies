import { useCallback, useEffect, useState } from 'react';
import { fetchList, isCancel } from '../services/api';
import { dedupeById } from '../utils/media';

const MAX_PAGES = 500; // limite da API do TMDB

const initialState = (key) => ({ key, items: [], page: 0, totalPages: 1, status: 'loading' });
const initialRequest = (key) => ({ key, page: 1, nonce: 0 });

/**
 * Lista paginada de filmes/séries: populares quando não há busca, resultados quando há.
 * status: 'loading' | 'loadingMore' | 'refreshing' | 'error' | 'idle'
 */
export default function useMediaList(type, query) {
  const key = `${type}|${query}`;
  const [state, setState] = useState(() => initialState(key));
  const [request, setRequest] = useState(() => initialRequest(key));

  // Tipo ou busca mudou: reinicia a lista durante o render (padrão recomendado pelo React).
  if (state.key !== key) {
    setState(initialState(key));
    setRequest(initialRequest(key));
  }

  useEffect(() => {
    if (request.key !== key) return undefined;

    const controller = new AbortController();
    const { page } = request;

    fetchList({ type, query, page, signal: controller.signal })
      .then((data) => {
        setState((prev) => {
          if (prev.key !== request.key) return prev;
          const merged = page === 1 ? data.results : [...prev.items, ...data.results];
          return {
            ...prev,
            items: dedupeById(merged),
            page,
            totalPages: Math.min(data.total_pages || 1, MAX_PAGES),
            status: 'idle',
          };
        });
      })
      .catch((error) => {
        if (isCancel(error)) return;
        setState((prev) => (prev.key === request.key ? { ...prev, status: 'error' } : prev));
      });

    return () => controller.abort();
  }, [request, key, type, query]);

  const start = useCallback((page, status) => {
    setState((prev) => ({ ...prev, status }));
    setRequest((prev) => ({ key: prev.key, page, nonce: prev.nonce + 1 }));
  }, []);

  const hasMore = state.page < state.totalPages;

  const loadMore = useCallback(() => {
    if (state.status !== 'idle' || !hasMore) return;
    start(state.page + 1, 'loadingMore');
  }, [state.status, state.page, hasMore, start]);

  const refresh = useCallback(() => start(1, 'refreshing'), [start]);

  const retry = useCallback(() => {
    if (state.items.length) start(state.page + 1, 'loadingMore');
    else start(1, 'loading');
  }, [state.items.length, state.page, start]);

  return { items: state.items, status: state.status, hasMore, loadMore, refresh, retry };
}
