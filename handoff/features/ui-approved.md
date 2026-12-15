# 같은 행동의 화면 통일

2026년 12월 15일 · 공개 웹 2.0 · 기준 `7229ecb` · [전체 경로 조사](ui-parity-audit.md) · [비교 시안](ui-reuse-guard.md)

## 최종 결정

- 저녁 약속은 기존대로 상단 시작 시각 옆에 소요 시간을 둔다. 버튼에는 행동과 금액만 보인다. 같이 먹으면 90분과 28,000원을 쓰고 집에 가면 두 비용 모두 없다. 소개팅의 수락과 거절은 같은 남색으로 표시한다.
- 내 정보의 금빛 밑줄과 글씨색을 일반 탭의 기준으로 쓴다. 시작과 플레이 중의 내 모습, 오늘의 생활, 가계부도 같은 조작을 쓴다. 자산 탭의 금액을 유지한다. 상점 상품 필터와 증권 하단 페이지 이동은 각각의 기능을 유지한다.
- 나머지는 비교 시안의 추천안을 적용한다. 뉴스와 최근 소식의 같은 기사에서 제목을 먼저 읽는다. 기사 본문을 여는 일정과 복귀 요약에도 같은 기준을 적용한다. 종목 행과 장면 시계는 원래 표시를 유지한다.
- 아이디는 입력한 글자를 보여 준다. 중간 공백으로 다른 계정명이 만들어지지 않도록 가입·로그인·비밀번호 재설정에서 같은 오류를 표시한다. 대소문자 처리와 앞뒤 공백 정리는 기존 인증 규칙을 따른다.

## 이어지는 플레이

| 시작과 다음 행동 | 지켜야 할 결과 |
|---|---|
| 새 게임 → 내 모습 → 시작하기, 내 정보 → 내 모습 → 착용 → 닫기 | 시작 전 임시 선택과 시작 후 즉시 저장 유지 |
| 퇴근 → 저녁 또는 소개팅 → 결산과 다음 일정 | 선택은 한 번만 확정하고 시간·지출·예정 비용을 기존대로 기록 |
| 오늘의 생활 → 상세 → 뒤로 또는 부업 시작 → 퇴근 | 목록 복귀와 경과 표시, 시급 정산을 유지 |
| 주식 → 기사 → 관련 종목 → 뒤로 | 읽음, 필터, 스크롤과 초점 회복. 보유 종목은 평가손익, 발견은 오늘 등락 |
| 일정과 복귀 요약 → 기사 → 닫기 | 원래 목록으로 돌아간다. 발표 전 종목 행은 종목으로 이동 |
| 랭킹 → 로그인 → 새 비밀번호 → 뒤로 | 입력 오류를 고치거나 로그인으로 돌아간다. 중복 확인은 가입에서만 사용 |

## 같은 조건의 전후 화면

브라우저의 기본 글자 배율로 저장·시각과 조작 조건을 맞췄다. 상세 경로는 [검수 근거](../ui-evidence/ui-approved.json)에 있다. 저녁 약속, 일상 시계와 35세 아침의 비교 자료는 변경 전후 PNG가 각각 같다.

| 플레이 장면 | 기준판 | 적용판 |
|---|---|---|
| 저녁 시간은 상단 유지 | [이전](ui-approved/before/dinner.png) | [적용](ui-approved/after/dinner.png) |
| 소개팅 두 답을 동등하게 | [이전](ui-approved/before/story.png) | [적용](ui-approved/after/story.png) |
| 시작할 때 상의 선택 | [이전](ui-approved/before/setup.png) | [적용](ui-approved/after/setup.png) |
| 게임 중 상의 선택 | [이전](ui-approved/before/wardrobe.png) | [적용](ui-approved/after/wardrobe.png) |
| 자산의 수입·지출 | [이전](ui-approved/before/assets.png) | [적용](ui-approved/after/assets.png) |
| 오늘의 생활 | [이전](ui-approved/before/evening.png) | [적용](ui-approved/after/evening.png) |
| 선택과 키보드 초점 | [이전](ui-approved/before/empty.png) | [적용](ui-approved/after/empty.png) |
| 상점 필터와 빈 상태 | [이전](ui-approved/before/shop.png) | [적용](ui-approved/after/shop.png) |
| 뉴스 | [이전](ui-approved/before/news.png) | [적용](ui-approved/after/news.png) |
| 최근 소식 | [이전](ui-approved/before/recent.png) | [적용](ui-approved/after/recent.png) |
| 일정에서 확인한 발표 | [이전](ui-approved/before/schedule.png) | [적용](ui-approved/after/schedule.png) |
| 돌아왔을 때 소식 | [이전](ui-approved/before/away.png) | [적용](ui-approved/after/away.png) |
| 보유한 종목 | [이전](ui-approved/before/stock.png) | [적용](ui-approved/after/stock.png) |
| 발견에서 같은 종목 | [이전](ui-approved/before/discover.png) | [적용](ui-approved/after/discover.png) |
| 간단 가입 | [이전](ui-approved/before/signup.png) | [적용](ui-approved/after/signup.png) |
| 로그인 | [이전](ui-approved/before/login.png) | [적용](ui-approved/after/login.png) |
| 새 비밀번호와 뒤로 | [이전](ui-approved/before/reset.png) | [적용](ui-approved/after/reset.png) |
| 하루 시계 | [이전](ui-approved/before/clock.png) | [적용](ui-approved/after/clock.png) |
| 35세 첫 아침 | [이전](ui-approved/before/interlude.png) | [적용](ui-approved/after/interlude.png) |
| 1.x 저장의 단계별 도움말 | [이전](ui-approved/before/coach.png) | [적용](ui-approved/after/coach.png) |

## 자동 검수와 재현

- Chrome 320×568, 360×780, 390×844. 새 게임과 플레이 중의 착장, 키보드와 닫기, 화면 읽기 크기, 계정·순위, 종목과 매매, 일정을 확인했다. 계정 요청은 모의 응답을 사용했다. 실제 회원이나 계정은 변경하지 않았다.
- 이전 공개판 `index-DClyWbds.js`에서 29세 미래칩스 1주를 44,650원에 매수한 뒤 같은 주소와 캐시로 적용판을 열었다. 1주를 더 사서 다시 연 결과 2주, 잔액 4,885,700원, 시세, 장부 두 건과 08시 시각이 유지됐다.
- 두 부업의 59분에서 60분 전환과 90분 퇴근 시 2만 원 정산을 확인했다. 주말 경마의 관전·베팅·결과 및 복귀를 확인했다. 음악과 효과음은 재생 이벤트를 검사했다.
- 기사가 나온 직전과 직후의 종목 가격을 이번 시장 규격과 다른 값으로 고정해 두었던 검사를 수정했다. 같은 저장에서 기준판과 적용판의 발표 직전 가격은 34,450원, 발표 가격은 32,150원으로 같았다. 시장·주문·저장 코드는 변경하지 않았다.
- 1.x의 구형 `onboard-check.mjs`는 새 게임에 단계별 말풍선이 뜬다는 전제에서 실패한다. 기존 새 게임도 이 단계별 안내를 시작하지 않는다. 변경된 부분은 `legacy-stock-coach-check.mjs`로 기존 단계형 안내를 재현해 첫 세 종목 강조와 상세 진입·뒤로 복귀를 전후 빌드에서 확인했다. 1.x 전체 온보딩을 통과로 집계하지 않는다.

이전 버전으로 빌드한 정적 파일 폴더를 `OLD`에 지정한다. 각 명령은 별도로 실행할 수 있다.

```sh
npm run build:chapters
npm run test:ui:full
node tests/chapter-reading-scale-check.mjs
TAB_BEFORE_BUILD="$OLD" node tests/chapter-tab-parity-check.mjs
NEWS_FIXTURE=out/news-save.json node tests/chapter-news-return-check.mjs
NEWS_FIXTURE=out/news-save.json MARKET_BEFORE_BUILD="$OLD" MARKET_AFTER_BUILD=out/chapters node tests/chapter-market-row-compare.mjs
RECOVERY_KEEP_SW=1 RECOVERY_COMPAT_OLD_BUILD="$OLD" node tests/chapter-recovery-compat-check.mjs
node tests/chapter-account-copy-check.mjs
node tests/chapter-reopen-life-events-check.mjs
node tests/side-job-timer-play.mjs
node tests/weekend-race-play.mjs
```

## 독립 검수

`parity_qa`가 Chrome의 `index-BKHyF-OG.js`, `index-DLAz3YEm.css` 빌드에서 새 게임·메뉴·내 모습, 부업과 상점, 소개팅·저녁, 계정·기사·거래·일정과 저장 이어하기 경로를 대조했다. 실제 호출부와 공통 CSS, 두 화면 폭의 캡처, 키보드 초점과 입력 오류, 저장 중 비활성 상태와 필터 가상 요소의 측정값을 확인했다. 상세 결과는 [행동별 기록](../ui-evidence/ui-approved.json)과 위 비교 화면에 남겼다.

390px에서 00시 25분 일정의 발표 예정 행을 직접 눌렀다. 메뉴가 닫히고 [미래칩스 상세](ui-approved/pending-stock.png)가 가림 없이 열렸다. 재현된 결함은 없다. 긴 기사 제목을 끝까지 읽을 수 있게 되어 종목 상세의 스크롤 거리가 늘 수 있다. 실제 기기 키보드와 음향의 청감은 확인하지 않았다.

## 검수 중 수정

- 390px에서 종목 행이 68px에서 49px로 줄어든 현상을 고쳐 기존 크기를 확인했다. 생활 탭의 키보드 초점과 빈 상태의 색상도 공통 기준으로 맞췄다. 기상 시각은 굵게, 날짜는 날짜 요소로 복원했다.
- 320px의 터치 스크롤과 계정 재설정 뒤 로그인 복귀를 실제 동작으로 검사한다. 예전 접근 이름을 찾던 레이아웃 검사를 새 목적지 이름으로 고쳐 70개 경로를 다시 통과했다.
- 게임 840건, 정책 24건, UI 기준 검사와 타입 검사 통과. 320·360·390px 가독성 33건, 착장·저장과 상점 27건, 320/390 탭·필터·빈 상태와 기사·종목·시계 비교 통과. 320px 소개팅 수락과 비용 부족 시 대체 경로, 390px 수락 경로가 모두 은퇴 이후 엔딩까지 이어졌다.
- 2.0 공개 웹만 배포한다. 배포 직후 버전 확인과 공개 주소의 검수 결과는 별도 배포 기록에 남긴다.
