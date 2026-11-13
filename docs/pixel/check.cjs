// 장면이 최소 기준을 넘는지 숫자로 잰다. 눈으로 보는 검토(ART_RULES.md "올리기 전 관문")의 앞 단계.
// 사용: node docs/pixel/check.cjs <장면이름> [장면이름 ...]     하나라도 떨어지면 종료 코드 1
//       node docs/pixel/check.cjs --all                         모든 장면의 수치를 표로 (문턱을 다시 잡을 때)
// 숫자는 "예쁜가"를 재지 못한다. "비어 있는가, 지저분한가, 멈춰 있는가, 느린가"만 걸러 낸다.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = __dirname;
for (const f of ['engine.js', 'glyphs.js', 'kit.js', ...fs.readdirSync(dir).filter((n) => n.startsWith('scene-')).sort()]) {
  vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
}
const PXS = globalThis.PXScenes, PX = globalThis.PX;

// 문턱. 기준 그림을 잰 값(2026-11-13)에서 여유를 두고 잡았다. 바꿀 때는 --all로 다시 재고 이유를 적는다.
//              dayAlley  nightRain | 예전 방식(aOffice, homeNight)
//   색         343       662       | 32, 56     (다시 그린 dayOffice 272, morningSubway 241 / 못 미쳤던 판 178, 109)
//   빈 면 %    11        7         |
//   큰 빈 면 % 5         3         |
//   튀는 칸 %  0.90      0.97      | 9.25, 1.11
//   점무늬 %   0.49      0.05      | 1.07, 6.97
const LIMIT = {
  ms: 15,          // 한 장 그리는 시간 (밀리초) 이하
  colors: 240,     // 쓰인 색의 가짓수 이상 (비슷한 색은 하나로 침). 색이 적으면 겹과 소품이 모자란 것이다.
                   // 처음엔 260. 은빛 차체가 화면의 3분의 1인 morningSubway(250 안팎)가 눈으로는 기준 수준인데 걸려 내렸다.
                   // 220으로 내렸다가 검토 에이전트가 "못 미쳤던 그림(178) 쪽에 너무 가깝다"고 해 240으로 정했다.
                   // 다음에 걸리면 문턱이 아니라 그림을 먼저 의심한다. 이 숫자는 거르는 체일 뿐이고 판정은 검토 에이전트가 한다.
  quiet: 18,       // 볼 것이 없는 칸의 비율 (%) 이하. 화면을 13칸 격자로 나눠, 또렷한 경계가 거의 없는 칸을 센다
  bigQuiet: 8,     // 볼 것이 없는 칸이 가장 크게 뭉친 덩어리 (%) 이하
  speck: 1.5,      // 혼자 튀는 칸의 비율 (%) 이하
  dither: 0.8,     // 바둑판 점무늬의 비율 (%) 이하
  movers: 6,       // 따로 움직이는 덩어리 수 이상 (화면의 4분의 1 넘게 움직이면 그것으로 충족)
};
const VIS = 364;   // 폰 시트에 가려지지 않는 마지막 줄 (장면 배경일 때)

function frame(sc, S, t) { return new Uint8ClampedArray(S.render(sc.draw(S, t))); }
const dist = (p, i, j) => Math.abs(p[i] - p[j]) + Math.abs(p[i + 1] - p[j + 1]) + Math.abs(p[i + 2] - p[j + 2]);

function measure(name) {
  const sc = PXS[name], w = sc.w, h = sc.h, full = h > 300, vh = full ? VIS : h;
  const S = new PX.Surface(w, h);
  frame(sc, S, 0);
  const a = frame(sc, S, 3), b = frame(sc, S, 3);
  let same = true; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { same = false; break; }
  const t0 = Date.now(); for (let i = 0; i < 30; i++) S.render(sc.draw(S, 4 + i / 12)); const ms = (Date.now() - t0) / 30;

  // 색 가짓수 (채널마다 16단계로 뭉쳐서)
  const cs = new Set();
  for (let y = 0; y < vh; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; cs.add((a[i] >> 4) << 8 | (a[i + 1] >> 4) << 4 | (a[i + 2] >> 4)); }

  // 혼자 튀는 칸, 바둑판 점무늬
  let speck = 0, dith = 0, n = 0;
  for (let y = 1; y < vh - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4; n++;
    if (dist(a, i, i - 4) > 70 && dist(a, i, i + 4) > 70 && dist(a, i, i - w * 4) > 70 && dist(a, i, i + w * 4) > 70) speck++;
    const r = i + 4, d = i + w * 4, dr = d + 4;
    if (dist(a, i, dr) < 6 && dist(a, r, d) < 6 && dist(a, i, r) > 18 && dist(a, i, r) < 90) dith++;
  }

  // 볼 것이 없는 칸: 13×13 격자마다 또렷한 경계(이웃과 색 차이 45 이상)가 3% 미만이면 빈 칸
  const G = 13, gw = Math.floor(w / G), gh = Math.floor(vh / G), quiet = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    let e = 0;
    for (let y = gy * G; y < gy * G + G; y++) for (let x = gx * G; x < gx * G + G; x++) { const i = (y * w + x) * 4; if (dist(a, i, i + 4) > 45 || dist(a, i, i + w * 4) > 45) e++; }
    if (e / (G * G) < 0.03) quiet[gy * gw + gx] = 1;
  }
  let q = 0, big = 0; const seen = new Uint8Array(gw * gh);
  for (let s = 0; s < gw * gh; s++) {
    if (!quiet[s]) continue; q++;
    if (seen[s]) continue;
    let size = 0; const st = [s]; seen[s] = 1;
    while (st.length) { const c = st.pop(); size++; const cx = c % gw, cy = (c / gw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue; const k = ny * gw + nx; if (quiet[k] && !seen[k]) { seen[k] = 1; st.push(k); } } }
    if (size > big) big = size;
  }

  // 움직임: 12초 동안 바뀐 칸을 모아 덩어리 수를 센다 (8칸 격자)
  const M = 8, mw = Math.ceil(w / M), mh = Math.ceil(vh / M), moved = new Uint8Array(mw * mh);
  let prev = frame(sc, S, 0), changed = 0; const ch = new Uint8Array(w * vh);
  for (let k = 1; k <= 48; k++) {
    const cur = frame(sc, S, k * 0.25);
    for (let y = 0; y < vh; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if ((cur[i] !== prev[i] || cur[i + 1] !== prev[i + 1] || cur[i + 2] !== prev[i + 2])) { if (!ch[y * w + x]) { ch[y * w + x] = 1; changed++; } moved[((y / M) | 0) * mw + ((x / M) | 0)] = 1; } }
    prev = cur;
  }
  let movers = 0; const ms2 = new Uint8Array(mw * mh);
  for (let s = 0; s < mw * mh; s++) {
    if (!moved[s] || ms2[s]) continue; movers++;
    const st = [s]; ms2[s] = 1;
    while (st.length) { const c = st.pop(), cx = c % mw, cy = (c / mw) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= mw || ny >= mh) continue; const k = ny * mw + nx; if (moved[k] && !ms2[k]) { ms2[k] = 1; st.push(k); } } }
  }
  const movedPct = changed / (w * vh) * 100;

  return { name, full, same, ms, colors: cs.size, speck: speck / n * 100, dither: dith / n * 100, quiet: q / (gw * gh) * 100, bigQuiet: big / (gw * gh) * 100, movers, movedPct };
}

function judge(m) {
  const f = [];
  if (!m.same) f.push('같은 시각인데 그림이 다르다');
  if (m.ms > LIMIT.ms) f.push(`느리다: 한 장 ${m.ms.toFixed(1)}ms (${LIMIT.ms} 이하)`);
  if (m.dither > LIMIT.dither) f.push(`점무늬가 많다: ${m.dither.toFixed(2)}% (${LIMIT.dither} 이하)`);
  if (m.speck > LIMIT.speck) f.push(`혼자 튀는 칸이 많다: ${m.speck.toFixed(2)}% (${LIMIT.speck} 이하)`);
  if (m.movers < LIMIT.movers && m.movedPct < 25) f.push(`움직임이 적다: ${m.movers}곳 (${LIMIT.movers} 이상)`);
  if (m.full) {
    if (m.quiet > LIMIT.quiet) f.push(`볼 것이 없는 면이 넓다: ${m.quiet.toFixed(0)}% (${LIMIT.quiet} 이하)`);
    if (m.bigQuiet > LIMIT.bigQuiet) f.push(`빈 면이 크게 뭉쳐 있다: ${m.bigQuiet.toFixed(0)}% (${LIMIT.bigQuiet} 이하)`);
    if (m.colors < LIMIT.colors) f.push(`색이 단조롭다: ${m.colors}가지 (${LIMIT.colors} 이상)`);
  }
  return f;
}

const args = process.argv.slice(2);
const names = args[0] === '--all' ? Object.keys(PXS) : args;
if (!names.length) { console.error('장면 이름을 주세요. 있는 장면:', Object.keys(PXS).join(', ')); process.exit(2); }
let bad = 0;
console.log('장면                 ms   색   빈면%  큰빈면%  튀는칸%  점무늬%  움직임  바뀐면%');
for (const nm of names) {
  if (!PXS[nm] || !PXS[nm].draw) { console.log(nm.padEnd(18), '(건너뜀)'); continue; }
  const m = measure(nm), f = judge(m);
  console.log(nm.padEnd(18), m.ms.toFixed(1).padStart(5), String(m.colors).padStart(5), m.quiet.toFixed(0).padStart(6), m.bigQuiet.toFixed(0).padStart(7), m.speck.toFixed(2).padStart(8), m.dither.toFixed(2).padStart(8), String(m.movers).padStart(6), m.movedPct.toFixed(0).padStart(7), args[0] === '--all' ? '' : f.length ? ' 불합격' : ' 합격');
  if (args[0] !== '--all') { for (const s of f) console.log('   -', s); if (f.length) bad++; }
}
process.exit(bad ? 1 : 0);
