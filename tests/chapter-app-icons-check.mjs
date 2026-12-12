// Run after building chapters, or set CHAPTER_ICON_SITE to check the deployed build.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const site = process.env.CHAPTER_ICON_SITE;
const build = new URL(site ?? '../out/chapters/', import.meta.url);

async function readAsset(path) {
  const url = new URL(path, build);
  if (!site) return readFile(url);

  const response = await fetch(url);
  assert.ok(response.ok, `${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function checkOpaquePng(bytes, size, name) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${name}: PNG 서명`);
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR', `${name}: PNG 헤더`);
  assert.equal(bytes.readUInt32BE(16), size, `${name}: 가로`);
  assert.equal(bytes.readUInt32BE(20), size, `${name}: 세로`);
  assert.equal(bytes[25], 2, `${name}: RGB 색상`);
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    assert.notEqual(type, 'tRNS', `${name}: 투명 픽셀`);
    offset += 12 + bytes.readUInt32BE(offset);
    if (type === 'IEND') {
      assert.equal(offset, bytes.length, `${name}: PNG 데이터 길이`);
      return;
    }
  }
  assert.fail(`${name}: PNG 종료 청크`);
}

const html = (await readAsset(site ? './' : 'index.html')).toString('utf8');
const links = (html.match(/<link\b[^>]*>/g) ?? []).map(tag => Object.fromEntries(
  Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g), ([, key, value]) => [key, value]),
));
const manifestLinks = links.filter(link => link.rel === 'manifest');
assert.equal(manifestLinks.length, 1, '설치 매니페스트 링크 수');
const manifestUrl = manifestLinks[0].href;
const manifestMatch = manifestUrl?.match(/^\.\/manifest\.webmanifest(\?v=[a-z0-9-]+)$/);
assert.ok(manifestMatch, '설치 매니페스트 상대 경로와 캐시 버전');
const [, version] = manifestMatch;

const htmlIcons = [
  { rel: 'apple-touch-icon', sizes: '180x180', href: `./apple-touch-icon.png${version}` },
  { rel: 'icon', type: 'image/x-icon', sizes: '16x16 32x32 48x48', href: `./favicon.ico${version}` },
  { rel: 'icon', type: 'image/png', sizes: '16x16', href: `./favicon-16.png${version}` },
  { rel: 'icon', type: 'image/png', sizes: '32x32', href: `./favicon-32.png${version}` },
];
assert.deepEqual(links.filter(link => ['apple-touch-icon', 'icon'].includes(link.rel)), htmlIcons);

const manifest = JSON.parse(await readAsset(manifestUrl));
assert.equal(manifest.description, '출근하고 월급 받고 주식도 하는 직장인 인생 시뮬레이션');
assert.equal(manifest.start_url, './', '기존 앱 실행 주소');
assert.equal(manifest.scope, './', '기존 앱 범위');
assert.equal(manifest.id, undefined, '기존 시작 주소 기반 앱 ID');
assert.equal(manifest.display, 'standalone', '홈 화면 앱 표시 방식');
const homeIcons = [
  { src: `icon-192.png${version}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: `icon-512.png${version}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: `icon-maskable-512.png${version}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];
assert.deepEqual(manifest.icons, homeIcons, '홈 화면 아이콘과 maskable 목적');

const pngIcons = [...htmlIcons.filter(icon => icon.type !== 'image/x-icon'), ...homeIcons];
await Promise.all(pngIcons.map(async icon => {
  const path = icon.href ?? icon.src;
  checkOpaquePng(await readAsset(path), Number.parseInt(icon.sizes, 10), path);
}));

const ico = await readAsset(`./favicon.ico${version}`);
const icoSizes = [16, 32, 48];
assert.equal(ico.subarray(0, 4).toString('hex'), '00000100', 'ICO 서명');
assert.equal(ico.readUInt16LE(4), icoSizes.length, 'ICO 이미지 수');
for (const [index, size] of icoSizes.entries()) {
  const entry = 6 + index * 16;
  assert.equal(ico[entry], size, 'ICO 항목 가로');
  assert.equal(ico[entry + 1], size, 'ICO 항목 세로');
  const start = ico.readUInt32LE(entry + 12);
  const end = start + ico.readUInt32LE(entry + 8);
  assert.ok(start >= 6 + icoSizes.length * 16 && end <= ico.length, 'ICO 이미지 데이터 범위');
  checkOpaquePng(ico.subarray(start, end), size, `ICO ${size}px`);
}

console.log('공개 2.0 탭·홈 화면 아이콘 7개, PNG/ICO 규격, 설치 주소 확인');
