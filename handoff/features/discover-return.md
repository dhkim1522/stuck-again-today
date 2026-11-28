# 2.0 종목 상세에서 발견 목록으로 돌아가기

## 목표와 확정된 동작

- 발견에서 종목 이름이나 초성으로 찾고 업종과 정렬을 고른 뒤 종목 상세를 열 수 있다. 상세 상단 화살표와 브라우저 뒤로가기는 열던 검색어, 정렬, 업종, 목록의 세로 위치와 업종 줄의 가로 위치로 돌아간다. 키보드 초점은 열었던 종목에 스크롤 이동 없이 돌아간다.
- 돌아온 목록에서 바로 다른 종목을 열거나 탐색을 이어 간다. 주식창을 접거나 다른 탭을 직접 골랐다가 발견을 다시 열면 일반 진입 규칙이 적용된다. 업종·거시 기사의 관련 종목은 기사에 맞게 새 발견 목록을 연다.

## 구현

- [Phone](../../src/ui/Phone.tsx)은 2.0 발견 탭에서 종목 상세를 열면 [발견 목록](../../src/ui/StockList.tsx)을 숨긴 상태로 유지한다. 목록에서 상세를 연 버튼을 기억했다가 목록이 다시 보일 때 초점을 돌린다.
- 기사의 관련 종목으로 들어올 때 쓰는 탐색 키와 브라우저 방문 기록 단계, 뉴스 목록 복귀, 주문 흐름은 기존 구현을 따른다.

## 재현과 검수

2.0 일반 빌드는 `npm run build:chapters`로 만든다. Chrome 재생 검사는 첫 실행에서 장중 저장을 내보낸다. 동일한 저장과 `BASE`로 정적 빌드의 같은 경로를 재생한다. `NEWS_SHOTS`를 지정하면 390×844 화면을 캡처한다.

```sh
NEWS_FIXTURE=/tmp/discover-return-progress.json node tests/chapter-news-return-check.mjs
BASE=http://127.0.0.1:5328/ NEWS_FIXTURE=/tmp/discover-return-progress.json NEWS_SHOTS=/tmp/discover-return-shots node tests/chapter-news-return-check.mjs
```

- 발견에서 반도체·AI와 하락률순을 선택하고 `미래`를 입력해 미래칩스를 연다. 화살표로 돌아왔을 때 검색어·정렬·업종과 선택한 종목의 초점을 확인한다.
- 모든 업종에서 초성을 검색하고 업종 줄과 종목 목록을 각각 실제 휠로 움직인다. 보이는 종목을 Enter로 연 뒤 브라우저 뒤로가기로 돌아와 두 스크롤 위치와 키보드 초점을 검사한다.
- 일반 탭 이동과 업종·거시 뉴스의 진입, 기업 뉴스에서 상세·주문을 거쳐 뉴스 목록으로 복귀하는 흐름도 같은 브라우저 검사에 포함한다.
- 정적 빌드 `index-Cwv3KEeN.js`에서 Chrome 390×844 재생 검사와 기존 [주문창 검사](../../tests/chapter-order-drawer-check.mjs)를 통과했다. 주문창 검사는 390×844의 주문 뒤로가기·바깥 탭·저장 대기와 320×568의 매도·키보드 높이에서의 터치·움직임 줄이기·장부를 포함한다.
- `npm run typecheck`, `npm test` 525개, `npm run build:chapters`, `git diff --check`가 통과했다.

## 독립 검수와 공개 배포

- Chrome 320×568 모바일 터치에서 검색어·업종·정렬을 고르고 미래칩스 상세를 연 뒤 화면 화살표로 돌아왔다. 긴 목록을 스와이프한 뒤 브라우저 뒤로가기로 457px 위치에 복귀했다. 바깥 장면을 눌러 주식창을 닫고 하단 띠로 다시 열었다. 캡처는 `/private/tmp/discover-touch-04-detail.png`, `/private/tmp/stuck-discover-root-touch-320.png`, `/private/tmp/discover-touch-close-reopen-320.png`에서 확인했다.
- [기능 PR #84](https://github.com/dhkim1522/stuck-again-today/pull/84)의 병합 커밋 `40c6996`을 [공개 2.0](https://stuck-again-today.dhplay.workers.dev/)에 배포했다. Worker 버전은 `c4ccef74-7f8b-421d-ad7b-4e1fc5c1241d`다. 공개 HTML·서비스 워커·JS 두 개·CSS 두 개를 정적 빌드와 대조했다.
- 공개 Chrome 390×844와 320×568에서 다시 조작했다. 미래칩스 검색·업종·하락률순은 화면 화살표로 돌아와도 동일했다. 브라우저 뒤로가기로 각각 550px, 457px의 목록 위치를 되찾았다. 320×568에서 바깥 탭으로 닫기와 하단 띠를 눌러 재열기도 통과했다.
