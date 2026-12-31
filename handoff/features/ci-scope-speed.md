# 변경 범위별 CI와 병합 결과 재사용

## 목표

- GitHub Actions를 변경 범위에 따라 실행해 PR과 main 실행 시간을 줄인다. 이전에는 Policy 23분(npm test 1287초), Design main 592초가 걸렸다.
- 필요한 검사가 빠졌는데 Repository tests가 성공하는 경우는 없어야 한다.

## 승인 내용 (2026-12-31)

1. **문서만 바꾼 변경.** 문서·정책 검사만 실행한다. 테스트가 읽는 문서(`docs/design-system`, `docs/pixel`, `docs/art`, `docs/screens`, `handoff/ui-evidence`, `ROADMAP.md`)는 문서로 보지 않고 관련 검사를 실행한다. `visual-approvals.json`만 바뀌면 디자인 정적 검사(`test:design`)를 실행한다.
2. **병합 뒤 main에서 PR 결과를 재사용한다.** 다음 조건을 GitHub API로 확인한다.
   - 병합 커밋 tree와 PR head tree가 같다.
   - 병합 커밋의 부모가 PR base다.
   - PR head에서 전체 범위 검사와 디자인 비교가 성공했다.
   - 요약에 근거 실행 번호를 남긴다. 권한은 읽기만 쓴다.
3. **vitest를 네 조각으로 나눈다.** 긴 파일(`lifeCardsV3`, `chapterLifePlay`)은 내용·개수·강도를 그대로 둔 채 파일을 나눈다. `scripts/policy/test-shards.mjs`가 조각의 합집합이 전체와 같고 중복이 없는지 매번 확인한다. 새 파일은 자동으로 포함된다.
4. **PR에서는 관련 테스트만 실행한다.** 화면·에셋 변경은 `vitest list --changed`로 찾은 테스트와 파일을 읽는 테스트만 실행한다. 엔진·데이터·네트워크·서버·저장·공통 설정·분류 밖 경로는 전체 검사를 받는다. 일부만 검사한 PR은 병합 뒤 main 전체 검사가 성공해야 배포할 수 있다.

안전 조건
- 범위는 base 커밋의 `scripts/policy/ci-scope.mjs`가 판정한다. base에 스크립트나 출력이 없으면 전체 검사로 처리한다.
- 플래그가 비었거나 정해진 값이 아니면 실패시킨다.
- 필요한 조각이 실패·취소·생략되면 Repository tests가 실패한다.
- 작업 이름과 스텝 이름 계약을 유지한다.
- 새 외부 액션과 의존성은 쓰지 않는다.

## 결정

- 결과 확인 규칙은 `ci-v5` 계약으로 둔다. `remote.mjs`는 `ci-v4`와 `ci-v5`를 모두 받는다.
- main 실행이 재사용 조건을 확인하지 못하면 Policy는 전체 범위를 강제한다. Design main은 기록·문서 유지보수 변경이거나 재사용이 확인되면 비교 없이 인정한다.
- draft PR은 테스트 조각을 생략하고 관련 테스트만 Application checks에서 실행한다.
- `related` 범위나 문서만 검사한 PR은 재사용 조건을 채우지 못한다. 그래서 main이 전체를 다시 실행한다. `design=tests` PR도 비교가 없어 main에서 전체 비교를 한다.
- **세 PR로 나눈다.** base(3dad1879)의 `remote.mjs`는 매니페스트의 `ci-v5`를 읽지 못해 형식 오류를 낸다. 그래서 다음 순서를 따른다.
  1. A1: 정책 스크립트, 테스트 분할, 정책 테스트, `docs/policy.md`, 이 문서. 이전 YAML(`ci-v4`)로 검사한다.
  2. A2: `.github/workflow-transitions.json`에 `ci-v5` 승인 항목 하나만 추가한다.
  3. B: `.github/workflows/policy.yml`과 `design.yml`을 바꾼다. A2의 승인을 쓰며, 전환 PR이라 PR과 병합 직후 main 모두 전체 검사와 전체 비교를 실행한다.

## 다음 할 일

- A1은 [PR #342](https://github.com/dhkim1522/stuck-again-today/pull/342)로 병합했다(`533edb55`). A2는 [PR #343](https://github.com/dhkim1522/stuck-again-today/pull/343)으로 병합했다. B는 [PR #344](https://github.com/dhkim1522/stuck-again-today/pull/344)로 병합했다(`d95cb9a0`). 앞 PR이 병합될 때까지 다음 PR을 열지 않는다.
- B 병합 뒤 main 실행에서 `npm run policy:deploy-check`가 통과하는지 확인한다.
- B 병합 뒤 문서만 바꾼 PR, 화면만 바꾼 PR, 엔진을 바꾼 PR을 하나씩 실행해 범위와 재사용 요약을 확인한다.
- 7~14일 뒤 변경 유형별 PR당 경과 시간과 러너 사용량을 이전 기록과 비교한다.

## 검수 상태

- 로컬: 정책 테스트, 조각 확인(`test-shards.mjs --check 4`), 타입 검사, 분할한 테스트 파일 실행, YAML·JSON 파싱을 통과했다. 분할 전후 테스트 수는 같다.
- GitHub에서만 확인할 것: 조각 matrix 실행, 재사용 API 조회, 전환 PR B의 PR 실행과 병합 직후 main 실행.

### 독립 검수

- 검수자 `tester-ci-scope`. 재현된 결함은 없다. 파일 3,435개를 분류기에 넣어 가벼운 문서 411개를 테스트·빌드가 읽지 않음을 대조했다. 분할한 테스트의 이름과 `expect` 목록이 원본과 같다. A1만 적용한 상태에서도 정책 테스트 142개가 통과한다.
- 메인 확인: 그림 출처 기록(`tests/fixtures/art/provenance.json`)이 가리키는 인수인계 문서는 `referencesRecord`가 가벼운 문서에서 뺀다. 시장 파일을 `import.meta.glob`으로 읽는 테스트는 항상 실행 목록에 들어간다.
- PR 본문만 고친 실행이 1~2초 만에 실패하던 문제는 `cancel-in-progress` 식이 참·거짓이 아닌 값을 내는 것이 유력한 원인이다. B에서 `!= null`로 고치며, 병합 뒤 본문을 고쳐 확인한다.
- 문서만 바꾼 PR도 병합 뒤 main에서는 전체 검사를 돈다. 줄일지는 실제 시간을 보고 정한다.

## 적용 결과 (2026-12-31)

| 실행 | 이전 | 적용 뒤 |
|---|---|---|
| PR 전체 검사(Policy) | 14~25분 | 8분 2초 (#344) |
| 병합 뒤 main 전체 검사(Policy) | 14~23분 | 7분 3초 (`d95cb9a0`) |

- 네 조각은 #344에서 268~412초, main에서 232~368초가 걸렸다. Design은 6분 안쪽이다.
- 전환 뒤 `npm run policy:deploy-check`가 통과했다.
- 다음 전체 범위 PR의 병합 뒤 main에서 결과 재사용을 확인한다.
