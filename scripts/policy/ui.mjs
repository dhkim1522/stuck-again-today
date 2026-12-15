import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { scanUI, readImports, readExports } from './ui-scan.mjs';
import { approvalFile, approvedFindings, evidenceErrors, resolvesTo } from './ui-evidence.mjs';

const copyData = /^(?:src\/data\/(?:guide|notices|recoveryCopy)\.ts)$/;
const sourcePath = path => !/\.(?:spec|test)\.[cm]?[jt]sx?$/.test(path) && (
  /^src\/.*\.(?:tsx|jsx|css)$/.test(path) ||
  /^src\/ui\/.*\.[cm]?[jt]s$/.test(path) ||
  /^docs\/pixel\/.*\.src\.html$/.test(path) ||
  /^docs\/(?:screens|pixel\/previews)\/.*\.(?:[cm]?[jt]sx?|html|css)$/.test(path) ||
  path === 'index.html' || copyData.test(path)
);

function git(args, { binary = false, optional = false } = {}) {
  const result = spawnSync('git', args, { encoding: binary ? null : 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status === 0) return result.stdout;
  if (optional && result.status !== null) return;
  const stderr = String(result.stderr ?? '').trim();
  throw new Error(result.error?.message || stderr || `git ${args[0]} 실패 (${result.status})`);
}

function openTree(ref) {
  if (typeof ref !== 'string' || !ref.length) throw new Error('UI 검사에 Git 비교 트리 두 개가 필요합니다.');
  const sha = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{tree}`]).trim();
  const entries = new Map();
  const objects = new Map();
  for (const item of git(['ls-tree', '-r', '-z', sha]).split('\0').filter(Boolean)) {
    const fields = item.match(/^100(?:644|755) blob ([a-f\d]+)\t([^]+)$/);
    if (fields) entries.set(fields[2], fields[1]);
  }
  return {
    sha,
    entries,
    oid: path => entries.get(path),
    blob(path) {
      const oid = entries.get(path);
      if (!oid) return;
      if (!objects.has(oid)) objects.set(oid, git(['cat-file', 'blob', oid], { binary: true }));
      return objects.get(oid);
    },
    source(path) {
      return this.blob(path)?.toString('utf8');
    },
  };
}

function diff(base, head) {
  const fields = git(['diff', '--no-ext-diff', '--no-textconv', '--name-status', '-z', '--find-renames', base.sha, head.sha])
    .split('\0');
  const changes = [];
  for (let i = 0; i < fields.length - 1;) {
    const status = fields[i++];
    const previous = fields[i++];
    const path = status.startsWith('R') ? fields[i++] : previous;
    changes.push({ status, path, previous });
  }
  return changes;
}

function isInteractive(tree, path) {
  if (!sourcePath(path)) return false;
  if (copyData.test(path) || /\.(?:css|jsx|tsx)$/.test(path) || /^docs\/pixel\/.*\.src\.html$/.test(path)) return true;
  const source = tree.source(path) ?? '';
  return /<(?:[A-Z][\w.]*(?=[\s/>])|button\b|dialog\b)|\b(?:role\s*=\s*['"](?:button|tab|dialog)|createElement\s*\(|innerHTML|createRoot\b|renderToString\b|<script\b|<style\b|<input\s+[^>]*\btype=['"](?:button|submit|reset))/.test(source);
}

function createScanner() {
  const cache = new Map();
  const styleAliases = new Map();
  function aliasesFor(tree) {
    if (!styleAliases.has(tree.sha)) {
      const aliases = new Set();
      for (const path of tree.entries.keys()) {
        if (/^src\/.*\.[jt]sx$/.test(path)) {
          for (const cssClass of scan(path, tree).classes) aliases.add(cssClass);
        }
      }
      styleAliases.set(tree.sha, aliases);
    }
    return styleAliases.get(tree.sha);
  }
  function scan(path, tree) {
    const key = `${tree.sha}:${path}`;
    if (!cache.has(key)) {
      const aliases = /\.(?:css|html)$/.test(path) ? aliasesFor(tree) : undefined;
      cache.set(key, scanUI(tree.source(path) ?? '', path, aliases));
    }
    return cache.get(key);
  }
  return { scan, aliasesFor };
}

function increment(values, key) {
  values.set(key, (values.get(key) ?? 0) + 1);
}

function newItems(current, prior, key) {
  const counts = new Map();
  for (const item of prior) increment(counts, key(item));
  return current.filter(item => {
    const name = key(item);
    const count = counts.get(name) ?? 0;
    if (count === 0) return true;
    counts.set(name, count - 1);
    return false;
  });
}

function duplicateFindings(context, path, priorPath) {
  const { changes, head, base, scans } = context;
  const current = scans(path, head).shapes;
  const shapeKey = shape => `${shape.kind}\0${shape.scope}\0${shape.key}`;
  const previous = scans(priorPath, base).shapes;
  const added = newItems(current, previous, shapeKey);
  if (!added.length) return [];
  if (!context.shapeIndex) {
    context.shapeIndex = new Map();
    // Existing shapes are considered first, including files replaced in the current tree.
    const previousEntries = [...base.entries.keys()].filter(path => sourcePath(path) && /\.(?:[jt]sx|css|html)$/.test(path));
    const inputs = [
      ...previousEntries.map(path => [path, base]),
      ...changes.filter(({ path }) => sourcePath(path) && head.oid(path)).map(({ path }) => [path, head]),
    ];
    for (const [file, tree] of inputs) {
      for (const shape of scans(file, tree).shapes) {
        const key = `${shape.kind}\0${shape.key}`;
        if (!context.shapeIndex.has(key)) context.shapeIndex.set(key, []);
        context.shapeIndex.get(key).push({ file, tree, ...shape });
      }
    }
  }
  return added.flatMap(shape => {
    const index = context.shapeIndex.get(`${shape.kind}\0${shape.key}`) ?? [];
    const origin = index.find(candidate => {
      if (candidate.tree === base) {
        if (candidate.file !== priorPath) return true;
        if (candidate.scope !== shape.scope && shape.kind === 'css') return true;
        return current.filter(item => item.key === shape.key).length >
          previous.filter(item => item.key === shape.key).length;
      }
      if (candidate.file !== path) return candidate.file < path;
      return shape.scope !== candidate.scope && shape.line > candidate.line;
    });
    if (!origin) return [];
    return [{
      rule: `duplicate-${shape.kind}`,
      detail: `${shape.scope} ${shape.key}`,
      message: `${origin.file}:${origin.line}의 ${shape.kind === 'jsx' ? 'JSX 구조' : '스타일'}를 복제했습니다. 기존 부품을 렌더하거나 공통 구현을 사용하세요.`,
      line: shape.line,
    }];
  });
}

function findingKey(item) {
  return `${item.rule}\0${item.detail}`;
}

function fingerprint(item, source) {
  const lines = source.split('\n');
  const excerpt = lines.slice(Math.max(0, item.line - 1), item.line + 2).map(line => line.trim()).join('\n');
  return createHash('sha256').update(`${findingKey(item)}\0${excerpt}`).digest('hex');
}

function getContext(base, head) {
  const baseTree = openTree(base);
  const headTree = openTree(head);
  const changes = diff(baseTree, headTree);
  const uiChanges = changes.filter(({ path, previous }) =>
    isInteractive(headTree, path) || isInteractive(baseTree, previous));
  const { scan, aliasesFor } = createScanner();
  return { base: baseTree, head: headTree, changes, uiChanges, scans: scan, aliasesFor };
}

function evidenceFiles(context) {
  return new Map(context.uiChanges.map(({ path }) => [path, context.head.oid(path) ?? 'deleted']));
}

function authorsBetween(base, head) {
  const result = git(['log', '--format=%ae%n%an', `${base}..${head}`], { optional: true }) ?? '';
  return new Set(result.split('\n').filter(Boolean).map(author => author.toLowerCase()));
}

export async function checkUI({ base, head, phase }) {
  if (!['commit', 'push', 'ci'].includes(phase)) throw new Error(`알 수 없는 UI 검사 단계 (${phase})`);
  const context = getContext(base, head);
  const { changes, uiChanges, scans, base: baseTree, head: headTree } = context;
  // Validate approval-list changes in their own review, before they are trusted by a later range.
  if (changes.some(({ path, previous }) => path === approvalFile || previous === approvalFile)) approvedFindings(headTree);
  if (!uiChanges.length) return;
  const errors = [];
  const approvals = approvedFindings(baseTree);
  const styleChanges = [];
  if (uiChanges.some(({ path, previous }) => /\.[jt]sx$/.test(path) || /\.[jt]sx$/.test(previous))) {
    const priorAliases = context.aliasesFor(baseTree);
    const addedAlias = [...context.aliasesFor(headTree)].some(name => !priorAliases.has(name));
    if (addedAlias) {
      for (const path of headTree.entries.keys()) {
        if (sourcePath(path) && /\.(?:css|html)$/.test(path) && headTree.oid(path) === baseTree.oid(path)) {
          styleChanges.push({ path, previous: path });
        }
      }
    }
  }
  const changedPaths = new Set(uiChanges.map(({ path }) => path));
  for (const { path, previous } of [...uiChanges, ...styleChanges]) {
    if (!headTree.oid(path)) {
      if (git(['ls-tree', headTree.sha, '--', path]).trim()) {
        errors.push(`${path} · UI 파일을 Git 심볼릭 링크나 하위 모듈로 교체할 수 없습니다.`);
      }
      continue;
    }
    const current = scans(path, headTree).findings;
    const prior = scans(previous, baseTree).findings;
    const findings = newItems(current, prior, findingKey);
    if (changedPaths.has(path)) findings.push(...duplicateFindings(context, path, previous));
    for (const finding of findings) {
      const sha = fingerprint(finding, headTree.source(path));
      const approvalKey = `${path}\0${finding.rule}\0${sha}`;
      if (approvals.delete(approvalKey)) continue;
      errors.push(`${path}:${finding.line} [${finding.rule}] ${finding.message} ${finding.detail} · 지문 ${sha}`);
    }
  }
  if (phase !== 'commit') {
    errors.push(...evidenceErrors({
      ...context,
      changed: evidenceFiles(context),
      reportChanges: changes.map(({ path }) => path),
      authors: authorsBetween(base, head),
    }));
  }
  if (errors.length) {
    const guidance = phase === 'commit' ? 'handoff/ui-evidence/README.md의 별도 구현 승인 절차를 확인하세요.'
      : 'node scripts/policy/ui.mjs draft <base> <head>로 근거 초안을 생성하세요.';
    throw new Error(`UI 재사용 검사 실패\n${errors.join('\n')}\n${guidance}`);
  }
}

function draft(base, head) {
  const context = getContext(base, head);
  const changes = evidenceFiles(context);
  const suggestions = [];
  for (const { path } of context.uiChanges) {
    const source = context.head.source(path);
    if (!source || !/\.[jt]sx$/.test(path)) continue;
    const { tags } = context.scans(path, context.head);
    for (const { name, local, specifier } of readImports(source)) {
      if (name !== '*' && !tags.includes(local)) continue;
      for (const file of context.head.entries.keys()) {
        if (!/^src\/.*\.[jt]sx?$/.test(file) || !resolvesTo(path, specifier, file)) continue;
        const names = name === '*' ? tags.filter(tag => tag.startsWith(`${local}.`)).map(tag => tag.slice(local.length + 1)) : [name];
        for (const component of names) {
          if (readExports(context.head.source(file)).has(component)) {
            suggestions.push({ caller: path, path: file, name: component });
          }
        }
      }
    }
  }
  const candidate = suggestions[0];
  console.log(JSON.stringify({
    author: '',
    changes: Object.fromEntries(changes),
    actions: [{
      action: '',
      files: [...changes.keys()],
      pattern: '',
      component: { path: candidate?.path ?? '', name: candidate?.name ?? '' },
      callers: candidate ? [candidate.caller] : [],
      captures: [{ before: '', after: '', conditions: '' }],
      review: { reviewer: '', result: 'pass', record: '', steps: '', observed: '' },
    }],
  }, null, 2));
  if (suggestions.length > 1) {
    console.error('실제 렌더하는 부품 후보');
    for (const item of suggestions) console.error(`  ${item.caller} → ${item.path}#${item.name}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [command, base, head, phase] = process.argv.slice(2);
  try {
    if (command === 'draft') draft(base, head);
    else if (command === 'check') await checkUI({ base, head, phase: phase ?? 'push' });
    else throw new Error('node scripts/policy/ui.mjs <draft|check> <base> <head> [commit|push|ci]');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
