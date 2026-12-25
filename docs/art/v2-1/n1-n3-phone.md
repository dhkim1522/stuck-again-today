# N1~N3 아침·사무실 휴대폰과 아침 고지서

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 지금의 휴대폰 그림(`lifeMessages.jpg`)과 고지서 그림(`lifeBills.jpg`), 사무실 장면 원화를 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md#검수에서-더해진-그림-16장-2026-12-25)의 N1~N3이다. 원본 PNG는 모두 1881×836이고 저장소에 넣지 않는다. N2는 첫 원화(N2-1)의 창밖 초록 잎이 겨울 카드와 맞지 않아 창 없는 책상으로 다시 받았다(N2b-1). 처음 붙인 N1-1·N2b-1·N3-1은 기존 생활 카드 그림보다 배경과 빛이 단순해 화풍이 달라 보여, 방 전체와 창빛이 들어간 N1-2·N2b-2·N3-2로 다시 받아 같은 파일을 바꿨다(원화는 `art-inbox/cards2/`). 메인이 세 장을 보고 채택했다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.

## 붙인 그림

| 원본 | 원본 SHA-256 | 파일 (바이트) | 나오는 때 |
|---|---|---|---|
| N1-2 | `0626a084b8a2537047e89c308ec83ec9fe3d72c62e74ead9c64cd6add203821c` | `lifeMessagesMorning.webp` (112,048) | 휴대폰 카드가 집·출근길에서 05:00부터 그 계절 노을 시작 전까지 열릴 때. 무직이거나 은퇴해 낮에 집에 있을 때도 |
| N2b-2 | `b594f0ae68c0c2f6d6fc52faf0ac0643f5b58f537c99b4b69912dd941c2f78d8` | `lifeMessagesOffice.webp` (107,132) | 휴대폰 카드가 사무실에서 17:30 전에 열릴 때. 점심 내기의 두 시 순위 카드도 이 그림이다 |
| N3-2 | `d761fd6fe121da170557f27c828f99285921071115763c48940f2bf941f7a847` | `lifeBillsMorning.webp` (127,196) | 쓰지 않는다(2026-12-26). 고지서가 백지라 N3-4·N3-5로 바꿨다. 파일은 남겨 둔다 |
| N1-3 | `6ff169a6f8d386948ae1a337e00e4a8df3479c51830df15a504f4edf99690059` | `lifeMessagesMorningWinter.webp` (109,120) | N1과 같은 때, 겨울(12~2월) |
| N3-4 | `c8be7de23c845226ae43a518d11393dbd67d33455a4b33e1ac466d94c9f46fe0` | `lifeBillsMorningWarm.webp` (120,714) | 고지서 카드가 05:00~11:00에 열릴 때, 봄·여름·가을(「빈 계좌의 아침」 07:30 등) |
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

- 결과: O1은 사무실 책상 위 표 두 장과 검산 표시, 계산기다. 월말 표 카드의 "검산"과 맞는다. O2는 봉투 속 명세서와 사원증, O3은 낮빛 집 책상의 봉투·서류·지폐다. 숫자와 글자는 읽히지 않는다.
- 남은 어긋남: O3의 창밖은 초록 잎 나무라 겨울 집 낮에 열면 계절이 맞지 않는다(지금 밤 판 `lifeFinance`도 같다). 겨울 판이 필요한지는 메인이 정한다.
- 카드 글과 고르는 규칙은 [phoneArt.ts](../../../src/ui/phoneArt.ts)(O1, 월말 표 카드만), [lifeCardArt.ts](../../../src/ui/lifeCardArt.ts)와 [lifeIllustrations.ts](../../../src/data/lifeIllustrations.ts) `timedIllustrations`(O2·O3)에 있다. 카드는 연 때의 그림을 둔다. 판을 가리지 않는 표시 규칙이라 life-v1·v2 판에서도 사무실 낮·집 낮에 연 카드는 새 그림이고, 글·추첨·선택·기록은 그대로다(C3과 같은 방식). 저녁·밤·퇴근길과 다른 그림 카드는 지금 그림 그대로다(`officeCardArt.test.ts`).
- 캡처: [사무실·집에서 여는 카드](../../screens/game-2.0/street/sky-winter-390.jpg)의 아래 세 줄. 다시 넣기: `npm run art:v21 -- O1-1 O2-1 O3-1`.

## 고르는 규칙

- 휴대폰(`messages`)과 고지서(`bills`) 그림 열쇠는 여러 이야기 카드에서 함께 쓴다. 카드마다 바꾸지 않고 [`phoneArtAt`](../../../src/ui/phoneArt.ts)이 카드가 열린 시각·장소·계절로 한 번에 고른다. [이야기 카드 목록](../../../src/ui/lifeStoryCards.ts)이 카드를 보여 줄 때 적용한다.
  - 05:00 전과 자정 뒤는 밤이라 지금의 휴대폰 그림이다.
  - 사무실: 17:30 전은 N2, 그 뒤는 지금 그림이다.
  - 집·출근길: 그 계절 노을 시작(봄·가을 17:50, 여름 18:40, 겨울 16:50) 전은 N1(겨울은 N1-3), 그 뒤는 지금 그림이다. 퇴근길은 지금 그림이다.
  - 직장이 없거나 은퇴했으면 장소를 집으로 본다.
  - 고지서: 05:00~11:00이면 N3(봄·여름·가을 N3-4, 겨울 N3-5), 그 밖은 지금 그림이다.
- 다른 그림 열쇠(은퇴 뒤 집 휴대폰 `messages-home` 등)는 바꾸지 않는다. 카드를 연 뒤 시각이 흘러 판이 바뀌어도 [카드](../../../src/ui/BlindDateCard.tsx)는 연 때의 그림을 둔다. 카드가 떠 있는 동안 그림이 바뀌어 깜빡이지 않는다.
- 그림만 고르고 카드 추첨·글·선택·저장은 바꾸지 않는다. life-v1·v2 판도 같은 카드 그림을 쓴다.

## 확인

- `npx vitest run src/ui/phoneArt.test.ts`: 사무실 17:29·17:30, 집 04:59·05:00, 계절마다 노을 시작 1분 전·시작, 겨울 판, 자정 뒤, 고지서 10:59·11:00과 쓰지 않는 백지 고지서, 다른 그림은 그대로.
- `npm run build:chapters` 뒤 재생 검사: `node tests/early-retirement-play.mjs`(「마감 날」 N1), `node tests/lunch-bet-play.mjs`(두 시 순위 N2), `node tests/proof-room-story-play.mjs`(공시 알림·평범한 방 N2), `node tests/three-days-play.mjs dawn`(「빈 계좌의 아침」 N3), `node tests/chapter-romance-art-check.mjs question-april`(「앞으로도 만날까요」 N2). `STORY_WIDTH=320`으로 320에서도 본다.
- 캡처: [N1~N3 390](../../screens/game-2.0/story-art/phone-390.jpg) · [320](../../screens/game-2.0/story-art/phone-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- N1-2 N1-3 N2b-2 N3-4 N3-5`로 다시 넣고 위 검사와 `npm run test:assets`를 다시 돌린다.
