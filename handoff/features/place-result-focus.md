# 결과 장면 초점 테두리

[#320](https://github.com/dhkim1522/stuck-again-today/issues/320) · 2026-12-30

## 바꾼 것

- 생활 선택 뒤 그 장소에서 결과를 읽는 장면(`PlaceResult`)은 버튼이 화면 전체 크기다. 키보드로 왔을 때 화면 가장자리에 그려지던 초점 테두리를 자막 상자로 옮겼다. 색과 굵기는 공통 초점과 같다(`console-ui.css`).
- 마우스나 터치로 고르면 전과 같이 테두리가 없다.
- `life-cards-v3-check`와 카탈로그 검사가 자막 상자의 테두리와 가장자리 테두리가 없는 것을 함께 확인한다.

## 검수

- 전체 vitest 1,977개, `test:design`, `ui-standards-check`, `life-cards-v3-check` 390·320 전체가 통과했다. 변경 전 빌드는 새 검사에서 실패한다.
- 비교: [변경 전](../../docs/screens/game-2.0/place-result-focus/before-390.png) · [변경 후](../../docs/screens/game-2.0/place-result-focus/after-390.png) · [320](../../docs/screens/game-2.0/place-result-focus/after-320.png) · [320 글씨 125%, 쓴 돈 표시](../../docs/screens/game-2.0/place-result-focus/after-320-large-amount.png)

## 독립 검수

검수자 tester-place-focus, 2026-12-30. 변경 전과 후 빌드를 실제 크롬에서 조작했다.

- 통과: Tab과 Enter로 고른 결과에서 자막 상자의 네 변이 모두 보인다. 글자, 화살표, 쓴 돈 표시를 가리지 않는다(390×844, 320×568, 320 글씨 125%). 화면 가장자리에는 테두리가 없다.
- 통과: 탭으로 고르면 자막 상자와 버튼 모두 테두리가 없다.
- 변경 전과 같음: Enter나 Space로 닫으면 초점이 문서 처음으로 가고, Tab을 누르면 메뉴와 주식 열기로 이어진다. 메뉴 버튼의 테두리도 같다.
- 미확인: 터치로 연 결과를 닫기 전에 Tab을 누르는 경우.

## 공개

- [PR #333](https://github.com/dhkim1522/stuck-again-today/pull/333)을 `ece43c01`로 병합하고 2026-12-30에 게임만 배포했다. 새 버전은 `819ad3b1-f5ee-4f55-8ba5-c1ade34a0c4a`, 되돌릴 버전은 `58cd684f-6fe8-43d8-ac4a-01db2f6624fb`다. 서버는 그대로다.
- 공개 HTML과 JS·CSS 다섯 파일이 배포 빌드와 같고, 공개 CSS에 새 규칙이 있다. 배포 직후 약 1분은 옛 파일이 섞여 나왔다.
- 공개판에서 기존 저장을 이어 해 2월 말 주말을 지나 3월 3일까지 진행했다. 4xx·5xx 응답이 없었다. 이 저장에서는 결과 장면이 나오지 않아 공개판의 테두리를 눈으로 확인하지는 못했다. 배포 전 빌드에서는 확인했다.
