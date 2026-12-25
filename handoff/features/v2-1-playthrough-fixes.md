# 2.1 연속 플레이에서 찾은 어긋남 고치기

브랜치 `codex/v2.1-playthrough-fixes` (시작 `7b15eaf5`, 정책 기준 `origin/main 5c7b791`). 연속 플레이 도구([v2-1-playthrough.md](v2-1-playthrough.md))로 29~67세를 이어 플레이하며 찾은 후보 가운데 메인이 고치기로 정한 것을 고쳤다.

목표: 계속 플레이하는 사람이 「앞뒤가 안 맞는다」, 「갑자기 튀어나왔다」고 느끼지 않게 한다.

## 확정된 결정

- 새 규칙은 **새로 시작한 life-v3 판에만** 적용한다(`isNewStoryMarket(calendar)`). life-v1·v2의 시세·기사·카드 추첨과 진행 중인 저장은 그대로다. `npx tsx src/tools/market-fingerprint.ts check`가 「저장된 life-v1·life-v2·life-v3 지문이 모두 같다」를 낸다.
- 고치지 않음: 후보 1·2(각본대로). 후보 12·15는 독립 검수 결과를 기다린다.
- 새 버튼·창·설명 문구는 만들지 않았다.

## 항목별 결과

| 항목 | 커밋 | 플레이어가 느끼는 변화 | 시험 |
|---|---|---|---|
| 1 밤 이야기 카드에서 멈추는 잠자기 (후보 3·4·13) | `21128dbb` | 결산 뒤 잠자기를 눌러도 그날 밤 이야기 카드(21:00 「벌써 올라온 매물」 등)를 건너뛰지 않는다. 카드 시각까지만 가서 카드를 열고, 닫고 다시 누르면 아침이다. 회사 월말 이야기는 장이 닫힌 15:30부터 열린다(전에는 07:01 집) | `src/engine/nightStoryStop.test.ts`, `src/ui/nightStory.test.ts`, `server/test/verifiedLifeNightStory.test.ts` |
| 2 생활 카드 시각 창 (후보 5) | `7677f128`, `2f3a1aab`, `8c4ba956` | 「퇴근길 지하철」, 「마트 계산대 옆」처럼 장소·때를 말하는 생활 카드가 근무 중에 뜨지 않는다 | `src/engine/account/lifeCardTime.test.ts`, `src/engine/account/lifeCardStoryGap.test.ts`, `server/test/verifiedLifeCardGap.test.ts` |
| 3 직장 없는 판의 「빈 계좌의 아침」 | `5464d6b6` | 일하지 않는 사람에게 출근 알람 문장이 나오지 않는다 | `src/engine/earlyRetirement.test.ts` |
| 4 이직 면접 연락 | `52749e99` | 면접 연락은 하루에 한 곳만 온다. 한 제안을 수락하면 다른 지원은 거둔다(`withdrawn`) | `src/engine/employment.test.ts`, `src/engine/chapterProgress.test.ts` |
| 5 시계 옆 장소 이름 | `41f9114c` | 긴 회사 이름이 중간에서 잘리지 않는다 | `src/ui/hudPlace.test.ts` |
| 6 결산 손익률 | `ac4cc2e1` | 전날 총자산이 0 이하이면 의미 없는 손익률을 숨긴다 | `src/ui/settlementDinner.test.ts` |
| 7 「앞으로도 만날까요」 답장 기한 | `481263d9` | 받은 지 15일이 지나면 답장을 미룬 문장, 42일이 지나면 닫힌다 | `src/ui/blindDate.test.ts` |
| 8 재생 기록의 도착 컷 | `15632890` | (도구) 도착 컷의 아침 방 장면을 `scene:<장면 이름>`으로 적어 그림이 없다고 오인하지 않는다. 후보 14는 이 오인이었다 | 재생으로 확인 |
| 9 반복 문구 | 고치지 않음 | 아래 「남은 문제」에 기록 | |

### 1. 밤 이야기 카드에서 멈추는 잠자기

- 판정: [dailyStop.ts](../../src/engine/dailyStop.ts) `nightStoryStop`. 결산(20:00) 뒤, 그날 마감 전에 열릴 **이야기 카드**만 본다. 속보·생활 카드는 보지 않는다. 실제로 열리지 않을 판(조건이 맞지 않음, 이미 답함, 기존 판)에서는 멈추지 않는다.
- 클라이언트: [game.ts](../../src/ui/game.ts) `goToNightStory`가 잠자기 입력에 `nightStory: true`를 붙여 카드 시각까지 시계를 옮긴다. `goToSleep`은 밤 카드가 남아 있으면 아침으로 가지 않아, 금요일 주말 선택(blindDate·lifeStoryBundle)을 포함한 모든 잠자기 경로가 먼저 카드를 연다. [App.tsx](../../src/ui/App.tsx) `sleepNow`는 주말 선택보다 먼저 `goToNightStory`를 부른다. 카드가 시계에서 열리므로 잠자는 연출은 없다.
- 서버: [verifiedLife.ts](../../server/src/verifiedLife.ts) 잠자기 입력의 `nightStory` 표시를 받아 같은 `nightStoryStop`으로 같은 시각까지 재생한다. 남은 카드가 없으면 거절한다. 표시 없는 잠자기는 예전처럼 아침으로 간다(예전 클라이언트 호환).
- 대리운전(30분, 23:00 마감)은 운전을 마친 뒤 카드 창이 남아 있으면 카드가 열린다. 부업 중이거나 부업 장면이 남아 있으면 멈추지 않는다.
- 회사 월말 이야기([careerStory.ts](../../src/engine/careerStory.ts), [careerSchedule.ts](../../src/data/careerSchedule.ts) `workMinute`)는 새 판에서 15:30부터 연다. 기존 판은 07:00 그대로다.
- 「새벽 다섯 시의 상자」(threeDays.ts W1)는 일을 마친 07:00 물류센터에서 여는 설계라 그대로 둔다. 시계가 07:00 전을 보이지 않는다.

밤에 열리는 새 판 이야기 카드(20:00 이후):

| 나이 | 카드 | 시각 |
|---|---|---|
| 29 | 「새벽종 인증 1관」(인증방에 들어간 판) | 05-18 20:30 |
| 35 | 「밤 열 시의 메시지」(returned-contact) | 11-08 22:10, 다음 날 20:30까지 |
| 35 | 「해원과의 통화」·「밤의 통화」(returned-tell) | 11-09 21:00 |
| 35·45 | 「벌써 올라온 매물」·응모 뒤 카드(limited-draw resale·after) | 21:00 |
| 35·45·55 | 「면접 날의 문자」 등 바닥에서 사흘 셋째 날(three-days clothes) | 21:00 |
| 45 | 「그 사람의 메시지」(returned-contact-45) | 11-10 22:10 |
| 45 | 「아버지의 전화」(passbook) | 12-05 20:10 |
| 55 | 「마감 전날 밤」(retire-offer-decide) | 03-19 21:00 |

### 2. 생활 카드 시각 창

- 표: [lifeCardTimes.ts](../../src/data/lifeCardTimes.ts), 판정: [lifeCardTime.ts](../../src/engine/account/lifeCardTime.ts), 추첨: [lifeCardsV3Draw.ts](../../src/engine/account/lifeCardsV3Draw.ts).
- 뽑힌 시각에 맞지 않는 카드는 그날 남은 후보 시각(12:20, 18:20, 19:20, [money.ts](../../src/data/money.ts) `CHAPTER_LIFE_CARD_MINUTES`) 가운데 맞는 첫 시각으로 옮긴다. 맞는 시각이 없으면 그날은 다른 카드를 뽑는다. 모든 후보 시각은 결산 전이다.
- 시각 창이 없는 카드(문자·고지서·입금처럼 어디서 받아도 되는 소식)는 언제나 뜬다.

| 때 | 재직 | 무직 |
|---|---|---|
| 회사 | 08:00~18:00 | 없음 |
| 점심 | 12:00~13:00 | 11:30~14:00 |
| 출퇴근길 | 07:30~08:00, 18:00~19:00 | 09:00~22:00 |
| 집 | 07:00~07:30, 19:00~26:00 | 07:00~26:00 |
| 밖 | 07:30~08:00, 12:00~13:00, 18:00~22:00 | 09:00~22:00 |
| 밖에서 끼니 | 12:00~13:00, 18:00~21:00 | 11:30~14:00, 18:00~21:00 |
| 저녁 약속 | 18:00~21:00 | 17:00~21:00 |
| 무직 늦은 점심 | 없음 | 13:00~14:00 |

| 카드 | 때 | 근거 |
|---|---|---|
| `meetup` | 저녁 약속 | "금요일 저녁, 고깃집". 「나간다」를 고르면 바로 90분을 쓴다 |
| `tip` | 회사 | "동료가 종목을 찍어 줬다". 회사에서 듣는다 |
| `phone` | 출퇴근길 | "퇴근길 지하철에서 졸다가". 저녁 후보 시각(18:20)이 퇴근길이다 |
| `kickboard` | 밖 | 공유 킥보드를 타다 넘어졌다. 근무 중에는 타지 않는다 |
| `chicken` | 집 | "치킨을 시켰다". 집에서 시켜 먹는다 |
| `beef` | 밖에서 끼니 | "소고기를 사 먹었다". 밖에서 먹는 끼니 |
| `umbrella` | 밖 | "지금 손에는 없다". 비 오는 길에서 산다 |
| `boss-birthday` | 회사 | "팀에서 선물 값을 모은다". 사무실의 봉투 |
| `dinner-canceled` | 회사 | 회식 취소는 회사에서 듣는다 |
| `empty-kimchi-box` | 집 | "싱크대 밑에서 다섯 개가 나왔다" |
| `gym-pass` | 밖 | "집 앞 헬스장"을 지나며 본다. "지나간다"를 고른다 |
| `landlord-boiler` | 집 | 집 보일러가 멈춘 것을 집에서 안다 |
| `laundromat-sock` | 밖 | 빨래방 건조기 앞 |
| `snow-slip-young` | 밖 | "골목에서 크게 미끄러졌다" |
| `cafe-regular` | 밖 | 단골 카페 계산대 앞 |
| `basil-pot` | 밖 | "마트 계산대 옆" |
| `basil-after` | 집 | 집에서 키운 바질을 본다 |
| `laptop-coffee` | 집 | 내 노트북에 커피를 쏟는다. 회사 자리가 아니다 |
| `gray-hair` | 집 | "거울 앞에서" |
| `robot-delivery` | 집 | 배달 로봇이 집 1층에 와 있다 |
| `new-hire-mistake` | 회사 | 신입의 전 직원 메일 |
| `new-hire-thanks` | 회사 | "책상에 비타민 음료가 놓여 있다" |
| `new-hire-cat` | 회사 | "사내 게시판 인기 글" |
| `envelope-round` | 회사 | "사내 게시판에 경조사 알림" |
| `hair-dye` | 밖 | "미용실에서 염색을 권한다" |
| `reading-glasses` | 밖에서 끼니 | "식당 메뉴판" |
| `auto-taxi` | 밖 | 비가 와서 택시를 불렀다. 근무 중에는 타지 않는다 |
| `washer-broke` | 집 | 집 세탁기와 기사님 |
| `used-washer-walks` | 집 | 세탁기가 "문 앞까지 왔다" |
| `new-washer-song` | 집 | 빨래 끝날 때마다 노래하는 세탁기 |
| `guitar-flyer` | 집 | "우편함에 기타 교실 전단" |
| `acronym-meeting` | 회사 | "신입이 회의에서" |
| `molar-crack` | 집 | "오징어를 씹다가". 집에서 먹는 주전부리 |
| `implant-done` | 밖 | "치과를 나와서" |
| `house-robot-trial` | 집 | 집에 온 전단 |
| `robot-fridge` | 집 | "냉장고에 물과 로봇의 쪽지만" |
| `seat-offer` | 출퇴근길 | "지하철에서 학생이 일어나" |
| `snow-slip-old` | 밖 | "골목에서 미끄러졌다" |
| `potato-box` | 집 | 집에 온 감자 상자 |
| `center-timetable` | 집 | "우편함에 복지관 안내문" |
| `senior-gate` | 출퇴근길 | "개찰구에서" |
| `pill-box` | 집 | 요일 약통을 집에서 채운다 |
| `park-exercise` | 밖 | 공원의 체조 모임 |
| `exercise-youngest` | 밖 | 체조 모임에서 듣는다 |
| `driverless-bus` | 밖 | 마을버스로 뛰어간다 |
| `fridge-quiet` | 집 | 집 냉장고 |
| `fridge-still-runs` | 집 | 집 냉장고 |
| `talking-fridge` | 집 | 집 냉장고 |
| `old-phone` | 집 | "짐 상자에서" |
| `friend-grandkids` | 밖 | 친구가 마주 앉아 사진을 넘겨 보여 준다 |
| `tv-volume` | 집 | 집 텔레비전 |
| `weekday-lunch` | 무직 늦은 점심 | "평일 낮 한 시 반에 점심을". 일하지 않는 날의 늦은 점심 |
| `library-card` | 밖 | "동네 도서관에서" |
| `two-servings` | 밖에서 끼니 | "전골집 앞에서" |
| `christmas-cake` | 밖 | "빵집 앞에 줄이 길다" |
| `ginkgo-shoes` | 밖 | "은행나무 길"을 걷고 가게에 들어선다 |
| `spring-one-tree` | 점심 | "점심시간이면 그 앞에 줄을 서서" |
| `blood-donation` | 밖 | "건물 앞에 헌혈 버스". 근무 중이 아니라 점심·퇴근길에 지나간다 |
| `desk-chocolate` | 회사 | "자리에 초콜릿이 놓여 있다" |

v3 93장 중 시각 창 50장, 언제나 뜸 43장: `mom-sidedish`, `gym-text`, `first-checkup`, `friend-moving`, `overtime-pay`, `wrong-chat`, `checkup-clean`, `checkup-two-stars`, `housewarming-carried`, `housewarming-sent`, `first-birthday-party`, `father-new-phone`, `father-emoji`, `travel-fund`, `insurance-refund`, `annual-leave-pay`, `kid-eleven`, `travel-fund-back`, `travel-photo`, `father-center`, `father-pingpong`, `alumni-room`, `alumni-fee`, `alumni-hike`, `wrist-band`, `guitar-f-chord`, `car-inspection`, `dye-cycle`, `silver-hair`, `kid-twenty-one`, `three-glasses`, `font-max`, `knee-stairs`, `molar-again`, `bp-pills`, `coin-jar`, `kid-wedding`, `knee-weather`, `obituary-text`, `mosquito`, `anniversary-alert`, `lost-wallet`, `parking-ticket`

기존 카드 19장 가운데 시각 창이 있는 것은 위 표의 9장이다. 나머지(청첩장·용돈·상여·연말정산·고지서·구독료·복권·중고 판매·버스 요금)는 어디서 받아도 되는 소식이다. `coworker-dinner`·`secondhand-monitor`는 다른 흐름이 띄운다.

## 재생 확인

`npm run build:chapters`(커밋 `21128dbb`) 뒤 연속 플레이 도구로 35세 한 장씩 다시 플레이했다. 저장은 `stuck-again-v21-playthrough/out/playthrough/<각본>/saves/35.json`을 읽기만 했고, 결과는 이 작업 폴더의 `out/playthrough/<각본>/`에 있다(커밋하지 않음). 세 판 모두 거래일 262/262, 행동 없는 최대 뜀 21~22분.

```sh
node tests/life-playthrough.mjs --run <각본> --from ../stuck-again-v21-playthrough/out/playthrough/<각본>/saves/35.json --until 35
```

| 항목 | 판 | 전 빌드 | 이번 빌드 | 캡처 |
|---|---|---|---|---|
| 1 | big-loss | 05-11 20:00에 자서 「중고마당의 첫 문의」(21:00)를 못 봄 | 20:09 잠자기 → 21:00 집·밤 방에서 카드 → 21:01 잠자기 → 아침 | `out/playthrough/big-loss/shots/00432-story-2032-05-11-중고마당의_첫_문의.png` |
| 1 | hidden-contact | 「벌써 올라온 매물」이 다음 날 07:01 집에서 뜸 | 08-12 20:01 잠자기 → 21:00 집·밤 방에서 카드 | `out/playthrough/hidden-contact/shots/00775-story-2032-08-12-벌써_올라온_매물.png` |
| 1 | 세 판 | 「후배와 월말 표」 07:01 집 | 03-22 15:30 회사 | `out/playthrough/hidden-contact/shots/00249-story-2032-03-22-후배와_월말_표.png` |
| 4 | big-loss | 한빛·다온 면접 연락이 같은 날 07:01·08:01, 한빛 합격 다음 날 다온 합격 | 05-12 한빛, 05-13 다온으로 하루 한 곳. 05-17 한빛 합격 뒤 다온 소식 없음 | `out/playthrough/big-loss/shots/00435-story-2032-05-12-한빛_유통_면접_연락.png`, `out/playthrough/big-loss/shots/00440-story-2032-05-13-다온_상사_면접_연락.png`, `out/playthrough/big-loss/shots/00452-story-2032-05-17-한빛_유통_최종_합격.png` |
| 5 | big-loss | 시계 옆 「한빛 유」 | 「한빛유통」 | `out/playthrough/big-loss/shots/00472-life-2032-05-21-야근_수당이_들어왔다.png` |
| 7 | long-partner | 1월 19일 받은 「앞으로도 만날까요」를 6월 15일에 다시 열어 교제 | 42일 뒤 닫혀 6월에 열 수 없음. 갈래 2/4(`blind-date-relationship-dating`, 그에 딸린 `returned-tell:tell` 못 들어감) | `out/playthrough/long-partner/shots/00030-story-2032-01-19-앞으로도_만날까요.png` |
| 8 | hidden-contact·big-loss | 도착 컷 그림 없음으로 기록 | 세 번째 컷 그림 `scene:아침 방` | `out/playthrough/hidden-contact/shots/01334-cut-3.png` |

- 35세 hidden-contact의 「밤 열 시의 메시지」(11-08 22:10)·「해원과의 통화」(11-09 21:00)는 각본이 23:00까지 깨어 있는 날이라 멈춤 없이 제 시각에 떴다. 22:10 멈춤은 단위 시험과 서버 시험으로 확인했다.
- 「대학 친구들이 모인다」 저녁 창(`8c4ba956`)은 재생 뒤에 고쳐서 이 재생에는 들어 있지 않다. 단위 시험과 서버 재생 시험으로 확인했다.
- 항목 7의 「답장을 미룬 문장」(15~42일)은 각본이 그 사이에 카드를 다시 열지 않아 화면으로 보지 못했다. `src/ui/blindDate.test.ts`로 확인했다.
- 연속 플레이 도구는 검증 서버 없이 돈다. 서버와 같은 시각으로 재생되는지는 `server/test/verifiedLifeNightStory.test.ts`, `server/test/verifiedLifeCardGap.test.ts`로 확인했다.

## 검사 결과 (`8c4ba956` 기준)

- `npx tsc --noEmit` 통과. `npx tsx src/tools/market-fingerprint.ts check` 통과(life-v1·v2·v3 지문 같음). `npm run build:chapters` 통과(`21128dbb`).
- `npx vitest run` 전체: 128개 파일 중 123개 통과, 5개 실패(1581/1586). 다른 세션의 시험이 함께 돌아 부하 평균이 18~27이던 때다. 실패 네 건은 시간 초과(`chapterMarket` 30초, `lifeRecoveryMarket` 45초, `chapterLifePlay` 60초, `lifeCardsV3` 중고 모니터 60초)였고, 한 건은 `socialServer`의 `savedAt` 1ms 차이였다. 시간 제한은 늘리지 않았다. 다섯 파일을 하나씩 다시 돌리니 모두 통과했다(22·20·21·7·19개, 각 168.9·0.7·50.5·36.7·140.4초).
- `npm run server:test`: 15개 파일 133개 통과, 흐름 검사 124개 통과·0개 실패.

## 남은 문제

- **항목 7과 각본 충돌**: `tests/playthrough/runs/long-partner.mjs`(경로 가-1)는 1월에 받은 「앞으로도 만날까요」에 답하지 않고 두었다가 35세에 `blind-date-relationship-dating`을 기대한다. 42일 기한이면 닫혀서 이 경로가 깨진다. 각본을 고치거나, 답장 기한을 「교제하기」가 가능해진 때부터 세는 것 중 메인이 정한다.
- **항목 1의 남은 경로**: 금요일 밤 경마장 버튼(`openWeekendRace`)은 밤 카드 확인 없이 주말로 넘어간다. 이직 면접 연락(employment readyAt)은 밤 멈춤에 넣지 않았다. 주말 선택 창을 열어 둔 채 시간이 지나는 경우는 확인하지 않았다. 앱을 닫은 동안 흐른 시간은 범위 밖이다.
- **반복 문구(항목 9, 보고만)**: 혼자 사는 35세 판에서 회복 결산([RecoverySettlement.tsx](../../src/ui/RecoverySettlement.tsx))의 갚는 중 문장 하나가 223번 나온다. 퇴직 뒤 오늘의 한 줄(`RETIRED_DAILY_LINES`)은 기분마다 3줄인데 `DAILY_LINE_MEMORY`는 10이라 금방 되풀이된다.
- **오래 열려 있는 카드**: 29세 'connection'은 장 마감까지 열려 있다. 'continue'·'reunion-follow-up'은 기존 판에서만 그만큼 열린다. 67세 career-contact는 약 30일, 55세 career-offer는 15일 열린다. 이야기 묶음 카드는 길어야 8일이다.
- **도구**: `runLifeCards`가 18:00에 고르므로 18:20·19:20으로 옮긴 카드는 도구가 놓친 것으로 기록된다(도구 문제). 재생 기록의 장면 머리글 장소는 카드가 바꾼 장소(예: 물류센터)보다 먼저 읽혀 「집」으로 적힐 수 있다. 캡처는 맞다.
- **월말 이야기 그림**: 회사 월말 카드(careerStory.ts의 `handoverArt` = `src/assets/events/lifeBills.jpg`)는 집 책상과 밤 창밖을 그린 그림이다. 이번에 15:30 회사로 옮겨 시간·장소와 그림이 어긋난다(전에는 07:01 집이라 장소만 맞았다). 회사 오후 그림이 필요하다(그림 작업 담당 할 일).
- **배포**: 항목 1의 `nightStory` 입력과 항목 4의 `withdrawn` 상태는 서버와 클라이언트를 함께 배포해야 한다. 서버만 먼저 나가는 것은 괜찮지만 클라이언트만 먼저 나가면 서버가 입력·저장을 거절한다.

## 다음에 할 일

1. 메인이 항목 7과 long-partner 각본 충돌을 정한다.
2. 독립 검수(후보 12·15 포함)를 이 브랜치의 빌드로 맡긴다.
