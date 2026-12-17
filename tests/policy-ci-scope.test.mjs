import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../scripts/policy/ci-scope.mjs', import.meta.url));
const all = { browser: 'true', code: 'true', server_flow: 'true', db_permissions: 'true' };
const browser = { ...all, server_flow: 'false', db_permissions: 'false' };
const serverFlow = { ...all, db_permissions: 'false' };
const recordOnly = { browser: 'false', code: 'false', server_flow: 'false', db_permissions: 'false' };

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
  assert.deepEqual(scope(repo, head, true), { ...recordOnly, maintenance: 'true', roadmap_tests: 'true' });
  repo.git('checkout', '--quiet', '--detach', repo.base);
  repo.write('docs/policy.md', '# Updated policy\n');
  assert.deepEqual(scope(repo, repo.commit(), true), { ...recordOnly, maintenance: 'true', roadmap_tests: 'false' });
  repo.write('src/engine/save.ts', 'export {};\n');
  assert.deepEqual(scope(repo, repo.commit(), true), { ...serverFlow, maintenance: 'false', roadmap_tests: 'false' });
});

test('deleted, moved, or executable tooling cannot rely on targeted checks', t => {
  const tool = 'scripts/roadmap-next.mjs';
  const tests = 'src/tools/roadmap-next.test.ts';
  const repo = fixture(t, { [tool]: 'export {};\n', [tests]: 'test();\n' });
  const expected = { ...all, maintenance: 'false', roadmap_tests: 'false' };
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
