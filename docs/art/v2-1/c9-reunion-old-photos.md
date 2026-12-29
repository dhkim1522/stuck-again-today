# C9 67세, 해원과 다시 보는 결혼식 사진

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다. C6(`src/assets/events/lifeRomanceReunion.webp`)의 식장을 사진 속 장소의 기준으로 넣었다.
- 대상은 새 파일 `src/assets/events/lifeReunionOldPhotos.webp`다. 67세 주말 장소 「해원과 오래된 사진 보기」(`reunion-old-photos`)에 새 그림 키 `reunion-old-photos`로 연결했다([연애 이야기 글](../../../src/data/romanceStoryCopy.ts), [그림 지도](../../../src/ui/lifeStoryBundle.ts)). 이전에는 C6 식장 그림이 나와 35세 그날로 돌아간 것처럼 보였다.
- 원본 PNG(1881×836)의 SHA-256은 `379d8a975b5fe77c726b2f4ea7cee0804c4c906246c0cd31fccdab9604706365`다. 원본 파일은 저장소에 넣지 않는다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 C9다.
- 결과: 낮 햇빛이 드는 창가 둥근 탁자에 펼친 앨범과 빛바랜 결혼식 사진 몇 장이 있다. 사진 속은 샹들리에와 꽃 아치, 원탁의 하객이 작게 보이고 얼굴은 또렷하지 않다. 건너편에서 주름진 여성의 손이 사진 한 장을 가리키고, 찻잔 두 개와 꽃병이 놓였다. 글자와 주인공의 손은 없다.
- 카드와 맞춰 본 것: 주말 장소는 67세 10월 중순 토요일 낮의 일이다(고르는 창은 실제 2.0 빌드에서 10월 17일 금 20:11 집). 다른 주말 장소 그림처럼 그날의 장소를 보여 준다. 낮 창가가 설명서와 맞는다.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 128,140바이트.
- 확인: `npm run build:chapters && node tests/chapter-romance-art-check.mjs oldphotos`로 주말 고르기 화면을 390·320 폭에서 캡처했다. 공통 부품(WeekendPlaceButton)이 가운데를 잘라 앨범과 사진이 남는다. [390 캡처](../../screens/game-2.0/romance-art/wired-390.jpg), [320 캡처](../../screens/game-2.0/romance-art/wired-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
