import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  assignShards, checkShards, DEFAULT_WEIGHT, fsTestFiles, INCLUDE, listTestFiles, readInclude, run, WEIGHTS,
} from '../scripts/policy/test-shards.mjs';

const cli = fileURLToPath(new URL('../scripts/policy/test-shards.mjs', import.meta.url));
const repo = fileURLToPath(new URL('..', import.meta.url));
const files = [
  ...Array.from({ length: 20 }, (_, i) => `src/engine/case${String(i).padStart(2, '0')}.test.ts`),
  ...Array.from({ length: 7 }, (_, i) => `src/ui/screen${i}.test.ts`),
  'tests/ui-flow.test.mjs',
];
const weights = { 'src/engine/case03.test.ts': 300, 'src/ui/screen2.test.ts': 120, 'src/engine/case11.test.ts': 60 };
const shardLists = (list, count, table = weights) =>
  Array.from({ length: count }, (_, i) => run(['--shard', `${i + 1}/${count}`], list, table).split('\n'));

test('every test file lands in exactly one shard', () => {
  for (const count of [1, 2, 4, 7]) {
    const lists = shardLists(files, count);
    const all = lists.flat();
    assert.equal(new Set(all).size, all.length, `duplicates with ${count} shards`);
    assert.deepEqual([...all].sort(), [...files].sort(), `union with ${count} shards`);
    assert.deepEqual(checkShards(files, assignShards(files, count, weights), weights), []);
  }
});

test('the heaviest file starts a shard and the weights stay balanced', () => {
  const shards = assignShards(files, 4, weights);
  assert.ok(shards.some(shard => shard.files.includes('src/engine/case03.test.ts') && shard.files.length === 1));
  assert.equal(shards.reduce((sum, shard) => sum + shard.weight, 0), 300 + 120 + 60 + (files.length - 3) * DEFAULT_WEIGHT);
});

test('assignment does not depend on input order or repeated runs', () => {
  const reversed = [...files].reverse();
  const shuffled = [...files].sort((a, b) => (a.length % 3) - (b.length % 3) || (a < b ? 1 : -1));
  const expected = assignShards(files, 4, weights);
  assert.deepEqual(assignShards(reversed, 4, weights), expected);
  assert.deepEqual(assignShards(shuffled, 4, weights), expected);
  const first = execFileSync(process.execPath, [cli, '--shard', '2/4'], { cwd: repo, encoding: 'utf8' });
  const second = execFileSync(process.execPath, [cli, '--shard', '2/4'], { cwd: repo, encoding: 'utf8' });
  assert.equal(second, first);
});

test('invalid arguments exit with an error', () => {
  for (const args of [[], ['--bogus'], ['--shard'], ['--shard', '5/4'], ['--shard', '0/4'], ['--shard', '1/0'],
    ['--shard', '1-4'], ['--check', '0'], ['--check', 'x'], ['--check', '4', '--fs'], ['--fs', 'extra'],
    ['--shard', '1/4', '--list'], ['--shard', '1/4', '--bogus', 'x'], ['--check', '4', '--list', 'x']]) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd: repo, encoding: 'utf8' });
    assert.equal(result.status, 1, `${args.join(' ')} should fail`);
    assert.match(result.stderr, /Usage:/, `${args.join(' ')} should print usage`);
  }
});

test('a shard without files fails instead of running every test', () => {
  assert.throws(() => run(['--shard', '3/3'], ['src/a.test.ts', 'src/b.test.ts'], {}), /no test files/);
  assert.throws(() => run(['--check', '3'], ['src/a.test.ts', 'src/b.test.ts'], {}), /Shard 3\/3 is empty/);
});

test('a related list splits only the listed files without repeats', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shards-'));
  try {
    const listed = [files[3], files[21], files[27], files[5], files[3], ''];
    const listFile = join(dir, 'related.txt');
    writeFileSync(listFile, listed.map(line => ` ${line} `).join('\n'));
    const shards = Array.from({ length: 4 }, (_, i) =>
      run(['--shard', `${i + 1}/4`, '--list', listFile], files, weights).split('\n').filter(Boolean));
    const union = shards.flat();
    assert.equal(new Set(union).size, union.length);
    assert.deepEqual(union.sort(), [...new Set(listed.filter(Boolean))].sort());
    // Four listed files fill four shards, so none of them stays empty here.
    assert.ok(shards.every(shard => shard.length === 1));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a related list allows empty shards but rejects unknown paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shards-'));
  try {
    const listFile = join(dir, 'related.txt');
    writeFileSync(listFile, `${files[0]}\n`);
    assert.equal(run(['--shard', '4/4', '--list', listFile], files, weights), '');
    assert.equal(run(['--shard', '1/4', '--list', listFile], files, weights), files[0]);
    writeFileSync(listFile, '');
    assert.equal(run(['--shard', '1/4', '--list', listFile], files, weights), '');
    for (const bad of ['src/missing.test.ts', 'src/engine/case00.ts', 'docs/policy.md']) {
      writeFileSync(listFile, `${files[0]}\n${bad}\n`);
      assert.throws(() => run(['--shard', '1/4', '--list', listFile], files, weights), /not collected test files/);
    }
    assert.throws(() => run(['--shard', '1/4', '--list', join(dir, 'absent.txt')], files, weights), /ENOENT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a new test file is picked up without editing the weight table', () => {
  const added = [...files, 'src/engine/brandNew.test.ts'];
  const lists = shardLists(added, 4);
  assert.equal(lists.flat().filter(file => file === 'src/engine/brandNew.test.ts').length, 1);
  assert.match(run(['--check', '4'], added, weights), new RegExp(`total: ${added.length} files`));
});

test('a weight entry without a test file fails the check', () => {
  assert.throws(() => run(['--check', '4'], files, { ...weights, 'src/engine/renamed.test.ts': 90 }),
    /WEIGHTS has src\/engine\/renamed\.test\.ts/);
});

test('the file list follows vite include rules and the working tree', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'test-shards-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', ['-c', `core.hooksPath=${join(cwd, '.git', 'no-hooks')}`,
    '-c', 'user.name=Shards', '-c', 'user.email=shards@example.test', ...args], { cwd, encoding: 'utf8' });
  const write = (path, text = '') => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  };
  git('init', '-q');
  write('vite.config.ts', `export default { test: { include: [${INCLUDE.map(glob => `'${glob}'`).join(', ')}] } };\n`);
  write('.gitignore', '/ignored/\n');
  for (const path of ['src/a.test.ts', 'src/deep/b.test.ts', 'src/gone.test.ts', 'src/helper.ts',
    'tests/ui-c.test.mjs', 'tests/policy-d.test.mjs', 'src/e.test.tsx']) write(path);
  git('add', '-A');
  git('commit', '-qm', 'base');
  rmSync(join(cwd, 'src/gone.test.ts'));
  write('src/fresh.test.ts');
  write('src/ignored/x.test.ts');
  write('ignored/src/y.test.ts');
  assert.deepEqual(listTestFiles(cwd),
    ['src/a.test.ts', 'src/deep/b.test.ts', 'src/fresh.test.ts', 'src/ignored/x.test.ts', 'tests/ui-c.test.mjs']);

  write('vite.config.ts', "export default { test: { include: ['src/**/*.test.ts'] } };\n");
  assert.throws(() => listTestFiles(cwd), /test\.include must be/);
});

test('include rules must match vite.config.ts exactly', () => {
  assert.deepEqual(readInclude("test: { include: ['src/**/*.test.ts', 'tests/ui-*.test.mjs'], testTimeout: 1 }"), INCLUDE);
  assert.throws(() => readInclude("test: { include: ['src/**/*.test.ts', 'tests/**/*.test.mjs'] }"), /must be/);
  assert.throws(() => readInclude('test: { include: [...shared] }'), /must be/);
  assert.throws(() => readInclude('export default {}'), /Cannot find test\.include/);
});

test('fs detection follows helpers but not other test files', () => {
  const sources = {
    'src/a.test.ts': "import { load } from './helper';\n",
    'src/helper.ts': "export * from './deep/reader.ts';\n",
    'src/deep/reader.ts': "import { readFileSync } from 'node:fs';\n",
    'src/b.test.ts': "import './a.test.ts';\nimport { x } from '../outside';\n",
    'src/c.test.ts': "const scenes = import.meta.glob('./scenes/*.ts');\n",
    'src/d.test.ts': "import { pure } from './pure';\n",
    'src/pure.ts': "import { load } from './helper';\nexport const pure = 1;\n",
  };
  const result = fsTestFiles(['src/d.test.ts', 'src/a.test.ts', 'src/b.test.ts', 'src/c.test.ts'], {
    read: path => sources[path],
    exists: path => Object.hasOwn(sources, path),
  });
  assert.deepEqual(result, ['src/a.test.ts', 'src/c.test.ts', 'src/d.test.ts']);
});

test('the repository splits into four checked shards', () => {
  const output = execFileSync(process.execPath, [cli, '--check', '4'], { cwd: repo, encoding: 'utf8' });
  assert.match(output, /^shard 1\/4: \d+ files, ~\d+s$/m);
  assert.match(output, /^shard 4\/4: \d+ files, ~\d+s$/m);
  const listed = listTestFiles(repo);
  assert.match(output, new RegExp(`^total: ${listed.length} files`, 'm'));
  for (const path of Object.keys(WEIGHTS)) assert.ok(listed.includes(path), `${path} is weighted but missing`);
});

test('fs mode lists repository tests that read files through helpers', () => {
  const output = execFileSync(process.execPath, [cli, '--fs'], { cwd: repo, encoding: 'utf8' }).trim().split('\n');
  assert.ok(output.includes('src/ui/skyScenes.test.ts'));
  assert.equal(new Set(output).size, output.length);
});
