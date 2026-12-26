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

## 1회차 재주행 반영 (#47)

[8-playthrough-review-1.md](../../docs/game-2.0/revamp/8-playthrough-review-1.md)의 「가」와 나4·나7을 고쳤다. 나8(조용한 문장 묶음)은 #49에서 한다. 모두 새 판(life-v3)에만 적용하고, life-v1·v2 지문은 그대로다.

| 항목 | 커밋 | 플레이어가 느끼는 변화 | 시험 |
|---|---|---|---|
| 가3·나4 점심 내기 | `00cd0cd1` | 10거래일 묶음마다 절반 확률이라 한 나이에 11~14번 열린다(재생 다섯 판). 두 번째부터는 순위·요일마다 다른 줄을 덜 쓴 것부터 돌려 쓴다 | `src/engine/lunchBet.test.ts`, `src/ui/lunchBet.test.ts`, `src/ui/proofRoomStory.test.ts` |
| 가8·나7 약속 카드 | `21a41d46` | 이사·결혼식처럼 약속이 걸린 생활 카드는 고른 자리에서 결과까지 끝난다. 주말 화면은 늘지 않았다. 예전 판은 예전 글 그대로(`lifeCardById(id, newStory)`) | `src/data/content.test.ts`, `src/data/lifeCardCatalog.test.ts` |
| 가4·가5, 고지서 시각 | `8cee1829` | 그 인생에서 안 나온 카드를 먼저 뽑고 같은 카드는 한 나이에 한 번이다. 야근 수당 같은 근속 카드는 입사 30일 뒤부터(`LIFE_CARD_TENURE_DAYS`). 가스·전기 고지서는 집에 있을 때 뜬다 | `src/engine/account/lifeCardsV3.test.ts`, `src/engine/account/lifeCardTime.test.ts`, 측정 `src/tools/life-card-supply.ts` |
| 가6 카드 장소 | `2f40cc1e` | 「갱신 봉투」·「이웃의 초대」·「집에서 맞을 아침」처럼 집 안에서 벌어지는 저녁 카드는 직장 다니는 판에서 19:00(집에 닿은 뒤)에 「집」으로 뜬다. 55세 「같이 동네 한 바퀴」는 「동네」 | `src/ui/storyPlaces.test.ts` |
| 가7 돈 부족 | `f9732c4a` | 돈이 드는 선택지가 잔액보다 크면 「보유 현금이 부족해요.」로 막는다. 가장 싼 선택지는 늘 누를 수 있다. 서버 규칙은 그대로이고 화면에서만 막는다 | `src/ui/lifeCardShortfall.test.ts` |
| 가2 큰일 뒤 쉬기 | `7c32bc2c` | 반대매매·파산·퇴사·이별·희망퇴직 신청·마지막 출근 뒤 3거래일은 생활 카드와 점심 내기가 없다. 명절처럼 그날만의 카드(always)는 뜬다. 결산 한 줄·주말 요약은 #49가 `quietAfterBigEvent(a, calendar, t)`(`src/engine/quietDays.ts`)로 고른다 | `src/engine/quietDays.test.ts`, `src/ui/quietDays.test.ts` |
| 가1 35세 재회 | `570f937e` | 지안과 사귀는 판에는 소개팅 상대의 35세 재회가 오지 않는다. 06-15에 교제를 정리한 판은 07-12(월) 아침 연락 → 07-14 차 → 07-15 주말 약속 → 07-19 「앞으로도 만날까요」, 답할 기한 07-30(받은 날 0일, 11일째) | `src/ui/blindDateReunion35.test.ts` |
| 경마장 버튼 | `d22fa0ab` | 주말 화면의 경마장 가기도 잠자기처럼 그날 밤 이야기 카드가 남았으면 그 시각으로 가서 연다(`goToNightStory`) | 없음(아래 「확인하지 못한 것」) |
| 각본 | `d22fa0ab`, `4b5ca12c` | long-partner의 `reopen` 우회를 뺐다. alone-employed(연애 없이 첫 직장), blind-date-late(소개팅 답을 미루는 판) 각본을 더했다. 도구에 `--out`·`--build`를 더했다 | 재생 |
| 서버 시험 고정값 | `fbb6ce24` | (시험) 한 장 한 번 추첨으로 옮겨 간 카드 날짜에 맞췄다 | `server/test/verifiedLifeCardGap.test.ts`, `server/test/verifiedLifeCards.test.ts` |
| 소수 분 이별 저장 | `66feb1c7` | 실제 시계로 흐르는 판에서 06-15 「교제를 정리한다」를 고르면 「기록을 저장하거나 읽을 수 없어요.」가 뜨던 것을 고쳤다. `partnerEnded`에 소수 분(예: 1080.344)이 적히는데 저장 검사(`validTime`)가 정수만 받았다 | `src/engine/quietDays.test.ts`, `src/ui/blindDateReunion35.test.ts`(서버 재생과 같은 이별 시각) |

### 판단한 것

- 가6: 카드가 열리는 창(서버가 받는 시각)은 그대로 두고 화면에 띄우는 때만 19:00으로 늦췄다. 예전에 18시대에 고른 저장도 그대로 통과한다.
- 가7: 서버는 지금처럼 음수 잔액을 받는다. 막는 것은 화면이고, 고를 것이 하나도 없는 일이 없게 가장 싼 선택지는 열어 둔다.
- 가2: 쉬는 동안 뽑히지 못한 카드는 미루지 않고 버린다(다음 묶음에서 다시 뽑힌다). 이별 시각은 `lifeCardLog.partnerEnded`로 남긴다(서버 `notePartner`가 같은 값을 적는다).
- 가1: `reunionSchedule35`가 hidden / moved / planned를 정한다. 이미 재회 단계가 시작된 예전 저장은 그 일정을 지킨다. 1월에 잡혀 있던 다른 이야기의 자리(storyDays)는 그대로 둔다.
- 나8은 #49로 넘긴다(RecoverySettlement의 갚는 중 문장, `RETIRED_DAILY_LINES` 포함).
- 월말 표 그림은 건드리지 않았다.

### 측정표 (가4, `npx tsx src/tools/life-card-supply.ts 8`)

시드 8개(첫 시드 `07bee865222896482468cc910ed4dd92`). 가2는 이 도구에 들어 있지 않다. 괄호는 가4·가5 전.

| 나이 | 후보 | 묶음 | 뜬 카드 | 다시 뜬 카드 | 빈 날 | 가장 적은 날의 후보 |
|---|---|---|---|---|---|---|
| 29 | 42 | 49 | 33~35 (40~43) | 0 (0) | 81~94 (46~69) | 0 |
| 35 | 58 | 53 | 37~40 (44~48) | 24~25 (29~33) | 74~87 (38~77) | 0 |
| 45 | 53 | 53 | 29~34 (40~43) | 18~20 (28~31) | 104~124 (73~96) | 0 |
| 55 | 46 | 53 | 29~31 (39~43) | 18~21 (28~33) | 126~142 (91~109) | 0 |
| 67 | 35 | 53 | 23~27 (32~37) | 11~12 (17~22) | 143~172 (108~141) | 0 |

모든 나이에 오전 9시에 뽑을 카드가 하나도 없는 날이 있다(가장 적은 날 0). 같은 카드를 한 나이에 한 번으로 묶은 뒤 묶음보다 뜬 카드가 13~30장 적다. 그 묶음은 이야기 카드에 자리를 내주었거나 뽑을 카드가 없었다. 가장 모자라는 나이는 67세(후보 35장, 빈 날 143~172일)이고 다음이 55세다. 카드를 늘릴지는 메인이 정한다.

### 재생 확인 (#47)

빌드는 `66feb1c7`의 `npm run build:chapters`. 결과는 커밋하지 않는 `out/playthrough-47*/`에 있다. 저장은 `stuck-again-v21-playthrough/out/playthrough/<각본>/saves/<나이>.json`을 읽기만 했다.

| 판 | 폭 | 결과 | 확인한 장면 |
|---|---|---|---|
| long-partner 35 | 390·320 | 거래일 262/262, 갈래 4/4(고치기 전 2/4) | 06-15 18:00 「지안의 메시지」 → 「교제를 정리한다」 저장됨 → 06-16~18 생활 카드·점심 내기 없음 → 07-12 08:00 「오랜만에 안부가 왔다」 → 07-14 18:00 → 07-15 → 07-19 08:00 「앞으로도 만날까요」 교제하기. 11-08 20:01 잠자기 → 22:10 「지안의 메시지」에서 멈춤 → 22:11 잠자기 |
| long-partner 55·67 | 390 | 262/262, 갈래 1/1 | 2052-12-27 09:00 「동네」 산책, 10-14·10-22 19:00 집 카드 |
| big-loss 35 | 390 | 262/262, 갈래 4/4 | 04-16 「2인분부터 됩니다」 2인분 막힘. 04-09·04-12 반대매매 뒤 04-13~15, 04-19 파산 뒤 04-20~22 생활 카드 없음 |
| blind-date-late 29·35 | 320 | 245/245·262/262, 갈래 2/2·2/2 | 02-04 07:01 「앞으로도 만날까요」(받은 지 16일) 본문 「답장을 미룬 사이…」, 04-12 19:01 「갱신 봉투」 |
| alone-employed 29 | 390 | 245/245, 갈래 2/2 | 점심 내기 12번, 야근 수당 05-27 |

캡처(작업 폴더 기준):

- `out/playthrough-47-fix/long-partner/shots/00553-story-2032-06-15-지안의_메시지.png`
- `out/playthrough-47-fix/long-partner-320/shots/00651-story-2032-07-12-오랜만에_안부가_왔다.png`, `00679-story-2032-07-19-앞으로도_만날까요.png`, `01079-story-2032-11-08-지안의_메시지.png`
- `out/playthrough-47-fix/long-partner/shots/01081-story-2032-11-08-지안의_메시지.png`
- `out/playthrough-47/blind-date-late-320/shots/01286-story-2032-02-04-앞으로도_만날까요.png`, `01524-story-2032-04-12-갱신_봉투.png`
- `out/playthrough-47/big-loss/shots/00327-life-2032-04-16-2인분부터_됩니다.png`
- `out/playthrough-47-55/long-partner/shots/01222-story-2052-12-27-같이_동네_한_바퀴.png`, `00984-story-2052-10-14-이웃의_초대.png`

### 검사 결과 (`66feb1c7` 기준)

- `npx tsc --noEmit` 통과. `npx tsx src/tools/market-fingerprint.ts check` 통과. `npm run build:chapters` 통과.
- `npx vitest run`: 134개 파일 1643개 통과(170초). 시간 초과 없음.
- `npm run server:test`: 첫 실행(`8cee1829` 뒤) 2건 실패. 가4로 카드 날짜가 옮겨 간 고정값이었다. `fbb6ce24`로 고친 뒤와 `66feb1c7`에서 15개 파일 133개 통과, 흐름 검사 124개 통과·0개 실패.

## 결산 한 줄 (#49)과 조용한 문장 (나8)

대본 [10-retired-lines.md](../../docs/game-2.0/revamp/stories/10-retired-lines.md)의 2절·4절·5절·8절·9절·12절과 3절 「구현 때 함께 볼 것」대로 넣었다. 문장은 고치지 않았다. 모두 새 판(life-v3)만이고, life-v1·v2는 문장·고르는 법·기억 10줄이 그대로다(`npx tsx src/tools/market-fingerprint.ts check` 같음).

- 데이터: `src/data/dailyLinesV3.ts`. 사건 묶음(`DAILY_LINE_V3_EVENTS`), 사건 다음·보통 묶음 앞에 서는 묶음(`DAILY_LINE_V3_BEFORE`: quiet-day → repay-down → repay-still → jobless-day), 주말 조용한 묶음(`QUIET_WEEKEND_LINES`), 문장별 조건(`DAILY_LINE_V3_LINE_RULES`), 67세 층을 더한 퇴직 묶음(`RETIRED_DAILY_LINES_V3`, 277줄). 묶음과 문장은 `needs`·`unless`로 그날의 사실(`LineFact`)을 본다.
- 사실: `src/engine/account/dailyLineFacts.ts`의 `lineFactsV3`. 직전 결산 뒤의 장부(가게 알바·경마·카드·입금)와 빚이 줄었는지(직전 결산의 현금, 그날 파산이면 파산 금액) 같은 것을 센다. 조용한 날은 `quietAfterBigEvent`(가2와 같은 3거래일).
- 고르기: `pickLineV3`(`src/engine/account/settlement.ts`). 확률은 예전처럼 `'line-rule'` 씨앗으로 묶음마다 굴리고(jobless-day만 0.3, 나머지 새 묶음은 1), 고른 묶음 안에서 기억(`recentLines`, 60줄)에 없는 문장부터, 다 썼으면 가장 오래전에 쓴 문장. 예전 저장의 10줄 기억은 짧은 채로 읽고 60줄까지 늘린다. 저장 검사(`chapterProgress.ts`의 `recentLines.every(named)`)는 길이를 보지 않아 60줄을 받고, 서버 저장 한도(1.5MB)에 대면 4KB 안팎이다.
- 67세 층은 `account.retired`인 판에서만(`needs: ['retired67']`). 가게 알바를 한 날은 「퇴직한 하루」·월요일·금요일 묶음과 「쉬는 건 나고 손가락은 현역이다.」를 뺀다. 계절은 `when.season`. retired-final-day는 넣지 않았다: 마지막 날 결산은 기한에서 멈춰 화면에 보이지 않는다(12절). firstBuy는 나이마다 새 계좌라 67세에 새로 센다(시험으로 확인).
- 주말 요약(`src/ui/back.ts`): 새 판은 `pickScreenLineV3`로 조용한 주말·경마 주말을 고른다.
- 회복 결산(`src/ui/RecoverySettlement.tsx`의 `repayingLine`): 새 판에서 그날 한 줄이 quiet-day·repay-down·repay-still이면 그 문장을, 아니면 예전 고정 문장을 쓴다.
- 시험: `src/engine/dailyLineV3.test.ts`(12개), `src/ui/recoverySettlementLine.test.ts`(2개), `src/data/content.test.ts`의 「오늘의 한 줄: 새 판(life-v3)」(폭 21 이하, 묶음 안 중복 없음, 이름·사건 id 확인 등).

### 문장 반복 측정

엔진으로 한 장(한 해)을 끝까지 결산한 기록(생활비 포함, 시드 고정). 「없음」은 주식을 안 사는 판, 「보유」는 사서 두는 판, 「거래」는 매일 사고파는 판, 「섞음」은 둘을 섞은 판이다. 45세 무직·67세 은퇴 판은 현금 1억 5천만 원으로 시작했다(빚이 쌓이면 minus-cash만 나와서).

| 판 | 스타일 | 문장 종류 | 같은 문장 최대 | 이틀 연속 같은 문장 |
|---|---|---|---|---|
| 새 판 67 은퇴 | 없음·보유·거래·섞음 | 141·171·173·169 | 4·4·4·4 | 0 |
| 새 판 45 무직 | 없음·보유·거래·섞음 | 99·128·144·138 | 10·12·7·9 | 0 |
| 새 판 35 재직 | 없음·보유·거래·섞음 | 26·85·135·107 | 25·11·6·11 | 0 |
| 예전 판(v2) 67 은퇴 | 네 판 | 3~9 | 41~90 | 31~81 |

- 67세는 목표(한 해 4번 안팎)를 맞춘다.
- 45세 한 해 무직은 jobless-day 7줄이 0.3으로 나와 한 줄이 10번 안팎이다(대본이 예상한 것).
- 35세 재직에 주식이 없는 판은 기존 재직 묶음(가진 종목 없음)이 한 줄 25번이다. 이번 대본 범위 밖이다.

### 결산 화면 줄바꿈 (390·320)

개발 서버에서 실제 결산 창(`Settle`)을 열었다. 검수용 저장(첫 장 첫날 20:01, 결산 직후)의 그날 기록에 확인할 문장을 넣어 연 것이다. 캡처는 커밋하지 않는 `out/v3-lines/`(`settle-<폭>-<이름>.png`, 재현 `node out/v3-lines/capture.mjs`).

- 390: 가장 긴 문장(폭 21, 「쓴 돈이 가진 돈을 넘었다. 산수는 정직하다.」 등)까지 모두 한 줄.
- 320: 칸 폭 254px. 폭 20 안팎부터 두 줄로 넘어간다. 새 문장 309개 중 25개, 예전 문장 373개 중 27개라 비율은 예전과 같다. 끝 낱말 하나가 둘째 줄에 남는 모양(「…지금은 핑계가 / 없다.」)이다.

## #47에서 남긴 문제의 결정

메인 결정(#47 결과 확인 뒤)대로 고쳤다. 모두 새 판(life-v3)만이고 기존 판의 장소·흐름은 그대로다.

### 밖에서 벌어지는 생활 카드의 장소

- 규칙은 데이터로 둔다: [storyPlaces.ts](../../src/data/storyPlaces.ts)의 `LIFE_CARD_HOME_TIME_PLACES`가 `LIFE_CARD_TIMES`의 갈래마다 재직·무직 판의 자리를 정한다. out·meal·dinner는 재직·무직 모두, idleLunch·commute는 재직하지 않는 판만 「동네」(골목, `street: true`). home 갈래는 「집」.
- 판정은 [lifeStoryCards.ts](../../src/ui/lifeStoryCards.ts)의 `lifeCardPlace`. 시간표의 장소가 집일 때만 바꾼다. 회사 점심(12:00~13:00)·출퇴근길에 열린 카드는 시간표의 장소(회사·출근길)를 그대로 둔다.
- App은 이야기 카드가 쓰는 자리 처리(`StoryPlace`, `storyPlace` → `streetRule`·`place`)를 그대로 쓴다. 미리보기 카드는 바꾸지 않는다.
- 확인: [storyPlaces.test.ts](../../src/ui/storyPlaces.test.ts)(무직 바깥·집, 재직 저녁·점심, 기존 판, 표의 갈래가 시계 옆 네 칸에 맞는지). 브라우저는 [life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)의 `age67-street`(driverless-bus 15:03 → 「동네」, 장면 이름 「동네 장면」)·`age67-home`(pill-box 12:16 → 「집」). 390·320 모두 PASS, 캡처 `out/life-cards-v3/<폭>/age67-{street,home}.png`.
- 시계 옆 글은 그림 틀마다 고쳐 쓰므로 움직임 줄임에서는 카드가 열린 뒤 1초 안쪽 늦게 바뀐다. 검사는 그 갱신을 기다린다.
- 재직 판의 점심 카드 가운데 글이 회사 밖을 말하는 것(gym-pass 「집 앞 헬스장」, laundromat-sock, basil-pot, library-card, hair-dye 등)은 12:xx 회사 점심에도 뜰 수 있어 시계 옆이 「회사」다. 시각 창을 바꾸면 새 판 추첨과 서버 재생이 달라져 두었다(아래 남은 문제).

### 55세 「같이 동네 한 바퀴」

- 카드가 열려 있는 동안 App은 그 시각(09:00)의 조건(`cond`)으로 골목 장면을 고른다. 이 브랜치의 골목 장면(`STREET_SCENES`)은 밤 판뿐이라 밤 골목이 나온다. art 브랜치의 `pickStreetScene`이 `c.minute`으로 낮·날씨 판을 고르므로 병합 뒤 09:00 낮 골목이 나오는지 다시 본다.
- 마지막 출근일보다 먼저 열리는가: 재직·연애 중인 55세 판에서는 늘 마지막 출근(월급날+2, 09:00) 전에 열린다. 그런데 카드 글(bridge의 blindDateCards.ts 「익숙한 길을 평일 오전에 함께 걸어 본다」, 앞 카드 「마지막 월급을 받은 뒤」)이 마지막 출근 전 평일 오전을 전제로 쓰여 있어 미루지 않았다. 메인 결정 필요(아래 남은 문제).

### 주말 선택 창의 잠자기·경마장과 밤 이야기

- App의 `openNightStory(day)`로 한데 모았다. 평일 잠자기(`sleepNow`), 주말 선택 창의 잠자기·주말 자리(`chooseWeekend`), 경마장(`openWeekendRace`)이 모두 먼저 그날 남은 밤 이야기를 보고, 있으면 창을 닫고 그 카드 시각으로 간다(`goToNightStory`, 입력에 `nightStory: true`).
- 보통 화면에서는 주말 선택 창이 `sleepNow`가 밤 이야기를 못 찾은 뒤에만 열리고, 남은 밤 이야기는 시간이 흐를수록 줄기만 한다. 그래서 창이 열린 채 밤 이야기가 남는 경로는 지금 닿지 않는다. 앞으로 창을 여는 길이 늘어도 말없이 닫히지 않게 둔 방어다.
- 시험: [nightStory.test.ts](../../src/ui/nightStory.test.ts) 「금요일 밤 이야기 카드: 주말 창의 잠자기·주말 자리·경마장도 그 카드 시각까지만 가고…」(35세 「사흘」 clothes3 21:00이 금요일인 판).
- 브라우저: [friday-night-story-play.mjs](../../tests/friday-night-story-play.mjs). 금요일(2032-01-23) 20:05 저장에서 잠자기 → 21:00 「면접 날의 문자」 → 「잘됐다고 답한다」 → 잠자기 → 주말 선택 창 → 경마장 가기(출전표) → 뒤로 → 「월요일로 넘기기」 → 다음 거래일, 경마 사실 없음. 390·320 PASS. 캡처 `out/friday-night-story/<폭>/{night-card,weekend-after-card,race-entries}.png`.
- 재현: `npm run build:chapters && STORY_WIDTH=390 node tests/friday-night-story-play.mjs`.

### 재생 도구의 「집에서 맞을 아침」

- [playthrough-record.mjs](../../tests/lib/playthrough-record.mjs)의 `wordMismatch`가 「맞을·맞이할·보낼·찾아올 아침」, 「아침을 맞을」처럼 앞날을 말하는 때 낱말을 뺀다. lease-retirement(19:00)는 빈 결과, 19:00의 「아침 햇살」은 여전히 잡는다.

## 55·67세 새 생활 카드와 고르게 뽑기, 결산 문장 (#50)

대본 [11-late-life-cards.md](../../docs/game-2.0/revamp/stories/11-late-life-cards.md)(카드)와 [12-more-daily-lines.md](../../docs/game-2.0/revamp/stories/12-more-daily-lines.md)(결산 문장)를 옮겼다. 글·금액·시간은 고치지 않았다. 판에 매인 규칙은 모두 새 판(life-v3, `isNewStoryMarket`)만이고 life-v1·v2의 추첨·글·시각은 그대로다. 생활 카드 그림 설명(draw) 16장만 판과 상관없이 바꿨다(화면 낭독용, 대본 11의 10절).

### [1] 새 카드 28장

- [lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)에 55세 8장, 67세 16장, 55·67 공용 4장. 시각은 [lifeCardTimes.ts](../../src/data/lifeCardTimes.ts), 새 갈래 `daytime`(재직 창 없음, 비재직 10:00~16:30). 67세 낮 바깥 카드의 시계 옆은 「동네」([storyPlaces.ts](../../src/data/storyPlaces.ts)).
- 시험: [lifeCardsV3.test.ts](../../src/engine/account/lifeCardsV3.test.ts)에 garden-stranger의 follows(garden-plot 선택 0), 공용 4장의 한 인생 한 번, 비·눈 날의 바깥 카드 조건.
- 그림 파일은 art 브랜치에서 들어온다. 아직 없는 카드는 도트 대체 그림(canvas.pic)으로 뜬다(브라우저 확인).

### [2] 한 해에 고르게 뽑기

- [lifeCardsV3Draw.ts](../../src/engine/account/lifeCardsV3Draw.ts): 5거래일 묶음마다 그 장에서 아직 뽑을 수 있는 카드 수와 남은 묶음 수로 이번에 띄울지 정한다(`newStoryBlockOpens`, 쉬는 묶음은 연속 2개까지 `MAX_QUIET_BLOCKS`). 달·계절 조건이 10거래일 안에 끝나는 카드를 먼저 뽑는다(`closingCard`, `CLOSING_DAYS`). 날씨 조건 카드는 앞날 셈에 넣지 않는다(거짓 공급 방지). 날짜는 씨앗 흔들림을 둔다. 이야기 카드 앞뒤 60분, 큰일 뒤 쉬는 기간, 연애 겹침 규칙은 그대로다.
- 같은 시드·같은 선택이면 같은 결과이고 서버 재생(server/src/verifiedLife.ts)과 같다(server:test). 기존 저장은 그대로 읽힌다.
- 측정: `npx tsx src/tools/life-card-supply.ts`(시드 8개, 나이별로 나눠 돌림). 달마다 뜬 카드 수(시드 평균)는 모든 나이에서 0장인 달이 없어졌다.

| 나이 | 뜬 카드 전→후 | 카드 없는 날 전→후 | 가장 긴 공백(거래일, 평균) 전→후 |
|---|---|---|---|
| 29 | 33~35 → 33~36 | 81~94 → 0~15 | 30.0 → 15.8 |
| 35 | 37~40 → 34~38 | 74~87 → 0~12 | 33.4 → 15.6 |
| 45 | 29~34 → 30~32 | 104~124 → 0~63 | 60.0 → 17.9 |
| 55 재직 | 29~31 → 38~41 | 126~142 → 0~29 | 45.5 → 15.8 |
| 55 희망퇴직 | 25~27 → 32~36 | 143~158 → 10~60 | 55.4 → 16.5 |
| 67 | 23~27 → 38~42 | 143~172 → 0~8 | 38.9 → 14.9 |

- 67세 12~2월은 3.6·3.8·3.4장. 55세 희망퇴직 1월은 2.8장(재직 3.9)으로 낮다: 신청 직후 `quietAfterBigEvent`가 걸리고 그 달에만 뜨는 재직 전용 카드(annual-leave-pay)가 있다.
- 45세는 카드가 모자란다(53묶음에 30~32장). 11월 평균 1.3장이고 시드에 따라 0장, 가장 긴 공백이 32거래일인 시드가 있다. (대본 13으로 고침, 아래 「45세 가을·연말 카드」)

### [3] 장소와 말 맞추기

- 재직 판의 out·daytime 카드는 회사 점심(12~13시)에 뜨지 않는다. out은 출근길 07:30~08:00과 18~22시만. meal 카드(beef·reading-glasses·two-servings·retro-menu·young-man)는 회사 근처 점심으로 읽혀 두었다.
- 55세 「같이 동네 한 바퀴」: 새 판은 같은 날 저녁 19:00~20:00(그 뒤 #48 브랜치에서 직장에 다니는 판만 저녁으로 좁혔다. 직장을 떠난 판은 09:00~12:00 원래 글이다. [v2-1-bridge-impl.md](v2-1-bridge-impl.md))([blindDateWindows.ts](../../src/engine/blindDateWindows.ts) `RETIREMENT_WALK_EVENING`). 글은 「같이 걷기로 한 날이다. 저녁을 먹고 익숙한 길을 함께 걸어 본다.」(blindDateCards.ts 끝에 한 줄 추가, ui/blindDate.ts의 cardCopy 한 갈래). 생활 카드는 산책이 열릴 수 있는 저녁(두 갈래와 하루 미룬 날)의 앞뒤 60분을 피한다(`retirementWalkOpenings` → lifeCards.ts `calendarOpenings`).
- 생활 카드 그림 설명 16장은 대본 11의 10절 글로 바꿨다.

### [4] 결산 문장

- [dailyLinesV3.ts](../../src/data/dailyLinesV3.ts): 새 묶음 `WORK_DAY_LINES`(`work-day`, 26줄, 우선 47·확률 0.5·손익 -1~1%), 재직 묶음에 더하는 `DAILY_LINES_V3_MORE`(no-holdings +16, pnl-flat +4), jobless-day +11, retired-traded +5, retired-big-down 「내 결재로 산 주식이다」→「고른 것도 누른 것도 나다」. 문장별 조건 13개는 `DAILY_LINE_V3_LINE_RULES`.
- 재직 층은 [settlement.ts](../../src/engine/account/settlement.ts)의 `EMPLOYED_LINES_V3`로 새 판에서만 붙인다. 기존 판의 `DAILY_LINES`와 뽑기는 그대로다: [dailyLineV3.test.ts](../../src/engine/dailyLineV3.test.ts)가 `DAILY_LINES` 지문과 v1·v2 재직 29·35·45·55 결산 2060개의 문장 지문을 구현 전 값과 대조한다.
- 새 사실 `overtimeToday`(`account.employment?.overtimeDay === 결산하는 날`, [dailyLineFacts.ts](../../src/engine/account/dailyLineFacts.ts)), work-day 1번 문장에 붙였다. 야근은 20:00(`overtimeFrom`)부터 고를 수 있고 결산은 20:00에 먼저 끝나서, 지금 흐름에서는 결산 때 늘 거짓이다. 서버 재생도 같다([verifiedLifeEmployment.test.ts](../../server/test/verifiedLifeEmployment.test.ts)).
- 기존 재직 문장 가운데 일찍 퇴근했다·야근했다고 말하는 문장은 없어 `overtimeToday`로 가린 문장이 없다. 본 것: 「퇴근」이 든 문장 8개, 「오늘은 일찍 자자」, 「야근도 오늘은 괜찮다. 오늘만.」(마음가짐), 주말 화면의 「계좌는 쉬었는데 지갑은 야근했다.」(비유).
- 측정: 대본 5절과 같은 방법(한 장을 하루씩 끝까지, 10시 매매·18시 카드 고르기·20시 결산), 시드 셋, 사는 금액은 현금의 30%. 같은 문장 한 해 최대:

| 판 | 주식 없음 | 보유만 | 매일 거래 | 섞음 |
|---|---|---|---|---|
| 재직 29·35·45·55 (전) | 23~25 | 11~14 | 15~18 | 12~15 |
| 재직 29·35·45·55 (후) | 5~6 | 4~6 | 6~7 | 4~5 |
| 무직 45·55 (전) | 8~13 | 8~13 | 5~7 | 8~12 |
| 무직 45·55 (후) | 4~5 | 4~5 | 4~5 | 4~5 |
| 67 은퇴 (전) | 4 | 3~4 | 6~7 | 3~4 |
| 67 은퇴 (후) | 4 | 3~4 | 4~5 | 3~4 |

- 7번이 세 판(29세 시드0, 35세 시드0·1의 매일 거래, 30%) 있다. 모두 pnl-flat(14줄)이다. 적게 사고 매일 사고팔면 손익이 ±1% 안인 날이 87일까지 생기고, 판 날은 보유가 필요한 4줄이 빠지고 no-holdings는 거래 없는 날만 받아서 work-day(0.5)를 넘긴 날이 pnl-flat으로 간다. 사는 금액 60%에서는 모두 6 이하, 95%에서는 5 이하다. (대본 13의 pnl-flat 4줄로 고침, 아래)

### 브라우저 확인 (390·320)

- [life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)에 `age55-new`(wave-stranger 18:20 퇴근길), `age67-new`(sleep-order, 가장 긴 글), `age67-daytime`(janggi-coffee 11:54 「동네」)을 더했다. 두 폭 모두 글이 넘치지 않는다. 캡처 `out/life-cards-v3/<폭>/age{55-new,67-new,67-daytime}.png`.
- [life-v3-evening-check.mjs](../../tests/life-v3-evening-check.mjs): 55세 연애 판의 산책 카드가 19:00에 새 글로 열리고(앞뒤 60분 생활 카드 없음), 같이 걸으면 20시 결산으로 이어진다. 재직 35세 2032-01-19 결산에 work-day 문장 「근무 시간에 장이 열린다. 누가 정했을까.」가 한 줄로 뜬다. 캡처 `out/life-v3-evening/<폭>/{walk,walk-settlement,work-day}.png`.
- 재현: `npm run build:chapters && LIFE_WIDTH=320 node tests/life-cards-v3-check.mjs && EVENING_WIDTH=320 node tests/life-v3-evening-check.mjs`(390도 같다).

### 검사 결과 (`90079ded` 기준)

- `npx tsc --noEmit` 통과, `npx vitest run` 136파일 1697개 통과, `npx tsx src/tools/market-fingerprint.ts check` life-v1·v2·v3 지문 같음, `npm run build:chapters` 통과.
- `npm run server:test` 15파일 중 verifiedLifeNightStory 1개가 5초 시간 초과(다른 작업의 vitest가 함께 돌던 때), 그 파일만 다시 돌려 2개 통과(1.8초). 나머지 133개 통과.
- 브라우저: life-cards-v3-check 전체(새 세 경우 포함)와 life-v3-evening-check가 390·320 모두 PASS.

## 45세 가을·연말 카드와 잔잔한 날 4문장 (#50, 대본 13)

대본 [13-midlife-cards.md](../../docs/game-2.0/revamp/stories/13-midlife-cards.md)(codex/v2.1)를 옮겼다. 맨 앞 「메인 결정」을 따랐다: old-me-mail·fire-alarm은 7~12월, fire-alarm의 둘째 버튼은 「문을 두드린다」. 글·금액·시간·조건·그림 설명은 대본 4·6절 그대로다. 모두 새 판(life-v3)만이다.

### 카드 8장

- [lifeCardsV3.ts](../../src/data/lifeCardsV3.ts)의 `MIDLIFE_45`. 모두 `ages: [45]`, 한 장에 한 번(`once: 'chapter'`, `cooldown: ONCE`).

| 카드 | 달 | 조건 | 시각 |
|---|---|---|---|
| leaf-robot | 10~11 | 맑음·흐림 | out |
| laundry-coat | 10~11 | | out |
| fish-bread | 11~12 | | out |
| self-review | 11~12 | 재직, 장 시작부터 같은 회사 | office |
| wish-tree | 12 | 재직 | office |
| year-spending | 12 | | 아무 때 |
| old-me-mail | 7~12 | (무게 1) | 아무 때 |
| fire-alarm | 7~12 | (무게 1) | home |

- 시각은 [lifeCardTimes.ts](../../src/data/lifeCardTimes.ts)(대본 6절). 재직 판의 out은 출근길 07:30~08:00과 18~22시, 무직 판은 09~22시.
- 그림: `src/assets/events/cards/<id>.webp`로 메인이 따로 넣는다. 지금은 8장 모두 도트 대체 그림(canvas.pic)이다. **그림이 들어오면 [lifeCardArt.test.ts](../../src/ui/lifeCardArt.test.ts)가 실패한다**: `art`가 있는 카드 24장 밖의 카드는 `lifeCardArt`가 없어야 한다고 본다. 자기 그림(webp)이 붙은 카드는 대체 글로 `draw`를 쓰므로 카드 데이터는 고칠 필요가 없고, 이 시험과 [life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)의 `artOf`(빌린 수채화·`art`만 본다)를 webp가 있는 카드도 그림으로 보게 고친다. 지금은 통과한다.
- 시험([lifeCardsV3.test.ts](../../src/engine/account/lifeCardsV3.test.ts) 「45세 가을·연말 카드」): 카드마다 나이·한 번·시각, 45세 그 달에만 뜨고 35·55세에는 안 뜸, leaf-robot은 맑음·흐림만, 무직 판에는 self-review·wish-tree가 없고 나머지 6장은 뜸, 장 중간에 이직하면 self-review는 없고 wish-tree는 뜸, 재직·무직 시각 창. 「여러 시드의 한 인생」 시험에서 45세 예외(공백 35까지, 달 확인 생략)를 빼고 다른 나이와 같은 20 이하로 바꿨다.

### 공급 측정 (시드 8개)

- `npx tsx src/tools/life-card-supply.ts 8`(재직), `npx tsx src/tools/life-card-supply.ts 8 --jobless45`(무직 45세, 이번에 더함). 무직 판은 29·35세를 지나 45세 장 첫 순간에 실제 엔진 경로(`applyEmploymentAction`의 resign)로 그만두고 45세만 잰다. 전은 `27a82478`.

| 판 | 뜬 카드 | 카드 없는 날 | 가장 긴 공백(거래일, 평균) |
|---|---|---|---|
| 45 재직 (전) | 30~32 | 0~63 | 15~25 (17.9) |
| 45 재직 (후) | 35~38 | 0~9 | 14~18 (15.9) |
| 45 무직 (전) | 23~25 | 44~90 | 17~33 (27.3) |
| 45 무직 (후) | 27~31 | 4~30 | 14~18 (16.0) |

달마다 뜬 카드(시드 평균):

| 판 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 45 재직 (전) | 4.0 | 3.9 | 3.1 | 3.5 | 2.4 | 2.1 | 2.4 | 1.8 | 1.8 | 2.4 | 1.3 | 2.6 |
| 45 재직 (후) | 4.9 | 3.9 | 3.1 | 3.5 | 2.4 | 2.1 | 2.8 | 2.4 | 1.9 | 3.4 | 2.4 | 4.3 |
| 45 무직 (전) | 2.0 | 3.0 | 2.8 | 2.1 | 2.5 | 2.1 | 1.8 | 1.5 | 1.6 | 2.0 | 0.1 | 2.6 |
| 45 무직 (후) | 3.0 | 3.0 | 2.8 | 2.1 | 2.5 | 2.1 | 2.4 | 2.0 | 1.6 | 3.1 | 1.4 | 3.0 |

- 다른 나이(29·35·55·67)의 결과는 전후가 같다.
- 1월이 늘어난 것은 장 전체 공급이 늘어 고르게 뽑기(`newStoryBlockOpens`)의 앞 묶음 판단이 바뀐 것으로 본다.
- 무직 11월은 1.4장으로 아직 얇다(재직 판의 self-review가 빠지는 달).

### 잔잔한 날 4문장

- [dailyLinesV3.ts](../../src/data/dailyLinesV3.ts) `DAILY_LINES_V3_MORE['pnl-flat']`에 4줄, `DAILY_LINE_V3_LINE_RULES`에 4줄 모두 `needs: ['traded']`(오늘 사거나 판 날만). 재직 층에만 붙는다(무직·은퇴 층은 그대로).
- 시험: [dailyLineV3.test.ts](../../src/engine/dailyLineV3.test.ts) 「잔잔한 날(pnl-flat)의 13-midlife-cards 4문장은…」, [content.test.ts](../../src/data/content.test.ts) 더한 문장 수 26+16+4+4.
- 다시 잰 값(위 [4]와 같은 방법, 시드 셋, 사는 금액 현금 30%). 같은 문장 한 해 최대:

| 판 | 주식 없음 | 보유만 | 매일 거래 | 섞음 |
|---|---|---|---|---|
| 재직 29·35·45·55 (전) | 5~6 | 4~6 | 6~7 | 4~5 |
| 재직 29·35·45·55 (후) | 5~6 | 4~6 | 4~5 | 4~5 |
| 무직 45·55 | 4~5 | 4~5 | 4~5 | 4~5 |
| 67 은퇴 | 4 | 3~4 | 4~5 | 3~4 |

- 7번은 없어졌다. 6번은 「주식 없음」의 no-holdings(35세 시드1)·work-day(45세 시드1, 55세 시드2)와 「보유만」의 pnl-flat(35세 시드1 「장과 비겼다. 승부는 다음 판으로.」)이다. 보유만 판은 거래가 없어 새 4줄을 받지 않는다.
- 측정 도구의 67 은퇴 판은 현금 0에서 시작해 retired-minus-cash가 35~39번으로 잡혔다(측정 판 설정 문제). 은퇴 판에 현금 1억 5천만 원을 주고 다시 쟀다(위 표, 전후 같음). 무직·은퇴 층은 이번에 바꾸지 않았다.

### 브라우저 확인 (390·320)

- [life-cards-v3-check.mjs](../../tests/life-cards-v3-check.mjs)에 `age45-longest`(old-me-mail 07-23 17:00, 가장 긴 글), `age45-new`(fire-alarm 07-10 집), `age45-out`(leaf-robot 10-07 18:20 퇴근길), `age45-office`(self-review 11-19 15:40 회사)를 더했다. 두 폭 모두 글이 넘치지 않고 버튼 두 개가 한 줄이다. 캡처 `out/life-cards-v3/<폭>/age45-{longest,new,out,office}.png`.
- 가장 긴 글은 old-me-mail의 고른 뒤 글(「안 연다」, 폭 47.5)이다. 이 글은 결산 화면의 오늘 한 줄에 뜨며 브라우저 캡처는 하지 않았다. 폭 50 이하는 content.test가 본다.

### 검사 결과 (대본 13 반영 뒤)

- `npx tsc --noEmit` 통과, `npx vitest run` 136파일 1710개 통과, `npm run server:test` 15파일 134개 통과, `npx tsx src/tools/market-fingerprint.ts check` life-v1·v2·v3 지문 같음, `npm run build:chapters` 통과.
- 기존 판: dailyLineV3.test의 `DAILY_LINES` 지문과 v1·v2 결산 2060개 문장 지문이 같다. 기존 판 생활 카드 시험(lifeCardsLegacy)과 life-cards-v3-check의 `v2-resume`이 통과한다.
- 브라우저: life-cards-v3-check 전체(새 45세 네 경우 포함)가 390·320 모두 PASS.

## 남은 문제

- **항목 7과 각본 충돌(해결)**: 가1로 06-15에 정리한 판의 「앞으로도 만날까요」가 07-19로 옮겨 와 long-partner의 `reopen` 우회를 뺐다(`d22fa0ab`). 갈래 4/4.
- **항목 1의 남은 경로**: 금요일 밤 경마장 버튼과 주말 선택 창의 잠자기는 #47 남은 문제 결정에서 시험·브라우저로 확인했다(위 「주말 선택 창의 잠자기·경마장과 밤 이야기」). 이직 면접 연락(employment readyAt)은 밤 멈춤에 넣지 않았다. 앱을 닫은 동안 흐른 시간은 범위 밖이다.
- **반복 문구(항목 9, 보고만)**: 혼자 사는 35세 판에서 회복 결산([RecoverySettlement.tsx](../../src/ui/RecoverySettlement.tsx))의 갚는 중 문장 하나가 223번 나온다. 퇴직 뒤 오늘의 한 줄(`RETIRED_DAILY_LINES`)은 기분마다 3줄인데 `DAILY_LINE_MEMORY`는 10이라 금방 되풀이된다.
- **오래 열려 있는 카드**: 29세 'connection'은 장 마감까지 열려 있다. 'continue'·'reunion-follow-up'은 기존 판에서만 그만큼 열린다. 67세 career-contact는 약 30일, 55세 career-offer는 15일 열린다. 이야기 묶음 카드는 길어야 8일이다.
- **도구**: `runLifeCards`가 18:00에 고르므로 18:20·19:20으로 옮긴 카드는 도구가 놓친 것으로 기록된다(도구 문제). 재생 기록의 장면 머리글 장소는 카드가 바꾼 장소(예: 물류센터)보다 먼저 읽혀 「집」으로 적힐 수 있다. 캡처는 맞다.
- **월말 이야기 그림**: 회사 월말 카드(careerStory.ts의 `handoverArt` = `src/assets/events/lifeBills.jpg`)는 집 책상과 밤 창밖을 그린 그림이다. 이번에 15:30 회사로 옮겨 시간·장소와 그림이 어긋난다(전에는 07:01 집이라 장소만 맞았다). 회사 오후 그림이 필요하다(그림 작업 담당 할 일).
- **배포**: 항목 1의 `nightStory` 입력과 항목 4의 `withdrawn` 상태는 서버와 클라이언트를 함께 배포해야 한다. 서버만 먼저 나가는 것은 괜찮지만 클라이언트만 먼저 나가면 서버가 입력·저장을 거절한다.
- **#47 재생에서 본 것(고치지 않음)**:
  - 시계 옆 장소가 밖에서 먹는 생활 카드(18:20 무렵)에도 「집」이다. (고침: 위 「밖에서 벌어지는 생활 카드의 장소」)
  - 55세 「같이 동네 한 바퀴」는 장소만 「동네」이고 시각은 평일 09:00 그대로다. (시각은 넘겨 줌, art 병합 뒤 다시 확인)
  - `stories/passbook.ts:56`의 「주말에 간다」, `returned.ts`의 returned-left 18:40은 다른 작업 폴더(codex/v2.1-bridge-impl)가 고치는 파일이라 두었다.
  - 재생 도구의 findings가 「집에서 맞을 아침」(19:00)을 아침 카드로 잘못 잡는다. (도구 고침)
  - alone-employed 29세 05-27 12:20 「점심을 거른 동료」와 13:20 「야근 수당이 들어왔다」가 한 시간 안에 붙는다.
  - 결산 한 줄의 되풀이는 세 판 모두 13~15건이다(#49에서 고침, 위 측정표).
- **결산 한 줄 (#49)에서 남긴 것**:
  - 이야기 카드와 다1~3(대본의 화면 사실)은 엔진이 모른다. `cardToday`는 생활 카드와 갈림길만 센다.
  - 가게 알바는 20:00 결산 뒤에 벌어져서, 직전 결산 뒤 장부의 `shopShift`를 다음 결산의 사실로 본다.
  - 재직 판의 월급날 묶음(「월급날이라 치킨을 시켰다. 반반으로.」 등)은 사건 묶음이라 갚는 중인 날에도 먼저 나온다. 그날 회복 결산은 예전 고정 문장을 쓴다.
  - 문장 확인 요청(고치지 않음): 공통 층 retired-big-down의 「크게 빠졌다. 내 결재로 산 주식이다.」는 직장 말(결재)이라 29세 무직 판에도 나온다. 스스로 정했다는 농담으로 읽히지만 대본 1절의 「일터가 없는 모든 판에 참인 말」에 맞는지 메인이 본다. 「스물아홉에 시작해…」 같은 나이 문장은 67세 층에만 있어 괜찮다.
- **#47 남은 문제 결정에서 남긴 것**:
  - 55세 「같이 동네 한 바퀴」를 마지막 출근 뒤로 미룰지: (#50에서 고침) 새 판은 같은 날 저녁 19시, 글도 저녁으로 바꿨다.
  - 재직 판 회사 점심(12:00~13:00)에 뜨는 바깥 카드: (#50에서 고침) 새 판 재직 판의 out·daytime은 점심 창을 뺐다.
  - 생활 카드 창이 열려 있으면 배경 장면이 어둡게 덮여 골목이 거의 보이지 않는다(기존 창 모양). 장소 확인은 시계 옆 글과 장면 이름으로 했다.
  - art 병합 뒤 다시 볼 것: 낮(09:00·15:03) 생활 카드·55세 산책의 골목이 낮·날씨 판으로 나오는지.

- **#50에서 남긴 것**:
  - 45세 카드 부족: 대본 13의 8장으로 고쳤다(재직 35~38장, 가장 긴 공백 평균 15.9). 무직 45세 11월은 평균 1.4장으로 아직 얇다. 55세 희망퇴직 1월 2.8장.
  - 결산 문장 7번: 대본 13의 pnl-flat 4줄로 고쳤다(매일 거래 최대 5).
  - 45세 새 카드 8장의 그림(`src/assets/events/cards/<id>.webp`)이 들어오면 lifeCardArt.test.ts와 life-cards-v3-check.mjs의 `artOf`가 실패한다(그림이 있는 카드를 도트로 기대함). 두 곳을 webp도 보게 고친다.
  - `overtimeToday`는 지금 흐름에서 결산 때 늘 거짓이다(야근이 20시 결산 뒤에 열림). work-day 1번 문장은 그래서 늘 조건을 통과한다.
  - 55세 산책 카드 그림(parkArt, `src/assets/weekend/park.png`)은 낮 공원이다. 저녁 대체 그림이 없다(그림 작업 담당 할 일). 기존 판 저녁 tea-walk도 같은 그림을 쓴다.
  - 「평일 오전」 말이 남은 곳(범위 밖, 고치지 않음): chapterInterludeClips.ts:295, earlyRetirement.ts:244·261, blindDateCards.ts:240 「혼자 보낼 오전을 생각했다.」
  - 새 카드 28장의 그림 설명(draw)은 대본 그대로 마침표로 끝난다.
  - life-cards-v3-check의 카드 창 뒤 배경은 어둡게 덮인다(기존 창 모양, 위와 같음).

## 다음에 할 일

1. 독립 검수(후보 12·15 포함)를 이 브랜치의 빌드로 맡긴다.
2. #50: art 브랜치 병합 뒤 새 카드 28장의 그림이 도트 대체 그림 대신 뜨는지 `tests/life-cards-v3-check.mjs`의 `age55-new`·`age67-new`·`age67-daytime`으로 다시 본다. draw 16장이 겹치면 대본 11의 10절 글을 따른다.
3. 대본 13: 45세 카드 그림 8장이 들어오면 lifeCardArt.test.ts와 life-cards-v3-check.mjs의 `artOf`를 webp도 보게 고친 뒤 `age45-longest`·`age45-new`·`age45-out`·`age45-office`로 수채화가 뜨는지 본다.
