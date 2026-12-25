# C6-3 저녁 책상 위의 청첩장

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 새 파일 `src/assets/events/lifeReunionInvite.webp`다. 35세 해원 이야기의 첫 카드 「동기의 결혼식 초대」(`reunion-offer`)에 나온다([이야기 문구](../../../src/data/romanceStoryCopy.ts), 그림 키 `reunion-invite`). 청첩장만 받은 단계인데 C6 결혼식장 그림이 나와 해원이 이미 식장에 앉아 있는 것처럼 보이던 어긋남을 없앴다.
- 원본 PNG(1881×836)의 SHA-256은 `df01d99c8a2aac077f7593755ddf93040f169991ca4b912b4b1df59f99e34b40`다. 원본 파일은 저장소에 넣지 않는다.
- 결과: 해 질 녘 창가 책상 위, 스탠드 불빛 아래 꽃무늬 봉투와 꽃테 청첩장이 놓였다. 옆에 작은 꽃병, 초, 김이 나는 찻잔이 있다. 청첩장 안에 글자와 이름은 없고 사람도 나오지 않는다.
- 변환: 내용은 고치거나 덧그리지 않았다. 원본 비율이 정확히 2.25라 잘라 낸 곳 없이 sharp(libvips) `lanczos3`로 900×400으로 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6)로 저장했다. 104,754바이트.
- 확인: `npm run build:chapters && node tests/chapter-romance-art-check.mjs invite`로 실제 2.0 빌드의 카드를 390·320 폭에서 캡처했다. 카드는 그림 전체가 contain으로 들어와 봉투와 청첩장이 모두 보인다. [390 캡처](../../screens/game-2.0/romance-art/wired-390.jpg), [320 캡처](../../screens/game-2.0/romance-art/wired-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
