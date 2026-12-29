# 2.1 결과를 일이 벌어진 곳에서 보여 주기: 독립 검수

## 독립 검수

검수자: tester (제작에 참여하지 않음). 기준 origin/main 5c7b791ae62a66b5f6864f7b91451cbc700e6d4e, 작업 HEAD 25e7e86b271f86b1c7bcc7e032c118d2b02c128b, 빌드는 같은 소스의 out/chapters. 캡처는 `docs/screens/game-2.0/v2-1-review/result/`.

### 통과 (390x844, 320x568 모두 `LIFE_WIDTH=<폭> node tests/life-cards-v3-check.mjs` PASS)
- 헬스장 회원증(gym-pass, 19:55 선택): 시계가 멈춘 채 읽히고 장소 「헬스장」 20:15, 장면 위에 문구와 -150,000원이 같이 보인다. 닫으면 원래 장면과 결산이 끊기지 않고 이어진다. 읽는 시간은 닫을 때 건너뛴다. (`place-result-after-390.png`, 이전은 `place-result-before-390.png`)
- 돈이 들지 않는 선택은 금액 줄이 없고, 읽는 중 새로고침해도 금액이 두 번 빠지지 않는다 (reopen-after-refresh).
- 장소 시계 라벨과 그림이 맞는 사례: leaf-robot(저녁 골목), janggi-coffee(낮), old-me-mail, empty-kimchi-box.
- 기존 자동 검사 통과(메인 보고): employment, early-retirement, lunch-bet, life-cards-v3, returned-story, three-days, proof-room-story, bridge-scenes, passbook-story, friday-night-story, chapter-clock-rules.

### 결함
1. (중간) fire-alarm 「문을 두드린다」(fire-alarm:1)가 `LIFE_RESULT_PLACES`에 없어 결과 문구가 집 책상 장면, 시계 라벨 「집」 19:20 위에 나온다. 문구는 「옆집 문을 두드렸다」인데 장면이 집이라 어긋난다. 같은 카드의 fire-alarm:0은 placeHallway를 쓴다. 제안: fire-alarm:1도 placeHallway에 연결. 재현: 45세 시드에서 fire-alarm 카드 두 번째 선택. 캡처 `result/defect-fire-alarm-home-390.png`.
2. (낮음) 320 폭 age45-out(leaf-robot, 저녁 골목)에서 4줄 문구가 하단 「내 투자 0원」 패널 일부를 덮는다. 장소·시간 불일치는 아니다. 캡처는 작업 폴더 out/tmp/qa/shots320/age45-out-after.png(저장소 밖, 비추적).

### 매핑 검토 (resultPlaces.ts, 코드와 카드 문구 대조)
- 장소 어긋남 없음: fire-alarm:0, laundry-coat:0, library-card:0, 대부분의 헬스장·병원·식당·카페·공원·장례식·친구 방·찻집·낮 결혼식·건널목(13~14시)·장기·종이비행기.
- 표현만 어색한 곳: janggi-coffee 라벨 「공원 정자」에 일반 공원 그림, wrist-band 「건물을 한 바퀴」 뒤에 골목 그림.
- 미확정 위험: out 시간대 카드(blood-donation, song-contest, free-tissue, library-card, laundry-coat 등)는 18~22시에도 뜰 수 있는데 해당 장소 그림에는 낮 한 종류뿐이다. 실제로 밤에 뜬 화면은 확인하지 못했다. 알려진 한계(지안의 저녁 재회와 늦은 이웃 만남에 낮 공원)와 같은 종류다.
- 일부 선택만 연결된 카드(paper-plane:0, weekday-lunch, gym, checkup, library-card:1, laundry-coat:1, friend-cast:1, fish-bread)의 나머지 선택이 집·사무실로 떨어지는지는 전수 확인하지 못했다. fire-alarm:1과 같은 문제가 더 있을 수 있다.

### 미검증 (통과로 적지 않음)
- 연속 탭, Enter 키 입력과 초점 이동, 늦게 불러지는 그림, 모션 줄이기를 끈 상태의 퇴장 연출: 코드(`close()` 중복 방지, autoFocus, aria-label)만 읽었고 실제 조작은 하지 못했다.
- 카드 마감으로 멈춘 화면과 다시 뜨는 알림(heldChoice), 시계 요약(주목 종목, 출구3 점심, 결산 문장 확장)의 실제 화면.
- 이야기 카드와 소개팅 선택의 결과 장소(storyChoiceResultPlace, blindDateChoiceResultPlace)의 실제 화면. 코드로만 봤다.
- BlindDateCard 확인 미리보기 경로 제거, blindDate.ts의 resultPlace, lifeStoryBundle.ts의 reunionWalkPark, WeekendPlaceCard의 겨울 경마장 그림은 실제 화면을 보지 못했다.
- tests/life-playthrough.mjs의 bankrupt-dating, alone, long-partner, hidden-contact, big-loss, 그리고 test:design(메인이 실행 중).

### 근거 연결
- `handoff/ui-evidence/v2-1-result.json`: PlaceResult 한 행동. 직접 확인한 것은 생활 카드 선택 경로의 외형과 흐름뿐이다.
- v2-1-life.json, v2-1-market.json의 changes 지문은 갱신하지 않았다. 위 미검증 파일의 동작을 직접 보지 못해 지문만 새로 찍는 일은 하지 않았다. 메인 판단 필요.

## 2차 검수

기준 커밋 `5c7b791ae62a66b5f6864f7b91451cbc700e6d4e`, 작업 HEAD `8af4ba1cd6ef5d5b61933a63747c6f23890070e6`. 검수자는 제작에 참여하지 않은 tester.

판정: 조건부 통과. 필수 흐름은 통과했고 낮은 심각도 결함 1건이 남았다.

### 확인한 것
- 생활 카드 결과 화면: 빠른 두 번·세 번 탭, 실제 Enter, 실제 Space(키 문자 포함), 읽는 중 숨겼다 돌아오기, 새로고침 뒤 금액 중복 없음, 390·320 폭. 모두 통과.
- 시계 멈춤 재알림, 시계 요약(큰 변동 종목), 자동 진행 켬·끔, 20시까지 진행, 정산: 통과.
- 이야기·경마장: returned-story-play, weekend-race-play 통과. 경마장 BGM, 효과, 건너뛰기, 재진입, 새로고침, 줄인 움직임, 390·320 포함.
- 디자인 시험 40건 통과. 카드 시험은 390·320 줄인 움직임에서 통과(결과 문구, 쓴 돈 줄은 돈을 쓸 때만, 장소 그림, 읽는 동안 시간 멈춤).
- 1차 결함 1(fire-alarm:1이 집으로 나옴): 수정 확인. `fire-alarm-hallway-390.png`에서 19:30 아파트 복도와 문구가 맞는다.

### 남은 결함
- 낮음: 320 폭에서 결과 문구가 4줄이면 아래 "내 투자" 패널 윗부분과 겹친다(age45-out). 2줄 문구도 winter-evening-messages에서 살짝 겹친다. 글자는 잘리지 않는다. 수정하면 `life-choice.css`의 지문이 다시 바뀌므로 증거를 갱신해야 한다.

### 어색함 기록(결함 아님)
- 직장인은 미용실·치과·정비소·안경점을 18:00~19:30에 만난다. 이미 닫았을 수 있으나 설계 주석에서 수용한 사항.
- 마트 카드(short-two-thousand, basil-pot)와 lost-wallet은 직장인에서 07:30~08:00 이른 아침 마트가 나올 수 있다.
- 하루짜리 장소 장면에 "다음에/한 달 뒤/넉 달에 걸쳐" 같은 시간 건너뛰기 문구가 있다.
- vending-two:0 공원 장면에 자판기가 없다. exercise-youngest:1 문구에 "다음 날"이 있다. phone-face-down은 22:00 선택이 22:20이 되어 막차·정산 경계와 닿는다.

### 확인하지 못한 것
- 초점 테두리: 버튼에 초점은 있으나 outline이 "none 3px"로 측정되어 눈에 보이는 초점 표시는 확인하지 못했다.
- 첫 이미지 디코딩 지연, 움직임 켬·끔 입장·퇴장 시각 비교.
- 새 장소 16곳의 그림을 카드·시간과 하나씩 대조하는 일(age45-out, fire-alarm 등 일부만 봄).
- 소개팅(blind-date-life-play)은 실행했으나 제한 시간 안에 종료 줄을 보지 못했다. 마지막 로그는 재회 단계까지 진행, 단언 실패 없음. 통과로 적지 않는다.
- 이야기·소개팅 경로의 직접 조작, three-days-play, proof-room-story-play, employment, early-retirement, bridge-scenes, lunch-bet, place-audio-shop, life-playthrough, test:ui, test:ui:standards.

### 화면 근거 검사
임시 커밋(실제 브랜치에는 커밋하지 않음)에 증거 파일을 얹어 push 검사를 돌리면 남는 누락은 `preview.js`, `preview.tsx`, `sky-capture.mjs`, `gameCommands.ts`, `lunchBet.ts`, `proofRoomText.ts` 여섯 개다. 이 파일들은 PlaceResult·LifeCard 같은 화면 부품과 직접 import로 이어지지 않아 사실대로 행동에 묶을 수 없다. `preview.tsx`는 결과 화면을 `PlaceResult`로 렌더하지 않고 다시 그린다(직접 렌더 규칙과 충돌).

## 3차 검수

- 검수자: tester-v2-1-c (제작 비참여). 기준 origin/main 5c7b791a, 작업 HEAD 353ceb2b의 `out/chapters` 빌드(다시 빌드하지 않음). Chrome CDP, vite preview, 한 번에 브라우저 하나.
- 캡처 위치: `docs/screens/game-2.0/v2-1-review/result/`

### 통과
- 결과 문구와 내 투자 판 겹침(9d26460e): age45-amount·out·short·no-panel, winter-evening-messages를 390·320에서 확인. 390은 문구 아래 712, 판 위 728. 320(높이 568)은 459.7, 472.8. 2차의 낮은 결함 해소. `age45-amount-after-390.png`, `age45-amount-after-320.png`. 문구 상자 초점 윤곽은 보류 대상이라 현재 상태(없음)만 기록.
- 지연 첫 그림: 5초 지연·캐시 끔, 움직임 줄이기 켬·끔, 150·700·2000·4000·7500ms 표본에서 문구가 바로 뜨고 장면 상태가 같음. 빈 화면·자리표시 없음. `delay-reduce-off-150ms-390.png`, `delay-reduce-off-7500ms-390.png`, `delay-reduce-on-7500ms-390.png`.
- 이야기 수정: 「줄을 긋는 밤」(1번) 문장과 이어지는 병원·장부·45→55 컷이 자연스럽게 이어짐(`story-line-night-390.png`). 해원 판·지안 판 「전할 소식」 첫 문장이 앞선 통화와 선택지에 맞음(`story-haewon-news-390.png`, `story-jian-news-390.png`). 목록 1~10, 12~14, 16~18, 21, 22번은 코드와 글자 그대로 일치.
- 새 인연 카드 4종 임시 저장 재생 통과. 칫솔 `partner-toothbrush-after-390.png`, 벤치 `partner-bench-after-390.png`.

### 실패
- 없음. 막는 결함 없음.

### 낮은 심각도·취향
- placeDiner(촬영 조명·삼각대)가 평범한 점심 식당(weekday-lunch:0)과 반찬 가게에도 쓰임.
- partner-one-glasses:0 「뭘 시켰는지는 나와 보고 알았다」에 샤브 그림이 이미 보임. partner-toothbrush 마트 장면에 칫솔 없음, partner-bench는 사람·머그가 없음.
- meetup:0 「고깃집」이 일반 식당 그림. 길고양이·화재경보 장면에 고양이·상자 없음. christmas-cake 선택 1(편의점) 장소 매핑 없음(미확정).

### 미검증
- 캐시에 없는 다른 장소 그림이 늦게 오는 경우, 150ms 이후 움직임.
- 목록 11(점심 내기 설득 문장 반복), 15, 19, 20번의 연락 문구는 코드 대조 없이 화면 재생으로만 확인.
- exit55jian이 여러 경로 연속 실행 중 한 번 폴링 오류(3월 19일 21:07)로 실패했고 단독 재실행은 통과.
- 메인 회귀 `out/regress-353ceb2b/`의 three-days-play는 tests/three-days-play.mjs:539 폴링 실패(읽지 않은 메시지). 메인 소관이라 기록만 함.

### 증거 파일
- `handoff/ui-evidence/v2-1-{life,market,result}.json`: 새 지문(draft 기준), author dhkim1522, 삭제된 preview.*·sky-capture.mjs 제거, 증거가 없던 파일을 행동에 추가. result의 reviewer만 tester-v2-1-c로 바꿨고 life·market의 reviewer와 검수문은 기존(a, b) 그대로다. 커밋 뒤 `scripts/policy/ui.mjs` 검사는 메인이 확인.

### 3차 검수 보완 (tester-v2-1-c, 기준 5c7b791a)

- 생활비 표(RecoveryBudget): 55세 수첩 자산 탭과 67세 장 사이 도착 화면을 마이너스·여유 저장으로 390·320에서 확인했다. 레이블, down 색, 한 줄 표기 통과. 캡처 `docs/screens/game-2.0/v2-1-review/life/{390x844,320x568}-{notebook55,arrival67}-{neg,ok}.png`. 낮은 심각도: 55세 마이너스 저장 부제의 현금이 절댓값으로 나온다.
- 결산 창(RecoverySettlement): 파산 당일 문장·닫기는 화면 확인. 갚는 날·다 갚은 날 문장은 단위 검사만(recoverySettlementLine, recoveryPlay 16개 통과).
- ChapterEnding 한 줄: 화면 미확인(완료한 삶 기록 주입 필요). recoveryMemories 단위 검사만.
- blindDate·placeScenes·blindDateWindows·stories·lifeCardsV3 단위 검사 5파일 138개 통과. 이야기 11(제안 글은 덜 쓴 글 우선, 장당 5개), 15, 20은 코드·검사로 대조. 19는 문구가 문서에 없어 미확인.

### 4차 확인

tester-v2-1-d, 기준 origin/main 5c7b791a, 검수 빌드 HEAD f1c99e46(`out/chapters`). 제품 코드와 검사는 바꾸지 않았다.

- 수첩 자산 탭(55세): 마이너스 저장의 부제는 「현금 −80,000,000원 + 주식 평가 142,000원 · 지금 기준 예상」, 여유 저장은 「현금 4,803,600원 + …」으로 변화 없음. 390×844·320×568에서 가로 넘침 없음. 부제는 두 폭 모두 두 줄로 나뉜다(넘침 아님, 취향 의견). 3차의 절댓값 지적은 해소. 캡처 `docs/screens/game-2.0/v2-1-review/life/{390x844,320x568}-notebook55-{neg,ok}.png`.
- 결산 창: 갚는 날(「남은 채무를 갚고 있어요」, 남은 채무 40,000원)과 다 갚은 날(「다시 매수할 수 있어요」)을 67세 저장으로 직접 열어 확인. 두 폭 넘침 없고 320에서 스크롤되며 닫기가 보인다. `life/d-settle-{repaying-390,repaying-320,cleared-390}.png`.
- 지켜보기 버튼: chapter-clock-rules-check 통과(2회). 버튼 위치와 상단 칩 「지켜보기 하루 동안 +0.6%」 확인(`life/d-watch-*.png`).
- 카드 선택: lunch-bet-play join 통과, 같은 창에서 선택, 결과, 확인 흐름 확인(`life/d-lunch-*.png`).
- 확인(HEAD, 390×844): 평일 점심 첫 선택은 국숫집 장면에서 결과가 뜬다(`docs/screens/game-2.0/v2-1-review/life/d-lunch0-result.png`). 선택 버튼 166x56, 현금 부족 비활성은 헬스장 등록권(현금 1,000원)에서 「등록한다 −15만 원」만 꺼지고 「보유 현금이 부족해요.」가 뜬다(`d-lunch-poor-pick.png`). 같은 값의 점심 두 선택은 가장 싼 선택을 막지 않는 규칙이라 꺼지지 않는다. 새 판에서 지안과 사귀는 45세 공원 벤치 카드는 「알려 준다」(`d-dating-midlife-390.png`), 구판 시장은 원문 「안부를 전한다」다.
- 확인(재주행 353ceb2b, 390×844): ChapterEnding.tsx와 ChapterInterlude.tsx는 HEAD와 diff가 없다. 67세 big-loss 마지막 화면 3장(아침 컷, 일대기, 투자 기록)에 넘침·잘림이 없고 버튼 4개(랭킹 보기, 나이별 투자 성적, 일대기, 완료)가 보인다(`life/d-ending-bankrupt-390.png`). 파산·빚 기록이 있는 삶인데 아침 컷은 지안 이야기만 하고 파산을 언급하지 않는다(취향 의견, 결함 아님). 55세 도착 「지난 장 결산」 카드는 `life/d-interlude-arrival55-390.png`.
- 지켜보기 행의 이전 캡처는 이전 빌드 `watch-before-390.png`(버튼 없음), 이후는 `d-watch-button-390.png`다.
- 미확인: 320 폭의 ChapterEnding과 지난 장 결산 카드는 열지 않았다(재주행이 390 전용이고 완료 저장 주입 경로가 없다). 장 일정 화면은 별도 캡처 없이 검사 통과로만 확인했다.
- 확인(story-cards 시안 카드, 390·320): 점심 내기 제안·결과와 수익 인증방 공지 카드를 BlindDateCard로 직접 열어 읽었다. 결과 문장의 조사가 맞고 320에서 잘림이 없으며 카드 틀은 실제 캡처 `life/d-lunch-result-390.png`와 같다(`docs/screens/game-2.0/story-cards/{offer,result,room}-390.png`). 「여덟 시 십 분의 공지」는 실제 재생 캡처에서 보지 못해 실게임 등장은 미확인이다. 「새벽종 인증 1관」 카드는 이전 빌드 재생에서 확인했다.
- 확인(매수 주문, 재주행 353ceb2b, 390×844): 주문 화면의 예상 752원, 사용 가능한 현금 1,516,353원, 주문 후 잔액 1,515,601원이 로그와 맞고 버튼은 「1주 매수」다(`docs/screens/game-2.0/v2-1-review/market/d-buy-executed-390.png`). 매도 체결은 재주행에 매도 기록이 없어 미검증이다.

### 5차 확인

tester-v2-1-e, 기준 origin/main 5c7b791a, 검수 빌드 `codex/v2.1` 8de408c5(가~다와 라의 일부는 바로 앞 3b27e7dc 빌드, 이후 제품 차이는 상장폐지 기사 문장 되돌림뿐). 은퇴 준비 설명의 「신용 빌린 돈」, 뉴스 목록, 첫날 안내는 그 뒤 빌드의 캡처로 확인했다. 제품 코드는 바꾸지 않았다. 캡처는 `docs/screens/game-2.0/v2-1-review/final/`.

- 주식창: 상세 → 주문 → 뒤로 → 다시 주문에서 창 윗선이 390에서 96, 320 큰 글씨에서 78.77(같은 비율)로 그대로다. 주문 중 손잡이를 끌면 닫히고 다시 열어도 96이다. 저장 중에는 X와 끌기로 닫히지 않는다. 알림은 검사용 노드를 넣어 확인했다(실제 알림을 기다려 본 것은 아니다). `order-390.png`, `../../sheet-size/alert-390.png`.
- 신용 갚기와 갚기 완료: 내 주식에서 들어가 창 자리·머리줄·닫기가 주문과 같다. `repay-390.png`.
- 창 자리: 저녁 생활·상점·나가기 확인 창의 좌우 여백 12, 폭 366. 확인 창은 가운데에 뜬다. `evening-life-390.png`, `wardrobe-shop-390.png`, `exit-confirm-390.png`.
- 아래 버튼: 가게 「퇴근하기」 390에서 56.0, 320 큰 글씨에서 45.9(같은 비율). 경마 아래 버튼도 같은 크기이고 겹침이 없다. `shift-390.png`, `race-390.png`.
- 자산 탭: 네 줄이 접힌 채 시작하고 390·320·320 큰 글씨에서 펴고 접힌다. 7,342,800 + 602,800 − 3,000,000 = 4,945,600으로 총자산과 맞다. Tab으로 각 줄에 초점선이 보인다. `assets-390.png`, `assets-open-390.png`(메인이 Tab·Enter로만 펼쳐 찍고 검수자가 판정).
- 결산: 보유 종목·매도는 접히면 합계, 펼치면 종목별이다. 상장폐지·반대매매·월급은 접힌 상태에서도 보인다(반대매매·월급은 `calm-assets` 캡처로 판정). 펼친 채 닫아도 다음 결산은 접혀서 열린다. `settle-390.png`, `settle-open-390.png`.
- 용어: 돌아온 뒤 요약, 장 사이 결산, 회고, 상점, 경마에서 「주식」「현금」 표기를 확인했다. `back-390.png`, `interlude-390.png`, `ending-390.png`.
- 뉴스 목록 「보유 종목」과 첫날 안내 「내 주식」: 같은 저장의 전후 캡처로 판정했다. `news-{before,after}-390.png`, `coach-{before,after}-390.png`.
- 미확인: 위로금 줄은 화면에서 보지 못하고 코드로만 읽었다. 상장폐지 결산은 320 큰 글씨로 열지 않았다.
- 결함으로 보지 않은 의견: 320에서 펼친 결산의 마지막 줄 위에 스크롤 안내 표시가 겹친다(스크롤하면 보인다). 결산 날짜 머리글이 Tab 초점을 받는다. 총자산 스크롤 영역의 초점선은 브라우저 기본값이다. 돌아온 뒤 요약의 「내 자산」, 회고의 「최종 순자산」은 용어표에 없는 표기다.

### 6차 확인

tester-v2-1-f, 기준 origin/main 5c7b791a, `codex/v2.1` 6d14e140에 창 자리 변경을 더한 빌드. 제품 코드는 바꾸지 않았다. 390, 320, 320 큰 글씨에서 확인했다. 캡처는 `docs/screens/game-2.0/v2-1-review/final/`.

- 「오늘의 생활」: 윗선이 메뉴 창과 같은 자리(390에서 100, 320에서 82.1)이고, 목록에서 할 일을 골라도 움직이지 않는다. 내용이 길면 창 안에서 스크롤되고 버튼에 닿는다. `evening-detail-390.png`, `evening-detail-320-large.png`.
- 돌아온 뒤 요약: 양옆 여백 12. 결산 위에 떠도 먼저 초점을 받고 뒤로 가기로 먼저 닫힌다. 320 폭의 여백 비율은 이후 메인이 같은 검사에 더해 확인했다. `back-summary-320.png`.
- 확인 창: 나가기와 새로 시작이 세 크기 모두 세로 가운데에 열린다. Esc, 바깥 누르기, 취소로 닫히고 초점이 돌아온다. 본문이 아주 길어도 화면을 넘지 않고 스크롤된다.
- 미확인: 할 일을 마친 뒤의 완료 화면은 자리를 따로 재지 않았다(같은 창, 같은 규칙). 지난 소식 카드는 같은 규칙을 쓰는 요약 창으로만 쟀다. 긴 내용은 검사용으로 넣은 글이다. 1.0은 선택자가 2.0으로 한정된 것만 확인했다.
