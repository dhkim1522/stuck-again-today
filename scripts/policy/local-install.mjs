import { accessSync, constants, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { fetchMain, git, rev, runGit, worktrees } from './local-git.mjs'

const hookNames = ['pre-commit', 'pre-push', 'post-checkout']
export const toolsPaths = ['scripts/policy', '.githooks']
export const reinstall = '최신 main에서 node scripts/policy/local.mjs install을 실행하세요.'

const launcher = `import { readFileSync } from 'node:fs'
const version = readFileSync(new URL('../active', import.meta.url), 'utf8').trim()
if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(version)) throw new Error('프로젝트 정책 설치 버전을 읽을 수 없습니다.')
const { run } = await import(\`../versions/\${version}/scripts/policy/local.mjs\`)
await run(process.argv.slice(2), version)
`

export function policyPaths(common) {
  const root = join(common, 'project-policy')
  return { root, hooks: join(root, 'hooks'), active: join(root, 'active') }
}

export function configuredHooks(cwd) {
  const result = runGit(['config', '--get', 'core.hooksPath'], { cwd })
  if (result.status === 1) return null
  if (result.status !== 0) throw new Error(result.stderr.trim())
  return result.stdout.trim()
}

function readRegular(path) {
  if (!lstatSync(path).isFile()) throw new Error(`일반 파일인지 확인하세요. ${path}`)
  return readFileSync(path)
}

function makeDirectory(path) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
  if (!lstatSync(path).isDirectory()) throw new Error(`정책 설치 경로를 확인하세요. ${path}`)
}

function validateHooks(repo, destination, active, files) {
  for (const worktree of worktrees()) {
    if (!existsSync(worktree)) continue
    const configured = configuredHooks(worktree)
    const scope = runGit(['config', '--show-scope', '--get', 'core.hooksPath'], { cwd: worktree }).stdout.split('\t')[0]
    if (['worktree', 'command'].includes(scope) && configured !== destination) {
      throw new Error(`이 워크트리에서 별도 core.hooksPath를 사용합니다. 설정을 확인하세요. ${worktree}`)
    }
    const hooks = configured ? resolve(worktree, configured) : join(repo.common, 'hooks')
    if (hooks === destination) continue
    if (!configured) {
      if (!existsSync(hooks) || readdirSync(hooks).every(name => name.endsWith('.sample'))) continue
    } else if (configured === '.githooks' && existsSync(hooks) && lstatSync(hooks).isDirectory()) {
      const tracked = readdirSync(hooks).every(name => {
        if (!hookNames.includes(name)) return false
        const blob = runGit(['show', `HEAD:.githooks/${name}`], { cwd: worktree, binary: true })
        return blob.status === 0 && readRegular(join(hooks, name)).equals(blob.stdout)
      })
      if (tracked) continue
    }
    throw new Error(`사용자 Git 훅을 유지했습니다. core.hooksPath 또는 기존 훅을 확인하세요. ${hooks}`)
  }
  if (!existsSync(destination)) return
  for (const name of readdirSync(destination)) {
    const installed = join(destination, name)
    const expected = files.find(file => file.path === `.githooks/${name}`)
    if (!hookNames.includes(name) || !expected) throw new Error(`기존 Git 훅을 유지했습니다. ${installed}`)
    const contents = readRegular(installed)
    if (active && contents.equals(readRegular(join(dirname(destination), 'versions', active, '.githooks', name)))) continue
    if (!contents.equals(git(['cat-file', 'blob', expected.object], { binary: true }))) {
      throw new Error(`수정된 Git 훅을 유지했습니다. ${installed}`)
    }
  }
}

function snapshotFiles(version) {
  const files = git(['ls-tree', '-r', '-z', '--full-tree', version, '--', ...toolsPaths]).split('\0').filter(Boolean)
    .map(entry => {
      const tab = entry.indexOf('\t')
      const [mode, type, object] = entry.slice(0, tab).split(' ')
      const path = entry.slice(tab + 1)
      if (type !== 'blob' || !['100644', '100755'].includes(mode) ||
          !path.split('/').every(part => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..')) {
        throw new Error(`정책 파일 경로를 확인하세요. ${path}`)
      }
      return { mode, object, path }
    })
  const required = ['scripts/policy/local.mjs', 'scripts/policy/ui.mjs', ...hookNames.map(name => `.githooks/${name}`)]
  if (required.some(path => !files.some(file => file.path === path))) {
    throw new Error('origin/main에서 배포된 프로젝트 정책 파일을 찾을 수 없습니다.')
  }
  return files
}

function readActive(path) {
  if (!existsSync(path)) return null
  const version = readRegular(path).toString().trim()
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(version)) throw new Error('프로젝트 정책 설치 버전을 읽을 수 없습니다.')
  return version
}

export function activePolicy(repo, selectedVersion, cwd = repo.root) {
  const { root, hooks, active } = policyPaths(repo.common)
  const version = readActive(active)
  if (!version) throw new Error(`공용 프로젝트 정책이 설치되지 않았습니다. ${reinstall}`)
  if (selectedVersion && version !== selectedVersion) throw new Error('정책을 갱신했습니다. 명령을 다시 실행하세요.')
  if (configuredHooks(cwd) !== hooks) throw new Error(`공용 Git 훅이 활성화되지 않았습니다. ${reinstall}`)
  const snapshot = join(root, 'versions', version)
  try {
    const entry = join(root, 'current', 'local.mjs')
    if (readRegular(entry).toString() !== launcher) throw new Error(entry)
    for (const name of hookNames) {
      const hook = join(hooks, name)
      accessSync(hook, constants.X_OK)
      if (!readRegular(hook).equals(readRegular(join(snapshot, '.githooks', name)))) throw new Error(hook)
    }
  } catch {
    throw new Error(`공용 Git 훅 설치 파일을 확인할 수 없습니다. ${reinstall}`)
  }
  return { version, script: pathToFileURL(join(snapshot, 'scripts', 'policy', 'local.mjs')).href }
}

function copySnapshot(versions, version, files) {
  const temporary = mkdtempSync(join(versions, 'install-'))
  try {
    for (const { mode, object, path } of files) {
      const file = join(temporary, path)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, git(['cat-file', 'blob', object], { binary: true }), { mode: Number.parseInt(mode.slice(-3), 8) })
    }
    renameSync(temporary, join(versions, version))
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}

export function install(repo, auto) {
  if (auto && (process.env.CI || process.env.GITHUB_ACTIONS || !repo)) return
  if (!repo) throw new Error('Git 저장소의 루트에서 정책 설치를 실행하세요.')
  const sameRoot = path => existsSync(path) && realpathSync(path) === realpathSync(repo.root)
  if (!sameRoot(process.cwd()) || (auto && process.env.INIT_CWD && !sameRoot(process.env.INIT_CWD))) {
    if (auto) return
    throw new Error('Git 저장소의 루트에서 정책 설치를 실행하세요.')
  }

  const { root, hooks, active } = policyPaths(repo.common)
  const previous = readActive(active)
  if (auto && previous) return
  const origin = runGit(['rev-parse', '--verify', 'refs/remotes/origin/main^{commit}'])
  if (auto && (origin.status !== 0 || rev('HEAD^{commit}') !== origin.stdout.trim())) return
  const version = auto ? origin.stdout.trim() : fetchMain()
  const files = snapshotFiles(version)
  if (auto && files.some(({ object, path }) => {
    const source = join(repo.root, path)
    return !existsSync(source) || relative(realpathSync(repo.root), realpathSync(source)) !== relative(repo.root, source) ||
      !lstatSync(source).isFile() || !readRegular(source).equals(git(['cat-file', 'blob', object], { binary: true }))
  })) return
  if (auto && dirname(fileURLToPath(import.meta.url)) !== join(repo.root, 'scripts', 'policy')) return

  try {
    validateHooks(repo, hooks, previous, files)
  } catch (error) {
    if (!auto) throw error
    console.error(`[프로젝트 정책] ${error.message}`)
    return
  }

  makeDirectory(root)
  const lock = join(root, 'install-lock')
  mkdirSync(lock)
  try {
    if (readActive(active) !== previous || rev('refs/remotes/origin/main^{commit}') !== version) {
      throw new Error('설치하는 동안 정책 버전이 바뀌었습니다. 설치 명령을 다시 실행하세요.')
    }
    const versions = join(root, 'versions')
    const current = join(root, 'current')
    const entry = join(current, 'local.mjs')
    makeDirectory(versions)
    makeDirectory(current)
    makeDirectory(hooks)
    const snapshot = join(versions, version)
    if (!existsSync(snapshot)) copySnapshot(versions, version, files)
    if (!lstatSync(snapshot).isDirectory() || files.some(({ object, path }) => {
      return !readRegular(join(snapshot, path)).equals(git(['cat-file', 'blob', object], { binary: true }))
    })) throw new Error(`저장된 정책 스냅샷을 확인하세요. ${snapshot}`)
    if (!existsSync(entry)) writeFileSync(entry, launcher, { flag: 'wx' })
    if (readRegular(entry).toString() !== launcher) throw new Error(`정책 실행 파일을 확인하세요. ${entry}`)
    for (const name of hookNames) {
      const hook = join(hooks, name)
      const contents = readRegular(join(snapshot, '.githooks', name))
      if (existsSync(hook) && readRegular(hook).equals(contents)) {
        try {
          accessSync(hook, constants.X_OK)
          continue
        } catch {
          // Replace known project hooks whose executable bit was lost.
        }
      }
      const temporary = join(lock, name)
      writeFileSync(temporary, contents, { mode: 0o755 })
      renameSync(temporary, hook)
    }
    const pointer = join(lock, 'active')
    writeFileSync(pointer, `${version}\n`)
    renameSync(pointer, active)
    if (!isAbsolute(hooks)) throw new Error('Git 훅 설치 경로는 절대 경로여야 합니다.')
    git(['config', '--local', 'core.hooksPath', hooks])
    for (const worktree of worktrees()) {
      if (existsSync(worktree) && configuredHooks(worktree) !== hooks) {
        throw new Error(`이 워크트리에서 별도 core.hooksPath를 사용합니다. 설정을 확인하세요. ${worktree}`)
      }
    }
    console.log(`[프로젝트 정책] ${version} 설치 완료. ${hooks}`)
  } finally {
    rmSync(lock, { recursive: true, force: true })
  }
}
