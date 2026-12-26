# 이야기 카드 그림 셋째 묶음 (다리 장면·희망퇴직·산책 5장과 출퇴근길 벤치 2장)

- 2026-12-26, OpenAI 내장 ImageGen(Codex 내장 이미지 생성)으로 이 프로젝트를 위해 생성했다. 앞서 넣은 같은 이야기의 카드 그림과 휴대폰 판(N1~N3)을 화풍·빛 기준으로 넣었고 외부 이미지와 상표는 쓰지 않았다. 별도 모델 버전은 도구에서 제공하지 않았다.
- 원본 PNG는 1881×836(walk-evening-2만 1882×836)이고 저장소에 넣지 않는다. 메인이 일곱 장을 보고 채택했다.
- 같은 날 첫 판은 채도·윤곽선이 강해 버리고 다시 그림: bench-day·bench-night·walk-evening은 쓰지 않고 -2를 붙였다.
- 짝: `bench-day-2`와 `bench-night-2`, `walk-day`와 `walk-evening-2`는 구도가 같고 빛만 다르다. 연 시각으로 한 장을 고른다(아래 「고르는 때」).
- 변환: 내용은 고치거나 덧그리지 않았다. sharp(libvips) `lanczos3`로 900×400에 맞춰(cover) 줄이고 알파를 뺀 뒤 WebP(품질 90, effort 6, smartSubsample)로 저장했다(`npm run art:v21`).
- 연결: 합쳐진 이야기는 키를 [`BundleCard['art']`](../../../src/data/lifeStoryBundle.ts), 파일을 [`art` 표](../../../src/ui/lifeStoryBundle.ts)에서 정한다. 산책 두 판은 [walkArt](../../../src/ui/walkArt.ts), 벤치 두 판은 [phoneArt](../../../src/ui/phoneArt.ts)가 고른다. 예전 판(life-v1·v2)의 카드 추첨·글·선택·기록은 바꾸지 않았고 그림만 바뀐다.

## 붙인 그림

| 원본 | 원본 SHA-256 | 파일 (바이트) | 붙인 카드 | 카드가 뜨는 때와 맞춰 본 것 |
|---|---|---|---|---|
| umbrella-sill | `ed2c2cefe7f89d72cce2eee23a8499b2cd8cb1df537815d185d900bb955be9fe` | `bridgeUmbrellaSill.webp` (125,722) | 다6 `bridge-umbrella` (35세 12-10 금 19:30~23:00 집) | 비 오는 밤 창턱에 기대 말리는 접은 우산과 손잡이의 이름표, 스탠드와 찻잔. 새 판에서 12-10은 비 날짜라 글 「비는 아직 온다」와 맞는다. 「두고 간 우산」의 `returnedUmbrellaLeft`는 그대로다. |
| pantry-rumor | `3661699f7e412e5cbdfac8338f97e45a68d2526a0c9a27881613edce729c89d5` | `retireOfferPantry.webp` (129,896) | 희망퇴직 E0 `retire-offer-rumor` (55세 02-26 15:40 사무실) | 탕비실 탁자의 김 오르는 종이컵 두 잔과 커피 스틱 상자, 열린 문 너머의 사무실. 사람은 없다. 후배 기록이 있는 판의 글은 장소를 말하지 않아 그 갈래만 사무실 휴대폰(`messages`)을 둔다. |
| notice-monitor | `9d2148bbe33583e7a300382bea7a9ab76db41ae598abe59686945f8b260eda34` | `retireOfferNoticeMonitor.webp` (118,988) | 희망퇴직 E1 `retire-offer-notice` (55세 03-04 14:00 사무실) | 블라인드 사이 오후 빛이 드는 책상, 직인 찍힌 공문이 띄워진 모니터, 탁상 달력과 사원증. 글자는 읽히지 않는다. |
| walk-day | `1b730f2c05fa185992d68c56e01793050641dcd4aeb0a13ab598a5eb52597b33` | `blindDateWalkDay.webp` (165,900) | 소개팅 「은퇴를 앞둔 산책」·「같이 동네 한 바퀴」, 마지막 카페 산책, 주말 산책(`weekend-walk`·`reunion-weekend`) | 낮빛의 한옥 골목, 벤치에 나란히 놓인 커피 두 잔. 이전 그림은 102×112 도트 `park`였다. |
| walk-evening-2 | `68222bb588cc4c2016d254485323f1d2cbd9f29dce827763aeb6efeb2f9ddbcc` | `blindDateWalkEvening.webp` (125,400) | 위와 같은 카드를 노을 끝 뒤에 연 때 | walk-day와 같은 구도. 가로등과 창에 불이 들어온 저녁 골목이다. |
| bench-day-2 | `78f3aca16430b30785c22185ddc2558b062717df2922497e724ac0f1c9545604` | `lifeMessagesWayDay.webp` (131,652) | 휴대폰 그림(`messages`) 카드를 출근길·퇴근길에 연 때, 해 뜬 뒤~노을 끝 전 | 가게 앞 벤치의 가죽 서류 가방과 대화 화면이 열린 휴대폰. 낮빛 골목이다. |
| bench-night-2 | `4ffb1d70144614d00ad2127cf7be0b7f42caeecc05cb41544cbcc6a23cfa5818` | `lifeMessagesWayNight.webp` (122,424) | 위와 같은 카드를 노을 끝 뒤·해 뜨기 전에 연 때 | bench-day-2와 같은 구도. 처마 전구가 켜진 밤 골목이다. |

## 고르는 때

- 산책: 해 뜬 뒤~노을 끝(`DUSK[season][1]`) 전이면 낮 판, 그 밖이면 저녁 판이다. 새 판 55세 「같이 동네 한 바퀴」는 회사에 다니는 판이 19시(마지막 월급날 무렵이라 겨울, 노을 끝 뒤)에 열려 저녁 판이고, 회사를 떠난 판은 9시라 낮 판이다([blindDateWindows](../../../src/engine/blindDateWindows.ts)). 카드를 연 때의 시각으로 한 번 고르고, 카드가 열린 동안 「산책 확인」으로 넘어가도 바뀌지 않는다([BlindDateCard](../../../src/ui/BlindDateCard.tsx)). 겨울 판은 따로 없다. 그림의 초록이 작은 화분과 나무 하나뿐이라 사계절 같은 판을 쓴다.
- 벤치: 휴대폰 판을 고르는 규칙([N1~N3 기록](n1-n3-phone.md))에서 자리가 출근길·퇴근길이면 집 식탁 대신 이 판을 쓴다. 낮빛과 밤의 경계도 같은 노을 끝이다.

## 확인

- `npx vitest run src/ui/walkArt.test.ts src/ui/phoneArt.test.ts src/ui/lifeCardArt.test.ts src/ui/blindDate.test.ts`: 경계 시각과 고르는 카드.
- `npm run build:chapters` 뒤 실제 2.0 빌드에서 재생 검사가 카드를 열고, 캡처 직전에 [`expectCardArt`](../../../tests/lib/story-art.mjs)로 카드 그림이 맞는 파일로 다 그려졌는지 본다.
  - `node tests/bridge-scenes-play.mjs`(umbrella-sill, 출퇴근길 낮 벤치 `offer35`·`housing45`, 노을 끝 뒤 퇴근길 밤 벤치 `housing45night`, 희망퇴직으로 나간 판의 05-03 9시 낮 산책 `exit55blind`), `node tests/early-retirement-play.mjs`(pantry-rumor·notice-monitor), `node tests/life-v3-evening-check.mjs`(회사에 다니는 판의 19시 저녁 산책 `walk`, 산책 전날 그만둔 판의 9시 낮 산책 `walk-left`)
  - 320은 `STORY_WIDTH=320`(저녁 검사는 `EVENING_WIDTH=320`)으로 같은 검사를 돌린다.
  - 나간 판 산책의 원래 글·낮 그림·나간 판 기록은 [earlyRetirement.test.ts](../../../src/ui/earlyRetirement.test.ts)도 엔진과 카드 글로 본다.
- 캡처는 위 검사의 실제 빌드 화면을 이어 붙였다. 셋째 묶음은 왼쪽부터 창턱 우산, 탕비실, 공고 모니터, 9시 낮 산책, 19시 저녁 산책이고, 출퇴근길 벤치는 출근길 낮, 봄 노을 끝(18:40) 전의 퇴근길 낮, 그 뒤의 퇴근길 밤이다.
- 캡처: [셋째 묶음 390](../../screens/game-2.0/story-art/third-390.jpg) · [320](../../screens/game-2.0/story-art/third-320.jpg), [출퇴근길 벤치 390](../../screens/game-2.0/story-art/phone-way-390.jpg) · [320](../../screens/game-2.0/story-art/phone-way-320.jpg), [검수 기록](../../../handoff/features/v2-1-art-1.md)
- 원화를 같은 이름으로 다시 받으면 `npm run art:v21 -- walk-day`처럼 다시 넣는다. 이 기록과 그림 출처 목록의 해시가 함께 바뀐다. 그 뒤 위 검사와 `npm run test:assets`를 다시 돌린다.
