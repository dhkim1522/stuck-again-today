#!/usr/bin/env bash
# 세션 알림 (TEAM.md "자동 장치"): main에 올라온 공통 규칙과 이 세션 앞으로 온 부탁을 알려 준다.
#   team-notice.sh start   세션을 열 때 (내가 누구인지 + 바뀐 것)
#   team-notice.sh prompt  사용자가 말을 걸 때마다 (바뀐 것이 있을 때만, 같은 내용은 한 번만)
# 출력은 세션에 그대로 들어간다. 무엇이 실패해도 조용히 넘어간다.

mode="${1:-prompt}"
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null) || exit 0

case "$branch" in
  design) role=design; name=디자이너 ;;
  engine) role=engine; name=개발자 ;;
  plan) role=plan; name=기획자 ;;
  lead) role=lead; name=리더 ;;
  test) role=test; name=테스터 ;;
  *) role= ;;
esac

if [ "$mode" = start ]; then
  if [ -n "$role" ]; then
    echo "[팀 알림] 이 세션은 ${name} 세션이다(브랜치 $branch). CLAUDE.md \"새 세션 시작\"대로: 받아 오고, TEAM.md·ROADMAP.md·handoff/$role.md를 읽고, 리더가 아니면 리더에게 출근 알림, 그리고 묻지 말고 \"받은 부탁\"이나 \"지금 할 일\" 맨 위부터 바로 시작한다."
  else
    echo "[팀 알림] 이 폴더는 '$branch' 브랜치에 있다. TEAM.md를 읽고 자기 역할의 브랜치(lead·plan·design·engine·test)로 옮겨서 일한다. main에서는 직접 커밋하지 않는다."
  fi
fi

if command -v timeout >/dev/null 2>&1; then timeout 15 git fetch -q origin main 2>/dev/null; else git fetch -q origin main 2>/dev/null; fi
remote=$(git rev-parse -q --verify origin/main 2>/dev/null) || exit 0
behind=$(git rev-list --count HEAD..origin/main 2>/dev/null)
[ "${behind:-0}" -gt 0 ] || exit 0

watch="TEAM.md CLAUDE.md ROADMAP.md team/owners.txt"
[ -n "$role" ] && watch="$watch handoff/$role.md"
changed=$(git -c core.quotepath=false diff --name-only HEAD...origin/main -- $watch 2>/dev/null)
state=$(git rev-parse --git-path team-notice-seen)
seen=$(cat "$state" 2>/dev/null)

if [ -n "$changed" ] && [ "$seen" != "$remote" ]; then
  echo "[팀 알림] 다른 세션이 main에 공통 규칙이나 이 세션 앞으로 온 부탁을 올렸다. 지금 하던 일을 커밋한 뒤 받아 오고(git rebase origin/main 또는 git merge origin/main), 바뀐 파일을 다시 읽는다. 바뀐 파일: $(echo $changed)"
  git -c core.quotepath=false diff HEAD...origin/main -- $changed 2>/dev/null | grep '^[+-]' | grep -v '^\(+++\|---\)' | head -60
  echo "$remote" > "$state"
elif [ "$mode" = start ]; then
  echo "[팀 알림] main에 아직 받지 않은 커밋이 ${behind}개 있다. 일을 시작하기 전에 받아 온다."
fi
exit 0
