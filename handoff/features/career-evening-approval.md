# 직업의 자유 저녁 목록 시각 검수

## 야근 선택

사용자 승인 근거 2026-12-16 오늘의 생활에서 야근 1시간을 선택하는 비교 시안과 직장 성과를 숨기는 결정을 반영한다. 야근은 재직 중에만 다른 활동과 같은 행으로 표시하고, 기존 부업이나 절약을 자동으로 선택하지 않는다.

기준 9159273에서 기존 저녁 목록과 야근을 추가한 목록을 같은 1월 16일 20시 저장으로 비교했다. 대리운전의 시간과 시급, 탭과 닫기는 유지된다. 목록이 한 행 늘어 창 상하단과 첫 행이 함께 이동한다. 새 행동은 기존 EveningLife와 ActionButton을 사용한다.

| 화면 | 이전 | 야근 추가 |
|---|---|---|
| 320x568-default | [기존](../../docs/screens/game-2.0/career-evening-approval/320x568-default-before.png) | [반영](../../docs/screens/game-2.0/career-evening-approval/320x568-default-after.png) |
| 320x568-large | [기존](../../docs/screens/game-2.0/career-evening-approval/320x568-large-before.png) | [반영](../../docs/screens/game-2.0/career-evening-approval/320x568-large-after.png) |
| 390x844-default | [기존](../../docs/screens/game-2.0/career-evening-approval/390x844-default-before.png) | [반영](../../docs/screens/game-2.0/career-evening-approval/390x844-default-after.png) |
| 390x844-large | [기존](../../docs/screens/game-2.0/career-evening-approval/390x844-large-before.png) | [반영](../../docs/screens/game-2.0/career-evening-approval/390x844-large-after.png) |

## 범위와 후속

로컬 Chrome에서 320×568과 390×844, 기본과 큰 글자 각 27개씩 총 108개를 대조했다. 네 조건의 evening-list만 화면 변경으로 검출됐다. 다른 화면과 기기, 경로의 포괄적 허용은 없다. 직업 기능을 포함하는 제품 PR에서 사용이 끝난 항목을 제거한다. 이 선행 변경 자체는 게임을 변경하지 않는다.

## 원격 브라우저 대조

[제품 PR의 GitHub Linux Chrome 비교](https://github.com/dhkim1522/stuck-again-today/actions/runs/49794376909)에서도 같은 네 조건만 달라졌다. 조건마다 실제 이전·이후 파일의 SHA-256을 대조했다. 현재 macOS 캡처와 Linux 캡처는 렌더링 환경의 차이로 파일 지문이 다르다. 두 환경에서 각각 같은 항목과 동작을 확인했다.

- 320x568-default [기존](../../docs/screens/game-2.0/career-evening-approval/linux-320x568-default-before.png) · [야근 추가](../../docs/screens/game-2.0/career-evening-approval/linux-320x568-default-after.png)
- 320x568-large [기존](../../docs/screens/game-2.0/career-evening-approval/linux-320x568-large-before.png) · [야근 추가](../../docs/screens/game-2.0/career-evening-approval/linux-320x568-large-after.png)
- 390x844-default [기존](../../docs/screens/game-2.0/career-evening-approval/linux-390x844-default-before.png) · [야근 추가](../../docs/screens/game-2.0/career-evening-approval/linux-390x844-default-after.png)
- 390x844-large [기존](../../docs/screens/game-2.0/career-evening-approval/linux-390x844-large-before.png) · [야근 추가](../../docs/screens/game-2.0/career-evening-approval/linux-390x844-large-after.png)
