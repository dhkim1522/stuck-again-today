# 전세·첫 집·이사의 규칙

- 이슈: [#357](https://github.com/dhkim1522/stuck-again-today/issues/357). 구현은 [#359](https://github.com/dhkim1522/stuck-again-today/issues/359), 배경은 [#358](https://github.com/dhkim1522/stuck-again-today/issues/358)
- 기준 커밋: `130bc2cf`. 제품 코드는 바꾸지 않았다.
- 결과: [규칙](../../docs/game-2.0/home/rules.md), [계산식](../../docs/game-2.0/home/model.ts), [실험](../../docs/game-2.0/home/sim.ts), [실험 출력](../../docs/game-2.0/home/results.txt)

## 상태

규칙과 시뮬레이션을 마쳤다. 사용자 확인이 필요한 셋은 규칙 문서 첫머리에 추천안과 함께 있다: 안 산 판의 세월 통장, 계약금 300만 원, 이혼 때의 집.

## 다음 할 일

1. 세 결정을 사용자에게 확인한다. 이혼은 가족 기능의 것이라 첫 구현을 막지 않는다.
2. 규칙 문서 12절의 순서로 구현한다. 새 판에는 1~4를 모두 마친 뒤 한 번에 연다.
3. 가족 줄거리([#360](https://github.com/dhkim1522/stuck-again-today/issues/360))의 금액이나 날짜가 바뀌면 11절만 다시 맞춘다.

## 남은 검증

- 집이 먼저 팔리는 파산 순서는 실험에서 한 판만 나왔다. 구현할 때 경계 검사를 따로 만든다.
- 67세 연금, 55세 매도, 가족 지출을 넣은 전체 재생은 하지 않았다. 가족 지출은 저축 판의 실제 현금 흐름에 더해 계산했다.
- 카드 글의 실제 줄바꿈과 화면은 보지 않았다.
