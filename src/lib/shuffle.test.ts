import { describe, expect, test } from 'vitest'
import { shuffle } from './shuffle'

/** 정해 둔 값을 차례로 돌려주는 난수 함수 */
function sequence(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length]
}

describe('shuffle', () => {
  test('원소를 잃거나 늘리지 않는다', () => {
    const input = ['a', 'b', 'c', 'd', 'e']
    const result = shuffle(input, sequence(0.1, 0.7, 0.3, 0.9))
    expect(result).toHaveLength(input.length)
    expect([...result].sort()).toEqual([...input].sort())
  })

  test('입력 배열을 바꾸지 않고 새 배열을 돌려준다', () => {
    const input = [1, 2, 3]
    const result = shuffle(input, () => 0)
    expect(input).toEqual([1, 2, 3])
    expect(result).not.toBe(input)
  })

  test('Fisher-Yates: 난수 0 이면 매번 앞 원소와 바꾼다', () => {
    // i=2: j=0 → [3,2,1], i=1: j=0 → [2,3,1]
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1])
  })

  test('난수가 1 에 가까우면 자기 자리와 바꿔 순서가 그대로다', () => {
    expect(shuffle([1, 2, 3], () => 0.999)).toEqual([1, 2, 3])
  })

  test('3개의 순열 6가지가 모두 고르게 나온다', () => {
    const counts = new Map<string, number>()
    const runs = 6000
    for (let n = 0; n < runs; n++) {
      const key = shuffle([1, 2, 3]).join('')
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    expect(counts.size).toBe(6)
    // 기대 1000회, 편향된 구현(예: sort(() => Math.random() - 0.5))은 이 범위를 벗어난다
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(850)
      expect(count).toBeLessThan(1150)
    }
  })

  test('빈 배열과 원소 1개도 처리한다', () => {
    expect(shuffle([])).toEqual([])
    expect(shuffle(['only'])).toEqual(['only'])
  })
})
