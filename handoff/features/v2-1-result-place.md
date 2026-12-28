# 2.1 그 장소에서 결과 읽기

## 오프라인 후속 작업 (#320)

4b90da28에서 이어진 작업 폴더 기준이다. 아래의 2026-12-26 기록은 이전 상태다. 새 판의 생활·이야기·소개팅 선택에서 기존 확정 결과를 받아 시계 연출 뒤 실제 장소와 지출을 표시한다. 결과 화면은 저장 명령을 새로 만들지 않는다. 닫으면 읽는 시간을 빼고 원래 흐름에 복귀한다. 주식창 열기, 결산과 속보는 이때 이어진다.

- 기준은 [결과 시안 1안](../../docs/screens/game-2.0/result-at-place/design.md)이다. `src/ui/PlaceResult.tsx`가 `UiChrome.tsx`의 ActionButton과 `onboard.css`의 오프닝 자막을 사용한다. [그림과 원화 비교](v2-1-result-art.md)는 정적 파일 검수다.
- 실제 연결표는 `src/data/resultPlaces.ts`, 날씨·계절 선택은 `src/ui/placeScenes.ts`에 있다. 병원·식사·산책·결혼식·친구 집 방문 등 시간과 장소, 거절과 제자리 활동은 `src/data/resultPlaces.test.ts`에서 구분한다. 서버 재생은 `server/test/verifiedLifeCards.test.ts`에서 같은 선택의 시간과 금액, 중복 거절을 확인한다.
- 낮 시간표와 강수 제한은 무작위 야외 생활 카드에 적용한다. 고정 약속은 별도로 유지한다. 저녁·밤의 공원은 `skyAt`이 밤이면 placeParkNight(겨울 placeParkNightWinter, 비·눈 placeParkRainNight)를 쓴다.
- 생활 카드 장소 전수 판정(2026-12-28): fire-alarm:1이 집 책상 앞에서 나오던 결함을 복도로 고쳤다. 같은 판정으로 park-exercise:1, exercise-youngest:0·1, paper-plane:0, vending-two:0(공원), crossing-flag:1(건널목), library-card:1(도서관), flyer-face:1(반찬 가게), friend-grandkids:1(찻집), phone-face-down:0·1(카페)을 이었다. 새로 장소가 생긴 선택에는 `lifeCardsV3.ts`에 기존 관례대로 10·20·30분을 넣었다(v1·v2 카드는 그대로). 남긴 선택과 사유는 아래 「그림이 없는 장소」에 있다. `resultPlaces.test.ts`는 시간이 드는 생활 선택이 장소를 갖거나 그 자리 목록에 있는지, 장소로 옮기는 선택에 시간이 드는지, fire-alarm 두 선택이 복도인지 확인한다.
  - 결과 자막이 「내 투자 / 오늘 손익」 패널을 덮던 것은 2차 검수에서 결함으로 판정돼 고쳤다. `.place-result-copy`의 아래 끝을 `--phone-peek-height` + `--ui-gutter`로 두어 패널 위에 간격을 두고 놓는다(`life-choice.css`). 키보드로 왔을 때 결과 버튼의 공통 초점선은 무대 전체 크기인 버튼 가장자리에 그려져 자막에서는 안 보인다. 자막 상자 초점선(`--ui-focus`, `.px6` clip-path 때문에 안쪽 offset -3px)은 공통 스타일 `src/ui/console-ui.css`의 `.place-result:focus-visible .px6`로 만들어 확인했지만 보류했다. 커밋 검사는 설치된 정책판의 공통 목록을 쓰는데, 그 목록과 main에는 이 브랜치에서 넣은 `PlaceResult` 등록(b8d391c7)이 없어 `place-result`를 공통 부품이 아닌 덮어쓰기 대상으로 본다. 등록이 main에 들어간 뒤 `out/handover/place-result-focus.patch`를 적용하고 `LIFE_FOCUS_CAP=1`로 검사한다. `life-cards-v3-check`의 age45-out·age45-amount·age45-short·age45-no-panel·age45-keyboard가 390·320에서 패널·HUD와의 간격과 초점을 잰다.
  - 남은 확인: vending-two:0 공원 그림에는 자판기가 없다. exercise-youngest:1 결과 글에 "다음 날"이 있다. phone-face-down은 out 카드라 22시에 고르면 22:20이 되므로 막차·결산 경계를 실제 판에서 봐야 한다.
- 새 장소 연결(2026-12-28, 이슈 #320): 미용실·안경점·치과·정비소·파출소·돌잔치·전골집·국숫집·마라탕집·마트·빵집·지하철·역 앞(낮)·공연장 그림을 들여 결과 문장이 그 장소 안의 말인 선택에 이었다(아래 연결표). 새로 장소가 생긴 선택에 10·20·30분을 넣고, 가게·돌잔치·공연 카드 5종(silver-hair, car-inspection, lost-wallet, first-birthday-party, kid-twenty-one)을 `lifeCardTimes.ts`에 넣어 재직 판 근무 중에는 뜨지 않게 했다. `placeSceneFor`는 도착 시각을 받아 공원·역 앞의 낮과 밤을 `skyAt`으로 가른다. placeStationDay는 맑은 낮에 쓰고(겨울 달은 placeStationDayWinter), 흐림·비·눈 오는 낮은 placeExit 판으로 대신한다.
- [검수 전 목록](v2-1-pending-checks.md)에 실제 두 폭, 느린 그림, 저장 복구, 결과와 결산 전환 절차를 남겼다.

## 이전 인수인계

브랜치 `codex/v2.1-result-place` · 기준 커밋 `5c7b791a` · [작업서](../../docs/game-2.0/revamp/9-result-at-place.md) · [화면 시안](../../docs/screens/game-2.0/result-at-place/design.md) · [장소 그림 기록](../../docs/art/v2-1/place-scenes.md)

상태: 중간 마무리(2026-12-26). 장소 그림 30장과 고르는 함수는 `codex/v2.1`에 합쳤지만 화면에는 아직 연결하지 않았다. **`codex/v2.1`의 새 판은 임시로 1안(고르면 같은 창이 결과 문장과 「확인」으로 바뀜, `cdfeadc4`)으로 동작한다.** 최종 방식이 아니므로 아래 결과 화면을 만들 때 걷어 낸다. 걷어 내는 변경은 로컬 브랜치 `codex/v2.1-result-place`의 미완성 커밋 `8116961d`에 있고, 없으면 `cdfeadc4`가 바꾼 부분을 되돌리면 된다. 아래 표의 「걷어 냈다」는 그 커밋을 말한다. 모든 변경은 life-v3 새 판에만 적용한다. v1·v2 판의 시세·기사·카드·글은 바꾸지 않는다.

## 할 일별 상태

| 번호 | 할 일 | 상태 | 남은 것 |
|---|---|---|---|
| 1 | 결과 흐름 교체 | 하는 중 | 1안은 걷어 냈다(`App.tsx`, `LifeCard.tsx`, `BlindDateCard.tsx`, 검사 3개). 읽는 동안 시계를 멈추는 `skipReadingTime`(`src/ui/clockPause.ts`)도 준비했다. 새 결과 화면은 시작하지 않았다. |
| 2 | 장소 그림 30장 들이기와 날씨·계절별 고르기 | 끝남 | `src/assets/redesign/scenes/place*.png`, `placeSceneFor`·`placeSceneName`(`src/ui/placeScenes.ts`)을 넣었다. 디코딩을 기다리는 부분은 1번 화면을 만들 때 함께 넣는다. |
| 3 | 선택과 장소를 데이터로 잇기 | 하는 중 | 틀만 있다(`src/data/resultPlaces.ts`의 `PLACE_SCENES`, `lifeChoiceResultPlace`). `LIFE_RESULT_PLACES`가 비어 있어서 연결된 선택은 0개다. 아래 연결안을 넣는다. |
| 4 | 식사·만남·방문 선택에 시간 넣기 | 시작 전 | 아래 보강안이 있다. |
| 5 | 비 오는 날과 해가 진 뒤에 바깥 카드 막기 | 시작 전 | v3 추첨만 고친다. |
| 6 | 재발 방지 검사와 브라우저 검사 고치기 | 시작 전 | 1안을 확인하던 검사 부분만 지웠다. |
| 7 | 문서 | 하는 중 | 이 문서와 그림 기록만 썼다. `docs/screens/game-2.0/result-at-place/` 시안 문서와 v2-1-art-1.md 캡처는 화면을 연결한 뒤 갱신한다. |

## 생활 카드 연결안 (3번)

선택 키는 `카드 id:선택 번호`다. 결과 문장이 그 장소 안의 말인 선택만 잇는다.

| 장소 이름 | 그림 | 선택 |
|---|---|---|
| 헬스장 | placeGym | gym-text:0, gym-pass:0 |
| 병원 | placeClinic | first-checkup:0, checkup-two-stars:0 |
| 정형외과 | placeClinic | knee-stairs:0 |
| 공원 | placePark | park-exercise:0, paper-plane:1, weekday-lunch:1 |
| 공원 정자 | placePark | janggi-coffee:0, janggi-coffee:1 |
| 식당 | placeDiner | weekday-lunch:0 |
| 건널목 | placeCrossing | crossing-flag:0 |
| 3번 출구 | placeExit | exit-three:0, exit-three:1 |
| 벚나무 길 | placeBlossom | spring-one-tree:0 |
| 도서관 | placeLibrary | library-card:0 |
| 주민센터 강당 | placeContest | song-contest:0, song-contest:1 |
| 반찬 가게 | placeDiner | flyer-face:0 |
| 상가 2층 | placePromo | free-tissue:0 |
| 세탁소 | placeLaundry | laundry-coat:0 |
| 헌혈 버스 | placeBloodBus | blood-donation:0 |
| 집 앞 복도 | placeHallway | doorstep-cat:0, doorstep-cat:1 |
| 복도 | placeHallway | fire-alarm:0 |
| 친구 이삿집 | placeMoving | friend-moving:0 |
| 빈소 | placeFuneral | obituary-text:0 |
| 미용실 | placeHairSalon | hair-dye:0·1, dye-cycle:0·1, silver-hair:0·1 |
| 안경점 | placeOptician | font-max:0 |
| 치과 | placeDentist | molar-crack:0·1 |
| 정비소 | placeCarInspection | car-inspection:0·1 |
| 파출소 | placePoliceBox | lost-wallet:0·1 |
| 돌잔치 | placeBirthdayHall | first-birthday-party:0·1 |
| 전골집 | placeHotpotDiner | two-servings:0 |
| 국숫집 | placeNoodleStall | two-servings:1, young-man:0 |
| 마라탕집 | placeMalaDiner | retro-menu:0 |
| 마트 | placeMart | short-two-thousand:0·1, basil-pot:1 |
| 빵집 | placeBakery | christmas-cake:0 |
| 지하철 | placeSubway | seat-offer:0·1 |
| 역 앞 | placeStationDay | job-blank:0·1 |
| 공연장 | placeSmallStage | kid-twenty-one:0 |
| 예식장 | placeWedding | kid-wedding:0, kid-wedding:1 |
| 카페 | placeCafe | cafe-regular:0, cafe-regular:1 |

## 이야기 연결안 (3번)

| 장소 이름 | 그림 | 선택 |
|---|---|---|
| 식당 | placeRestaurant | dinner-later:meet, returned-confess:break |
| 주주총회장 | placeMeeting | shareholder-meeting:attend |
| 공원 | placePark | returned-again:go, neighbor-meeting:meet |
| 카페 | placeCafe | returned-rain-ex-45:hold·let, returned-again-45:go, 소개팅의 tea·reunion·closing-visit:true |
| 고깃집 | placeRestaurant | three-days-call2-*의 again·unsure |
| 병원 | placeClinic | family-hospital-visit:accompany |

## 그림이 없는 장소

예전 표의 friend-cast:0(친구 집), friend-grandkids:0(찻집), returned-rain-ex·returned-rain-partner(비 오는 공원 입구·버스 정류장), three-days-clothes2의 honest·smile(역 앞)은 새 그림으로 이었다. life-v3 생활 카드 전수 판정(2026-12-28)에서 남긴 선택은 아래와 같다. 집이나 회사로 대신하지 않는다(사용자 결정, 2026-12-26).

| 사유 | 선택 |
|---|---|
| 맞는 그림이 없다: 식당 | reading-glasses |
| 맞는 그림이 없다: 가게 | tasting-robot |
| 맞는 그림이 없다: 길·역 | wave-stranger, photo-booth, leaf-robot, driverless-bus, vending-two:1, senior-gate |
| 들르지 않거나 다른 곳에서 끝난다 | basil-pot:0(집 창가), christmas-cake:1(편의점), font-max:1, young-man:1, retro-menu:1 |
| 맞는 그림이 없다: 집 앞 | gym-pass:1 |
| 억지로 잇지 않는다 | free-tissue:1 |
| 지금 장면이 글과 맞다 | spring-one-tree:1, blood-donation:1, fish-bread, laundry-coat:1, friend-cast:1, laptop-coffee(집 책상) |
| 문자·전화·송금으로 그 자리에서 끝난다 | wrong-chat, housewarming-sent:1, father-new-phone:1, father-emoji:0, travel-fund, kid-eleven:1, travel-photo, father-center:0, father-pingpong, alumni-room·alumni-fee·alumni-hike, alumni-talk:1, obituary-text:1, old-loan, garden-plot, garden-stranger, own-voice-call:0, anniversary-alert, kid-twenty-one:1, gym-text:1, friend-moving:1, guitar-f-chord, knee-stairs:1, wrist-band:1 |

## 시간 보강안 (4번)

- v3 전용 카드 정의(`src/data/lifeCardsV3.ts`)에 `minutes`를 넣는다. 클라이언트는 `src/ui/game.ts` 743줄 근처, 서버 재생은 `server/src/verifiedLife.ts` 288줄 근처에서 같은 정의를 읽는다. 둘 다 같은 값을 쓰는지 서버 검사로 확인한다.
- 넣을 값: gym-pass:0은 20분, weekday-lunch:0·1은 40분, cafe-regular:0·1은 20분, kid-wedding:0·1은 120분.
- kid-wedding은 낮에만 뜨도록 `src/data/lifeCardTimes.ts`에 항목을 더한다.
- v1·v2의 기존 wedding 카드에는 넣지 않는다.

## 이어서 만들 결과 화면 (1번 설계)

1. `App.tsx`의 선택 연출에 결과를 넘긴다. `showReceipt(result, completion?, shown?)`의 `shown`은 `type PlaceResultShown = { text: string; dest?: { scene: string; label: string }; openInvestment?: boolean }`이다. 저장은 지금처럼 고른 순간 한 번만 한다.
2. `clock` 단계가 끝났을 때 결과가 있으면 덮개를 걷지 않는다. `preparePixelDesign`(`src/ui/sceneRedesign.ts`)으로 장소 그림의 디코딩을 기다리되 상한은 1초로 두고, 그 뒤 `result` 단계로 넘어간다. 결과가 없으면 지금처럼 바로 넘어간다.
3. 장면 frame에서 진행률이 0.8 이상이면 `dest.scene`을 그리고, 시계 옆 장소 글은 `${날짜} · ${label}`로 바꾼다. `SceneCanvas`는 framePhase가 `result`일 때 loop를 바로 한 번 돈다.
4. 결과를 읽는 동안 `resultShowing` ref를 켜고 시계를 멈춘다. 닫을 때는 `skipReadingTime`을 부르고, `setChoice(null)`을 한 뒤 `openInvestment`가 있으면 주식창을 연다. 결산과 속보는 기존 effect가 결과 다음에 연다.
5. 부품은 `src/ui/PlaceResult.tsx`에 새로 만들고 공통 목록(`scripts/policy/ui-registry.mjs`)과 행동 목록(`docs/design-system/actions.json`)에 등록한다. 시안(`docs/screens/game-2.0/result-at-place/design.md`)대로 화면 전체를 ActionButton bare로 감싼다. 자막은 `.opening .cap.px6`을 쓰고 글자는 22/28px #fffaea, 바탕은 남색 86%다. 아래 화살표는 chevron-down이고, 나타날 때 280ms, 닫힐 때 180ms가 걸린다. CSS는 `life-choice.css`에 둔다.
6. v3에서 그 자리의 일과 시간이 들지 않는 일도 같은 모양으로 지금 장면 위에 보인다. 대상은 `takeOvertime`, 주말 재일정, `storyResult`의 GuideNote다. 결과를 숨기는 이야기 카드는 그대로 둔다.
7. 이어서 3·4·5번을 하고, 6번 검사(장소 연결 누락, 시간 누락, 비·밤 바깥 카드, 결과 뒤 결산 순서)를 만든다. 브라우저 검사 `tests/life-cards-v3-check.mjs`, `tests/bridge-scenes-play.mjs`, `tests/early-retirement-play.mjs`에 새 결과 화면을 닫는 단계를 더한다.

## 그림에 남은 문제

- 공원 그림(placePark 계열)의 먼 탑은 기존 사무실 그림의 창밖 풍경과 같은 요소라 그대로 둔다(메인 결정).
- 들인 그림의 위아래가 1px쯤 잘린다.
- 비나 눈이 오는 날에도 흐림 판을 쓴다. 비·눈 판 그림은 없다.

## 검사

돌린 것(2026-12-26, 이 브랜치 작업 트리):

- `npx tsc --noEmit` 통과
- `npx vitest run` 전체 통과(파일 147개, 검사 1874개)
- `npm run test:assets` 통과(12개)
- `node --check tests/life-cards-v3-check.mjs` 통과

안 돌린 것:

- 브라우저 검사 `tests/life-cards-v3-check.mjs`, `tests/bridge-scenes-play.mjs`, `tests/early-retirement-play.mjs`. 1안 확인 부분을 지웠지만 실제 빌드로 돌리지 않았다.
- `npm run build`와 크롬 캡처. 화면을 바꾸지 않았다.
- 서버 검사. 서버 코드를 바꾸지 않았다.
