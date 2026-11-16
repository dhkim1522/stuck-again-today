# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E
- 배포 주소(2026-11-15): 공개 판 https://stuck-again-today.dhplay.workers.dev (테스트 탭 없음) · 사용자 테스트 판 https://stuck-again-today-test.dhplay.workers.dev (테스트 탭 있음, 서버·자료 따로). 다시 올리기: 게임 `npm run deploy:public` / `npm run deploy:test`, 서버 `npm run server:deploy` / `npm run server:deploy:test` (자세히는 engine.md "지금 할 일" 3)

## 지금 할 일

지금은 V3(사용자 결정, 2026-11-15). 결산 카드 공유·계정·친구·초대 복권은 끝났고 배포됐다(주소는 위).

1. 진행 중: 테스트(V3 마무리 실제 주소 검수), 개발(사건이 엉뚱한 종목에 붙는 문제). 그림 늘리기(Fable)는 **하루 한 번만**(사용자 결정, 2026-11-16, 토큰 한도). 오늘 몫은 이미 했다.
2. 알림이 끝나면 테스트 서브에이전트로 공개 판 실제 주소 검수 → V3 끝을 사용자에게 보고. 다음 버전으로 넘어가는 때는 사용자가 정한다.
3. 사용자가 정할 수도 있는 것: 주소를 `.pages.dev`나 자기 도메인으로 바꿀지(지금은 `.workers.dev`, Cloudflare가 Pages를 Workers로 합침).

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
