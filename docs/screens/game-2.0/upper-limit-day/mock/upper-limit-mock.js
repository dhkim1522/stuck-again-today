// 시안: 상한가 날 퇴근길 구도 두 안. 195×422 도트, 1인칭, 폰·술·노출 없음.
// 제품에 넣는 그림이 아니다. 고른 안은 ImageGen 원화로 다시 만든다(같은 폴더의 image-prompt.md).
//   1안 upperLimitMock1 「만세」: 골목에서 올려다본 밤하늘. 두 주먹을 치켜들고 그 사이에 보름달.
//   2안 upperLimitMock2 「치킨 봉지」: 눈높이 골목. 방금 산 치킨 봉지를 눈앞에 들어 올렸다.
// 그리는 방식: 벽은 소실점에서 잰 깊이·높이로 칠해 원근을 맞추고, 빛은 계단으로 끊어 직접 고른 색으로 얹는다.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2 } = PX;
  const { clamp } = K;
  const W = 195, H = 422;
  const FLAT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  const SKIN = K.fp.SKIN_NIGHT;
  const HOOD = { c: ['#cf6a24', '#9a481c', '#5a2a18'], hi: '#f39a48', cuff: ['#5a2a18', '#a04e1e'] };

  const mix = (a, b, u) => { a = PX.rgb(a); b = PX.rgb(b); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const step = (u, n) => Math.round(clamp(u, 0, 1) * n) / n;   // 빛을 n단으로 끊는다

  function sky(S, bands, y0, y1) {
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      const f = (y - y0) / (y1 - y0) * bands.length + Math.sin(x / 21 + y / 37) * 0.22 + ((x + y) & 1 ? 0.07 : -0.07);
      S.px(x, y, bands[clamp(Math.floor(f), 0, bands.length - 1)]);
    }
  }
  function glow(S, cx, cy, rings, c) {
    for (const [r, a] of rings) { S.A = a; S.disc(cx, cy, r, c); }
    S.A = 1;
  }
  function stars(S, n, yMax, seed, skip) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(hash(i * 3 + seed) * W), y = Math.floor(hash(i * 7 + seed + 5) * yMax), b = hash(i * 13 + seed + 9);
      if (skip && skip(x, y)) continue;
      S.px(x, y, b > 0.8 ? '#ffffff' : b > 0.45 ? '#c8d2ff' : '#7c88c8');
      if (b > 0.93) { S.px(x - 1, y, '#aab6f0'); S.px(x + 1, y, '#aab6f0'); S.px(x, y - 1, '#aab6f0'); S.px(x, y + 1, '#aab6f0'); }
    }
  }
  function spark(S, x, y, r, c) {
    S.px(x, y, '#ffffff');
    for (let k = 1; k <= r; k++) { S.px(x - k, y, c); S.px(x + k, y, c); S.px(x, y - k, c); S.px(x, y + k, c); }
  }
  // 밤구름: 달빛 받는 위쪽 가장자리만 밝다
  function cloud(S, cx, cy, blobs, ramp) {
    for (const [dx, dy, r] of blobs) S.disc(cx + dx, cy + dy - 1, r, ramp[2]);
    for (const [dx, dy, r] of blobs) S.disc(cx + dx, cy + dy, r, ramp[1]);
    for (const [dx, dy, r] of blobs) S.disc(cx + dx + 1, cy + dy + 2, r - 1.5, ramp[0]);
  }

  // 골목 옆벽: 소실점 (vx, vy)에서 가로로 떨어진 칸 수 s로 깊이 z = 1000 / s, 눈높이 위 높이 h = (vy - y) / s를 잰다.
  // paint(z, h, x, y, s)가 색을 주면 칠하고, 없으면 하늘이 비친다.
  function wall(S, side, vx, vy, paint) {
    for (let x = 0; x < W; x++) {
      const s = (vx - x) * -side;
      if (s < 1.5) continue;
      const z = 1000 / s;
      for (let y = 0; y < H; y++) {
        const c = paint(z, (vy - y) / s, x, y, s);
        if (c) S.px(x, y, c);
      }
    }
  }
  // 건물 한 채: { z0, z1, roof, eave, base, line, cap, rim, dh, win: [[z0, z1, h0, h1, 종류]] }
  function facade(list, z, h, x, y, s) {
    const b = list.find((it) => z >= it.z0 && z < it.z1);
    if (!b || h > b.roof + b.eave) return null;
    if (h > b.roof) return h > b.roof + b.eave - 1.3 / s ? b.rim : b.cap;
    if (h < (b.floor == null ? -9 : b.floor)) return null;
    for (const w of b.win || []) {
      if (z < w[0] || z >= w[1] || h < w[2] || h >= w[3]) continue;
      const tz = 1.3 * z / s, th = 1.3 / s;
      if (z - w[0] < tz || w[1] - z < tz || h - w[2] < th || w[3] - h < th) return b.frame || '#1c1a36';
      if (w[4] === 'dark') return (h - w[2]) / (w[3] - w[2]) > 0.55 ? '#2f3a72' : '#232a58';
      const uz = (z - w[0]) / (w[1] - w[0]), uh = (h - w[2]) / (w[3] - w[2]);
      if (Math.abs(uz - 0.5) < 0.6 * tz / (w[1] - w[0])) return '#8a5a38';          // 가운데 창살
      if (w[4] === 'shop') {                                                          // 가게 안: 선반과 물건
        const row = Math.floor(uh * 5), fr = uh * 5 - row;
        if (fr < 0.16) return '#b8742e';
        if (fr < 0.72) { const k = hash2(Math.floor(z / 0.55), row * 7); return k < 0.25 ? '#e8563e' : k < 0.5 ? '#f2e2a0' : k < 0.7 ? '#58a4c8' : k < 0.85 ? '#7cc070' : '#fff6d8'; }
        return '#ffd98a';
      }
      if (uz < 0.3 && uh > 0.15) return '#ffe9b0';                                    // 커튼
      return uh > 0.7 ? '#ffb84e' : '#ffd070';
    }
    if (z - b.z0 < 1.2 * z / s) return b.line;                                        // 건물 모서리
    const rowPx = b.dh * s;
    if (rowPx >= 3) { const fr = h / b.dh - Math.floor(h / b.dh); if (fr < 1 / rowPx) return b.line; }
    return b.base;
  }

  // 팔: 화면 아래(가까운 쪽, 굵다)에서 손목(가늘다)으로. light: 빛 받는 쪽(+1 = 진행 방향의 오른쪽)
  function arm(S, x0, y0, r0, x1, y1, r1, light) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), ux = (x1 - x0) / n, uy = (y1 - y0) / n, nx = -uy * light, ny = ux * light;
    const at = (i) => [x0 + ux * i, y0 + uy * i, r0 + (r1 - r0) * i / n];
    for (let i = 0; i <= n; i++) { const [x, y, r] = at(i); S.disc(x, y + 1, r + 1.5, HOOD.c[2]); }
    for (let i = 0; i <= n; i++) { const [x, y, r] = at(i); S.disc(x, y, r, HOOD.c[0]); }
    for (let i = 0; i <= n; i++) { const [x, y, r] = at(i); S.disc(x - nx * r * 0.56, y - ny * r * 0.56, r * 0.4, HOOD.c[1]); }
    for (let i = 0; i <= n; i++) { const [x, y, r] = at(i); S.disc(x + nx * (r - 1.6), y + ny * (r - 1.6), 1, HOOD.hi); }
    for (let d = 14; d < n - 12; d += 19) {                                           // 주름
      const [x, y, r] = at(d);
      S.line(x - nx * r * 0.9, y - ny * r * 0.9, x + nx * r * 0.15 + ux * 6, y + ny * r * 0.15 + uy * 6, HOOD.c[1]);
    }
    for (let i = n - 7; i <= n; i++) { const [x, y, r] = at(i); S.disc(x, y, r + 1, HOOD.cuff[0]); }   // 소맷단
    for (let i = n - 6; i <= n - 1; i++) { const [x, y, r] = at(i); S.disc(x, y, r - 1, HOOD.cuff[1]); }
  }
  // 불끈 쥔 주먹: 둥근 덩어리 하나와 앞을 가로지르는 엄지 (손가락을 나누지 않는다). m = -1이면 좌우를 뒤집는다
  function fist(S, fx, fy, k, m, sd) {
    K.mitt(S, SKIN, [
      { s: [['e', fx, fy, 20 * k, 16 * k, -0.16 * m], ['c', fx + 3 * k * m, fy + 6 * k, fx + 6 * k * m, fy + 20 * k, 15 * k, 12 * k]] },
      { s: [['c', fx - 13 * k * m, fy + 8 * k, fx + 4 * k * m, fy + 4 * k, 6 * k, 4.5 * k]] },
    ], { sk: 3, hi: true, sd });
  }
  function tag(S) {                                                                   // 「시안」 표시
    S.box(4, 52, 23, 11, '#10142e'); S.frame(4, 52, 23, 11, '#f4c84a'); K.text(S, 7, 54, '시안', '#f4c84a', 's');
  }

  // ═════════ 1안 「만세」 ═════════
  function draw1(S) {
    S.clear(); S.L = 0;
    const VX = 99, VY = 356, MX = 97, MY = 132;
    sky(S, ['#090d2c', '#0c1236', '#101842', '#151f50', '#1b285e', '#22316c', '#2a3b7a', '#344586', '#414f90', '#52579a', '#66609e', '#7d68a0'], 0, 350);
    stars(S, 150, 300, 11, (x, y) => Math.hypot(x - MX, y - MY) < 34);
    // 별똥별
    for (let i = 0; i < 13; i++) { S.A = 1 - i / 14; S.px(60 - i * 2, 74 - i, i < 3 ? '#ffffff' : '#b8c6ff'); if (i < 5) S.px(60 - i * 2, 75 - i, '#dfe6ff'); }
    S.A = 1;
    // 보름달: 이 그림에서 가장 밝은 곳
    glow(S, MX, MY, [[58, 0.05], [44, 0.07], [33, 0.1], [26, 0.16]], '#b9c8ff');
    S.disc(MX, MY, 21, '#f1e7b2'); S.disc(MX - 1, MY - 1, 19.4, '#fff6cf'); S.disc(MX - 4, MY - 5, 12, '#fffbe6');
    for (const [dx, dy, r] of [[7, 6, 4], [-8, 8, 3], [10, -7, 2.6], [-2, -11, 2], [1, 12, 2.2]]) { S.disc(MX + dx, MY + dy, r, '#e6d79c'); S.disc(MX + dx - 0.6, MY + dy - 0.6, r - 1.1, '#efe2ad'); }
    cloud(S, 128, 170, [[-16, 2, 6], [-7, -2, 8], [4, 0, 7], [14, 3, 5]], ['#2c3878', '#46549a', '#aab8ee']);
    cloud(S, 60, 96, [[-11, 2, 4], [-3, -1, 6], [7, 1, 5]], ['#222e6a', '#38468a', '#8c9cdc']);
    cloud(S, 104, 228, [[-20, 3, 5], [-10, 0, 7], [2, -1, 8], [14, 2, 6], [24, 4, 4]], ['#3a4486', '#5560a6', '#a8b2e8']);
    // 골목 끝: 먼 아파트와 그 불빛
    for (const [x, y, w] of [[78, 300, 12], [91, 288, 10], [102, 296, 13], [116, 306, 9]]) {
      S.rect(x, y, w, 60, '#232a5a'); S.hline(x, y, w, '#4a5698');
      for (let wy = y + 3; wy < 352; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) if (hash2(wx * 3 + x, wy) < 0.42) S.px(wx, wy, hash2(wx, wy * 5) < 0.7 ? '#ffd27a' : '#fff0c0');
    }
    S.rect(0, VY, W, H - VY, '#1a1e44');                                              // 길바닥
    // 가로등 불빛이 벽에 번진다 (오른쪽 가로등)
    const LX = 158, LY = 124;
    const lamp = (c, x, y, k) => { const u = step(Math.pow(clamp(1 - Math.hypot(x - LX, (y - LY) * 0.8) / 74, 0, 1), 1.5) * k, 4); return u ? mix(c, '#f0a25a', u) : c; };
    const left = [
      { z0: 0, z1: 21, roof: 2.86, eave: 0.16, floor: -0.3, base: '#2b2c56', line: '#222349', cap: '#3d3f72', rim: '#8e9ad8', dh: 0.045,
        win: [[11.2, 14.6, 1.95, 2.55, 'lit'], [15.6, 19.2, 1.95, 2.55, 'dark'], [11.2, 14.6, 0.9, 1.5, 'dark'], [15.6, 19.2, 0.9, 1.5, 'lit']] },
      { z0: 21, z1: 52, roof: 3.5, eave: 0.16, floor: -0.3, base: '#262a54', line: '#1e2148', cap: '#363a6c', rim: '#7a88cc', dh: 0.5,
        win: [[24, 28, 2.3, 3, 'lit'], [31, 35, 2.3, 3, 'dark'], [38, 42, 2.3, 3, 'lit'], [45, 49, 2.3, 3, 'dark'], [24, 28, 1.1, 1.8, 'dark'], [31, 35, 1.1, 1.8, 'lit'], [38, 42, 1.1, 1.8, 'dark'], [45, 49, 1.1, 1.8, 'lit']] },
      { z0: 52, z1: 110, roof: 2.6, eave: 0.16, floor: -0.3, base: '#232856', line: '#1e2148', cap: '#343a70', rim: '#6c7cc4', dh: 2,
        win: [[60, 72, 1.5, 2.2, 'lit'], [84, 100, 1.5, 2.2, 'dark'], [60, 72, 0.4, 1.1, 'dark'], [84, 100, 0.4, 1.1, 'lit']] },
      { z0: 110, z1: 400, roof: 3.2, eave: 0.16, floor: -0.3, base: '#212654', line: '#1e2148', cap: '#323870', rim: '#6474bc', dh: 2, win: [[120, 150, 2, 2.8, 'lit'], [170, 220, 0.8, 1.6, 'lit']] },
    ];
    const right = [
      { z0: 0, z1: 27, roof: 2.15, eave: 0.2, floor: -0.3, base: '#33305a', line: '#28264c', cap: '#4a4478', rim: '#9aa2dc', dh: 0.045,
        win: [[12.5, 16.5, 1.2, 1.8, 'lit'], [19, 24, 1.2, 1.8, 'dark']] },
      { z0: 27, z1: 76, roof: 3.1, eave: 0.16, floor: -0.3, base: '#2a2c58', line: '#20224a', cap: '#3c4074', rim: '#808cd0', dh: 0.5,
        win: [[31, 37, 2, 2.7, 'dark'], [42, 49, 2, 2.7, 'lit'], [55, 64, 2, 2.7, 'dark'], [31, 37, 0.9, 1.6, 'lit'], [42, 49, 0.9, 1.6, 'dark'], [55, 64, 0.9, 1.6, 'lit']] },
      { z0: 76, z1: 400, roof: 2.4, eave: 0.16, floor: -0.3, base: '#252a58', line: '#1e2148', cap: '#363c70', rim: '#6c7cc4', dh: 2, win: [[90, 110, 1.3, 2, 'lit'], [130, 170, 0.8, 1.6, 'lit']] },
    ];
    wall(S, -1, VX, VY, (z, h, x, y, s) => { const c = facade(left, z, h, x, y, s); return c && lamp(c, x, y, 0.35); });
    wall(S, 1, VX, VY, (z, h, x, y, s) => { const c = facade(right, z, h, x, y, s); return c && lamp(c, x, y, 0.75); });
    S.rect(96, 340, 6, 16, '#232a5a'); for (let y = 342; y < 356; y += 3) S.px(97 + (y % 2) * 2, y, '#ffd27a');   // 골목 끝
    // 전봇대와 전깃줄, 가로등 (달에서 떨어뜨려 오른쪽에 둔다)
    K.wire(S, 171, 64, -4, 34, 7, '#141833'); K.wire(S, 171, 72, -4, 58, 8, '#141833'); K.wire(S, 175, 64, 199, 58, 2, '#141833'); K.wire(S, 175, 72, 199, 68, 2, '#141833');
    S.rect(170, 44, 5, 380, '#1c1e3e'); S.vline(170, 44, 380, '#3a3e6c'); S.rect(159, 62, 27, 3, '#1c1e3e'); S.hline(159, 62, 27, '#3a3e6c');
    S.rect(162, 58, 2, 4, '#565a86'); S.rect(181, 58, 2, 4, '#565a86'); S.rect(175, 82, 8, 13, '#262a50'); S.vline(175, 82, 13, '#4a4e80');
    S.line(170, 118, 160, 114, '#1c1e3e'); S.line(170, 119, 160, 115, '#3a3e6c');
    glow(S, LX, LY, [[28, 0.07], [20, 0.1], [12, 0.18]], '#ffb65c');
    S.rect(151, 114, 15, 4, '#26284c'); S.hline(151, 114, 15, '#4c5080'); S.rect(153, 118, 11, 5, '#ffe9a8'); S.rect(155, 119, 7, 3, '#fffbe2'); S.hline(154, 123, 9, '#ffc866');
    // 두 팔: 화면 아래 구석에서 달을 향해
    arm(S, 4, 440, 32, 52, 254, 16, 1);
    arm(S, 192, 440, 32, 147, 264, 16, -1);
    fist(S, 55, 220, 1.08, 1, [-1, 1.2]);
    fist(S, 144, 230, 1.08, -1, [1, 1.2]);
    // 주먹 위로 튀는 선과 반짝임
    for (const [fx, fy] of [[55, 218], [144, 228]]) {
      S.line(fx - 23, fy - 22, fx - 30, fy - 33, '#fcd58e'); S.line(fx, fy - 27, fx, fy - 40, '#fcd58e'); S.line(fx + 23, fy - 22, fx + 30, fy - 33, '#fcd58e');
    }
    for (const [x, y, r] of [[30, 176, 2], [84, 188, 1], [168, 190, 2], [112, 250, 1], [76, 262, 2], [124, 96, 1], [42, 128, 1]]) spark(S, x, y, r, '#fcd58e');
    tag(S);
    return FLAT;
  }

  // ═════════ 2안 「치킨 봉지」 ═════════
  function draw2(S) {
    S.clear(); S.L = 0;
    const VX = 96, VY = 222, G = 1.12;   // G: 눈높이(벽 밑동이 눈높이 아래로 내려간 정도)
    sky(S, ['#0b0f30', '#0e143a', '#121a46', '#172154', '#1d2a62', '#243470', '#2d3e7e', '#39488a', '#485294', '#5a5a9c', '#6e629e'], 0, 226);
    stars(S, 80, 180, 31, (x, y) => Math.hypot(x - 84, y - 74) < 16);
    // 초승달
    glow(S, 84, 74, [[24, 0.06], [15, 0.1]], '#b9c8ff');
    S.disc(84, 74, 9, '#fff6cf'); S.disc(88.5, 70.5, 8.2, '#162050');
    cloud(S, 104, 128, [[-18, 3, 5], [-9, 0, 7], [2, -1, 8], [13, 2, 6], [22, 4, 4]], ['#283270', '#3e4a90', '#8e9cd8']);
    // 골목 끝의 아파트
    for (const [x, y, w] of [[66, 168, 14], [82, 154, 12], [96, 162, 15], [113, 174, 11]]) {
      S.rect(x, y, w, 60, '#222856'); S.hline(x, y, w, '#46528e');
      for (let wy = y + 3; wy < 216; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 3) if (hash2(wx * 3 + x, wy) < 0.45) S.px(wx, wy, hash2(wx, wy * 5) < 0.7 ? '#ffd27a' : '#fff0c0');
    }
    S.rect(60, 206, 76, 20, '#1a2046');
    for (let i = 0; i < 26; i++) S.disc(62 + hash(i * 5 + 2) * 70, 207 + hash(i * 9 + 4) * 5, 2.5 + hash(i * 3) * 2.5, i % 3 ? '#1c3040' : '#254438');   // 골목 끝 나무
    // 길: 보도(왼쪽)와 아스팔트. 가게 불빛과 가로등 빛이 계단으로 번진다
    const PXL = 132, PYL = 292;          // 가로등 아래
    for (let y = VY + 1; y < H; y++) for (let x = 0; x < W; x++) {
      const d = y - VY, X = (x - VX) / d;
      let c = X < -0.6 ? '#3a3c5e' : '#2a2c4c';
      if (X >= -0.6 && hash2(x * 5, y * 3) < 0.06) c = '#33365a';
      if (X < -0.6 && ((Math.floor(240 / d) & 1) ? hash2(x, y) < 0.03 : false)) c = '#46486a';
      if (Math.abs(X + 0.6) < 1.1 / d + 0.012) c = '#c89a3a';                         // 보도 턱의 노란 줄
      const shop = step(clamp(1 - (X + 0.9) / 1.15, 0, 1) * clamp((d - 22) / 60, 0, 1), 4) * 0.5;
      const pool = step(clamp(1 - Math.hypot((x - PXL) / 44, (y - PYL) / 15), 0, 1), 3) * 0.42;
      const u = Math.max(shop, pool);
      S.px(x, y, u ? mix(c, shop > pool ? '#ffb45e' : '#f0a868', u) : c);
    }
    const LX = 132, LY = 104;
    const lamp = (c, x, y, k) => { const u = step(Math.pow(clamp(1 - Math.hypot(x - LX, (y - LY) * 0.75) / 78, 0, 1), 1.4) * k, 4); return u ? mix(c, '#f0a25a', u) : c; };
    // 왼쪽: 치킨집(가까운 가게)과 그 뒤의 건물들
    const left = [
      { z0: 0, z1: 20, roof: 1.72, eave: 0.1, floor: -G, base: '#8a4a40', line: '#6c3838', cap: '#5a4468', rim: '#b0a0cc', dh: 0.034, frame: '#3a2630',
        win: [[1, 19.2, -0.95, 0.5, 'shop'], [11.5, 14.5, 0.95, 1.45, 'lit'], [15.8, 18.8, 0.95, 1.45, 'dark']] },
      { z0: 20, z1: 48, roof: 2.6, eave: 0.12, floor: -G, base: '#34325c', line: '#28284e', cap: '#444678', rim: '#8a94d4', dh: 0.3,
        win: [[23, 28, 1.5, 2.1, 'lit'], [32, 37, 1.5, 2.1, 'dark'], [40, 45, 1.5, 2.1, 'lit'], [23, 28, 0.4, 1, 'dark'], [32, 37, 0.4, 1, 'lit'], [24, 30, -0.9, -0.1, 'lit']] },
      { z0: 48, z1: 400, roof: 2.1, eave: 0.1, floor: -G, base: '#2a2c58', line: '#22244c', cap: '#3a3e72', rim: '#7482c8', dh: 2, win: [[58, 70, 0.8, 1.5, 'lit'], [90, 120, 0.2, 1.1, 'lit']] },
    ];
    wall(S, -1, VX, VY, (z, h, x, y, s) => { const c = facade(left, z, h, x, y, s); return c && (z < 20 && h < 0.5 ? c : lamp(c, x, y, 0.3)); });
    // 오른쪽: 담과 담 너머의 집
    S.poly([[150, 120], [176, 96], [195, 104], [195, 190], [150, 190]], '#2c2c58');
    S.line(150, 120, 176, 96, '#8a94d4'); S.line(176, 96, 195, 104, '#6a74b8'); S.poly([[146, 122], [176, 94], [176, 99], [150, 124]], '#444678');
    S.rect(168, 132, 17, 20, '#3a2630'); S.rect(170, 134, 13, 16, '#ffd070'); S.vline(176, 134, 16, '#8a5a38'); S.rect(170, 134, 4, 16, '#ffe9b0');
    const rightWall = [
      { z0: 0, z1: 400, roof: 0.4, eave: 0.07, floor: -G, base: '#4c4c6c', line: '#3a3a5a', cap: '#33345a', rim: '#8e92c0', dh: 0.11 },
    ];
    wall(S, 1, VX, VY, (z, h, x, y, s) => {
      let c = facade(rightWall, z, h, x, y, s);
      if (c && h < 0.4 && s * 0.11 >= 3 && c !== '#3a3a5a') { const row = Math.floor(h / 0.11), zz = z * 2.2 + (row & 1 ? 0.5 : 0); if (zz - Math.floor(zz) < 2.2 * 1.1 * z / s) c = '#3a3a5a'; }   // 블록 줄눈
      return c && lamp(c, x, y, 0.8);
    });
    // 차양(초록·크림 줄무늬)과 돌출 간판
    for (let x = 0; x <= 62; x++) {
      const top = x <= 46 ? 222 - 0.62 * (VX - x) : 191 + (x - 46) * 0.8, bot = 186 + x * 0.29;
      const stripe = Math.floor(1000 / (112 - x) / 1.5) & 1;
      for (let y = Math.round(top); y < bot; y++) S.px(x, y, stripe ? '#2f8a62' : '#f1e6c4');
      for (let y = Math.round(bot); y < bot + 5 + (x % 6 < 3 ? 1 : 0); y++) S.px(x, y, stripe ? '#1f684a' : '#d2c49c');
      S.px(x, Math.round(top), stripe ? '#49a87c' : '#fff8e0');
    }
    glow(S, 52, 138, [[26, 0.07], [18, 0.1]], '#ffb040');
    S.rect(46, 122, 3, 2, '#22243e'); S.rect(46, 152, 3, 2, '#22243e');
    S.box(48, 114, 17, 46, '#7a2a20'); S.box(49, 115, 15, 44, '#ffcb45'); S.rect(50, 116, 13, 2, '#fff2b0'); S.rect(50, 156, 13, 2, '#e8a630');
    K.text(S, 51, 121, '치킨', '#c8301e', 'b', { vertical: true });
    S.disc(56.5, 150, 3, '#c8301e'); S.px(56, 149, '#ffcb45');
    // 전봇대와 가로등, 전깃줄
    K.wire(S, 148, 50, 64, 60, 8, '#141833'); K.wire(S, 148, 58, 20, 30, 10, '#141833'); K.wire(S, 152, 50, 199, 70, 3, '#141833');
    S.rect(148, 34, 5, 258, '#1e2040'); S.vline(148, 34, 258, '#40446e'); S.rect(139, 48, 23, 3, '#1e2040'); S.hline(139, 48, 23, '#40446e');
    S.ellipse(150.5, 292, 5, 1.6, '#16182e');
    S.line(148, 98, 136, 95, '#1e2040'); S.line(148, 99, 136, 96, '#40446e');
    glow(S, LX, LY, [[34, 0.06], [24, 0.09], [15, 0.16]], '#ffb65c');
    S.rect(125, 94, 15, 4, '#26284c'); S.hline(125, 94, 15, '#4c5080'); S.rect(127, 98, 11, 5, '#ffe9a8'); S.rect(129, 99, 7, 3, '#fffbe2'); S.hline(128, 103, 9, '#ffc866');
    // ── 눈앞: 들어 올린 치킨 봉지 ──
    // 김이 봉지 입구에서 피어오른다
    for (const [x0, ph] of [[100, 0], [114, 1.6], [127, 3.1]]) for (let i = 0; i < 40; i++) {
      S.A = 0.34 * (1 - i / 40);
      const x = x0 + Math.sin(i / 5.5 + ph) * 3.2;
      S.rect(x, 258 - i, 3, 1, '#fff6e6'); S.px(x + 1, 257 - i, '#ffffff');
    }
    S.A = 1;
    arm(S, 214, 380, 30, 146, 256, 15, 1);
    // 손잡이 두 가닥이 주먹으로 모인다
    for (const [x0, y0, x1, y1] of [[92, 266, 118, 246], [148, 262, 132, 246]]) for (const o of [0, 1, 2]) S.line(x0 + o, y0, x1 + o, y1, o === 1 ? '#f4f6fb' : '#a4abc6');
    // 봉지 몸통(비닐): 위는 모이고 아래는 불룩하다
    const bag = [[90, 264], [118, 256], [150, 260], [160, 300], [154, 348], [120, 353], [84, 349], [78, 302]];
    S.poly(bag.map(([x, y]) => [x + (x < 120 ? -1.5 : 1.5), y + (y > 300 ? 1.5 : -1.5)]), '#8a90b0');
    S.poly(bag, '#e6e9f3');
    S.poly([[90, 264], [118, 256], [150, 260], [146, 272], [118, 268], [94, 274]], '#f6f7fb');   // 입구 쪽 주름진 띠
    S.poly([[150, 268], [160, 300], [154, 348], [142, 350], [146, 300]], '#c4c9dc');             // 빛 반대쪽 그늘
    // 봉지 속 상자가 비친다: 빨간 상자, 노란 띠, 「치킨」
    S.A = 0.9; S.box(92, 284, 52, 58, '#cf3f2b'); S.rect(92, 300, 52, 22, '#ffcb45'); S.A = 1;
    S.hline(93, 284, 50, '#ef6a4c'); S.hline(92, 299, 52, '#a02c20'); S.hline(92, 322, 52, '#a02c20'); S.vline(143, 285, 56, '#a02c20');
    K.text(S, 118 - Math.floor(K.textW('치킨', 'b') / 2), 305, '치킨', '#b02a1a', 'b');
    spark(S, 100, 291, 1, '#fff2b0'); spark(S, 136, 333, 1, '#ffd8a0');
    // 비닐의 주름과 비친 빛
    S.line(96, 272, 86, 300, '#c4c9dc'); S.line(140, 268, 152, 296, '#c4c9dc'); S.line(112, 268, 108, 282, '#c4c9dc'); S.line(128, 268, 132, 282, '#c4c9dc');
    S.A = 0.4; for (let i = 0; i < 46; i++) { S.rect(84 + i * 0.16, 296 + i, 3, 1, '#ffffff'); if (i < 30) S.rect(100 + i * 0.1, 276 + i, 2, 1, '#ffffff'); } S.A = 1;
    S.A = 0.3; S.poly([[84, 340], [120, 345], [154, 340], [154, 348], [120, 353], [84, 349]], '#8a90b0'); S.A = 1;
    // 손: 손잡이를 쥔 주먹
    K.mitt(S, SKIN, [
      { s: [['e', 126, 242, 15, 12, -0.25], ['c', 132, 246, 142, 254, 12, 11]] },
      { s: [['c', 113, 243, 128, 236, 5, 4]] },
    ], { sk: 3, hi: true, sd: [1, 1.2] });
    // 반짝임
    for (const [x, y, r] of [[72, 250, 2], [166, 236, 2], [70, 322, 1], [172, 318, 1], [118, 214, 1]]) spark(S, x, y, r, '#fcd58e');
    tag(S);
    return FLAT;
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.upperLimitMock1 = { w: W, h: H, draw: draw1 };
  root.PXScenes.upperLimitMock2 = { w: W, h: H, draw: draw2 };
})(typeof window !== 'undefined' ? window : globalThis);
