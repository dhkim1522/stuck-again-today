# J1 신발 상자

- 2026-12-25, Codex 디자인 세션이 OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/events/limitedShoeBox.webp`(새 파일, 그림 키 `limited-shoe-box`)다. 이야기 6 「한정판 추첨」의 35세 X5 「문 앞의 상자」(08-19 19:00, 당첨되어 결제한 판)에 나온다([이야기 데이터](../../../src/data/stories/limitedDraw.ts)). 예전에는 메시지 그림(`lifeMessages.jpg`)을 빌려 썼다.
- 원본 PNG(1881×836, `J1-1.png`)의 SHA-256은 `9b9f23d851c537c72ab459932eeb961cad938335bc40fe1e9fa17dc1596c61a8`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 J1이다.
- 결과: 현관 타일 바닥의 상자, 반쯤 열린 뚜껑, 얇은 종이와 비닐에 싸인 흰 운동화 한 짝과 하늘색 밑창. 왼쪽 위에 따뜻한 저녁 불빛과 현관 매트. 상표, 무늬, 분홍색, 사람은 없다.
- 카드와의 대조: 8월 저녁 19:00, 집, 「비닐을 뜯는 순간」. 시각·장소·비닐이 맞는다. 고르기 전의 상자라 「뜯어서 신는다」와 「되판다」 어느 쪽도 드러내지 않는다.
- 요청과 다른 점: 없음.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 95,938바이트.
- 확인: `npm run build:chapters && node tests/limited-draw-play.mjs`(390 전 경로)와 `STORY_WIDTH=320 node tests/limited-draw-play.mjs win watch`로 실제 2.0 빌드의 카드를 캡처했다. [390 캡처](../../screens/game-2.0/story-art/shoe-box-390.jpg), [320 캡처](../../screens/game-2.0/story-art/shoe-box-320.jpg), [검수 기록](../../../handoff/features/v2-1-story-impl.md)
