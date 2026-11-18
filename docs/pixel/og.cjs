// 링크 미리보기 그림 (og:image, 1200×630). 카카오톡·문자·SNS에 링크를 붙이면 뜨는 한 장.
// 기존 도트 장면을 정수배로 깔고, 제목 "오늘도 물렸다"를 도트 글꼴(Galmuri11 Bold)의 칸 그림을 정수배로 키워 얹는다.
// 카카오톡은 가운데를 정사각에 가깝게 잘라 보이기도 하니 제목과 주인공은 가운데 630×630(x 285~915) 안에 둔다.
// 사용: node docs/pixel/og.cjs          → public/og-image.png(고른 판 PICK)과 docs/pixel/out/og-<판>.png(후보 전부)
//       node docs/pixel/og.cjs B        → 그 판 하나만 out/에
//       node docs/pixel/og.cjs --plates <출근길> <밤의 집> <퇴근길> → 새 그림 세 장으로 public/og-image.png
// 크롬이 필요하다(제목 글자를 글꼴에서 뽑는다). 경로가 다르면 CHROME=... 으로 준다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const os = require('os');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const dir = __dirname;
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}

const W = 1200, H = 630;
const PICK = 'A'; // public/og-image.png로 내보내는 판 (2026-11-16 사용자가 고름: 세 컷 + 한 줄 제목)
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ---- 바탕 캔버스 (RGB)
function canvas(bg) {
  const px = new Uint8ClampedArray(W * H * 3);
  const c = rgb(bg);
  for (let i = 0; i < W * H; i++) px.set(c, i * 3);
  return px;
}
function fill(px, x, y, w, h, c) {
  const v = typeof c === 'string' ? rgb(c) : c;
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) px.set(v, (j * W + i) * 3);
}

// ---- 장면 하나를 그려 정수배로 붙인다. crop은 장면 칸 기준 [x, y, w, h]
const cache = {};
function scene(name, t) {
  const key = name + '@' + t;
  if (cache[key]) return cache[key];
  const sc = globalThis.PXScenes[name];
  if (!sc) throw new Error('장면 없음: ' + name);
  const S = new globalThis.PX.Surface(sc.w, sc.h);
  return (cache[key] = { w: sc.w, h: sc.h, px: S.render(sc.draw(S, t)) });
}
function blit(px, name, t, k, dx, dy, crop) {
  const s = scene(name, t);
  const [cx, cy, cw, ch] = crop || [0, 0, s.w, s.h];
  for (let y = 0; y < ch * k; y++) {
    const oy = dy + y; if (oy < 0 || oy >= H) continue;
    const sy = cy + Math.floor(y / k);
    for (let x = 0; x < cw * k; x++) {
      const ox = dx + x; if (ox < 0 || ox >= W) continue;
      const i = (sy * s.w + cx + Math.floor(x / k)) * 4;
      px.set([s.px[i], s.px[i + 1], s.px[i + 2]], (oy * W + ox) * 3);
    }
  }
}

// ---- 제목 글자. glyphs.js의 'b'는 위아래가 몇 줄 잘려 있어(ㅁ의 윗변 등) 크게 키우면 다른 글자로 읽힌다.
// 그래서 제목은 크롬에서 글꼴을 제 크기로 다시 뽑아 쓴다. b = Galmuri11 Bold 12px, h = Galmuri14 15px(오른쪽으로 한 칸 굵게).
const CHROME = process.env.CHROME || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
const TITLE_CHARS = '오늘도물렸다';
const TITLE_FONTS = [['b', 'Galmuri11-Bold', 12], ['h', 'Galmuri14', 15]];
function dumpDom(html) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'stuck-og-'));
  const page = path.join(scratch, 'index.html');
  fs.writeFileSync(page, html);
  try {
    return execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--disable-background-networking', '--no-first-run',
      `--user-data-dir=${path.join(scratch, 'chrome')}`,
      '--virtual-time-budget=5000', '--dump-dom', require('url').pathToFileURL(page).href,
    ], { encoding: 'utf8', maxBuffer: 1 << 24, stdio: ['ignore', 'pipe', 'ignore'] });
  } finally { fs.rmSync(scratch, { recursive: true, force: true }); }
}
function rasterTitle() {
  const faces = TITLE_FONTS.map(([k, file]) => `@font-face{font-family:F${k};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'fonts', file + '.woff2')).toString('base64')}) format('woff2')}`).join('');
  const dom = dumpDom(`<!doctype html><meta charset="utf-8"><style>${faces}</style><pre id="o"></pre><script>
(async () => {
  const out = {};
  for (const [k, , size] of ${JSON.stringify(TITLE_FONTS)}) {
    await document.fonts.load(size + 'px F' + k, '${TITLE_CHARS}');
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const g = c.getContext('2d', { willReadFrequently: true });
    out[k] = {};
    for (const ch of '${TITLE_CHARS}') {
      g.clearRect(0, 0, 32, 32); g.font = size + 'px F' + k; g.textBaseline = 'top'; g.fillStyle = '#000'; g.fillText(ch, 8, 8);
      const d = g.getImageData(0, 0, 32, 32).data, rows = [];
      for (let y = 0; y < 32; y++) { let r = ''; for (let x = 0; x < 32; x++) r += d[(y * 32 + x) * 4 + 3] > 127 ? '#' : '.'; rows.push(r); }
      out[k][ch] = rows;
    }
  }
  document.getElementById('o').textContent = 'GLYPHS' + JSON.stringify(out) + 'END';
})();
</script>`);
  const m = dom.match(/GLYPHS(\{.*\})END/);
  if (!m) throw new Error('제목 글자를 뽑지 못했다 (크롬 경로는 CHROME=...)');
  const all = JSON.parse(m[1]), fonts = {};
  for (const [k, raw] of Object.entries(all)) {
    // 한 글꼴의 모든 글자에 같은 위아래를 쓰고(줄이 맞게), 좌우는 글자마다 잘라 낸다
    let top = 99, bot = -1;
    for (const rows of Object.values(raw)) rows.forEach((r, i) => { if (r.includes('#')) { top = Math.min(top, i); bot = Math.max(bot, i); } });
    const out = {};
    for (const [ch, rows] of Object.entries(raw)) {
      let l = 99, r = -1;
      rows.forEach((row) => { if (row.includes('#')) { l = Math.min(l, row.indexOf('#')); r = Math.max(r, row.lastIndexOf('#')); } });
      let g = rows.slice(top, bot + 1).map((row) => row.slice(l, r + 1));
      // 가는 글꼴은 화면 제목처럼(text-shadow 한 칸) 오른쪽으로 한 칸 굵게
      if (k === 'h') g = g.map((row) => [...(row + '.')].map((c, i) => (c === '#' || row[i - 1] === '#' ? '#' : '.')).join(''));
      out[ch] = g;
    }
    fonts[k] = out;
  }
  return fonts;
}
const FONTS = rasterTitle();

// ---- 제목. 글자 칸 그림을 한 장의 칸 판으로 모은 뒤 테두리(한 칸)와 아래로 떨어진 두께(depth 칸)를 붙여 k배로 찍는다.
// lines: [{ str, fill: 글자 색, low: 아래쪽 색(없으면 fill), hi: 윗변 빛 }]
function title(px, lines, o) {
  const { k, cx, y0, font = 'b', gap = 1, sp = 4, lead = 2, depth = 1, ink = '#1c1a34', deep = '#0c0a1b', split = 99 } = o;
  const G = FONTS[font], GH = Object.values(G)[0].length;
  const lineW = (str) => { let w = 0; for (const ch of str) w += (ch === ' ' ? sp : G[ch][0].length + gap); return w - gap; };
  const mw = Math.max(...lines.map((l) => lineW(l.str))) + 2;
  const mh = lines.length * GH + (lines.length - 1) * lead + 2 + depth;
  const M = Array.from({ length: mh }, () => new Array(mw).fill(null)); // 칸마다 {li, r}
  lines.forEach((l, li) => {
    let x = 1 + Math.floor((mw - 2 - lineW(l.str)) / 2);
    const y = 1 + li * (GH + lead);
    for (const ch of l.str) {
      if (ch === ' ') { x += sp; continue; }
      const g = G[ch];
      for (let r = 0; r < GH; r++) for (let i = 0; i < g[r].length; i++) if (g[r][i] === '#') M[y + r][x + i] = { li, r };
      x += g[0].length + gap;
    }
  });
  const on = (x, y) => y >= 0 && x >= 0 && y < mh && x < mw && M[y][x];
  const ox = Math.round(cx - (mw * k) / 2), oy = y0;
  const put = (x, y, c) => fill(px, ox + x * k, oy + y * k, k, k, c);
  const near = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (on(x + i, y + j)) return true; return false; };
  // 두께: 테두리째 아래로 depth칸 끌어내린 자리를 짙은 색으로
  for (let d = depth; d >= 1; d--) for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (near(x, y - d)) put(x, y, deep);
  // 테두리
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) if (!on(x, y) && near(x, y)) put(x, y, ink);
  // 글자
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const m = on(x, y); if (!m) continue;
    const l = lines[m.li];
    let c = m.r >= split && l.low ? l.low : l.fill;
    if (l.hi && !on(x, y - 1)) c = l.hi;
    put(x, y, c);
  }
  return { x: ox, y: oy, w: mw * k, h: mh * k };
}

// ---- 판
const NAVY = '#0c0a1b';
const CREAM = { fill: '#fbf7ea', hi: '#ffffff' };
const BLUE = { fill: '#9ad0ff', hi: '#e2f2ff' };
function redrawWithPlates(files) {
  const sources = files.map((file) => {
    const type = path.extname(file).slice(1).replace(/^jpg$/, 'jpeg');
    return `data:image/${type};base64,${fs.readFileSync(file).toString('base64')}`;
  });
  const images = sources.map((source) => `<img src="${source}" alt="" hidden>`).join('');
  const dom = dumpDom(`<!doctype html><meta charset="utf-8"><pre id="o"></pre>${images}<script>
window.addEventListener('load', () => {
  const canvas = document.createElement('canvas');
  canvas.width = ${W}; canvas.height = ${H};
  const g = canvas.getContext('2d');
  g.fillStyle = '#191f31'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.imageSmoothingEnabled = false;
  for (const [i, img] of Array.from(document.images).entries()) {
    const w = Math.min(img.width, img.height * 390 / 630);
    const h = w * 630 / 390;
    g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, i * 405, 0, 390, 630);
  }
  // 제목이 카카오톡의 가운데 정사각형에서도 읽히게 상단만 어둡게 한다.
  const shadow = g.createLinearGradient(0, 0, 0, 216);
  shadow.addColorStop(0, 'rgba(16, 21, 34, .8)');
  shadow.addColorStop(1, 'rgba(16, 21, 34, 0)');
  g.fillStyle = shadow; g.fillRect(0, 0, canvas.width, 216);
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
  let out = '';
  for (let i = 0; i < data.length; i += 4) out += String.fromCharCode(data[i], data[i + 1], data[i + 2]);
  document.getElementById('o').textContent = 'RASTER' + btoa(out) + ':END';
});
</script>`);
  const rgb = dom.match(/RASTER([A-Za-z0-9+/=]+):END/);
  if (!rgb) throw new Error('새 장면의 링크 미리보기를 그리지 못했다.');
  const data = Buffer.from(rgb[1], 'base64');
  if (data.length !== W * H * 3) throw new Error('링크 미리보기 크기가 맞지 않는다.');
  const pixels = Uint8ClampedArray.from(data);
  title(pixels, [{ str: '오늘도 물렸다', ...CREAM }], { k: 6, cx: 600, y0: 30, font: 'h', gap: 1, sp: 5 });
  return png(pixels);
}
// 하루 세 컷(2배). 칸 사이 15px은 바탕색. order는 왼쪽부터 놓을 컷(기본: 아침 지하철 / 밤 편의점 앞(가운데) / 밤의 집).
const CUTS = {
  morningSubway: ['morningSubway', 2, [0, 40, 195, 315]],
  nightClear: ['nightClear', 0, [0, 0, 195, 315]],
  homeNight: ['homeNight', 0, [0, 60, 195, 315]],
};
function day3(px, order = ['morningSubway', 'nightClear', 'homeNight']) {
  const k = 2, PW = 390, GAP = 15;
  order.forEach((key, i) => { const [name, t, crop] = CUTS[key]; blit(px, name, t, k, i * (PW + GAP), 0, crop); });
}
const LAYOUTS = {
  // A: 하루 세 컷 + 제목 한 줄(위쪽 하늘 자리). 가운데 밤의 집, 오른쪽 밤 편의점 앞(2026-11-17 사용자 요청으로 자리를 바꿈)
  A(px) {
    day3(px, ['morningSubway', 'homeNight', 'nightClear']);
    return title(px, [{ str: '오늘도 물렸다', ...CREAM }], { k: 6, cx: 600, y0: 30, font: 'h', gap: 1, sp: 5 });
  },
  // A2: A와 같고 글꼴만 Galmuri11 Bold (견주어 보기)
  A2(px) {
    day3(px);
    return title(px, [{ str: '오늘도 물렸다', ...CREAM }], { k: 8, cx: 600, y0: 32 });
  },
  // B: 하루 세 컷 + 두 줄 큰 제목(가운데 칸 위쪽). "물렸다"는 하락 파랑.
  B(px) {
    day3(px);
    return title(px, [{ str: '오늘도', ...CREAM }, { str: '물렸다', ...BLUE }], { k: 8, cx: 600, y0: 24, font: 'h', gap: 1, lead: 3 });
  },
  // C: 비 오는 밤 편의점 앞(3배)을 가운데 크게, 양옆은 아침 지하철·밤의 집의 끝자락(3배). 제목 두 줄.
  C(px) {
    const k = 3;
    blit(px, 'morningSubway', 2, k, -285 + 0, 0, [0, 110, 195, 210]);
    blit(px, 'homeNight', 0, k, 915, 0, [0, 120, 195, 210]);
    fill(px, 300, 0, 9, H, NAVY); fill(px, 891, 0, 9, H, NAVY);
    blit(px, 'nightRain', 0, k, 309, 0, [1, 100, 194, 210]);
    return title(px, [{ str: '오늘도', ...CREAM }, { str: '물렸다', ...BLUE }], { k: 6, cx: 600, y0: 36, font: 'h', gap: 1, lead: 3 });
  },
};

// ---- PNG
function crc32(buf) { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(px) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const only = process.argv[2];
if (only === '--plates') {
  const files = process.argv.slice(3);
  if (files.length !== 3) throw new Error('사용: node docs/pixel/og.cjs --plates <출근길> <밤의 집> <퇴근길>');
  const file = path.join(dir, '..', '..', 'public', 'og-image.png');
  fs.writeFileSync(file, redrawWithPlates(files));
  console.log('public/og-image.png ← 새 장면 세 컷');
  process.exit(0);
}
const outDir = path.join(dir, 'out');
fs.mkdirSync(outDir, { recursive: true });
for (const key of Object.keys(LAYOUTS)) {
  if (only && key !== only) continue;
  const px = canvas(NAVY);
  const box = LAYOUTS[key](px);
  const buf = png(px);
  fs.writeFileSync(path.join(outDir, `og-${key}.png`), buf);
  const inSquare = box.x >= 285 && box.x + box.w <= 915;
  console.log(`og-${key}.png  제목 x ${box.x}~${box.x + box.w}, y ${box.y}~${box.y + box.h}${inSquare ? '' : '  (가운데 630 밖으로 나감!)'}`);
  if (!only && key === PICK) {
    fs.writeFileSync(path.join(dir, '..', '..', 'public', 'og-image.png'), buf);
    console.log('public/og-image.png ←', key, (buf.length / 1024).toFixed(0) + 'KB');
  }
}
