# 종목 목록과 첫날 뉴스, 일정 공개 검수

2026-12-17 · [제품 PR #269](https://github.com/dhkim1522/stuck-again-today/pull/269) · [기능과 로컬 검수](stocks-and-agenda.md) · [화면 차이 기록](stocks-visual-diff.md)

## 공개 범위

- 2.0에서 주식 화면을 처음 열면 건물 아이콘을 단 종목 목록이 열린다. 보유와 관심이 비었을 때는 같은 목록으로 바로 이동한다. 같은 브라우저에서 해당 판의 마지막 탭을 기억한다.
- 각 장의 첫날 이전 뉴스는 목록과 종목 상세에서 숨겼다. 실제 달력 날짜를 기준으로 당일 새벽 소식은 남겼다. 오늘의 발표는 자정 이후 뉴스에서 다시 연다. 일정이 비면 한 번만 표시한다.
- 병합 `78736f6`의 [저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49854801656)와 [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/49854801697)가 통과했다. 기존 배포 이력을 확인하고 같은 Cloudflare 계정에서 `npm run deploy:chapters`를 실행했다. 서버와 테스트판은 변경하지 않았다.
- [공개 게임](https://stuck-again-today.dhplay.workers.dev/) 버전 `b950c207-f9d0-4bfb-90a9-2f1086627830`에 트래픽 100%가 연결됐다. 루트 HTML, `index-Dqt8f3jJ.js`, `ChapterApp-DkbgqojD.js`, `index-DGPvSywS.css`와 `sw.js`를 공개 주소에서 내려받아 빌드 파일과 바이트 단위로 대조했다. 모두 일치했다.

## 공개 검수

- 공개 주소의 격리된 Chrome 390×844에서 5주 매수, 320×568에서 관망을 선택했다. [기존 시장 첫날](../../tests/chapter-scheduled-company-news-check.mjs)의 08시 21분과 22분, 자정 이후 발표 직전과 직후, 수면과 이어하기, 09시 개장과 뉴스 복귀를 통과했다.
- 독립 검수 publicstocks가 두 크기에서 [탭과 빈 상태](../../tests/chapter-ui-polish-check.mjs), [당일 발표와 지난 발표](../../tests/chapter-overnight-schedule-check.mjs)를 재생했다. 건물과 검색 아이콘, 빈 보유·관심에서 종목 보기, 오늘 일정이 없을 때 남는 예정, 뉴스 열람과 관련 종목에서의 초점 복귀를 확인했다. 금요일 발표는 자정부터 일정에서 사라졌고 월요일에도 뉴스로 열렸다.
- 게스트 저장으로 확인했다. 로그인한 계정, 모바일 실기기, 소리 청감은 별도 검증하지 않았다.
