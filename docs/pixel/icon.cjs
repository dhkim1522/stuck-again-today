// 홈 화면 앱 아이콘 (V2-2, 2026-11-15). 64×64칸 도트 하나를 세 크기로 뽑는다.
//   public/icon-192.png (×3), public/icon-512.png (×8), public/apple-touch-icon.png (×3을 180으로, 테두리 6px씩 잘라냄).
// 그림: 어두운 밤, 폰 불빛에 아래에서 파랗게 비친 주인공의 얼굴(빨간 헤드폰, 주황 후드), 손에 든 폰에는 파랗게 떨어지는 선.
// 마스크(둥근 아이콘)에 잘려도 되게 얼굴과 폰은 가운데 80%(칸 7~56) 안에 둔다. 몸은 아래로 흘러 나가도 괜찮다.
// 사용: node docs/pixel/icon.cjs  → public/ 세 파일과 docs/pixel/out/icon-x8.png(확인용)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const N = 64;
const px = new Array(N * N).fill(null);
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) px[y * N + x] = typeof c === 'string' ? rgb(c) : c; };
const get = (x, y) => px[y * N + x];
const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
const ell = (cx, cy, rx, ry, c, yMax = N) => { for (let y = 0; y < Math.min(N, yMax); y++) for (let x = 0; x < N; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) set(x, y, c); } };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sprite = (x0, y0, rows, map) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.' && map[ch]) set(x0 + i, y0 + j, map[ch]); }));

// ---- 바탕: 밤. 위는 조금 보랏빛, 아래로 갈수록 검푸르게. 별 몇 개.
const SKY = ['#1b1842', '#19163c', '#161335', '#13112e', '#110f29', '#0f0d24', '#0d0b1f', '#0c0a1b'];
for (let y = 0; y < N; y++) rect(0, y, N, 1, SKY[Math.min(SKY.length - 1, Math.floor(y / 8))]);
for (const [x, y, c] of [[8, 9, '#6b6a9a'], [54, 6, '#8c8bb8'], [58, 16, '#5c5b8a'], [4, 22, '#4e4d7a'], [49, 3, '#4e4d7a'], [13, 4, '#4e4d7a'], [60, 28, '#3e3d66'], [3, 40, '#3e3d66']]) set(x, y, c);

// ---- 주인공. 빛은 아래(폰)에서 올라온다. 머리 위는 어둡고 턱과 손, 가슴이 파랗게 밝다.
const C = {
  hair: '#1c1a34', hairL: '#2e2b56',
  skin: '#f4c49c', skinS: '#d89a78', skinD: '#b9785c',
  red: '#d83a40', redL: '#f47868', redD: '#8f1f30',
  hood: '#ee8430', hoodL: '#fbb058', hoodS: '#c4601e', hoodD: '#93431c',
  ink: '#1c1a34', white: '#fbf7ea',
  phone: '#2a2846', phoneD: '#17152c', phoneL: '#4a4870', screen: '#0d1630', scrL: '#1a2a4c',
  blue: '#3c8cf0', blueL: '#9ad0ff', blueD: '#1f4c8c', blueF: '#16325c',
  sweat: '#9ad8ff',
};
// 후드 몸통: 어깨가 아래로 넓어지고 화면 밖으로 흘러 나간다
for (let y = 36; y < N; y++) {
  const t = Math.min(1, (y - 36) / 12);
  const half = Math.round(11 + 18 * Math.sin(t * Math.PI / 2));
  rect(32 - half, y, half * 2, 1, C.hood);
  set(32 - half, y, C.hoodS); set(31 + half, y, C.hoodS);
  if (y > 40) { set(32 - half + 1, y, C.hoodS); set(30 + half, y, C.hoodS); }
}
// 후드 모자(머리 뒤에 접혀 있음): 목 뒤로 둥근 밝은 띠
sprite(19, 33, [
  '...LLLLLLLLLLLLLLLLLL...',
  '.LLLLLLLLLLLLLLLLLLLLLL.',
  'LLLLLLLLLLLLLLLLLLLLLLLL',
  'LLLLLLLLLLLLLLLLLLLLLLLL',
  '.SLLLLLLLLLLLLLLLLLLLLS.',
  '..SSSSSSSSSSSSSSSSSSSS..',
], { L: C.hoodL, S: C.hoodS });
// 목둘레 V와 끈
sprite(27, 39, ['DDDDDDDDDD', '.DDDDDDDD.', '..DDDDDD..', '...DDDD...', '....DD....'], { D: C.hoodD });
rect(27, 44, 1, 4, C.hoodD); rect(36, 44, 1, 4, C.hoodD); set(27, 48, C.white); set(36, 48, C.white);
// 목
rect(28, 32, 8, 5, C.skinS); rect(29, 36, 6, 1, C.skinD); set(28, 32, C.skinD); set(35, 32, C.skinD);
// 얼굴 덩어리
ell(32, 22, 15, 14.5, C.skin);
rect(18, 19, 28, 12, C.skin);
// 턱선 그늘
for (let x = 17; x < 47; x++) { const d = Math.abs(x - 31.5); if (d > 9.5) { set(x, 30, C.skinS); set(x, 31, C.skinS); set(x, 32, C.skinS); } else if (d > 6.5) set(x, 33, C.skinS); }
// 머리카락: 윗머리 덩어리(눈썹 위에서 끝남) + 들쭉날쭉한 앞머리
ell(32, 16.5, 15.5, 11, C.hair, 19);
const FRINGE = [22, 21, 20, 19, 20, 21, 20, 19, 19, 20, 21, 20, 19, 19, 20, 19, 19, 20, 21, 20, 19, 19, 20, 21, 20, 19, 20, 21, 22];
FRINGE.forEach((yy, i) => { const x = 18 + i; for (let y = 17; y < yy; y++) set(x, y, C.hair); });
// 옆머리: 귀 앞으로 내려오는 머리칼
rect(17, 17, 2, 11, C.hair); rect(45, 17, 2, 11, C.hair); set(19, 22, C.hair); set(44, 22, C.hair);
// 머리칼 결
for (const [x, y] of [[23, 10], [24, 9], [27, 8], [28, 8], [32, 7], [36, 8], [40, 10], [41, 11], [25, 13], [35, 12], [42, 15], [21, 15]]) set(x, y, C.hairL);
// 헤드폰: 머리띠 + 양쪽 귀덮개
for (let x = 13; x <= 50; x++) {
  const dx = (x - 31.5) / 19; const y = Math.round(23 - 18 * Math.sqrt(Math.max(0, 1 - dx * dx)));
  set(x, y, C.red); set(x, y - 1, C.redL); set(x, y + 1, C.redD);
}
rect(12, 21, 6, 11, C.redD); rect(13, 22, 4, 9, C.red); rect(13, 23, 1, 6, C.redL); rect(14, 22, 2, 1, C.redL);
rect(46, 21, 6, 11, C.redD); rect(47, 22, 4, 9, C.red); rect(50, 23, 1, 6, C.redL); rect(48, 22, 2, 1, C.redL);
// 눈썹(안쪽이 올라간 걱정 눈썹)·눈(폰을 내려다봄)·입(꾹 다문 물결)
const F = { k: C.ink, w: C.white, s: C.skinS };
sprite(22, 20, [
  '.....kk............kk.....',
  '...kkk..............kkk...',
  '..........................',
  '..kkk..............kkk....',
  '..kwk..............kwk....',
  '..kkk..............kkk....',
  '..kkk..............kkk....',
  '...s................s.....',
], F);
sprite(28, 29, ['.kk.kk.', 'k..k..k'], F);
// 볼 홍조
rect(21, 27, 2, 1, C.skinS); rect(41, 27, 2, 1, C.skinS);
// 식은땀
set(46, 13, C.sweat); set(46, 14, C.sweat); set(45, 15, C.sweat); set(46, 15, C.sweat); set(47, 15, C.sweat); set(45, 16, C.white); set(46, 16, C.sweat); set(47, 16, C.sweat); set(46, 17, C.blueD);

// ---- 폰과 두 손. 폰은 가슴 앞, 화면이 위를 향하고 그 빛이 얼굴을 비춘다.
rect(18, 44, 28, 20, C.phoneD);
rect(19, 45, 26, 19, C.phone);
rect(19, 45, 26, 1, C.phoneL); rect(19, 45, 1, 19, C.phoneL);
rect(21, 47, 22, 17, C.screen);
// 화면 윗줄: 종목 이름 자리(회색 점)와 빨간 등락 자리가 아니라, 파란 등락
rect(22, 48, 5, 1, C.scrL); rect(28, 48, 3, 1, C.scrL); rect(38, 48, 4, 1, C.blue);
// 떨어지는 선과 그 아래 면
const LINE = [51, 50, 51, 52, 51, 53, 54, 56, 56, 57, 59, 60, 60, 61, 62, 63, 63, 63, 63, 63, 63, 63];
LINE.forEach((yy, i) => { const x = 21 + i; for (let y = yy + 1; y < 64; y++) set(x, y, C.blueF); });
LINE.forEach((yy, i) => {
  const x = 21 + i;
  set(x, yy, C.blue); set(x, yy + 1, C.blueD);
  if (i > 0 && LINE[i - 1] < yy - 1) for (let y = LINE[i - 1] + 1; y < yy; y++) set(x, y, C.blue);
});
set(21, 50, C.blueL); set(22, 50, C.blueL); set(23, 50, C.blueL); set(24, 51, C.blueL);
set(36, 63, C.blueL); set(37, 63, C.blueL);
// 두 손: 폰 양옆을 감싸고 엄지는 폰 테두리 아랫단에
rect(13, 50, 6, 14, C.skin); rect(13, 50, 1, 14, C.skinS); rect(13, 50, 6, 1, C.skinS);
rect(45, 50, 6, 14, C.skin); rect(50, 50, 1, 14, C.skinS); rect(45, 50, 6, 1, C.skinS);
rect(13, 53, 6, 1, C.skinS); rect(45, 53, 6, 1, C.skinS); rect(13, 57, 6, 1, C.skinS); rect(45, 57, 6, 1, C.skinS); rect(13, 61, 6, 1, C.skinS); rect(45, 61, 6, 1, C.skinS);
rect(18, 50, 1, 14, C.skinD); rect(45, 50, 1, 14, C.skinD);
rect(19, 58, 3, 5, C.skin); rect(19, 58, 3, 1, C.skinS); rect(42, 58, 3, 5, C.skin); rect(42, 58, 3, 1, C.skinS);
set(21, 59, C.skinD); set(21, 60, C.skinD); set(42, 59, C.skinD); set(42, 60, C.skinD);
for (let y = 50; y < 64; y++) { set(12, y, C.skinD); set(51, y, C.skinD); }
rect(13, 63, 6, 1, C.skinD); rect(45, 63, 6, 1, C.skinD);

// ---- 빛: 폰 화면이 광원. 가까울수록 파랗게 밝고, 머리 위는 어둡다. 바탕에도 살짝 번진다.
const LIGHT = rgb('#6ab0ff'), DARK = rgb('#0b0a18');
const BGSET = new Set(SKY.map((h) => rgb(h).join(',')));
const lit = new Array(N * N).fill(null);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const c = get(x, y); if (!c) continue;
  const inScreen = x >= 21 && x <= 42 && y >= 47;
  const isBg = BGSET.has(c.join(','));
  if (inScreen) { lit[y * N + x] = c; continue; }
  const d = Math.hypot((x + 0.5 - 32) / 1.2, (y + 0.5 - 48));
  let out = c;
  if (isBg) {
    const k = d < 10 ? 0.14 : d < 15 ? 0.07 : d < 21 ? 0.03 : 0;
    out = mix(c, LIGHT, k);
  } else {
    const k = d < 9 ? 0.24 : d < 13 ? 0.17 : d < 18 ? 0.1 : d < 24 ? 0.04 : 0;
    const dk = d > 36 ? 0.42 : d > 31 ? 0.3 : d > 26 ? 0.16 : d > 22 ? 0.06 : 0;
    out = mix(mix(c, LIGHT, k), DARK, dk);
  }
  lit[y * N + x] = out.map((v) => Math.round(v));
}
for (let i = 0; i < N * N; i++) px[i] = lit[i] || rgb('#0c0a1b');

// ---- PNG
function crc32(buf) { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(scale, crop = 0) {
  const full = N * scale, size = full - crop * 2;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const c = px[Math.floor((y + crop) / scale) * N + Math.floor((x + crop) / scale)];
      raw.set(c.map((v) => Math.max(0, Math.min(255, Math.round(v)))), y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const root = path.join(__dirname, '..', '..');
const outs = [
  [path.join(root, 'public', 'icon-192.png'), png(3)],
  [path.join(root, 'public', 'icon-512.png'), png(8)],
  [path.join(root, 'public', 'apple-touch-icon.png'), png(3, 6)],
  [path.join(__dirname, 'out', 'icon-x8.png'), png(8)],
];
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
for (const [f, b] of outs) { fs.writeFileSync(f, b); console.log('만듦:', path.relative(root, f), b.length, 'bytes'); }
