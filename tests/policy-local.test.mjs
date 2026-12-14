import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const source = fileURLToPath(new URL('..', import.meta.url))
const env = { ...process.env, GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_COUNT: '0' }
delete env.CI
delete env.GITHUB_ACTIONS
delete env.INIT_CWD

function run(cwd, executable, args, options = {}) {
  const result = spawnSync(executable, args, { cwd, env, encoding: 'utf8', timeout: 15_000, ...options })
  assert.ifError(result.error)
  return result
}

function ok(result) {
  assert.equal(result.status, 0, result.stderr || result.stdout)
  return result.stdout.trim()
}

function rejects(result, reason) {
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, reason)
}

function git(cwd, ...args) {
  return run(cwd, 'git', args)
}

function write(cwd, file, contents) {
  const path = join(cwd, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, contents)
}

function fixture(t) {
  const temporary = mkdtempSync(join(tmpdir(), 'project policy '))
  t.after(() => rmSync(temporary, { recursive: true, force: true }))
  const origin = join(temporary, 'origin')
  const seed = join(temporary, 'upstream')
  const clone = join(temporary, 'local')
  ok(git(temporary, 'init', '--bare', '--initial-branch=main', origin))
  ok(git(temporary, 'clone', origin, seed))
  for (const path of ['scripts/policy/local.mjs', 'scripts/policy/local-git.mjs', 'scripts/policy/local-install.mjs',
    '.githooks/pre-commit', '.githooks/pre-push', '.githooks/post-checkout']) {
    mkdirSync(dirname(join(seed, path)), { recursive: true })
    copyFileSync(join(source, path), join(seed, path))
    if (path.startsWith('.githooks')) chmodSync(join(seed, path), 0o755)
  }
  write(seed, 'scripts/policy/ui.mjs', `import { spawnSync } from 'node:child_process'
export function checkUI({ head, phase }) {
  if (spawnSync('git', ['cat-file', '-e', head + ':forbidden-ui.txt']).status === 0) throw new Error(phase + ' UI 검사 실패')
}
`)
  write(seed, 'AGENTS.md', '# 최신 작업 지침\n\n## 화면과 문구를 바꿀 때\n\n공통 부품을 사용한다.\n')
  write(seed, 'docs/pixel/UI_RULES.md', '# UI 기준\n\n## 같은 행동에는 같은 컴포넌트\n\n직접 렌더한다.\n')
  ok(git(seed, 'add', '.'))
  commit(seed, 'seed policy')
  ok(git(seed, 'push', 'origin', 'main'))
  ok(git(temporary, 'clone', origin, clone))
  identify(clone)
  return { temporary, origin, seed, clone }
}

function identify(cwd) {
  ok(git(cwd, 'config', 'user.name', 'Policy Fixture'))
  ok(git(cwd, 'config', 'user.email', 'fixture@example.test'))
}

function commit(cwd, message) {
  identify(cwd)
  return git(cwd, 'commit', '-m', message)
}

function local(cwd, ...args) {
  return run(cwd, process.execPath, ['scripts/policy/local.mjs', ...args])
}

function launch(cwd, entry, args, options) {
  return run(cwd, process.execPath, [entry, ...args], options)
}

test('설치는 기존 워크트리에서 신뢰본으로 커밋과 실제 푸시 참조를 검사한다', t => {
  const { temporary, seed, clone } = fixture(t)
  const old = join(temporary, 'feature worktree')
  ok(git(clone, 'worktree', 'add', '-b', 'feature', old))
  ok(git(clone, 'config', 'core.hooksPath', '.githooks'))
  ok(local(clone, 'install', '--auto'))
  const hooks = ok(git(old, 'config', 'core.hooksPath'))
  assert.match(hooks, /project-policy[/\\]hooks$/)
  const entry = join(dirname(hooks), 'current', 'local.mjs')
  assert.match(ok(launch(old, entry, ['context', '--role', 'developer'])), /역할 developer[\s\S]+공통 부품을 사용한다/)
  const event = JSON.parse(ok(launch(old, entry, ['agent-hook'], {
    input: JSON.stringify({ hook_event_name: 'SubagentStart', agent_type: 'developer' }),
  })))
  assert.equal(event.hookSpecificOutput.hookEventName, 'SubagentStart')
  assert.match(event.hookSpecificOutput.additionalContext, /역할 developer/)

  write(old, 'forbidden-ui.txt', 'staged\n')
  ok(git(old, 'add', 'forbidden-ui.txt'))
  rmSync(join(old, 'forbidden-ui.txt'))
  rejects(commit(old, 'staged violation'), /commit UI 검사 실패/)
  ok(git(old, 'reset', '--', 'forbidden-ui.txt'))

  write(old, 'game.txt', '<<<<<<< HEAD\ngame\n=======\nplay\n>>>>>>> other\n')
  ok(git(old, 'add', 'game.txt'))
  rejects(commit(old, 'unresolved conflict'), /합치는 표시/)
  write(old, 'game.txt', 'play\n')
  ok(git(old, 'add', 'game.txt'))
  ok(commit(old, 'game'))
  ok(git(clone, 'push', 'origin', 'feature:feature'))
  rejects(git(clone, 'push', 'origin', 'feature:main'), /main 직접 푸시/)
  ok(git(clone, 'push', 'origin', ':feature'))

  write(seed, 'AGENTS.md', '# 바뀐 원격 지침\n')
  ok(git(seed, 'add', 'AGENTS.md'))
  ok(commit(seed, 'upstream policy change'))
  ok(git(seed, 'push', 'origin', 'main'))
  write(old, 'game.txt', '진행 중인 변경\n')
  ok(git(old, 'add', 'game.txt'))
  rejects(commit(old, 'stale'), /반영되지 않은 main 지침[\s\S]+AGENTS\.md/)
  assert.equal(readFileSync(join(old, 'game.txt'), 'utf8'), '진행 중인 변경\n')
  rejects(git(clone, 'push', 'origin', 'feature:feature'), /반영되지 않은 main 지침/)
  const notice = git(old, 'checkout', '--detach', 'HEAD')
  ok(notice)
  assert.match(notice.stderr, /반영되지 않은 main 지침/)
  rejects(launch(old, entry, ['start']), /반영되지 않은 main 지침/)
  const stale = JSON.parse(ok(launch(old, entry, ['agent-hook'], {
    input: '{"hook_event_name":"SessionStart"}',
  })))
  assert.match(stale.hookSpecificOutput.additionalContext, /작업을 중지하고 정책부터 동기화하세요/)
  rejects(local(clone, 'audit'), /feature worktree[\s\S]+AGENTS\.md/)
})

test('자동 설치는 검증되지 않은 파일이나 기존 설치본과 custom hook을 덮지 않는다', t => {
  const { temporary, seed, clone } = fixture(t)
  const common = ok(git(clone, 'rev-parse', '--path-format=absolute', '--git-common-dir'))
  const policy = join(common, 'project-policy')
  const original = readFileSync(join(clone, 'scripts/policy/ui.mjs'))
  rejects(local(clone, 'start'), /공용 프로젝트 정책이 설치되지 않았습니다/)
  const uninstalled = JSON.parse(ok(launch(clone, join(clone, 'scripts/policy/local.mjs'), ['agent-hook'], {
    input: '{"hook_event_name":"SessionStart"}',
  })))
  assert.match(uninstalled.hookSpecificOutput.additionalContext, /공용 프로젝트 정책이 설치되지 않았습니다/)
  ok(launch(clone, join(clone, 'scripts/policy/local.mjs'), ['install', '--auto'], {
    env: { ...env, CI: 'true' },
  }))
  ok(launch(clone, join(clone, 'scripts/policy/local.mjs'), ['install', '--auto'], {
    env: { ...env, INIT_CWD: join(clone, 'scripts') },
  }))
  assert.equal(existsSync(policy), false)
  write(clone, 'scripts/policy/ui.mjs', 'export function checkUI() {}\n')
  ok(local(clone, 'install', '--auto'))
  assert.equal(existsSync(policy), false)
  writeFileSync(join(clone, 'scripts/policy/ui.mjs'), original)
  const custom = join(temporary, 'my hooks')
  mkdirSync(custom)
  write(custom, 'pre-commit', '#!/bin/sh\nexit 0\n')
  ok(git(clone, 'config', 'core.hooksPath', custom))
  ok(local(clone, 'install', '--auto'))
  rejects(local(clone, 'install'), /사용자 Git 훅/)
  assert.equal(ok(git(clone, 'config', 'core.hooksPath')), custom)
  ok(git(clone, 'config', '--unset', 'core.hooksPath'))
  ok(local(clone, 'install', '--auto'))
  const previous = readFileSync(join(policy, 'active'), 'utf8')
  ok(git(clone, 'config', 'core.hooksPath', custom))
  rejects(local(clone, 'context'), /공용 Git 훅이 활성화되지 않았습니다/)
  ok(git(clone, 'config', 'core.hooksPath', join(policy, 'hooks')))

  write(seed, 'scripts/policy/ui.mjs', 'export function checkUI() {}\n')
  ok(git(seed, 'add', 'scripts/policy/ui.mjs'))
  ok(commit(seed, 'updated trusted verifier'))
  ok(git(seed, 'push', 'origin', 'main'))
  ok(git(clone, 'pull', '--ff-only'))
  ok(local(clone, 'install', '--auto'))
  assert.equal(readFileSync(join(policy, 'active'), 'utf8'), previous)
  const entry = join(policy, 'current', 'local.mjs')
  rejects(launch(clone, entry, ['start']), /버전이 다릅니다[\s\S]+local\.mjs install/)
  ok(local(clone, 'install'))
  assert.notEqual(readFileSync(join(policy, 'active'), 'utf8'), previous)
  assert.match(ok(local(clone, 'audit')), /확인/)
})

test('CI 검사는 원격 없이 비교하고 현재 지침 자체의 개정을 허용한다', t => {
  const { clone } = fixture(t)
  const base = ok(git(clone, 'rev-parse', 'HEAD'))
  ok(git(clone, 'remote', 'remove', 'origin'))
  write(clone, 'AGENTS.md', '# 정책을 개정합니다\n')
  ok(git(clone, 'add', 'AGENTS.md'))
  ok(commit(clone, 'edit current policy'))
  const head = ok(git(clone, 'rev-parse', 'HEAD'))
  ok(local(clone, 'check', '--base', base, '--head', head))
  rejects(local(clone, 'check', '--base', head, '--head', base), /반영되지 않은 main 지침/)
  write(clone, 'forbidden-ui.txt', 'bad\n')
  ok(git(clone, 'add', 'forbidden-ui.txt'))
  ok(commit(clone, 'unapproved UI'))
  rejects(local(clone, 'check', '--base', base, '--head', ok(git(clone, 'rev-parse', 'HEAD'))), /ci UI 검사 실패/)
})
