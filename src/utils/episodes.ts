import type { Episode, SeasonSummary } from '../types/tmdb';
import { toLocalISODate } from './filters';

export type RatingTone = 'great' | 'good' | 'ok' | 'low' | 'none';

/** Faixa da nota, usada para colorir o gráfico de episódios. */
export function ratingTone(value?: number | null, votes = 1): RatingTone {
  if (!value || !votes) return 'none';
  if (value >= 8.5) return 'great';
  if (value >= 7.5) return 'good';
  if (value >= 6.5) return 'ok';
  return 'low';
}

/** O episódio já foi ao ar (até hoje, no fuso do aparelho). */
export function isAired(episode: Pick<Episode, 'air_date'>, now = new Date()) {
  return !!episode.air_date && episode.air_date <= toLocalISODate(now);
}

/** Média das notas dos episódios já exibidos e com votos. */
export function seasonAverage(episodes: Episode[], now = new Date()) {
  const rated = episodes.filter((episode) => isAired(episode, now) && episode.vote_count > 0 && episode.vote_average > 0);
  if (!rated.length) return null;
  return rated.reduce((sum, episode) => sum + episode.vote_average, 0) / rated.length;
}

/** Melhor episódio da temporada (só entre os que têm votos). */
export function bestEpisode(episodes: Episode[], now = new Date()) {
  return (
    episodes
      .filter((episode) => isAired(episode, now) && episode.vote_count > 0)
      .sort((a, b) => b.vote_average - a.vote_average)[0] ?? null
  );
}

/** Temporadas regulares em ordem, com "Especiais" (temporada 0) por último; vazias ficam de fora. */
export function sortSeasons(seasons: SeasonSummary[] = []) {
  return seasons
    .filter((season) => season.episode_count > 0)
    .sort((a, b) => {
      if (a.season_number === 0) return 1;
      if (b.season_number === 0) return -1;
      return a.season_number - b.season_number;
    });
}

export const seasonLabel = (season: Pick<SeasonSummary, 'season_number' | 'name'>) =>
  season.season_number === 0 ? 'Especiais' : `Temporada ${season.season_number}`;
