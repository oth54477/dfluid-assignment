/**
 * Fisher-Yates 셔플. 입력은 그대로 두고 섞은 새 배열을 돌려준다.
 * `random` 은 [0, 1) 난수 함수 — 시험에서 주입한다.
 */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
