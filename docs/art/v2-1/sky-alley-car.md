# L3~L11 골목과 V1~V6 차 안의 하늘 판

- 2026-12-26, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 골목은 밤 골목(`nightClear.png`)과 아침 골목(`morningAlley.png`)을, 차 안은 비 오는 밤 차 안 원화(`nightClearCar.png`)를 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 집·골목·차의 하늘을 같은 노을 표(`DUSK`)에 맞추는 일이다. 봄 18:07 퇴근길이 한밤인데 집에 오면 18:40까지 노을이었고, 11~17시 거리 카드가 밤 골목이었고, 차를 사면 맑은 밤에도 비 오는 차 안 그림이 나왔다. 원본 PNG는 저장소에 넣지 않는다. 메인이 원화마다 기존 그림과 나란히 놓고 비교한 뒤 채택했다.

## 붙인 그림

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| L3-1 | 853×1844 | `e0bbc48a23341c064e648290c25463eea86bb2088195e4868b68ddcc4e028d5a` | `src/assets/redesign/scenes/dayAlleyWinter.png` (533,363) | 겨울 맑은 낮 골목, 해 뜬 뒤(07:30)부터 노을 전(16:50)까지 |
| L4-1 | 853×1844 | `83cbbf601b88a8b8d331edbd2b441ee4602a65e9cfc19e73dd37096b89cd0ee7` | `src/assets/redesign/scenes/dayAlleyCloudyWinter.png` (515,901) | 겨울 흐린 낮 골목. 눈 오는 낮은 이 그림 위에 눈을 덧그린다 |
| L5-1 | 852×1846 | `9275ff812c074bc5392109c2f98af2bf6c2d6281955fbbe26a4fc1d21ff1d65c` | `src/assets/redesign/scenes/duskAlley.png` (497,900) | 봄·여름·가을 맑은 노을 골목 |
| L6-1 | 852×1846 | `da1fd73fa6bcaf4f376cb302c44ce4541c23f723404bbc916c08f8ec7af9cb86` | `src/assets/redesign/scenes/dayAlleyRain.png` (557,302) | 봄·여름·가을 비 오는 낮 골목, 09:00부터 노을 끝까지 |
| L7-1 | 853×1844 | `b4a85a7195ad43250cfb3ec242e0880d4d8698597e0fa90c917b01c022a72cb3` | `src/assets/redesign/scenes/nightWinter.png` (479,323) | 겨울 밤 골목(맑음·흐림). 눈 오는 밤은 눈을 덧그린다 |
| L8-1 | 852×1846 | `ed7167a37b62dd2cfdec0561a6e79b420c5650bae4eb0abcacf19b9f850b4ac4` | `src/assets/redesign/scenes/dayAlleyCloudy.png` (498,071) | 봄·여름·가을 흐린 낮 골목, 해 뜬 뒤부터 노을 끝까지 |
| L9-1 | 853×1844 | `f275c8493008ada8e0442144ac0ef83b934bf962aa93da9b5e2f657091754af2` | `src/assets/redesign/scenes/nightRainWinter.png` (534,304) | 겨울 비 오는 밤 골목 |
| L10-1 | 852×1846 | `2a4cc193318ec2308722206efeb3a66607504db043965fa3c70964ea327902f1` | `src/assets/redesign/scenes/dayAlleyRainWinter.png` (566,381) | 겨울 비 오는 낮 골목 |
| L11-1 | 852×1846 | `8b91e99c21311074fa6b2bb49aa77a61581eb69145303911d6ce6bc0f7f3c5c8` | `src/assets/redesign/scenes/duskAlleyWinter.png` (503,349) | 겨울 맑은 노을 골목(16:50~17:40) |
| V1-1 | 853×1844 | `8697f9394760c988f619901573aa6b2524004d362a1a78830324547ef3f010da` | `src/assets/redesign/scenes/carNight.png` (496,067) | 차로 퇴근하는 맑음·흐림 밤(봄·여름·가을) |
| V2-1 | 852×1846 | `e7807685c8609d3e4e5f2a3b9c26ba789192ecfc54f32ca47fb7bf333c4d130f` | `src/assets/redesign/scenes/carDusk.png` (511,513) | 차 안, 맑은 노을 |
| V3-1 | 852×1846 | `38bba568e15c0d753ee8e6176c11e9d9dbdfc759d4ad4789a1b1f6e78326d56f` | `src/assets/redesign/scenes/carDay.png` (613,542) | 차 안, 맑은 낮 |
| V4-1 | 852×1846 | `e1b45c9a827c73389600f37e389e20b1a73d59fcb636bff9884af5d440817ae9` | `src/assets/redesign/scenes/carDayRain.png` (561,060) | 차 안, 비 오는 낮 |
| V5-1 | 853×1844 | `48770c67c1c63ebba1df070252c3e9b87d1908c779042f4168a994f6a4c530fb` | `src/assets/redesign/scenes/carNightWinter.png` (488,295) | 차 안, 겨울 맑음·흐림·눈 밤(눈은 덧그린다) |
| V6-1 | 852×1846 | `29acf0b3b842b4c3382fa7aa2770db1174a777dbccaeefe053344502261843e9` | `src/assets/redesign/scenes/carDayCloudy.png` (517,784) | 차 안, 흐린 낮과 눈 오는 낮(눈은 덧그린다) |

- 결과: L3~L11은 밤 골목과 같은 자리, 같은 구도에 하늘과 빛만 다르다. 겨울 판은 잎 없는 가로수와 옅은 하늘이다. V1~V6은 같은 차 실내(운전대·계기판·대시보드)에 앞 유리 너머만 다르다. 모두 사람·글자가 없다.
- 차 안의 비 오는 밤은 새 그림 없이 기존 `nightClearCar.png`를 그대로 쓴다. 이름과 달리 비가 그려진 원화이고, V1~V6과 같은 차다. 그래서 에셋 이름만 `carNightRain`으로 바꿔 부른다(파일은 그대로).
- `nightRainCar.png`는 차 내부가 다른 차라 더 쓰지 않는다. 파일은 지우지 않고 남겨 두되 [원화 고르기](../../../src/ui/sceneRedesign.ts)가 빌드에 넣지 않는다.
- 봄·여름·가을의 맑은 아침 골목(L1, `morningAlley.png`)과 비 오는 아침 골목(L2, `morningAlleyRain.png`)은 [L1·L2](l1-l2-morning-alley.md), 09:00부터 노을 전의 맑은 낮 골목은 기존 `dayAlley.webp`를 그대로 쓴다. 이미 제품에 있던 그림이고 같은 가게·같은 골목이라 새로 받지 않는다(메인 결정, 2026-12-26).
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고(cover, 위아래나 좌우 1~2px 잘림) 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다. 기존 원화는 덮어쓰지 않고 모두 새 파일로 넣었다.

## 고르는 규칙

- 하늘은 [`skyAt`](../../../src/engine/scenes.ts)이 계절·날씨·시각으로 정한다. 집의 노을 방과 같은 `DUSK` 표([장면 목록](../../../src/data/scenes.ts))를 쓴다.
  - 해 뜨기 전(봄·여름·가을 05:00, 겨울 07:30 전)과 노을 끝(봄·가을 18:40, 여름 19:40, 겨울 17:40) 뒤는 밤이다.
  - 맑은 날 노을 동안(봄·가을 17:50~, 여름 18:40~, 겨울 16:50~)은 노을이다.
  - 흐림·비·눈은 노을이 없고 노을이 끝날 때까지 낮이다.
- 골목(걷는 퇴근길과 거리 카드):

  | 때 | 봄·여름·가을 | 겨울 |
  |---|---|---|
  | 해 뜬 뒤~09:00 맑음 | L1 `morningAlley` | L3 `dayAlleyWinter` |
  | 09:00~노을 전 맑음 | `dayAlley` | L3 |
  | 노을 맑음 | L5 `duskAlley` | L11 `duskAlleyWinter` |
  | 낮 흐림 | L8 `dayAlleyCloudy` | L4 `dayAlleyCloudyWinter` |
  | 낮 비 | 09:00 전 L2 `morningAlleyRain`, 그 뒤 L6 `dayAlleyRain` | L10 `dayAlleyRainWinter` |
  | 낮 눈 | L4 + 눈 | L4 + 눈 |
  | 밤 맑음·흐림 | `nightClear` | L7 `nightWinter` |
  | 밤 눈 | L7 + 눈 | L7 + 눈 |
  | 밤 비 | `nightRain` | L9 `nightRainWinter` |

- 차 안(퇴근길, 이름 뒤 `Car`): 맑은 낮 V3, 노을 V2, 흐린 낮과 눈 오는 낮 V6, 비 오는 낮 V4, 맑음·흐림 밤 V1, 겨울 밤 V5(눈은 덧그림), 비 오는 밤 `nightClearCar.png`.
- 장면 이름과 원화는 [하늘 판 표](../../../src/ui/skyArt.ts)가 잇는다. 장면 이름은 밤 골목처럼 계절(Spring·Summer·Winter), 은행잎(Autumn), 연말(Xmas), 물린 날(Bad) 꼬리를 그대로 붙여 각 판의 덧그림(꽃잎·낙엽·꼬마전구·물린 날 빛)이 하던 일을 한다. 겨울 원화(L3·L4·L7·L9·L10·L11·V5)는 이미 겨울 창밖이라 푸른 빛을 덧입히지 않는다.
- 원화 파일이 없으면 표의 `fallback`(같은 하늘에 가까운 그림)으로 물러난다. 예: V5가 없으면 V1, V6이 없으면 V3. 빠진 원화는 `npm run test:assets`와 아래 단위 시험이 목록으로 보여 준다.
- 지키는 것: 18:35~18:50 편의점 장면, 상한가·월급날 같은 특별 장면이 먼저인 순서, 20분 앞 장면 미리 받기, 이야기 카드가 떠 있는 동안 배경 유지. 장면 고르기는 그림 이름만 정해 시세·저장·카드 추첨에는 영향이 없다.

## 받는 중인 원화 (2026-12-26)

[하늘 판 표](../../../src/ui/skyArt.ts)에 이름과 자리를 먼저 넣었다(`pending: true`). 파일이 없는 동안은 `fallback` 그림이 나오고, 시험은 이름만 알린다. 변환 이름은 [import-v21-art.mjs](../../../scripts/art/import-v21-art.mjs)에 있다.

| 원본 | 에셋 | 나오는 때 | 없을 때 |
|---|---|---|---|
| V7-1 | `carDayWinter` | 겨울 차 안, 맑은 낮 | V3 `carDay` |
| V8-1 | `carDuskWinter` | 겨울 차 안, 노을 | V2 `carDusk` |
| V9-1 | `carDayCloudyWinter` | 겨울 차 안, 흐린 낮·눈 오는 낮(눈은 덧그림) | V6 `carDayCloudy` |
| V10-1 | `carDayRainWinter` | 겨울 차 안, 비 오는 낮 | V4 `carDayRain` |
| V11-1 | `carNightRainWinter` | 겨울 차 안, 비 오는 밤 | `nightClearCar.png` |
| A1-5 | `specialLimitUpDusk` | 상한가 날, 맑은 노을 퇴근길(노을 속 큰 금빛 달) | 장면 줄이 빠져 평소 노을 골목 |
| A1-6 | `specialLimitUpWinter` | 상한가 날, 겨울 밤 퇴근길(잎 진 가지) | 지금 큰 달 그림에 겨울 색 |
| S1-1 | `specialPaydayClear` | 월급날 밤 집, 비 안 오는 날. 눈 오는 날은 창 안에 눈을 덧그린다 | 장면 줄이 빠져 평소 집 |

원화가 오면 `npm run art:v21 -- V7-1 …`로 넣고, 표의 `pending`을 지운 뒤 아래 확인과 캡처를 다시 한다. 원화가 왔는데 `pending`이 남아 있으면 시험이 실패한다.

## 특별 장면의 하늘 (2026-12-26)

- 상한가 퇴근길: 하늘이 밤일 때만 큰 달(`specialLimitUp`)이다. 겨울 밤은 A1-6, 맑은 날 노을은 A1-5(원화가 오기 전에는 평소 노을 골목). 여름 18:00~18:40의 낮 하늘, 흐린 날 노을 끝 전은 평소 골목이다. 차로 퇴근하면 노을은 V2, 밤은 `nightClearCar` 그대로다. 집의 치킨(`specialJackpot`)은 그대로다.
- 하늘이 맞지 않아 특별 장면 줄이 빠지면 그날은 특별 장면으로 남지 않아 결산 카드 사진도 평소 장면(18:30 퇴근길)이다.
- 월급날(`specialPayday`, 급여봉투와 도시락, 비 오는 밤 창)은 퇴근길에서 집의 밤으로 옮겼다. 비 오는 밤에는 지금 원화, 비 안 오는 밤은 S1-1, 눈 오는 밤은 S1-1에 창 안 눈. S1-1이 오기 전에는 비 오는 밤에만 나온다. 투룸도 책상만 보이는 컷이라 같은 그림이다. 07:00 월급 알림과 퇴근길은 평소 장면이다. 상한가·큰 손실 같은 다른 때와 겹치면 예전 순서(파산·상한가·반대매매·큰 손실·큰 수익·다시 사기·월급날)를 따른다.

## 덧그림

- 꽃잎·낙엽·비·눈은 장면 캔버스에 그려 HUD 뒤에 깔린다. 골목은 하늘과 골목 전체, 차와 방은 창 자리(`WEATHER_WINDOWS`)에만 그린다. 창 자리를 모르는 실내 특별 장면에는 그리지 않는다.
- 비가 그려진 원화(L2·L6·L9·L10·`nightRain`, V4·`nightClearCar.png`, 월급날 책상, 받는 중인 V10·V11)에는 비를 덧그리지 않는다. 비 젖은 아침 방은 물방울만 있어 창 안에 빗줄기를 그린다.
- 눈송이는 기존 눈 색에 바탕 잉크색 그늘 한 칸을 아래·오른쪽에 둔다. 셋 중 하나는 2칸 송이다. L4의 밝은 흐린 하늘에서도 보인다.
- 연말 꼬마전구는 원화마다 처마 자리(390×844 좌표)를 따로 둔다. L3·L4·L10·L11·L7은 편의점 차양 앞단, `dayAlley`는 조금 아래·오른쪽, L9·`nightRain`은 차양이 위·오른쪽이라 그 자리, 겨울 밤 차 안(V5)은 창밖 집 처마에 작게 건다. 처마를 맞출 수 없는 판(다른 차 안, 받는 중이라 물러난 그림)에는 그리지 않는다.

## 확인

- `npx vitest run src/ui/skyScenes.test.ts`: 네 계절 × 네 날씨 × 05:00~26:00(10분 간격)에서 걷는 퇴근길·차 안 퇴근길·거리 카드(평소·물린 날)와 원룸·투룸 집(07:30 뒤)이 같은 하늘(낮·노을·밤)인지, 은행잎·연말 특별일, 빠진 원화 목록, 물러나기, 쓰지 않는 `nightRainCar`.
- `npx vitest run src/engine/streetScene.test.ts src/engine/scenes.test.ts src/ui/sceneRedesign.test.ts src/ui/homeDay.test.ts`: 경계 시각과 특별 장면.
- `npm run build:chapters` 뒤 `node tests/chapter-upper-limit-day-check.mjs`(상한가 날 노을·여름 낮·흐림·밤·겨울·비·자가용 퇴근길과 집), `node tests/asset-quality-play.mjs`(비 오는 겨울밤 차 창은 덧그림 없이 원화의 비, 맑은 겨울밤 차 V5, 눈 오는 밤 차 창의 눈).
- 캡처: [집·걷는 퇴근길·차 안의 낮·노을·밤 390](../../screens/game-2.0/street/sky-390.jpg), [상한가·월급날·연말·눈 390](../../screens/game-2.0/street/sky-special-390.jpg)(다시 찍기 `node docs/screens/game-2.0/street/sky-capture.mjs`), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- L3-1 V1-1`처럼 다시 넣는다. 이 기록과 그림 출처 목록의 해시가 함께 바뀐다. 그 뒤 위 검사와 `npm run test:assets`를 다시 돌린다.
