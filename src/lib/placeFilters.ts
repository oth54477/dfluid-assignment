/** 섹션 3 필터 — URL `?continent=&from=&to=` 과 왕복한다. 잘못된 값은 조용히 보정한다. */

export const CONTINENTS = ['asia', 'europe', 'america', 'oceania'] as const
export type Continent = (typeof CONTINENTS)[number]
export type ContinentFilter = Continent | 'all'

export const YEAR_MIN = 1000
export const YEAR_MAX = 2000

export interface Filters {
  continent: ContinentFilter
  from: number
  to: number
}

export const DEFAULT_FILTERS: Filters = { continent: 'all', from: YEAR_MIN, to: YEAR_MAX }

function isContinent(value: string): value is Continent {
  return (CONTINENTS as readonly string[]).includes(value)
}

function parseYear(raw: string | null, fallback: number): number {
  if (raw === null || !/^-?\d+$/.test(raw.trim())) return fallback
  return Math.min(YEAR_MAX, Math.max(YEAR_MIN, Number(raw)))
}

export function parseFilters(search: string): Filters {
  const params = new URLSearchParams(search)
  const continent = (params.get('continent') ?? '').toLowerCase()
  const from = parseYear(params.get('from'), YEAR_MIN)
  const to = parseYear(params.get('to'), YEAR_MAX)
  return {
    continent: isContinent(continent) ? continent : 'all',
    from: Math.min(from, to),
    to: Math.max(from, to),
  }
}

export function serializeFilters(filters: Filters): string {
  const params = new URLSearchParams()
  if (filters.continent !== 'all') params.set('continent', filters.continent)
  if (filters.from !== YEAR_MIN) params.set('from', String(filters.from))
  if (filters.to !== YEAR_MAX) params.set('to', String(filters.to))
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function filterPlaces<T extends { continent: Continent; year: number }>(
  places: readonly T[],
  { continent, from, to }: Filters,
): T[] {
  return places.filter(
    (p) => (continent === 'all' || p.continent === continent) && p.year >= from && p.year <= to,
  )
}
