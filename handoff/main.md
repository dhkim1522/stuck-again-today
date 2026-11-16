# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E
- 배포 주소(2026-11-15): 공개 판 https://stuck-again-today.dhplay.workers.dev (테스트 탭 없음) · 사용자 테스트 판 https://stuck-again-today-test.dhplay.workers.dev (테스트 탭 있음, 서버·자료 따로). 다시 올리기: 게임 `npm run deploy:public` / `npm run deploy:test`, 서버 `npm run server:deploy` / `npm run server:deploy:test` (자세히는 engine.md "지금 할 일" 3)

## 지금 할 일

V3 할 일은 모두 끝났다(2026-11-16 실제 주소 검수 통과: 알림 수신, 공개 판 흐름, 회귀, 사계절). 다음 버전(V4)으로 넘어가는 때는 사용자가 정한다.

0. **V3 평가 뒤 다듬기(2026-11-16)** 보고 https://claude.ai/artifact/MJuRzTmnivsxwJsYViw4ZH . 고장 12개는 고쳐 배포함(61da56b). 사용자 결정은 GAME_DESIGN 7장 "V3 평가 뒤 결정"·"친구 화면". 맡긴 일 넷: 개발(출근하기·총 자산·보유 숫자 토글·등락 정규장 기준), 개발(오늘의 한 줄 순서·사건 갈래·글 여러 벌·대박 연재), 디자인(한 줄 늘리기), 디자인(친구 화면 시안·아이콘). 친구 화면 시안이 끝나면 → 개발(서버 포함: 접속 시간, 메시지·차단, 평균 매수가, 공개 설정) → 테스트 검수 → 배포.
1. 남은 확인: 진짜 폰에서 알림을 눌러 게임이 열리는지(사용자가 공개 판을 폰에 설치해 볼 때).
2. 사용자 피드백을 받으면 기획 → 디자인 → 개발 → 테스트 → 배포(`npm run deploy:public`·`deploy:test`).
3. 그림 늘리기는 하루 한 번만(Fable, handoff/design.md 받은 부탁·지금 할 일 순서).

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
