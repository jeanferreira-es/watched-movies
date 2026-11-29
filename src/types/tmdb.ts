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
  /** Temporadas (só séries). */
  seasons?: SeasonSummary[];
  /** Último episódio já exibido (só séries). */
  last_episode_to_air?: { air_date: string; season_number: number; episode_number: number; name?: string } | null;
  /** Situação da série no TMDB: "Returning Series", "Ended", "Canceled"… */
  status?: string;
  /** Próximo episódio agendado (só séries). */
  next_episode_to_air?: { air_date: string; season_number: number; episode_number: number; name?: string } | null;
}

export interface SeasonSummary {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
  vote_average?: number;
  overview?: string;
}

export interface Episode {
  id: number;
  season_number: number;
  episode_number: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string | null;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
}

export interface SeasonDetails {
  id: number;
  season_number: number;
  name: string;
  overview: string;
  air_date: string | null;
  poster_path: string | null;
  vote_average?: number;
  episodes: Episode[];
}

/** Participação de uma pessoa num filme ou série (elenco ou equipe). */
export interface PersonCredit extends MediaSummary {
  media_type: MediaType;
  credit_id: string;
  character?: string;
  job?: string;
  department?: string;
  episode_count?: number;
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department?: string;
  combined_credits?: { cast: PersonCredit[]; crew: PersonCredit[] };
}
