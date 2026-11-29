export const getTitle = (item) => item?.title ?? item?.name ?? '';

export const getOriginalTitle = (item) => item?.original_title ?? item?.original_name ?? '';

export const getDate = (item) => item?.release_date || item?.first_air_date || '';

export const getYear = (item) => getDate(item).slice(0, 4);

export function formatRating(value) {
  return value ? Number(value).toFixed(1) : '–';
}

export function formatRuntime(minutes) {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}min`;
  return m ? `${h}h ${String(m).padStart(2, '0')}min` : `${h}h`;
}

export function formatDate(iso) {
  if (!iso) return null;
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

/** Remove itens repetidos (a paginação do TMDB às vezes repete títulos entre páginas). */
export function dedupeById(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/** Nomes únicos da equipe técnica para os cargos informados. */
export function crewNames(details, jobs, limit = 3) {
  const crew = details?.credits?.crew ?? [];
  const names = crew.filter((person) => jobs.includes(person.job)).map((person) => person.name);
  return [...new Set(names)].slice(0, limit).join(', ') || null;
}
