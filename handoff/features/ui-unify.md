# 표시와 버튼 통일 (UI 1)

[작업서 4 · UI 1](../../docs/game-2.0/revamp/4-ui.md) · [구현 명세](../../docs/screens/game-2.0/ui-unify/spec.md) · [통일안 차이](../../docs/screens/game-2.0/ui-unify/proposal.patch)

2026-12-13의 넓은 조사와 시안은 [화면 통일 조사](ui-unification.md)에 있다. 이 문서는 그 가운데 아홉 항목만 다룬다.

## 목표와 범위

- 창마다 다른 버튼 순서, 닫는 방법, 날짜, 등락률 부호, 금액, 버튼 높이, 작은 글자를 하나로 맞춘다. 주문 화면은 상세와 같은 자리에 두고 업종 줄은 옆에 더 있음을 알린다.
- 새 부품, 새 그림, 새 정보는 없다. 늘어나는 것은 속보 머리줄의 X 하나다.
- 지금 단계는 시안과 명세까지다. 제품 소스는 바꾸지 않았다.

## 지금 상태

- 현재 빌드와 통일안 빌드를 320×568, 390×844에서 같은 상태로 찍었다. 속보, 결산, 생활 카드, 종목 목록·상세, 주문, 오늘의 생활, 나이 전환, 로비, 저녁·아침 장면이다.
- 항목별 비교 이미지 11장과 실측 표가 `docs/screens/game-2.0/ui-unify/`에 있다.
- 통일안은 제품 소스를 잠깐 고쳐 빌드한 것이다. 차이는 `proposal.patch`로 남기고 소스는 되돌렸다. `git apply --check`가 통과한다.

## 결정

사용자 승인 전이다. 아래는 시안을 만들며 정한 권장안이다.

| 항목 | 정한 것 | 까닭 |
|---|---|---|
| 창의 주 버튼 높이 | 52 (`--ui-action-size`) | 공통 버튼의 값이다. 44로 맞추면 모든 확인 창이 바뀐다 |
| 장면 위 버튼 높이 | 56 (`--ui-scene-action-size`) | 출근하기·잠자기의 값이다. 로비 54, 저녁 두 버튼 44를 여기에 맞춘다 |
| 날짜 | `dateLabel`을 괄호형으로 바꾸고 시계만 `clockDateLabel` | 창과 문장이 훨씬 많아 기본을 괄호형으로 둔다 |
| 연도가 든 날짜 | 나이 전환 도착 창의 `2032.01.12`는 그대로 | 연도가 필요한 자리다 |
| 금액 | 한 묶음의 선택지 가운데 하나라도 만 원으로 나누어지지 않으면 묶음 전체를 전체 숫자로 | `-3만 원`과 `-28,000원`이 한 카드에 나란히 놓이지 않게 한다 |
| 주문 화면 | 상환과 완료도 함께 맞춘다. 키보드가 올라온 동안은 지금 배치 | 주문만 바꾸면 완료에서 다시 튄다 |
| 업종 줄 | 양 끝 흐림과 끝 여백 | 버튼 너비를 건드리지 않고 두 폭에서 같은 단서를 준다 |
| 등락률 | 공시 결과의 괄호도 함께 | 종목 상세와 같은 모양이다 |
| 나이 전환 조작 줄 | 글자만 17px, 버튼 모양은 그대로 | 표의 범위가 글자 크기다 |

## 사용자가 정할 것

1. 아홉 항목의 통일안 승인. 버튼 순서, 닫기, 주문 화면, 버튼 높이는 여러 화면에 걸친다.
2. 저녁 장면의 `생활하기`·`잠자기`를 44에서 56으로 키울지. [저녁 생활하기](evening-life.md)에서 승인받은 배치의 높이가 달라진다. 빼면 장면 위 버튼이 두 가지로 남는다.
3. 닫을 수 있는데 머리줄 X가 없는 다른 창(친구 카드, 주말 카드)에도 X를 더할지. 시안에는 넣지 않았다.

## 다음 할 일

1. 메인: 비교 이미지를 사용자에게 보여 주고 위 세 가지를 확인한다.
2. `developer`: 새 버전 브랜치에서 `git apply docs/screens/game-2.0/ui-unify/proposal.patch`로 시작한다. 이어서 명세의 "함께 고칠 검사", "행동 목록과 카탈로그"를 처리한다.
   - 공통 버튼(`.btn`, `.sleep`, `.go`, `.act`)의 높이를 새 토큰으로 바꾼다.
   - 주문 중 `주식` X와 손잡이의 동작, 저장 중 잠금을 넣는다.
   - 단위 검사 6건과 `tests/breaking-check.mjs`, `tests/card-share.mjs`를 새 모양에 맞춘다.
   - `TOKENS.md`를 다시 만들고 `actions.json`, `UI_RULES.md`를 고친다.
   - 화면 기준 이미지는 승인 뒤 선행 PR로 `visual-approvals.json`에 적는다.
3. `tester`: 속보, 결산, 생활 카드, 주문, 나이 전환을 두 폭에서 비교한다. 명세의 "회귀 위험" 열 가지를 따라간다.

## 검수 상태

| 확인 | 결과 |
|---|---|
| 현재·통일안 빌드 (`npm run build:chapters`) | 통과 |
| 두 폭 14개 화면 캡처와 실측 | 완료. 비교 이미지를 직접 열어 확인 |
| 통일안에서 단위 검사 | 961개 가운데 6개 실패. 날짜 형식과 토큰 표 때문이며 명세에 적었다 |
| 되돌린 소스에서 같은 네 파일 | 통과 (41개) |
| 브라우저 검사 (`test:design`, `test:ui`, `test:ui:full`) | 통일안에서 돌리지 않음 |
| 실제 기기의 키보드가 올라온 주문 화면 | 미검증 |
| 통일안의 상환·완료, 지난 소식 경로, 은퇴 예산·취업 화면 | 찍지 않음 |

## 다시 만들기

```sh
npm run build:chapters && mkdir -p out/ui-unify && rm -rf out/ui-unify/before && cp -R out/chapters out/ui-unify/before
git apply docs/screens/game-2.0/ui-unify/proposal.patch
npm run build:chapters && rm -rf out/ui-unify/after && cp -R out/chapters out/ui-unify/after
git apply -R docs/screens/game-2.0/ui-unify/proposal.patch
node docs/screens/game-2.0/ui-unify/capture.mjs before,after
node docs/screens/game-2.0/ui-unify/compare.mjs
```
