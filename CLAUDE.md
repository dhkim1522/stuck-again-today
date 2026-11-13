# CLAUDE.md

## 프로젝트

"오늘도 물렸다": 직장인 주식 인생 시뮬레이션 웹 게임. 모든 결정은 [GAME_DESIGN.md](GAME_DESIGN.md)에 있다. 구현 전에 반드시 읽을 것.

## 작업 방식

- 사용자와 한국어로 대화한다. 사용자는 코드를 직접 읽거나 고치지 않으므로, 결과와 선택지를 비개발자 언어로 설명한다.
- 기획 결정은 질문으로 하나씩 확인하며 정한다. 사용자가 직접 정한 사항(현실에 가까운 시간 흐름, 예약 주문 제외, 월급제, 국장만, 도트 그림체 등)은 다시 묻지 않는다.
- 화면과 그림은 말이나 규칙 문서로 설명하지 않고, 실제 화면 시안으로 보여 준다. 보여 주기 전에 그림 파일이나 브라우저 캡처로 직접 확인한다.
- 이벤트·종목·생활 카드·수치는 코드와 분리된 데이터 파일로 둔다.

## 현재 상태

진행 상황과 다음 할 일은 [HANDOFF.md](HANDOFF.md)에 있다. 세션을 마칠 때마다 HANDOFF.md를 갱신한다.

## 그림

- 그림체: 감성적인 도트(픽셀 아트). 기준은 `docs/references/`(사용자가 고른 레퍼런스, 커밋하지 않음)와 `docs/pixel/`의 장면. 예전 수채화 시안(`docs/art/`)은 기록용.
- 도트는 코드로 그린다. `docs/pixel/engine.js`가 도구, `scene-*.js`가 장면.
  - 확인: `node docs/pixel/render.cjs homeNight 0 3` → `docs/pixel/out/`에 그림 파일. 열어서 직접 본다.
  - 시안 페이지: `node docs/pixel/build.cjs` → `docs/pixel/out/mock.html`. Chrome 헤드리스로 캡처해 확인한다(창 너비는 500 이상).
- 폰 화면은 도트 글꼴 Galmuri(`docs/pixel/fonts/`, OFL)를 정수배 크기(18, 22, 28px)로만 쓴다.
- 시안 미리보기: `.claude/launch.json`의 `docs` 설정(python http.server, 포트 4173).
