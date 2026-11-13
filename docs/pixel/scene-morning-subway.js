// 장면: 아침 출근길 지하철, 강을 건너는 중 (08시대). 195×422 도트. "풍부한 도트" 기준.
// 구도: 철교를 건너는 전철을 밖에서 나란히 따라가며 본다. 전철은 화면에 멈춰 있고 세상이 뒤로 흐른다.
//       (객실 안을 정면으로 그리면 실제 비율로는 화면의 4분의 1 높이밖에 차지하지 못해 위아래가 빈다. 그래서 밖에서 잡았다.)
// 읽혀야 하는 것: 창 안에 빽빽한 출근길 사람들. 다들 폰을 보고, 주황 겉옷의 주인공도 서서 폰을 본다. 밖은 눈부신 아침.
// 빛: 왼쪽 낮은 해. 구름과 건물 가장자리가 따뜻하게 물들고, 강에 해가 길게 반짝인다.
// 겹: 하늘 → 구름 → 먼 산 → 강 건너 도시 → 먼 다리와 먼 강물 → 전차선과 전주 → 전철(지붕·차체·창 안의 사람들) → 철교와 교각 → 가까운 강물과 비친 모습.
// 비율: 선 사람 69칸. 레일 위 47칸에 객실 바닥, 창은 바닥 위 37~77칸.
// 움직임: 흐르는 도시·다리·전주·교각·철교 살, 강물 반짝임과 물에 비친 전철, 바퀴, 집전 불꽃, 갈매기, 창 안의 사람들(주인공, 손잡이, 입김), 행선 안내판.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const { clamp } = K;
  const W = 195, H = 422;
  const HZ = 112;          // 먼 강물과 도시가 만나는 줄
  const RY = 276;          // 레일 윗면
  const FY = RY - 47;      // 객실 바닥
  const WT = FY - 77, WB = FY - 37;   // 창의 위아래
  const BT = 136, BB = FY + 7;        // 차체 옆면의 위아래
  const WL = 302;          // 철교 거더의 아랫줄
  const PB = WL + 46;      // 교각 밑동
  const SUN = [38, 86];    // 해가 도시 위로 막 올라왔다
  const WINS = [[70, 64], [148, 56]];  // 창 (x, w). 가운데 창이 주인공의 액자다
  const DOOR = [4, 52];               // 문 (x, w)

  // ───────── 뒤: 하늘, 도시, 먼 강물, 전차선 ─────────
  const SKYK = [[0, '#3f82d2'], [0.45, '#8cbcea'], [0.8, '#f4d6bc'], [1, '#fdeccb']];
  const WARM = ['#fffaf0', '#fdeedc', '#f6d6c4', '#e0bcc4', '#c0a8c8', '#a498c6'];
  let sky = null, city = null, cl = null;
  function back(S, t) {
    S.col.set(sky || (sky = K.bandSky(W, H, SKYK, 16, HZ, 1.25)));
    S.A = 0.14; S.disc(SUN[0], SUN[1], 44, '#ffe8c0'); S.A = 0.2; S.disc(SUN[0], SUN[1], 30, '#fff0c8'); S.A = 0.35; S.disc(SUN[0], SUN[1], 19, '#fff4d0'); S.A = 1; S.disc(SUN[0], SUN[1], 9, '#fffbe8');
    for (let y = HZ - 34; y < HZ; y++) { S.A = 0.3 * (y - HZ + 34) / 34; S.hline(0, y, W, '#ffe0c0'); } S.A = 1;                       // 지평선의 아침 안개
    if (!cl) cl = [[K.makeCloud(41, 118, 62, 84, { skew: 0.06 }), 150, 96, 0.8], [K.makeCloud(42, 60, 20, 28, { puff: 0.12 }), 300, 64, 1.1], [K.makeCloud(43, 34, 9, 12, { puff: 0.13 }), 60, 52, 1.0], [K.makeCloud(44, 22, 6, 8, { puff: 0.15 }), 232, 30, 1.2], [K.makeCloud(45, 54, 8, 14, { puff: 0.1 }), 130, 22, 1.3], [K.makeCloud(46, 40, 7, 11, { puff: 0.11 }), 330, 86, 0.9], [K.makeCloud(47, 28, 6, 8, { puff: 0.13 }), 20, 78, 0.9], [K.makeCloud(48, 96, 40, 52, { skew: -0.05 }), 356, 98, 0.8]];
    for (const c of cl) K.blitCloud(S, c[0], ((c[1] - t * c[3]) % 400 + 400) % 400 - 90, c[2], WARM);
    // 높은 하늘의 새털구름과 비행기 구름
    for (let i = 0; i < 16; i++) {
      const len = 14 + Math.floor(hash(i * 5 + 1) * 34), x = Math.round(((hash(i * 9 + 2) * 300 - t * 0.6) % 300 + 300) % 300 - 50), y = 6 + Math.floor(hash(i * 7 + 3) * 34);
      S.A = 0.55; S.hline(x, y, len, '#cfe2f6'); S.A = 0.4; S.hline(x + 4, y + 1, len - 8, '#e6f0fa'); if (i % 3 === 0) { S.A = 0.5; S.hline(x + 8, y - 1, len >> 1, '#f6e6dc'); }
    }
    S.A = 1;
    { const u = (t % 80) / 80, x = Math.round(210 - u * 250), y = Math.round(58 - u * 26); for (let k = 2; k < 36; k++) { S.A = 0.75 * (1 - k / 36); S.px(x + k, Math.round(y + k * 0.1), '#ffffff'); } S.A = 1; S.px(x, y, '#ffffff'); S.px(x + 1, y, '#e0e8f4'); }
    // 먼 산
    for (let x = 0; x < W; x++) { const u = x + t * 1.6, a = HZ - 14 - 13 * PX.vnoise(u / 50, 2.2, 3) - 4 * PX.vnoise(u / 13, 1.1, 4); for (let y = Math.round(a); y < HZ; y++) S.px(x, y, y - a < 2 ? '#d2d6ee' : '#bcc6e8'); }
    // 강 건너 도시. 해를 등져 가장자리만 따뜻하게 빛난다.
    if (!city) { const r = rng(77); city = []; for (let x = 0; x < 420;) { const w = 5 + (r() * 10 | 0); city.push([x, w, 5 + (Math.pow(r(), 1.6) * 26 | 0), r(), r()]); x += w + (r() < 0.2 ? 3 : 0); } }
    const off = (t * 3.2) % 420;
    for (const b of city) for (const rep of [0, 420]) {
      const x = Math.round(b[0] - off + rep);
      if (x > W || x + b[1] < 0) continue;
      const y = HZ - b[2], body = ['#8ea4dc', '#a0b4e4', '#9aa2d8', '#8cb0dc', '#a8aede'][Math.floor(b[3] * 5)];
      S.rect(x, y, b[1], b[2], body); S.hline(x, y, b[1], '#f8dcc0'); S.rect(x, y, 2, b[2], '#f2ccb8'); S.vline(x + 1, y + 1, b[2] - 1, '#e0c0c4'); S.vline(x + b[1] - 1, y, b[2], '#7c94d0'); if (b[4] > 0.5 && b[4] < 0.62 && b[1] > 7) { S.rect(x + 3, y + 2, b[1] - 5, 3, '#e8a0a8'); S.hline(x + 3, y + 2, b[1] - 5, '#f8c8c8'); }
      for (let yy = y + 3; yy < HZ - 1; yy += 3) for (let xx = x + 2; xx < x + b[1] - 1; xx += 2) { const hv = hash2(b[0] + xx - x, yy); if (hv < 0.5) S.px(xx, yy, hv < 0.05 ? '#fff4d0' : '#7c94d0'); }
      if (b[4] > 0.8) S.vline(x + (b[1] >> 1), y - 5, 5, '#8ea4dc');
      if (b[4] < 0.15 && b[1] > 8) { S.rect(x + 2, y - 3, b[1] - 4, 3, body); S.hline(x + 2, y - 3, b[1] - 4, '#f8dcc0'); }
    }
    // 강변의 숲 띠
    for (let x = 0; x < W; x++) { const u = x + t * 3.2, hgt = 2 + Math.round(PX.vnoise(u / 5, 1.3, 61) * 4 + PX.vnoise(u / 19, 2.1, 62) * 3); for (let k = 0; k < hgt; k++) S.px(x, HZ - 1 - k, k === hgt - 1 ? '#8cb89c' : k > hgt - 3 ? '#6aa08c' : '#4f8478'); }
    // 먼 강물과 먼 다리
    S.rect(0, HZ, W, 30, '#8ab8e6'); S.rect(0, HZ, W, 2, '#d4e2f4'); S.rect(0, HZ + 10, W, 20, '#7cace0');
    const bo2 = (t * 6) % 30;
    S.rect(0, HZ + 5, W, 2, '#93a8d8'); S.hline(0, HZ + 5, W, '#e4e8f4');
    for (let k = -1; k < 8; k++) { const x0 = Math.round(k * 30 - bo2); S.rect(x0, HZ + 7, 2, 4, '#8098d0'); for (let i = 1; i < 30; i++) { const a = Math.round(Math.sin(i / 30 * Math.PI) * 4); if (a > 0) S.px(x0 + i, HZ + 5 - a, '#a4b6e2'); } }
    for (let y = HZ + 2; y < HZ + 26; y++) { const half = 3 + (y - HZ) * 0.5; for (let k = 0; k < 4; k++) { const h1 = hash(y * 31 + k * 7 + Math.floor(t * 5 + k) * 13); if (h1 < 0.6) S.hline(Math.round(SUN[0] - half + h1 * half * 3.3), y, 1 + (k & 1), h1 < 0.22 ? '#fffbe8' : '#fbe6c0'); } }
    { const bx = Math.round(230 - (t * 9) % 330), by = HZ + 14; S.rect(bx, by, 9, 2, '#f4f6fa'); S.rect(bx + 2, by - 2, 4, 2, '#f4f6fa'); S.hline(bx, by + 2, 9, '#d8454c'); for (let k = 1; k < 12; k++) { S.A = 0.6 * (1 - k / 12); S.px(bx + 9 + k, by + 2, '#ffffff'); } S.A = 1; }
    // 갈매기 (전철과 나란히 난다)
    for (let i = 0; i < 3; i++) {
      const gx = Math.round(120 + i * 22 + Math.sin(t * 0.3 + i * 2) * 14), gy = Math.round(34 + i * 9 + Math.sin(t * 0.5 + i) * 5), fl = Math.sin(t * 5 + i * 1.7);
      const dy = fl > 0.3 ? -2 : fl < -0.3 ? 1 : 0;
      S.px(gx, gy, '#f8f8f4'); S.px(gx + 1, gy, '#c8ccd8');
      S.px(gx - 1, gy + (dy < 0 ? -1 : 0), '#f8f8f4'); S.px(gx - 2, gy + dy, '#f8f8f4'); S.px(gx - 3, gy + dy + (dy < 0 ? 1 : 0), '#2c3048');
      S.px(gx + 2, gy + (dy < 0 ? -1 : 0), '#f8f8f4'); S.px(gx + 3, gy + dy, '#f8f8f4'); S.px(gx + 4, gy + dy + (dy < 0 ? 1 : 0), '#2c3048');
    }
    // 전차선과 전주 (건너편 쪽, 뒤로 흐른다)
    const po = (t * 60) % 170;
    for (let x = 0; x < W; x++) { const u = (((x + po) % 170) + 170) % 170 / 170; S.px(x, Math.round(86 + 7 * 4 * u * (1 - u)), '#3a4468'); if (((x + Math.round(po)) % 17) === 0) S.vline(x, Math.round(86 + 7 * 4 * u * (1 - u)), 100 - Math.round(86 + 7 * 4 * u * (1 - u)), '#56608a'); }
    S.hline(0, 100, W, '#2c3458');
    for (let k = -1; k < 3; k++) { const x0 = Math.round(k * 170 - po); S.rect(x0, 78, 3, 60, '#4a5478'); S.vline(x0, 78, 60, '#f0d0b0'); S.hline(x0 - 11, 86, 12, '#4a5478'); S.line(x0 - 11, 86, x0, 94, '#4a5478'); S.rect(x0 - 12, 85, 2, 3, '#f2f2ec'); S.rect(x0 - 12, 98, 2, 3, '#f2f2ec'); S.hline(x0 - 12, 100, 13, '#4a5478'); }
  }

  // ───────── 다리와 가까운 강물 ─────────
  const pierX = (t, k) => Math.round(k * 300 - (t * 66) % 300 + 60);
  function under(S, t) {
    // 가까운 강물
    S.rect(0, WL - 4, W, H - WL + 4, '#6e9ed6'); S.rect(0, WL + 22, W, H, '#6292cc'); S.rect(0, WL + 50, W, H, '#5886c2');
    for (let y = WL; y < H; y++) { const half = 5 + (y - WL) * 0.34; for (let k = 0; k < 5; k++) { const h1 = hash(y * 29 + k * 11 + Math.floor(t * 5 + k) * 7); if (h1 < 0.5) S.hline(Math.round(SUN[0] - half + h1 * half * 4), y, 2 + (k % 3), h1 < 0.16 ? '#fffbe8' : '#f6dcb4'); } }
    for (let i = 0; i < 60; i++) { const x = Math.floor((hash(i * 7) * 280 - t * (20 + hash(i) * 14)) % 280 + 280) % 280 - 40, y = WL + 2 + Math.floor(hash(i * 3 + 1) * 110); S.hline(x, y, 3 + (i % 4), Math.sin(t * 3 + i) > -0.2 ? '#9cc4ec' : '#7eaee0'); }
    for (let i = 0; i < 70; i++) { const x = Math.floor((hash(i * 11 + 5) * 300 - t * (16 + hash(i + 3) * 10)) % 300 + 300) % 300 - 50, y = WL + 4 + Math.floor(hash(i * 5 + 2) * 116); S.hline(x, y, 5 + (i % 5) * 2, i % 3 ? '#4f7ebc' : '#a8ccf0'); if (i % 4 === 0) S.hline(x + 2, y + 1, 4 + (i % 3) * 2, '#4f7ebc'); }
    // 교각
    for (let k = 0; k < 2; k++) {
      const x0 = pierX(t, k);
      if (x0 > W + 30 || x0 < -50) continue;
      S.rect(x0 - 10, WL - 4, 42, 6, '#c4c0b8'); S.hline(x0 - 10, WL - 4, 42, '#eee6d8'); S.hline(x0 - 10, WL + 1, 42, '#8a8894');
      S.rect(x0, WL + 2, 22, PB - WL - 2, '#b6b2ac'); S.rect(x0, WL + 2, 5, PB - WL - 2, '#f0dcc0'); S.rect(x0 + 17, WL + 2, 5, PB - WL - 2, '#8a8894'); S.mul(x0, WL + 2, 22, 5, [0.7, 0.72, 0.85]);
      for (let y = WL + 12; y < PB; y += 11) S.hline(x0 + 5, y, 12, '#a4a09c');
      S.rect(x0 - 4, PB, 30, 6, '#9c98a0'); S.hline(x0 - 4, PB, 30, '#e0d0b8'); S.hline(x0 - 6, PB + 6, 34, '#d4e4f6'); S.hline(x0 - 2, PB + 8, 26, '#a8c8ec');
    }
    // 차 밑으로 보이는 건너편 난간 (빠르게 흐른다)
    S.rect(0, BB, W, RY - BB + 2, '#9aa4c0'); S.rect(0, RY - 8, W, 10, '#7e88a8'); S.hline(0, RY - 20, W, '#dfe4ee'); S.hline(0, RY - 19, W, '#6e7898');
    { const ro = (t * 66) % 11; for (let k = -1; k < 19; k++) { const x0 = Math.round(k * 11 - ro); S.vline(x0, RY - 19, 11, '#6e7898'); } }
    // 상판과 강철 거더 (살이 뒤로 흐른다)
    S.rect(0, RY + 2, W, 6, '#c9c6c0'); S.hline(0, RY + 2, W, '#ece8dc'); S.hline(0, RY + 7, W, '#8e8a90');
    S.rect(0, RY + 8, W, 18, '#4f7890'); S.rect(0, RY + 8, W, 2, '#9cbccc'); S.rect(0, RY + 23, W, 3, '#34546c'); S.hline(0, RY + 22, W, '#7ea0b4');
    S.hline(0, RY + 8, W, '#d4d8c8'); S.hline(0, RY + 9, W, '#a8c4c4');
    const go = (t * 66) % 20;
    for (let k = -1; k < 11; k++) { const x0 = Math.round(k * 20 - go); S.vline(x0, RY + 10, 12, '#3a5e76'); S.vline(x0 + 1, RY + 10, 12, '#6f98ac'); S.px(x0 + 6, RY + 13, '#7ea0b4'); S.px(x0 + 12, RY + 13, '#7ea0b4'); S.px(x0 + 6, RY + 19, '#3a5e76'); S.px(x0 + 12, RY + 19, '#3a5e76'); }
    S.mul(0, RY + 2, W, 4, [0.72, 0.74, 0.88]); S.mul(0, RY + 8, W, 3, [0.8, 0.82, 0.92]);                    // 전철이 다리에 드리운 그늘
    // 레일
    S.hline(0, RY, W, '#f0f2f4'); S.hline(0, RY + 1, W, '#6a6e88');
  }

  // ───────── 전철 (한 번 그려 둔다) ─────────
  // 창 안: 건너편 벽과 창, 형광등, 건너편에 앉은 사람들(이쪽을 봄), 이쪽에 앉은 사람들(뒤통수)
  function interior(B, x, y, w, h) {
    B.clip(x, y, w, h);
    B.rect(x, y, w, h, '#efe9dc'); B.rect(x, y, w, 2, '#fffbe6'); B.hline(x, y + 2, w, '#d8d2c6');
    for (let fx = x - 20; fx < x + w; fx += 34) {                                         // 건너편 창: 그쪽 하늘과 강
      B.rect(fx, y + 5, 28, 24, '#a4acc0'); B.vgrad(fx + 1, y + 6, 26, 22, [[0, '#bcdcf6'], [0.6, '#dcecf8'], [0.62, '#9ab4e0'], [0.7, '#8ab8e6'], [1, '#78a8dc']]);
      B.hline(fx + 1, y + 13, 26, '#a4acc0');
    }
    B.rect(x, y + h - 8, w, 8, '#3aa08c'); B.hline(x, y + h - 8, w, '#6cc8b0');             // 건너편 의자 등받이
    for (let ax = x + 3; ax < x + w; ax += 13) { B.rect(ax, y + 3, 9, 2, ['#d8454c', '#3f6fd8', '#e8a030', '#2f8a5c', '#8a5cc0'][((ax - x) / 13 | 0) % 5]); }   // 창 위의 광고
    B.unclip();
  }
  function farFace(B, x, yb, hair, top, o) { // 건너편에 앉은 사람 (머리와 어깨). yb = 창 아랫줄
    o = o || {};
    B.rect(x - 5, yb - 5, 11, 5, top); B.hline(x - 4, yb - 5, 9, o.topL || top);
    B.rect(x - 1, yb - 7, 3, 2, '#d8a078');
    B.ellipse(x, yb - 11, 3.6, 4.2, '#f0c098'); B.ellipse(x, yb - 13, 4, 2.6, hair); B.rect(x - 4, yb - 13, 1, 4, hair); B.rect(x + 4, yb - 13, 1, 3, hair);
    if (o.long) { B.rect(x - 5, yb - 12, 2, 9, hair); B.rect(x + 4, yb - 12, 2, 9, hair); }
    if (o.cap) { B.rect(x - 4, yb - 15, 9, 3, o.cap); B.hline(x - 5, yb - 12, 11, o.cap); }
    if (o.mask) B.rect(x - 2, yb - 10, 5, 3, '#f4f4ee'); else if (o.sleep) { B.hline(x - 2, yb - 10, 2, '#2a2040'); B.hline(x + 1, yb - 10, 2, '#2a2040'); } else { B.px(x - 2, yb - 10, '#2a2040'); B.px(x + 2, yb - 10, '#2a2040'); }
    if (o.phone) { B.rect(x - 1, yb - 4, 3, 4, '#1c1a34'); B.px(x, yb - 4, '#4a4c6c'); }
  }
  function nearBack(B, x, yb, hair, top, o) { // 이쪽에 앉은 사람의 뒤통수. 창유리에 바짝 붙어 있다.
    o = o || {};
    B.rect(x - 7, yb - 4, 15, 4, top); B.hline(x - 6, yb - 4, 13, o.topL || top);
    B.rect(x - 1, yb - 6, 3, 2, '#d8a078');
    B.ellipse(x, yb - 12, 5.2, 6, hair); B.px(x - 2, yb - 17, o.hl || '#55506a'); B.px(x - 3, yb - 16, o.hl || '#55506a');
    if (o.long) { B.rect(x - 6, yb - 12, 13, 9, hair); B.vline(x - 3, yb - 10, 7, o.hl || '#55506a'); }
    if (o.bun) B.disc(x, yb - 19, 2.6, hair);
    if (o.cap) { B.ellipse(x, yb - 14, 5.4, 4, o.cap); B.px(x, yb - 18, '#f2f0ea'); }
    if (o.phones) { B.rect(x - 6, yb - 14, 2, 5, '#d83a40'); B.rect(x + 5, yb - 14, 2, 5, '#d83a40'); for (let a = 0; a < 10; a++) B.px(Math.round(x + Math.cos(Math.PI + a / 9 * Math.PI) * 5.6), Math.round(yb - 14 + Math.sin(Math.PI + a / 9 * Math.PI) * 5), '#d83a40'); }
  }
  function glass(B, x, y, w, h) { // 유리: 엷은 푸른 기, 아침 해가 비스듬히 비친 한 덩어리
    for (let yy = y; yy < y + h; yy++) for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
      const k = (xx - x) + (yy - y) * 0.9;
      if (k > 6 && k < 14) { B.A = 0.3; B.px(xx, yy, '#fff0d8'); } else if (k > 16 && k < 18.5) { B.A = 0.2; B.px(xx, yy, '#fff0d8'); } else { B.A = 0.06; B.px(xx, yy, '#7fb0e8'); }
    }
    B.A = 1;
    B.mul(x, y, Math.min(w, W - x), 2, [0.72, 0.74, 0.86]); B.mul(x, y, 2, h, [0.78, 0.8, 0.9]);        // 창틀 안쪽 그늘
  }
  let car = null;
  function getCar() {
    if (car) return car;
    const B = car = K.layer(W, H);
    B.L = 1;
    // 지붕과 냉방기, 집전 장치
    B.rect(0, 124, W, 12, '#b8bcc6'); B.hline(0, 124, W, '#e4e6ea'); B.rect(0, 126, W, 3, '#cdd0d8'); B.hline(0, 135, W, '#7e8498');
    for (const [ax, aw] of [[6, 52], [126, 60]]) { B.rect(ax, 113, aw, 12, '#c4c8d0'); B.hline(ax, 113, aw, '#eceef0'); B.vline(ax, 113, 12, '#dcdfe4'); B.vline(ax + aw - 1, 113, 12, '#8e94a6'); B.hline(ax, 124, aw, '#8e94a6'); for (let k = ax + 4; k < ax + aw - 4; k += 3) B.vline(k, 116, 6, '#9aa0b0'); B.rect(ax + (aw >> 1) - 5, 115, 10, 8, '#aeb4c0'); B.disc(ax + (aw >> 1), 119, 3, '#7e8498'); }
    B.rect(78, 121, 30, 3, '#70768e'); B.rect(82, 118, 3, 3, '#f2f2ec'); B.rect(101, 118, 3, 3, '#f2f2ec');
    B.line(84, 118, 100, 109, '#3a4060'); B.line(85, 118, 101, 109, '#55597c'); B.line(100, 109, 88, 102, '#3a4060'); B.line(101, 109, 89, 102, '#55597c'); B.rect(81, 101, 16, 2, '#2c3048'); B.px(80, 100, '#2c3048'); B.px(97, 100, '#2c3048');
    // 아침 해(왼쪽 낮은 곳): 지붕 위 물건의 왼쪽 면은 따뜻하게, 오른쪽으로 그림자가 진다
    for (const [ax, aw] of [[6, 52], [126, 60]]) { B.vline(ax, 113, 12, '#fde4c4'); B.vline(ax + 1, 114, 10, '#f0dcc8'); B.mul(ax + aw, 124, 16, 5, [0.7, 0.72, 0.86]); B.mul(ax + aw, 126, 22, 3, [0.8, 0.82, 0.92]); }
    B.line(83, 118, 99, 109, '#f6d8b8'); B.px(81, 101, '#f6d8b8'); B.mul(108, 124, 14, 4, [0.75, 0.77, 0.88]);
    // 차체 옆면: 은빛 강판, 아래는 골이 진 판
    B.rect(0, BT, W, BB - BT, '#d6dae0'); B.rect(0, BT, W, 2, '#f2f4f6'); B.hline(0, BT + 2, W, '#b4bac6');
    for (let y = WB + 4; y < BB; y += 3) { B.hline(0, y, W, '#eef0f2'); B.hline(0, y + 1, W, '#d6dae0'); B.hline(0, y + 2, W, '#b0b6c2'); }
    B.rect(0, WB + 6, W, 7, '#2f9a8c'); B.hline(0, WB + 6, W, '#62c4b4'); B.hline(0, WB + 12, W, '#1f7468'); B.rect(0, WB + 14, W, 2, '#f08a6a');             // 노선 띠
    for (let x = 0; x < W; x += 65) { B.vline(x + 76, BT + 2, BB - BT - 2, '#b4bac6'); B.vline(x + 77, BT + 2, BB - BT - 2, '#eef0f2'); }
    for (let x = 3; x < W; x += 6) { B.px(x, BT + 5, '#b4bac6'); B.px(x, WT - 6, '#b4bac6'); }                                          // 리벳
    B.rect(0, BT + 8, W, 2, '#2f9a8c'); B.hline(0, BT + 8, W, '#62c4b4');                                                             // 창 위의 가는 띠
    for (const vx of [28, 52, 168]) { B.rect(vx, BT + 3, 9, 4, '#aab0bc'); for (let k = 0; k < 4; k++) B.vline(vx + 1 + k * 2, BT + 4, 2, '#70768e'); }  // 환기구
    { const r = rng(19); for (let i = 0; i < 26; i++) { const x = r() * W | 0; B.A = 0.22; B.vline(x, WB + 16, 6 + (r() * 22 | 0), '#8e94a6'); } B.A = 1; }   // 빗물 자국
    for (let y = BT; y < BB; y++) for (let x = 110; x < W; x++) { const j = (y * W + x) * 3, f = (x - 110) / 85; B.col[j] *= 1 - 0.08 * f; B.col[j + 1] *= 1 - 0.06 * f; B.col[j + 2] *= 1 - 0.01 * f; }   // 해에서 먼 쪽은 푸르게 식는다
    for (let y = BT; y < BB; y++) for (let x = 0; x < 110; x++) { const j = (y * W + x) * 3, f = 1 - x / 110; B.col[j] *= 1 + 0.09 * f; B.col[j + 1] *= 1 + 0.03 * f; B.col[j + 2] *= 1 - 0.13 * f; }   // 아침 해가 비친 쪽
    for (let y = BT + 4; y < WT - 3; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 3; B.col[j] *= 1.03; B.col[j + 1] *= 0.99; B.col[j + 2] *= 0.94; }
    for (let y = WB + 16; y < BB; y++) for (let x = 0; x < W; x++) { const j = (y * W + x) * 3, f = (y - WB - 16) / (BB - WB - 16); B.col[j] *= 1 - 0.14 * f; B.col[j + 1] *= 1 - 0.07 * f; B.col[j + 2] *= 1 + 0.01 * f; }
    B.mul(0, BT, W, 4, [0.76, 0.78, 0.9]);                                                                             // 지붕 처마 밑 그늘
    // 차체 아래: 기기함과 대차 틀
    B.rect(0, BB, W, 3, '#70768e'); B.hline(0, BB, W, '#a8aebc');
    B.rect(0, BB + 3, W, 12, '#3c4058'); for (let x = 0; x < W; x++) if (hash2(x, 3) < 0.1) B.px(x, BB + 6, '#55597c');
    for (const [ex, ew] of [[92, 34], [132, 38]]) { B.rect(ex, BB + 3, ew, 19, '#4a4e68'); B.hline(ex, BB + 3, ew, '#70748e'); B.vline(ex, BB + 3, 19, '#62667f'); B.vline(ex + ew - 1, BB + 3, 19, '#2c3044'); for (let k = ex + 4; k < ex + ew - 3; k += 4) B.vline(k, BB + 8, 9, '#34384e'); B.px(ex + ew - 4, BB + 6, '#f2c230'); }
    for (const bx of [10, 174]) { B.rect(bx, BB + 14, 70, 8, '#34384e'); B.hline(bx, BB + 14, 70, '#62667f'); B.rect(bx + 26, BB + 10, 18, 6, '#4a4e68'); B.rect(bx + 30, BB + 16, 10, 12, '#262a3e'); for (let k = 0; k < 4; k++) B.hline(bx + 31, BB + 18 + k * 3, 8, '#55597c'); }
    // 문
    const dx = DOOR[0], dw = DOOR[1];
    B.rect(dx - 2, BT + 6, dw + 4, BB - BT - 6, '#9aa0b0'); B.rect(dx, BT + 8, dw, BB - BT - 8, '#dfe2e8'); B.vline(dx, BT + 8, BB - BT - 8, '#f4f6f8'); B.vline(dx + dw - 1, BT + 8, BB - BT - 8, '#aab0bc');
    B.rect(dx + (dw >> 1) - 1, BT + 8, 2, BB - BT - 8, '#2c3044');
    B.mul(dx, BT + 8, 3, BB - BT - 12, [0.74, 0.76, 0.88]); B.mul(dx, BT + 8, dw, 2, [0.74, 0.76, 0.88]);                 // 문이 들어간 자리의 그늘
    for (let y = WB + 12; y < BB - 4; y += 3) { B.hline(dx + 2, y, (dw >> 1) - 4, '#f2f4f6'); B.hline(dx + (dw >> 1) + 2, y, (dw >> 1) - 4, '#f2f4f6'); B.hline(dx + 2, y + 2, (dw >> 1) - 4, '#b8bec8'); B.hline(dx + (dw >> 1) + 2, y + 2, (dw >> 1) - 4, '#b8bec8'); }
    B.rect(dx, BB - 4, dw, 4, '#f2c230'); for (let x = dx; x < dx + dw; x += 4) B.rect(x, BB - 4, 2, 4, '#2c2a44');
    B.rect(dx + 20, BT + 2, 12, 4, '#2c3044'); B.rect(dx + 22, BT + 3, 3, 2, '#ff8a30'); B.rect(dx + 27, BT + 3, 3, 2, '#3a3c58');
    // 창틀과 창 안
    const yb = WB;
    for (const [wx, ww] of WINS) {
      B.rect(wx - 3, WT - 3, ww + 6, WB - WT + 6, '#aab0bc'); B.hline(wx - 3, WT - 3, ww + 6, '#f2f4f6'); B.rect(wx - 1, WT - 1, ww + 2, WB - WT + 2, '#2c3044');
      interior(B, wx, WT, ww, WB - WT);
    }
    for (const lx of [dx + 4, dx + (dw >> 1) + 3]) { B.rect(lx - 1, WT + 1, 21, WB - WT + 9, '#2c3044'); interior(B, lx, WT + 2, 19, WB - WT + 7); }
    // 건너편에 앉은 사람들 (신문을 든 아저씨의 신문에는 떨어지는 그래프)
    farFace(B, 88, yb - 2, '#221e30', '#3c4878', { phone: true, topL: '#7f8cc0' });
    farFace(B, 162, yb - 2, '#6a4234', '#e4d4b8', { long: true, sleep: true }); farFace(B, 178, yb - 2, '#8e8e9c', '#7a5a4a', { cap: '#2f6a58' }); farFace(B, 193, yb - 2, '#221e30', '#e8a030', { sleep: true });
    B.rect(171, yb - 9, 15, 9, '#f4f0e4'); B.vline(178, yb - 9, 9, '#c8c2b4'); B.hline(172, yb - 7, 5, '#2c2a44'); B.hline(172, yb - 5, 4, '#8a8698'); B.hline(172, yb - 3, 5, '#8a8698'); B.line(180, yb - 8, 184, yb - 3, '#3f6fd8'); B.px(184, yb - 5, '#3f6fd8'); B.px(182, yb - 3, '#3f6fd8');
    // 객실 모니터: 오늘의 증시 (파랗게 내려간다)
    B.rect(121, WT + 3, 12, 9, '#141830'); B.frame(121, WT + 3, 12, 9, '#70768e'); B.line(123, WT + 5, 126, WT + 7, '#5a9aff'); B.line(126, WT + 7, 128, WT + 6, '#5a9aff'); B.line(128, WT + 6, 131, WT + 10, '#5a9aff');
    return B;
  }

  // 창 안에 선 사람들과 이쪽에 앉은 사람들 (주인공은 그 사이)
  function riders(S, t) {
    const yb = WB, sway = Math.sin(t * 2.1) > 0.5 ? 1 : 0, A = WINS[0], Bw = WINS[1], RIM = '#fde0b8';
    // 손잡이
    for (const [x0, x1] of [[A[0], A[0] + A[1]], [Bw[0], W]]) for (let x = x0 + 6; x < x1 - 2; x += 12) { const sx = x + (Math.sin(t * 2.1 + x * 0.4) > 0.3 ? 1 : 0); S.vline(sx, WT + 2, 5, '#e8e4d8'); S.frame(sx - 2, WT + 7, 5, 5, '#dcd6c4'); }
    // 가운데 창: 서서 폰을 보는 주인공. 뒤의 건너편 창이 밝아 윤곽이 또렷하다.
    S.clip(A[0], WT, A[1], WB - WT);
    const hx = A[0] + 20 + sway, hy = FY - 69;
    S.A = 0.4; S.rect(hx + 3, WT + 6, 24, 22, '#ffffff'); S.A = 1;
    S.sprite(hx, hy + 15, K.HERO.slice(15), K.HEROMAP);
    S.sprite(hx, hy + (Math.sin(t * 1.4) > 0.3 ? 1 : 0), K.HERO.slice(0, 15), K.HEROMAP);
    for (const [rx, ry] of [[8, 3], [8, 4], [7, 17], [3, 20], [2, 23], [2, 26]]) S.px(hx + rx, hy + ry, RIM);                 // 해를 받은 왼쪽 가장자리
    if ((t % 4.2) < 0.15) S.px(hx + 21, hy + 8, '#d89a78');
    if (Math.floor(t * 1.2) % 3 === 0) S.px(hx + 21, hy + 24, '#f4c49c');
    S.px(hx + 22, hy + 22, Math.floor(t * 1.5) & 1 ? '#ff6b6b' : '#5a9aff'); S.px(hx + 22, hy + 24, '#ff6b6b');                // 폰 화면의 빨강·파랑
    S.unclip();
    // 오른쪽 창: 손잡이를 잡고 선 사람(이쪽을 봄), 그 옆에 등을 보인 사람
    S.clip(Bw[0], WT, W - Bw[0], WB - WT);
    { const x = 168 + sway, top = FY - 66;
      S.poly([[x - 8, yb], [x - 8, top + 17], [x - 5, top + 13], [x + 5, top + 13], [x + 8, top + 17], [x + 8, yb]], '#e4d4b8'); S.poly([[x + 3, yb], [x + 5, top + 13], [x + 8, top + 17], [x + 8, yb]], '#c4b094');
      S.vline(x - 8, top + 17, yb - top - 17, RIM); S.line(x - 5, top + 13, x - 8, top + 17, RIM);
      S.poly([[x - 2, top + 13], [x + 2, top + 13], [x, top + 19]], '#fbf6ec'); S.vline(x, top + 19, yb - top - 19, '#c4b094'); S.px(x + 2, top + 22, '#a8947c'); S.px(x + 2, top + 26, '#a8947c');
      S.poly([[x + 6, top + 15], [x + 9, top + 4], [x + 12, top + 4], [x + 10, top + 18]], '#e4d4b8'); S.line(x + 9, top + 4, x + 6, top + 15, RIM); S.rect(x + 9, top + 1, 3, 3, '#f0c098');
      S.rect(x - 1, top + 11, 3, 2, '#d8a078'); S.ellipse(x, top + 6, 4.6, 5.4, '#f0c098'); S.vline(x - 4, top + 5, 4, '#fde0c0');
      S.ellipse(x, top + 3, 5.2, 3.6, '#3a2a30'); S.rect(x - 6, top + 3, 2, 8, '#3a2a30'); S.rect(x + 5, top + 3, 2, 8, '#3a2a30'); S.hline(x - 4, top + 5, 9, '#3a2a30'); S.px(x - 3, top, '#8a6a5c'); S.px(x - 4, top + 1, '#8a6a5c');
      S.hline(x - 3, top + 8, 2, '#2a2040'); S.hline(x + 2, top + 8, 2, '#2a2040'); S.rect(x - 3, top + 9, 7, 4, '#f4f4ee'); S.hline(x - 3, top + 12, 7, '#c8cad8'); }
    { const x = 187, top = FY - 71;   // 등을 보인 키 큰 사람: 목, 깃, 어깨선, 팔을 나눈다
      S.poly([[x - 9, yb], [x - 10, top + 20], [x - 6, top + 14], [x + 6, top + 14], [x + 10, top + 20], [x + 9, yb]], '#3c4878');
      S.poly([[x + 4, yb], [x + 6, top + 14], [x + 10, top + 20], [x + 9, yb]], '#2c3660'); S.vline(x - 10, top + 20, yb - top - 20, RIM); S.line(x - 6, top + 14, x - 10, top + 20, RIM);
      S.hline(x - 5, top + 14, 11, '#55628f'); S.vline(x, top + 16, yb - top - 16, '#2c3660'); S.line(x - 7, top + 21, x - 6, top + 33, '#2c3660'); S.line(x + 7, top + 21, x + 6, top + 33, '#232b52');
      S.rect(x - 2, top + 11, 5, 3, '#d8a078'); S.hline(x - 2, top + 13, 5, '#f4f2ea');
      S.ellipse(x, top + 6, 5, 6, '#221e30'); S.ellipse(x, top + 9, 4, 3, '#221e30'); S.px(x - 3, top + 1, '#fde0b8'); S.px(x - 4, top + 2, '#55506a'); S.px(x - 5, top + 4, '#55506a');
      S.rect(x - 6, top + 6, 1, 3, '#f0c098'); S.rect(x + 5, top + 6, 1, 3, '#d8a078'); }
    S.unclip();
    // 이쪽에 앉은 사람들의 뒤통수 (유리에 가깝다)
    S.clip(0, WT, W, WB - WT);
    nearBack(S, 78, yb, '#2a2233', '#4a4e62', { topL: '#7c8098' }); nearBack(S, 127, yb, '#6a4234', '#c8607c', { long: true, hl: '#b07a54', topL: '#f08ca4' });
    nearBack(S, 154, yb, '#3a2a30', '#2f6a58', { bun: true, hl: '#7a5a4c', topL: '#58a088' });
    S.unclip();
    // 문: 고개 숙여 폰을 보는 학생, 옆문에는 가방 멘 사람의 등
    const dx = DOOR[0], dw = DOOR[1], l1 = dx + 4, l2 = dx + (dw >> 1) + 3;
    S.clip(l1, WT + 2, 19, WB - WT + 7);
    { const x = l1 + 9, y = FY - 59;
      S.rect(x - 8, y + 12, 17, 40, '#3a4470'); S.rect(x - 8, y + 12, 4, 40, '#f4f2ea'); S.rect(x + 5, y + 12, 4, 40, '#f4f2ea'); S.vline(x - 8, y + 12, 40, RIM); S.poly([[x - 3, y + 12], [x + 3, y + 12], [x, y + 18]], '#f4f2ea'); S.vline(x, y + 15, 5, '#c8404a');
      S.rect(x - 1, y + 10, 3, 2, '#d8a078'); S.ellipse(x, y + 5, 4.6, 5.2, '#f4c8a4'); S.ellipse(x, y + 2, 5.4, 4.2, '#2a2233'); S.rect(x - 5, y + 2, 2, 5, '#2a2233'); S.rect(x + 4, y + 2, 2, 5, '#2a2233'); S.hline(x - 3, y + 5, 7, '#2a2233');
      S.hline(x - 3, y + 8, 2, '#2a2040'); S.hline(x + 2, y + 8, 2, '#2a2040'); S.hline(x - 2, y + 10, 5, '#dfeaf8');                              // 내리깐 눈, 폰 불빛 받은 턱
      S.rect(x - 2, y + 20, 5, 7, '#1c1a34'); S.hline(x - 2, y + 20, 5, '#4a4c6c'); S.rect(x - 5, y + 23, 3, 4, '#f4c8a4'); S.rect(x + 3, y + 23, 3, 4, '#f4c8a4'); }
    S.unclip();
    S.clip(l2, WT + 2, 19, WB - WT + 7);
    { const x = l2 + 9, y = FY - 66;
      S.poly([[x - 9, y + 60], [x - 10, y + 19], [x - 6, y + 14], [x + 6, y + 14], [x + 10, y + 19], [x + 9, y + 60]], '#56688c'); S.vline(x - 10, y + 19, 40, RIM); S.line(x - 6, y + 14, x - 10, y + 19, RIM);
      S.box(x - 6, y + 18, 13, 18, '#6e7890'); S.vline(x - 6, y + 19, 16, '#9ca6bc'); S.hline(x - 4, y + 18, 9, '#9ca6bc'); S.rect(x - 3, y + 26, 7, 7, '#56607a'); S.hline(x - 3, y + 26, 7, '#8a94aa'); S.vline(x + 6, y + 19, 16, '#4a5470');
      S.line(x - 5, y + 14, x - 6, y + 19, '#3c4868'); S.line(x + 5, y + 14, x + 6, y + 19, '#3c4868');                                           // 가방끈
      S.rect(x - 2, y + 11, 5, 3, '#d49c78'); S.ellipse(x, y + 6, 5, 6, '#2a2233'); S.ellipse(x, y + 9, 4, 3, '#2a2233'); S.px(x - 3, y + 1, '#fde0b8'); S.px(x - 4, y + 2, '#55506a');
      S.rect(x - 6, y + 6, 1, 3, '#f0c098'); S.rect(x + 5, y + 6, 1, 3, '#d49c78'); }
    S.unclip();
    // 유리
    for (const [wx, ww] of WINS) glass(S, wx, WT, ww, WB - WT);
    glass(S, l1, WT + 2, 19, WB - WT + 7); glass(S, l2, WT + 2, 19, WB - WT + 7);
    for (const [wx, ww] of WINS) { S.rect(wx, WT + 11, Math.min(ww, W - wx), 2, '#aab0bc'); S.hline(wx, WT + 11, Math.min(ww, W - wx), '#f2f4f6'); }
    // 객실 모니터의 깜빡임
    if (Math.floor(t * 1.2) & 1) S.px(131, WT + 10, '#ff6b6b');
    // 배려석 표시, 차 번호, 행선 안내판 (글자가 끊기지 않고 이어 흐른다)
    S.rect(59, WB - 9, 7, 7, '#f08cac'); S.sprite(60, WB - 8, ['w.w.w', 'wwwww', '.www.', '..w..'], { w: '#fff0f4' });
    S.digits(120, WB + 20, '2718', '#55597c');
    S.rect(150, BT + 4, 40, 11, '#1c1e32'); S.frame(150, BT + 4, 40, 11, '#70768e');
    S.clip(151, BT + 5, 38, 9);
    { const span = K.textW('달빛선', 's') + 4 + K.textW('급행', 's') + 10; let tx = 152 - Math.floor(t * 9) % span;
      for (let k = 0; k < 3; k++) { let e = K.text(S, tx, BT + 5, '달빛선', '#ffb030', 's') + 4; K.text(S, e, BT + 5, '급행', '#6ae090', 's'); tx += span; } }
    S.unclip();
    if (Math.floor(t * 1.4) & 1) S.rect(DOOR[0] + 22, BT + 3, 3, 2, '#ffd080');
  }

  function wheels(S, t) {
    for (const cx of [24, 66, 188]) {
      S.disc(cx, RY - 10, 10.4, '#262a3e'); S.disc(cx, RY - 10, 8.4, '#8e94a6'); S.disc(cx, RY - 10, 7, '#5a5e78'); S.disc(cx, RY - 10, 2.6, '#c9cdd6');
      for (let k = 0; k < 4; k++) { const a = t * 9 + k * Math.PI / 2; S.line(cx, RY - 10, cx + Math.cos(a) * 6, RY - 10 + Math.sin(a) * 6, '#aab0bc'); }
      for (let a = 2.4; a < 4.2; a += 0.12) S.px(Math.round(cx + Math.cos(a) * 9.4), Math.round(RY - 10 + Math.sin(a) * 9.4), '#f6dcc0'); S.disc(cx, RY - 10, 4.4, '#8a6a5c'); S.disc(cx, RY - 10, 2.6, '#c9cdd6'); S.px(cx - 1, RY - 11, '#f2f4f6'); S.hline(cx - 9, RY - 1, 19, '#1c1e32');
    }
    S.rect(34, RY - 14, 22, 5, '#34384e'); S.hline(34, RY - 14, 22, '#62667f');
    // 집전 불꽃
    const sp = hash(Math.floor(t * 9));
    if (sp < 0.12) { S.px(89, 100, '#ffffff'); S.px(88, 99, '#c8e4ff'); S.px(90, 99, '#c8e4ff'); S.px(89, 98, '#ffffff'); S.px(87, 101, '#c8e4ff'); }
    // 바퀴 뒤로 날리는 물기 어린 빛
    for (let k = 0; k < 6; k++) { const u = (t * 3 + k / 6) % 1; S.A = 0.5 * (1 - u); S.px(Math.round(78 - u * 20 + k), RY - 2 - (k & 1), '#f2f4f6'); } S.A = 1;
  }

  // ───────── 덧그리기: 강물에 비친 다리와 전철 ─────────
  // 위 그림을 뒤집어 잔잔하게 섞는다. (끊긴 가로띠로 단순하게 그려 본 적이 있으나 사용자가 이쪽이 더 자연스럽다고 함. 2026-11-13)
  let T = 0;
  function post(out, w, h) {
    for (let y = WL + 2; y < h; y++) {
      const d = y - WL, sy = Math.round(WL - 2 - d * 2.5);
      if (sy < 100) break;
      const yy2 = y >> 1;
      const wob = Math.round(Math.sin(yy2 * 0.9 + T * 1.8) * (0.6 + d * 0.012) + Math.sin(yy2 * 0.31 - T * 0.9) * 0.7);
      const rowK = (hash(yy2 * 13 + 5) < 0.16 ? 0.5 : 1) * Math.max(0.3, 1 - d / 130);
      for (let x = 0; x < w; x++) {
        let blocked = false;
        for (let k = 0; k < 2; k++) { const x0 = pierX(T, k); if (x >= x0 - 6 && x < x0 + 28 && y < PB + 9) blocked = true; }
        if (blocked) continue;
        const sx = clamp(x + wob, 0, w - 1), si = (sy * w + sx) * 4, di = (y * w + x) * 4;
        const k = 0.5 * rowK * (PX.vnoise(x / 30, y / 7, 9) > 0.28 ? 1 : 0.6);
        out[di] += (out[si] - out[di]) * k; out[di + 1] += (out[si + 1] - out[di + 1]) * k; out[di + 2] += (out[si + 2] - out[di + 2]) * k;
      }
    }
  }

  function draw(S, t) {
    S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    back(S, t);
    under(S, t);
    K.over(S, getCar());
    riders(S, t);
    wheels(S, t);
    T = t;
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0, post };
  }
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.morningSubway = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
