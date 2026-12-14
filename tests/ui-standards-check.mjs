import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { findUiStandards, uiCopyFiles } from './lib/ui-standards.mjs';

const scope = ['src/ui', 'src/main.tsx', ...uiCopyFiles];
const uiSource = path => uiCopyFiles.includes(path) ||
  (/\.(?:tsx|jsx|css)$/.test(path) && !/\.(?:test|spec)\.[jt]sx$/.test(path));

function git(args, cwd, optional = []) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (result.status === 0) return result.stdout;
  if (optional.includes(result.status) || (result.error?.code === 'ENOENT' && optional.includes('ENOENT'))) return;
  throw new Error(result.error?.message || result.stderr.trim() || `git ${args[0]} 실패 (종료 코드 ${result.status})`);
}

function changedFiles(root, base) {
  const tracked = git(['diff', '--name-status', '-z', '--find-renames', '--diff-filter=ACMRT', base, '--', ...scope], root);
  const files = new Map();
  const fields = tracked.split('\0');
  for (let i = 0; i < fields.length - 1;) {
    const status = fields[i++];
    const oldPath = fields[i++];
    const path = /^[RC]/.test(status) ? fields[i++] : oldPath;
    files.set(path, status === 'A' ? undefined : oldPath);
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z', '--', ...scope], root);
  for (const path of untracked.split('\0').filter(Boolean)) files.set(path, undefined);
  return [...files].filter(([path]) => uiSource(path)).sort(([a], [b]) => a.localeCompare(b));
}

function addedRanges(root, base, oldPath, path) {
  const patch = git(['diff', '--no-color', '--no-ext-diff', '--no-textconv', '--unified=0',
    '--find-renames', base, '--', ...new Set([oldPath, path])], root);
  return [...patch.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)]
    .map(([, start, count = '1']) => [Number(start), Number(start) + Number(count)]);
}

function newFindings(current, previous, ranges) {
  const counts = new Map();
  for (const { key } of previous) counts.set(key, (counts.get(key) ?? 0) + 1);
  const added = ({ line }) => ranges.some(([from, until]) => line >= from && line < until);
  // 동일한 항목이 하나 더 생기면 기존 줄의 항목을 먼저 차감해 새 줄을 가리킨다.
  return current.sort((a, b) => Number(added(a)) - Number(added(b))).filter(({ key }) => {
    const remaining = counts.get(key) ?? 0;
    if (remaining === 0) return true;
    counts.set(key, remaining - 1);
    return false;
  }).sort((a, b) => a.line - b.line || a.key.localeCompare(b.key));
}

function run() {
  const { values } = parseArgs({ options: {
    base: { type: 'string' },
    'if-base-available': { type: 'boolean' },
  } });
  const baseRef = values.base ?? 'origin/main';
  const optional = Boolean(values['if-base-available'] && values.base === undefined);
  const root = git(['rev-parse', '--show-toplevel'], process.cwd(), optional ? [128, 'ENOENT'] : [])?.trim();
  const commit = root && git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${baseRef}^{commit}`], root, [1])?.trim();
  const base = commit && git(['merge-base', commit, 'HEAD'], root, [1])?.trim();
  if (!base) {
    if (!optional) throw new Error(`비교 기준 ${baseRef}의 공통 조상을 찾을 수 없습니다. --base <git-ref>로 비교 기준을 지정하세요.`);
    console.log(`UI 디자인 검사 생략 (${baseRef} 비교 기준 없음)`);
    return;
  }

  let errors = 0;
  let reviews = 0;
  const files = changedFiles(root, base);
  for (const [path, oldPath] of files) {
    const current = findUiStandards(readFileSync(join(root, path), 'utf8'), path);
    if (!current.length) continue;
    const previous = oldPath && uiSource(oldPath)
      ? findUiStandards(git(['show', `${base}:${oldPath}`], root), oldPath)
      : [];
    const ranges = previous.length ? addedRanges(root, base, oldPath, path) : [];
    for (const { level, line, message } of newFindings(current, previous, ranges)) {
      if (level === '실패') errors++;
      else reviews++;
      console.log(`${path}:${line} [${level}] ${message}`);
    }
  }
  console.log(`UI 디자인 검사 · 변경 파일 ${files.length}개 · 실패 ${errors}건 · 검토 ${reviews}건 (${baseRef})`);
  if (errors) process.exitCode = 1;
}

try {
  run();
} catch (error) {
  console.error(`UI 디자인 검사 오류 · ${error.message}`);
  process.exitCode = 2;
}
