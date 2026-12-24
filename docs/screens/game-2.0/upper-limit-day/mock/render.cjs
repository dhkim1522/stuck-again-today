// 상한가 날 퇴근길 구도 시안 두 장을 390×844 PNG로 뽑는다(제품 원화와 같은 크기).
//   node docs/screens/game-2.0/upper-limit-day/mock/render.cjs
// 시안 코드는 일부러 docs/pixel 밖에 둔다. src/ui/pixel.ts가 docs/pixel의 scene-*.js를 모두 게임에 싣기 때문이다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');

const pixel = path.resolve(__dirname, '../../../../pixel');
for (const f of ['engine.js', 'glyphs.js', 'kit.js']) vm.runInThisContext(fs.readFileSync(path.join(pixel, f), 'utf8'), { filename: f });
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'upper-limit-mock.js'), 'utf8'), { filename: 'upper-limit-mock.js' });

function crc32(buf) {
  let crc = ~0;
  for (let n = 0; n < buf.length; n++) {
    let c = (crc ^ buf[n]) & 0xff;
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
function png(px, w, h, scale) {
  const OW = w * scale, OH = h * scale, raw = Buffer.alloc((OW * 3 + 1) * OH);
  for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
    const i = (Math.floor(y / scale) * w + Math.floor(x / scale)) * 4, o = y * (OW * 3 + 1) + 1 + x * 3;
    raw[o] = px[i]; raw[o + 1] = px[i + 1]; raw[o + 2] = px[i + 2];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

for (const [name, file] of [['upperLimitMock1', 'option-1.png'], ['upperLimitMock2', 'option-2.png']]) {
  const scene = globalThis.PXScenes[name];
  const S = new globalThis.PX.Surface(scene.w, scene.h);
  fs.writeFileSync(path.join(__dirname, file), png(S.render(scene.draw(S, 0)), scene.w, scene.h, 2));
  console.log(path.join(__dirname, file));
}
