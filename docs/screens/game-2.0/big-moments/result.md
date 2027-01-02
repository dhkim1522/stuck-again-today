# #354 손익별 반응 시안

[두 화면 비교와 재생](index.html) · [도트 효과 원본 검수](effects.png) · [요청서](spec.md)

**1차 검수에서 나온 세 가지를 수정하고 빌드를 통과했다. 두 폭의 수정 후 캡처는 메인이 재실행한다.** 이 작업 폴더에서는 index.html을 바로 열 수 있다. 다른 작업 폴더에서는 아래 빌드 명령을 먼저 실행한다.

## 1차 실화면 검수 반영

메인의 out/review1.md와 out/review1.png(1000ms)를 확인했다. 현재와 중간의 확인 위치는 같았고 A와 B는 아래로 밀렸다. 확인 클릭과 종목 복귀는 정상이었다.

| 화면 | 수정 전 현재·중간의 .acts y | 수정 전 A / B | 수정 후 공통 목표 |
|---|---:|---:|---:|
| 390×844 | 570 | 575 / 573.5 | 570 |
| 320×568 | 405.4 | 409.5 / 408.3 | 405.4 |

- src/ui/style.css의 .sum과 @keyframes rise가 시안과 겹쳤다. 금액·묶음·도트·동전 클래스, 이동량 변수와 키프레임 일곱 개에 bm354-를 붙였다. 제품 CSS에서 이 접두어가 쓰이지 않으며 빌드 결과에 제품 rise와 시안 bm354-rise가 하나씩 있다.
- 기존 .sum이 더한 위 여백 12px와 상하 패딩 22px, 남색 배경을 제거했다. 중간·A·B의 내부 높이는 각각 66px(22+6+38), 78px(22+6+50), 75px(22+3+50)다. 묶음은 수정 전 102·112·109px에서 세 경우 모두 flex-basis 102px, min-height 0으로 고정했다. 캡처 검사는 102px, 금액의 투명 배경과 여백 0, 확인과 .acts의 위치·크기 차이 0을 요구한다.
- 금액만으로도 중간보다 A는 12px, B는 8px 크다. 상자 없이도 순간의 방향이 읽히도록 동전을 1.25배로 키우고 불꽃과 먼지를 넓혔다. 250ms에는 이익의 동전이 위로 6px 떠서 104%로 퍼지고 손실 먼지는 아래 양끝까지 약 104.5%로 퍼진다. 양쪽 모두 이때 불투명도 100%이며 중간에는 도트가 없다. 수정한 effects.png를 직접 확인했다. 전체 화면에서의 식별성은 메인의 250ms 비교로 재확인한다. overview는 중간·A·B 모두 250ms로 맞췄고 중간 160ms도 따로 저장한다.

## 추천은 이익과 손실 모두 A

| 안 | 큰 이익 | 큰 손실 |
|---|---|---|
| **A · 금액 먼저** | 실현 손익과 수익률 아래 빨간 금액이 위로 튀고 양쪽 위로 동전과 불꽃이 퍼진다. | 파란 금액이 내려앉고 좌우로 한 번 흔들린다. 양옆 아래로 먼지가 흩어진다. |
| B · 체결 먼저 | 매도 수량과 총액을 먼저 읽고, 확인 위에서 금액이 길게 솟는다. 동전과 세로 잔상이 붙는다. | 체결 내역 아래에서 금액이 눌렸다가 돌아오고, 세로 잔상과 먼지가 남는다. |

A에서는 손익이 맨 먼저 읽히고, 움직이는 숫자와 확인 사이에 거래 내역 두 줄이 남는다. B는 수량부터 확인하기 좋지만 움직임이 버튼에 더 가깝다. [효과 그림](effects.png)은 왼쪽 A, 오른쪽 B, 위 이익, 아래 손실이다. 실제 JSX의 SVG 경로만 따로 렌더한 것으로 화면 캡처는 아니다.

- 매수와 작은 손익은 기존 DoneView를 유지한다. 중간은 30px 금액만 360ms 한 번 움직인다. 큰 손익은 A 42px, B 38px로 표시한다. 이익은 730ms, 손실은 680ms 안에 효과가 끝난다. 움직임 줄이기는 A의 금액과 색을 유지하고 도트와 이동을 끈다.
- 확인을 움직이지 않도록 기존 체크 56px, 여백 8px, 손익 한 줄 28px와 간격 10px를 합쳐 102px를 사용했다. 금액과 수익률을 한 번씩만 표시한다. 기존 확인 버튼과 콜백을 유지했다. 실제 좌표 대조는 캡처 도구에서 수행한다.
- 중간과 큰 손익을 같은 금액으로 비교하도록 중간의 판정용 매도 직전 총자산만 5천만 원으로 가정했다. 7%를 먼저 적용한 뒤 2%와 수익률 절댓값 5%를 함께 본다. 임시 경계의 빈도 조정은 제품 구현 단계에 남긴다.
- 소리는 재생 페이지에서 선택한다. 기존 sell 사각파로 큰 이익은 660 → 880 → 1320Hz, 큰 손실은 330 → 165Hz, 중간은 기존 sell을 쓴다. 브라우저 자동 재생 정책에 따라 소리가 제한될 수 있다. 진동은 시안에서 실행하지 않는다. 제품에서는 상하한가와 반대매매에만 한 번 적용한다.

## 실제 판으로 확인한 차이

replay.mjs의 보유 조건을 [cases.ts](cases.ts)에서 메모리로 재현했다. 15시 9분에 실제 매도하고 화면 시각은 원본대로 15시 10분이다. 깨비AI 1,143주 8,526,780원, 실현 +1,954,530원과 충전소어디 2,474주 5,974,710원, 실현 -2,424,520원이 일치했다.

| 종목 | 15시 5분 원본 | 실제 첫 도달 |
|---|---|---|
| 깨비AI | 8,526,780원 · 오늘 +24.0% | 3월 9일 14시 4분 · 7,460원 |
| 충전소어디 | 5,999,450원 · 오늘 -26.4% | 5월 8일 15시 12분 · 2,380원 |

‘기존 금액 고정’은 위 원본에 알림만 가정했다. 특히 15시 5분 충전소어디는 2,425원으로 아직 하한가가 아니다. 사건 시점은 ‘실제 첫 도달’에서 비교한다. 상하한가 알림에는 방향을 부호와 한도율 ±30.0%로 표시하고, 하단에는 실제 계좌의 오늘 손익률을 유지한다. 생활 알림과 겹치면 종목 알림 한 건을 우선 노출했다. 알림은 해당 StockDetail로 연결하고 시안에서는 새 주문을 비활성화했다.

실제 판에서 ±10%와 상하한가 중 먼저 도달한 한 번만 종목별·거래일별로 알리고, 일반 급등락에는 진동을 주지 않는 규칙은 구현 때 적용한다. 이번 시안은 상하한가 순간만 독립 재생한다. 저장, 날짜 전환, 중복 방지, 알림 대기열과 일반 급등락 검증은 포함하지 않았다.

## 실제 부품과 재현

[종목·주문과 알림 기준](../../../pixel/SCREEN_PATTERNS.md) 및 기존 [이익](before-sell-up-390.png) · [손실](before-sell-down-390.png) · [본전](before-sell-flat-390.png) · [급등](before-intraday-up-390.png) · [급락](before-intraday-down-390.png)을 참고했다.

- [build.mjs](build.mjs)가 메모리에서 src/ui/StockDetail.tsx의 완료 상태를 주입하고 DoneView의 체크와 손익 줄만 [prize.tsx](prize.tsx)와 [proposal.css](proposal.css)로 교체한다. src/ui/UiChrome.tsx의 ActionButton(tradeConfirm), src/ui/Phone.tsx의 Phone과 StockPeek(.peek-row), src/ui/App.tsx의 Stage와 SceneCanvas, App에서 호출하는 src/ui/EventModal.tsx의 TopAlert를 직접 렌더한다. 기존 사무실 그림은 src/ui/sceneRedesign.ts로 그린다. 외부 효과 코드는 쓰지 않았다.
- [sample.tsx](sample.tsx)가 상태와 경로, [play.tsx](play.tsx)가 재생 시점과 효과음을 맡는다. [frame.html](frame.html)은 게임 렌더 대상이다. 비교용 선택기는 게임 밖에 있다. 생성된 play.js와 play.css는 이 폴더의 .gitignore에 두었다.

저장소 루트에서 실행한다. 빌드 뒤 두 폭의 캡처는 서로 독립이다.

```sh
node docs/screens/game-2.0/big-moments/build.mjs
node docs/screens/game-2.0/big-moments/capture.mjs 390
node docs/screens/game-2.0/big-moments/capture.mjs 320
```

[캡처 도구](capture.mjs)는 shots/390과 shots/320에 각각 390×844와 320×568 원본, 현재와 시안의 compare, 현재·중간·A·B 순서의 overview, A와 B의 0·100·250·500·1000ms 개별 컷과 strip을 저장하도록 했다. 확인 위치·크기, 넘침, 100ms 시점의 확인과 종목 알림 클릭도 검사한다. 실행 뒤 PNG를 직접 열어 글자와 간격을 확인해야 한다.

## 확인 결과와 제약

- 메인이 같은 작업 폴더에서 통과한 out/policy-start.txt 및 out/policy-designer.txt의 기준은 origin/main 130bc2cf2c766858bc2a95fad876951fd78ca010이다. out/resume.md에 따라 커밋은 메인이 맡아 작업 커밋 해시는 없다. 제품과 기존 그림은 변경하지 않았다.
- 빌드 통과. [verify.tsx](verify.tsx)의 React 서버 렌더 18건과 매수·손익 경계, 실제 체결과 보유액, 오늘 손익률, 첫 도달 시각, 확인 버튼 수를 검사했다. 생성 JS와 캡처 스크립트 문법을 확인했다. 기존 캡처 다섯 장과 effects.png를 직접 열었다.
- `node -e "require('net').createServer().listen(0,'127.0.0.1',function(){console.log(this.address());this.close()})"`에서 `listen EPERM: operation not permitted 127.0.0.1`이 발생했다. 재생 페이지에는 로컬 서버가 필요 없다.
- 이 폴더에서 `TMPDIR="$PWD/.render" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$PWD/.render/profile" --disable-gpu --no-first-run --dump-dom about:blank`은 출력 없이 134로 종료했다. 위 390 캡처 명령은 tests/lib/chrome.mjs:84에서 ‘크롬이 디버깅 포트를 열지 못했다’로 종료했다. 320도 같은 실행기가 필요해 미실행이다. 서버는 열리지 않았고 Chrome 실행기는 종료 처리 후 임시 프로필이 남지 않았다.
- 위 Chrome 오류는 최초 제작 환경의 기록이다. 이후 메인이 두 폭에서 실행한 1차 캡처는 up-A 위치 검사에서 중단됐다. shots에 남은 1차 결과는 수정본 검수 근거로 사용하지 않는다. 이번 수정에서는 요청대로 Chrome과 서버를 실행하지 않았다. 수정본의 실제 좌표, 250ms 전체 화면, 조작과 소리는 재검증 전이다.

## 메인의 화면 검수

- 확인 버튼의 위치와 크기는 현재와 같다. 연출 100ms 시점의 확인과 종목 알림 클릭이 동작한다. 글자 넘침과 콘솔 예외가 없다.
- 390: [이익 단계](shots/390/up-overview.png) · [손실 단계](shots/390/down-overview.png) · [A 이익 연속](shots/390/up-A-strip.png) · [A 손실 연속](shots/390/down-A-strip.png) · [상한가](shots/390/up-limit-live-compare.png) · [하한가](shots/390/down-limit-live-compare.png)
- 320: [이익 단계](shots/320/up-overview.png) · [손실 단계](shots/320/down-overview.png)
- 위의 「Chrome 실행 제한」과 「실화면 미검증」은 작업자 환경의 기록이며 이 검수로 해소됐다. 실제 청감과 진동은 미검증이다.
- 제품 적용 때 상한가·하한가 알림의 이름표도 기존 「생활」처럼 색으로 구분하는 것을 검토한다.
- 시안 도구와 스타일은 승인 전이라 저장소에는 [proposal.patch](proposal.patch)로만 둔다. 다시 보려면 저장소 루트에서 `git apply docs/screens/game-2.0/big-moments/proposal.patch` 뒤 위의 빌드 명령을 실행한다. 문서의 도구 링크는 이때 열린다. 제품에는 공통 글자 크기 토큰과 예외 승인 절차를 적용해 새로 구현한다.
