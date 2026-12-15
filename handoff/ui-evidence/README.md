# 화면 재사용과 검수 근거

같은 행동은 [화면 기준](../../docs/pixel/SCREEN_PATTERNS.md)과 [화면 목록](../../docs/pixel/SCREEN_INDEX.md)에서 기존 부품을 찾아 실제 시안과 제품 양쪽에서 렌더한다. 화면 밖 배치와 상태 연결은 호출부에서 다룬다. 확인 창, 목록, 카드처럼 동작 전체를 맡는 부품이 있으면 그 부품을 선택한다.

검수 기록의 `review.steps`에 같은 기능으로 진입하는 두 경로와 재현 조건을 적는다. `review.observed`에는 실제 부품과 적용 스타일의 출처, 해당하는 선택·비활성·초점·오류 상태, 입력과 복귀 결과를 남긴다. 진입점이 하나면 비교한 공통 기준 화면을 적는다. 화면마다 다른 CSS로 부품 내부를 바꾸거나 입력·선택 로직을 다시 만들면 승인 근거를 확인하기 전까지 통과 처리하지 않는다. [판정 기준](../../docs/pixel/UI_RULES.md#같은-행동에는-같은-컴포넌트)

## 작업별 근거

변경을 스테이징하고 초안을 생성한다. 두 번째 인수는 커밋 또는 Git 트리다. 원격 검사가 비교할 것과 같은 기준으로 실행한다.

```sh
base=$(git merge-base HEAD origin/main)
node scripts/policy/ui.mjs draft "$base" "$(git write-tree)" > handoff/ui-evidence/night-menu.json
```

초안의 변경 경로와 지문은 Git에서 읽는다. 여러 행동을 바꾸면 `actions`를 나누고 필요한 곳에 같은 변경 파일을 연결한다. 공통 부품 후보가 여러 개면 명령의 표준 오류에 표시된다. 근거를 작성한 뒤 기존 작업에서 남긴 JSON과 별개로 추가하고 같은 브랜치에 올린다. 변경한 UI를 다시 스테이징하면 지문을 갱신한다.

```json
{
  "author": "dev-player",
  "changes": {
    "src/ui/Settings.tsx": "<draft가 채운 Git 내용 지문>"
  },
  "actions": [{
    "action": "설정에서 게임 나가기 확인 후 로비로 돌아가기",
    "files": ["src/ui/Settings.tsx"],
    "pattern": "일곱-유형의-적용-방법",
    "component": {"path": "src/ui/UiChrome.tsx", "name": "ConfirmationPanel"},
    "callers": ["src/ui/Settings.tsx"],
    "captures": [{
      "before": "docs/screens/game-2.0/ui-standards/390-exit-confirm.png",
      "after": "docs/screens/game-2.0/night-menu/390-exit-confirm.png",
      "conditions": "같은 저장, 390×844 창, 100% 글자 크기, 나가기 확인을 연 상태"
    }],
    "review": {
      "reviewer": "tester-moon",
      "record": "handoff/features/night-menu.md#독립-검수",
      "result": "pass",
      "steps": "설정 → 게임 나가기 → 취소 후 같은 창에서 나가기를 눌렀다.",
      "observed": "취소 뒤 원래 조작으로 초점이 돌아왔고 나가기 뒤 로비에서 이어하기가 가능했다."
    }
  }]
}
```

- `pattern`에는 기준 트리의 `SCREEN_PATTERNS.md` 제목 앵커를 적는다. `component`와 `callers`에는 Git 대상에 있는 실제 export와 그 부품을 불러와 JSX에서 렌더하는 파일을 적는다. 시안이 HTML로 시작하면 실제 JSX 진입 모듈을 연결한다.
- PNG 원본 두 장을 저장하고 경로를 각각 연결한다. 두 캡처의 픽셀 크기, 저장 상태, 글자 설정과 조작 상태를 맞춘다. 이전 작업의 기준 캡처를 다시 쓸 수 있다. 결과 캡처는 이번 작업에서 새로 추가하거나 갱신한다. 현재 지원하는 파일은 Git에 추적되는 비인터레이스 PNG다.
- 독립 검수자 이름 또는 역할 ID를 `reviewer`에 적고 해당 이름과 실제 조작 결과를 포함한 인수인계 기록의 제목 앵커를 연결한다. GitHub에서 검수했다면 실제 검수 댓글 주소도 사용할 수 있다. 검수 기록의 조작 단계, 결과, 판정은 실제 검수에서 가져온다.
- 스크립트는 지문, 캡처 파일과 해상도, export·호출, 검수 기록을 대조한다. 실제 렌더 동작, 화면 상태, 승인자와 검수자 신원은 메인과 독립 검수자가 확인한다. 일부 동적이고 간접적인 UI 구성은 정적으로 추적하기 어렵다.

커밋은 명백한 정적 위반을 검사한다. 일반 로컬 푸시와 PR 검사에서는 근거까지 검사한다. Git에 추가한 파일만 대상으로 로컬에서 전체 검사를 재현할 수 있다.

```sh
node scripts/policy/ui.mjs check "$base" "$(git write-tree)" push
```

## 사전 승인한 별도 구현

[UI 예외 규칙](../../docs/pixel/UI_RULES.md#같은-행동에는-같은-컴포넌트)에 따라 사용자에게 현재와 제안을 비교해 보여 주고 승인 결정과 영향 범위를 기능 인수인계에 기록한다. 별도 구현의 변경을 스테이징해 아래 명령을 실행하면 검사 결과에 해당 경로, 규칙과 지문이 출력된다.

```sh
node scripts/policy/ui.mjs check "$base" "$(git write-tree)" commit
```

정확한 한 건을 `handoff/ui-evidence/approved-exceptions.json` 배열에 올리는 정책 PR을 먼저 검토하고 병합한다. 첫 항목이면 배열 파일을 새로 만든다. 승인 기록 Markdown도 정책 PR에 포함할 수 있다. 제품 작업은 병합된 정책을 기준으로 다시 검사한 뒤 올린다. 승인 지문은 위반 내용과 그 위치의 소스에서 계산되며 해당 경로와 규칙에 한 번 적용된다.

```json
[{
  "path": "src/ui/PermissionNotice.tsx",
  "rule": "raw-dialog",
  "fingerprint": "<commit 단계 검사에서 출력한 64자리 지문>",
  "approval": "handoff/features/permission-notice.md#별도-구현-승인",
  "reason": "기기 권한 연동 제약으로 기존 확인 창을 사용할 수 없어 비교 검토 뒤 사용자 승인"
}]
```

사용자 결정은 승인 링크에서 확인할 수 있어야 한다. 제품 변경과 함께 추가한 승인 항목은 해당 비교에서 적용되지 않는다.
