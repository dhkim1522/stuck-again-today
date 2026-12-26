# N1~N4 휴대폰과 고지서·명세서 판

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 지금의 휴대폰 그림(`lifeMessages.jpg`)과 고지서 그림(`lifeBills.jpg`), 사무실 장면 원화를 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#검수에서-더해진-그림-16장-2026-12-25)의 N1~N3이다. 원본 PNG는 모두 1881×836이고 저장소에 넣지 않는다. N2는 첫 원화(N2-1)의 창밖 초록 잎이 겨울 카드와 맞지 않아 창 없는 책상으로 다시 받았다(N2b-1). 처음 붙인 N1-1·N2b-1·N3-1은 기존 생활 카드 그림보다 배경과 빛이 단순해 화풍이 달라 보여, 방 전체와 창빛이 들어간 N1-2·N2b-2·N3-2로 다시 받아 같은 파일을 바꿨다(원화는 `art-inbox/cards2/`). 메인이 세 장을 보고 채택했다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.

## 붙인 그림

| 원본 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|
| N1-2 | `0626a084b8a2537047e89c308ec83ec9fe3d72c62e74ead9c64cd6add203821c` | `lifeMessagesMorning.webp` (112,048) | 휴대폰 카드가 집·출근길에서 해 뜬 뒤(봄·여름·가을 05:00, 겨울 07:30)부터 그 계절 노을 시작 전까지 열릴 때. 무직이거나 은퇴해 낮에 집에 있을 때도 |
| N2b-2 | `b594f0ae68c0c2f6d6fc52faf0ac0643f5b58f537c99b4b69912dd941c2f78d8` | `lifeMessagesOffice.webp` (107,132) | 휴대폰 카드가 사무실에서 17:30 전에 열릴 때. 점심 내기의 두 시 순위 카드도 이 그림이다 |
| N3-2 | `d761fd6fe121da170557f27c828f99285921071115763c48940f2bf941f7a847` | `lifeBillsMorning.webp` (127,196) | 쓰지 않는다(2026-12-26). 고지서가 백지라 N3-4·N3-5로 바꿨다. 파일은 남겨 둔다 |
| N1-3 | `6ff169a6f8d386948ae1a337e00e4a8df3479c51830df15a504f4edf99690059` | `lifeMessagesMorningWinter.webp` (109,120) | N1과 같은 때, 겨울(12~2월) |
| N3-4 | `c8be7de23c845226ae43a518d11393dbd67d33455a4b33e1ac466d94c9f46fe0` | `lifeBillsMorningWarm.webp` (120,714) | 고지서 카드가 사무실 밖에서 해 뜬 뒤~노을 전에 열릴 때(2026-12-26 전에는 05:00~11:00), 봄·여름·가을(「빈 계좌의 아침」 07:30 등) |
| N3-5 | `70bedb90665424f1538ac59b89f23664423e09c001677503934f5aefa0c1efa4` | `lifeBillsMorningWinter.webp` (123,834) | N3-4와 같은 때, 겨울 |

- 결과: N1은 아침빛이 드는 부엌 식탁의 휴대폰과 김이 나는 머그, 뒤로 싱크대와 창밖 동네다. N2b는 칸막이 너머 낮빛 사무실 책상의 키보드, 휴대폰, 출입증, 펜꽂이다. 창이 보이지 않아 계절을 타지 않는다. N3은 침대 옆 창가 책상의 빈 종이 두 장과 계산기, 스탠드다. 세 장 모두 사람·글자·숫자가 없다.
- 겨울 판(2026-12-26): N1·N3의 창밖 초록 나무가 겨울 아침 카드에서 어긋나 겨울 판 N1-3(N1-2 자리)과 N3-5를 받았다. N3-2는 고지서가 백지라 봄·여름·가을도 N3-4로 바꿨다. 원본은 N1-3 1881×836, N3-4·N3-5 1882×836이다. 메인이 기존 그림과 나란히 비교한 뒤 채택했다. N3-3은 쓰지 않는다.

## 사무실 월말 표와 명세서 O1~O3 (2026-12-26)

- 같은 방법(OpenAI 내장 ImageGen)으로 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#겨울-방사무실과-사무실-카드-10장-2026-12-26)의 O1~O3을 만들었다. 메인이 원본과 나란히 비교해 첫 판을 채택했다. 변환은 900×400 WebP(품질 90)다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| O1-1 | 1881×836 | `1b4a06238451fb968c99f443aae57cd9079a05956f5139627b0d03b211b977cf` | `src/assets/events/lifeSheetsOffice.webp` (103,668) | 월말 표 카드를 사무실 낮(17:30 전)에 열 때 |
| O2-1 | 1881×836 | `61f45481bc45ab7defd643bf3fe6a13c23ac90fbbec6094043927e2b80f3053c` | `src/assets/events/lifeFinanceOffice.webp` (110,376) | 명세서 그림 카드를 사무실 낮에 열 때 |
| O3-1 | 1881×836 | `095d46456cad28356c444bc44370d444a0dadec0a0e07f47470a3dac79452e3e` | `src/assets/events/lifeFinanceMorning.webp` (136,034) | 같은 카드를 집에서 해 뜬 뒤~노을 전에 열 때 |

- 결과: O1은 사무실 책상 위 표 두 장과 검산 표시, 계산기다. 월말 표 카드의 "검산"과 맞는다. O2는 봉투 속 명세서와 사원증, O3은 낮빛 집 책상의 지폐와 서류 묶음, 끈 묶은 봉투, 도장이다. 숫자와 글자는 읽히지 않는다.
- 겨울 어긋남(O3·`lifeFinance`의 초록 창밖)은 아래 O4·O5로 풀었다(2026-12-26).
- 카드 글과 고르는 규칙은 [phoneArt.ts](../../../src/ui/phoneArt.ts)(O1, 월말 표 카드만), [lifeCardArt.ts](../../../src/ui/lifeCardArt.ts)와 [lifeIllustrations.ts](../../../src/data/lifeIllustrations.ts) `timedIllustrations`(O2·O3)에 있다. 카드는 연 때의 그림을 둔다. 판을 가리지 않는 표시 규칙이라 life-v1·v2 판에서도 사무실 낮·집 낮에 연 카드는 새 그림이고, 글·추첨·선택·기록은 그대로다(C3과 같은 방식). 겨울 밤과 휴대폰·고지서 판은 아래 O4~O6·N4가 더한다(`officeCardArt.test.ts`).
- 캡처: [사무실·집에서 여는 카드](../../screens/game-2.0/street/sky-winter-390.jpg)의 아래 세 줄. 다시 넣기: `npm run art:v21 -- O1-1 O2-1 O3-1`.

## 겨울·밤 판 O4~O6, N4 (2026-12-26)

- 같은 방법(OpenAI 내장 ImageGen)으로 만들었다. 메인이 기존 그림과 나란히 비교해 첫 판을 채택했다. 원본은 `art-inbox/cards2/`에 두고 저장소에 넣지 않는다. 변환은 900×400 WebP(품질 90)다.

| 원본 | 원본 크기 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|---|
| O4-1 | 1882×836 | `c58f53f1bdd1993f2e7defc57ce5768b577bd82149419a3641de6a21ab3722f1` | `src/assets/events/lifeFinanceMorningWinter.webp` (134,278) | O3과 같은 때의 겨울 |
| O5-1 | 1881×836 | `4a89348e9b1d46614592381541d3adf4174b8d1eea0f332c76af457d2a474864` | `src/assets/events/lifeFinanceWinter.webp` (135,456) | 명세서 그림 카드를 밤에 열 때의 겨울(`lifeFinance.jpg`의 겨울 판). 퇴근길 포함 |
| O6-1 | 1881×836 | `e01b3b5cf1c5914536ddac27b89f5c28f519bb65cc3e79237a022aa62179eab5` | `src/assets/events/lifeBillsWinter.webp` (114,670) | 고지서 그림 카드를 사무실 밖에서 노을 시작 뒤나 해 뜨기 전에 열 때의 겨울(`lifeBills.jpg`의 겨울 판) |
| N4-1 | 1881×836 | `bbac096112eff23e5318c0dcf800ee0c91b0849427a06097f33d4785b3e1aa3d` | `src/assets/events/lifeMessagesHomeNight.webp` (97,248) | 휴대폰 카드를 집에서 그 계절 노을 시작부터 해 뜨기 전까지(자정 뒤 포함) 열 때. 해 뜨기 전 출근길 포함. 봄·여름·가을 |
| N4-2 | 1882×836 | `d5f72538d5c737f03ff5d43067dcbb48958d42ac75f485a3660932cc72d539e6` | `src/assets/events/lifeMessagesHomeNightWinter.webp` (95,906) | N4-1과 같은 때의 겨울 |

- 결과: O4는 O3과 같은 책상(지폐, 서류 묶음, 끈 묶은 봉투, 도장, 노트북, 머그, 스탠드)에 창밖 나무만 잎이 졌다. O5는 같은 구도의 저녁으로 스탠드가 켜지고 하늘이 보랏빛이다. O6는 `lifeBills.jpg`와 같은 침대 옆 책상의 고지서 두 장, 계산기, 온도 조절기에 창밖만 겨울이다. N4는 N1과 같은 부엌 식탁의 밤으로 휴대폰 대화 화면, 김 나는 머그, 싱크대, 냉장고, 창밖 야경이 보인다. N4-2는 창밖 나무만 잎이 졌다. 사람·읽히는 글자와 숫자는 없다.
- 카드 크기에서는 N4-1과 N4-2가 창밖 나무만 달라 거의 같아 보인다.
- 명세서 그림 카드(상여, 연말정산 환급, 야근 수당, 연차 수당)는 모두 재직 카드다. 재직자는 집에 07:00~07:30과 19:00 뒤에만 있고 겨울 07:30 전은 해 뜨기 전이라, 예전에는 O4가 나오지 않았지만, 2026-12-26 규칙부터 출근길도 낮빛 판을 써서 겨울 출근길 07:30~08:00에 나온다.
- 캡처: [겨울·봄 저녁 집과 67세 저녁, 연 곳·시각별 표 390](../../screens/game-2.0/story-art/phone-night-390.jpg) · [320](../../screens/game-2.0/story-art/phone-night-320.jpg). 390의 아래 표는 [하늘 표](../../screens/game-2.0/street/sky-winter-390.jpg)의 카드 줄이고 O4는 이 표의 「겨울 집 10:00」 칸으로 본다. 다시 넣기: `npm run art:v21 -- O4-1 O5-1 O6-1 N4-1 N4-2`.

## 고르는 규칙

- 휴대폰(`messages`), 고지서(`bills`), 명세서(`finance`) 그림은 여러 카드에서 함께 쓴다. 카드마다 바꾸지 않고 [`phoneSceneAt`](../../../src/ui/phoneArt.ts) 한 곳에서 카드가 열린 시각·장소·계절로 판을 고른다. [이야기 카드](../../../src/ui/lifeStoryCards.ts)는 `phoneArtAt`으로, [생활 카드](../../../src/ui/lifeCardArt.ts)는 같은 `phoneSceneAt`으로 고른다. 생활 카드는 카드마다 그린 그림이 있으면 그 그림이 먼저다.
  - 해 뜨는 시각은 봄·여름·가을 05:00, 겨울 07:30이다. 노을 시작은 봄·가을 17:50, 여름 18:40, 겨울 16:50이다.
  - 창이 보이는 판은 그 순간 창밖과 같은 빛이어야 한다(2026-12-26). 사무실이 아니면(집·출근길·퇴근길) 해 뜬 뒤~노을 시작 전은 낮빛 판, 그 밖은 밤 판이다.
  - 휴대폰, 사무실: 해 뜬 뒤 17:30 전은 N2, 그 밖은 지금 그림(`lifeMessages.jpg`, 저녁 사무실 책상)이다. 사무실 책상 그림은 사무실에서만 나온다.
  - 휴대폰, 집·출근길·퇴근길: 해 뜬 뒤 노을 시작 전은 N1(겨울 N1-3), 그 밖(노을 시작 뒤, 해 뜨기 전, 자정 뒤)은 N4(겨울 N4-2)다. 퇴근길도 집과 같다.
  - 국화가 핀 거실 휴대폰(`messages-home`, C10)은 가을 집 낮에만 그 그림이고, 그 밖에는 위 휴대폰 규칙(N1·N4)을 따른다.
  - 고지서(월말 표 카드 포함): 사무실이면 시각과 상관없이 창이 없는 사무실 책상의 표 O1이다. 그 밖은 해 뜬 뒤~노을 전이 N3(봄·여름·가을 N3-4, 겨울 N3-5), 그 밖은 지금 그림(겨울 O6)이다. 예전의 11:00 경계(BILLS_MORNING_TO)는 없앴다.
  - 명세서: 사무실이면 시각과 상관없이 O2다. 그 밖은 해 뜬 뒤~노을 전이 O3(겨울 O4), 그 밖은 지금 그림(겨울 O5)이다. 겨울 출근길 07:30~08:00에 O4가 나온다.
  - O1의 그림 설명은 고지서 카드에도 맞게 보이는 것만 적는다(「사무실 책상 위에 놓인 표 두 장과 연필, 계산기」).
  - 장소는 장면과 같은 판정 [`scenePlace`](../../../src/ui/earlyRetirement.ts)로 정한다. 희망퇴직으로 나가는 날은 장면처럼 사무실로 본다.
  - 직장이 없거나 은퇴했으면 장소를 집으로 본다.
- 카드를 연 뒤 시각이 흘러 판이 바뀌어도 [이야기 카드](../../../src/ui/BlindDateCard.tsx)와 [생활 카드](../../../src/ui/LifeCard.tsx)는 연 때의 그림을 둔다. 카드가 떠 있는 동안 그림이 바뀌어 깜빡이지 않는다.
- 그림만 고르고 카드 추첨·글·선택·저장은 바꾸지 않는다. life-v1·v2 판도 같은 카드 그림을 쓴다.

## 확인

- `npx vitest run src/ui/phoneArt.test.ts src/ui/lifeCardArt.test.ts src/ui/officeCardArt.test.ts`: 장소(집·사무실·출근길·퇴근길)×시각(해 뜨기 전·낮·노을·밤·자정 뒤)×계절의 기대 그림 표, 경계 시각(사무실 17:29·17:30, 해 뜨기 1분 전, 노을 시작 1분 전·시작), 퇴근길이 집과 같은 판인지, 사무실 고지서·명세서는 시각과 상관없이 O1·O2인지, 생활 카드와 이야기 카드가 같은 판을 고르는지, C10은 가을 집 낮에만 나오는지, 다른 그림은 그대로인지.
- `npm run build:chapters` 뒤 재생 검사: `node tests/early-retirement-play.mjs`(「마감 날」 N1), `node tests/lunch-bet-play.mjs`(두 시 순위 N2), `node tests/proof-room-story-play.mjs`(공시 알림·평범한 방 N2), `node tests/three-days-play.mjs dawn`(「빈 계좌의 아침」 N3), `node tests/chapter-romance-art-check.mjs question-april,reunion-old-offer,reunion-old-offer-evening,reunion-old-offer-dusk`(「앞으로도 만날까요」 N2, 67세 낮 C10·저녁 N4, 노을을 넘겨도 연 때의 그림), `node tests/life-cards-v3-check.mjs`(겨울 저녁 집 휴대폰·고지서·명세서, 봄 저녁 집 휴대폰). `STORY_WIDTH=320`으로 320에서도 본다.
- 캡처: [N1~N3 390](../../screens/game-2.0/story-art/phone-390.jpg) · [320](../../screens/game-2.0/story-art/phone-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- N1-2 N1-3 N2b-2 N3-4 N3-5`(겨울·밤 판은 `O4-1 O5-1 O6-1 N4-1 N4-2`)로 다시 넣고 위 검사와 `npm run test:assets`를 다시 돌린다.
