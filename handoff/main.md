# 메인 세션 인수인계

- 서브에이전트 인수인계: 개발 [engine.md](engine.md), 디자인 [design.md](design.md), 테스트 [test.md](test.md).
- 게임 플레이 주소(비공개 아티팩트, 개발 서브에이전트가 최신 빌드로 올림): https://claude.ai/artifact/8PeSN9mo8ZTKsPtAb2Nw8E

## 지금 할 일

지금은 V2. ROADMAP V2 표 중 남은 것: 앱 아이콘(V2-2), 겨울 남은 것과 크리스마스·연말 → 벚꽃 → 장마 → 낙엽(V2-5). 나머지(갈림길 둘, 알림, 도감, 특별 장면, 단계별 그림 첫 순서)는 게임에 들어갔다.

1. 진행 중(결과는 main 커밋과 handoff 파일): 디자인(앱 아이콘 → 겨울 남은 것 → 이벤트 그림), 테스트(최근 고친 것 검수, 캡처 도구의 옛 빌드 문제).
2. 테스트 지적이 오면 개발·디자인에 나눠 맡기고 사용자에게 보고.
3. 일이 비면 그림을 계속 늘린다(handoff/design.md 후보). V2가 끝나 가면 V3 세부 기획(리그 규칙, 계정·서버, 닫힌 동안의 알림). 다음 버전으로 넘어가는 때는 사용자가 정한다.

확인 도구: `npx tsx src/tools/event-count.ts 가 250`(이벤트 빈도), `npx tsx src/tools/player-months.ts 2026-11-16 250`(가계부), `npx vitest run`.
