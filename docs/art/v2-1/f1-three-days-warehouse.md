# F1 새벽 다섯 시의 상자

- 2026-12-25, Codex 디자인 세션이 OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/events/threeDaysWarehouse.webp`(새 파일, 그림 키 `three-days-warehouse`)다. 이야기 2 「바닥에서 사흘」의 새벽 일 길 카드 셋(W1 「새벽 다섯 시의 상자」, W2 「십 분의 쉬는 시간」, W3 「사흘째의 봉투」, 29·35·45·55세)에 나온다([이야기 데이터](../../../src/data/stories/threeDays.ts)). 예전에는 밤 책상의 고지서 그림(`lifeBills.jpg`)을 빌려 썼다.
- 원본 PNG(1881×836, `F1-1.png`)의 SHA-256은 `b28d7261676131f22f324fa8293a12c1b11add07a75d1762f61eaa99cbbc92d6`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 F1이다.
- 결과: 허리 높이로 쌓인 갈색 상자, 맨 앞 상자 위의 목장갑 한 켤레와 김이 오르는 종이컵, 왼쪽으로 열린 하역장 문밖의 푸른 새벽과 분홍빛 지평선. 사람, 주인공의 손, 시계, 글자, 상표는 없다.
- 카드와의 대조: 일은 05:00~07:00이고 카드는 일을 마친 07:00에 뜬다(장소 표시 「물류센터」). 그림은 제목대로 일하던 새벽을 보여 준다. 사흘은 파산 날에 따라 어느 달에나 올 수 있는데, 그림은 실내라 계절을 드러내는 것이 없다. 여름 판에서는 07:00의 실제 하늘보다 이른 빛이다. W2의 믹스커피와 종이컵이 맞는다.
- 요청과 다른 점: 없음.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 114,566바이트.
- 확인: `npm run build:chapters && node tests/three-days-play.mjs`(390 전 경로)와 `STORY_WIDTH=320 node tests/three-days-play.mjs dawn call`로 실제 2.0 빌드의 새벽 카드를 캡처했다. [390 캡처](../../screens/game-2.0/story-art/warehouse-390.jpg), [320 캡처](../../screens/game-2.0/story-art/warehouse-320.jpg), [검수 기록](../../../handoff/features/v2-1-story-impl.md)
