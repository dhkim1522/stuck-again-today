#!/usr/bin/env bash
# 메인 세션 알림 (TEAM.md "자동 장치"): 세션을 열 때 할 일을 알려 주고, main에 새로 올라온 규칙 변경을 알려 준다.
#   team-notice.sh start   세션을 열 때
#   team-notice.sh prompt  사용자가 말을 걸 때마다 (바뀐 것이 있을 때만, 같은 내용은 한 번만)
# 출력은 세션에 그대로 들어간다. 무엇이 실패해도 조용히 넘어간다.

mode="${1:-prompt}"
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

if [ "$mode" = start ]; then
  echo "[팀 알림] 이 세션은 메인 세션이다(논의·결정·기획). CLAUDE.md \"메인 세션 시작\"대로: 받아 오고, TEAM.md·ROADMAP.md·handoff/main.md를 읽고, 사용자에게 지금 상태를 짧게 보고한 뒤 \"지금 할 일\" 맨 위부터 진행한다. 개발·디자인·테스트는 서브에이전트에게 맡긴다."
fi

if command -v timeout >/dev/null 2>&1; then timeout 15 git fetch -q origin main 2>/dev/null; else git fetch -q origin main 2>/dev/null; fi
remote=$(git rev-parse -q --verify origin/main 2>/dev/null) || exit 0
behind=$(git rev-list --count HEAD..origin/main 2>/dev/null)
[ "${behind:-0}" -gt 0 ] || exit 0

watch="AGENTS.md CLAUDE.md TEAM.md ROADMAP.md handoff/main.md"
changed=$(git -c core.quotepath=false diff --name-only HEAD...origin/main -- $watch 2>/dev/null)
state=$(git rev-parse --git-path team-notice-seen)
seen=$(cat "$state" 2>/dev/null)

if [ -n "$changed" ] && [ "$seen" != "$remote" ]; then
  echo "[팀 알림] main에 규칙이나 할 일이 바뀌어 올라왔다(서브에이전트가 올렸을 수 있음). 받아 오고(git rebase origin/main) 바뀐 파일을 다시 읽는다. 바뀐 파일: $(echo $changed)"
  git -c core.quotepath=false diff HEAD...origin/main -- $changed 2>/dev/null | grep '^[+-]' | grep -v '^\(+++\|---\)' | head -60
  echo "$remote" > "$state"
elif [ "$mode" = start ]; then
  echo "[팀 알림] main에 아직 받지 않은 커밋이 ${behind}개 있다. 일을 시작하기 전에 받아 온다."
fi
exit 0
