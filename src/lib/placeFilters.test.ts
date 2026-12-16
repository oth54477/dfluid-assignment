import { describe, expect, test } from 'vitest'
import {
  DEFAULT_FILTERS,
  YEAR_MAX,
  YEAR_MIN,
  YEAR_POINTS,
  filterPlaces,
  parseFilters,
  serializeFilters,
} from './placeFilters'

describe('parseFilters', () => {
  test('비어 있으면 기본값(전체, 1000~2000)', () => {
    expect(parseFilters('')).toEqual({ continent: 'all', from: YEAR_MIN, to: YEAR_MAX })
    expect(DEFAULT_FILTERS).toEqual({ continent: 'all', from: 1000, to: 2000 })
  })

  test('연도는 시안의 네 지점(1000·1300·1700·2000)', () => {
    expect(YEAR_POINTS).toEqual([1000, 1300, 1700, 2000])
  })

  test('올바른 값을 읽는다 (대소문자 무시)', () => {
    expect(parseFilters('?continent=Asia&from=1300&to=1700')).toEqual({
      continent: 'asia',
      from: 1300,
      to: 1700,
    })
  })

  test('잘못된 값은 보정한다 — 연도는 옛 범위를 감싸는 지점으로', () => {
    expect(parseFilters('?continent=mars').continent).toBe('all')
    expect(parseFilters('?from=abc&to=').from).toBe(YEAR_MIN)
    expect(parseFilters('?from=12.5').from).toBe(YEAR_MIN)
    expect(parseFilters('?from=500&to=3000')).toMatchObject({ from: 1000, to: 2000 })
    // 옛 슬라이더 링크(1년 단위): from 은 아래 지점, to 는 위 지점(12-16 결정) — 옛 범위의 장소가 늘 남는다
    expect(parseFilters('?from=1100&to=1650')).toMatchObject({ from: 1000, to: 1700 })
    expect(parseFilters('?from=1690')).toMatchObject({ from: 1300 })
    expect(parseFilters('?to=1310')).toMatchObject({ to: 1700 })
    // 한 지점 사이에 든 좁은 범위도 0폭으로 접히지 않는다(Saint Basil 1555, Pisa 1173)
    expect(parseFilters('?from=1550&to=1560')).toMatchObject({ from: 1300, to: 1700 })
    expect(parseFilters('?from=1160&to=1200')).toMatchObject({ from: 1000, to: 1300 })
    // 뒤집힌 범위는 맞바꾼 뒤 감싼다
    expect(parseFilters('?from=1700&to=1300')).toMatchObject({ from: 1300, to: 1700 })
    expect(parseFilters('?from=1650&to=1100')).toMatchObject({ from: 1000, to: 1700 })
  })
})

describe('serializeFilters', () => {
  test('기본값은 쿼리에서 뺀다', () => {
    expect(serializeFilters(DEFAULT_FILTERS)).toBe('')
    expect(serializeFilters({ continent: 'europe', from: 1000, to: 2000 })).toBe(
      '?continent=europe',
    )
    expect(serializeFilters({ continent: 'all', from: 1300, to: 2000 })).toBe('?from=1300')
  })

  test('parse 와 왕복해도 같다', () => {
    const f = { continent: 'oceania', from: 1300, to: 1700 } as const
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
