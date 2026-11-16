# 테스터 인수인계

테스트 서브에이전트가 읽는 인수인계. 서브에이전트는 맡을 때마다 새로 불려 최신 main의 임시 폴더에서 일하고, 끝낼 때 이 파일의 "지금 할 일"과 진행 기록을 고쳐 함께 올린다. 공통 규칙은 [TEAM.md](../TEAM.md), 기획은 [GAME_DESIGN.md](../GAME_DESIGN.md)와 [ROADMAP.md](../ROADMAP.md).

## 테스터가 하는 일

1. **일 하나가 끝날 때마다**(메인 세션이 맡김): 그 기능을 실제 게임에서 열어 기획서 규칙대로 되는지 확인하고, 화면을 캡처해 메인 세션에게 보고한다.
2. **버전이 끝날 때**: 로드맵의 끝 기준을 점검하고, 처음 시작부터 하루를 끝까지 해 본다.
3. **날마다 한 번**: `npm test` 전체와 주요 화면 캡처로 예전에 되던 것이 깨졌는지 본다.
4. 고치지 않는다. 찾은 문제는 메인 세션에게 보고한다(무엇이, 어떻게 하면 보이는지, 캡처, 기획서의 어느 규칙과 다른지, 누구 몫으로 보이는지).

## 도구

- 게임: `npm run dev` 또는 `npm run build` 후 `npx vite preview`. 크롬 헤드리스로 캡처(창 500×900):
  `"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=500,900 --virtual-time-budget=5000 --screenshot=<파일> <주소>`
- 주소 끝 `#…`로 원하는 상태에서 시작한다(개발자 인수인계의 "확인 방법"과 시험용 도구: 시간 넘기기·바로 가기·빠르게 감기).
- 검수 시나리오와 캡처 스크립트는 `tests/`에 둔다(테스터 파일). 캡처 그림은 저장소에 올리지 않는다.
- Windows에서 Node는 `C:\Program Files\nodejs`(셸에서 못 찾으면 `export PATH="/c/Program Files/nodejs:$PATH"`).

## 받은 부탁

- (없음)

## 지금 할 일 (새 세션이 바로 이어서)

1. **날마다 회귀**: `export PATH="/c/Program Files/nodejs:$PATH"; node tests/baseline.mjs`(vitest·빌드·주요 화면 16장 캡처, 콘솔 오류가 있으면 실패). 빌드를 이미 했으면 `--quick`. 캡처는 `tests/out/baseline/`(올리지 않음).
2. **V2 검수 다시 돌리기**(`npm run build` 뒤): `node tests/v2-check.mjs`(갈림길·차 갈림길·월급날·겨울·알림 묻기·설치, 진짜 저장으로 이사까지), `node tests/notify-check.mjs`(켜 둔 동안의 알림, 약 1분), `npx tsx tests/fork-money.ts`(갈림길 돈 계산). 캡처 모음 한 장: `node tests/gallery-merge.mjs` → `tests/out/all.html`을 아티팩트로.
3. **아직 못 본 것(그림·화면이 생기면)**: 벚꽃·장마·낙엽·크리스마스 덧입히기. (사건 도감 화면, 차 안 출퇴근 장면, 특별 장면 넷은 2026-11-14 두 번째 검수에서 봄. 아래 "열린 지적")
4. **도감·특별 장면·차 다시 돌리기**: `node tests/v2b-check.mjs`(도감 진짜 클릭: 들머리→도감→층→칸→자세히→닫기→뒤로, 0개), `node tests/moment-values.mjs`·`moment-phone-cross.mjs`(특별 장면 폰 값을 같은 날 폰과 견줌), `node tests/car-days.mjs`(날별 차 장면), `node tests/dex-scroll.mjs`, `node tests/notify-payday.mjs`(월급날 알림). 모음 `node tests/gallery-merge.mjs`.

## 열린 지적 (2026-11-15 세 번째 검수, 메인에 보고함)

- 시험 꼬리표 `-art.<사건>.<단계>`가 하이픈 든 사건 id(political-theme, rights-offering, youtuber-pick, ceo-gaffe, ma-target, celeb-buy, factory-fire)로는 안 된다. `game.ts`가 꼬리표를 `-`로 쪼개 `art.political`·`theme.deny`가 된다. 그래서 유세장·엘리베이터, 윤전기·빈 금고, 유튜버 방송·구독 취소, 새벽 SNS, 단톡방·공시 돋보기, 공장 재가동의 모달 그림은 게임 안에서 못 열어 봤다(개발 몫: 구분자를 바꾸거나 `.`/`_`로 받기). 하이픈 없는 earnings(rumor·beat·miss)와 embezzle(announce·more·clear)은 단계마다 다른 그림 확인.
- 시험 꼬리표로 며칠 건너뛰면 지난 금요일 생활 카드("대학 친구들이 모인다")가 목요일 화면(그날 13:45 칸)에 한꺼번에 쌓여 나오고, 이 카드가 사건 모달보다 먼저 떠서 사건 모달이 사라진다(`-seen`을 붙이면 사건도 안 뜸). 실제 엔진은 250일 시험(player.test.ts)에서 금요일에만 나옴. 꼬리표 쪽 불편이라 우선순위 낮음(개발).
- 도감 개별 기업 칸의 그림은 종류별 대표 그림이라 29칸이 11장을 돌려 쓴다. 의도된 것(`eventArt.ts` 머리말).

풀린 것(2026-11-15 확인): 월급날 폰 잔액 = 실제 현금 7,238,000원이고 "월급 +250만 / 1일 월세 -65만" 두 줄, 특별 장면 큰 손실·대박의 주문 가능이 양수(17,400원·4,910원), 생활 카드 meetup 금요일만(엔진 시험 통과), 차 안 폰이 내 종목·등락 부호 색·차트와 맞음(강철정밀 -1.1% 파랑 하락 차트, 칩나라 +7.9% 빨강 상승 차트, 겨울 별똥위성 +6.2%), 겨울 차 출근길은 찬 하늘·잔설·성에로 가을과 달라짐.

## 검수 도구 (`tests/`)

- `lib/chrome.mjs`: 외부 패키지 없이 크롬을 원격 디버깅으로 조종(주소 열기, 글자로 단추 누르기 `clickText`·정확히 `clickExact`, 캡처, 한 장짜리 모음 만들기). `startPreview`가 `vite preview`를 매번 빈 포트로 띄우고 `srv.base`를 돌려준다.
- `deploy-check.mjs`(배포한 두 판 짧은 검수, 계정은 테스트 판에만 qa로 만들고 끝나면 지움), `alert-shot.mjs`.
- `baseline.mjs`, `v2-check.mjs`, `notify-check.mjs`, `fork-money.ts`, `gallery-merge.mjs`, `probe.mjs`(주소 꼬리표 여럿의 날짜·화면 찾기).
- **배운 것**: ① 게임은 창을 떠날 때 지금 상태를 다시 저장하므로, 저장(localStorage)을 고치려면 게임이 없는 같은 주소의 파일(`manifest.webmanifest`)로 옮겨 놓고 고친다. ② 시험 주소(`#HHMM…`)는 시계가 고정이라 시험 도구의 +10분이 움직이지 않는다. 시간을 흘리려면 `-x60`(60배; `-x600`은 한 번에 10분이라 알림·소식 판정이 건너뛴다). ③ "받을래요"는 "안 받을래요"에도 들어 있어 `clickExact`. ④ 날짜 찾기: `#1830-d7`이 11/25(월급날), `-d12`가 12/2(겨울).

## 진행 기록

- (2026-11-16 밤) **오늘 배포 짧은 검수**(실제 주소). 새 `tests/deploy-check.mjs`(테스트 판: X 가입 → Y가 X 초대 링크로 시작·가입 → X가 Y 상세에서 선물 종목·평균 매수가, 첫날 07:00 처음 안내 "출근하면 장이 열려요" → 출근하기 → 08:00 회사·매수 켜짐, 손 장면 6곳을 배포 판·이 빌드로 나란히 + 배포 묶음에 `gripPhone`·`.mitt(` 있는지, 총 자산·보유 숫자 누르기·상한가 +30.0%·종가/어제 종가·애프터 줄, 가입 전 소개 / 공개 판: 계정 없이 첫 아침·안내·출근하기·친구 소개) 32개 모두 통과. `PLAY_BASE=<테스트 판> node tests/server-play.mjs` 69개 통과(목록 접속 중, 메시지·위쪽 알림 한 줄·빨간 점·읽음, 공개 끄기 → 이름만, 차단·풀기·다시 추가). `public-check.mjs`는 공개 판에 계정을 만들지 말라고 해서 테스트 판에 돌림: 36개 중 "테스트 탭 없음" 하나만 실패(테스트 판이라 당연). vitest 269 통과. 끝나고 테스트 판 D1 qa 계정 지움(users 0), 공개 판 D1은 users 0(만든 것 없음). 새 `tests/alert-shot.mjs`(알림 한 줄이 내려온 모습을 시간마다). 알아 둘 것: 장면 캔버스는 `-still`이어도 캡처끼리 똑같지 않으니(움직임) 그림 비교는 눈으로, 배포 여부는 묶음 안 글자로. `#…-still` 화면 확인 주소에서도 생활 카드가 장면을 덮으니 `.modal[aria-label^="생활:"] button`으로 치운다. 증권 앱 탭 이름은 내 주식·발견·뉴스.
- (2026-11-16) **V3 마무리 검수**(실제 주소). ① 닫아 둔 동안 알림: 테스트 판에서 `push-real.mjs`가 가입 → 구독(fcm) → 계획 → 탭 닫기 → 80초 뒤 서비스 워커에 "[개미증권] 20:00 결산 도착. 오늘 +0원" 도착까지 통과. 마지막 "알림을 누르면 게임이 다시 열린다"만 실패했으나 합성 `notificationclick`(사용자 동작 없음)이라 `openWindow`가 막힌 것으로 보임(하네스 한계, 실제 클릭은 미확인). 끝나고 테스트 판 D1의 qa 계정 4개(남은 qai4so29p·qai52zk6p·qai5y4aep와 이번 것) 지움, users 0. ② 공개 판: `server-play.mjs` 통과 + 새 `public-check.mjs`(가입 검사 규칙·수첩 다섯 칸·설정 3탭·배경음 켜고 끔·로그아웃/다시 로그인·결산 카드 PNG 1080x1350·시험 단추 없음) 모두 통과, 공개 D1의 qa 계정 지움. ③ baseline: vitest 238·빌드·캡처 21장 통과. ④ 사계절: 새 `season-check.mjs`·`season-find.ts`(오늘 기준 -dN이 몇 월 며칠인지). 알아 둘 것: 자산이 천만 원을 넘는 날(d95 이후)은 "투룸으로 이사할까?" 갈림길이 장면을 덮으니 스크립트가 "아직은 천천히 → 확인"으로 치운다. 먼 날짜는 세계 계산에 10~60초 걸려 헤더 날짜 글이 뜰 때까지 기다린다.

- (2026-11-15) 세 번째 검수(f457902 뒤 변경): vitest 155개·빌드·baseline 16장·콘솔 오류 0 통과. 도구 고침: `startPreview`가 매번 빈 포트를 쓰고 stop이 자식까지 끝냄(원인은 다른 작업 폴더의 옛 `vite preview`가 4180에 남아 옛 빌드를 내주던 것). 새 도구 `v2c-check.mjs`(이번 검수 묶음), `art-find.mjs`, `news-find.ts`(사건별 나오는 날). 위 "열린 지적" 참조. 알아 둘 것: 생활 카드 모달은 `.modal[aria-label^="생활:"]`의 첫 단추로 치운다.

- (2026-11-14) 테스터 세션을 만들기로 함(사용자 결정).
- (2026-11-14) 두 번째 검수(V2-3 도감, 특별 장면 넷, 차 장면, 알림 글): vitest 154개·빌드·baseline 16장·콘솔 오류 0 통과. 도감 클릭 검수 통과(못 본 칸 이름 안 샘, 결말 가림, 0개 안내). 지난번 지적 중 "월급날 폰 숫자·차 장면 없음·특별 장면 확인 수단 없음"은 풀림(남은 것은 위 "열린 지적"). 새 도구 `v2b-check.mjs`, `moment-values.mjs`, `moment-phone-cross.mjs`, `car-days.mjs`, `dex-scroll.mjs`, `card-blank.mjs`, `notify-payday.mjs`. 배운 것: 클릭 직후 곧바로 찍으면 모달·카드가 페이드 중이라 빈 틀로 찍히니 1.5초 기다린다.
- (2026-11-14) 바탕 만들기와 V2 첫 검수 끝. vitest 148개·빌드 통과, 화면 캡처 스크립트와 검수 시나리오를 `tests/`에 남김. 기획서와 다른 것은 메인 세션 보고에(투룸·갈림길·알림·설치·월급날·겨울은 기획대로, 다른 점은 월급날 장면 폰 숫자·차 장면 없음·특별 장면 3종 확인 수단 없음).
