# 주식 알림 위치와 한국어 줄바꿈 공개 기록

2026-12-17 · [제품 PR #315](https://github.com/dhkim1522/stuck-again-today/pull/315) · [변경 범위와 비교 화면](ui-alert-reading.md)

## 병합 검수

- 주식 창에서 생활 알림이 나타나거나 만료될 때 검색창, 종목 목록, 주문의 위치를 고정했다. 설정·소개팅 중 속보는 현재 조작이 끝날 때까지 기다린다. 주말 요약의 어절과 기사·생활 카드의 짧은 마지막 줄을 다듬었다.
- 검사 복구 PR #314의 main 병합 뒤 제품 브랜치에 기준 `9c29f72`를 반영했다. 유효한 후보 `216a5c3`의 [저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/50016620897)와 [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/50016620899)가 통과해 `fa17b7d`로 병합했다.

## 공개 2.0

- 병합 커밋의 [저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/50018580439)와 [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/50018580509)가 통과했다. 깨끗한 main에서 `npm run deploy:chapters`의 배포 전 검수를 통과했다.
- [공개 게임](https://stuck-again-today.dhplay.workers.dev/)은 Cloudflare Worker 버전 `a173ba5f-39b8-4670-babb-9cfce6763668`을 100% 사용한다.
- 공개 루트 HTML, `sw.js`, `index` 및 `ChapterApp`의 JS·CSS 등 여섯 파일이 HTTP 200이고 같은 커밋에서 만든 로컬 배포 빌드와 SHA-256이 일치했다.

## 공개 브라우저 확인

- 독립 검수자 `check_public_ui_release`가 새 Chrome 프로필과 격리 검수 저장을 사용했다. 320×568·390×844에서 기존 [브라우저 재생 검사](../../tests/chapter-ui-polish-check.mjs)를 공개 주소에 직접 실행했다. 긴 알림과 읽기 125%, 검색 초점, 주문 위치와 12초 알림 만료, 뉴스 목록·일정·분봉 조작을 통과했다.
- 두 폭의 공개판에서 광고천재 기사와 소개팅 주말 요약을 검수용 저장으로 열었다. 390px 기사 끝줄에 ‘광고 하나로’가 함께 표시됐고, 두 폭의 요약에서 ‘메뉴판을’, ‘들어왔다’, ‘읽었다고’가 어절 단위로 표시됐다. 실물 기기는 검수 범위에 포함하지 않았다.
- 두 폭에서 설정을 연 채 발표 시각을 지나도 설정이 유지되고, 닫은 뒤 대기 기사가 표시되는 경로를 확인했다. 소개팅 선택 도중 속보 대기는 [배포 전 검수](ui-alert-reading.md#독립-검수)에서 확인했다. 공개 검수는 실제 매수 체결 없이 주문 화면을 사용했다.
