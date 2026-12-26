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

- 차 안(퇴근길, 이름 뒤 `Car`): 맑은 낮 V3, 노을 V2, 흐린 낮과 눈 오는 낮 V6, 비 오는 낮 V4, 맑음·흐림 밤 V1, 겨울 밤 V5(눈은 덧그림), 비 오는 밤 `nightClearCar.png`. 겨울(12~2월)에는 맑은 낮 V7, 노을 V8, 흐린 낮과 눈 오는 낮 V9, 비 오는 낮 V10, 비 오는 밤 V11이다.
- 장면 이름과 원화는 [하늘 판 표](../../../src/ui/skyArt.ts)가 잇는다. 장면 이름은 밤 골목처럼 계절(Spring·Summer·Winter), 은행잎(Autumn), 연말(Xmas), 물린 날(Bad) 꼬리를 그대로 붙여 각 판의 덧그림(꽃잎·낙엽·꼬마전구·물린 날 빛)이 하던 일을 한다. 겨울 원화(L3·L4·L7·L9·L10·L11·V5)는 이미 겨울 창밖이라 푸른 빛을 덧입히지 않는다.
- 원화 파일이 없으면 표의 `fallback`(같은 하늘에 가까운 그림)으로 물러난다. 예: V5가 없으면 V1, V6이 없으면 V3. 빠진 원화는 `npm run test:assets`와 아래 단위 시험이 목록으로 보여 준다.
- 지키는 것: 18:35~18:50 편의점 장면, 상한가·월급날 같은 특별 장면이 먼저인 순서, 20분 앞 장면 미리 받기, 이야기 카드가 떠 있는 동안 배경 유지. 장면 고르기는 그림 이름만 정해 시세·저장·카드 추첨에는 영향이 없다.

## 겨울 차 안과 하늘 맞춘 특별 장면 8장 (2026-12-26 연결)

여덟 장 모두 첫 판(-1)을 채택해 넣었다. [하늘 판 표](../../../src/ui/skyArt.ts)에 `pending` 줄은 하나도 없고, 남으면 `npm run test:assets`와 `skyScenes.test`가 실패한다. 변환 이름은 [import-v21-art.mjs](../../../scripts/art/import-v21-art.mjs)에 있다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 | 파일이 빠지면 |
|---|---|---|---|---|---|
| V7-1 | 853×1844 | `71cfb9bea5692ae776710f1c40283f90f407faa5bb2bbd36b823a766de0c0304` | `src/assets/redesign/scenes/carDayWinter.png` (586,901) | 겨울 차 안, 맑은 낮 | V3 `carDay` |
| V8-1 | 853×1844 | `446e4cb413caf4d870d6112f8bc0a4c8e3f3d2ea85cfb2e65ad7efbf60a9eb09` | `src/assets/redesign/scenes/carDuskWinter.png` (497,962) | 겨울 차 안, 노을 | V2 `carDusk` |
| V9-1 | 853×1844 | `2387c276735c2a6b7ae6945fd6412c4bbf15500aa21a38a05c3271598203aac8` | `src/assets/redesign/scenes/carDayCloudyWinter.png` (504,895) | 겨울 차 안, 흐린 낮·눈 오는 낮(눈은 덧그림) | V6 `carDayCloudy` |
| V10-1 | 852×1846 | `a7a8d587dfbab0b0f4c708b722eebbda78efc79d4e216cc77834a45c855ff70f` | `src/assets/redesign/scenes/carDayRainWinter.png` (544,945) | 겨울 차 안, 비 오는 낮 | V4 `carDayRain` |
| V11-1 | 853×1844 | `c3c662e75fa373206938826617d3b070dcf0d846836f50b8043772555fbc2946` | `src/assets/redesign/scenes/carNightRainWinter.png` (543,313) | 겨울 차 안, 비 오는 밤 | `nightClearCar.png` |
| A1-5 | 852×1846 | `a5db6f26e997e9cb16ab10442c1542a212fd1a95020080f8a9b0b60b7e67c2c6` | `src/assets/redesign/scenes/specialLimitUpDusk.png` (442,658) | 상한가 날, 맑은 노을 퇴근길(노을 속 큰 금빛 달) | 장면 줄이 빠져 평소 노을 골목 |
| A1-6 | 852×1846 | `d12cb2a6fb6c07891e1ba6664d0c1316b45b4bf8ac9ab19a862702192fb6aecd` | `src/assets/redesign/scenes/specialLimitUpWinter.png` (439,527) | 상한가 날, 겨울 밤 퇴근길(잎 진 가지) | 지금 큰 달 그림에 겨울 색 |
| S1-1 | 852×1846 | `a2139fe053740e362218ac08cdbfc9a5f8c678d8e444fceb8a74ebbb9aa222ba` | `src/assets/redesign/scenes/specialPaydayClear.png` (532,866) | 월급날 밤 집, 비 안 오는 날. 눈 오는 날은 창 안에 눈을 덧그린다 | 장면 줄이 빠져 평소 집 |

- 변환: `npm run art:v21 -- V7-1 V8-1 V9-1 V10-1 V11-1 A1-5 A1-6 S1-1`.
- 원화에 겹쳐 본 것: V7~V11은 V5와 같은 차, 같은 앞유리라 `CAR_GLASS`를 그대로 쓴다. 창밖 왼쪽 집의 처마도 여섯 장(V5, V7~V11) 모두 같은 자리라 연말 꼬마전구를 `CAR_EAVE` 한 줄로 건다. V10·V11은 앞유리에 빗줄기와 물방울이 그려져 `RAIN_DRAWN`이다.
- S1-1은 비 없는 맑은 밤의 책상이다. 창은 왼쪽 위 블라인드 아래라 `WEATHER_WINDOWS.specialPaydayClear`로 그 자리만 두고(오른쪽 아래 스탠드 빛은 뺀다), 눈 오는 밤(`specialPaydaySnow`)만 창 안에 눈을 덧그린다. 비 오는 월급날은 원래 그림(`specialPayday`)이다.
- A1-5는 보라·분홍 노을 속 큰 달(맑은 날 노을 시각), A1-6은 잎 진 가지의 겨울 밤이다. 결산 사진 자리(168×108, 195×422 캔버스의 [14,106])에 두 장 모두 큰 달이 들어온다. S1-1의 사진 자리([27,146])에는 봉투·도시락·계산기가 들어와 원래 월급날 사진과 같다.

## 특별 장면의 하늘 (2026-12-26)

- 상한가 퇴근길: 하늘이 밤일 때만 큰 달(`specialLimitUp`)이다. 겨울 밤은 A1-6, 맑은 날 노을은 A1-5(파일이 빠지면 평소 노을 골목). 여름 18:00~18:40의 낮 하늘, 흐린 날 노을 끝 전은 평소 골목이다. 차로 퇴근하면 노을은 V2, 밤은 평소 밤 차와 같은 원화(봄·가을 V1, 겨울 V5)다. 집의 치킨(`specialJackpot`)은 그대로다.
- 하늘이 맞지 않아 특별 장면 줄이 빠지면 그날은 특별 장면으로 남지 않아 결산 카드 사진도 평소 장면(18:30 퇴근길)이다.
- 월급날(`specialPayday`, 급여봉투와 도시락, 비 오는 밤 창)은 퇴근길에서 집의 밤으로 옮겼다. 비 오는 밤에는 지금 원화, 비 안 오는 밤은 S1-1, 눈 오는 밤은 S1-1에 창 안 눈. S1-1 파일이 빠지면 비 오는 밤에만 나온다. 투룸도 책상만 보이는 컷이라 같은 그림이다. 07:00 월급 알림과 퇴근길은 평소 장면이다. 상한가·큰 손실 같은 다른 때와 겹치면 예전 순서(파산·상한가·반대매매·큰 손실·큰 수익·다시 사기·월급날)를 따른다.

## 창밖의 시각·날씨가 앞뒤 장면과 이어지게 (2026-12-26)

ImageGen 원화를 메인이 지금 그림과 나란히, 창 부분을 확대해 비교한 뒤 채택했다. 원본의 집·담·가로등(편의점), 건물·전망탑·난간·실내 자리(전철), 방의 가구는 그대로이고 창밖의 하늘·날씨·계절만 다르다. T2-1·T4-1·T5-1·T6-1은 창밖 집 모양이 달라져 쓰지 않았다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| T1-1 | 852×1846 | `63359811c27214639518a7a8fe7f150a30860b40895e8f9b91ff2a9684713ced` | `src/assets/redesign/scenes/storeCounterNight.png` (457,508) | 봄·여름·가을 퇴근길 편의점, 맑음·흐림 밤 |
| T2-2 | 852×1846 | `191b78b0d05a0f94fbec7aa1bc4f52d213d85d019a35f66ff7ee859aacca43fc` | `src/assets/redesign/scenes/storeCounterDusk.png` (449,492) | 봄·여름·가을 편의점, 맑은 노을(여름 맑은 날 18:35~18:40 포함) |
| T3-1 | 853×1844 | `e3b7d9fcafdda5fb5c6accc426defb178ac0c6fbd45bfc485a24787eae1a089d` | `src/assets/redesign/scenes/storeCounterDay.png` (449,777) | 봄·여름·가을 편의점, 흐린 낮(여름은 노을 끝 전) |
| T4-2 | 853×1844 | `412ffbd9a1d630c9b3b94a4eff45d3c4a3b976fd2427175206b0716006f4fe7f` | `src/assets/redesign/scenes/storeCounterDayRain.png` (449,227) | 봄·여름·가을 편의점, 비 오는 낮. 유리문에 빗줄기가 그려져 있다 |
| T5-2 | 852×1846 | `fedafe2e614a741b130133ea1ebcb4a46fb4a283f5259429dfb49db756bbace8` | `src/assets/redesign/scenes/storeCounterNightWinter.png` (435,082) | 겨울 편의점 밤(맑음·흐림·눈). 눈은 유리문 안에 덧그린다 |
| T6-2 | 852×1846 | `c192fe0aac364570e5edcda2fa4bb64e0433645af3784b00c4b739ec4fa9fa2a` | `src/assets/redesign/scenes/storeCounterRainWinter.png` (437,173) | 겨울 편의점, 비 오는 밤. 빗줄기가 그려져 있다 |
| P1-1 | 853×1844 | `c6f4d593cb6e9e3f23e9d6ba9dd12a98e8765ee1193426ff4f367195c0466089` | `src/assets/redesign/scenes/morningSubwayClearSummer.png` (542,854) | 출근길 전철, 여름 맑은 아침 |
| P2-1 | 852×1846 | `92857b5264a0e1b3f35e98bf53bfb8998674e288dafc91f94bcb2931b4a7a975` | `src/assets/redesign/scenes/morningSubwayCloudy.png` (517,415) | 출근길 전철, 봄·여름·가을 흐린 아침 |
| P3-1 | 852×1846 | `ac7afebb001bc6dc0d08db5bc6a96dcc511ce7fc1461217046cf07d0962b1cd0` | `src/assets/redesign/scenes/morningSubwayRain.png` (513,299) | 출근길 전철, 봄·여름·가을 비 오는 아침. 빗줄기가 그려져 있다 |
| P4-1 | 853×1844 | `db9128d8ebf3827509dc2192de0b09c6c3d6d5123c0f539035a2e14e07c7eb74` | `src/assets/redesign/scenes/morningSubwayClearWinter.png` (518,518) | 출근길 전철, 겨울 맑은 새벽노을 |
| P5-1 | 852×1846 | `88db28fa67959d998a9c09536c83a36fddd59354e586a570c444e2e757deefab` | `src/assets/redesign/scenes/morningSubwayCloudyWinter.png` (500,068) | 출근길 전철, 겨울 흐림과 눈(눈은 창 안에 덧그린다) |
| P6-1 | 853×1844 | `b9b4e1ceb241c5a4fcdeefdc5ad8902a220ddc2b0d32aa9a83aee3c48808322c` | `src/assets/redesign/scenes/morningSubwayRainWinter.png` (498,002) | 출근길 전철, 겨울 비. 빗줄기가 그려져 있다 |
| M1-1 | 852×1846 | `1648800c578d32c4fcb5766d3f476b6d5a15c7cf4fc3fa66c51cf663ffc4fc98` | `src/assets/redesign/scenes/specialMarginCallClear.png` (470,789) | 반대매매 밤 집, 봄·여름·가을 비 안 오는 밤 |
| M2-1 | 852×1846 | `57d13302dde84ee95ce2793cb5eeb023a3a9ed95edced62d777c194f9f9c35eb` | `src/assets/redesign/scenes/specialMarginCallWinter.png` (503,578) | 반대매매 밤 집, 겨울 맑음·흐림·눈(눈은 창 안에 덧그린다) |
| M3-1 | 852×1846 | `2d74db684285f014c8250aa4def8b394a2ec0f5fb67a5ba1caaba5919206455f` | `src/assets/redesign/scenes/specialMarginCallRainWinter.png` (497,594) | 반대매매 밤 집, 겨울 비. 빗줄기가 그려져 있다 |
| J1-1 | 852×1846 | `b1f9426ac1f744ef1c74cef96dde8f43e4bf133ad643313c5b5c3ecbc0774615` | `src/assets/redesign/scenes/specialJackpotWinter.png` (492,704) | 큰 수익·상한가 날 밤 집, 겨울(눈·비는 창 안에 덧그린다) |
| B1-1 | 853×1844 | `7312ece2b5dd59fad1c47ff17076180329b9323ebbebbf936530b297a78babc5` | `src/assets/redesign/scenes/specialBankruptWinter.png` (399,280) | 파산한 밤 원룸, 겨울(눈·비는 창 안에 덧그린다) |
| R1-1 | 852×1846 | `bc9ffde65c5bf97cb7027d269d0c629f0e2d5dd69c9e653d358de5a40469b48d` | `src/assets/redesign/scenes/specialRebuyWinter.png` (405,910) | 다시 산 아침, 겨울 해 뜨기 전 |
| R2-1 | 852×1846 | `66474e1cd776b4f6cdc9d1eb5c5e6ea9a8bab3f87fb53690fd16e41caa7e746c` | `src/assets/redesign/scenes/specialRebuyCloudy.png` (468,301) | 다시 산 아침, 봄·여름·가을 흐림 |

- 변환: `npm run art:v21 -- T1-1 T2-2 T3-1 T4-2 T5-2 T6-2 P1-1 P2-1 P3-1 P4-1 P5-1 P6-1 M1-1 M2-1 M3-1 J1-1 B1-1 R1-1 R2-1`.
- 지금 그림은 그대로 둔다. `storeCounter`는 봄·여름·가을 비 오는 밤, `morningSubway`(새벽노을)는 봄·가을 맑은 아침, `morningSubwayCar`(강변 다리)는 봄·가을 맑은 아침의 차 안, `specialMarginCall`은 봄·여름·가을 비 오는 밤, `specialJackpot`·`specialBankrupt`는 봄·여름·가을 밤, `specialRebuy`는 봄·여름·가을 맑은 아침이다.
- 편의점(`STORE_COUNTER`, src/data/scenes.ts): 18:35~18:50의 하늘(`skyAt`)로 고른다. 맑은 날 노을은 T2, 노을이 끝나면 T1, 흐린 날은 노을 끝까지 T3 다음 T1, 비 오는 날은 노을 끝까지 T4 다음 원본이다. 여름 맑은 날 18:35~18:40은 골목이 아직 낮이지만 노을 판(T2)으로 당겨 본다. 겨울은 해가 진 뒤라 T5(맑음·흐림·눈)와 T6(비)다. 물린 날(`…Bad`)과 차를 산 사람도 같은 그림이다. 67세 가게 알바도 같은 표로 그 시각의 판을 고른다(18:35보다 이른 맑은 낮은 T3).
- 출근길 07:30~08:00: 해가 떠 있다(겨울 일출 07:30). 걸으면 전철 P1~P6과 원본, 차를 샀으면 낮 차 안(V3·V4·V6, 겨울 V7·V9·V10)과 원본 강변 다리다. 손잡이 장면(07:45, `subwayGrip`)의 차 안도 같은 날씨 판이다.
- 밤의 집 특별 장면(큰 손실·큰 수익·상한가·반대매매·파산)은 하늘이 밤일 때만 나온다. 해가 남은 시각에는 그 시각의 평소 방이고, 그 순간은 특별 장면으로 세지 않는다(월급날과 같다). 결산 사진 자리는 원본과 같다.
- 창 자리(`WEATHER_WINDOWS`, 390×844 좌표): 편의점 유리문 `STORE_GLASS`, 전철 창 `SUBWAY_GLASS`, 반대매매 창 `MARGIN_GLASS`, 겨울 대박·파산 판은 원룸 창. T4·T6·P3·P6·M3과 원본 편의점은 빗줄기가 그려져 있어 `RAIN_DRAWN`이다.
- 제품 크기(390×844)로 줄이면 원본 `storeCounter`는 계산대 모서리의 계단이 2~3칸 더 굵다. 새 판은 이미 쓰는 2.1 골목(L3)과 같은 고른 알갱이다. 반 크기로 줄였다 키우는 방법도 시험했지만 차이가 작아 쓰지 않았다.

## 덧그림

- 꽃잎·낙엽·비·눈은 장면 캔버스에 그려 HUD 뒤에 깔린다. 골목은 하늘과 골목 전체, 차와 방은 창 자리(`WEATHER_WINDOWS`)에만 그린다. 창 자리를 모르는 실내 특별 장면에는 그리지 않는다.
- 비가 그려진 원화(L2·L6·L9·L10·`nightRain`, V4·`nightClearCar.png`, 월급날 책상, 겨울 비 차 안 V10·V11, 비 오는 사무실 W2·W4)에는 비를 덧그리지 않는다. 비 젖은 아침 방은 물방울만 있어 창 안에 빗줄기를 그린다.
- 눈송이는 기존 눈 색에 바탕 잉크색 그늘 한 칸을 아래·오른쪽에 둔다. 한 판에 120송이(예전 64), 둘 중 하나는 2칸 송이다(예전 셋 중 하나). L4의 밝은 흐린 하늘에서도 보인다. 집 밤 창에서 8송이쯤이던 눈이 15송이쯤 보이는 정도로 맞췄다. 골목은 가벼운 눈이고 폭설로 보이지 않는다. 사무실 창은 좁아 여전히 옅다. 150송이부터는 송이 자리를 정하는 격자가 줄무늬로 보일 수 있어 120에서 멈췄다. 비교: [눈 오는 날과 맑은 날, 집·골목·사무실 390](../../screens/game-2.0/street/sky-snow-390.jpg) · [320](../../screens/game-2.0/street/sky-snow-320.jpg)
- 연말 꼬마전구는 원화마다 처마 자리(390×844 좌표)를 따로 둔다. L3·L4·L10·L11·L7은 편의점 차양 앞단, `dayAlley`는 조금 아래·오른쪽, L9·`nightRain`은 차양이 위·오른쪽이라 그 자리, 겨울 차 안(V5, V7~V11)은 창밖 왼쪽 집 처마에 작게 건다. 처마를 맞출 수 없는 판(여름 차 안 같은 다른 차, 파일이 빠져 물러난 그림)에는 그리지 않는다.

## 확인

- `npx vitest run src/ui/skyScenes.test.ts`: 네 계절 × 네 날씨 × 05:00~26:00(10분 간격)에서 걷는 퇴근길·차 안 퇴근길·거리 카드(평소·물린 날)와 원룸·투룸 집(07:30 뒤)이 같은 하늘(낮·노을·밤)인지, 은행잎·연말 특별일, 빠진 원화 목록, 물러나기, 쓰지 않는 `nightRainCar`.
- `npx vitest run src/ui/weatherArt.test.ts`: 편의점(14줄 × 18:35~18:49 × 평소·물린 날 × 걷기·차)·전철·차 안·손잡이 장면·특별 장면·다시 산 아침·겨울 비 아침 방의 장면 × 계절 × 날씨 × 시각 기대 그림 표, 편의점 하늘이 앞뒤 골목과 같은지, 가게 알바가 같은 고르기를 쓰는지, 겨울 판에 덧입힘이 없는지, 덧그림 창과 `RAIN_DRAWN`.
- `npx vitest run src/engine/streetScene.test.ts src/engine/scenes.test.ts src/ui/sceneRedesign.test.ts src/ui/homeDay.test.ts`: 경계 시각과 특별 장면.
- `npm run build:chapters` 뒤 `node tests/chapter-upper-limit-day-check.mjs`(상한가 날 노을·여름 낮·흐림·밤·겨울·비·자가용 퇴근길과 집), `node tests/asset-quality-play.mjs`(비 오는 겨울밤 차 창은 덧그림 없이 원화의 비, 맑은 겨울밤 차 V5, 눈 오는 밤 차 창의 눈).
- 캡처: [집·걷는 퇴근길·차 안의 낮·노을·밤 390](../../screens/game-2.0/street/sky-390.jpg), [상한가·월급날·연말·눈 390](../../screens/game-2.0/street/sky-special-390.jpg), [편의점](../../screens/game-2.0/street/sky-weather-store-390.jpg)·[출근길](../../screens/game-2.0/street/sky-weather-morning-390.jpg)·[집 특별 장면과 비 오는 겨울 아침](../../screens/game-2.0/street/sky-weather-home-390.jpg)의 날씨·계절 표(다시 찍기 `node docs/screens/game-2.0/street/sky-capture.mjs`), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- L3-1 V1-1`처럼 다시 넣는다. 이 기록과 그림 출처 목록의 해시가 함께 바뀐다. 그 뒤 위 검사와 `npm run test:assets`를 다시 돌린다.
