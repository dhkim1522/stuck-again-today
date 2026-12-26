# CLAUDE.md

@AGENTS.md

이 파일은 Claude Code 전용 절차를 덧붙인다. 역할 호출과 커밋·보고 절차는 [TEAM.md](TEAM.md)의 Claude Code 항목을 따른다.

## 메인 세션 시작

이 폴더(`stuck-again-today`)에서 열린 세션이 메인 세션이다. 설명을 기다리지 않는다.

시작 알림과 함께 [공통 시작 절차](docs/policy.md)를 따른다. 세션과 서브에이전트의 기준 커밋을 확인한다. 메인은 `npm run --silent roadmap:next`로 진행 상황과 추천 순서를 확인한다. 필요하면 [기획 기록](handoff/plan.md)을 읽는다. 현황·추천 질문에는 조회 결과만 답하고, 실행 요청을 받았을 때 해당 범위를 진행한다.

## 서브에이전트로 불렸을 때

역할 지시와 인수인계를 확인한다. Claude Code의 역할 파일은 `.claude/agents/`에 있으며, 작업을 마치면 [TEAM.md의 보고 절차](TEAM.md#서브에이전트가-끝낼-때-올리기와-보고)를 따른다.

## 그림

- 그림·에셋·화면 시안·렌더링 설계와 제작은 모두 Codex 디자인 세션에 맡긴다([TEAM.md](TEAM.md)). 아래 항목은 요청문에 담을 기준이자 기존 도트 코드를 확인하는 방법이다.
- 새 그림을 그리기 전에 `docs/pixel/ART_RULES.md`의 기준 그림(`dayAlley`, `nightRain`)을 뽑아서 본다. 시안의 구도·빛·분위기는 기준 그림에 맞춰 정하고 그 판단을 결과에 남긴다. 고칠 때는 전후를 나란히 보여 준다.
- 목표 레퍼런스는 `docs/references/dot_design*`(사용자가 고름, 커밋하지 않음). 예전 수채화 시안(`docs/art/`)과 `scene-a-*.js`는 기록용.
- **장면은 도트, 이벤트 그림은 수채화 (확정, 2026-11-13).** 이벤트 한 컷은 `docs/watercolor/`의 `wc.js`로 그린다(기준 그림 `scene-event-window.js`, 규칙은 ART_RULES.md "이벤트 한 컷"). 확인은 `node docs/watercolor/build.cjs` 후 `out/test.html?still#<장면>@<초>`를 크롬으로 캡처.
- 도트는 코드로 그린다. `docs/pixel/engine.js`(칸 찍기·조명) → `glyphs.js`(간판 글자) → `kit.js`(구름·잎·그늘·주인공 등 공용 부품) → `scene-*.js`(장면).
  - 확인: `node docs/pixel/render.cjs dayAlley 3 3` → `docs/pixel/out/`에 그림 파일. 열어서 직접 본다.
  - 기준 그림과 나란히: `node docs/pixel/render.cjs dayAlley+<새 장면> 3 2`.
  - 시안 페이지: `node docs/pixel/build.cjs` → `docs/pixel/out/mock-*.html`. Chrome 헤드리스로 캡처해 확인한다(창 너비는 500 이상).
  - 간판에 새 글자가 필요하면 `docs/pixel/glyphs.cjs`의 `TEXT`에 더하고 `node docs/pixel/glyphs.cjs`(크롬 필요).
- 시안 미리보기: `.claude/launch.json`의 `docs` 설정(python http.server, 포트 4173).
