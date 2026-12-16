# DFLUID 프론트엔드 과제

시안(1680px)과 명세를 바탕으로 만든 3개 섹션 페이지: 프로필 카드, 배경 이미지 위 뉴스레터 구독, 대륙·연도 필터가 있는 장소 카드.

- 배포: https://dfluid-assignment-zeta.vercel.app
- 명세 사본: [docs/spec/spec.json](docs/spec/spec.json) — 1680px 폭에서 명세 값을 그대로 지키고, 그 아래 폭만 비례로 줄인다.

## 실행

```bash
pnpm install
pnpm dev                # 개발 서버
pnpm test               # 단위 시험 (Vitest + Testing Library)
pnpm e2e                # 실브라우저 시험 (Playwright: 명세 대조·axe·포인터·모션)
pnpm lint && pnpm typecheck && pnpm format:check
pnpm build
```

Node 24, pnpm 10. 처음 e2e 전에 `pnpm exec playwright install chromium`.

### 환경 변수

- `VITE_UNSPLASH_ACCESS_KEY` (선택) — 섹션 2 배경을 Unsplash 에서 가져온다. 없거나 실패하면 Picsum 으로 대체한다.
  데모 키는 시간당 50회라 다 쓰면 Picsum 이 뜬다(의도된 대체). 한 번 받은 이미지는 브라우저에 저장해 재방문에도 같다.
  브라우저에 그대로 실리는 공개 키다(Unsplash Access Key 는 공개 전제).

## 알려진 한계

- 링크 색 `#18a0fb` 는 흰 배경 대비 2.81:1 로 WCAG AA 미달 — 명세 값을 우선했다(axe 시험은 이 조합만 제외).
- 실기기 터치, Firefox·Safari 는 재지 않았다(Chromium 과 CDP 터치 흉내로만 확인).

## 문서

- [계획과 결정](docs/PLAN.md)
- [작업 로그](docs/WORKLOG.md)
- [AI 사용 기록](docs/AI_LOG.md)
