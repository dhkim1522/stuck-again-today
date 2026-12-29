# D7 집에 있는 흐린 낮 (원룸)

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 방의 밤 장면(`src/assets/redesign/scenes/homeNight.png`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 대상은 `src/assets/redesign/scenes/homeDayCloudy.png`다. 원룸 집에서 흐림·비·눈인 날 07:30부터 그 계절 노을이 끝날 때까지(봄·가을 18:40, 여름 19:40, 겨울 17:40, 노을 없이 바로 밤 방) 나온다(2026-12-25 갱신, [D9~D12](d9-d12-home-winter-dusk.md)). 겨울에도 흐린 날은 이 그림이다. 비·눈 오는 날은 이름 `homeDayRain`·`homeDaySnow`로 같은 원화의 창 안에 기존 빗줄기·눈을 덧그리고, 눈 오는 날은 기존 눈 색을 덧입힌다. 07:00~07:30은 아침 방, 해 진 뒤는 밤 방이다. 출근하는 사람은 평일 07:30~19:00에 집에 없으므로 무직이거나 은퇴해 낮에도 집에 있을 때 보인다. 특별 장면, 주말 장소, 이야기 카드가 정한 장소, 잠들기 연출이 먼저다([장면 목록](../../../src/data/scenes.ts), [원화 고르기](../../../src/ui/sceneRedesign.ts)).
- 원본 PNG(853×1844)의 SHA-256은 `ec7b5e7a83a57d28967414937bff25d8b167b6b2e9bf4d4ec113920aeac0865b`다. 원본 파일은 저장소에 넣지 않는다.
- 결과: 하늘이 흐리고 햇빛 줄무늬가 없다. 그 밖의 자리는 D5와 같다. 사람·손·발·글자는 없다. 원본 비율(0.4626)이 화면(390:844, 0.4621)과 조금 달라 가운데를 기준으로 줄였고 위아래 약 1px이 잘린다. `homeNight`와 반씩 섞어 보아 창틀·블라인드·모니터·스탠드·책장 자리가 어긋나지 않음을 확인했다. 그래서 창 다각형은 밤 판 값을 그대로 쓴다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 결과는 83,223색, 490,452바이트다.
- 결산 공유 카드 사진은 도트 장면만 쓰므로 이 그림은 쓰이지 않는다. 장면 고르기는 그림 이름만 정해 시세·저장·서버 재생에는 영향이 없다.
- 교체 시: 대상 파일 하나와 이 기록의 원본 SHA-256, `tests/fixtures/art/provenance.json`의 해시만 바꾼다.
- 확인: `npx vitest run src/ui/homeDay.test.ts`, `npm run build:chapters && node tests/chapter-home-scenes-check.mjs`(실제 2.0 빌드에서 은퇴한 67세 평일 저장을 이어하기로 열고 장면 원화를 픽셀로 견준다). 캡처 [전후 390](../../screens/game-2.0/home-day/before-after-390.jpg) · [320](../../screens/game-2.0/home-day/wired-320.jpg).
