# 이야기 카드 그림 두 번째 묶음 (다시 받은 8장과 새 4장)

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 같은 이야기의 앞 카드 그림과 소개팅 상대 원화를 인물·장소 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 C4·C5·C10·E9·G2·H2·I2·K2(앞서 받은 -1은 계절·시각이 어긋나 다시 받았다)와 [검수에서 더해진 그림](../../game-2.0/revamp/6-art-briefs.md#검수에서-더해진-그림-16장-2026-12-25)의 E10·E11·E12·J3이다. 원본 PNG는 모두 1881×836이고 저장소에 넣지 않는다. 메인이 열두 장을 보고 채택했다(I2·E11은 화풍을 맞춘 판으로 한 번 더 받았다).
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.
- 연결: 합쳐진 이야기는 키를 [`BundleCard['art']`](../../../src/data/lifeStoryBundle.ts), 파일을 [`art` 표](../../../src/ui/lifeStoryBundle.ts)에서 정한다. 소개팅은 [소개팅 카드](../../../src/data/blindDateCards.ts)와 [고르기](../../../src/ui/blindDate.ts), 점심 내기는 [lunchCardDetails](../../../src/ui/lunchBet.ts)다. 예전 판(life-v1·v2)의 카드 추첨·글·선택·기록은 바꾸지 않았고 그림만 바뀐다.

## 붙인 그림

| 원본 | 원본 SHA-256 | 파일 (바이트) | 붙인 카드 | 카드가 뜨는 때와 맞춰 본 것 |
|---|---|---|---|---|
| C4-2 | `da35d6f03c7bd64d0a623c37ed74a8205eba98ced1a76ad4bb5a59b550f1f43d` | `blindDateHome.webp` (127,554) | 소개팅 45세 4월 「오랜만에 꺼낸 이야기」(교제 판) | 4월 저녁 창가에서 종이를 읽는 상대. 창밖은 봄 가지와 노을이다. 교제하지 않은 판의 안부 글과 「앞으로 지낼 집」은 지금의 집 그림(`lifeForkApartment.webp`)을 그대로 쓴다. |
| C5-2 | `51ada40c0d50051246db2db3c6689c7307fb0ba2ce31043f40c719e812c2a49c` | `blindDateClosing.webp` (146,118) | 소개팅 67세 11월 「다시 펼친 메뉴판」(함께 간 판) | 저녁 창가의 백발 상대가 메뉴판을 펼쳤다. 밤 창에 맨 가지가 보여 11월 중순과 맞는다. 혼자 들른 판과 산책 판은 지금 그림 그대로다. |
| C10-2 | `a3e38b05352110ab11f10d158bb280834dbb254e82619cea2848182bce4cd59a` | `lifeMessagesHome.webp` (151,674) | 67세 9~10월 09:00 집 「달리기 모임의 오랜 연락」·「다시 만난 사람의 오랜 연락」 | 낮 거실 탁자의 휴대폰, 찻잔, 안경. 창밖은 국화와 물든 잎이라 은퇴 뒤 가을 아침과 맞는다. |
| E9-2 | `4c861a810dc0c4f2fbd0befa4678a1e51532de78d450e8d764a36380a5fdaa06` | `returnedKeyClear.webp` (131,464) | `returned-again-45` (45세 11월 28일 저녁) | E8과 같은 창가 카페, 비 그친 맑은 밤. 열쇠와 찻잔, 상대의 손이다. 창밖 나무에 초록이 없다. |
| E10-1 | `ff44088e21d8a373729148587c49bd135c205c94cd8a65a05162ec75d9146dc3` | `returnedBoardAutumn.webp` (135,920) | `returned-board` (35세 11월 1일 저녁, 골목) | 가을 저녁 강변 골목의 빈 게시판, 가로등, 낙엽. 글자와 사람이 없다. 이전 그림(공원)보다 글의 「게시판」과 맞는다. |
| E11-2 | `e9c238e31eca42537aa9e181b41d11cf450949aac77a4dbda45b80139a795a18` | `returnedEmptySeatDiner.webp` (118,224) | `returned-answer` 식당 판 (35세 11월 15일 19:30) | 밤 창이 보이는 식당 탁자의 뚝배기, 가지런한 젓가락, 물컵 두 개와 빈 맞은편 의자. 처음 받은 E11-1은 화풍이 기존 그림과 달라 다시 받았다. 소개팅 상대와 간 카페 판은 지금의 빈 의자 그림(`returnedEmptySeat.webp`)이다. |
| E12-1 | `03556af7bc44da72f7eb9fede5fca7743a78060670fe162ccafdb1cfe6c297e3` | `returnedCafeWindow.webp` (140,620) | `returned-cafe` (45세 11월 3일 저녁, 카페) | 밖에서 본 카페 창. 차양 아래 창가에서 45세 상대가 메뉴판을 읽고, 맞은편 의자는 비었다. 유리에 비친 사람과 간판 글자는 없다. |
| G2-2 | `3f5d78eec8c70503f19f27bd10d0af636e58ff5f0f0343b2151c9c6f3d7ee760` | `retireOfferNight.webp` (112,356) | `retire-offer-decide` (55세 3월 19일 21:00 집) | 밤 책상의 신청서와 펜, 스탠드. 창밖은 맨 가지와 야경이라 3월 중순과 맞는다. 앞서 넣은 G2-1(잎이 무성한 창) 파일을 같은 이름으로 바꿨다. |
| H2-2 | `f2b283daf795f5cf24d2cc1963282daee6a6c83ded91c3796cefe4055c449d9d` | `passbookDrawer.webp` (108,838) | `passbook-drawer` (67세 3월 10일 14:30) | 낮빛이 드는 서랍 속 통장과 봉투. 창밖에 초록 잎이 없다. 이전 그림은 고지서(`bills`)였다. |
| I2-3 | `5e33e4c27ba4cda63cecb57b4f30ca74982c8bed4d59240ef540b228cd46e403` | `proofRoomSilent.webp` (102,484) | `proof-room-exit` 사기 방 판 (5월 26일 10:45 평일 사무실) | 낮빛이 드는 사무실 책상에 세운 빈 화면의 휴대폰과 머그, 수첩. 창밖은 초여름 잎이라 5월 말과 맞는다. 화풍을 맞춰 I2-2를 다시 받았다. 평범한 방 판은 글이 「인증 사진이 올라온다」라 휴대폰 그림이고, 시각과 장소로 사무실 휴대폰(N2)이 된다. |
| J3-1 | `8a19a2fc468328123f0f491840f827cc83703d06fc5d65fbf9d905a3affe70b1` | `limitedQueueSummer.webp` (198,328) | 한정판 추첨 「가게 앞의 긴 줄」 (35세 8월 9일, 45세 8월 11일 13:10) | 한여름 한낮에 양산과 손 선풍기를 든 줄. 이전 그림(`queueShop.jpg`)의 겨울옷이 8월과 어긋났다. |
| K2-2 | `c83e3cbfd1e2c582c95ee86c1c99700e2ec5e485703ab2d29810e95431c856e2` | `lunchBetCoffee.webp` (123,124) | 점심 내기 결과 카드 (20:00~23:00) | 저녁 스탠드 아래 휴대폰 화면의 커피 쿠폰과 빈 찻잔. 퇴근 뒤 집에서 뜨는 카드와 맞는다. 두 시 순위 카드는 사무실 휴대폰(N2)이다([N1~N3 기록](n1-n3-phone.md)). |

- 위 [E·G·H·I·K 기록](stories-e-g-h-i-k.md)에서 보류했던 E9-1·H2-1·I2-1·K2-1은 위의 -2로 다시 받아 붙였다(I2는 그 뒤 I2-3). C4-1·C5-1·C10-1, I2-2, E11-1도 쓰지 않는다. 다시 받은 I2-3·E11-2 원화는 `art-inbox/cards2/`에 있다.

## 확인

- `npm run build:chapters` 뒤 실제 2.0 빌드에서 재생 검사가 카드를 열고, 캡처 직전에 [`expectCardArt`](../../../tests/lib/story-art.mjs)로 카드 그림이 맞는 파일로 다 그려졌는지 본다.
  - `node tests/returned-story-play.mjs`(E9·E10·E11·E12), `node tests/early-retirement-play.mjs`(G2), `node tests/passbook-story-play.mjs drawer`(H2), `node tests/proof-room-story-play.mjs`(I2), `node tests/lunch-bet-play.mjs`(K2), `node tests/limited-draw-play.mjs`(J3), `node tests/chapter-romance-art-check.mjs april,april-occasional,closing-visit,reunion-old-offer,question-april`(C4·C5·C10, 사무실 휴대폰)
  - 320은 `STORY_WIDTH=320`으로 같은 검사를 경로 하나씩 돌린다.
- `npx vitest run src/engine/returnedStory.test.ts src/ui/blindDate.test.ts`: 식당 판과 카페 판, 교제 판과 안부 판의 그림.
- 캡처: [두 번째 묶음 390](../../screens/game-2.0/story-art/second-390.jpg) · [320](../../screens/game-2.0/story-art/second-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- C4-2 E12-1`처럼 다시 넣는다. 이 기록과 그림 출처 목록의 해시가 함께 바뀐다. 그 뒤 위 검사와 `npm run test:assets`를 다시 돌린다.
