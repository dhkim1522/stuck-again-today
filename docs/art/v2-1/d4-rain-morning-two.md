# D4 비 오는 아침 방 (투룸)

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 방의 맑은 아침 장면(`src/assets/redesign/scenes/wakeMorningTwo.png`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/redesign/scenes/wakeMorningTwoRain.png`다. 투룸으로 이사한 판에서 비 오는 날 07:00~07:30에 나온다. 원룸의 [D3](d3-rain-morning.md)와 같은 규칙에 이름 뒤 `Two`가 붙는다. 그동안 투룸 이름은 도트 판이 있을 때만 붙었는데, 집 장면은 `Two` 이름이 다른 원화로 이어질 때도 붙게 했다(`hasOwnVariantArt`, [원화 고르기](../../../src/ui/sceneRedesign.ts)). 전환 컷([ChapterInterlude](../../../src/ui/ChapterInterlude.tsx))도 같은 판정을 쓴다.
- 원본 PNG(852×1846)의 SHA-256은 `aacf95d94d4d60772cd65bccf93a8e9ca30cdc6f6249672201340e8fb4aad4f0`다. 원본 파일은 저장소에 넣지 않는다.
- 결과와 요청의 차이: 침대 위와 마루의 햇살이 없고 두 창이 젖었다. 창·옷장·책상·작은방 문과 거실 자리는 `wakeMorningTwo`와 겹쳐 보아 같은 자리다(창 다각형도 같다). 주인공의 발은 없다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 결과는 54,933색, 482,300바이트다.
- 결산 공유 카드 사진은 도트 장면만 쓰므로 이 그림은 쓰이지 않는다.
- 교체 시: 대상 파일 하나와 이 기록의 원본 SHA-256, `tests/fixtures/art/provenance.json`의 해시만 바꾼다.
- 확인: `npx vitest run src/ui/rainMorning.test.ts`, `npm run build:chapters && node tests/chapter-home-scenes-check.mjs rain-morning-two`. 캡처 [전후 390](../../screens/game-2.0/rain-morning/before-after-390.jpg) · [320](../../screens/game-2.0/rain-morning/wired-320.jpg).
