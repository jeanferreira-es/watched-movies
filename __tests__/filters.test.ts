import {
  buildDiscoverParams,
  countActiveFilters,
  DEFAULT_FILTERS,
  periodRange,
  toLocalISODate,
  upcomingParams,
} from '../src/utils/filters';

// 28/11/2026 ao meio-dia no fuso local
const NOW = new Date(2026, 10, 28, 12, 0);

describe('utils/filters', () => {
  it('sem filtros ordena por popularidade', () => {
    expect(buildDiscoverParams('movie', DEFAULT_FILTERS, NOW)).toEqual({ sort_by: 'popularity.desc' });
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0);
  });

  it('monta gêneros, nota mínima e época para filmes', () => {
    const params = buildDiscoverParams(
      'movie',
      { sortBy: 'popularity', genres: [28, 878], period: '2010s', minRating: 7 },
      NOW,
    );
    expect(params).toEqual({
      sort_by: 'popularity.desc',
      with_genres: '28,878',
      'vote_average.gte': 7,
      'vote_count.gte': 50,
      'primary_release_date.gte': '2010-01-01',
      'primary_release_date.lte': '2019-12-31',
    });
  });

  it('usa first_air_date para séries', () => {
    const params = buildDiscoverParams('tv', { ...DEFAULT_FILTERS, period: 'older' }, NOW);
    expect(params['first_air_date.lte']).toBe('1989-12-31');
    expect(params).not.toHaveProperty('primary_release_date.lte');
  });

  it('"mais bem avaliados" exige um mínimo de votos', () => {
    const params = buildDiscoverParams('movie', { ...DEFAULT_FILTERS, sortBy: 'rating' }, NOW);
    expect(params.sort_by).toBe('vote_average.desc');
    expect(params['vote_count.gte']).toBe(300);
  });

  it('"lançamentos" não inclui datas futuras', () => {
    const params = buildDiscoverParams('movie', { ...DEFAULT_FILTERS, sortBy: 'recent', period: 'thisYear' }, NOW);
    expect(params.sort_by).toBe('primary_release_date.desc');
    expect(params['primary_release_date.gte']).toBe('2026-01-01');
    expect(params['primary_release_date.lte']).toBe('2026-11-28');
  });

  it('calcula o intervalo de "este ano" a partir da data atual', () => {
    expect(periodRange('thisYear', NOW)).toEqual({ gte: '2026-01-01', lte: '2026-12-31' });
    expect(periodRange('any', NOW)).toEqual({});
  });

  it('conta filtros ativos', () => {
    expect(countActiveFilters({ sortBy: 'rating', genres: [1, 2], period: '1990s', minRating: 8 })).toBe(4);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, genres: [12] })).toBe(1);
  });

  it('"próximo ano" e "em breve" olham para o futuro', () => {
    expect(periodRange('nextYear', NOW)).toEqual({ gte: '2027-01-01', lte: '2027-12-31' });
    expect(periodRange('upcoming', NOW)).toEqual({ gte: '2026-11-29' });
  });

  it('"lançamentos" no futuro ordena pelo que estreia primeiro, sem cortar em hoje', () => {
    const params = buildDiscoverParams('movie', { ...DEFAULT_FILTERS, sortBy: 'recent', period: 'nextYear' }, NOW);
    expect(params).toEqual({
      sort_by: 'primary_release_date.asc',
      'primary_release_date.gte': '2027-01-01',
      'primary_release_date.lte': '2027-12-31',
    });
  });

  it('usa a data local, não UTC (às 23h em Manaus ainda é o mesmo dia)', () => {
    expect(toLocalISODate(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28');
  });

  it('estreias em breve: de amanhã até 12 meses', () => {
    expect(upcomingParams(NOW)).toEqual({
      sort_by: 'popularity.desc',
      'primary_release_date.gte': '2026-11-29',
      'primary_release_date.lte': '2027-11-28',
      with_release_type: '2|3|4',
    });
  });
});
