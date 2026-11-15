# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E
- 배포 주소(2026-11-15): 공개 판 https://stuck-again-today.dhplay.workers.dev (테스트 탭 없음) · 사용자 테스트 판 https://stuck-again-today-test.dhplay.workers.dev (테스트 탭 있음, 서버·자료 따로). 다시 올리기: 게임 `npm run deploy:public` / `npm run deploy:test`, 서버 `npm run server:deploy` / `npm run server:deploy:test` (자세히는 engine.md "지금 할 일" 3)

## 지금 할 일

지금은 V3(사용자 결정, 2026-11-15). 사용자 요청: V3 남은 일을 모두 진행.

1. 진행 중: 개발(화면을 실제 서버에 잇기, 공개 판·테스트 판), 디자인 Opus(V3 시안 맞추기), 디자인 Fable(그림 늘리기: 고정 이름 지우기·남은 단계 그림·벚꽃).
2. 서버 잇기가 끝나면: 닫아 둔 동안의 알림(V3-5, 웹 푸시: 서버 Cron + 서비스 워커, 규칙은 기획서 7장 알림).
3. 배포: 사용자가 `! npx wrangler login`을 하면 handoff/engine.md의 배포 순서대로(서버 D1·Worker → 게임 Pages 공개 판·테스트 판). 공개 판은 테스트 탭 끔.
4. 배포 뒤 테스트 서브에이전트로 실제 주소에서 두 사람 흐름 검수 → 사용자에게 주소 보고.

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
