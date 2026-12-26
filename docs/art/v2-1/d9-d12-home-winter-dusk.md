# D9~D14·H1~H7·W1~W6 겨울 방과 사무실

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 방의 낮 장면(`homeDay.png`, `homeDayTwo.png`)과 밤 장면(`homeNight.png`, `homeNightTwo.png`)을 구도·화풍 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#검수에서-더해진-그림-16장-2026-12-25)의 D9~D12다. 원본 PNG는 저장소에 넣지 않는다. 메인이 네 장을 모두 보고 채택했다.

## 붙인 그림

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| D9-1 | 852×1846 | `591bea8ee6a9b6b55f084f413936c6e670c01eca64ded616505e805e9197a39e` | `src/assets/redesign/scenes/homeDayWinter.png` (506,565) | 원룸, 겨울(12~2월) 맑은 날 07:30부터 노을 전(16:50)까지 |
| D10-1 | 853×1844 | `38750bea5e722a92a32c650912536d0b80c249aa7344a369d887c8e15d74662e` | `src/assets/redesign/scenes/homeDayWinterTwo.png` (452,126) | 투룸, D9와 같은 때 |
| D11-2 | 852×1846 | `d35becd64abd0a48c52024105f55901f1342d4a3fdce42625e27b619532b3cf1` | `src/assets/redesign/scenes/homeDusk.png` (452,494) | 원룸, 맑은 날 노을(봄·가을 17:50~18:40, 여름 18:40~19:40, 겨울 16:50~17:40) |
| D12-2 | 852×1846 | `27cb79ceac89449ec81036856d584a3632882776e82cda05d47f866addf1b272` | `src/assets/redesign/scenes/homeDuskTwo.png` (417,744) | 투룸, D11과 같은 때 |
| D13-1 | 853×1844 | `2e94beded2b62acfa6fa236a54d69e7c0accf2ba0a3f1838f7aa69f0b5085fb9` | `src/assets/redesign/scenes/homeDayCloudyWinter.png` (496,469) | 원룸, 겨울의 흐림·비 낮과 눈 오는 낮(07:30부터 노을 끝 17:40 전까지). 비·눈은 창 안에 날씨를 덧그린다 |
| D14-1 | 852×1846 | `3a4727ccdad3dea795a39f2d4d8a1f995cd176bd24b13ffaf3f6501229781eaa` | `src/assets/redesign/scenes/homeDayCloudyWinterTwo.png` (432,713) | 투룸, D13과 같은 때 |

- 결과: D9·D10은 D5·D6과 같은 책상과 창이고, 창밖 나무만 잎이 없다. 하늘은 옅은 파랑이고 책상에 낮게 든 햇빛 줄무늬가 있다. 쌓인 눈과 꽃은 없다. D11·D12는 같은 자리의 창에 주황·분홍 노을이 들고 책상에 길고 붉은 빛줄기가 있다. 스탠드는 꺼져 있고 창밖 나무는 어두운 윤곽이라 계절을 못 박지 않는다. 네 장 모두 사람·손·글자가 없다.
- D13·D14(2026-12-26): 흐린 낮 방(D7·D8)과 같은 책상과 창에 창밖만 잎 없는 겨울 나무와 회색 하늘이다. 겨울에 흐린 방 창밖이 초록이던 어긋남을 고친다. 창 자리가 D7·D8과 같아 비·눈 덧그림 창(`ONE_ROOM_GLASS`, `TWO_ROOM_GLASS`)을 그대로 쓴다. 메인이 기존 그림과 나란히 비교한 뒤 채택했다.
- 노을 방 교체(2026-12-25): 처음 받은 D11-1·D12-1은 방 전체가 붉게 물들어 다른 집 장면과 어긋났다. 메인이 붉은 기를 줄인 D11-2·D12-2(`art-inbox/cards2/`)로 바꿨다. 창밖 하늘의 주황·분홍 노을과 책상의 긴 빛줄기는 그대로이고, 벽·책상·천장은 낮 방(D5·D6)에 가까운 색이다. 전후 비교는 [노을 방 전후](../../screens/game-2.0/home-day/dusk-before-after.jpg).
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 가운데를 기준 삼아 390×844로 줄이고(cover, 위아래나 좌우 1~2px 잘림) 알파를 뺀 PNG(압축 9, adaptive filtering)로 저장했다.

## 겨울 방·사무실과 날씨별 사무실 (2026-12-26)

- 같은 방법(OpenAI 내장 ImageGen, 기준 그림을 참조로 넣음)으로 만들었다. 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#겨울-방사무실과-사무실-카드-10장-2026-12-26)의 H1~H7과 [날씨별 사무실](../../game-2.0/revamp/6-art-briefs.md#날씨별-사무실-6장-2026-12-26) W1~W6이다. 메인이 원본과 나란히 비교해 채택했다.
- 둘째 판을 쓴 그림: H7·W3~W6의 첫 판은 산 위 전망탑이 사라졌고, W2-1은 물방울이 만화처럼 크고 처마의 흰 선이 눈처럼 보였다. 탑을 되살리고 물방울을 줄인 -2 판을 쓴다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| H1-1 | 852×1846 | `78e960c830fc06bce0f60dc55a9f50a8e51f021683030f1a96f7f8b7821a5d18` | `src/assets/redesign/scenes/homeNightWinter.png` (459,379) | 원룸, 겨울 밤. 맑음·흐림·비·눈(비·눈은 창 안에 덧그린다) |
| H2-1 | 852×1846 | `80e68d9b6bfd9bb66b558e74eaca1ae85c083d3cc4d37c5dd5a8fa8b0cb89104` | `src/assets/redesign/scenes/homeNightWinterTwo.png` (424,663) | 투룸, H1과 같은 때 |
| H3-1 | 852×1846 | `0cc76a194a1b7d7a51db160eda7ac8d79c7e745b370e84afb95cb6c10f2ac901` | `src/assets/redesign/scenes/homeDuskWinter.png` (465,334) | 원룸, 겨울 맑은 노을(16:50~17:40) |
| H4-1 | 852×1846 | `73a0537fe6e80d015d8eb4efe7fcb382997f650653da24398549b9b54be3cf87` | `src/assets/redesign/scenes/homeDuskWinterTwo.png` (436,157) | 투룸, H3과 같은 때 |
| H5-1 | 853×1844 | `8742a76064575008450f8369c6ace4baec397ba2c4be8e454fd065b40131e385` | `src/assets/redesign/scenes/wakeMorningWinter.png` (349,141) | 원룸, 겨울 07:00~07:30 이불 속. 맑음·흐림·눈(비는 D3) |
| H6-1 | 853×1844 | `1060923e84d231c30ff6d411de4f0093a6d5819efbcdd2851548d24232a59ba2` | `src/assets/redesign/scenes/wakeMorningWinterTwo.png` (421,350) | 투룸, H5와 같은 때 |
| H7-2 | 853×1844 | `f7f080f3abe5c5c33d15b1e3c89e1e395f75707ad77270861d2f6d16bf9f4a50` | `src/assets/redesign/scenes/dayOfficeWinter.png` (485,347) | 겨울 맑은 날 사무실(08:00~16:50)과 책상 아래 폰. 아침 빛은 게임이 덧입힌다 |
| W1-1 | 853×1844 | `bd6221bcd5b922a24a78d094e289863f0ed8a9cf20c1f5605838afa5cc52584b` | `src/assets/redesign/scenes/dayOfficeCloudy.png` (502,257) | 봄·여름·가을 흐린 날 사무실 |
| W2-2 | 853×1844 | `e37c7b80921843db499afdea38dad011ef5503622beefc3eaa7d1404dd259f7e` | `src/assets/redesign/scenes/dayOfficeRain.png` (493,994) | 봄·여름·가을 비 오는 날 사무실. 비가 그려져 덧그리지 않는다 |
| W3-2 | 853×1844 | `2d531d1e562e1d2d8bac49d4b140172821f6c1904ad31a15c2ba1b6033562072` | `src/assets/redesign/scenes/dayOfficeCloudyWinter.png` (479,129) | 겨울 흐린 날과 눈 오는 날(눈은 창 안에 덧그린다) |
| W4-2 | 853×1844 | `7cb3a673965e92d66d50640b0c37b191382479651a105360441c26971f5284fe` | `src/assets/redesign/scenes/dayOfficeRainWinter.png` (499,746) | 겨울 비 오는 날. 비가 그려져 덧그리지 않는다 |
| W5-2 | 853×1844 | `4deb7c79114b6c1ad34a9707b2333034e5aefcfc6af7f6e952cd9cb03d3e414a` | `src/assets/redesign/scenes/duskOfficeWinter.png` (491,519) | 겨울 맑은 노을(16:50~17:40). 저물녘 빛을 덧입히지 않는다 |
| W6-2 | 853×1844 | `845fd55bfebb87a03154eedb7b496182925ce7fbf9e79c9855e65357433d0ef2` | `src/assets/redesign/scenes/nightOfficeWinter.png` (503,557) | 겨울 노을 끝 뒤 18:00까지. 맑음·흐림·비·눈(비·눈은 창 안에 덧그린다) |

- 결과: H1~H6은 원본 방과 같은 책상·창·이불이고 창밖 나무만 잎 진 가지다. 겨울 낮(D9·D10)→노을(H3·H4)→밤(H1·H2)의 창밖 나무가 원룸·투룸 모두 같은 가지로 이어진다. H5·H6은 남색 새벽 창이고 햇살 무늬가 없다. 사무실 여덟 장(`dayOffice`, H7, W1~W6)은 같은 책상·모니터·창 세 칸이라 비·눈 덧그림 창(`OFFICE_GLASS`)을 그대로 쓴다. 산 위 전망탑이 모든 판에 있다.
- 변환은 위와 같다(390×844 PNG, 압축 9). 원본은 2.0~2.1MB, 넣은 파일은 0.35~0.50MB다.
- 캡처: [겨울 방·사무실·카드](../../screens/game-2.0/street/sky-winter-390.jpg), [날씨별 사무실](../../screens/game-2.0/street/sky-office-390.jpg). `node docs/screens/game-2.0/street/sky-capture.mjs`로 다시 만든다. 실제 빌드에서는 `node tests/chapter-home-scenes-check.mjs`가 겨울 새벽(원룸·투룸)·07:30 해 뜬 뒤·노을(투룸)·밤(비, 투룸)을 390·320에서 원화와 픽셀로 견준다.
- 다시 넣기: `npm run art:v21 -- H1-1 H2-1 H3-1 H4-1 H5-1 H6-1 H7-2 W1-1 W2-2 W3-2 W4-2 W5-2 W6-2`.

## 고르는 규칙

- [장면 목록](../../../src/data/scenes.ts)의 `DUSK` 표가 계절별 노을 시각 `[시작, 끝)`이다. 집에 있는 낮(무직이거나 은퇴해 평일 낮에도 집)은 07:30부터 시작한다.
  - 맑음: 낮 방(봄·여름·가을 `homeDay`, 겨울 `homeDayWinter`)이 노을 시작 전까지, 노을 방 `homeDusk`가 노을 끝 전까지, 그 뒤는 밤 방이다.
  - 흐림·비·눈: 노을이 없다. 흐린 낮 방(`homeDayCloudy`, 겨울 흐림·비는 `homeDayCloudyWinter`·`homeDayRainWinter`로 D13, 눈은 계절과 상관없이 D13. 비·눈은 창 안에 날씨를 덧그린다)이 노을 끝까지 이어진 뒤 밤 방이 된다. 그래서 흐린 날 낮 방의 끝이 바뀌었다(예전 겨울 17:30·그 밖 18:30 → 봄·가을 18:40, 여름 19:40, 겨울 17:40).
  - 투룸은 게임이 이름 뒤에 `Two`를 붙인다(`homeDayWinterTwo`, `homeDuskTwo`).
  - 출근하는 사람도 여름 19:00~19:40에 집에 오면 노을 방을 본다(흐림·비·눈이면 흐린 낮 방). 다른 계절의 19:00은 지금처럼 밤 방이다.
- [원화 고르기](../../../src/ui/sceneRedesign.ts): `homeDayWinter`는 이미 겨울 창이라 겨울 빛을 덧입히지 않는다. 노을·낮처럼 시각에 따라 바뀌는 그림은 새 원화가 다 내려받아질 때까지 이전 프레임을 그대로 두고, 게임이 20분 뒤의 장면을 미리 받아 둔다. 늦게 받아져도 엉뚱한 그림이 깜빡이지 않는다.
- 특별 장면, 주말 장소, 이야기 카드가 정한 장소, 잠들기 연출이 먼저다. 결산 공유 카드 사진은 도트 장면만 쓴다. 장면 고르기는 그림 이름만 정해 시세·저장·서버 재생과 life-v1·v2 판의 카드 추첨에는 영향이 없다.

## 겨울 비 오는 아침 방 (2026-12-26)

ImageGen 원화를 메인이 지금 그림(D3 `wakeMorningRain`, H5·H6)과 나란히 비교해 채택했다. 겨울 07:00~07:30에 비가 오면 잎 진 창밖의 비 오는 방이다. 물방울만 그려져 빗줄기는 창 안에 덧그린다. 다른 계절의 비 아침은 그대로 D3이다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| K1-1 | 852×1846 | `4af4b1eff3b916f760c84363952c7e383b9b962dfcad6d48234fb0fbc233ad8b` | `src/assets/redesign/scenes/wakeMorningRainWinter.png` (341,194) | 겨울 비 오는 아침 원룸(07:00~07:30). 빗줄기는 창 안에 덧그린다 |
| K2-1 | 852×1846 | `0dc24cacf33abad98bdd0390daf78312e7c3ea1c45f19b898514f75eeaf350f3` | `src/assets/redesign/scenes/wakeMorningRainWinterTwo.png` (394,970) | 겨울 비 오는 아침 투룸(07:00~07:30). 빗줄기는 창 안에 덧그린다 |

- 변환: `npm run art:v21 -- K1-1 K2-1`. 파일이 빠지면 D3(`wakeMorningRain`, 투룸 `wakeMorningTwoRain`)으로 물러난다.

## 확인

- `npx vitest run src/ui/homeDay.test.ts src/ui/skyScenes.test.ts`: 계절마다 노을 시작 1분 전·시작·끝 1분 전·끝, 흐림·비·눈의 노을 끝, 겨울 낮·겨울 흐린 방과 투룸 이름, 집과 골목·차 안이 같은 하늘인지.
- `npm run build:chapters && node tests/chapter-home-scenes-check.mjs`: 실제 2.0 빌드에서 은퇴한 67세 평일 저장을 이어하기로 열고 장면 캔버스를 원화와 픽셀로 견준다. 이어하기부터 캡처까지 시계가 6분쯤 흘러, 찍힌 시각으로 겨울 14:06(원룸·투룸)·16:41·16:56·17:46, 봄 17:56·18:31(투룸)·18:46, 비 18:32, 여름 18:33·19:08을 390·320에서 본다.
- 캡처: [겨울 낮과 노을 경계 390](../../screens/game-2.0/home-day/winter-dusk-390.jpg) · [320](../../screens/game-2.0/home-day/winter-dusk-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- D9-1`처럼 다시 넣는다. 이 기록과 그림 출처 목록의 해시가 함께 바뀐다. 그 뒤 위 검사와 `npm run test:assets`를 다시 돌린다.
