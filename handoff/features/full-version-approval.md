# 전체 버전 구매 창의 별도 구현 승인

이슈 [#349](https://github.com/dhkim1522/stuck-again-today/issues/349). 제품 구현은 `codex/age-unlock`에서 이어진다.

## 목표와 범위

구매 창을 올리기 전에 승인된 예외를 기준판에 먼저 등록한다. 이 변경에는 게임 코드가 없다.

- [승인 목록](../ui-evidence/approved-exceptions.json)에 구매 창의 버튼·창·색·글자 크기 41건을 정확한 지문으로 올린다. 해당 파일의 해당 위치에만 적용된다.
- `scripts/policy/ui-scan.mjs`는 `src/ui/full-version.css`가 `.full-version-*`의 모습을 정하는 곳임을 안다. 「뒤로」 버튼의 `back-button.css`와 같은 방식이다. 다른 파일에서 이 모습을 덮어쓰면 계속 실패한다.

## 별도 구현 승인

사용자 승인 근거 2027-01-01, 구매 창 시안 비교에서 1안(상품 팝업)과 문구를 사용자가 골라 확정했다. 결정 범위는 전체 버전 구매 창 하나다.

- 게임 속 창과 같은 부품으로 만든 첫 시안은 실제 결제인지 게임 속 내용인지 구분되지 않아 거절됐다. 그래서 기존 확인 창과 공통 버튼 대신 전용 부품을 쓴다.
- 웹페이지처럼 보이는 시안도 거절됐다. 게임 위에 뜨는 도트 상품 창 다섯 개를 비교해 1안을 골랐다.
- 영향 범위는 `FullVersionDialog.tsx`와 `full-version.css`다. 다른 화면의 부품과 공통 색·글자 크기는 바뀌지 않는다.

비교: [결산](../../docs/screens/game-2.0/age-unlock/before-390.png) · [승인 시안 390](../../docs/screens/game-2.0/age-unlock/approved-390.png) · [승인 시안 320](../../docs/screens/game-2.0/age-unlock/approved-320.png)

## 검수 상태

구매 창을 넣은 작업본을 이 기준으로 검사해 승인한 항목만 통과하고, 다른 CSS 파일에서 `.full-version-card`를 덮어쓰면 실패하는 것을 확인했다. 정책 테스트 142개를 통과했다.

## 다음에 할 일

이 변경을 병합한 뒤 `codex/age-unlock`에 최신 main을 반영하고 구매 창 PR을 올린다.
