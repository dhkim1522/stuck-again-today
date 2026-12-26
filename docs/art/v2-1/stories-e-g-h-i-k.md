# E·G·H·I·K 합쳐진 이야기 네 편과 점심 내기의 카드 그림

- 2026-12-25, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 요청은 [그림별 설명서](../../game-2.0/revamp/6-art-briefs.md)의 E(돌아온 사람)·G(조기 퇴직 제안)·H(아버지 이름의 통장)·I(인증방)·K(점심 내기)다. 원본 PNG는 1881×836(E7-2만 1882×836)이고 저장소에 넣지 않는다.
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover, 원본 비율이 2.25라 거의 잘리지 않는다) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다.
- 연결: 키는 [`BundleCard['art']`](../../../src/data/lifeStoryBundle.ts), 파일은 [`art` 표](../../../src/ui/lifeStoryBundle.ts)에서 정한다. 점심 내기는 [lunchCardDetails](../../../src/ui/lunchBet.ts)가 고른다. 예전 판(life-v1·v2)의 카드 추첨·글·선택·기록은 바꾸지 않았고 그림만 바뀐다.

## 붙인 그림

| 원본 | 원본 SHA-256 | 파일 | 붙인 카드 | 카드가 뜨는 때와 맞춰 본 것 |
|---|---|---|---|---|
| E1-1 | `658dcefd5e383ce18d12fb32c0d6c90aa6987e7f3f292412acb83c3d5f399f3c` | `returnedNightMessage.webp` (92,048바이트) | `returned-contact`, `returned-contact-45` | 11월 8일·10일 22:10 집. 어두운 침실 이불 위에서 메시지가 뜬 휴대폰. 창밖 잎은 어둡게 남아 11월 초와 어긋나지 않는다. 답하지 않으면 다음 날 20:30까지 남아 낮에 볼 수도 있다. |
| E2-2 | `b416c7e809f32851357876e558c63890fcd55743e112207c8ff33f0950e2a542` | `returnedRainPark.webp` (176,316) | `returned-rain-ex` | 11월 12일 19:30 공원, 비 고정. 우산을 쓴 여성의 뒷모습, 낙엽 젖은 길. 글은 「서 있다」인데 그림은 걷는 모습이다(작은 차이). |
| E3-1 | `a35a9bd4263eb87b79b45229152761068b226f0a244ba0e6e08105a7f4fcf355` | `returnedTableAlert.webp` (110,766) | `returned-seen`(해원 판과 소개팅 상대 판) | 11월 10일 저녁 식탁. 탁자 위 켜진 휴대폰과 물컵 두 개라 집 식탁·카페 어느 판에도 맞는다. 상대 손은 소매만 보인다. |
| E4-1 | `26e31e6ebdacdb0736a04c3f83619aee6dfd00188b439ff945fd1123b62237f7` | `returnedBusStop.webp` (159,738) | `returned-rain-partner`(두 판, 변형은 기본 그림을 물려받는다) | 11월 12일 19:30 비. 길 건너 정류장에 선 사람과 난간에 걸린 우산. E2와 같은 빗길·가로등이 이어진다. |
| E5-1 | `2c15a3286248a21e4a9566ff297ec45dbcd6a7a6897800a3934605ef7c62bb2d` | `returnedUmbrellaLeft.webp` (131,282) | `returned-left` | 11월 15일 18:45 비. 경비실 창턱에 기대 둔 장우산. 작업서의 「마른 빗물 자국」과 달리 바닥이 젖어 있는데, 그날 비가 와서 카드와는 맞는다. `returned-settle`(11월 22일)은 날씨가 정해지지 않아 붙이지 않았다. |
| E6-2 | `5cd75df84979928ac7cfee3f4b395370269b75090444feb317cd163dc51d12a6` | `returnedEmptySeat.webp` (125,388) | `returned-answer`(식당 판과 카페 판) | 11월 15일 20:45. 빈 의자와 물컵 하나, 밤 창. 젓가락·찻잔이 없는 것은 작업서대로다. 붉은 열매 꽃병과 레이스 받침이 소개팅 카페 그림(`lifeBlindDateMeet`)과 같아, 해원과 간 식당 판에서는 같은 카페처럼 보일 수 있다. |
| E7-2 | `bdc5971913060a0257e37f6fcc66f28f6c2d933a649bbe9ef1b0ba74fef90915` | `returnedParkAgain.webp` (157,972) | `returned-again` | 11월 26일 18:50 퇴근길. 비 그친 밤 공원 입구를 걷는 여성. 그날 날씨는 무작위라 비가 오는 판(약 14%)에서는 어긋난다. 글은 답장을 받는 순간이고 그림은 갈 곳(공원 입구)이다. |
| E8-1 | `51001a3d83be495759a7bbffd252ca7f9f909824714079124897605af27d081c` | `returnedKeyRain.webp` (127,392) | `returned-rain-ex-45` | 2042년 11월 14일 19:30 카페, 비 고정. 비 오는 창가 탁자 위 열쇠와 찻잔, 여성의 손. 소개팅 카페 그림과 같은 탁자·꽃병·책이 이어진다. |
| G1-1 | `ed4bdb13e1c72f5f225b5050c9451320fd84d5a39f8447fd0b68b60364b95a64` | `retireOfferMeeting.webp` (97,854) | `retire-offer-meeting` | 55세 3월 11일 15:00 사무실. 회의 탁자 위 신청서와 펜, 맞은편 담당자의 맞잡은 손. 창밖은 흐린 3월, 맨 가지다. |
| G2-1 → G2-2 | [두 번째 묶음](story-cards-second.md) | `retireOfferNight.webp` | `retire-offer-decide` | 3월 19일 21:00 집. 처음 붙인 G2-1은 창밖 잎이 무성해 3월과 어긋났다. 2026-12-25 창밖 맨 가지의 G2-2로 같은 파일을 바꿨다. |
| G3-1 | `e49ed386250fd036063c0617230eca92cd62f17173a19183545c461bd9757c66` | `retireOfferBox.webp` (103,260) | `retire-offer-last-day` | 4월 30일 17:30 사무실. 엘리베이터 앞에서 막내가 상자를 들어 준다(그림 속 손은 막내다). 창밖이 푸른 저녁빛이라 17:30보다 조금 늦어 보인다(작은 차이). |
| H1-1 | `6fd1bd4a584ac3e673bad2b53e4be6494cbf3fec8ecf6d90040348da700fd4cb` | `passbookBox.webp` (125,226) | `passbook-open` | 45세 10월 13일 19:10 집. 본가에서 가져온 상자 맨 위의 통장, 밤 창. 창밖 나무가 초록이어도 10월 중순이라 받아들였다. |
| I1-1 | `f76e649cd6fad44163ae2e9b17c394025d191faa9ca71cf6c123fc12bb811dda` | `proofRoomFeed.webp` (109,866) | `proof-room-look`(사기 방) | 5월 18일 20:30 집. 머그잔 옆 휴대폰에 빨간 수익 인증이 줄줄이 올라온다. 평범한 방 판의 글은 「한 종목은 파랗다」라 모두 빨간 그림과 맞지 않아, 그 변형은 예전 휴대폰 그림(`lifeMessages.jpg`)을 그대로 둔다. |
| K1-1 | `777ccdb77b43357d65fdf0ed6e4c35a26695f5787eca5a17d355aae25c03be2a` | `lunchBetPhones.webp` (148,034) | 점심 내기 제안·고르기 카드 | 12:10~13:00 점심 식당. 뚝배기 세 그릇 사이에 엎어 놓은 휴대폰 세 대, 세 사람의 손. 제안 글 한 판의 「줄을 서 있는데」는 식탁 장면과 조금 다르다. |

## 붙이지 않은 그림과 다시 받을 조건

| 원본 | 원본 SHA-256 | 대상 카드 | 붙이지 않은 이유 | 다시 받을 조건 |
|---|---|---|---|---|
| E9-1 | `818921773399b938df4073cee67739b5cb62f1bafdfccf8a039140fa193d5e36` | `returned-again-45` (11월 28일) | E8과 같은 창인데 나무가 여름처럼 무성한 초록이다. | -2로 다시 받아 붙였다([두 번째 묶음](story-cards-second.md)). |
| G2-1 | (위와 같음) | `retire-offer-decide` (3월 19일 21:00) | 창밖 잎이 3월과 어긋났다. | G2-2로 다시 받아 바꿨다([두 번째 묶음](story-cards-second.md)). |
| H1-1 | (위와 같음) | `passbook-parcel` (12월 2일) | 글은 「졸업 앨범 밑에」인데 그림은 통장이 앨범 위에 있고, 12월인데 초록 나무다. 지금 그림을 그대로 둔다. | 12월 초 저녁, 앨범 밑에 깔린 통장, 창밖 맨 가지. |
| H2-1 | `4fc2f85c52a58801f11815977e0391cbc931ead95bda35adfe2cef6c77309c05` | `passbook-drawer` (67세 3월 10일 14:30) | 창밖이 밝은 초록 잎이다(확대해 확인). | -2로 다시 받아 붙였다([두 번째 묶음](story-cards-second.md)). |
| I1-1 | (위와 같음) | `proof-room-notice` (5월 19일 08:10) | 아침 카드인데 그림은 밤 책상이다. | 5월 아침 출근 전 식탁이나 현관, I1과 같은 휴대폰. |
| I2-1 | `825e1f2844117bb107665e1e7503189fc68c7e3220afa29f73c4ebe0b1d207e1` | `proof-room-exit` (5월 26일 10:45 평일) | 평일 오전 사무실인데 그림은 어두운 밤 책상이다. 평범한 방 변형의 글은 「인증 사진이 올라온다」라 조용한 방 그림과도 맞지 않는다. | 다시 받아 I2-3을 붙였다([두 번째 묶음](story-cards-second.md)). |
| K2-1 | `1588bd0d5d6ac7b66626a833b61cff489a11180d0338a94b22a00fd1f24bcfdb` | 점심 내기 결과 카드 (20:00~23:00) | 불이 반쯤 꺼진 사무실 탕비실의 빈 종이컵인데, 카드는 대개 퇴근 뒤 집에서 뜬다(390 캡처에서 「20:04 집」). 두 시 순위 카드(사무실)와 결과 카드는 글이 메신저라 기존 휴대폰 그림(`lifeMessages.jpg`, `messages`)으로 바꿨다. 국밥집 그림(`gukbapTalk.jpg`)은 점심 내기에서 더 쓰지 않는다. | -2로 다시 받아 붙였다([두 번째 묶음](story-cards-second.md)). 두 시 순위 카드는 사무실 휴대폰(N2)이다. |

## 확인

- `npm run build:chapters` 뒤 실제 2.0 빌드에서 재생 검사가 카드를 열고, 캡처 직전에 [`expectCardArt`](../../../tests/lib/story-art.mjs)로 카드 그림이 맞는 파일로 다 그려졌는지 본다.
  - 390: `node tests/returned-story-play.mjs`(break·hold·cafe·left), `node tests/early-retirement-play.mjs`(exit·stay), `node tests/passbook-story-play.mjs`(sell·decline·drawer), `node tests/proof-room-story-play.mjs`(다섯 경로), `node tests/lunch-bet-play.mjs`(join·pass·cut)
  - 320: `STORY_WIDTH=320`으로 returned `left`, early-retirement `exit`, passbook `sell`, proof-room `scam-stay`, lunch-bet `join`
- 캡처: [돌아온 사람 390](../../screens/game-2.0/story-art/returned-390.jpg), [퇴직·통장·인증방·점심 내기 390](../../screens/game-2.0/story-art/others-390.jpg), [대표 320](../../screens/game-2.0/story-art/cards-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
