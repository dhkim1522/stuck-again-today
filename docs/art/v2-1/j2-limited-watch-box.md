# J2 시계 상자

- 2026-12-25, Codex 디자인 세션이 OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/events/limitedWatchBox.webp`(새 파일, 그림 키 `limited-watch-box`)다. 이야기 6 「한정판 추첨」의 45세 Y5 「문 앞의 작은 상자」(08-21 19:00, 당첨되어 결제한 판)에 나온다([이야기 데이터](../../../src/data/stories/limitedDraw.ts)). 예전에는 메시지 그림(`lifeMessages.jpg`)을 빌려 썼다.
- 원본 PNG(1881×836, `J2-1.png`)의 SHA-256은 `2afc908fdebe2bdafea450347c494ad82e589ac0516700f77cd1ad0f395f009a`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 J2다.
- 결과: 밤 책상 위 남색 상자 안의 손목시계. 남색 문자판에 숫자 대신 짧은 선, 유리에 보호 비닐 탭, 왼쪽 스탠드 불빛, 창밖의 저녁 도시 불빛, 책과 연필꽂이. 상표, 숫자, 사람은 없다.
- 카드와의 대조: 8월 19:00, 집, 「보호 비닐 한 장」. 비닐이 맞는다. 8월 19:00는 해 질 무렵이라 그림의 창밖보다 조금 밝을 수 있지만 카드는 23:00까지 떠 있고 같은 시각의 방 배경도 밤이라 어긋나 보이지 않는다(390·320 캡처). 고르기 전의 상자라 어느 선택도 드러내지 않는다.
- 요청과 다른 점: 없음.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 116,122바이트.
- 확인: `npm run build:chapters && node tests/limited-draw-play.mjs`(390 전 경로)와 `STORY_WIDTH=320 node tests/limited-draw-play.mjs win watch`로 실제 2.0 빌드의 카드를 캡처했다. [390 캡처](../../screens/game-2.0/story-art/watch-box-390.jpg), [320 캡처](../../screens/game-2.0/story-art/watch-box-320.jpg), [검수 기록](../../../handoff/features/v2-1-story-impl.md)
