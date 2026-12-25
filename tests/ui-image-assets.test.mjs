import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { afterEach, expect, test } from 'vitest';
import { auditImageAssets, readAssetBaseline, sha256 } from './lib/image-assets.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const baselinePath = join(root, 'tests/fixtures/art/baseline.json');
const emptyBaseline = { legacy: {}, retired: {} };
const asset = 'src/assets/test-scene.webp';
const source = 'docs/art/scene.md';
const review = 'handoff/features/scene.md';
const capture = 'docs/screens/scene.png';
const originalSha256 = 'a'.repeat(64);
let fixture;

async function writeFixture(path, contents) {
  const output = join(fixture, path);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, contents);
}

async function newFixture() {
  fixture = await mkdtemp(join(tmpdir(), 'sat-image-assets-'));
  await mkdir(join(fixture, 'src/assets'), { recursive: true });
  await mkdir(join(fixture, 'public'));
  return fixture;
}

async function recordFixture(bytes) {
  const screenshot = await sharp({
    create: { width: 1, height: 1, channels: 3, background: '#eeeeee' },
  }).png().toBuffer();
  await writeFixture(source, `ImageGen project original: ${originalSha256}`);
  await writeFixture(review, 'Scene reviewed in game.');
  await writeFixture(capture, screenshot);
  await writeFixture(asset, bytes);
  return {
    kind: 'scene', method: 'ImageGen', rights: 'Project original',
    source, originalSha256, review, capture,
    assets: { [asset]: sha256(bytes) },
  };
}

afterEach(async () => {
  if (fixture) await rm(fixture, { recursive: true, force: true });
  fixture = undefined;
});

test('all production images match their inventory, evidence, and image format', async () => {
  const baseline = readAssetBaseline(await readFile(baselinePath));
  const records = JSON.parse(await readFile(join(root, 'tests/fixtures/art/provenance.json'), 'utf8'));
  await auditImageAssets(root, baseline, records);
}, 30_000);

test('a new image cannot be added to the frozen baseline', async () => {
  const baseline = JSON.parse(await readFile(baselinePath, 'utf8'));
  baseline.legacy[asset] = 'a'.repeat(64);
  expect(() => readAssetBaseline(Buffer.from(JSON.stringify(baseline)))).toThrow(/frozen image baseline/);
});

test('rejects unregistered images in either production root', async () => {
  const repo = await newFixture();
  for (const path of ['public/local/new-image.WEBP', asset]) {
    await writeFixture(path, 'unregistered image');
    await expect(auditImageAssets(repo, emptyBaseline, [])).rejects.toThrow(/missing provenance/);
    await rm(join(repo, path));
  }
});

test('rejects legacy image bytes changed in place', async () => {
  const repo = await newFixture();
  const baseline = { ...emptyBaseline, legacy: { [asset]: sha256('approved bytes') } };
  await writeFixture(asset, 'changed bytes');
  await expect(auditImageAssets(repo, baseline, [])).rejects.toThrow(/approved SHA-256/);
});

test('rejects production paths removed while still inventoried', async () => {
  const repo = await newFixture();
  const baseline = { ...emptyBaseline, legacy: { [asset]: sha256('approved bytes') } };
  await expect(auditImageAssets(repo, baseline, [])).rejects.toThrow(/inventoried image is missing/);
});

test('rejects known retired draft bytes even after renaming and registering them', async () => {
  const repo = await newFixture();
  const bytes = Buffer.from('retired programmatic draft');
  const record = await recordFixture(bytes);
  const retired = 'src/assets/chapter-interlude/retired-scene.webp';
  const baseline = { ...emptyBaseline, retired: { [retired]: sha256(bytes) } };
  await expect(auditImageAssets(repo, baseline, [record])).rejects.toThrow(/retired draft cannot be registered/);
});

test('rejects code-rendered scenes and scenes without rights or source, review, and capture records', async () => {
  const repo = await newFixture();
  const record = await recordFixture(Buffer.from('image bytes'));
  await expect(auditImageAssets(repo, emptyBaseline, [{ ...record, method: 'Canvas' }]))
    .rejects.toThrow(/require an ImageGen original/);
  await expect(auditImageAssets(repo, emptyBaseline, [{ ...record, rights: '' }]))
    .rejects.toThrow(/rights are required/);
  for (const path of [capture, review, source]) {
    const evidence = await readFile(join(repo, path));
    await rm(join(repo, path));
    await expect(auditImageAssets(repo, emptyBaseline, [record])).rejects.toThrow(`evidence file is missing (${path})`);
    await writeFixture(path, evidence);
  }
  await expect(auditImageAssets(repo, emptyBaseline, [{ ...record, originalSha256: 'b'.repeat(64) }]))
    .rejects.toThrow(/source note must record ImageGen and the original SHA-256/);
});

test('a utility declaration cannot replace scene provenance', async () => {
  const repo = await newFixture();
  const bytes = Buffer.from('artwork bytes');
  const record = await recordFixture(bytes);
  for (const path of [
    'src/assets/redesign/scenes/town.webp',
    'src/assets/events/scene.webp',
    'src/assets/ending/scene.webp',
    'public/assets/scene.webp',
  ]) {
    const disguise = { ...record, kind: 'utility', method: 'Canvas', purpose: 'Icon', assets: { [path]: sha256(bytes) } };
    await writeFixture(path, bytes);
    await expect(auditImageAssets(repo, emptyBaseline, [disguise])).rejects.toThrow(/utility provenance is limited/);
  }
});

test('evidence and production paths cannot traverse symlinks or parent directories', async () => {
  const repo = await newFixture();
  const record = await recordFixture(Buffer.from('artwork bytes'));
  await expect(auditImageAssets(repo, emptyBaseline, [{ ...record, source: 'docs/art/../art/scene.md' }]))
    .rejects.toThrow(/normalized repository path/);
  await symlink(join(repo, 'docs/art'), join(repo, 'docs/art/linked'), 'dir');
  await expect(auditImageAssets(repo, emptyBaseline, [{ ...record, source: 'docs/art/linked/scene.md' }]))
    .rejects.toThrow(/symbolic links are not supported/);
  await symlink(join(repo, asset), join(repo, 'public/linked.webp'), 'file');
  await expect(auditImageAssets(repo, emptyBaseline, [record]))
    .rejects.toThrow(/symbolic links are not supported in image roots/);
});

test('rejects a corrupt image with a matching registered hash', async () => {
  const repo = await newFixture();
  const record = await recordFixture(Buffer.from('image bytes'));
  await expect(auditImageAssets(repo, emptyBaseline, [record])).rejects.toThrow(/unsupported image format/);
});

test('requires an animated loop and a pixel-identical still', async () => {
  const dir = 'src/assets/chapter-interlude';
  const still = `${dir}/example.webp`;
  const motion = `${dir}/example-motion.webp`;
  const distinctStill = await readFile(join(root, dir, 'office.webp'));
  const animated = await readFile(join(root, dir, 'platform-motion.webp'));
  const repo = await newFixture();
  await writeFixture(still, distinctStill);
  await writeFixture(motion, distinctStill);
  const baseline = { ...emptyBaseline, legacy: { [still]: sha256(distinctStill), [motion]: sha256(distinctStill) } };
  await expect(auditImageAssets(repo, baseline, [])).rejects.toThrow(/animated interlude that loops continuously/);
  await writeFixture(motion, animated);
  baseline.legacy[motion] = sha256(animated);
  await expect(auditImageAssets(repo, baseline, [])).rejects.toThrow(/first frame must match its still companion/);
});

// 하늘 판(골목·차 안·겨울 흐린 방·특별한 날, src/ui/skyArt.ts) 원화가 빠지면 게임은 fallback 그림으로 물러난다.
// 받는 중(pending)인 줄은 목록만 보여 주고, 그 밖의 줄이 빠지거나 원화가 왔는데 pending이 남아 있으면 실패한다
test('every sky variant in src/ui/skyArt.ts has its scene image', async () => {
  const { existsSync } = await import('node:fs');
  const { arrivedSkyArt, missingSkyArt } = await import('../src/ui/skyArt.ts');
  const has = file => existsSync(join(root, 'src/assets/redesign/scenes', `${file}.png`));
  const missing = missingSkyArt(has);
  const pending = missing.filter(row => row.pending);
  if (pending.length) console.warn(`받는 중인 하늘 판 원화 ${pending.length}장: ${pending.map(row => `${row.original} → ${row.file ?? row.asset}.png (지금은 ${row.fallback})`).join(', ')}`);
  expect(missing.filter(row => !row.pending).map(row => row.original)).toEqual([]);
  expect(arrivedSkyArt(has).map(row => row.original)).toEqual([]);
});
