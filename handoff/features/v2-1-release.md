# 2.0 개편 공개 기록

2026-12-29 · [본체 PR #329](https://github.com/dhkim1522/stuck-again-today/pull/329) · [작업계획서](../../docs/game-2.0/revamp-plan.md) · [검수 결과](v2-1-pending-checks.md)

## 병합

- 선행 PR [#328](https://github.com/dhkim1522/stuck-again-today/pull/328)(요약 창 예외), [#330](https://github.com/dhkim1522/stuck-again-today/pull/330)·[#331](https://github.com/dhkim1522/stuck-again-today/pull/331)(화면 비교 승인) 뒤에 본체를 `64411826`으로 병합했다. [#318](https://github.com/dhkim1522/stuck-again-today/pull/318)의 결산 창 수정도 들어 있다.
- 병합 커밋의 [저장소 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/52475379221)가 통과했다. [디자인 검사](https://github.com/dhkim1522/stuck-again-today/actions/runs/52475379255)는 첫 실행이 메뉴 「내 정보」 두 장의 42픽셀(색 한 단계) 차이로 실패했고, 같은 커밋을 다시 실행해 통과했다.

## 배포

| 대상 | 새 버전 | 되돌릴 버전 |
|---|---|---|
| 서버 `stuck-again-today-api` | `3dc2eee6-669a-402f-8e64-ed09a931dc35` | `244c6a1c-5141-414b-a440-93bc1df8a4d0` |
| [공개 게임](https://stuck-again-today.dhplay.workers.dev/) | `58cd684f-6fe8-43d8-ac4a-01db2f6624fb` | `a173ba5f-39b8-4670-babb-9cfce6763668` |

- 서버를 먼저 배포했다. DB 구조 변경은 없다. 게임을 되돌리더라도 서버는 새 버전을 유지한다. 옛 서버는 새로 시작한 판(seeded-v3)의 기록을 받지 못한다.
- 서버 배포 직후 새 판 확인 두 번이 실패했다(하나는 409). 옛 서버가 교체되는 동안 일부 요청을 받은 것으로 추정한다. 이후 새 판 24번이 연속 통과했고, v1·v2 판의 첫날 주문도 통과했다. 게임은 그 뒤에 배포했다. 다음에도 서버 배포 직후 `server/test/seededPublicSmoke.ts`를 여러 번 돌려 연속으로 통과한 뒤 게임을 배포한다.
- 공개 HTML과 JS·CSS 다섯 파일이 배포 빌드와 같다.

## 공개판 확인

- 배포 전 공개판에서 만든 저장 두 개(390, 320)를 새 버전에서 이어 했다. 판 번호와 보유 주식이 같고, 현금은 지난 날의 생활비만큼 줄었다. 320에서는 1주를 팔고 새로고침한 뒤에도 유지됐다.
- 옛 판은 시작할 때의 시계 규칙을 그대로 쓴다. 앱을 닫은 동안에도 시간이 흐른다. 닫으면 멈추는 규칙은 새 판부터다.
- 새 판은 두 폭에서 seeded-v3로 등록되고 첫 매수가 서버에 기록됐다. 새로고침 뒤에도 같은 판으로 이어졌다.
- 4xx·5xx 응답, 콘솔 오류, 빠진 그림이 없다. 서비스 워커 등록과 옛 캐시도 없다.
- 로비, 게임, 주식 창, 주문, 자산 탭, 생활 이벤트, 그동안·결산 창을 두 폭에서 열어 봤다. 잘린 곳이 없다.
- 확인하지 않은 것: 공개판의 주말 「오늘의 생활」 창(배포 전 빌드에서 확인), 390 옛 저장의 거래(장 마감 뒤여서 320으로 확인), 실제 Android·iOS 기기.

## 다음에 할 일

- 결과 장면의 키보드 초점 테두리([#320](https://github.com/dhkim1522/stuck-again-today/issues/320)). 공통 부품 목록에 `PlaceResult`를 먼저 등록한다.
- 펼침 부품 `SummaryDetails`를 공통 부품으로 등록한다.
