# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E

## 지금 할 일

지금은 V2. 끝난 것: 도감 이름 108개, 알림 말투, 사건 글 다듬기, 특별 장면 우선순위·폰 값·확인 꼬리표(`#1830-moment-upper-still` 등 넷).

1. 진행 중(결과는 main 커밋과 handoff 파일): 디자인 ① 차 출퇴근 장면(`…Car`)·카드용 차 그림·겨울 남은 것·특별 장면 그림이 게임 값(`o.pay`, `o.rows`) 읽기 ② 도감 화면 시안.
2. 둘이 끝나면: 도감 화면 붙이기(개발) → 테스트 검수(특별 장면 넷, 차 갈림길 이후, 도감) → 사용자에게 보고.
3. 다음: 단계별 그림(V2-7, 디자인), 앱 아이콘(디자인).
4. V2가 끝나 가면 V3 세부 기획(리그 규칙, 계정·서버, 닫힌 동안의 알림).

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
