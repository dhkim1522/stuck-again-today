# 손익 크기별 반응 (이슈 #354)

[시안 기준](../../docs/screens/game-2.0/big-moments/spec.md) · [시안 결과](../../docs/screens/game-2.0/big-moments/result.md) · [제품 캡처](../../docs/screens/game-2.0/big-moments/after/) · [UI 근거 초안](../ui-evidence/big-reactions.json)

## 목표와 범위

본전 근처에서 팔면 지금처럼 조용하다. 크게 벌거나 잃으면 매도 완료 화면과 소리가 확실히 달라진다. 들고 있는 종목이 장중에 크게 움직이면 그 순간 한 번 반응한다.

- 바뀌는 곳: 종목 상세의 매도 완료 화면(`StockDetail`의 `DoneView`), 상단 알림(`TopAlert`), 하단 「오늘 손익」 줄(`.peek-row`), 효과음 두 개, 앱 진동
- 바뀌지 않는 곳: 매수 완료, 본전 근처 매도, 버튼 수·설명 문구, 확인 버튼 자리와 크기, 주가·계좌·저장 규칙

## 확정된 결정

- 시안은 A안(금액 먼저)이다. 사용자가 실제 게임 화면을 보고 승인했다(2027-01-03).
- 크기는 팔기 직전 총자산 대비 실현 손익으로 정한다([`src/data/bigReactions.ts`](../../src/data/bigReactions.ts)).
  - 큼: 총자산의 7% 이상. 특별 장면의 크게 물린 날·대박 날과 같은 7%다.
  - 중간: 총자산의 2% 이상이면서 평균 단가 대비 수익률이 ±5% 이상이다. **2%와 5%는 임시값**이다.
  - 나머지 매도와 모든 매수는 지금 완료 화면 그대로다.
- 완료 화면: 반응이 있으면 체크와 실현 손익 줄 자리를 102px 반응 묶음(「실현 손익 (수익률)」과 부호 붙은 큰 금액)이 대신한다. 이익은 `--up`, 손실은 `--down`이다. 손실에는 체크·축하를 쓰지 않는다. 확인 버튼(`ActionButton` `tradeConfirm`)은 같은 자리·크기이고 연출 중에도 누를 수 있다.
  - 큰 이익 42px, 동전·불꽃 730ms / 큰 손실 42px, 먼지 680ms / 중간 30px, 360ms. 흔들림은 한 번, 전체 화면 번쩍임과 사람·손 그림은 없다.
  - 움직임 줄이기(`.reduce-motion`, `prefers-reduced-motion`)에서는 금액과 색만 남는다.
  - 「실현 손익 (수익률)」 이름표는 공통 `.t9`(굵기 500)를 그대로 쓴다. 시안은 650이었지만, 화면별 CSS에서 `.t9` 굵기를 덮어쓰면 UI 검사(`ui-scan.mjs`)가 덮어쓰기로 판정해 뺐다.
- 소리: 큰 이익 `bigGain`(660→880→1320Hz), 큰 손실 `bigLoss`(330→165Hz), 중간·조용함은 기존 `sell`. 음소거 설정을 따른다.
- 장중 급등락: 들고 있는 종목이 ±10% 이상 움직이거나 상·하한가에 닿으면(`notify.ts`의 `isBigMove`) 종목마다 거래일에 한 번 반응한다.
  - `.peek-row`가 한 번 튀고(`BUMP_TODAY` 신호), 색 이름표가 달린 `TopAlert`가 뜬다. 이름표는 상한가·하한가·급등·급락이고, `TopAlertItem.tone`(`up`/`down`)으로 색을 정한다.
  - 알림을 누르면 내 주식 탭에서 그 종목의 `StockDetail`이 열린다.
  - 기록은 `g.seen`의 `move:<종목>:<거래일>` 키다. 같은 때 함께 닿은 종목도 본 것으로 적어 알림을 하나만 띄운다. 저장·이어하기·날짜 전환에서 다시 뜨지 않는다. 이미 급등락인 종목을 사면 곧바로 알리지 않는다.
  - 알림 대기열은 App의 기존 순서를 따른다(반대매매 다음, 속보 앞). 빨리감기는 알림이 뜨면 멈추는 기존 동작 그대로다.
- 진동은 앱에서 상·하한가와 반대매매에만 준다(`@capacitor/haptics` 8.0.3, 웹은 아무것도 하지 않음).

## 완료한 작업

- 규칙: [`src/ui/bigReactions.ts`](../../src/ui/bigReactions.ts)(`tradeReaction`, `unseenBigMove`, `markBigMoveSeen`, `bumpToday`, `haptic`), 경계값 [`src/data/bigReactions.ts`](../../src/data/bigReactions.ts)
- 화면: `src/ui/StockDetail.tsx`(완료 반응·소리·매수 시 본 것 기록), `src/ui/App.tsx`(급등락 알림 블록, 반대매매 진동), `src/ui/EventModal.tsx`(`tone`), `src/ui/Phone.tsx`(`StockPeek` 튀기), `src/ui/UiChrome.tsx`(`StatusTone` up/down)
- 스타일: `src/ui/broker-trade.css`(`.big-reaction*`), `src/ui/console-ui.css`(`--ui-prize-amount*`, 배지 up/down), `src/ui/style.css`(알림 이름표 색), `docs/design-system/TOKENS.md`
- 소리: `src/data/sounds.ts`, `src/ui/sound.ts`
- 기준 문서: `docs/design-system/actions.json`의 `stock-detail`에 완료 상태와 허용 차이
- 검사: [`src/ui/bigReactions.test.ts`](../../src/ui/bigReactions.test.ts)(경계, 하루 한 번, 저장 복구, 매수 직후), [`tests/big-reactions-check.mjs`](../../tests/big-reactions-check.mjs)(빌드 재생·캡처·확인 버튼 위치·소리)

## 다음에 할 일

1. 공개 확인을 마쳤다(아래).
2. 실제 플레이에서 중간 반응이 너무 잦거나 드문지 보고 2%·5%를 조정한다.
3. iOS와 Android 프로젝트에 진동 플러그인을 등록했다. 앱 빌드에서 상·하한가·반대매매 진동을 실기기로 확인한다.

## 재현과 검수

```
npm run build:chapters
node tests/big-reactions-check.mjs <gain|loss|mid|flat|buy|upper|lower> <390|320>
```

- 캡처는 `out/big-reactions/`에 생기고, 고른 것을 [`docs/screens/game-2.0/big-moments/after/`](../../docs/screens/game-2.0/big-moments/after/)에 두었다. 같은 장면의 기존 화면은 `before-*-390.png`다.
- 재생 저장은 인생 시장에서 실제로 ±30%·상·하한가에 닿은 시각을 찾아 만든다. 확인 버튼 top 기준값은 매도 390:574 / 320:408.72, 매수 390:555 / 320:393.13이다(화면 스크롤 0).
- 320 폭은 화면 전체가 390 기준 비율로 줄어 반응 묶음이 83.69px가 된다. 확인 버튼은 밀리지 않는다.
- 손실 수익률에 부호를 붙이지 않은 것은 시안 그대로다(금액에는 부호가 있다).

## 개발 검수(작성자)

- `npx tsc --noEmit`, 전체 `npx vitest run`(161개 파일, 2066개), `npm run test:ui`, `npm run test:ui:standards`, `npm run test:design`, `npm run build:chapters` 통과
- 빌드 재생 14개(일곱 경우 × 두 폭) 통과, 캡처를 직접 열어 확인했다.
- 실기기 진동과 실제 하루 경과 플레이는 확인하지 않았다.
- 이름표 굵기 수정(`.big-reaction .t9` 덮어쓰기 제거) 뒤 다시 확인: `npx tsc --noEmit`, 전체 `npx vitest run`(161개 파일, 2066개), `npm run test:ui`, `npm run test:ui:standards`, `npm run test:design`(토큰 일치 포함), `npm run build:chapters` 통과. 재생은 gain·loss·mid × 390·320 여섯 개를 다시 돌려 통과했고, 이름표가 나오는 캡처 7장(`after-sell-up/down-390·320`, `after-sell-mid-390`, `after-intraday-up-390·320`)을 새로 만들었다.
- `node scripts/policy/ui.mjs check`는 `handoff/ui-evidence/big-reactions.json`의 독립 검수 칸(검수자·기록)이 비어 있어서만 실패한다. 덮어쓰기 판정은 사라졌다.

## 독립 검수

`tester-354`가 커밋 `2095f979`의 실제 빌드를 390×844와 320×568에서 확인했다(2027-01-02). 재현되는 결함이 없다.

- 큰 이익, 큰 손실, 중간, 본전 매도와 매수가 기준대로 나뉜다. 확인 버튼 위치는 이전과 같다.
- 연출 시작 80ms 뒤의 확인, 두 번 누르기, Enter와 Esc에서 주문이 두 번 들어가지 않는다.
- 신용으로 산 종목은 갚은 돈 줄만큼 확인 버튼이 내려간다(390에서 16px). 이 줄은 이전부터 있었다.
- 급등락 알림으로 연 종목 상세에서도 같은 완료 화면이 나온다. 새로고침 뒤 알림이 중복되지 않는다.
- 소리 끔, 움직임 줄이기, 예전 저장, 콘솔 예외를 확인했다.
- 종목 하나가 하루에 급등락 기준에 닿을 확률은 약 6~7%다.
- 320 폭에서 10억 원대 금액은 반짝이가 글자 가장자리에 붙지만 읽는 데 지장이 없다.
- 코드와 단위 테스트로만 확인: 다른 알림과 겹칠 때의 순서(반대매매가 먼저다), 다음 거래일의 재알림, 급등한 종목을 산 직후. 미검증: 빨리감기 중 반복, 실기기 진동과 청감.
- 메인이 진동 플러그인을 등록한 뒤 iOS 시뮬레이터용 빌드와 Android 디버그 빌드가 성공했다. Android는 `ANDROID_HOME`을 지정해야 한다.

### 동기 이야기와 합친 뒤 (2027-01-03, 메인)

독립 검수 뒤 `App.tsx`에서 바뀐 것은 main에 먼저 들어간 동기 이야기(#370)뿐이다. 합친 커밋 `fe77bb00`의 실제 빌드에서 `tests/big-reactions-check.mjs`의 상한가·큰 이익·본전(390), 하한가·큰 손실(320)과 `tests/sold-stock-mate-play.mjs`(390)가 통과했다. 캡처를 열어 알림과 완료 화면이 검수 때와 같은 것을 확인했다.

## 공개 확인 (2027-01-03)

공개 2.0 `4a31c1de-9f45-4737-a4e5-852431232935`에 들어갔다. 공개 파일과 같은 배포 빌드에서 큰 이익(390)과 하한가(320)를 재생했고, 공개 주소에서 본전 근처 매도가 이전과 같은 조용한 화면인 것을 확인했다. 실기기의 진동과 소리는 앱 빌드에서 확인해야 한다.
