// 로컬부@도메인.최상위 — 공백·@ 중복 없이, 도메인에 점으로 나뉜 조각이 2개 이상.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim())
}
