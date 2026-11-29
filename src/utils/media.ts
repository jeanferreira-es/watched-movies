import type { MediaDetails, MediaSummary, MediaType, Video } from '../types/tmdb';

export const getTitle = (item?: MediaSummary | null) => item?.title ?? item?.name ?? '';

export const getOriginalTitle = (item?: MediaSummary | null) => item?.original_title ?? item?.original_name ?? '';

export const getDate = (item?: MediaSummary | null) => item?.release_date || item?.first_air_date || '';

export const getYear = (item?: MediaSummary | null) => getDate(item).slice(0, 4);

/** Tipo do item: usa media_type quando a API informa, senão o tipo da tela. */
export function getMediaType(item: MediaSummary, fallback: MediaType = 'movie'): MediaType {
  return item.media_type === 'movie' || item.media_type === 'tv' ? item.media_type : fallback;
}

export function formatRating(value?: number | null) {
  return value ? Number(value).toFixed(1) : '–';
}

export function formatRuntime(minutes?: number | null) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}min`;
  return m ? `${h}h ${String(m).padStart(2, '0')}min` : `${h}h`;
}

export function formatDate(iso?: string | null) {
  if (!iso) return null;
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** Remove itens repetidos (a paginação do TMDB às vezes repete títulos entre páginas). */
export function dedupeById<T extends { id: number }>(items: T[]): T[] {
  const seen = new Set<number>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/** Nomes únicos da equipe técnica para os cargos informados. */
export function crewNames(details: MediaDetails | null | undefined, jobs: string[], limit = 3) {
  const crew = details?.credits?.crew ?? [];
  const names = crew.filter((person) => jobs.includes(person.job)).map((person) => person.name);
  return [...new Set(names)].slice(0, limit).join(', ') || null;
}

export interface PersonRef {
  id: number;
  name: string;
}

/** Pessoas da equipe técnica (sem repetir) para os cargos informados, com id para abrir a filmografia. */
export function crewPeople(details: MediaDetails | null | undefined, jobs: string[], limit = 3): PersonRef[] {
  const seen = new Set<number>();
  const people: PersonRef[] = [];
  for (const person of details?.credits?.crew ?? []) {
    if (!jobs.includes(person.job) || seen.has(person.id)) continue;
    seen.add(person.id);
    people.push({ id: person.id, name: person.name });
    if (people.length === limit) break;
  }
  return people;
}

/** Melhor vídeo do YouTube: trailer > teaser, português > outros, oficial > não oficial. */
export function pickTrailer(videos: Video[] = []): Video | null {
  const score = (video: Video) =>
    (video.type === 'Trailer' ? 4 : 0) + (video.iso_639_1 === 'pt' ? 2 : 0) + (video.official ? 1 : 0);

  const candidates = videos.filter(
    (video) => video.site === 'YouTube' && (video.type === 'Trailer' || video.type === 'Teaser'),
  );
  return [...candidates].sort((a, b) => score(b) - score(a))[0] ?? null;
}
