import type { PersonCredit, PersonDetails } from '../types/tmdb';
import { getDate, getYear } from './media';

export type CreditGroup = 'acting' | 'directing' | 'writing';

export interface FilmographyItem extends PersonCredit {
  /** Personagens (atuação) ou funções (roteiro), sem repetição. */
  roles: string[];
}

/** Talk shows, telejornais e reality: aparições como "si mesmo", não trabalhos. */
const HIDDEN_GENRES = [10767, 10763, 10764];
const SELF_ROLE = /^(self|himself|herself|themselves|ele mesmo|ela mesma|si mesm[oa])\b/i;

const WRITING_JOBS: Record<string, string> = {
  Screenplay: 'Roteiro',
  Writer: 'Roteiro',
  Teleplay: 'Roteiro',
  Story: 'Argumento',
  Novel: 'Obra original',
  Characters: 'Personagens',
  Creator: 'Criação',
};

/** Mais recentes primeiro; títulos ainda sem data (anunciados) vêm antes de todos. */
function byDateDesc(a: PersonCredit, b: PersonCredit) {
  const da = getDate(a);
  const db = getDate(b);
  if (!da && !db) return 0;
  if (!da) return -1;
  if (!db) return 1;
  return db.localeCompare(da);
}

/** Junta créditos repetidos do mesmo título (vários personagens ou funções) num item só. */
function merge(credits: PersonCredit[], roleOf: (credit: PersonCredit) => string | undefined): FilmographyItem[] {
  const items = new Map<string, FilmographyItem>();
  for (const credit of credits) {
    const key = `${credit.media_type}-${credit.id}`;
    const role = roleOf(credit)?.trim();
    const existing = items.get(key);
    if (existing) {
      if (role && !existing.roles.includes(role)) existing.roles.push(role);
    } else {
      items.set(key, { ...credit, roles: role ? [role] : [] });
    }
  }
  return [...items.values()].sort(byDateDesc);
}

/** Filmografia separada em atuação, direção e roteiro. */
export function filmography(person?: PersonDetails | null): Record<CreditGroup, FilmographyItem[]> {
  const cast = (person?.combined_credits?.cast ?? []).filter(
    (credit) =>
      !credit.genre_ids?.some((genre) => HIDDEN_GENRES.includes(genre)) && !SELF_ROLE.test(credit.character ?? ''),
  );
  const crew = person?.combined_credits?.crew ?? [];

  return {
    acting: merge(cast, (credit) => credit.character),
    directing: merge(
      crew.filter((credit) => credit.job === 'Director'),
      () => undefined,
    ),
    writing: merge(
      crew.filter((credit) => credit.department === 'Writing'),
      (credit) => (credit.job ? (WRITING_JOBS[credit.job] ?? credit.job) : undefined),
    ),
  };
}

/** Linha de apoio do card: ano · papel. */
export function creditSubtitle(item: FilmographyItem) {
  const year = getYear(item) || 'Em breve';
  return item.roles.length ? `${year} · ${item.roles.join(', ')}` : year;
}

/** "52 anos" ou, para quem já morreu, "1946–2020 (74 anos)". */
export function formatLifespan(birthday?: string | null, deathday?: string | null, now = new Date()) {
  if (!birthday) return null;
  const born = new Date(`${birthday}T12:00:00`);
  const end = deathday ? new Date(`${deathday}T12:00:00`) : now;
  if (Number.isNaN(born.getTime()) || Number.isNaN(end.getTime())) return null;

  let age = end.getFullYear() - born.getFullYear();
  const beforeBirthday =
    end.getMonth() < born.getMonth() || (end.getMonth() === born.getMonth() && end.getDate() < born.getDate());
  if (beforeBirthday) age -= 1;

  return deathday ? `${born.getFullYear()}–${end.getFullYear()} (${age} anos)` : `${age} anos`;
}

export const DEPARTMENT_PT: Record<string, string> = {
  Acting: 'Atuação',
  Directing: 'Direção',
  Writing: 'Roteiro',
  Production: 'Produção',
  Camera: 'Fotografia',
  Editing: 'Montagem',
  Sound: 'Som',
  Art: 'Direção de arte',
  'Costume & Make-Up': 'Figurino e maquiagem',
  'Visual Effects': 'Efeitos visuais',
  Crew: 'Equipe',
  Lighting: 'Iluminação',
};
