# 종목 탭의 건물 아이콘과 순서

## 종목 탭

사용자 승인 근거 2026-12-17 주식 첫 화면, 내 주식, 뉴스와 일정을 비교한 뒤 사용자가 종목을 맨 왼쪽으로 옮기고 건물 아이콘을 쓰도록 선택했다. 상단 주식의 선 그래프와 검색창의 돋보기는 유지한다.

[제품 PR #269](https://github.com/dhkim1522/stuck-again-today/pull/269)에서 기존 발견과 변경한 종목 탭을 같은 1월 12일 14시 48분의 시장으로 비교했다. 두 조건 모두 동일한 첫 종목을 골라 주문으로 이어진다. 네 화면의 차이 이미지를 열어 아래쪽 첫 두 탭에만 차이가 있음을 확인했다. 목록, 시세와 검색창은 같다.

| 환경 | 크기와 배율 | 기존 | 변경 |
|---|---|---|---|
| macOS | 320x568-default | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-320x568-default-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-320x568-default-after.png) |
| macOS | 320x568-large | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-320x568-large-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-320x568-large-after.png) |
| macOS | 390x844-default | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-390x844-default-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-390x844-default-after.png) |
| macOS | 390x844-large | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-390x844-large-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/macOS-390x844-large-after.png) |
| Linux | 320x568-default | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-320x568-default-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-320x568-default-after.png) |
| Linux | 320x568-large | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-320x568-large-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-320x568-large-after.png) |
| Linux | 390x844-default | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-390x844-default-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-390x844-default-after.png) |
| Linux | 390x844-large | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-390x844-large-before.png) | [화면](../../docs/screens/game-2.0/stocks-visual-diff/Linux-390x844-large-after.png) |

양쪽 브라우저에서 총 108쌍씩 재생했다. 각 운영체제의 크기별 원본과 변경본 파일 해시를 대조했다. 제품 PR에서 사용한 승인 항목을 제거한다.

[Linux 검수 로그](https://github.com/dhkim1522/stuck-again-today/actions/runs/49848669328)와 macOS 결과에서 모두 두 폭과 두 글자 배율의 종목 목록만 검토 대상으로 검출됐다. 직접 대조한 PNG에 한정한다.
