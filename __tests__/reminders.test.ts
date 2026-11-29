import remindersReducer, { addReminder, hydrateReminders, removeReminder } from '../src/store/remindersSlice';
import type { MediaDetails } from '../src/types/tmdb';
import {
  atLocalTime,
  quickReminderOptions,
  releaseDateFor,
  reminderContent,
  upcomingEvent,
} from '../src/utils/reminders';

const base: MediaDetails = { id: 1, title: 'Duna: Parte Três', genres: [], poster_path: null, backdrop_path: null };
// sábado, 28/11/2026, 12h (fuso local)
const NOW = new Date(2026, 10, 28, 12, 0);

describe('utils/reminders', () => {
  it('converte o dia em data local no horário pedido', () => {
    expect(atLocalTime('2026-12-18', 10)).toEqual(new Date(2026, 11, 18, 10, 0));
    expect(atLocalTime('2026-12-18T00:00:00.000Z', 10)).toEqual(new Date(2026, 11, 18, 10, 0));
    expect(atLocalTime('', 10)).toBeNull();
  });

  it('prefere a estreia nos cinemas do Brasil', () => {
    const details: MediaDetails = {
      ...base,
      release_date: '2026-12-10',
      release_dates: {
        results: [
          { iso_3166_1: 'US', release_dates: [{ release_date: '2026-12-10T00:00:00.000Z', type: 3 }] },
          {
            iso_3166_1: 'BR',
            release_dates: [
              { release_date: '2027-02-01T00:00:00.000Z', type: 4 },
              { release_date: '2026-12-17T00:00:00.000Z', type: 3 },
            ],
          },
        ],
      },
    };
    expect(releaseDateFor(details)).toBe('2026-12-17');
    expect(releaseDateFor({ ...base, release_date: '2026-12-10' })).toBe('2026-12-10');
  });

  it('avisa na estreia de filmes futuros e ignora os que já saíram', () => {
    const event = upcomingEvent({ ...base, release_date: '2026-12-18' }, 'movie', NOW);
    expect(event).toEqual({ kind: 'release', day: '2026-12-18', date: new Date(2026, 11, 18, 10, 0) });
    expect(upcomingEvent({ ...base, release_date: '2020-01-01' }, 'movie', NOW)).toBeNull();
  });

  it('em séries já lançadas, avisa no próximo episódio', () => {
    const show: MediaDetails = {
      ...base,
      first_air_date: '2017-12-01',
      next_episode_to_air: { air_date: '2026-12-05', season_number: 4, episode_number: 2, name: 'Origem' },
    };
    expect(upcomingEvent(show, 'tv', NOW)).toMatchObject({ kind: 'episode', day: '2026-12-05' });
    expect(reminderContent('episode', 'Dark', 'tv', show.next_episode_to_air).body).toBe('T4E2 · Origem sai hoje.');
  });

  it('oferece atalhos de lembrete sem duplicar datas', () => {
    // sábado ao meio-dia: hoje à noite, amanhã, daqui a uma semana (sem "no sábado")
    expect(quickReminderOptions(NOW).map((o) => o.key)).toEqual(['tonight', 'tomorrow', 'nextWeek']);

    // quarta às 21h: sem "hoje à noite"; inclui o sábado
    const wednesdayNight = new Date(2026, 10, 25, 21, 0);
    const options = quickReminderOptions(wednesdayNight);
    expect(options.map((o) => o.key)).toEqual(['tomorrow', 'saturday', 'nextWeek']);
    expect(options[1].date).toEqual(new Date(2026, 10, 28, 20, 0));
  });
});

describe('remindersSlice', () => {
  const reminder = {
    id: 1,
    type: 'movie' as const,
    title: 'Duna',
    kind: 'release' as const,
    date: '2099-01-01T13:00:00.000Z',
    notificationId: 'abc',
  };

  it('guarda um lembrete por título e remove', () => {
    let state = remindersReducer(undefined, addReminder(reminder));
    state = remindersReducer(state, addReminder({ ...reminder, notificationId: 'def' }));
    expect(Object.values(state.items)).toHaveLength(1);
    expect(state.items['movie:1'].notificationId).toBe('def');

    state = remindersReducer(state, removeReminder({ type: 'movie', id: 1 }));
    expect(state.items).toEqual({});
  });

  it('descarta lembretes vencidos ao carregar', () => {
    const state = remindersReducer(
      undefined,
      hydrateReminders({ 'movie:1': reminder, 'tv:2': { ...reminder, id: 2, type: 'tv', date: '2000-01-01T00:00:00.000Z' } }),
    );
    expect(Object.keys(state.items)).toEqual(['movie:1']);
    expect(state.hydrated).toBe(true);
  });
});
