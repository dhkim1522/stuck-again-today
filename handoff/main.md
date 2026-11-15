# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E

## 지금 할 일

지금은 V2. 사용자가 직접 해 보며 짚는 것을 바로 고치는 중(앱 탭 "내 주식/발견/뉴스", 앱 이름 "개미증권", 수첩·설정 아이콘, 배경음, 설명 줄 빼기는 끝).

1. 사용자 피드백을 받으면 기획 → 디자인(간단한 시안은 Opus) → 개발 → 테스트 순으로 맡긴다.
2. Fable 한도가 풀리면(매시간 자동 이어하기가 재시도): `dayAlley` 겨울, 특별 장면 차 안 판, 이벤트 그림(handoff/design.md 지금 할 일).
3. 남은 V2: 계절 장면(벚꽃 → 장마 → 낙엽, Fable). 배경음은 사용자가 귀로 들어 보고 짚으면 고친다.
4. V2가 끝나 가면 V3 세부 기획. 다음 버전으로 넘어가는 때는 사용자가 정한다.

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
