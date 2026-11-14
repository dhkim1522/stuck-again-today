# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E

## 지금 할 일

지금은 V2. 2026-11-14에 서브에이전트 셋을 보냈다: 디자인(특별 장면 넷 → 겨울 남은 것), 개발(차 갈림길 켜기, 알림 글을 데이터 파일로, `events.ts`에 `name` 칸), 테스트(캡처 도구, V2 검수). 결과는 main의 커밋과 각 handoff 파일에서 확인한다.

0. 개발 서브에이전트에게: engine.md 받은 부탁(특별 장면 우선순위·폰 값), 디자인 서브에이전트에게: 차 출퇴근 그림(`…Car`)·겨울 남은 것. 테스트 결과(test.md, 캡처 https://claude.ai/artifact/VxGaKANzVxJSHmK6ub3fsa)는 실패 0건. 남은 지적: 월급날 장면 폰 숫자(폰 값 `o` 연결과 함께), 특별 장면 셋을 볼 주소 꼬리표(개발), 겨울 비 퇴근길 간판이 시험 버튼에 가림(디자인).
1. 사건 짧은 이름 108개(도감용): `events.ts`의 `name` 칸, 한글 8자 안팎, 회사 이름 없이. `content.test.ts`에 검사.
2. 알림 글 말투 다듬기("[투스증권] …"): 개발이 뺀 데이터 파일에서.
3. 이벤트 문구 다듬기(CONTENT_RULES.md 톤으로 108가지 훑기).
4. 일이 끝나면 테스트 서브에이전트에게 검수를 맡기고 사용자에게 보고. 다음은 도감 화면(디자인 시안 → 개발) → 단계별 그림.
5. V2가 끝나 가면 V3 세부 기획(리그 규칙, 계정·서버, 닫힌 동안의 알림).

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
