import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const roots = ['src/assets', 'public'];
const interlude = 'src/assets/chapter-interlude/';
const extensions = /\.(apng|avif|bmp|cur|gif|heic|heif|ico|jfif|jpe?g|jxl|png|svgz?|tiff?|webp)$/i;
const utilityLocations = [
  /^src\/assets\/(?:ui-icons|ui-effects|achievements)\//,
  /^src\/assets\/evening\/[^/]+\.svg$/,
  /^src\/assets\/(?:wardrobe\/(?:age|items|layers|lobby|portraits)|redesign\/character-(?:info|setup))\//,
  /^public\/(?:apple-touch-icon|favicon(?:-\d+)?|icon-(?:maskable-)?\d+)\.(?:ico|png|svg|webp)$/,
];
const hexDigest = /^[a-f\d]{64}$/;
const baselineDigest = '87552c963ff57c7a27521cabe169e3744f423f10ce5590744f77962f5dad9da0';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function readAssetBaseline(bytes) {
  assert.equal(sha256(bytes), baselineDigest, 'The frozen image baseline must match the original inventory');
  return JSON.parse(bytes);
}

async function imagePaths(root, directory) {
  const files = [];
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`;
    assert.ok(!entry.isSymbolicLink(), `${path}: symbolic links are not supported in image roots`);
    if (entry.isDirectory()) {
      files.push(...await imagePaths(root, path));
    } else if (entry.isFile() && extensions.test(entry.name)) {
      files.push(path);
    }
  }
  return files;
}

function pathSegments(path) {
  const segments = path.split('/');
  assert.ok(!path.includes('\\') && segments.every(segment => segment && segment !== '.' && segment !== '..'),
    `${path}: expected a normalized repository path`);
  return segments;
}

async function checkedPath(root, path, label) {
  let target = root;
  let info;
  for (const segment of pathSegments(path)) {
    target = join(target, segment);
    info = await lstat(target).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    assert.ok(info, `${label}: evidence file is missing (${path})`);
    assert.ok(!info.isSymbolicLink(), `${label}: symbolic links are not supported (${path})`);
  }
  return { target, info };
}

async function readEvidence(root, path, pattern, label) {
  assert.match(path ?? '', pattern, `${label}: expected a repository evidence path`);
  const { target, info } = await checkedPath(root, path, label);
  assert.ok(info.isFile(), `${label}: expected a regular evidence file (${path})`);
  const bytes = await readFile(target);
  assert.ok(bytes.toString('utf8').trim(), `${label}: evidence is empty (${path})`);
  return bytes;
}

async function registerProvenance(root, records, blocked) {
  const registered = new Map();
  const checkedCaptures = new Set();
  for (const entry of records) {
    assert.ok(entry.assets && Object.keys(entry.assets).length > 0, 'Provenance must list its production image paths and hashes');
    const label = Object.keys(entry.assets)[0];
    const scene = entry.kind === 'scene' || entry.kind === 'illustration';
    assert.ok(scene || entry.kind === 'utility', `${label}: invalid asset use`);
    assert.ok(entry.rights?.trim(), `${label}: production rights are required`);
    const source = await readEvidence(root, entry.source, /^docs\/art\/.+\.md$/, label);
    if (scene) {
      assert.equal(entry.method, 'ImageGen', `${label}: scenes and illustrations require an ImageGen original`);
      assert.match(entry.originalSha256 ?? '', hexDigest, `${label}: ImageGen original SHA-256 required`);
      assert.ok(source.includes('ImageGen') && source.includes(entry.originalSha256),
        `${label}: source note must record ImageGen and the original SHA-256`);
    } else {
      assert.ok(entry.method?.trim() && entry.purpose?.trim(), `${label}: utility images require a method and specific purpose`);
    }
    await readEvidence(root, entry.review, /^(?:docs|handoff)\/.+\.md$/, label);
    if (!checkedCaptures.has(entry.capture)) {
      const capture = await readEvidence(root, entry.capture, /^docs\/.+\.(?:png|jpe?g|webp)$/i, label);
      await decodeImage(entry.capture, capture);
      checkedCaptures.add(entry.capture);
    }
    for (const [path, hash] of Object.entries(entry.assets)) {
      pathSegments(path);
      assert.ok(!registered.has(path), `${path}: duplicate provenance entry`);
      assert.match(hash, hexDigest, `${path}: invalid production SHA-256`);
      assert.ok(!blocked.has(hash), `${path}: a retired draft cannot be registered again`);
      assert.ok(!path.startsWith(interlude) || entry.kind === 'scene', `${path}: interlude artwork requires scene provenance`);
      assert.ok(scene || utilityLocations.some(location => location.test(path)),
        `${path}: utility provenance is limited to dedicated icon, effect, and character asset paths`);
      registered.set(path, { hash, entry });
    }
  }
  return registered;
}

// The favicon ICO wraps PNG images. Decode each entry, including its largest size.
async function decodeIco(bytes) {
  assert.ok(bytes.length >= 6 && bytes.readUInt32LE(0) === 0x00010000, 'Invalid ICO header');
  const count = bytes.readUInt16LE(4);
  const directoryEnd = 6 + count * 16;
  assert.ok(count > 0 && directoryEnd <= bytes.length, 'Invalid ICO directory');
  for (let offset = 6; offset < directoryEnd; offset += 16) {
    const size = bytes.readUInt32LE(offset + 8);
    const start = bytes.readUInt32LE(offset + 12);
    assert.ok(start >= directoryEnd && size > 0 && start + size <= bytes.length, 'Invalid ICO frame range');
    const frame = sharp(bytes.subarray(start, start + size), { failOn: 'warning' });
    const metadata = await frame.metadata();
    assert.equal(metadata.format, 'png', 'ICO entries must contain PNG images');
    assert.equal(metadata.width, bytes[offset] || 256, 'Invalid ICO frame width');
    assert.equal(metadata.height, bytes[offset + 1] || 256, 'Invalid ICO frame height');
    await frame.raw().toBuffer();
  }
}

async function decodeImage(path, bytes) {
  try {
    if (extname(path).toLowerCase() === '.ico') {
      await decodeIco(bytes);
      return;
    }
    const image = sharp(bytes, { animated: true, failOn: 'warning' });
    if (!path.startsWith(interlude)) {
      await image.raw().toBuffer();
      return;
    }
    const metadata = await image.metadata();
    assert.equal(metadata.format, 'webp', 'expected a WebP interlude image');
    assert.equal(extname(path), '.webp', 'expected a .webp filename');
    assert.equal(metadata.width, 195, 'expected an interlude width of 195px');
    const pages = metadata.pages ?? 1;
    assert.equal(metadata.pageHeight ?? metadata.height, 422, 'expected an interlude height of 422px per frame');
    const { data, info } = await image.toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.height, 422 * pages, 'expected all interlude frames to decode');
    const frameSize = 195 * 422 * info.channels;
    const first = data.subarray(0, frameSize);
    if (!path.endsWith('-motion.webp')) {
      assert.equal(pages, 1, 'expected a still interlude image');
    } else {
      assert.ok(pages > 1 && metadata.loop === 0, 'expected an animated interlude that loops continuously');
      assert.ok(metadata.delay?.length === pages && metadata.delay.every(delay => delay > 0),
        'expected a positive display duration for each interlude frame');
      let changes = false;
      for (let offset = frameSize; offset < data.length; offset += frameSize) {
        if (!data.subarray(offset, offset + frameSize).equals(first)) {
          changes = true;
          break;
        }
      }
      assert.ok(changes, 'expected genuine interlude frame changes');
    }
    return sha256(first);
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error });
  }
}

export async function auditImageAssets(root, baseline, records) {
  const blocked = new Set(Object.values(baseline.retired));
  const registered = await registerProvenance(root, records, blocked);
  const groups = await Promise.all(roots.map(async directory => {
    const { info } = await checkedPath(root, directory, 'Image root');
    assert.ok(info.isDirectory(), `${directory}: expected an image directory`);
    return imagePaths(root, directory);
  }));
  const paths = groups.flat().sort();
  const found = new Set(paths);
  for (const path of [...Object.keys(baseline.legacy), ...Object.keys(baseline.retired), ...registered.keys()]) {
    assert.ok(found.has(path), `${path}: inventoried image is missing`);
  }

  const firstFrames = new Map();
  for (const path of paths) {
    const expected = registered.get(path)?.hash ?? baseline.legacy[path];
    assert.ok(expected, `${path}: image is missing provenance`);
    const bytes = await readFile(join(root, path));
    const hash = sha256(bytes);
    assert.ok(!blocked.has(hash), `${path}: retired draft bytes cannot return to production`);
    assert.equal(hash, expected, `${path}: image does not match its approved SHA-256`);
    const firstFrame = await decodeImage(path, bytes);
    if (firstFrame) firstFrames.set(path, firstFrame);
  }

  for (const [path, frame] of firstFrames) {
    if (!path.endsWith('-motion.webp')) continue;
    const still = path.replace(/-motion\.webp$/, '.webp');
    assert.ok(firstFrames.has(still), `${path}: missing still companion (${still})`);
    assert.equal(frame, firstFrames.get(still), `${path}: the first frame must match its still companion`);
    assert.equal(registered.get(path)?.entry, registered.get(still)?.entry,
      `${path}: the loop and its still companion must share a provenance record`);
  }

  return { total: paths.length, registered: registered.size };
}
