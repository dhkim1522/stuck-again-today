# CLAUDE.md

## 프로젝트

"오늘도 물렸다": 직장인 주식 인생 시뮬레이션 웹 게임. 모든 결정은 [GAME_DESIGN.md](GAME_DESIGN.md)에 있다. 구현 전에 반드시 읽을 것.

## 작업 방식

- 사용자와 한국어로 대화한다. 사용자는 코드를 직접 읽거나 고치지 않으므로, 결과와 선택지를 비개발자 언어로 설명한다.
- 기획 결정은 질문으로 하나씩 확인하며 정한다. 사용자가 직접 정한 사항(현실에 가까운 시간 흐름, 예약 주문 제외, 월급제, 국장만, 도트 그림체 등)은 다시 묻지 않는다.
- 화면과 그림은 말이나 규칙 문서로 설명하지 않고, 실제 화면 시안으로 보여 준다. 보여 주기 전에 그림 파일이나 브라우저 캡처로 직접 확인한다.
- 이벤트·종목·생활 카드·수치는 코드와 분리된 데이터 파일로 둔다.
- **게임 속 글과 이야기(이벤트, 종목, 생활 카드, 오늘의 한 줄, 알림)를 쓰기 전에 [CONTENT_RULES.md](CONTENT_RULES.md)를 읽는다**(말투, 이벤트 쓰는 법, 숨은 이름, 앱 이름 "개미증권"). 데이터 파일 주석에는 칸 설명만 둔다.

## 현재 상태

이 게임은 **메인 세션 하나**가 사용자와 논의·결정·기획을 하고, 개발·디자인·테스트는 늘 새 **서브에이전트**에게 맡겨 만든다(사용자 결정, 2026-11-14). 규칙은 [TEAM.md](TEAM.md), 지금 버전의 할 일은 [ROADMAP.md](ROADMAP.md).

## 메인 세션 시작

이 폴더(`stuck-again-today`)에서 열린 세션이 메인 세션이다. 설명을 기다리지 않는다.

1. 담당 기능과 수정 범위를 정한다. `git fetch origin main` 후 최신 `origin/main`에서 작업 브랜치와 별도 워크트리를 만든다.
2. TEAM.md → ROADMAP.md(지금 버전) → [handoff/main.md](handoff/main.md)("지금 할 일") → 필요하면 기획 기록 [handoff/plan.md](handoff/plan.md)를 읽는다.
3. 사용자에게 지금 어디까지 왔는지 짧게 보고하고, "지금 할 일" 맨 위부터 진행한다. 개발·디자인·테스트 일은 서브에이전트에게 맡긴다(TEAM.md "메인 세션이 일을 맡기는 법"). 사용자에게 "무엇을 할까요?"라고 묻지 않는다.
4. 마칠 때: 해당 기능의 변경과 인수인계를 작업 브랜치에 커밋하고 푸시한다. 검수 결과를 담은 PR로 `main`에 병합한다.

## 서브에이전트로 불렸을 때

맡기는 글에 적힌 역할(개발 / 디자인 / 테스트)로 일한다. 먼저 TEAM.md, ROADMAP.md, `handoff/<역할>.md`(개발 `engine.md`, 디자인 `design.md`, 테스트 `test.md`)와 역할 규칙을 읽고, 맡은 일만 한다. 끝낼 때는 TEAM.md "서브에이전트가 끝낼 때"대로 올리고 보고한다.

## 그림

- 그림체: 감성적인 도트(픽셀 아트). **그리는 기준은 `docs/pixel/ART_RULES.md`**("풍부한 도트" 규칙, 기준 그림 목록, 확인 절차). 새 그림을 그리기 전에 반드시 읽고, 기준 그림(`dayAlley`, `nightRain`)을 뽑아서 본 뒤 시작한다.
- 그림은 기준 그림을 보고 스스로 판단해 그린다. 시안은 사용자의 결정을 기다리지 않는다(사용자 결정, 2026-11-14). 구도·빛·분위기도 권장 방향으로 스스로 정해 다음 일로 넘어가고, 결과 보고에 "제가 정한 것"으로 알린다. 사용자가 짚으면 그때 고치고, 고칠 때는 전후를 나란히 보여 준다.
- 목표 레퍼런스는 `docs/references/dot_design*`(사용자가 고름, 커밋하지 않음). 예전 수채화 시안(`docs/art/`)과 `scene-a-*.js`는 기록용.
- **장면은 도트, 이벤트 그림은 수채화 (확정, 2026-11-13).** 이벤트 한 컷은 `docs/watercolor/`의 `wc.js`로 그린다(기준 그림 `scene-event-window.js`, 규칙은 ART_RULES.md "이벤트 한 컷"). 확인은 `node docs/watercolor/build.cjs` 후 `out/test.html?still#<장면>@<초>`를 크롬으로 캡처.
- 도트는 코드로 그린다. `docs/pixel/engine.js`(칸 찍기·조명) → `glyphs.js`(간판 글자) → `kit.js`(구름·잎·그늘·주인공 등 공용 부품) → `scene-*.js`(장면).
  - 확인: `node docs/pixel/render.cjs dayAlley 3 3` → `docs/pixel/out/`에 그림 파일. 열어서 직접 본다.
  - 기준 그림과 나란히: `node docs/pixel/render.cjs dayAlley+<새 장면> 3 2`.
  - 시안 페이지: `node docs/pixel/build.cjs` → `docs/pixel/out/mock-*.html`. Chrome 헤드리스로 캡처해 확인한다(창 너비는 500 이상).
  - 간판에 새 글자가 필요하면 `docs/pixel/glyphs.cjs`의 `TEXT`에 더하고 `node docs/pixel/glyphs.cjs`(크롬 필요).
- 폰 화면은 도트 글꼴 Galmuri(`docs/pixel/fonts/`, OFL)를 정수배 크기(18, 22, 28px)로만 쓴다. **폰 화면의 색·글자·버튼·카드·딱지·움직임·말투 규칙은 `docs/pixel/UI_RULES.md`.** 새 화면을 만들기 전에 읽는다.
- 시안 미리보기: `.claude/launch.json`의 `docs` 설정(python http.server, 포트 4173).
