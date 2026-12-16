# 신규 기능의 GitHub 이슈와 PR 운영

## 적용 범위

- 기존 개발 절차를 정리하는 문서 유지보수다. [공통 기준](../../AGENTS.md#신규-기능과-유지보수)을 Codex와 Claude Code에 적용한다. 검수·병합·배포 명령과 게임 코드는 바꾸지 않는다.
- [팀 위임](../../TEAM.md#구조)과 [PR 양식](../../.github/pull_request_template.md)에 담당 이슈와 완료 범위를 연결했다. 유지보수는 이슈 없이 진행할 수 있다.

## 다음 작업에서 확인할 예

- [취업 개선 상위 이슈](https://github.com/dhkim1522/stuck-again-today/issues/270)의 [메뉴 변경](https://github.com/dhkim1522/stuck-again-today/issues/271)은 기존 경로 제거와 대체 경로 제공을 한 PR에서 검수한다. 공개판 확인 전에는 이슈를 열어 둔다.
- [기업 로고](https://github.com/dhkim1522/stuck-again-today/issues/276)의 일부만 반영할 때는 해당 하위 이슈에 PR을 연결하고 남은 기업을 기록한다. 첫 묶음에서 상위 이슈나 로고 이슈를 닫지 않는다.

## 검수

- `node --test tests/policy-*.test.mjs` 81건 통과. 역할별 발췌 대상인 ‘메인 채팅’과 ‘구조’에서 새 기준과 링크를 확인했다.
- 변경한 PR 양식을 `validatePrEvidence`로 확인했다. 이슈 없는 유지보수, 일부 진행, 병합 시 완료 예시가 통과했고 검수 결과가 비어 있는 예시는 차단됐다. 이슈 분류와 완료 판정은 메인이 담당한다. 검사기에 새 차단 조건을 넣지 않았다.
- 게임 동작이나 공개판 변경은 없다. 병합 후 최신 main에서 역할별 `policy:context`에 새 기준이 보이는지 확인한다.
