# 결산 닫기 뒤 앞 페이지로 나가는 오류

## 목표와 범위

2.0 공개 빌드에서 저녁 생활 카드를 연 채 20시를 넘기고 카드를 고르면, 같은 순간 「오늘의 결산」이 열린다. 이 결산을 닫으면 게임이 아니라 접속하기 전 페이지로 이동했다. 결산을 닫으면 집 화면에 남게 한다. 저장·결산 내용, 화면 모양과 문구는 바꾸지 않는다. 바꾼 곳은 [뒤로 가기 등록](../../src/ui/backstep.ts) 한 곳이다.

## 원인 (재현으로 확정)

- [뒤로 가기 등록](../../src/ui/backstep.ts)은 창이 열려 있는 동안 방문 기록에 한 칸(`inGame`)을 얹는다. 마지막 창이 닫히면 `history.back()`으로 그 칸을 뺀다. `back()`은 비동기이며, 결과는 나중에 오는 `popstate`로 확인된다.
- 20시를 넘긴 뒤 카드를 고르면 카드가 닫히는 정리에서 `history.back()`이 불린다. 2ms 뒤 같은 화면 갱신에서 결산이 등록되고, 그 `popstate`가 오기 전에 `pushState`로 새 칸을 얹었다.
- 크롬은 이미 시작한 뒤로 가기에 새 칸까지 함께 뺐다. 기록 수는 5에서 4로 줄고 `state`는 `null`이 됐다. 그 `popstate`는 우리가 부른 것으로 보고 건너뛰어, 코드는 칸이 있다고 기억했다(`pushed = true`). 결산을 닫으면 다시 `history.back()`을 불러 게임 문서 앞의 페이지로 나갔다.
- 계측 기록(시각 ms, 동작, `history.length`, `state`):
  `2144 카드 닫힘` → `2145 back 4 inGame` → `2147 push 4 inGame (결산)` → `2147 pushed 5` → `2151 popstate 4 null` → 결산 닫기 → `/fixture`(앞 페이지).
- 카드를 X로 닫으면 생활 배너가 12초 동안 먼저 뜬 뒤에 결산이 열린다. 그때는 경합이 없어 재현되지 않았다. 카드를 연 채 기다리기만 하면 결산이 열리지 않는다.

## 결정

- 우리가 부른 `history.back()`의 `popstate`가 오기 전에는 방문 기록을 건드리지 않는다(`returning`). 그 사이에 새 창이 열리면 `popstate`를 받은 뒤 `sync()`로 칸을 얹는다. 그 사이에 열렸다 닫힌 창이 있으면 칸을 얹지 않는다.
- 단위 검사를 위해 단계 목록과 방문 기록 처리를 `createBackSteps(history)`로 분리했다. `useBackStep`의 인자와 동작은 그대로 두었고, 모듈은 같은 인스턴스 하나를 `window.history`에 연결한다.
- 우리 `back()`이 끝나기 전에 플레이어가 뒤로 가기를 눌러 두 이동이 겹치는 경우는 기존처럼 따로 처리하지 않는다.

## 검수 방법

- 단위: `npx vitest run src/ui/backstep.test.ts`. [단위 검사](../../src/ui/backstep.test.ts)의 가짜 방문 기록은 크롬에서 확인한 동작을 따른다(`back()`은 나중에 끝나고, 그 전에 얹은 칸은 함께 빠짐). 결산 경합을 닫기 단추와 뒤로 가기로 각각 닫는 경우, 경합 중에 열렸다 닫힌 창을 본다. 기존 동작으로 주문 → 종목 → 목록 → 폰을 한 단계씩 닫기, 저장 중 닫기를 보류한 창, 같은 순간 여러 창 닫힘, 닫히며 곧바로 다른 창이 열리는 경우, 아무것도 열리지 않은 뒤로 가기를 함께 확인한다.
- 브라우저: `npm run build:chapters && node tests/chapter-settle-close-back-check.mjs`. [브라우저 검사](../../tests/chapter-settle-close-back-check.mjs)는 `/fixture`(접속 전 페이지)에서 19:58 저장을 넣고 게임에 들어간다. 저장의 시계는 1분이 실제 1초다. 20시를 넘긴 뒤 「집에 간다」를 고르고, 이어서 뜬 결산을 닫기 단추와 `history.back()`으로 각각 닫는다. 두 경우 모두 집 화면과 같은 게임 문서에 남는지 확인한다. 아무것도 열리지 않은 상태에서 뒤로 가기 한 번에 `/fixture`로 가는지도 본다. `SETTLE_BACK_BUILD`로 빌드 폴더를, `SETTLE_BACK_SHOTS`로 캡처 폴더(기본 `out/settle-close-back`)를 정한다.

## 검수 상태

- 고치기 전 빌드(기준 `68e5fe2`의 `out/chapters`)에서는 브라우저 검사가 3회 모두 실패했다. 결산을 닫자 `/fixture`로 이동했다. 단위 검사는 예전 처리에서 경합 3개가 실패하고, 기존 동작 5개는 통과했다.
- 고친 뒤에는 브라우저 검사 3회와 단위 검사 8개가 모두 통과했다. 결산을 닫은 뒤 화면은 `out/settle-close-back/after-close-button.png`(20:01 집, 잠자기 단추)이다.
- 같은 수정에서 함께 통과한 검사: `npx tsc --noEmit`, 전체 `npx vitest run`(89파일·961개), `node --test tests/policy-*.test.mjs`, `npm run test:ui:standards -- --base origin/main`, `npm run test:design`, 고치기 전 빌드를 기준으로 한 `tests/design/visual.mjs`(108건, 실패 0). 뒤로 가기 회귀는 `tests/chapter-settlement-focus-check.mjs`(결산 → 같은 종목 → 목록 → 접힘, 돌아옴 요약 우선), `LIFE_WIDTH=390 tests/chapter-reopen-life-events-check.mjs`, `tests/chapter-ui-layout-check.mjs`, 1.x `npm run build` 뒤 `tests/v3-fix-check.mjs`(15개 통과, 주문 → 종목 → 목록 → 폰과 기록이 쌓이지 않음)로 확인했다.
- 독립 검수(2026-12-24, 커밋 `13de241`)에 합격했다. 닫기 단추와 뒤로 가기 모두 집 화면에 남고 잠자기로 이어졌다. 고치기 전 빌드에서는 원래 증상이 나왔다. 위 브라우저·단위 검사와 결산 초점, 생활 카드 다시 열기, 1.x 회귀 검사도 다시 통과했다.
- 이 변경 전부터 있던 현상: 창을 연 채 새로고침하거나 앞으로 가기를 쓴 뒤에는 앞 페이지로 가는 데 뒤로 가기를 두 번 눌러야 한다. 이번 범위에 넣지 않았다.
- 실제 안드로이드 기기의 하드웨어 뒤로 버튼과 iOS 앱은 확인하지 않았다.

## 다음에 할 일

- 사용자가 구현을 다시 시작할 때까지 [PR #318](https://github.com/dhkim1522/stuck-again-today/pull/318)을 초안으로 둔다.
- 다시 시작하면 최신 main 병합, `gh pr ready 318`, 전체 검사, `npm run policy:merge -- 318`, 공개 배포, 공개 주소 재현, `HANDOFF.md` 기록 순으로 끝낸다.
