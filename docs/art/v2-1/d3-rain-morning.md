# D3 비 오는 아침 방 (원룸)

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 방의 맑은 아침 장면(`src/assets/redesign/scenes/wakeMorning.png`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/redesign/scenes/wakeMorningRain.png`다. 원룸 집에서 비 오는 날 07:00~07:30(깨는 시각)에 나온다. 봄·여름·장마·은행잎 철의 계절 판(`wakeMorningRainSpring` 등)과 이번에 더한 계절 없는 비 규칙(`wakeMorningRain`, 가을·겨울 비)이 모두 이 원화로 이어진다. 계절 색은 기존처럼 `shadeScene`이 덧입히고, 빗줄기는 기존 날씨 효과가 창 안에 그린다([장면 목록](../../../src/data/scenes.ts), [원화 고르기](../../../src/ui/sceneRedesign.ts)).
- 잠들기 연출의 아침 컷과 주말 경마 뒤 미리 불러오기도 깨는 날 비가 오면 이 그림을 쓴다(`wakeScene`, [App](../../../src/ui/App.tsx)). 맑음·흐림·눈과 다른 시각의 집은 그대로다.
- 원본 PNG(852×1846)의 SHA-256은 `4ed09ac7e9c65ab98e65bfce11b8d67f7d3d00c60911ff506768d847c4d98616`다. 원본 파일은 저장소에 넣지 않는다.
- 결과와 요청의 차이: 햇살 줄무늬·노을빛·먼지가 없고 흐린 빛에 창유리가 젖었다. 창·블라인드·냉장고·책상·의자의 외투·고양이 자리는 `wakeMorning`과 겹쳐 보아 같은 자리다(창 다각형도 같아 비 영역을 그대로 쓴다). 주인공의 발은 없다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 결과는 41,121색, 400,983바이트다.
- 결산 공유 카드 사진은 도트 장면만 쓰므로 이 그림은 쓰이지 않는다.
- 교체 시: 대상 파일 하나와 이 기록의 원본 SHA-256, `tests/fixtures/art/provenance.json`의 해시만 바꾼다.
- 확인: `npx vitest run src/ui/rainMorning.test.ts`, `npm run build:chapters && node tests/chapter-home-scenes-check.mjs`(실제 2.0 빌드에서 비 오는 날로 맞춘 저장을 이어하기로 열고 장면 원화를 픽셀로 견준다). 캡처 [전후 390](../../screens/game-2.0/rain-morning/before-after-390.jpg) · [320](../../screens/game-2.0/rain-morning/wired-320.jpg).
