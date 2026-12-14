import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { changedPaths, checkConflictMarkers, fetchMain, git, mergeBase, repoInfo, rev, runGit, worktrees } from './local-git.mjs'
import { activePolicy, install, reinstall, toolsPaths } from './local-install.mjs'
import { checkUI } from './ui.mjs'

const guides = [
  'AGENTS.md', 'CLAUDE.md', 'TEAM.md', 'ROADMAP.md', 'GAME_DESIGN.md', 'CONTENT_RULES.md',
  'handoff/main.md', 'handoff/engine.md', 'handoff/design.md', 'handoff/test.md',
  'docs/pixel/UI_RULES.md', 'docs/pixel/ART_RULES.md', 'docs/pixel/SCREEN_INDEX.md', 'docs/pixel/SCREEN_PATTERNS.md',
  'docs/game-2.0/play-flow-guidelines.md', '.agents/skills', '.codex/agents', '.claude/agents',
  '.codex/hooks.json', '.claude/settings.json', '.claude/hooks', '.github/copilot-instructions.md', 'docs/policy.md',
]
const policies = [...guides, ...toolsPaths]
const originMain = 'refs/remotes/origin/main^{commit}'
const oid = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/
const roleFiles = { main: 'main', designer: 'design', developer: 'engine', tester: 'test' }

function ensureCurrent(base, head) {
  const common = mergeBase(base, head)
  const changed = changedPaths(common, base, policies)
  if (changed.length) {
    throw new Error([
      `작업에 아직 반영되지 않은 main 지침이 있습니다. origin/main ${base}`,
      ...changed.map(path => `- ${path}`),
      '진행 중인 변경을 보존한 뒤 최신 origin/main을 작업 브랜치에 병합하거나 리베이스하세요.',
    ].join('\n'))
  }
  return common
}

function ensureInstalledVersion(version, base) {
  if (version && changedPaths(version, base, toolsPaths).length) {
    throw new Error(`설치한 정책 검사기(${version})와 origin/main(${base})의 버전이 다릅니다. ${reinstall}`)
  }
}

function readGuide(base, path) {
  const result = runGit(['show', `${base}:${path}`])
  return result.status === 0 ? result.stdout.trim() : ''
}

function excerpt(source, headings, fallback = 10) {
  const lines = source.split('\n')
  const parts = []
  for (const heading of headings) {
    const start = lines.findIndex(line => line.startsWith(`## ${heading}`))
    if (start < 0) continue
    const end = lines.findIndex((line, index) => index > start && line.startsWith('## '))
    parts.push(lines.slice(start, end < 0 ? undefined : end).join('\n').trim())
  }
  return parts.length ? parts.join('\n\n') : lines.slice(0, fallback).join('\n').trim()
}

function roleOf(args) {
  if (!args.length) return 'main'
  if (args.length === 2 && args[0] === '--role' && Object.hasOwn(roleFiles, args[1])) return args[1]
  throw new Error('--role main|developer|designer|tester 중 하나를 사용하세요.')
}

function context(base, head, role) {
  const handoff = `handoff/${roleFiles[role]}.md`
  const files = [
    ['AGENTS.md', ['화면과 문구를 바꿀 때', '메인 채팅', '서브에이전트']],
    ['TEAM.md', ['구조']],
    ['ROADMAP.md', ['지금 할 일']],
    [handoff, role === 'main' ? ['다음 세션 시작'] : []],
    ['docs/pixel/UI_RULES.md', ['같은 행동에는 같은 컴포넌트', '화면 변경 검수']],
  ]
  const output = [
    `[프로젝트 정책] 역할 ${role} | origin/main ${base} | 작업 HEAD ${head}`,
    '작업 시작 전 AGENTS.md와 관련 원문을 읽으세요. 새 에이전트에 역할, 정책 버전, 원문 경로와 관련 규칙을 함께 전달하세요.',
    `기획·문구·아트·화면 기준은 GAME_DESIGN.md, CONTENT_RULES.md, docs/pixel/ART_RULES.md, docs/pixel/UI_RULES.md를 확인하세요.`,
  ]
  for (const [path, headings] of files) {
    const source = readGuide(base, path)
    if (source) output.push(`[원문 ${path} @ ${base}]\n${excerpt(source, headings)}`)
  }
  return output.join('\n\n')
}

function latestContext(role, version) {
  const base = fetchMain()
  const head = rev('HEAD^{commit}')
  const details = context(base, head, role)
  try {
    ensureInstalledVersion(version, base)
    ensureCurrent(base, head)
  } catch (error) {
    return { details, error }
  }
  return { details }
}

async function check(base, head, phase) {
  checkConflictMarkers(base, head)
  await checkUI({ base, head, phase })
}

function checkArgs(args) {
  if (args.length === 4 && args[0] === '--base' && args[2] === '--head' && oid.test(args[1]) && oid.test(args[3])) {
    return [rev(`${args[1]}^{commit}`), rev(`${args[3]}^{commit}`)]
  }
  throw new Error('check --base <sha> --head <sha> 형식으로 두 커밋의 전체 SHA를 지정하세요.')
}

async function preCommit(version) {
  if (git(['ls-files', '-u', '-z'])) throw new Error('스테이징 영역에 해결되지 않은 충돌이 있습니다.')
  const base = fetchMain()
  const head = rev('HEAD^{commit}')
  ensureInstalledVersion(version, base)
  ensureCurrent(base, head)
  await check(head, git(['write-tree']).trim(), 'commit')
}

async function prePush(args, version) {
  const remote = args[1]
  if (!remote) throw new Error('pre-push에 Git 원격 주소가 없습니다.')
  const updates = readFileSync(0, 'utf8').trim().split('\n').filter(Boolean).map(line => {
    const fields = line.split(/\s+/)
    if (fields.length !== 4 || !oid.test(fields[1]) || !oid.test(fields[3])) {
      throw new Error('pre-push가 올바른 Git 참조를 받지 못했습니다.')
    }
    const [, local, ref, previous] = fields
    if (ref === 'refs/heads/main') throw new Error('main 직접 푸시는 차단됩니다. 작업 브랜치의 PR을 사용하세요.')
    return { local, ref, previous }
  })
  const pending = updates.filter(({ local }) => !/^0+$/.test(local))
  if (!pending.length) return

  const base = fetchMain()
  ensureInstalledVersion(version, base)
  for (const { local, ref, previous } of pending) {
    const head = rev(`${local}^{commit}`)
    const common = ensureCurrent(base, head)
    if (!/^0+$/.test(previous)) {
      if (runGit(['cat-file', '-e', `${previous}^{object}`]).status !== 0) {
        git(['fetch', '--quiet', '--no-tags', '--no-write-fetch-head', '--', remote, previous], { network: true })
      }
      const before = rev(`${previous}^{commit}`)
      if (before !== common) checkConflictMarkers(before, head)
    }
    await check(common, head, 'push')
    console.log(`[프로젝트 정책] ${ref} 검사 통과 (${head})`)
  }
}

async function readHookInput() {
  if (process.stdin.isTTY) return ''
  return new Promise((resolveInput, reject) => {
    let input = ''
    const stop = () => {
      clearTimeout(timer)
      process.stdin.off('data', data)
      process.stdin.off('end', end)
      process.stdin.off('error', fail)
      process.stdin.pause()
    }
    const end = () => {
      stop()
      resolveInput(input)
    }
    const fail = error => {
      stop()
      reject(error)
    }
    const data = chunk => {
      input += chunk
      if (input.length > 100_000) fail(new Error('에이전트 훅 입력이 너무 큽니다.'))
    }
    const timer = setTimeout(() => fail(new Error('에이전트 훅 JSON 입력을 받지 못했습니다.')), 750)
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', data)
    process.stdin.once('end', end)
    process.stdin.once('error', fail)
  })
}

async function agentHook(repo, version) {
  const input = JSON.parse(await readHookInput())
  const event = input?.hook_event_name
  if (!['SessionStart', 'SubagentStart'].includes(event)) throw new Error('지원하는 에이전트 훅은 SessionStart, SubagentStart입니다.')
  const requestedRole = input.agent_type
  const role = Object.hasOwn(roleFiles, requestedRole) ? requestedRole : 'main'
  const command = 'node "$(git rev-parse --path-format=absolute --git-common-dir)/project-policy/current/local.mjs" context'
  let additionalContext
  try {
    if (!repo) throw new Error('프로젝트 Git 워크트리에서 실행하세요.')
    activePolicy(repo, version)
    const { details, error } = latestContext(role, version)
    additionalContext = error ? `작업을 중지하고 정책부터 동기화하세요. ${error.message}\n\n${details}` : details
  } catch (error) {
    additionalContext = `작업을 중지하고 프로젝트 정책을 확인하세요. ${error.message}\n${command}`
  }
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext } }))
}

function checkoutNotice(version) {
  try {
    const base = rev(originMain)
    ensureInstalledVersion(version, base)
    ensureCurrent(base, rev('HEAD^{commit}'))
  } catch (error) {
    console.error(`[프로젝트 정책] ${error.message}`)
  }
}

async function audit(repo, version) {
  const base = fetchMain()
  ensureInstalledVersion(version, base)
  console.log(`[프로젝트 정책] 설치 ${version} | origin/main ${base}`)
  const problems = []
  for (const path of worktrees()) {
    if (!existsSync(path)) continue
    try {
      activePolicy(repo, version, path)
      ensureCurrent(base, git(['rev-parse', 'HEAD'], { cwd: path }).trim())
      console.log(`확인 ${path}`)
    } catch (error) {
      problems.push(`${path}\n${error.message}`)
    }
  }
  if (problems.length) throw new Error(problems.join('\n'))
}

export async function run([command, ...args], version) {
  try {
    const repo = repoInfo()
    if (command === 'install') {
      if (args.length && (args.length !== 1 || args[0] !== '--auto')) throw new Error('install [--auto] 형식을 사용하세요.')
      install(repo, args[0] === '--auto')
      return
    }
    if (repo) process.chdir(repo.root)
    if (!version && repo && ['start', 'context', 'audit', 'post-checkout', 'pre-commit', 'pre-push', 'agent-hook'].includes(command)) {
      let installed
      try {
        installed = activePolicy(repo)
      } catch (error) {
        if (command !== 'agent-hook') throw error
      }
      if (installed) {
        const { run: trustedRun } = await import(installed.script)
        await trustedRun([command, ...args], installed.version)
        return
      }
    }
    if (command === 'agent-hook') {
      await agentHook(repo, version)
      return
    }
    if (!repo) throw new Error('프로젝트 Git 워크트리에서 실행하세요.')
    if (version && ['start', 'context', 'pre-commit', 'pre-push'].includes(command)) activePolicy(repo, version)
    switch (command) {
      case 'start':
      case 'context': {
        const { details, error } = latestContext(roleOf(args), version)
        console.log(details)
        if (error) throw error
        break
      }
      case 'audit':
        await audit(repo, version)
        break
      case 'post-checkout':
        if (!args.length || args[2] === '1') checkoutNotice(version)
        break
      case 'pre-commit':
        await preCommit(version)
        break
      case 'pre-push':
        await prePush(args, version)
        break
      case 'check': {
        const [base, head] = checkArgs(args)
        await check(ensureCurrent(base, head), head, 'ci')
        break
      }
      default:
        throw new Error('install|start|context|audit|pre-commit|pre-push|check 중 하나를 사용하세요.')
    }
  } catch (error) {
    console.error(`[프로젝트 정책] ${error.message}`)
    process.exitCode = 1
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run(process.argv.slice(2))
}
