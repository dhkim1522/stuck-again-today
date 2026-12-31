import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const utf8 = new TextDecoder('utf-8', { fatal: true });

// Must stay equal to test.include in vite.config.ts. A changed pattern stops the script instead of dropping tests.
export const INCLUDE = ['src/**/*.test.ts', 'tests/ui-*.test.mjs'];

// Measured seconds with four files running at once. Split files share the time of the original file.
// Files missing here get DEFAULT_WEIGHT. `--check` fails on entries without a test file, so renames update the table.
export const DEFAULT_WEIGHT = 12;
export const WEIGHTS = {
  // lifeCardsV3.test.ts (703s) split by top-level describe, shared in proportion to the measured file times.
  'src/engine/account/lifeCardsV3.conditions.test.ts': 263,
  'src/engine/account/lifeCardsV3.midlife.test.ts': 187,
  'src/engine/account/lifeCardsV3.lateAges.test.ts': 139,
  'src/engine/account/lifeCardsV3.wholeLife.test.ts': 114,
  // chapterLifePlay.test.ts (250s): the five-age run and the remaining rules.
  'src/ui/chapterLifePlay.fiveAges.test.ts': 145,
  'src/ui/chapterLifePlay.rules.test.ts': 105,
  // lifeCardStoryGap.test.ts (213s) is not split: its main describe carries state between tests.
  'src/engine/account/lifeCardStoryGap.test.ts': 213,
  'src/engine/chapterMarket.test.ts': 168,
  'src/ui/proofRoomStory.test.ts': 149,
  'src/engine/lifeMarketSeries.test.ts': 149,
  'src/engine/earlyRetirement.test.ts': 144,
  'src/data/lifeV3/lifeV3.test.ts': 112,
  'src/engine/account/lifeCardTime.test.ts': 105,
};

const fsPattern = /node:fs|from\s*['"]fs['"]|readFileSync|readdirSync|fs\/promises|import\.meta\.glob/;
const relativeImport = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g;
const resolvable = ['', '.ts', '.tsx', '.mts', '.mjs', '.js', '/index.ts', '/index.tsx', '/index.mjs', '/index.js'];

function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    if (glob.startsWith('**/', i)) {
      source += '(?:[^/]+/)*';
      i += 2;
    } else if (glob[i] === '*') source += '[^/]*';
    else source += glob[i].replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`);
}

const includeMatchers = INCLUDE.map(globToRegExp);

export const isTestFile = path => includeMatchers.some(matcher => matcher.test(path));

export function readInclude(configText) {
  const block = /\btest\s*:\s*\{[\s\S]*?\binclude\s*:\s*\[([^\]]*)\]/.exec(configText);
  if (!block) throw new Error('Cannot find test.include in vite.config.ts.');
  const items = block[1].split(',').map(item => item.trim()).filter(Boolean);
  const values = items.map(item => /^'([^'\\]*)'$/.exec(item)?.[1] ?? /^"([^"\\]*)"$/.exec(item)?.[1]);
  if (values.some(value => value === undefined) || JSON.stringify(values) !== JSON.stringify(INCLUDE)) {
    throw new Error(`vite.config.ts test.include must be ${JSON.stringify(INCLUDE)}; update scripts/policy/test-shards.mjs.`);
  }
  return values;
}

/** Test files Vitest would collect. Tracked and new unignored files count; deleted files do not. */
export function listTestFiles(cwd = root) {
  readInclude(readFileSync(join(cwd, 'vite.config.ts'), 'utf8'));
  const paths = utf8.decode(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd, maxBuffer: 16 * 1024 * 1024 })).split('\0').filter(Boolean);
  return [...new Set(paths)].filter(path => isTestFile(path) && existsSync(join(cwd, path))).sort();
}

export const weightOf = (path, weights = WEIGHTS) => Object.hasOwn(weights, path) ? weights[path] : DEFAULT_WEIGHT;

/** Longest processing time first: heaviest file goes to the lightest shard. Ties use path and shard order. */
export function assignShards(files, count, weights = WEIGHTS) {
  if (!Number.isInteger(count) || count < 1) throw new Error('Shard count must be a positive integer.');
  const shards = Array.from({ length: count }, () => ({ files: [], weight: 0 }));
  const order = [...new Set(files)].sort((a, b) => weightOf(b, weights) - weightOf(a, weights) || (a < b ? -1 : a > b ? 1 : 0));
  for (const file of order) {
    const lightest = shards.reduce((best, shard) => shard.weight < best.weight ? shard : best);
    lightest.files.push(file);
    lightest.weight += weightOf(file, weights);
  }
  for (const shard of shards) shard.files.sort();
  return shards;
}

export function checkShards(files, shards, weights = WEIGHTS) {
  const problems = Object.keys(weights).filter(path => !files.includes(path))
    .map(path => `WEIGHTS has ${path}, which is not a test file.`);
  const seen = new Map();
  shards.forEach((shard, index) => {
    if (!shard.files.length) problems.push(`Shard ${index + 1}/${shards.length} is empty.`);
    for (const file of shard.files) {
      if (seen.has(file)) problems.push(`${file} is in shards ${seen.get(file)} and ${index + 1}.`);
      else seen.set(file, index + 1);
    }
  });
  for (const file of files) if (!seen.has(file)) problems.push(`${file} is not in any shard.`);
  for (const file of seen.keys()) if (!files.includes(file)) problems.push(`${file} is not a test file.`);
  return problems;
}

function resolveImport(from, specifier, exists) {
  const base = posix.normalize(posix.join(posix.dirname(from), specifier.replace(/[?#].*$/, '')));
  if (base.startsWith('../')) return undefined;
  return resolvable.map(suffix => base + suffix).find(exists);
}

/** Test files whose source, or a relative non-test module they reach, reads the file system. */
export function fsTestFiles(files, { read = path => readFileSync(join(root, path), 'utf8'),
  exists = isFile } = {}) {
  // Visit every reachable module once, then walk back from the modules that touch the file system.
  const tests = [...new Set(files)].sort();
  const direct = new Map();
  const importers = new Map();
  const queue = [...tests];
  for (const path of queue) direct.set(path, undefined);
  while (queue.length) {
    const path = queue.shift();
    const source = read(path);
    direct.set(path, fsPattern.test(source));
    for (const match of source.matchAll(relativeImport)) {
      const target = resolveImport(path, match[1], exists);
      // Another test file is collected on its own, so its imports do not count for this one.
      if (!target || isTestFile(target)) continue;
      if (!importers.has(target)) importers.set(target, new Set());
      importers.get(target).add(path);
      if (!direct.has(target)) {
        direct.set(target, undefined);
        queue.push(target);
      }
    }
  }
  const reaches = new Set([...direct].filter(([, touches]) => touches).map(([path]) => path));
  const back = [...reaches];
  while (back.length) {
    for (const importer of importers.get(back.pop()) ?? []) {
      if (!reaches.has(importer)) {
        reaches.add(importer);
        back.push(importer);
      }
    }
  }
  return tests.filter(file => reaches.has(file));
}

function isFile(path) {
  return statSync(join(root, path), { throwIfNoEntry: false })?.isFile() ?? false;
}

const usage = 'Usage: node scripts/policy/test-shards.mjs --shard <i>/<N> [--list <file>] | --check <N> | --fs';

// A related run splits only the listed test files. Every entry must be a collected test file so a typo cannot hide tests.
export function readList(text, files) {
  const known = new Set(files);
  const listed = [...new Set(text.split('\n').map(line => line.trim()).filter(Boolean))];
  const unknown = listed.filter(path => !known.has(path));
  if (unknown.length) throw new Error(`Listed paths are not collected test files: ${unknown.join(', ')}`);
  return files.filter(file => listed.includes(file));
}

function readCount(value) {
  if (!/^[1-9]\d*$/.test(value ?? '')) throw new Error(usage);
  return Number(value);
}

export function run(args, files = listTestFiles(), weights = WEIGHTS) {
  if (args.length === 1 && args[0] === '--fs') return fsTestFiles(files).join('\n');
  const related = args.length === 4 && args[0] === '--shard' && args[2] === '--list';
  if (args.length !== 2 && !related) throw new Error(usage);
  if (args[0] === '--shard') {
    const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(args[1]);
    if (!match || Number(match[1]) > Number(match[2])) throw new Error(usage);
    const selected = related ? readList(readFileSync(args[3], 'utf8'), files) : files;
    const shards = assignShards(selected, Number(match[2]), weights);
    const shard = shards[Number(match[1]) - 1];
    // An empty list would make `vitest run` collect every file. A related shard may be empty and the caller skips it.
    if (!shard.files.length && !related) throw new Error(`Shard ${args[1]} has no test files.`);
    return shard.files.join('\n');
  }
  if (args[0] === '--check') {
    const shards = assignShards(files, readCount(args[1]), weights);
    const problems = checkShards(files, shards, weights);
    if (problems.length) throw new Error(problems.join('\n'));
    return [
      ...shards.map((shard, index) => `shard ${index + 1}/${shards.length}: ${shard.files.length} files, ~${shard.weight}s`),
      `total: ${files.length} files, ~${shards.reduce((sum, shard) => sum + shard.weight, 0)}s`,
    ].join('\n');
  }
  throw new Error(usage);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(run(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
