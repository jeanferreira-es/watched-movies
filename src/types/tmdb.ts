export type MediaType = 'movie' | 'tv';

/** Item resumido como vem das listagens do TMDB (populares, busca, discover, trending). */
export interface MediaSummary {
  id: number;
  media_type?: MediaType | 'person';
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
}

export interface Paginated<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  credit_id: string;
  name: string;
  character?: string;
  profile_path: string | null;
}

export interface CrewMember {
  id: number;
  credit_id: string;
  name: string;
  job: string;
  department: string;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
  iso_639_1: string;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority: number;
}

export interface WatchProvidersRegion {
  link?: string;
  flatrate?: WatchProvider[];
  free?: WatchProvider[];
  ads?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

export interface MediaDetails extends MediaSummary {
  genres: Genre[];
  tagline?: string;
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  created_by?: { id: number; name: string }[];
  credits?: { cast: CastMember[]; crew: CrewMember[] };
  videos?: { results: Video[] };
  'watch/providers'?: { results: Record<string, WatchProvidersRegion> };
  recommendations?: Paginated<MediaSummary>;
  similar?: Paginated<MediaSummary>;
  /** Datas de estreia por país (só filmes). type: 1 premiere, 2 limitado, 3 cinema, 4 digital, 5 físico, 6 TV. */
  release_dates?: { results: { iso_3166_1: string; release_dates: { release_date: string; type: number }[] }[] };
  /** Próximo episódio agendado (só séries). */
  next_episode_to_air?: { air_date: string; season_number: number; episode_number: number; name?: string } | null;
}
