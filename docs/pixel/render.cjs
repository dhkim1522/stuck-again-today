// 장면을 PNG로 뽑는다. 그린 결과를 눈으로 확인하는 용도.
// 사용: node docs/pixel/render.cjs <장면이름[+장면이름]> [초=0] [배율=3] [출력파일] [잘라낼 영역 x,y,w,h]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');

const dir = __dirname;
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}

const [nameArg = 'homeNight', tArg = '0', scaleArg = '3', outArg, cropArg] = process.argv.slice(2);
// '기준+새그림'처럼 +로 이으면 나란히 놓은 한 장으로 뽑는다 (기준 그림과 견주어 볼 때)
const names = nameArg.split('+');
const t = parseFloat(tArg), scale = parseInt(scaleArg, 10);
const t0 = Date.now();
const parts = names.map((n) => {
  const sc = globalThis.PXScenes[n];
  if (!sc) { console.error('장면 없음:', n, '/', Object.keys(globalThis.PXScenes)); process.exit(1); }
  let p;
  if (sc.frame) p = sc.frame(t); // 스스로 완성된 그림을 내는 장면 (수채화판)
  else { const S = new globalThis.PX.Surface(sc.w, sc.h); p = S.render(sc.draw(S, t)); }
  return { w: sc.w, h: sc.h, px: p };
});
const ms = Date.now() - t0;
const GAP = 4;
const scene = { w: parts.reduce((a, p) => a + p.w, 0) + GAP * (parts.length - 1), h: Math.max(...parts.map((p) => p.h)) };
const px = new Uint8ClampedArray(scene.w * scene.h * 4).fill(255);
{
  let ox = 0;
  for (const p of parts) {
    for (let y = 0; y < p.h; y++) px.set(p.px.subarray(y * p.w * 4, (y + 1) * p.w * 4), (y * scene.w + ox) * 4);
    ox += p.w + GAP;
  }
}
const name = names.join('+');

let cx = 0, cy = 0, cw = scene.w, ch = scene.h;
if (cropArg) [cx, cy, cw, ch] = cropArg.split(',').map(Number);

function crc32(buf) {
  let c, crc = ~0;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return ~crc >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const OW = cw * scale, OH = ch * scale;
const raw = Buffer.alloc((OW * 3 + 1) * OH);
for (let y = 0; y < OH; y++) {
  const sy = cy + Math.floor(y / scale);
  raw[y * (OW * 3 + 1)] = 0;
  for (let x = 0; x < OW; x++) {
    const i = (sy * scene.w + cx + Math.floor(x / scale)) * 4, o = y * (OW * 3 + 1) + 1 + x * 3;
    raw[o] = px[i]; raw[o + 1] = px[i + 1]; raw[o + 2] = px[i + 2];
  }
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
const out = outArg || path.join(dir, 'out', `${name}-${t}.png`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(`${out}  ${OW}x${OH}  그리기+조명 ${ms}ms`);
