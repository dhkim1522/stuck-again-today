import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { isLightDoc } from '../scripts/policy/ci-scope.mjs';

const cli = fileURLToPath(new URL('../scripts/policy/ci-scope.mjs', import.meta.url));
const all = { browser: 'true', code: 'true', server_flow: 'true', db_permissions: 'true' };
const browser = { ...all, server_flow: 'false', db_permissions: 'false' };
const serverFlow = { ...all, db_permissions: 'false' };
const recordOnly = { browser: 'false', code: 'false', server_flow: 'false', db_permissions: 'false' };
const fullPlan = { app_tests: 'full', design: 'full', server_checks: 'true' };
const noPlan = { app_tests: 'none', design: 'none', server_checks: 'false' };
const interfacePlan = { app_tests: 'related', design: 'full', server_checks: 'false' };
const approvalPlan = { app_tests: 'related', design: 'tests', server_checks: 'false' };

function fixture(t, files) {
  const cwd = mkdtempSync(join(tmpdir(), 'ci-scope-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', ['-c', `core.hooksPath=${join(cwd, '.git', 'no-hooks')}`,
    '-c', 'user.name=Scope', '-c', 'user.email=scope@example.test', ...args], { cwd, encoding: 'utf8' }).trim();
  const write = (path, text) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  };
  function commit() {
    git('add', '-A');
    git('commit', '--quiet', '-m', 'Fixture');
    return git('rev-parse', 'HEAD');
  }
  git('init', '--quiet');
  for (const [path, content] of Object.entries(files)) write(path, content);
  return { cwd, git, write, commit, base: commit() };
}

function scope(repo, head = repo.commit(), maintenance = false) {
  // Use the same environment and stdout format as GitHub Actions.
  const args = maintenance ? [cli, repo.base, head, '--maintenance'] : [cli];
  const output = execFileSync(process.execPath, args, {
    cwd: repo.cwd, encoding: 'utf8', env: { ...process.env, BASE_SHA: repo.base, HEAD_SHA: head },
  }).trim();
  return Object.fromEntries(output.split('\n').map(line => line.split('=')));
}

test('maintenance scope requires the new workflow and keeps the relevant checks', t => {
  const tool = 'scripts/roadmap-next.mjs';
  const tests = 'src/tools/roadmap-next.test.ts';
  const repo = fixture(t, { [tool]: 'export {};\n', [tests]: 'test();\n', 'docs/policy.md': '# Policy\n' });
  repo.write(tool, 'export const name = "roadmap";\n');
  const head = repo.commit();
  assert.deepEqual(scope(repo, head), all);
  assert.deepEqual(scope(repo, head, true), { ...recordOnly, maintenance: 'true', roadmap_tests: 'true', ...noPlan });
  repo.git('checkout', '--quiet', '--detach', repo.base);
  repo.write('docs/policy.md', '# Updated policy\n');
  assert.deepEqual(scope(repo, repo.commit(), true), { ...recordOnly, maintenance: 'true', roadmap_tests: 'false', ...noPlan });
  repo.git('checkout', '--quiet', '--detach', repo.base);
  repo.write('ROADMAP.md', '# Roadmap\n\n## 지금 할 일\n');
  assert.deepEqual(scope(repo, repo.commit(), true), { ...recordOnly, maintenance: 'true', roadmap_tests: 'true', ...noPlan });
  repo.write('src/engine/save.ts', 'export {};\n');
  assert.deepEqual(scope(repo, repo.commit(), true), { ...serverFlow, maintenance: 'false', roadmap_tests: 'false', ...fullPlan });
});

test('deleted, moved, or executable tooling cannot rely on targeted checks', t => {
  const tool = 'scripts/roadmap-next.mjs';
  const tests = 'src/tools/roadmap-next.test.ts';
  const repo = fixture(t, { [tool]: 'export {};\n', [tests]: 'test();\n' });
  const expected = { ...all, maintenance: 'false', roadmap_tests: 'false', ...fullPlan };
  repo.git('rm', tests);
  assert.deepEqual(scope(repo, repo.commit(), true), expected);
  repo.git('checkout', '--quiet', '--detach', repo.base);
  repo.git('mv', tool, 'scripts/renamed.mjs');
  assert.deepEqual(scope(repo, repo.commit(), true), expected);
  repo.git('checkout', '--quiet', '--detach', repo.base);
  chmodSync(join(repo.cwd, tool), 0o755);
  assert.deepEqual(scope(repo, repo.commit(), true), expected);
});

test('only ordinary feature handoff and release record changes can use the lightweight checks', t => {
  const repo = fixture(t, { 'HANDOFF.md': '# Old release\n', 'handoff/features/current.md': '# Previous work\n' });
  repo.write('HANDOFF.md', '# New release\n');
  repo.write('handoff/features/next-part-2.md', '# Follow-up\n');
  repo.git('rm', 'handoff/features/current.md');
  const head = repo.commit();
  repo.write('src/ui/Uncommitted.tsx', 'ignored by the exact SHA comparison');
  assert.deepEqual(scope(repo, head), recordOnly);
  assert.deepEqual(scope(repo, repo.base), all);
});

test('approval references in either tree and UI review records require the checks', async t => {
  await t.test('visual approval free text may use a relative or URL-encoded filename', t => {
    const repo = fixture(t, {
      'handoff/features/result.md': '# Approved\n',
      'docs/design-system/visual-approvals.json': JSON.stringify({ approvals: [{ reason: 'See ../result%2Emd#approval' }] }),
    });
    repo.write('handoff/features/result.md', '# Changed\n');
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('UI reviews and static exceptions can point to handoff records', t => {
    const repo = fixture(t, {
      'handoff/features/reviewed.md': '# Reviewed\n',
      'handoff/features/excepted.md': '# Exception\n',
      'handoff/ui-evidence/example.json': JSON.stringify({
        actions: [{ review: { record: 'handoff/features/reviewed.md#reviewed' } }],
      }),
      'handoff/ui-evidence/approved-exceptions.json': JSON.stringify([{ approval: 'handoff/features/excepted.md#exception' }]),
    });
    repo.write('handoff/features/reviewed.md', '# Changed\n');
    assert.deepEqual(scope(repo), browser);
    repo.git('checkout', '--quiet', '--detach', repo.base);
    repo.write('handoff/features/excepted.md', '# Changed\n');
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('art provenance records can point to their source notes', t => {
    const repo = fixture(t, {
      'docs/notes/platform.md': '# Source\n',
      'tests/fixtures/art/provenance.json': JSON.stringify([{ source: 'docs/notes/platform.md' }]),
    });
    repo.write('docs/notes/platform.md', '# Changed\n');
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('new approvals and evidence are full changes on their own', t => {
    const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
    repo.write('docs/design-system/visual-approvals.json', '{"approvals":[{"reason":"HANDOFF.md"}]}');
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('an unreadable reference list fails closed', t => {
    const repo = fixture(t, {
      'HANDOFF.md': '# Record\n',
      'docs/design-system/visual-approvals.json': '{"unexpected":[]}',
    });
    repo.write('HANDOFF.md', '# Changed\n');
    const head = repo.commit();
    const result = spawnSync(process.execPath, [cli, repo.base, head], { cwd: repo.cwd, encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Cannot classify references/);
    assert.equal(result.stdout, '');
  });
});

test('renames inspect both paths, and record-shaped symlinks and nested paths run checks', async t => {
  for (const [from, to, expected] of [
    ['docs/design-system/README.md', 'handoff/features/looks-like-a-record.md', browser],
    ['handoff/features/ordinary.md', 'server/migrations/0020_change.sql', all],
    ['handoff/features/ordinary.md', 'handoff/features/new-name.md', recordOnly],
  ]) {
    await t.test(`${from} → ${to}`, t => {
      const repo = fixture(t, { [from]: '# Initial\n' });
      mkdirSync(dirname(join(repo.cwd, to)), { recursive: true });
      repo.git('mv', from, to);
      const head = repo.commit();
      assert.match(repo.git('diff', '--name-status', repo.base, head), /^R100\s/);
      assert.deepEqual(scope(repo, head), expected);
    });
  }

  await t.test('record-shaped symlink', t => {
    const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
    mkdirSync(join(repo.cwd, 'handoff/features'), { recursive: true });
    symlinkSync('../../HANDOFF.md', join(repo.cwd, 'handoff/features/link.md'));
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('malformed feature filename', t => {
    const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
    repo.write('handoff/features/feature.md\n', '# Evidence\n');
    assert.deepEqual(scope(repo), browser);
  });

  await t.test('nested feature markdown', t => {
    const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
    repo.write('handoff/features/feature/proof.md', '# Evidence\n');
    assert.deepEqual(scope(repo), browser);
  });
});

test('server flow and D1 permission coverage follow their input paths', async t => {
  for (const [path, expected] of [
    ['src/ui/ActionButton.tsx', browser],
    ['src/ui/Account.tsx', all],
    ['src/ui/SaveRecords.tsx', all],
    ['src/ui/chapterAccount.ts', all],
    ['src/ui/cloud.ts', all],
    ['src/ui/chapterPlay.ts', all],
    ['src/ui/chapterRanking.ts', all],
    ['src/ui/chapterStore.ts', all],
    ['src/ui/ChapterRanking.tsx', all],
    ['src/ui/push.ts', all],
    ['src/ui/socialServer.ts', all],
    ['docs/pixel/UI_RULES.md', browser],
    ['tests/design/visual.mjs', browser],
    ['handoff/ui-evidence/approved-exceptions.json', browser],
    ['server/test/flow.ts', serverFlow],
    ['src/engine/save.ts', serverFlow],
    ['src/data/events.ts', serverFlow],
    ['src/data/time.ts', all],
    ['src/net/client.ts', all],
    ['server/src/routes/account.ts', all],
    ['server/migrations/0020_change.sql', all],
    ['server/wrangler.toml', all],
    ['server/package-lock.json', all],
    ['package.json', all],
    ['package-lock.json', all],
    ['tsconfig.json', all],
    ['.github/workflows/policy.yml', all],
    ['unclassified.txt', all],
  ]) {
    await t.test(path, t => {
      const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
      repo.write(path, 'changed\n');
      assert.deepEqual(scope(repo), expected);
    });
  }
});

test('invalid or non-ancestor revisions never emit workflow outputs', t => {
  const repo = fixture(t, { 'HANDOFF.md': '# Record\n' });
  repo.write('HANDOFF.md', '# Changed\n');
  const head = repo.commit();
  for (const args of [['HEAD^', head], ['0'.repeat(40), head], [head, repo.base]]) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: repo.cwd, encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
  }
});

test('the newer workflow narrows test plans only for interface files, approvals and light notes', async t => {
  const approvals = 'docs/design-system/visual-approvals.json';
  const plan = result => ({ app_tests: result.app_tests, design: result.design, server_checks: result.server_checks });
  const cases = [
    ['light notes and their pictures', repo => {
      repo.write('docs/notes/idea.md', '# Idea\n');
      repo.write('handoff/features/sketch.png', 'png\n');
      repo.write('GUIDE.md', '# Guide\n');
    }, noPlan],
    ['visual approvals only', repo => repo.write(approvals, '{"approvals":[]}\n'), approvalPlan],
    ['visual approvals with a light note', repo => {
      repo.write(approvals, '{"approvals":[]}\n');
      repo.write('docs/notes/idea.md', '# Idea\n');
    }, approvalPlan],
    ['interface only', repo => repo.write('src/ui/Shop.tsx', 'export {};\n'), interfacePlan],
    ['interface assets and checks', repo => {
      repo.write('public/icon.png', 'png\n');
      repo.write('tests/ui-shop.test.mjs', 'test();\n');
    }, interfacePlan],
    ['account and save clients', repo => repo.write('src/ui/Account.tsx', 'export {};\n'), fullPlan],
    ['engine', repo => repo.write('src/engine/market.ts', 'export {};\n'), fullPlan],
    ['data', repo => repo.write('src/data/events.json', '[]\n'), fullPlan],
    ['server', repo => repo.write('server/src/index.ts', 'export {};\n'), fullPlan],
    ['shared config', repo => repo.write('vite.config.ts', 'export default {};\n'), fullPlan],
    ['tested documents', repo => repo.write('docs/pixel/ART_RULES.md', '# Rules\n'), fullPlan],
    ['rename inside the interface', repo => repo.git('mv', 'src/ui/Old.tsx', 'src/ui/New.tsx'), interfacePlan],
    ['rename out of the interface', repo => {
      repo.write('src/engine/Old.tsx', 'export const old = 1;\n');
      repo.git('rm', '--quiet', 'src/ui/Old.tsx');
    }, fullPlan],
    ['deleted interface file', repo => repo.git('rm', '--quiet', 'src/ui/Old.tsx'), interfacePlan],
    ['interface mixed with a light note', repo => {
      repo.write('src/ui/Shop.tsx', 'export {};\n');
      repo.write('docs/notes/idea.md', '# Idea\n');
    }, interfacePlan],
    ['interface mixed with engine', repo => {
      repo.write('src/ui/Shop.tsx', 'export {};\n');
      repo.write('src/engine/market.ts', 'export {};\n');
    }, fullPlan],
    ['unknown path', repo => repo.write('notes.txt', 'changed\n'), fullPlan],
    ['empty change', repo => repo.git('commit', '--quiet', '--allow-empty', '-m', 'Empty'), fullPlan],
    ['interface symbolic link', repo => symlinkSync('Old.tsx', join(repo.cwd, 'src/ui/Link.tsx')), fullPlan],
    ['light note symbolic link', repo => {
      repo.write('docs/notes/idea.md', '# Idea\n');
      symlinkSync('idea.md', join(repo.cwd, 'docs/notes/link.md'));
    }, fullPlan],
  ];
  for (const [name, change, expected] of cases) {
    await t.test(name, t => {
      const repo = fixture(t, { 'HANDOFF.md': '# Record\n', 'src/ui/Old.tsx': 'export const old = 1;\n' });
      change(repo);
      const head = name === 'empty change' ? repo.git('rev-parse', 'HEAD') : repo.commit();
      assert.deepEqual(plan(scope(repo, head, true)), expected);
    });
  }
});

// Notes that skip the app tests must not be read by a test or build. Scan every literal that names a
// document path, including path.join('docs', 'pixel') chains, and require it to stay outside the light notes.
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
// Literals that look like document paths but are fixtures, generated output or fake PR bodies.
const notReadFromRepository = {
  'tests/ui-image-assets.test.mjs': /^(?:docs\/art\/|handoff\/features\/|docs\/screens\/)/,
  'tests/ui-design-actions.test.mjs': /^handoff\/features\/example\.md$/,
  'src/tools/roadmap-next.test.ts': /^handoff\/features\/role\.md$/,
};

export function documentReferences(source) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
    .replace(/(['"])(docs|handoff)\1((?:\s*,\s*(['"])[^'"\n]+\4)*)/g, (_, quote, root, rest) =>
      quote + [root, ...[...rest.matchAll(/(['"])([^'"\n]+)\1/g)].map(part => part[2])].join('/') + quote);
  const references = new Set();
  for (const [, , literal] of code.matchAll(/(['"`])((?:(?!\1)[^\n\\])*)\1/g)) {
    for (const match of literal.matchAll(/(?:^|[\s/:])((?:docs|handoff)(?:\/[\w.\/-]*)?)(?![\w.\/-])|(?:^|[\s:(])(?:\.\.?\/)*([A-Z_]+\.md)(?![\w.\/-])/g)) {
      references.add((match[1] ?? match[2]).replace(/\/$/, ''));
    }
  }
  return [...references];
}

const misclassified = reference => isLightDoc(reference) || isLightDoc(`${reference}/x.md`);

function sourceFiles(directory) {
  return readdirSync(join(repoRoot, directory), { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.(?:[cm]?js|tsx?)$/.test(entry.name) ? [path] : [];
  });
}

test('the document reference scan finds direct paths, joined folders and root notes', () => {
  const found = documentReferences(`
    readFileSync('docs/notes/idea.md');
    path.join(__dirname, '..', '..', 'docs', 'notes');
    const plan = "../ROADMAP.md"; // 'docs/ignored.md'
    const link = '[rules](../pixel/UI_RULES.md)';
    git show origin/main:handoff/main.md;
    \`\${root}/handoff/features/\${name}.md\`;
  `);
  for (const reference of ['docs/notes/idea.md', 'docs/notes', 'ROADMAP.md']) assert.ok(found.includes(reference), reference);
  assert.ok(!found.includes('docs/ignored.md') && !found.includes('UI_RULES.md'));
  assert.ok(misclassified('docs/notes/idea.md') && misclassified('docs/notes') && misclassified('handoff/features'));
  assert.ok(!misclassified('docs/pixel') && !misclassified('docs/design-system/TOKENS.md') && !misclassified('ROADMAP.md'));
});

test('documents read by tests and builds are never treated as light notes', () => {
  const files = [...sourceFiles('src'), ...sourceFiles('tests').filter(path => !path.startsWith('tests/policy-')),
    ...sourceFiles('scripts/design'), 'scripts/roadmap-next.mjs', 'vite.config.ts'];
  assert.ok(files.length > 100);
  const violations = files.flatMap(path => documentReferences(readFileSync(join(repoRoot, path), 'utf8'))
    .filter(reference => misclassified(reference) && !notReadFromRepository[path]?.test(reference))
    .map(reference => `${path}: ${reference}`));
  assert.deepEqual(violations, []);
});
