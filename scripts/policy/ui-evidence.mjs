import { posix } from 'node:path';
import { inflateSync } from 'node:zlib';
import { readExports, readImports } from './ui-scan.mjs';

export const evidenceDirectory = 'handoff/ui-evidence/';
export const approvalFile = `${evidenceDirectory}approved-exceptions.json`;
const reportPath = path => /^handoff\/ui-evidence\/[a-z0-9][a-z0-9-]*\.json$/.test(path) && path !== approvalFile;
const patternsPath = 'docs/pixel/SCREEN_PATTERNS.md';
const componentPath = /^(?:src|docs\/pixel|docs\/screens)\/.+\.[jt]sx?$/;
const proofLink = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(?:pull|issues)\/[1-9]\d*#(?:issuecomment|pullrequestreview)-[1-9]\d*$/;
const actor = /^(?:[\w][\w.-]{1,38})(?:@[\w.-]+\.[a-z]{2,})?$/i;
const placeholder = /^(?:\s*|(?:todo|tbd|wip|none|n\/?a|pending|pass|done|미정|없음|예정|작성|통과|완료)[.?!\s-]*)$/i;
const isPath = path => typeof path === 'string' && path.length > 0 &&
  !path.includes('\\') && !path.includes('\0') && !path.startsWith('/') &&
  posix.normalize(path) === path && !path.startsWith('../') && path !== '..';

function prose(value, minimum = 10) {
  return typeof value === 'string' && !placeholder.test(value) &&
    /[\p{L}]/u.test(value) && value.trim().length >= minimum;
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function headingAnchor(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');
}

function record(tree, value, subject, prior) {
  if (typeof value !== 'string') return false;
  if (proofLink.test(value)) return true;
  const link = value.match(/^([^#]+\.md)#([\p{L}\p{N}_-]+)$/u);
  if (!link || !isPath(link[1]) || !link[1].startsWith('handoff/')) return false;
  const source = tree.source(link[1]);
  if (!source || prior?.oid(link[1]) === tree.oid(link[1])) return false;
  const headings = [...source.matchAll(/^(#{1,6})\s+(.+)$/gm)];
  const index = headings.findIndex(heading => headingAnchor(heading[2]) === link[2]);
  if (index < 0) return false;
  const heading = headings[index];
  const end = headings.slice(index + 1).find(next => next[1].length <= heading[1].length)?.index;
  const body = source.slice(heading.index + heading[0].length, end);
  return prose(body, 40) && (!subject || body.toLowerCase().includes(subject.toLowerCase()));
}

function pngSize(data) {
  if (!data || data.length < 57 || !data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return;
  if (data.readUInt32BE(8) !== 13 || data.toString('ascii', 12, 16) !== 'IHDR') return;
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (!width || !height || width > 8192 || height > 8192) return;
  const depth = data[24];
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[data[25]];
  if (!channels || ![1, 2, 4, 8, 16].includes(depth) || data[26] || data[27] || data[28]) return;
  const compressed = [];
  for (let offset = 8; offset + 12 <= data.length;) {
    const length = data.readUInt32BE(offset);
    const end = offset + length + 12;
    if (end > data.length) return;
    const chunk = data.toString('ascii', offset + 4, offset + 8);
    if (chunk === 'IDAT') compressed.push(data.subarray(offset + 8, end - 4));
    if (chunk === 'IEND') {
      if (length || end !== data.length || !compressed.length) return;
      const expected = height * (Math.ceil(width * channels * depth / 8) + 1);
      if (expected > 64 * 1024 * 1024) return;
      try {
        const pixels = inflateSync(Buffer.concat(compressed), { maxOutputLength: expected });
        if (pixels.length === expected) return `${width}×${height}`;
      } catch {
        return;
      }
    }
    offset = end;
  }
}

export function resolvesTo(caller, specifier, target) {
  const path = specifier.startsWith('.') ? posix.normalize(posix.join(posix.dirname(caller), specifier))
    : specifier.startsWith('@/') ? `src/${specifier.slice(2)}`
    : specifier.startsWith('/') ? specifier.slice(1)
    : undefined;
  if (!path) return false;
  return target === path || target.replace(/\.[jt]sx?$/, '') === path.replace(/\.[jt]sx?$/, '') ||
    target.replace(/\.[jt]sx?$/, '').replace(/\/index$/, '') === path;
}

function renderCall(scan, caller, source, component, name) {
  const tags = new Set(scan.tags);
  if (caller === component && tags.has(name)) return true;
  if (readImports(source).some(({ name: imported, local, specifier }) =>
    resolvesTo(caller, specifier, component) && (
      (imported === name && tags.has(local)) ||
      (imported === '*' && tags.has(`${local}.${name}`))
    ))) return true;
  return false;
}

function linked(path, action, head, base) {
  const sources = [action.component.path, ...action.callers];
  if (sources.includes(path)) return true;
  const specifiers = values => [...values.matchAll(/\b(?:import\s*(?:[^;"'\r\n]+?\s+from\s+)?|src\s*=\s*|href\s*=\s*)['"]([^'"\r\n]+)['"]/g)]
    .map(([, value]) => value);
  return sources.some(source => {
    const text = head.source(source) ?? '';
    const former = base.source(source) ?? '';
    if ([text, former].some(version => specifiers(version).some(value => resolvesTo(source, value, path)))) return true;
    const reverse = head.source(path) ?? base.source(path) ?? '';
    if (specifiers(reverse).some(value => resolvesTo(path, value, source))) return true;
    // A globally loaded CSS file can style markup in a separate component.
    if (!path.endsWith('.css')) return false;
    const selectors = new Set([...reverse.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(([, name]) => name));
    return (text.match(/\bclassName\s*=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\})/g) ?? [])
      .some(value => (value.match(/[\w-]+/g) ?? []).some(name => selectors.has(name)));
  });
}

function validateAction(action, context) {
  const { head, base, changed, scans, author, authors } = context;
  if (!object(action) || !prose(action.action, 8) || !Array.isArray(action.files) || !action.files.length ||
      action.files.some(path => !isPath(path) || !changed.has(path))) {
    return '행동과 연결된 변경 UI 경로를 적으세요.';
  }
  const anchor = action.pattern;
  const patterns = base.source(patternsPath) ?? head.source(patternsPath) ?? '';
  if (typeof anchor !== 'string' || !/^[\p{L}\p{N}_-]+$/u.test(anchor) ||
      !patterns.split('\n').some(line => {
        const heading = line.match(/^#{1,6}\s+(.+)$/)?.[1];
        return heading && headingAnchor(heading) === anchor;
      })) {
    return `기존 ${patternsPath}의 실제 제목 앵커를 적으세요.`;
  }
  const component = action.component;
  if (!object(component) || !isPath(component.path) || !componentPath.test(component.path) ||
      !/^(?:default|[A-Z][\w$]*)$/.test(component.name) ||
      !readExports(head.source(component.path) ?? '').has(component.name)) {
    return '트리에 존재하는 공통 부품 경로와 실제 export 이름을 적으세요.';
  }
  if (!Array.isArray(action.callers) || !action.callers.length || action.callers.some(path =>
    !isPath(path) || !head.source(path) ||
    !renderCall(scans(path, head), path, head.source(path), component.path, component.name))) {
    return `${component.path}의 ${component.name}을 실제로 import하고 JSX에서 렌더하는 호출 파일을 적으세요.`;
  }
  if (action.files.some(path => !linked(path, action, head, base))) {
    return '행동에 넣은 변경 UI 경로를 해당 부품의 호출·소스 또는 스타일과 연결하세요.';
  }
  const captures = action.captures;
  if (!Array.isArray(captures) || !captures.length) return '기준·변경 PNG 비교 캡처를 적으세요.';
  for (const pair of captures) {
    if (!object(pair) || !isPath(pair.before) || !isPath(pair.after) ||
        !pair.before.endsWith('.png') || !pair.after.endsWith('.png') ||
        pair.before === pair.after || !prose(pair.conditions)) {
      return '기준·변경 PNG 경로와 같은 비교 조건을 적으세요.';
    }
    const beforeTree = base.oid(pair.before) ? base : head;
    const before = beforeTree.oid(pair.before);
    const after = head.oid(pair.after);
    const beforeSize = before && pngSize(beforeTree.blob(pair.before));
    const afterSize = after && pngSize(head.blob(pair.after));
    if (!beforeSize || beforeSize !== afterSize || before === after ||
        [...base.entries].some(([path, oid]) => path.endsWith('.png') && oid === after)) {
      return '서로 다른 같은 크기의 실제 PNG를 연결하고 변경 결과 캡처를 이번 작업에 추가하세요.';
    }
  }
  const review = action.review;
  if (!object(review) || typeof review.reviewer !== 'string' || !actor.test(review.reviewer) ||
      placeholder.test(review.reviewer) || review.reviewer.toLowerCase() === author.toLowerCase() ||
      authors.has(review.reviewer.toLowerCase()) || !record(head, review.record, review.reviewer, base) ||
      review.result !== 'pass' || !prose(review.steps, 16) || !prose(review.observed, 16)) {
    return '별도 검수자, 실제 조작과 관찰 결과, 검수 기록 링크를 적으세요.';
  }
}

export function evidenceErrors(context) {
  const { head, changed, reportChanges } = context;
  const covered = new Set();
  const errors = [];
  for (const path of reportChanges.filter(reportPath)) {
    const source = head.source(path);
    if (!source) continue;
    let report;
    try {
      report = JSON.parse(source);
    } catch {
      errors.push(`${path} · JSON 형식을 확인하세요.`);
      continue;
    }
    if (!object(report) || typeof report.author !== 'string' || !actor.test(report.author) ||
        placeholder.test(report.author) || !object(report.changes) || !Object.keys(report.changes).length ||
        !Array.isArray(report.actions) || !report.actions.length) {
      errors.push(`${path} · 작성자, 변경 경로 지문, 행동별 근거를 적으세요.`);
      continue;
    }
    const reportFiles = new Map(Object.entries(report.changes));
    for (const [file, proof] of reportFiles) {
      const expected = changed.get(file);
      if (!expected || proof !== expected) errors.push(`${path} · ${file}의 변경 경로 지문이 현재 검사 대상과 다릅니다.`);
    }
    const filesPerAction = new Set();
    for (const [index, action] of report.actions.entries()) {
      const message = validateAction(action, { ...context, changed: reportFiles, author: report.author });
      if (message) errors.push(`${path} · actions[${index}] ${message}`);
      else action.files.forEach(file => filesPerAction.add(file));
    }
    for (const [file, proof] of reportFiles) {
      if (changed.get(file) === proof && filesPerAction.has(file)) covered.add(file);
    }
  }
  const missing = [...changed.keys()].filter(file => !covered.has(file));
  if (missing.length) errors.push(`변경 UI 재사용·검수 근거 누락 · ${missing.join(', ')}`);
  return errors;
}

export function approvedFindings(tree) {
  const source = tree.source(approvalFile);
  const approved = new Set();
  if (!source) return approved;
  let exceptions;
  try {
    exceptions = JSON.parse(source);
  } catch {
    throw new Error(`${approvalFile} · 승인 목록의 JSON 형식을 확인하세요.`);
  }
  if (!Array.isArray(exceptions)) throw new Error(`${approvalFile} · 승인 목록은 JSON 배열이어야 합니다.`);
  for (const entry of exceptions) {
    if (!object(entry) || !isPath(entry.path) || !/^[a-f\d]{64}$/.test(entry.fingerprint ?? '') ||
        !/^(?:raw-control|raw-dialog|manual-confirm|shared-class|override|color|text-size|duplicate-jsx|duplicate-css)$/.test(entry.rule) ||
        !record(tree, entry.approval) || !prose(entry.reason, 16)) {
      throw new Error(`${approvalFile} · 정확한 경로·룰·지문과 사용자 승인 근거, 별도 구현 이유를 적으세요.`);
    }
    const key = `${entry.path}\0${entry.rule}\0${entry.fingerprint}`;
    if (approved.has(key)) throw new Error(`${approvalFile} · 동일한 승인 항목이 중복됐습니다.`);
    approved.add(key);
  }
  return approved;
}
