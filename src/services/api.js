import axios, { isCancel as axiosIsCancel } from 'axios';

const API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY;

if (!API_KEY && __DEV__) {
  console.warn('EXPO_PUBLIC_TMDB_API_KEY não definida. Copie .env.example para .env e preencha a chave.');
}

// eslint-disable-next-line import/no-named-as-default-member
const api = axios.create({
  baseURL: 'https://api.themoviedb.org/3',
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  config.params = { api_key: API_KEY, language: 'pt-BR', ...config.params };
  return config;
});

export const isCancel = axiosIsCancel;

/** Monta a URL de uma imagem do TMDB. Tamanhos: w185, w342, w500, w780, w1280, original. */
export function imageUrl(path, size = 'w342') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

/** Lista populares (sem busca) ou resultados de busca, paginados. type: 'movie' | 'tv'. */
export async function fetchList({ type, query, page = 1, signal }) {
  const trimmed = query?.trim();
  const url = trimmed ? `/search/${type}` : `/${type}/popular`;
  const { data } = await api.get(url, {
    params: { query: trimmed || undefined, page, include_adult: false },
    signal,
  });
  return data;
}

export async function fetchTrending({ signal } = {}) {
  const { data } = await api.get('/trending/all/day', { signal });
  return data.results.filter((item) => item.media_type === 'movie' || item.media_type === 'tv');
}

export async function fetchDetails({ type, id, signal }) {
  const { data } = await api.get(`/${type}/${id}`, {
    params: { append_to_response: 'credits' },
    signal,
  });
  return data;
}

export default api;
