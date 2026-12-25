# C7 29세, 동네 게시판의 달리기 모임 안내

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 새 파일 `src/assets/events/lifeRunningNotice.webp`다. 지안 이야기의 첫 카드 「동네에 달리기 모임이 생겼다」(`running-offer`)에 새 그림 키 `running-notice`로 연결했다([연애 이야기 글](../../../src/data/romanceStoryCopy.ts), [그림 지도](../../../src/ui/lifeStoryBundle.ts)). 이전에는 함께 달린 뒤의 벤치 그림(`lifeRomanceRunning.webp`)이 나와 지안을 만나기 전과 맞지 않았다.
- 원본 PNG(1881×836)의 SHA-256은 `bbf3b8ad3783851b1350e2f7e15e8c58d391110431a913aca9d444169699ccc1`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 C7이다.
- 결과: 노을 진 저녁, 강변 산책로로 이어지는 골목의 코르크 게시판에 압정으로 붙인 안내문이 있다. 달리는 두 사람의 실루엣과 해, 아래에 떼어 가는 쪽지 세 장이 남았다. 뒤로 가로등이 켜진 강변 길과 다리가 보인다. 글자, 전화번호, 주인공의 손은 없다.
- 카드와 맞춰 본 것: 카드는 29세 7월, 첫 달리기 주말 며칠 전 18:00부터 뜬다(실제 2.0 빌드에서 7월 13일 18:08 퇴근길). 초록 잎과 노을이 여름 저녁과 맞는다.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 129,756바이트.
- 확인: `npm run build:chapters && node tests/chapter-romance-art-check.mjs notice`로 실제 카드를 390·320 폭에서 캡처했다. 그림 전체가 보이고 안내문이 잘리지 않는다. [390 캡처](../../screens/game-2.0/romance-art/wired-390.jpg), [320 캡처](../../screens/game-2.0/romance-art/wired-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
