#!/usr/bin/env bash
# 세션 시작 검사는 공용 프로젝트 정책 훅에서 실행한다.
# 프롬프트 사이에 origin/main이 바뀌면 새 지침을 알린다.

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
entry="$common/project-policy/current/local.mjs"
[ -f "$entry" ] || exit 0

if command -v timeout >/dev/null 2>&1; then
  timeout 15 git fetch -q --no-tags --no-write-fetch-head origin +refs/heads/main:refs/remotes/origin/main 2>/dev/null || exit 0
else
  GIT_TERMINAL_PROMPT=0 git fetch -q --no-tags --no-write-fetch-head origin +refs/heads/main:refs/remotes/origin/main 2>/dev/null || exit 0
fi
remote=$(git rev-parse -q --verify origin/main 2>/dev/null) || exit 0
state=$(git rev-parse --git-path team-notice-seen) || exit 0
seen=$(cat "$state" 2>/dev/null)
[ "$seen" != "$remote" ] || exit 0

node "$entry" post-checkout 2>&1
printf '%s\n' "$remote" > "$state"
