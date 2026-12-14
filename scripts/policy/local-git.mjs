import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

export function runGit(args, { cwd, binary = false, network = false } = {}) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: binary ? undefined : 'utf8',
    env: { ...process.env, LC_ALL: 'C', ...(network ? { GIT_TERMINAL_PROMPT: '0' } : {}) },
    maxBuffer: 32 * 1024 * 1024,
    timeout: network ? 25_000 : undefined,
  })
  if (result.error) throw result.error
  return result
}

export function git(args, options) {
  const result = runGit(args, options)
  if (result.status !== 0) {
    throw new Error(result.stderr.toString().trim() || `git ${args[0]} 실행에 실패했습니다.`)
  }
  return result.stdout
}

export function rev(ref) {
  return git(['rev-parse', '--verify', '--end-of-options', ref]).trim()
}

export function repoInfo() {
  const result = runGit(['rev-parse', '--show-toplevel', '--path-format=absolute', '--git-common-dir'])
  if (result.status !== 0) return null
  const [root, common] = result.stdout.replace(/\n$/, '').split('\n')
  return { root: resolve(root), common: resolve(common) }
}

export function worktrees() {
  return git(['worktree', 'list', '--porcelain', '-z']).split('\0').filter(line => line.startsWith('worktree '))
    .map(line => line.slice('worktree '.length))
}

export function fetchMain() {
  try {
    git(['fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', '+refs/heads/main:refs/remotes/origin/main'], { network: true })
  } catch (error) {
    throw new Error(`origin/main을 갱신할 수 없습니다. 연결과 origin 접근 권한을 확인하세요.\n${error.message}`)
  }
  return rev('refs/remotes/origin/main^{commit}')
}

export function mergeBase(base, head) {
  const result = runGit(['merge-base', base, head])
  if (result.status === 1) throw new Error('main과 공통 조상이 없습니다. shallow clone이면 전체 기록을 받아 오세요.')
  if (result.status !== 0) throw new Error(result.stderr.trim())
  return result.stdout.trim()
}

export function changedPaths(base, head, paths) {
  return git(['diff', '--name-only', '-z', base, head, '--', ...paths]).split('\0').filter(Boolean)
}

export function checkConflictMarkers(base, head) {
  const result = runGit(['diff', '--check', '--no-ext-diff', base, head, '--'])
  if (result.status === 0) return
  if (result.status !== 2) throw new Error(result.stderr.trim() || 'Git 충돌 표시 검사에 실패했습니다.')
  const markers = result.stdout.split('\n').filter(line => line.endsWith('leftover conflict marker'))
  if (markers.length) throw new Error(`합치는 표시를 지운 뒤 다시 시도하세요.\n${markers.join('\n')}`)
}
