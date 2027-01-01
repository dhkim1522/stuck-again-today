# fun-director 기획 디렉터 에이전트

## 무엇을 추가했나

- `.claude/agents/fun-director.md`: 기존 `designer`·`developer`·`tester` 옆에 붙는 네 번째 서브에이전트 초안. 기존 버전 범위와 구현 관성에서 벗어나 재미·재방문·핵심 루프를 다시 설계 제안하는 읽기 전용 기획 디렉터다.
- 읽기 전용: `Read`, `Glob`, `Grep`만 쓰며 파일 수정, 코드 작성, PR·커밋을 하지 않는다.
- 지키는 제약: `GAME_DESIGN.md`의 디자인 기둥 3개(물려도 웃는다 / 내일이 궁금하다 / 같은 세상, 다른 선택), 단순함 원칙, 공정성 원칙.
- 보고 양식: 진단(가장 약한 기둥과 지루해지는 지점) → 강도별 대안 3개(A/B/C) → 검증 가설 → 버려야 할 것(Cut List) → 사용자가 정할 것.

## 이번에 하지 않은 것

- 기존 에이전트(`designer`·`developer`·`tester`), `TEAM.md`, 코드, 화면, 문구, 서버는 바꾸지 않았다.
- `TEAM.md`의 서브에이전트 표에 `fun-director` 등록은 사용자 검토 뒤 정한다.

## 검수

- 마크다운 설정 파일 추가만 있고 게임 코드·화면·서버 변경은 없다.
- 저장소 PR 정책 검사(Repository policy, Design verification) 결과는 PR 본문의 검수 결과에 기록한다.
