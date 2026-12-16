import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';

const checker = fileURLToPath(new URL('../scripts/policy/ui.mjs', import.meta.url));
const reportPath = 'handoff/ui-evidence/night-actions.json';
const reviewPath = 'handoff/features/night-actions.md';
const caller = 'src/ui/Night.tsx';
const component = 'src/ui/UiChrome.tsx';
const before = 'docs/screens/current-390.png';
const after = 'docs/screens/night-390.png';

function png(value, width = 3, height = 2) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  function chunk(name, data) {
    const bytes = Buffer.concat([Buffer.from(name), data]);
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const framed = Buffer.alloc(bytes.length + 8);
    framed.writeUInt32BE(data.length);
    bytes.copy(framed, 4);
    framed.writeUInt32BE((crc ^ 0xffffffff) >>> 0, bytes.length + 4);
    return framed;
  }
  const row = Buffer.alloc(1 + width * 3, value);
  row[0] = 0;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ui-policy-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE', 'GIT_PREFIX'].includes(name)));
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const put = (path, content) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), content);
  };
  const commit = () => {
    git('add', '-A');
    git('-c', 'core.hooksPath=/dev/null', 'commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD');
  };
  const invoke = (command, base, head, phase) => spawnSync(process.execPath, [checker, command, base, head, ...(phase ? [phase] : [])],
    { cwd, env, encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.name', 'dev-player');
  git('config', 'user.email', 'developer@example.test');
  put(component, 'export function ActionButton(props) { return <button {...props} />; }\n');
  put(caller, 'export function Night() { return <button onClick={oldBack}>뒤로</button>; }\n');
  put('docs/pixel/SCREEN_PATTERNS.md', '# 화면 유형별 기준\n\n## 일곱 유형의 적용 방법\n');
  put(before, png(30));
  const base = commit();
  return { git, put, commit, invoke, base };
}

function addProof(repo, change = () => {}) {
  repo.put(after, png(50));
  repo.put(reviewPath, '## 독립 검수\n\ntester-moon이 390 화면을 열고 밤 화면에서 뒤로 버튼을 눌러 기존 장면으로 돌아오는 것을 확인했다.\n');
  const report = {
    author: 'dev-player',
    changes: { [caller]: repo.git('hash-object', caller) },
    actions: [{
      action: '밤 메뉴에서 뒤로 돌아가기',
      files: [caller],
      pattern: '일곱-유형의-적용-방법',
      component: { path: component, name: 'ActionButton' },
      callers: [caller],
      captures: [{ before, after, conditions: '같은 밤 저장과 390 화면에서 닫기 비교' }],
      review: {
        reviewer: 'tester-moon', record: `${reviewPath}#독립-검수`, result: 'pass',
        steps: '밤 메뉴를 열고 뒤로 버튼을 눌렀다.',
        observed: '이전 장면으로 복귀하고 초점이 돌아왔다.',
      },
    }],
  };
  change(report);
  repo.put(reportPath, JSON.stringify(report));
}

const reuse = "import { ActionButton as BackButton } from './UiChrome';\n" +
  'export function Night() { return <BackButton onClick={newBack}>돌아가기</BackButton>; }\n';

test('renamed import renders shared control and binds matching captures and review', t => {
  const repo = fixture(t);
  repo.put(caller, reuse);
  const missing = repo.commit();
  assert.equal(repo.invoke('check', repo.base, missing, 'commit').status, 0);
  assert.match(repo.invoke('check', repo.base, missing, 'push').stderr, /근거 누락/);
  const draft = repo.invoke('draft', repo.base, missing);
  assert.equal(draft.status, 0, draft.stderr);
  assert.deepEqual(JSON.parse(draft.stdout).actions[0].component, { path: component, name: 'ActionButton' });
  addProof(repo);
  const verified = repo.commit();
  for (const phase of ['push', 'ci']) {
    const result = repo.invoke('check', repo.base, verified, phase);
    assert.equal(result.status, 0, result.stderr);
  }
});

test('rejects common classes, homemade controls, dialogs and appearance overrides', t => {
  const repo = fixture(t);
  repo.put(caller, 'import { ActionButton } from "./UiChrome";\n' +
    'export function Night() { return <dialog className="ui-panel"><button onClick={next}>다음</button>' +
    '<ActionButton className="local-night" style={{ color: "#fff" }}>닫기</ActionButton></dialog>; }\n');
  repo.put('src/ui/night.css', '.local-night { color: var(--sun); padding: 5px; }\n' +
    '.night { font-size: 42px; background: rgba(2, 3, 4, 0.2); }\n');
  const result = repo.invoke('check', repo.base, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  for (const rule of ['raw-dialog', 'shared-class', 'override', 'color', 'text-size']) {
    assert.match(result.stderr, new RegExp(`\\[${rule}\\]`));
  }
  assert.match(result.stderr, /night\.css:\d+ \[override\]/);
  assert.match(result.stderr, /rgba\(2, 3, 4, 0\.2\)/);
});

test('rejects screen overrides in nested CSS and in both shared style files', t => {
  const repo = fixture(t);
  const consoleStyles = 'src/ui/console-ui.css';
  const baseStyles = 'src/ui/style.css';
  repo.put(consoleStyles, [
    '.ui-filter-button[aria-pressed="true"]::before { background: var(--ui-focus); }',
    '.ui-tabs > button:is([aria-selected="true"], [aria-current="page"]) { color: var(--ink); }',
    '.night .ui-tabs > button { color: var(--sub); }',
  ].join('\n'));
  repo.put(baseStyles, 'button:not(:disabled):focus-visible { outline-color: var(--ui-focus); }');
  const base = repo.commit();
  repo.put(consoleStyles, [
    '.ui-filter-button[aria-pressed="true"]::before { background: var(--ink); }',
    '.ui-tabs > button:is([aria-selected="true"], [aria-current="page"]) { color: var(--dim); }',
    '.night .ui-tabs > button { color: var(--sub); }',
    '.night { color: var(--dim); }',
    '.night > .ui-tabs, .night > .ui-filter-button { margin-block: 8px; flex: 1; }',
    '.night .ui-tabs + .hint { padding: 4px; }',
    '.night:has(.ui-tabs) { padding: 4px; }',
  ].join('\n'));
  repo.put(baseStyles, 'button:not(:disabled):focus-visible { outline-color: var(--ink); }');
  const allowed = repo.commit();
  assert.equal(repo.invoke('check', base, allowed, 'commit').status, 0);
  repo.put(consoleStyles, [
    '.night {',
    '  @media (width < 500px) {',
    '    .ui-tabs {',
    '      > [aria-selected="true"] { border-color: var(--line); }',
    '    }',
    '  }',
    '}',
    '.ui-tabs[data-screen="night"] > button { background: var(--card); }',
    '.night [class~="ui-filter-button"] { outline: none; }',
  ].join('\n'));
  repo.put(baseStyles, [
    '.ui-filter-button[aria-pressed="true"] {',
    '  .night &::before { content: "a;{b}"; height: 1px; }',
    '}',
    '.night [role="tab"][aria-selected="true"] {',
    '  box-shadow: none;',
    '  &::after { transform: none; }',
    '  color: var(--dim);',
    '}',
  ].join('\n'));
  const result = repo.invoke('check', allowed, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /console-ui\.css:4 \[override\].*border-color/);
  for (const declaration of ['border-color: var(--line)', 'background: var(--card)', 'height: 1px', 'outline: none',
    'box-shadow: none', 'transform: none', 'color: var(--dim)']) {
    assert.ok(result.stderr.split('\n').some(line => line.includes('[override]') && line.includes(declaration)), result.stderr);
  }
});

test('blocks transforms of a shared control while allowing common styles and surrounding layout', t => {
  const repo = fixture(t);
  repo.put('src/ui/console-ui.css', '.ui-filter-button:active { transform: scale(.98); }');
  repo.put('src/ui/night.css', '.night-layout { transform: translateY(4px); }\n' +
    '.night .ui-filter-button { flex: 1; margin-block: 4px; }');
  const allowed = repo.commit();
  const allowedResult = repo.invoke('check', repo.base, allowed, 'commit');
  assert.equal(allowedResult.status, 0, allowedResult.stderr);

  repo.put('src/ui/night.css', '.ui-filter-button:hover { transform: scale(0); scale: 0; rotate: 90deg; }\n' +
    '.night .ui-filter-button { translate: 100vw; }');
  repo.put(caller, 'import { CompactFilterButton } from "./UiChrome";\n' +
    'export function Night() { return <CompactFilterButton selected={true} style={{ scale: 0 }} />; }');
  const result = repo.invoke('check', allowed, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  for (const declaration of ['transform: scale(0)', 'scale: 0', 'rotate: 90deg', 'translate: 100vw']) {
    assert.ok(result.stderr.split('\n').some(line => line.includes('night.css:') &&
      line.includes('[override]') && line.includes(declaration)), result.stderr);
  }
  assert.match(result.stderr, /Night\.tsx:\d+ \[override\].*scale: 0/);
});

test('blocks new internal spacing and touch changes while keeping established styles and outer placement', t => {
  const repo = fixture(t);
  const css = 'src/ui/night.css';
  const grandfathered = '.old .ui-disclosure-button { min-height: 38px; }';
  repo.put(css, grandfathered);
  const base = repo.commit();
  repo.put(css, [
    grandfathered,
    '.chapter-more .ui-header { margin-inline: 8px; flex: 1; grid-column: 1 / -1; }',
    '.character-setup { display: grid; gap: 9px; }',
  ].join('\n'));
  const allowed = repo.commit();
  const allowedResult = repo.invoke('check', base, allowed, 'commit');
  assert.equal(allowedResult.status, 0, allowedResult.stderr);
  repo.put(css, [
    grandfathered,
    '.chapter-more .ui-header { gap: 9px; }',
    '.character-setup .ui-action { min-height: 36px; }',
    '.chapter-more { --ui-touch: 36px; }',
  ].join('\n'));
  const result = repo.invoke('check', allowed, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  for (const expected of ['gap: 9px', 'min-height: 36px', '--ui-touch: 36px']) {
    assert.ok(result.stderr.split('\n').some(line => line.includes('[override]') && line.includes(expected)), result.stderr);
  }
  assert.doesNotMatch(result.stderr, /38px/);
});

test('checks existing CSS when a shared component adopts a local class', t => {
  const repo = fixture(t);
  const css = 'src/ui/console-ui.css';
  repo.put(css, '.night-tab[aria-expanded="true"] { color: var(--ink); }\n.night-close { opacity: 0; }');
  const base = repo.commit();
  repo.put(caller, [
    "import * as Chrome from './UiChrome';",
    "const tabClass = 'night-tab';",
    'export function Night() {',
    '  return <Chrome.TabBar><Chrome.TabButton className={tabClass} selected={true}>밤</Chrome.TabButton>',
    '    <Chrome.PanelHeader title="밤" closeClassName="night-close" /></Chrome.TabBar>;',
    '}',
  ].join('\n'));
  const result = repo.invoke('check', base, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /console-ui\.css:\d+ \[override\].*night-tab/);
  assert.match(result.stderr, /console-ui\.css:\d+ \[override\].*night-close/);
});

test('bounds selector expansion for deeply nested selector lists', t => {
  const repo = fixture(t);
  const list = Array.from({ length: 40 }, (_, index) => `.scope-${index}`).join(', ');
  repo.put('src/ui/night.css', `${list} { ${list} { button { color: var(--sub); } } }`);
  const result = repo.invoke('check', repo.base, repo.commit(), 'commit');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /night\.css.*1024/);
});

test('detects copied JSX and styles after names, order and text change', t => {
  const repo = fixture(t);
  repo.put('src/ui/Original.tsx', 'export function Original() { return <section className="old"><header><h2>결산</h2></header><div><p>오늘 손익</p><span>금액</span></div></section>; }');
  repo.put('src/ui/original.css', '.original { padding: 8px; margin: 0; color: var(--ink); background: var(--card); border: 0; flex: 1; }');
  const base = repo.commit();
  repo.put('src/ui/NightReport.tsx', 'export function NightReport() { return <section className="new"><header><h2>지출</h2></header><div><p>이번 달</p><span>지출 금액</span></div></section>; }');
  repo.put('src/ui/night-report.css', '.night-report { flex: 1; border: 0; background: var(--card); color: var(--ink); margin: 0; padding: 8px; }');
  const result = repo.invoke('check', base, repo.commit(), 'ci');
  assert.match(result.stderr, /\[duplicate-jsx\].*Original\.tsx/);
  assert.match(result.stderr, /\[duplicate-css\].*original\.css/);
});

test('reads index trees and ignores untracked violations or baseline debt', t => {
  const repo = fixture(t);
  repo.put(caller, reuse);
  repo.git('add', caller);
  const index = repo.git('write-tree');
  repo.put(caller, '<dialog className="ui-panel" />');
  assert.equal(repo.invoke('check', repo.base, index, 'commit').status, 0);
  repo.git('add', caller);
  const violations = repo.git('write-tree');
  assert.match(repo.invoke('check', repo.base, violations, 'commit').stderr, /raw-dialog/);
  repo.put(caller, '// existing control is left where it was\nexport function Night() { return <button onClick={oldBack}>뒤로</button>; }\n');
  const baseline = repo.commit();
  assert.equal(repo.invoke('check', repo.base, baseline, 'commit').status, 0);
});

test('rejects stale or fake evidence, missing usage, and a recorded self-review', t => {
  const repo = fixture(t);
  repo.put(caller, reuse);
  addProof(repo, report => {
    report.changes[caller] = 'wrong';
    report.actions[0].review.reviewer = 'dev-player';
  });
  const invalid = repo.commit();
  assert.match(repo.invoke('check', repo.base, invalid, 'push').stderr, /지문이 현재/);
  assert.match(repo.invoke('check', repo.base, invalid, 'push').stderr, /별도 검수자/);
  repo.put(caller, reuse.replace('<BackButton onClick={newBack}>돌아가기</BackButton>', '<p>돌아가기</p>'));
  addProof(repo);
  let result = repo.invoke('check', repo.base, repo.commit(), 'ci');
  assert.match(result.stderr, /실제로 import하고 JSX/);
  repo.put(caller, reuse);
  addProof(repo);
  repo.put(after, png(50, 4));
  result = repo.invoke('check', repo.base, repo.commit(), 'ci');
  assert.match(result.stderr, /같은 크기의 실제 PNG/);
  addProof(repo);
  repo.put(after, 'not a PNG');
  result = repo.invoke('check', repo.base, repo.commit(), 'ci');
  assert.match(result.stderr, /같은 크기의 실제 PNG/);
});

test('approval is read from the base and exempts only the precise finding', t => {
  const repo = fixture(t);
  const path = 'src/ui/NightNote.tsx';
  const markup = 'export function Note() { return <dialog>밤 안내</dialog>; }\n';
  repo.put(path, markup);
  const bad = repo.commit();
  const candidate = repo.invoke('check', repo.base, bad, 'commit');
  const fingerprint = candidate.stderr.match(/지문 ([a-f0-9]{64})/)?.[1];
  assert.ok(fingerprint, candidate.stderr);
  const approvedPath = 'handoff/ui-evidence/approved-exceptions.json';
  const writeApproval = () => {
    repo.put(reviewPath, '## 별도 구현 승인\n\n사용자가 기기 권한과 함께 표시되는 안내 창의 별도 구현을 화면 비교 뒤 승인했다.\n');
    repo.put(approvedPath, JSON.stringify([{
      path, rule: 'raw-dialog', fingerprint,
      approval: `${reviewPath}#별도-구현-승인`,
      reason: '기기 권한 호출의 브라우저 제약 때문에 표준 안내의 별도 구현을 승인받음',
    }]));
  };
  writeApproval();
  assert.match(repo.invoke('check', repo.base, repo.commit(), 'commit').stderr, /raw-dialog/);
  repo.git('checkout', '--detach', repo.base);
  writeApproval();
  const approvedBase = repo.commit();
  assert.equal(repo.invoke('check', repo.base, approvedBase, 'ci').status, 0);
  repo.put(path, markup);
  assert.equal(repo.invoke('check', approvedBase, repo.commit(), 'commit').status, 0);
  repo.put(path, markup.replace('밤 안내', '다른 안내'));
  assert.match(repo.invoke('check', approvedBase, repo.commit(), 'commit').stderr, /raw-dialog/);
});

test('documentation and PNG-only changes need no UI report', t => {
  const repo = fixture(t);
  repo.put('docs/pixel/UI_RULES.md', '# UI 규칙\n\n예시는 <button> 실제 버튼이 아니다.\n');
  repo.put(after, png(20));
  repo.put(reviewPath, '문서만 수정');
  const result = repo.invoke('check', repo.base, repo.commit(), 'ci');
  assert.equal(result.status, 0, result.stderr);
});
