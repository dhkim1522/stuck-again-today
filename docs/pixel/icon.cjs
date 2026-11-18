// 홈 화면 앱 아이콘 (V2-2, 2026-11-15). 64×64칸 도트 하나를 세 크기로 뽑는다.
//   public/icon-192.png (×3), public/icon-512.png (×8), public/apple-touch-icon.png (×3을 180으로, 테두리 6px씩 잘라냄).
// 그림: 비 오는 밤에 주가를 보는 직장인. 삐죽한 머리, 뿔테, 빛바랜 주황 재킷.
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

// ---- 비 오는 밤의 골목. 옅은 창 불빛과 빗금이 주인공을 감싼다.
const SKY = ['#333b59', '#303855', '#2b3450', '#272f49', '#232b42', '#20283e', '#1a2236', '#171f31'];
for (let y = 0; y < N; y++) rect(0, y, N, 1, SKY[Math.floor(y / 8)]);
rect(0, 28, 8, 21, '#25314a'); rect(57, 20, 7, 29, '#28364e');
rect(3, 33, 2, 3, '#d3a877'); rect(59, 25, 2, 3, '#e3b471');
rect(60, 31, 2, 2, '#a17559'); rect(2, 40, 2, 2, '#ae8260');
for (const [x, y] of [[7, 8], [55, 7], [60, 13], [4, 19], [55, 19], [9, 28], [56, 37]]) {
  rect(x, y, 1, 2, '#68738d'); set(x - 1, y + 2, '#465470');
}

// ---- 주인공. 폰 불빛에 가까운 턱과 손은 더 밝고 파랗다.
const C = {
  hair: '#1a2133', hairL: '#39445b',
  skin: '#d7b18a', skinS: '#b18669', skinD: '#876857',
  red: '#a7514d', redL: '#d4836f', redD: '#643537',
  jacket: '#a96237', jacketL: '#cb8853', jacketS: '#854c33', jacketD: '#623c30',
  ink: '#171f30',
  phone: '#353e57', phoneD: '#121928', phoneL: '#65758d', screen: '#122747', scrL: '#2b4260',
  blue: '#6aa2e8', blueL: '#b7d9f8', blueD: '#3466a4', blueF: '#203d65',
};
// 재킷 몸통: 어깨가 아래로 넓어지고 화면 밖으로 흘러 나간다
for (let y = 36; y < N; y++) {
  const t = Math.min(1, (y - 36) / 12);
  const half = Math.round(11 + 18 * Math.sin(t * Math.PI / 2));
  rect(32 - half, y, half * 2, 1, C.jacket);
  set(32 - half, y, C.jacketS); set(31 + half, y, C.jacketS);
  if (y > 40) { set(32 - half + 1, y, C.jacketS); set(30 + half, y, C.jacketS); }
}
// 뒤에 접힌 옷깃
sprite(19, 33, [
  '...LLLLLLLLLLLLLLLLLL...',
  '.LLLLLLLLLLLLLLLLLLLLLL.',
  'LLLLLLLLLLLLLLLLLLLLLLLL',
  'LLLLLLLLLLLLLLLLLLLLLLLL',
  '.SLLLLLLLLLLLLLLLLLLLLS.',
  '..SSSSSSSSSSSSSSSSSSSS..',
], { L: C.jacketL, S: C.jacketS });
// 목둘레와 지퍼
sprite(27, 39, ['DDDDDDDDDD', '.DDDDDDDD.', '..DDDDDD..', '...DDDD...', '....DD....'], { D: C.jacketD });
rect(31, 42, 1, 10, C.jacketD); rect(32, 45, 1, 7, C.jacketL);
// 목
rect(28, 32, 8, 5, C.skinS); rect(29, 36, 6, 1, C.skinD); set(28, 32, C.skinD); set(35, 32, C.skinD);
// 긴 얼굴과 길이가 다른 앞머리
ell(32, 23, 13.5, 15.5, C.skin);
rect(19, 19, 26, 10, C.skin);
for (let y = 29; y < 37; y++) {
  const inset = Math.max(0, y - 31);
  rect(20 + inset, y, 2, 1, C.skinS);
  rect(42 - inset, y, 2, 1, C.skinS);
}
ell(32, 16.5, 15.5, 11, C.hair, 20);
const FRINGE = [24, 23, 21, 22, 23, 26, 24, 21, 19, 20, 22, 23, 20, 18, 19, 21, 22, 24, 21, 18, 20, 22, 25, 23, 21, 19, 22, 24, 25];
FRINGE.forEach((yy, i) => { const x = 18 + i; for (let y = 17; y < yy; y++) set(x, y, C.hair); });
rect(22, 9, 8, 3, C.hair); rect(24, 7, 5, 3, C.hair); rect(25, 6, 2, 2, C.hair);
rect(36, 8, 6, 3, C.hair); rect(37, 6, 3, 3, C.hair);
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
// 검은 뿔테와 아래로 향한 눈. 도톰한 윗테와 눈 밑 그늘이 피곤함을 드러낸다.
for (const x of [20, 34]) {
  rect(x, 23, 10, 2, C.ink); rect(x, 28, 10, 1, C.ink);
  rect(x, 25, 1, 3, C.ink); rect(x + 9, 25, 1, 3, C.ink);
  rect(x + 2, 26, 6, 1, C.skinD); rect(x + 4, 26, 3, 1, C.ink);
  set(x + 1, 25, C.blueL); set(x + 2, 25, C.blueL);
  rect(x + 2, 30, 5, 1, C.skinS);
}
rect(30, 24, 4, 1, C.ink); rect(29, 34, 6, 1, C.skinD); set(35, 35, C.skinD);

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
const LIGHT = rgb('#7ca7dd'), DARK = rgb('#111828');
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
for (let i = 0; i < N * N; i++) px[i] = lit[i] || rgb('#171f31');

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
