# 작업 로그

날짜별로 한 일·결정·막힌 점을 남긴다. 최신이 아래.

## 2026-12-16

- 과제 페이지·명세(spec.json)·Zeplin·Figma 확인. Figma 에만 `@Input validation` 패널이 있음, Zeplin 엔 메인 화면 1장.
- 시안 관찰: 카드 4번째가 1680 프레임 밖으로 잘림(카드 ~400px × 4 + 간격 > 1520px), 연도 슬라이더 원 4개(1000·1300 검정, 1700·2000 회색).
- 인터뷰로 스택·결정 확정 → `docs/PLAN.md`.
- 사용자 지시: **명세의 정확한 값은 무조건 지킨다** → 레일 카드 폭을 400px 에서 365px(1680 에서 정확히 4열)로 변경.
- 1단계 뼈대: create-vite 9.4.1(react-ts, ESLint 선택) → pnpm, Vitest 5 + jsdom + RTL, ESLint 10 + jsx-a11y + Prettier, GitHub Actions.
  - 네거티브 컨트롤: alt 없는 `<img>` → lint 실패(jsx-a11y 가 peer 범위 밖 ESLint 10 에서도 동작 확인), 틀린 단언 → 시험 실패, 타입 오류 → tsc 실패.
