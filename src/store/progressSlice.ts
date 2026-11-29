import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { MediaDetails } from '../types/tmdb';

export interface EpisodeRef {
  season: number;
  episode: number;
}

/** Progresso de uma série: episódios vistos por temporada e um retrato das temporadas para calcular o próximo. */
export interface ShowProgress {
  tvId: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
  /** Temporada → números dos episódios vistos (ordenados). */
  watched: Record<string, number[]>;
  /** Temporadas regulares (sem "Especiais") e quantos episódios têm. */
  seasons: { season: number; episodes: number }[];
  /** Último episódio já exibido, para saber se você está "em dia". */
  lastAired: EpisodeRef | null;
  updatedAt: number;
}

export interface ProgressState {
  shows: Record<string, ShowProgress>;
  hydrated: boolean;
}

/** O que a tela precisa saber da série para registrar progresso. */
export type ShowSnapshot = Pick<
  MediaDetails,
  'id' | 'name' | 'poster_path' | 'backdrop_path' | 'seasons' | 'last_episode_to_air' | 'vote_average' | 'first_air_date'
>;

const initialState: ProgressState = { shows: {}, hydrated: false };

function snapshotFields(show: ShowSnapshot) {
  return {
    name: show.name ?? '',
    poster_path: show.poster_path,
    backdrop_path: show.backdrop_path,
    seasons: (show.seasons ?? [])
      .filter((season) => season.season_number > 0 && season.episode_count > 0)
      .map((season) => ({ season: season.season_number, episodes: season.episode_count }))
      .sort((a, b) => a.season - b.season),
    lastAired: show.last_episode_to_air
      ? { season: show.last_episode_to_air.season_number, episode: show.last_episode_to_air.episode_number }
      : null,
  };
}

const progressSlice = createSlice({
  name: 'progress',
  initialState,
  reducers: {
    /** Marca (ou desmarca) episódios de uma temporada como vistos. */
    setEpisodesWatched: {
      reducer(
        state,
        action: PayloadAction<{ show: ShowSnapshot; season: number; episodes: number[]; watched: boolean; at: number }>,
      ) {
        const { show, season, episodes, watched, at } = action.payload;
        const key = String(show.id);
        const entry: ShowProgress = state.shows[key] ?? { tvId: show.id, watched: {}, updatedAt: at, ...snapshotFields(show) };
        Object.assign(entry, snapshotFields(show), { updatedAt: at });

        const current = new Set(entry.watched[season] ?? []);
        for (const episode of episodes) {
          if (watched) current.add(episode);
          else current.delete(episode);
        }
        if (current.size) entry.watched[season] = [...current].sort((a, b) => a - b);
        else delete entry.watched[season];

        if (Object.keys(entry.watched).length) state.shows[key] = entry;
        else delete state.shows[key];
      },
      prepare(payload: { show: ShowSnapshot; season: number; episodes: number[]; watched: boolean }) {
        return { payload: { ...payload, at: Date.now() } };
      },
    },
    clearShowProgress(state, action: PayloadAction<number>) {
      delete state.shows[String(action.payload)];
    },
    hydrateProgress(state, action: PayloadAction<Record<string, ShowProgress> | null>) {
      if (action.payload && typeof action.payload === 'object') state.shows = action.payload;
      state.hydrated = true;
    },
  },
});

export const { setEpisodesWatched, clearShowProgress, hydrateProgress } = progressSlice.actions;
export default progressSlice.reducer;

type WithProgress = { progress: ProgressState };

export const selectShows = (state: WithProgress) => state.progress.shows;
export const selectShowProgress = (state: WithProgress, tvId: number) =>
  state.progress.shows[String(tvId)] as ShowProgress | undefined;

// ——— Cálculos (puros, testáveis) ———

const compare = (a: EpisodeRef, b: EpisodeRef) => a.season - b.season || a.episode - b.episode;

export function isWatched(progress: ShowProgress | undefined, season: number, episode: number) {
  return !!progress?.watched[season]?.includes(episode);
}

/** Episódio mais avançado marcado como visto ("onde você parou"). */
export function lastWatched(progress?: ShowProgress): EpisodeRef | null {
  let last: EpisodeRef | null = null;
  for (const [season, episodes] of Object.entries(progress?.watched ?? {})) {
    const number = Number(season);
    if (number === 0 || !episodes.length) continue; // especiais não contam como "onde parou"
    const candidate = { season: number, episode: episodes[episodes.length - 1] };
    if (!last || compare(candidate, last) > 0) last = candidate;
  }
  return last;
}

/** Episódio seguinte ao último visto, se já tiver sido exibido. */
export function nextEpisode(progress?: ShowProgress): EpisodeRef | null {
  if (!progress) return null;
  const last = lastWatched(progress);
  const seasons = progress.seasons;
  let next: EpisodeRef | null = null;

  if (!last) {
    next = seasons.length ? { season: seasons[0].season, episode: 1 } : null;
  } else {
    const current = seasons.find((season) => season.season === last.season);
    if (current && last.episode < current.episodes) {
      next = { season: last.season, episode: last.episode + 1 };
    } else {
      const following = seasons.find((season) => season.season > last.season);
      next = following ? { season: following.season, episode: 1 } : null;
    }
  }

  if (next && progress.lastAired && compare(next, progress.lastAired) > 0) return null; // ainda não saiu
  return next;
}

/** Quantos episódios exibidos existem e quantos deles você viu (sem contar especiais). */
export function progressCounts(progress?: ShowProgress) {
  if (!progress) return { watched: 0, aired: 0 };
  const aired = progress.seasons.reduce((total, season) => {
    const last = progress.lastAired;
    if (!last || season.season < last.season) return total + season.episodes;
    if (season.season === last.season) return total + Math.min(last.episode, season.episodes);
    return total;
  }, 0);
  const watched = Object.entries(progress.watched)
    .filter(([season]) => Number(season) > 0)
    .reduce((total, [, episodes]) => total + episodes.length, 0);
  return { watched: Math.min(watched, aired || watched), aired };
}

export const episodeCode = (ref: EpisodeRef) => `T${ref.season}E${ref.episode}`;
