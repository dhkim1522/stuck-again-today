# 게임 에셋 제작 스킬

게임 프로젝트에서 `create-game-assets`를 사용해 인물과 장소 변형, 수채화 이벤트 컷처럼 같은 기준을 공유하는 이미지 묶음을 제작하고 검수한다. [스킬](../../.agents/skills/create-game-assets/SKILL.md) · [게임 아트 기준](../../docs/pixel/ART_RULES.md)

- 원본은 [awesome-gamedev-agent-skills의 고정 커밋 `93d39af`](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/93d39af1870675611f2542b4aa417cd42b2314a0/skills/disciplines/create-game-assets)이다. 스킬 폴더 전체와 원본 [LICENSE](../../.agents/skills/create-game-assets/LICENSE) 및 [NOTICE](../../.agents/skills/create-game-assets/NOTICE)를 포함했다.
- 새 에셋을 제작할 때는 게임 아트 규칙의 기준 이미지를 먼저 확인하고, 스킬의 규격·투명도 검사와 미리보기 시트 작성 절차를 사용한다. 검사 도구는 Python과 [Pillow 의존성](../../.agents/skills/create-game-assets/scripts/requirements.txt)을 사용한다.
- 업데이트할 때는 새 원본 커밋을 명시하고 스킬 폴더와 라이선스를 함께 비교한다. 이미지 검사와 Codex의 프로젝트 범위 인식을 다시 확인한다.

## 검수

- Windows의 Codex App Server `skills/list`로 게임 워크트리에서 스킬 인식을 확인했다. 상위 폴더에는 표시되지 않았다.
- 원본 커밋과 스킬 및 라이선스 파일 13개의 바이트가 일치했다. 임시 Python 환경에서 투명 PNG 검사, 크기 불일치 거절, 미리보기 시트 생성과 PNG 열기를 확인했다.
- 게임 실행 코드와 배포 대상 파일의 변경은 없다.
