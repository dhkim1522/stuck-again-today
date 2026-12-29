# 상한가 날 장면

## 목표와 범위

보유 종목이 상한가를 간 날(`upperDay`)은 이 게임에서 가장 짜릿한 날인데 화면은 평소와 같다. 퇴근길과 집에서 그날이 한눈에 다르게 보이게 한다. 이번 단계는 제품에 넣기 전 사용자가 고를 비교 시안까지다. 제품 코드(`src`)와 제품 그림은 바꾸지 않았다.

## 지금의 동작

- 퇴근길: [장면 목록](../../src/data/scenes.ts)에는 `specialLimitUp`(18:00~19:00, 봄·여름·가을)과 `specialLimitUpWinter`가 있지만 [원화 연결](../../src/ui/sceneRedesign.ts)이 `specialLimitUp`을 평소 맑은 밤 골목(`nightClear`)으로 돌린다. 옛 원화 `src/assets/redesign/scenes/specialLimitUp.png`는 3인칭 뒷모습이라 번들에서 빠져 있다.
- 집: `upperDay`에 집 장면 줄이 없어 평소 밤의 방(`homeNight`)이 나온다. [특별한 때](../../src/ui/moments.ts)는 `upperDay`가 `bigWin`보다 먼저라, 하루 +7% 이상인 날에 나오는 `specialJackpot`(치킨 시킨 밤)도 상한가 날에는 나오지 않는다.

## 지킨 결정

- 2026-11-19 사용자 확정(커밋 cfcc022): 폰은 월급날과 크게 물린 날에만 나온다. 상한가 장면은 폰 화면 없이 1인칭 눈앞의 소품과 풍경으로 기쁨을 보여 준다. 옛 코드 시안(`docs/pixel/scene-special.js`의 `specialLimitUp`)은 한 손에 상한가 폰을 들고 있어 이 결정과 맞지 않는다. 치켜든 주먹만 참고했다.
- 앱 심사를 고려해 술을 강조하지 않고 노출이 없다.
- 제품에 넣는 새 장면은 ImageGen 원화로 만든다([제작 기록 기준](../../docs/art/README.md)). 이번 퇴근길 두 안은 도트 엔진으로 그린 구도 시안이고 그림 안에 「시안」 딱지를 넣었다.

## 비교 시안

[비교 이미지](../../docs/screens/game-2.0/upper-limit-day/comparison.png) · [퇴근길 현재](../../docs/screens/game-2.0/upper-limit-day/commute-current.png) · [1안](../../docs/screens/game-2.0/upper-limit-day/commute-option-1.png) · [2안](../../docs/screens/game-2.0/upper-limit-day/commute-option-2.png) · [집 현재](../../docs/screens/game-2.0/upper-limit-day/home-current.png) · [집 추천](../../docs/screens/game-2.0/upper-limit-day/home-proposed.png)

| 안 | 내용 | 판단 |
|---|---|---|
| 퇴근길 1안 만세 | 골목에서 고개를 젖혀 올려다본 밤하늘. 아래 양쪽에서 올라온 두 팔이 주먹을 치켜들고 그 사이에 보름달이 뜬다. | 추천. 평소 퇴근길과 실루엣이 완전히 달라 한눈에 기쁜 날로 읽힌다. 집의 치킨 그림과 겹치지 않아 퇴근길에서 터지고 집에서 누리는 순서가 된다. |
| 퇴근길 2안 치킨 봉지 | 평소와 같은 눈높이 골목. 치킨집 앞에서 방금 산 봉지를 눈앞에 들어 올린다. | 집 그림의 치킨 상자와 소품이 이어진다. 기쁨은 조용하고 골목 구도가 현재 그림과 비슷하다. 집 그림 딱지가 「치킨 시킨 밤」이라 포장과 배달이 어긋난다. |
| 집 추천 | 이미 있는 `specialJackpot` 원화(책상 위 치킨 상자)를 상한가 날 집에도 쓴다. 새 그림 없음. | 추천. 다만 그림에 맥주잔이 치킨 옆에 크게 있다. 지금도 +7% 날에 나오는 그림이지만 술을 줄이려면 원화를 고쳐야 한다(아래 남은 일). |

캡처 조건은 다섯 장이 같다. 1장 시장의 2026-07-17(금), 여름 맑음, 전날 산 종목이 상한가로 마감, 내 투자 7,056,400원, 오늘 손익 +13.9%, 퇴근길 18:24와 집 21:14, 390×844.

## 만든 방법과 다시 뽑기

- 화면은 실제 2.0 빌드다. [캡처 스크립트](../../docs/screens/game-2.0/upper-limit-day/capture.mjs)가 `out/chapters`를 띄우고 엔진으로 만든 기록을 저장소에 넣어 이어하기로 들어간다. 상단·하단과 버튼은 게임이 그대로 그린 것이고, 장면 원화 요청 하나만 다른 그림으로 응답했다(퇴근길은 `nightClear` 자리에 시안, 집은 `homeNight` 자리에 `specialJackpot.png`).
- 구도 시안 코드는 [mock 폴더](../../docs/screens/game-2.0/upper-limit-day/mock/upper-limit-mock.js)에 있다. `src/ui/pixel.ts`가 `docs/pixel`의 `scene-*.js`를 모두 게임에 싣기 때문에 일부러 `docs/pixel` 밖에 두었다. 그쪽으로 옮기지 않는다.
- 순서: `npm run build:chapters` → `node docs/screens/game-2.0/upper-limit-day/mock/render.cjs` → `node docs/screens/game-2.0/upper-limit-day/capture.mjs` → `node docs/screens/game-2.0/upper-limit-day/compare.mjs`. 캡처 스크립트는 띄운 서버와 크롬을 스스로 닫는다.

## 다음에 할 일

1. 사용자가 퇴근길 안과 집 안을 고른다. 메인이 비교 이미지를 보여 주고 확인받는다.
2. 고른 퇴근길 안을 ImageGen 원화로 만든다. [요청문 초안](../../docs/screens/game-2.0/upper-limit-day/image-prompt.md). `docs/art/`에 출처 문서를 쓰고 `tests/fixtures/art/provenance.json`에 등록한 뒤 `npm run test:assets`를 돌린다.
3. 개발: `sceneRedesign.ts`에서 `specialLimitUp.png` 제외와 `nightClear` 연결을 새 원화로 바꾼다. `scenes.ts`에 `upperDay`의 집 줄(겨울 포함)을 더해 `specialJackpot` 원화를 쓴다. 그림 딱지 문구(`card`, `cardCap`)는 그때 정한다.
4. 정할 것: 겨울 퇴근길은 색 덧입힘만으로 갈지(주황 후드 소매가 겨울 옷과 다르다), `specialJackpot` 원화의 맥주잔을 탄산음료 컵 등으로 바꿀지.
5. 반영 뒤 실제 빌드에서 퇴근길·집을 두 화면 폭으로 다시 캡처하고 독립 검수를 받는다.

## 검수 상태

- 확인함: 다섯 장 캡처와 비교 이미지를 직접 열어 보았다. 다섯 장 모두 같은 날·자산·손익이고 화면 시계가 18:24, 21:14다. 원화 교체 요청이 실제로 일어난 것을 스크립트가 확인한다.
- 확인하지 않음: 320 폭, 겨울·비 오는 날의 색 덧입힘, 실제 `scenes.ts` 연결 뒤의 그림 딱지, 원화 품질(원화는 아직 없다).
