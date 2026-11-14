// 홈 화면 앱 아이콘(임시)을 만든다: 어두운 바탕에 노란 계단 모서리 판, 그 위에 간판 글자 "물"(docs/pixel/glyphs.js).
// 디자이너가 아이콘을 그리면 public/icon-*.png를 바꾸면 된다. 사용: npx tsx src/tools/app-icons.ts

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

const root = path.join(import.meta.dirname, '..', '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'docs', 'pixel', 'glyphs.js'), 'utf8'));
const glyph = (globalThis as unknown as { PXGlyphs: Record<string, Record<string, string[]>> }).PXGlyphs.b!['물']!;

// 24×24칸 그림
const N = 24;
const BG = [0x15, 0x12, 0x28];
const SUN = [0xfc, 0xd5, 0x8e];
const DEEP = [0xd3, 0x98, 0x58];
const INK = [0x15, 0x12, 0x28];
const px: number[][] = Array.from({ length: N * N }, () => BG);
const set = (x: number, y: number, c: number[]) => (px[y * N + x] = c);
// 노란 판 (모서리 한 칸씩 깎고, 아래 그림자 한 줄)
for (let y = 3; y <= 20; y++)
  for (let x = 3; x <= 20; x++) {
    const corner = (x === 3 || x === 20) && (y === 3 || y === 20);
    if (!corner) set(x, y, y === 20 ? DEEP : SUN);
  }
// 가운데에 "물"
const gw = glyph[0]!.length;
const gh = glyph.length;
const ox = Math.floor((N - gw) / 2);
const oy = Math.floor((N - gh) / 2) - 1;
glyph.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && set(ox + x, oy + y, INK)));

function crc32(buf: Buffer): number {
  let crc = ~0;
  for (const b of buf) {
    let c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return ~crc >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size: number): Buffer {
  const k = size / N;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const c = px[Math.floor(y / k) * N + Math.floor(x / k)]!;
      raw.set(c, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = path.join(root, 'public');
fs.mkdirSync(out, { recursive: true });
for (const size of [192, 512, 180]) {
  const file = path.join(out, size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`);
  fs.writeFileSync(file, png(size));
  console.log('만듦:', path.relative(root, file));
}
