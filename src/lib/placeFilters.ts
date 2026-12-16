/** 섹션 3 필터 — URL `?continent=&from=&to=` 과 왕복한다. 잘못된 값은 조용히 보정한다. */

export const CONTINENTS = ['asia', 'europe', 'america', 'oceania'] as const
export type Continent = (typeof CONTINENTS)[number]
export type ContinentFilter = Continent | 'all'

/** 연도는 시안의 네 지점 중에서 고른다(12-16 사용자 결정) — 두 지점을 차례로 누르면 그 사이가 범위 */
export const YEAR_POINTS = [1000, 1300, 1700, 2000] as const
export const YEAR_MIN = YEAR_POINTS[0]
export const YEAR_MAX = YEAR_POINTS[YEAR_POINTS.length - 1]

export interface Filters {
  continent: ContinentFilter
  from: number
  to: number
}

export const DEFAULT_FILTERS: Filters = { continent: 'all', from: YEAR_MIN, to: YEAR_MAX }

function isContinent(value: string): value is Continent {
  return (CONTINENTS as readonly string[]).includes(value)
}

/** 옛 1년 단위 링크는 옛 범위를 감싸는 지점으로(12-16 결정) — 양 끝을 따로 가장 가까운 지점에
 *  붙이면 1550~1560 이 1700~1700 으로 접혀 결과가 0개가 됐다 */
const pointAtOrBelow = (year: number) => YEAR_POINTS.findLast((p) => p <= year) ?? YEAR_MIN
const pointAtOrAbove = (year: number) => YEAR_POINTS.find((p) => p >= year) ?? YEAR_MAX

function parseYear(raw: string | null, fallback: number): number {
  if (raw === null || !/^-?\d+$/.test(raw.trim())) return fallback
  return Number(raw)
}

export function parseFilters(search: string): Filters {
  const params = new URLSearchParams(search)
  const continent = (params.get('continent') ?? '').toLowerCase()
  const from = parseYear(params.get('from'), YEAR_MIN)
  const to = parseYear(params.get('to'), YEAR_MAX)
  return {
    continent: isContinent(continent) ? continent : 'all',
    from: pointAtOrBelow(Math.min(from, to)),
    to: pointAtOrAbove(Math.max(from, to)),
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
