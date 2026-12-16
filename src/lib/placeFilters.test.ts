import { describe, expect, test } from 'vitest'
import {
  DEFAULT_FILTERS,
  YEAR_MAX,
  YEAR_MIN,
  filterPlaces,
  parseFilters,
  serializeFilters,
} from './placeFilters'

describe('parseFilters', () => {
  test('비어 있으면 기본값(전체, 1000~2000)', () => {
    expect(parseFilters('')).toEqual({ continent: 'all', from: YEAR_MIN, to: YEAR_MAX })
    expect(DEFAULT_FILTERS).toEqual({ continent: 'all', from: 1000, to: 2000 })
  })

  test('올바른 값을 읽는다 (대소문자 무시)', () => {
    expect(parseFilters('?continent=Asia&from=1100&to=1700')).toEqual({
      continent: 'asia',
      from: 1100,
      to: 1700,
    })
  })

  test('잘못된 값은 보정한다', () => {
    expect(parseFilters('?continent=mars').continent).toBe('all')
    expect(parseFilters('?from=abc&to=').from).toBe(YEAR_MIN)
    expect(parseFilters('?from=12.5').from).toBe(YEAR_MIN)
    expect(parseFilters('?from=500&to=3000')).toMatchObject({ from: 1000, to: 2000 })
    // 뒤집힌 범위는 맞바꾼다
    expect(parseFilters('?from=1800&to=1200')).toMatchObject({ from: 1200, to: 1800 })
  })
})

describe('serializeFilters', () => {
  test('기본값은 쿼리에서 뺀다', () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe('')
    expect(serializeFilters({ continent: 'europe', from: 1000, to: 2000 })).toBe(
      '?continent=europe',
    )
    expect(serializeFilters({ continent: 'all', from: 1200, to: 2000 })).toBe('?from=1200')
  })

  test('parse 와 왕복해도 같다', () => {
    const f = { continent: 'oceania', from: 1300, to: 1950 } as const
    expect(parseFilters(serializeFilters(f))).toEqual(f)
  })
})

describe('filterPlaces', () => {
  const places = [
    { id: 'a', continent: 'asia', year: 1113 },
    { id: 'b', continent: 'europe', year: 1173 },
    { id: 'c', continent: 'europe', year: 1882 },
    { id: 'd', continent: 'america', year: 1935 },
  ] as const

  test('대륙과 연도 범위(양 끝 포함)를 함께 건다', () => {
    const ids = (f: Parameters<typeof filterPlaces>[1]) => filterPlaces(places, f).map((p) => p.id)
    expect(ids(DEFAULT_FILTERS)).toEqual(['a', 'b', 'c', 'd'])
    expect(ids({ continent: 'europe', from: 1000, to: 2000 })).toEqual(['b', 'c'])
    expect(ids({ continent: 'all', from: 1173, to: 1882 })).toEqual(['b', 'c'])
    expect(ids({ continent: 'europe', from: 1174, to: 1881 })).toEqual([])
    expect(ids({ continent: 'oceania', from: 1000, to: 2000 })).toEqual([])
  })
})
