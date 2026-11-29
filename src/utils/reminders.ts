import type { MediaDetails, MediaType } from '../types/tmdb';

export type ReminderKind = 'release' | 'episode' | 'custom';

/** Hora do aviso de estreia/episódio (manhã do dia) e dos lembretes rápidos (noite). */
export const RELEASE_HOUR = 10;
export const EVENING_HOUR = 20;

/** Converte 'AAAA-MM-DD' (ou ISO com hora) numa data local no horário indicado. */
export function atLocalTime(isoDate: string | null | undefined, hour: number, minute = 0): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate ?? '');
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hour, minute);
}

/**
 * Dia de estreia de um filme no país: cinema (3), depois lançamento limitado (2), digital (4)…
 * Sem dado regional, usa a data principal do TMDB.
 */
export function releaseDateFor(details: MediaDetails, region = 'BR'): string | null {
  const regional = details.release_dates?.results?.find((r) => r.iso_3166_1 === region)?.release_dates ?? [];
  for (const type of [3, 2, 4, 1, 5, 6]) {
    const days = regional
      .filter((release) => release.type === type)
      .map((release) => release.release_date.slice(0, 10))
      .sort();
    if (days.length) return days[0];
  }
  return details.release_date || details.first_air_date || null;
}

export interface UpcomingEvent {
  kind: 'release' | 'episode';
  /** Dia do evento, AAAA-MM-DD. */
  day: string;
  /** Momento do aviso (dia do evento, às RELEASE_HOUR). */
  date: Date;
}

/** Próximo acontecimento futuro que vale avisar: a estreia ou, em séries, o próximo episódio. */
export function upcomingEvent(details: MediaDetails, type: MediaType, now = new Date()): UpcomingEvent | null {
  const candidates: { kind: UpcomingEvent['kind']; day: string | null | undefined }[] =
    type === 'movie'
      ? [{ kind: 'release', day: releaseDateFor(details) }]
      : [
          { kind: 'release', day: details.first_air_date },
          { kind: 'episode', day: details.next_episode_to_air?.air_date },
        ];

  for (const candidate of candidates) {
    const date = atLocalTime(candidate.day, RELEASE_HOUR);
    if (candidate.day && date && date > now) return { kind: candidate.kind, day: candidate.day.slice(0, 10), date };
  }
  return null;
}

export interface ReminderOption {
  key: string;
  label: string;
  date: Date;
}

/** Atalhos para "lembrar de assistir" um título que já está disponível. */
export function quickReminderOptions(now = new Date()): ReminderOption[] {
  const evening = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, EVENING_HOUR, 0);

  const options: ReminderOption[] = [];
  if (now.getHours() < EVENING_HOUR - 1) options.push({ key: 'tonight', label: 'Hoje à noite', date: evening(0) });
  options.push({ key: 'tomorrow', label: 'Amanhã à noite', date: evening(1) });

  const daysToSaturday = (6 - now.getDay() + 7) % 7 || 7; // próximo sábado, nunca hoje
  if (daysToSaturday > 1 && daysToSaturday < 7) {
    options.push({ key: 'saturday', label: 'No sábado', date: evening(daysToSaturday) });
  }
  options.push({ key: 'nextWeek', label: 'Daqui a uma semana', date: evening(7) });
  return options;
}

export function formatReminderDate(date: Date) {
  return date.toLocaleString('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso?: string | null) {
  const date = atLocalTime(iso, 12);
  return date ? date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : null;
}

/** Texto da notificação para cada tipo de lembrete. */
export function reminderContent(
  kind: ReminderKind,
  title: string,
  type: MediaType,
  episode?: MediaDetails['next_episode_to_air'],
) {
  switch (kind) {
    case 'release':
      return {
        title: `Estreia hoje: ${title}`,
        body: type === 'movie' ? 'Toque para ver onde assistir.' : 'O primeiro episódio sai hoje.',
      };
    case 'episode': {
      const code = episode ? `T${episode.season_number}E${episode.episode_number}` : 'Novo episódio';
      return {
        title: `Novo episódio de ${title}`,
        body: `${code}${episode?.name ? ` · ${episode.name}` : ''} sai hoje.`,
      };
    }
    default:
      return { title: `Hora de assistir ${title}`, body: 'Você pediu para ser lembrado. Bom filme!' };
  }
}
