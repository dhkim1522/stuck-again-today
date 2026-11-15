// 장면: 아침 출근길 지하철, 강을 건너는 중 (08시대). 195×422 도트. "풍부한 도트" 기준.
// 구도: 철교를 건너는 전철을 밖에서 나란히 따라가며 본다. 전철은 화면에 멈춰 있고 세상이 뒤로 흐른다.
//       (객실 안을 정면으로 그리면 실제 비율로는 화면의 4분의 1 높이밖에 차지하지 못해 위아래가 빈다. 그래서 밖에서 잡았다.)
// 읽혀야 하는 것: 창 안에 빽빽한 출근길 사람들. 다들 폰을 보고, 주황 겉옷의 주인공도 서서 폰을 본다. 밖은 눈부신 아침.
// 빛: 왼쪽 낮은 해. 구름과 건물 가장자리가 따뜻하게 물들고, 강에 해가 길게 반짝인다.
// 겹: 하늘 → 구름 → 먼 산 → 강 건너 도시 → 먼 다리와 먼 강물 → 전차선과 전주 → 전철(지붕·차체·창 안의 사람들) → 철교와 교각 → 가까운 강물과 비친 모습.
// 비율: 선 사람 69칸. 레일 위 47칸에 객실 바닥, 창은 바닥 위 37~77칸.
// 움직임: 흐르는 도시·다리·전주·교각·철교 살, 강물 반짝임과 물에 비친 전철, 바퀴, 집전 불꽃, 갈매기, 창 안의 사람들(주인공, 손잡이, 입김), 행선 안내판.
// 이 그림은 사용자가 고른 판이다(2026-11-13). 검토를 받아 여러 군데 고친 판보다 이쪽이 낫다고 해서 되돌렸다. 더 다듬지 않는다.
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
  const WL = 302;          // 다리 밑, 가까운 강물이 시작하는 줄
  const SUN = [38, 101];
  const WINS = [[8, 64], [144, 60]];  // 창 (x, w)
  const DOOR = [82, 52];              // 문 (x, w)

  // ───────── 뒤: 하늘, 도시, 먼 강물, 전차선 ─────────
  const SKYK = [[0, '#3f82d2'], [0.45, '#8cbcea'], [0.8, '#f4d6bc'], [1, '#fdeccb']];
  const WARM = ['#fffaf0', '#fdeedc', '#f6d6c4', '#e0bcc4', '#c0a8c8', '#a498c6'];
  let sky = null, city = null, cl = null, clW = null;
  // 장마 (2026-11-16): morningSubwayRainSummer. 해 없는 잿빛 하늘과 낮은 비구름, 물안개에 잠긴 산과 도시(불 켠 창이 많다), 불어난 흙빛 강, 전철 곁으로 뒤로 흐르는 빗줄기,
  //   김 서린 창(주인공이 손으로 닦은 자리만 맑고, 물방울이 흘러내린 자국), 접은 우산을 든 사람들. 맑은 아침 판은 색을 그대로 둔다(C = PAL_DAY)
  let monsoon = false, skyM = null;
  const SKYM = [[0, '#56607e'], [0.45, '#8088a2'], [0.8, '#a4aabc'], [1, '#b4b8c4']];
  const GREYCLOUD = ['#a8aebc', '#949aac', '#80869c', '#6e7490', '#646a86', '#5c627e'];
  const PAL_DAY = { mtnEdge: '#d2d6ee', mtn: '#bcc6e8', cityA: '#8ea4dc', cityB: '#a0b4e4', cityTop: '#f8dcc0', cityL: '#f0d0c0', cityRA: '#7c94d0', winLit: '#fff4d0', winDk: '#7c94d0', farWater: ['#8ab8e6', '#d4e2f4', '#7cace0'], farBridge: ['#93a8d8', '#e4e8f4', '#8098d0', '#a4b6e2'], nearWater: ['#6e9ed6', '#6292cc', '#5886c2'], rip: ['#9cc4ec', '#7eaee0'], streak: ['#4f7ebc', '#a8ccf0'] };
  const PAL_RAIN = { mtnEdge: '#aeb6c8', mtn: '#9ea8bc', cityA: '#76829c', cityB: '#8692ac', cityTop: '#a0aabc', cityL: '#96a0b4', cityRA: '#66728c', winLit: '#f4dc98', winDk: '#5a6680', farWater: ['#78848e', '#98a2aa', '#6a7680'], farBridge: ['#848e9e', '#b0b8c2', '#727c8e', '#929cac'], nearWater: ['#66727a', '#5c6870', '#545e66'], rip: ['#8a949c', '#78828a'], streak: ['#4a545c', '#949ea4'] };
  let C = PAL_DAY;
  // 맑은 여름 (2026-11-16): morningSubwaySummer. 짙은 파랑에서 지평선의 흰 아지랑이로 떨어지는 하늘, 더 센 해무리, 큰 뭉게구름이 소나기구름으로 솟는다.
  //   주인공은 반팔 티(kit.HERO_SUMMER)에 땀 한 방울, 손잡이 잡은 사람은 부채질, 오른쪽 창 바깥 유리에 매미 한 마리가 붙어 있다. 색은 맑은 아침 판(PAL_DAY) 그대로
  let summer = false, skyU = null, clU = null;
  const SKYU = [[0, '#2558c0'], [0.4, '#5a98dc'], [0.72, '#b8d8ee'], [0.9, '#f4ead8'], [1, '#fdf4de']];
  function back(S, t) {
    S.col.set(monsoon ? (skyM || (skyM = K.bandSky(W, H, SKYM, 16, HZ, 1.25))) : summer ? (skyU || (skyU = K.bandSky(W, H, SKYU, 16, HZ, 1.25))) : sky || (sky = K.bandSky(W, H, SKYK, 16, HZ, 1.25)));
    if (summer) { S.A = 0.18; S.disc(SUN[0], SUN[1], 44, '#fff4d8'); S.A = 0.22; S.disc(SUN[0], SUN[1], 32, '#fff0c8'); }
    if (!monsoon) { S.A = 0.2; S.disc(SUN[0], SUN[1], 30, '#fff0c8'); S.A = 0.35; S.disc(SUN[0], SUN[1], 19, '#fff4d0'); S.A = 1; S.disc(SUN[0], SUN[1], 10, '#fffbe8'); }
    if (!cl) cl = [[K.makeCloud(41, 118, 62, 84, { skew: 0.06 }), 150, 96, 0.8], [K.makeCloud(42, 60, 20, 28, { puff: 0.12 }), 300, 64, 1.1], [K.makeCloud(43, 34, 9, 12, { puff: 0.13 }), 60, 52, 1.0], [K.makeCloud(44, 22, 6, 8, { puff: 0.15 }), 232, 30, 1.2], [K.makeCloud(45, 54, 8, 14, { puff: 0.1 }), 130, 22, 1.3], [K.makeCloud(46, 40, 7, 11, { puff: 0.11 }), 330, 86, 0.9], [K.makeCloud(47, 28, 6, 8, { puff: 0.13 }), 20, 78, 0.9], [K.makeCloud(48, 96, 40, 52, { skew: -0.05 }), 356, 98, 0.8]];
    // 겨울에는 큰 뭉게구름 둘을 낮고 납작한 겨울 구름으로 바꾼다 (2026-11-15)
    if (winter && !clW) clW = cl.map((c, i) => i === 0 ? [K.makeCloud(41, 140, 13, 50, { puff: 0.07 }), 150, 96, 0.8] : i === 7 ? [K.makeCloud(48, 104, 10, 36, { puff: 0.08 }), 356, 98, 0.8] : c);
    // 여름에는 큰 뭉게구름이 소나기구름으로 높이 솟는다 (2026-11-16)
    if (summer && !clU) clU = cl.map((c, i) => i === 0 ? [K.makeCloud(41, 118, 96, 112, { skew: 0.05, tall: 1.6 }), 150, 96, 0.8] : i === 7 ? [K.makeCloud(48, 96, 60, 70, { skew: -0.05, tall: 1.5 }), 356, 98, 0.8] : c);
    for (const c of (winter ? clW : summer ? clU : cl)) K.blitCloud(S, c[0], ((c[1] - t * c[3]) % 400 + 400) % 400 - 90, c[2], monsoon ? GREYCLOUD : WARM);
    // 높은 하늘의 새털구름과 비행기 구름 (장마에는 없다)
    if (!monsoon) for (let i = 0; i < 16; i++) {
      const len = 14 + Math.floor(hash(i * 5 + 1) * 34), x = Math.round(((hash(i * 9 + 2) * 300 - t * 0.6) % 300 + 300) % 300 - 50), y = 6 + Math.floor(hash(i * 7 + 3) * 34);
      S.A = 0.55; S.hline(x, y, len, '#cfe2f6'); S.A = 0.4; S.hline(x + 4, y + 1, len - 8, '#e6f0fa'); if (i % 3 === 0) { S.A = 0.5; S.hline(x + 8, y - 1, len >> 1, '#f6e6dc'); }
    }
    S.A = 1;
    if (!monsoon) { const u = (t % 80) / 80, x = Math.round(210 - u * 250), y = Math.round(58 - u * 26); for (let k = 2; k < 36; k++) { S.A = 0.75 * (1 - k / 36); S.px(x + k, Math.round(y + k * 0.1), '#ffffff'); } S.A = 1; S.px(x, y, '#ffffff'); S.px(x + 1, y, '#e0e8f4'); }
    // 먼 산
    for (let x = 0; x < W; x++) { const u = x + t * 1.6, a = HZ - 14 - 13 * PX.vnoise(u / 50, 2.2, 3) - 4 * PX.vnoise(u / 13, 1.1, 4); for (let y = Math.round(a); y < HZ; y++) S.px(x, y, y - a < 2 ? C.mtnEdge : C.mtn); }
    // 강 건너 도시. 해를 등져 가장자리만 따뜻하게 빛난다.
    if (!city) { const r = rng(77); city = []; for (let x = 0; x < 420;) { const w = 5 + (r() * 10 | 0); city.push([x, w, 5 + (Math.pow(r(), 1.6) * 26 | 0), r(), r()]); x += w + (r() < 0.2 ? 3 : 0); } }
    const off = (t * 3.2) % 420;
    for (const b of city) for (const rep of [0, 420]) {
      const x = Math.round(b[0] - off + rep);
      if (x > W || x + b[1] < 0) continue;
      const y = HZ - b[2], body = b[3] < 0.35 ? C.cityA : C.cityB;
      S.rect(x, y, b[1], b[2], body); S.hline(x, y, b[1], C.cityTop); S.vline(x, y, b[2], C.cityL); S.vline(x + b[1] - 1, y, b[2], b[3] < 0.35 ? C.cityRA : C.cityA);
      for (let yy = y + 3; yy < HZ - 1; yy += 3) for (let xx = x + 2; xx < x + b[1] - 1; xx += 2) { const hv = hash2(b[0] + xx - x, yy); if (hv < 0.5) S.px(xx, yy, hv < (monsoon ? 0.16 : 0.05) ? C.winLit : C.winDk); }
      if (b[4] > 0.8) S.vline(x + (b[1] >> 1), y - 5, 5, C.cityA);
      if (b[4] < 0.15 && b[1] > 8) { S.rect(x + 2, y - 3, b[1] - 4, 3, body); S.hline(x + 2, y - 3, b[1] - 4, C.cityTop); }
    }
    // 봄 (2026-11-15): 강 건너 둑길의 벚나무 줄. 도시 발치에 분홍 띠가 도시와 같은 빠르기로 흐른다
    if (spring || autumn) { // 가을(2026-11-16)에는 같은 둑길이 노란 은행나무 줄
      for (const rep of [0, 420]) for (let k = 0; k < 36; k++) {
        const cx = Math.round(k * 12 + (hash(k * 7 + 1) * 6 | 0) - off + rep);
        if (cx < -12 || cx > W + 12) continue;
        K.tuft(S, 300 + k, cx, HZ - 3, 6 + (hash(k * 3 + 2) * 3 | 0), 3 + (hash(k * 5 + 4) * 2 | 0), autumn ? GINKGO_FAR : BLOSSOM_FAR, 9);
      }
      for (let x = 0; x < W; x++) if (hash2(x + Math.round(off), 77) < 0.35) S.px(x, HZ - 1, '#9a6a80');   // 둑길의 나무 밑동
    }
    // 먼 강물과 먼 다리
    S.rect(0, HZ, W, 30, C.farWater[0]); S.rect(0, HZ, W, 2, C.farWater[1]); S.rect(0, HZ + 10, W, 20, C.farWater[2]);
    const bo2 = (t * 6) % 30;
    S.rect(0, HZ + 5, W, 2, C.farBridge[0]); S.hline(0, HZ + 5, W, C.farBridge[1]);
    for (let k = -1; k < 8; k++) { const x0 = Math.round(k * 30 - bo2); S.rect(x0, HZ + 7, 2, 4, C.farBridge[2]); for (let i = 1; i < 30; i++) { const a = Math.round(Math.sin(i / 30 * Math.PI) * 4); if (a > 0) S.px(x0 + i, HZ + 5 - a, C.farBridge[3]); } }
    if (!monsoon) for (let y = HZ + 2; y < HZ + 26; y++) { const half = 3 + (y - HZ) * 0.5; for (let k = 0; k < 4; k++) { const h1 = hash(y * 31 + k * 7 + Math.floor(t * 5 + k) * 13); if (h1 < 0.6) S.hline(Math.round(SUN[0] - half + h1 * half * 3.3), y, 1 + (k & 1), h1 < 0.22 ? '#fffbe8' : '#fbe6c0'); } }
    { const bx = Math.round(230 - (t * 9) % 330), by = HZ + 14; S.rect(bx, by, 9, 2, '#f4f6fa'); S.rect(bx + 2, by - 2, 4, 2, '#f4f6fa'); S.hline(bx, by + 2, 9, '#d8454c'); for (let k = 1; k < 12; k++) { S.A = 0.6 * (1 - k / 12); S.px(bx + 9 + k, by + 2, '#ffffff'); } S.A = 1; }
    // 갈매기 (전철과 나란히 난다. 장마에는 없다)
    if (!monsoon) for (let i = 0; i < 3; i++) {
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
    for (let k = -1; k < 3; k++) { const x0 = Math.round(k * 170 - po); S.rect(x0, 78, 3, 60, '#4a5478'); S.vline(x0, 78, 60, '#7c86a8'); S.hline(x0 - 11, 86, 12, '#4a5478'); S.line(x0 - 11, 86, x0, 94, '#4a5478'); S.rect(x0 - 12, 85, 2, 3, '#f2f2ec'); S.rect(x0 - 12, 98, 2, 3, '#f2f2ec'); S.hline(x0 - 12, 100, 13, '#4a5478'); }
  }

  // ───────── 다리와 가까운 강물 ─────────
  const pierX = (t, k) => Math.round(k * 300 - (t * 66) % 300 + 60);
  function under(S, t) {
    // 가까운 강물
    S.rect(0, WL - 4, W, H - WL + 4, C.nearWater[0]); S.rect(0, WL + 22, W, H, C.nearWater[1]); S.rect(0, WL + 50, W, H, C.nearWater[2]);
    if (!monsoon) for (let y = WL; y < H; y++) { const half = 5 + (y - WL) * 0.34; for (let k = 0; k < 5; k++) { const h1 = hash(y * 29 + k * 11 + Math.floor(t * 5 + k) * 7); if (h1 < 0.5) S.hline(Math.round(SUN[0] - half + h1 * half * 4), y, 2 + (k % 3), h1 < 0.16 ? '#fffbe8' : '#f6dcb4'); } }
    for (let i = 0; i < 60; i++) { const x = Math.floor((hash(i * 7) * 280 - t * (20 + hash(i) * 14)) % 280 + 280) % 280 - 40, y = WL + 2 + Math.floor(hash(i * 3 + 1) * 110); S.hline(x, y, 3 + (i % 4), Math.sin(t * 3 + i) > -0.2 ? C.rip[0] : C.rip[1]); }
    for (let i = 0; i < 70; i++) { const x = Math.floor((hash(i * 11 + 5) * 300 - t * (16 + hash(i + 3) * 10)) % 300 + 300) % 300 - 50, y = WL + 4 + Math.floor(hash(i * 5 + 2) * 116); S.hline(x, y, 5 + (i % 5) * 2, i % 3 ? C.streak[0] : C.streak[1]); if (i % 4 === 0) S.hline(x + 2, y + 1, 4 + (i % 3) * 2, C.streak[0]); }
    // 교각
    for (let k = 0; k < 2; k++) {
      const x0 = pierX(t, k);
      if (x0 > W + 30 || x0 < -50) continue;
      S.rect(x0 - 10, WL - 4, 42, 6, '#c4c0b8'); S.hline(x0 - 10, WL - 4, 42, '#eee6d8'); S.hline(x0 - 10, WL + 1, 42, '#8a8894');
      S.rect(x0, WL + 2, 22, 46, '#b6b2ac'); S.rect(x0, WL + 2, 5, 46, '#ecdcc4'); S.rect(x0 + 17, WL + 2, 5, 46, '#8a8894'); S.mul(x0, WL + 2, 22, 5, [0.7, 0.72, 0.85]);
      for (let y = WL + 12; y < WL + 46; y += 11) S.hline(x0 + 5, y, 12, '#a4a09c');
      S.rect(x0 - 4, WL + 46, 30, 6, '#9c98a0'); S.hline(x0 - 4, WL + 46, 30, '#d8ccb8'); S.hline(x0 - 6, WL + 52, 34, '#cfe0f4'); S.hline(x0 - 2, WL + 54, 26, '#a8c8ec');
    }
    // 차 밑으로 보이는 건너편 난간 (빠르게 흐른다)
    S.rect(0, BB, W, RY - BB + 2, '#9aa4c0'); S.rect(0, RY - 8, W, 10, '#7e88a8'); S.hline(0, RY - 20, W, '#dfe4ee'); S.hline(0, RY - 19, W, '#6e7898');
    { const ro = (t * 66) % 11; for (let k = -1; k < 19; k++) { const x0 = Math.round(k * 11 - ro); S.vline(x0, RY - 19, 11, '#6e7898'); } }
    // 상판과 강철 거더 (살이 뒤로 흐른다)
    S.rect(0, RY + 2, W, 6, '#c9c6c0'); S.hline(0, RY + 2, W, '#ece8dc'); S.hline(0, RY + 7, W, '#8e8a90');
    S.rect(0, RY + 8, W, 18, '#4f7890'); S.rect(0, RY + 8, W, 2, '#9cbccc'); S.rect(0, RY + 23, W, 3, '#34546c'); S.hline(0, RY + 22, W, '#7ea0b4');
    const go = (t * 66) % 20;
    for (let k = -1; k < 11; k++) { const x0 = Math.round(k * 20 - go); S.vline(x0, RY + 10, 12, '#3a5e76'); S.vline(x0 + 1, RY + 10, 12, '#6f98ac'); S.px(x0 + 6, RY + 13, '#7ea0b4'); S.px(x0 + 12, RY + 13, '#7ea0b4'); S.px(x0 + 6, RY + 19, '#3a5e76'); S.px(x0 + 12, RY + 19, '#3a5e76'); }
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
  function glass(B, x, y, w, h) { // 유리: 푸른 기와 빗금
    for (let yy = y; yy < y + h; yy++) for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) { const k = (xx + yy * 0.8) % 43; B.A = k < 3 ? 0.3 : k > 8 && k < 9.5 ? 0.18 : 0.07; B.px(xx, yy, k < 10 ? '#ffffff' : '#7fb0e8'); }
    B.A = 1;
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
    // 차체 옆면: 은빛 강판, 아래는 골이 진 판
    B.rect(0, BT, W, BB - BT, '#d6dae0'); B.rect(0, BT, W, 2, '#f2f4f6'); B.hline(0, BT + 2, W, '#b4bac6');
    for (let y = WB + 4; y < BB; y += 3) { B.hline(0, y, W, '#eef0f2'); B.hline(0, y + 1, W, '#d6dae0'); B.hline(0, y + 2, W, '#b0b6c2'); }
    B.rect(0, WB + 6, W, 7, '#2f9a8c'); B.hline(0, WB + 6, W, '#62c4b4'); B.hline(0, WB + 12, W, '#1f7468'); B.rect(0, WB + 14, W, 2, '#f08a6a');             // 노선 띠
    for (let x = 0; x < W; x += 65) { B.vline(x + 76, BT + 2, BB - BT - 2, '#b4bac6'); B.vline(x + 77, BT + 2, BB - BT - 2, '#eef0f2'); }
    for (let x = 3; x < W; x += 6) { B.px(x, BT + 5, '#b4bac6'); B.px(x, WT - 6, '#b4bac6'); }                                          // 리벳
    B.rect(0, BT + 8, W, 2, '#2f9a8c'); B.hline(0, BT + 8, W, '#62c4b4');                                                             // 창 위의 가는 띠
    for (const vx of [28, 52, 168]) { B.rect(vx, BT + 3, 9, 4, '#aab0bc'); for (let k = 0; k < 4; k++) B.vline(vx + 1 + k * 2, BT + 4, 2, '#70768e'); }  // 환기구
    { const r = rng(19); for (let i = 0; i < 26; i++) { const x = r() * W | 0; B.A = 0.22; B.vline(x, WB + 16, 6 + (r() * 22 | 0), '#8e94a6'); } B.A = 1; }   // 빗물 자국
    for (let y = BT; y < BB; y++) for (let x = 0; x < 110; x++) { const j = (y * W + x) * 3, f = 1 - x / 110; B.col[j] *= 1 + 0.07 * f; B.col[j + 1] *= 1 + 0.02 * f; B.col[j + 2] *= 1 - 0.08 * f; }   // 아침 해가 비친 쪽
    // 차체 아래: 기기함과 대차 틀
    B.rect(0, BB, W, 3, '#70768e'); B.hline(0, BB, W, '#a8aebc');
    B.rect(0, BB + 3, W, 12, '#3c4058'); for (let x = 0; x < W; x++) if (hash2(x, 3) < 0.1) B.px(x, BB + 6, '#55597c');
    for (const [ex, ew] of [[92, 34], [132, 38]]) { B.rect(ex, BB + 3, ew, 19, '#4a4e68'); B.hline(ex, BB + 3, ew, '#70748e'); B.vline(ex, BB + 3, 19, '#62667f'); B.vline(ex + ew - 1, BB + 3, 19, '#2c3044'); for (let k = ex + 4; k < ex + ew - 3; k += 4) B.vline(k, BB + 8, 9, '#34384e'); B.px(ex + ew - 4, BB + 6, '#f2c230'); }
    for (const bx of [10, 174]) { B.rect(bx, BB + 14, 70, 8, '#34384e'); B.hline(bx, BB + 14, 70, '#62667f'); B.rect(bx + 26, BB + 10, 18, 6, '#4a4e68'); B.rect(bx + 30, BB + 16, 10, 12, '#262a3e'); for (let k = 0; k < 4; k++) B.hline(bx + 31, BB + 18 + k * 3, 8, '#55597c'); }
    // 문
    const dx = DOOR[0], dw = DOOR[1];
    B.rect(dx - 2, BT + 6, dw + 4, BB - BT - 6, '#9aa0b0'); B.rect(dx, BT + 8, dw, BB - BT - 8, '#dfe2e8'); B.vline(dx, BT + 8, BB - BT - 8, '#f4f6f8'); B.vline(dx + dw - 1, BT + 8, BB - BT - 8, '#aab0bc');
    B.rect(dx + (dw >> 1) - 1, BT + 8, 2, BB - BT - 8, '#2c3044');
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
    // 건너편에 앉은 사람들
    farFace(B, 22, yb - 2, '#221e30', '#3c4878', { phone: true, topL: '#7f8cc0' }); farFace(B, 36, yb - 2, '#6a4234', '#e4d4b8', { long: true, sleep: true }); farFace(B, 62, yb - 2, '#8e8e9c', '#7a5a4a', { cap: '#2f6a58' });
    farFace(B, 156, yb - 2, '#2a2233', '#c8607c', { mask: true, phone: true }); farFace(B, 172, yb - 2, '#3a2a30', '#56688c', { phone: true }); farFace(B, 189, yb - 2, '#221e30', '#e8a030', { sleep: true });
    return B;
  }

  // 창 안에 선 사람들과 이쪽에 앉은 사람들 (주인공은 그 사이)
  function riders(S, t) {
    const yb = WB, sway = Math.sin(t * 2.1) > 0.5 ? 1 : 0;
    // 손잡이
    for (const [x0, x1] of [[WINS[0][0], WINS[0][0] + WINS[0][1]], [WINS[1][0], W]]) for (let x = x0 + 6; x < x1 - 2; x += 12) { const sx = x + (Math.sin(t * 2.1 + x * 0.4) > 0.3 ? 1 : 0); S.vline(sx, WT + 2, 5, '#e8e4d8'); S.frame(sx - 2, WT + 7, 5, 5, '#dcd6c4'); }
    // 왼쪽 창: 서서 폰을 보는 주인공
    S.clip(WINS[0][0], WT, WINS[0][1], WB - WT);
    const hx = 30 + sway, hy = FY - 69;
    const HR = winter ? K.HERO_WINTER : summer ? K.HERO_SUMMER : K.HERO, HM = winter ? K.HEROMAP_WINTER : summer ? K.HEROMAP_SUMMER : K.HEROMAP;
    S.sprite(hx, hy + 15, HR.slice(15), HM);
    S.sprite(hx, hy + (Math.sin(t * 1.4) > 0.3 ? 1 : 0), HR.slice(0, 15), HM);
    S.px(hx + 9, hy + 2, '#fff0c8'); S.px(hx + 8, hy + 3, '#fff0c8'); S.px(hx + 8, hy + 16, '#fcd088');                            // 해를 받은 가장자리
    if ((t % 4.2) < 0.15) S.px(hx + 21, hy + 8, '#d89a78');
    if (Math.floor(t * 1.2) % 3 === 0) S.px(hx + 21, hy + 24, '#f4c49c');
    if (summer) { const su = (t % 6) / 6; if (su < 0.5) { S.px(hx + 20, hy + 7 + Math.round(su * 8), '#9ad4ff'); S.px(hx + 20, hy + 6 + Math.round(su * 8), '#d8f0ff'); } }   // 여름: 관자놀이의 땀 한 방울
    if (monsoon) { S.vline(hx + 1, hy + 18, WB - hy - 18, '#1e2040'); S.vline(hx + 2, hy + 18, WB - hy - 18, '#363a68'); S.hline(hx, hy + 17, 3, '#8a6a40'); S.px(hx, hy + 18, '#8a6a40'); S.px(hx + 1, hy + 26, '#9fb4e8'); }   // 장마: 옆에 세운 접은 우산
    S.unclip();
    // 오른쪽 창: 손잡이를 잡고 선 사람 (이쪽을 봄), 그 옆에 신문 든 사람의 등
    S.clip(WINS[1][0], WT, W - WINS[1][0], WB - WT);
    { const x = 164 + sway, top = FY - 66;
      S.poly([[x - 8, yb], [x - 8, top + 17], [x - 5, top + 13], [x + 5, top + 13], [x + 8, top + 17], [x + 8, yb]], '#e4d4b8'); S.poly([[x - 8, yb], [x - 8, top + 17], [x - 5, top + 13], [x - 3, yb]], '#c4b094');
      S.poly([[x - 2, top + 13], [x + 2, top + 13], [x, top + 19]], '#fbf6ec'); S.vline(x, top + 19, yb - top - 19, '#c4b094');
      S.poly([[x + 6, top + 15], [x + 9, top + 4], [x + 12, top + 4], [x + 10, top + 18]], '#e4d4b8'); S.rect(x + 9, top + 1, 3, 3, '#f0c098');           // 손잡이 잡은 팔
      S.rect(x - 1, top + 11, 3, 2, '#d8a078'); S.ellipse(x, top + 6, 4.6, 5.4, '#f0c098');
      S.ellipse(x, top + 3, 5.2, 3.6, '#3a2a30'); S.rect(x - 6, top + 3, 2, 8, '#3a2a30'); S.rect(x + 5, top + 3, 2, 8, '#3a2a30'); S.hline(x - 4, top + 5, 9, '#3a2a30');
      S.hline(x - 3, top + 8, 2, '#2a2040'); S.hline(x + 2, top + 8, 2, '#2a2040'); S.rect(x - 3, top + 9, 7, 4, '#f4f4ee'); S.hline(x - 3, top + 12, 7, '#c8cad8');
      if (monsoon) { S.vline(x + 13, top + 9, yb - top - 9, '#1e2040'); S.vline(x + 14, top + 9, yb - top - 9, '#363a68'); S.hline(x + 12, top + 8, 3, '#8a6a40'); S.px(x + 14, top + 16, '#9fb4e8'); }   // 장마: 접은 우산
      if (summer) { // 여름: 다른 손의 부채질 (턱 옆에서 위아래로)
        const fw = Math.sin(t * 7) > 0 ? 0 : 2, fx = x - 12, fy = top + 8 + fw;
        S.rect(x - 6, top + 14, 3, 4, '#f0c098'); S.line(x - 6, top + 15, fx + 3, fy + 5, '#d8a078');
        S.poly([[fx, fy], [fx + 7, fy], [fx + 5, fy + 5], [fx + 2, fy + 5]], '#f6d24c'); S.hline(fx + 1, fy + 1, 5, '#fff4b0'); S.px(fx + 3, fy + 3, '#e8b030');
      } }
    { const x = 184, top = FY - 71;
      S.poly([[x - 9, yb], [x - 9, top + 18], [x - 6, top + 13], [x + 6, top + 13], [x + 9, top + 18], [x + 9, yb]], '#3c4878'); S.vline(x - 9, top + 18, 20, '#7f8cc0'); S.line(x - 6, top + 13, x - 9, top + 18, '#7f8cc0');
      S.rect(x - 1, top + 11, 3, 3, '#d8a078'); S.ellipse(x, top + 6, 5, 6, '#221e30'); S.px(x - 3, top + 1, '#fff0c8'); S.px(x - 4, top + 2, '#55506a'); S.rect(x + 5, top + 6, 1, 3, '#e0a078'); }
    S.unclip();
    // 이쪽에 앉은 사람들의 뒤통수 (유리에 가깝다)
    S.clip(0, WT, W, WB - WT);
    nearBack(S, 14, yb, '#2a2233', '#4a4e62', { topL: '#7c8098' }); nearBack(S, 64, yb, '#6a4234', '#c8607c', { long: true, hl: '#b07a54', topL: '#f08ca4' });
    nearBack(S, 150, yb, '#3a2a30', '#2f6a58', { bun: true, hl: '#7a5a4c', topL: '#58a088' });
    S.unclip();
    // 문: 유리에 이마를 대고 밖을 보는 학생(입김이 서린다), 옆문에는 가방 멘 사람의 등
    const dx = DOOR[0], dw = DOOR[1], l1 = dx + 4, l2 = dx + (dw >> 1) + 3;
    S.clip(l1, WT + 2, 19, WB - WT + 7);
    { const x = l1 + 9, y = FY - 61;
      S.rect(x - 8, y + 12, 17, 40, '#3a4470'); S.rect(x - 8, y + 12, 4, 40, '#f4f2ea'); S.rect(x + 5, y + 12, 4, 40, '#f4f2ea'); S.poly([[x - 3, y + 12], [x + 3, y + 12], [x, y + 18]], '#f4f2ea'); S.vline(x, y + 15, 5, '#c8404a');
      S.rect(x - 1, y + 10, 3, 2, '#d8a078'); S.ellipse(x, y + 5, 4.6, 5.4, '#f4c8a4'); S.ellipse(x, y + 2, 5.2, 3.4, '#2a2233'); S.rect(x - 5, y + 2, 2, 4, '#2a2233'); S.rect(x + 4, y + 2, 2, 4, '#2a2233');
      const bl = (t % 5.1) < 0.18; if (bl) { S.hline(x - 3, y + 6, 2, '#2a2040'); S.hline(x + 2, y + 6, 2, '#2a2040'); } else { S.px(x - 2, y + 6, '#2a2040'); S.px(x + 2, y + 6, '#2a2040'); S.px(x - 2, y + 5, '#ffffff'); S.px(x + 2, y + 5, '#ffffff'); }
      S.px(x, y + 9, '#b8707a'); S.rect(x + 5, y + 16, 3, 4, '#f4c8a4');
      const fog = (Math.sin(t * 0.9) + 1) / 2; S.A = 0.5 * fog; S.ellipse(x + 1, y + 11, 4, 2.4, '#ffffff'); S.A = 1; }
    S.unclip();
    S.clip(l2, WT + 2, 19, WB - WT + 7);
    { const x = l2 + 9, y = FY - 66;
      S.rect(x - 9, y + 13, 19, 40, '#56688c'); S.vline(x - 9, y + 13, 40, '#a8b8d8');
      S.box(x - 6, y + 15, 13, 17, '#c8a038'); S.vline(x - 6, y + 16, 15, '#e8c860'); S.hline(x - 4, y + 15, 9, '#e8c860'); S.rect(x - 3, y + 23, 7, 6, '#a07a24'); S.hline(x - 3, y + 23, 7, '#e8c860');
      S.rect(x - 1, y + 11, 3, 3, '#d49c78'); S.ellipse(x, y + 6, 5, 6, '#2a2233'); S.px(x - 3, y + 1, '#fff0c8'); S.px(x - 4, y + 2, '#55506a'); }
    S.unclip();
    if (monsoon) fogGlass(S, t);
    // 유리
    const B = S;
    for (const [wx, ww] of WINS) glass(B, wx, WT, ww, WB - WT);
    glass(B, l1, WT + 2, 19, WB - WT + 7); glass(B, l2, WT + 2, 19, WB - WT + 7);
    for (const [wx, ww] of WINS) { S.rect(wx, WT + 11, Math.min(ww, W - wx), 2, '#aab0bc'); S.hline(wx, WT + 11, Math.min(ww, W - wx), '#f2f4f6'); }
    if (summer) { // 여름: 오른쪽 창 바깥 유리에 붙은 매미 (갈색 몸통, 비치는 날개 한 쌍, 가끔 날개가 떨린다)
      const cx = WINS[1][0] + 26, cy = WT + 25, tr = (t % 2.6) < 0.2 ? 1 : 0;
      S.A = 0.5; S.poly([[cx - 1, cy + 2], [cx - 4 - tr, cy + 6], [cx - 3, cy + 12], [cx, cy + 9]], '#e8f0f4'); S.poly([[cx + 1, cy + 2], [cx + 4 + tr, cy + 6], [cx + 3, cy + 12], [cx, cy + 9]], '#e8f0f4'); S.A = 1;
      S.line(cx - 3 - tr, cy + 6, cx - 1, cy + 10, '#8a9aa4'); S.line(cx + 3 + tr, cy + 6, cx + 1, cy + 10, '#8a9aa4');
      S.rect(cx - 1, cy + 1, 3, 9, '#4a3a28'); S.rect(cx - 2, cy, 5, 4, '#5e4a30'); S.hline(cx - 1, cy + 1, 3, '#7a6240'); S.px(cx - 2, cy + 1, '#1c1a20'); S.px(cx + 2, cy + 1, '#1c1a20');
      S.px(cx - 2, cy + 5, '#2a2420'); S.px(cx + 2, cy + 5, '#2a2420'); S.px(cx - 2, cy + 7, '#2a2420'); S.px(cx + 2, cy + 7, '#2a2420');
    }
    // 배려석 표시, 차 번호, 행선 안내판
    S.rect(74, WB - 9, 7, 7, '#f08cac'); S.sprite(75, WB - 8, ['w.w.w', 'wwwww', '.www.', '..w..'], { w: '#fff0f4' });
    S.digits(138, WB + 20, '2718', '#55597c');
    S.rect(150, BT + 4, 40, 11, '#1c1e32'); S.frame(150, BT + 4, 40, 11, '#70768e');
    S.clip(151, BT + 5, 38, 9);
    { let tx = 190 - Math.floor(t * 9) % 96; tx = K.text(S, tx, BT + 5, '달빛선', '#ffb030', 's') + 4; K.text(S, tx, BT + 5, '급행', '#6ae090', 's'); }
    S.unclip();
    if (Math.floor(t * 1.4) & 1) S.rect(DOOR[0] + 22, BT + 3, 3, 2, '#ffd080');
  }

  // 장마: 김 서린 유리. 아래로 갈수록 뿌옇고, 물방울이 흘러내린 자국은 머리 위가 맑다. 왼쪽 창은 주인공이 손으로 닦은 자리가 둥글게 맑다
  function fogGlass(S, t) {
    const panes = [[WINS[0][0], WT, WINS[0][1], WB - WT], [WINS[1][0], WT, W - WINS[1][0], WB - WT], [DOOR[0] + 4, WT + 2, 19, WB - WT + 7], [DOOR[0] + (DOOR[1] >> 1) + 3, WT + 2, 19, WB - WT + 7]];
    const wipe = [WINS[0][0] + 33, WT + 15, 13];
    panes.forEach(([x, y, w, h], pi) => {
      const trails = [];
      for (let i = 0; i < (w > 30 ? 5 : 2); i++) trails.push([x + 2 + Math.floor(hash(pi * 7 + i * 13 + 1) * (w - 4)), y + ((t * (4 + i * 1.5) + hash(i * 3 + pi) * h) % (h + 14))]);
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < Math.min(W, x + w); xx++) {
        const dx = xx - wipe[0], dy = yy - wipe[1];
        if (pi === 0 && dx * dx + dy * dy < wipe[2] * wipe[2]) continue;
        let clear = false;
        for (const [tx, ty] of trails) if (xx === tx && yy < ty) { clear = true; break; }
        if (clear) continue;
        S.A = Math.min(0.74, 0.18 + (yy - y) / h * 0.62) * (0.75 + PX.vnoise(xx / 6, yy / 5, 77) * 0.4);
        S.px(xx, yy, '#d4dae2');
      }
      S.A = 1;
      for (const [tx, ty] of trails) if (ty < y + h) { S.px(tx, Math.round(ty), '#ffffff'); S.px(tx, Math.round(ty) - 1, '#eef4ff'); }
    });
  }
  // 장마: 잿빛을 덮고(해 비친 차체도 가라앉는다), 전철이 달려서 비가 거의 가로로 뒤로 흐른다
  function postRain(out, w, h) {
    for (let y = 0; y < h; y++) { const k = y < 100 ? 0.26 : y > WL ? 0.24 : 0.1; for (let x = 0; x < w; x++) { const di = (y * w + x) * 4; out[di] += (150 - out[di]) * k; out[di + 1] += (158 - out[di + 1]) * k; out[di + 2] += (176 - out[di + 2]) * k; } }
    post(out, w, h);
    for (let i = 0; i < 300; i++) {
      const near = i % 4 === 0, len = near ? 10 + Math.floor(hash(i * 11 + 5) * 6) : 5 + Math.floor(hash(i * 11 + 5) * 4);
      const span = w + 80, x0 = (((hash(i * 17 + 3) * span - T * (near ? 420 : 260)) % span) + span) % span - 40;
      const y0 = (hash(i * 23 + 7) * (h + 30) + T * (near ? 90 : 60)) % (h + 30) - 15;
      for (let k = 0; k < len; k++) {
        const px = Math.round(x0 + k), py = Math.round(y0 - k * 0.3);
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const di = (py * w + px) * 4, a = (near ? 0.55 : 0.35) * (0.4 + 0.6 * k / len);
        out[di] += (214 - out[di]) * a; out[di + 1] += (222 - out[di + 1]) * a; out[di + 2] += (238 - out[di + 2]) * a;
      }
    }
  }
  function wheels(S, t) {
    for (const cx of [24, 66, 188]) {
      S.disc(cx, RY - 10, 10.4, '#262a3e'); S.disc(cx, RY - 10, 8.4, '#8e94a6'); S.disc(cx, RY - 10, 7, '#5a5e78'); S.disc(cx, RY - 10, 2.6, '#c9cdd6');
      for (let k = 0; k < 4; k++) { const a = t * 9 + k * Math.PI / 2; S.line(cx, RY - 10, cx + Math.cos(a) * 6, RY - 10 + Math.sin(a) * 6, '#aab0bc'); }
      S.px(cx - 6, RY - 16, '#dfe3ea'); S.px(cx - 7, RY - 15, '#dfe3ea'); S.hline(cx - 9, RY - 1, 19, '#1c1e32');
    }
    S.rect(34, RY - 14, 22, 5, '#34384e'); S.hline(34, RY - 14, 22, '#62667f');
    // 집전 불꽃
    const sp = hash(Math.floor(t * 9));
    if (sp < 0.12) { S.px(89, 100, '#ffffff'); S.px(88, 99, '#c8e4ff'); S.px(90, 99, '#c8e4ff'); S.px(89, 98, '#ffffff'); S.px(87, 101, '#c8e4ff'); }
    // 바퀴 뒤로 날리는 물기 어린 빛
    for (let k = 0; k < 6; k++) { const u = (t * 3 + k / 6) % 1; S.A = 0.5 * (1 - u); S.px(Math.round(78 - u * 20 + k), RY - 2 - (k & 1), '#f2f4f6'); } S.A = 1;
  }

  // ───────── 덧그리기: 강물에 비친 다리와 전철 ─────────
  // 위 그림을 뒤집어 잔잔하게 섞는다.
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
        for (let k = 0; k < 2; k++) { const x0 = pierX(T, k); if (x >= x0 - 6 && x < x0 + 28 && y < WL + 54) blocked = true; }
        if (blocked) continue;
        const sx = clamp(x + wob, 0, w - 1), si = (sy * w + sx) * 4, di = (y * w + x) * 4;
        const k = 0.5 * rowK * (PX.vnoise(x / 30, y / 7, 9) > 0.28 ? 1 : 0.6);
        out[di] += (out[si] - out[di]) * k; out[di + 1] += (out[si + 1] - out[di + 1]) * k; out[di + 2] += (out[si + 2] - out[di + 2]) * k;
      }
    }
  }

  // 겨울 (2026-11-14): morningSubwayWinter는 겨울 옷만, morningSubwaySnow는 눈도 내린다(지붕에 눈이 얹히고 하늘이 흐리다)
  let winter = false, snow = false;
  // 봄 (2026-11-15): morningSubwaySpring은 강 건너 둑길에 벚나무 줄, 전철 곁으로 꽃잎이 뒤로 날린다. 옷은 기본
  let spring = false;
  const BLOSSOM_FAR = ['#b07090', '#cc8aa6', '#e2a6bc', '#f2c4d2', '#fbe0e8', '#fff2f6'];
  // 가을 (2026-11-16): morningSubwayAutumn은 둑길의 은행나무 줄, 전철 곁으로 은행잎이 뒤로 날린다. 옷은 기본
  let autumn = false;
  const GINKGO_FAR = ['#9a8040', '#b89848', '#d0b050', '#e4c860', '#f0dc80', '#f8eca8'];
  function postSpring(out, w, h) {
    post(out, w, h);
    for (let i = 0; i < (autumn ? 44 : 70); i++) {
      const near = i % 5 === 0, sp = near ? 22 + hash(i * 3 + 2) * 10 : 9 + hash(i * 3 + 2) * 7;
      const y = (hash(i * 23 + 7) * (h + 20) + T * sp + Math.sin(T * 2 + i) * 3) % (h + 20) - 10;
      const span = w + 60, x = (((hash(i * 17 + 3) * span - T * (near ? 52 : 30)) % span) + span) % span - 20;
      const px = Math.round(x), py = Math.round(y);
      const c = autumn ? (hash(i * 11 + 5) < 0.5 ? [236, 196, 70] : [248, 224, 120]) : hash(i * 11 + 5) < 0.5 ? [250, 190, 206] : [252, 214, 224];
      for (const [dx, dy, a] of (near ? [[0, 0, 1], [1, 0, 0.9], [0, 1, 0.6]] : [[0, 0, 0.8]])) {
        const qx = px + dx, qy = py + dy;
        if (qx < 0 || qx >= w || qy < 0 || qy >= h) continue;
        const di = (qy * w + qx) * 4;
        out[di] += (c[0] - out[di]) * a; out[di + 1] += (c[1] - out[di + 1]) * a; out[di + 2] += (c[2] - out[di + 2]) * a;
      }
    }
  }
  function snowRoof(S) {
    for (let x = 0; x < W; x++) {
      const hgt = 2 + (hash2(x * 3, 5) < 0.3 ? 1 : 0) - (hash2(x * 7, 9) < 0.2 ? 1 : 0);
      for (let j = 1; j <= hgt; j++) S.px(x, 124 - j, j === hgt ? '#ffffff' : '#dfe6f4');
    }
    for (const [ax, aw] of [[6, 52], [126, 60]]) for (let x = ax; x < ax + aw; x++) { S.px(x, 112, '#ffffff'); if (hash2(x, 21) < 0.6) S.px(x, 111, '#f2f6fc'); }
  }
  function postSnow(out, w, h) {
    // 흐린 눈 하늘: 차체 위쪽의 하늘빛을 조금 가라앉힌다
    for (let y = 0; y < h; y++) { const k = y < 100 ? 0.62 : y > WL ? 0.4 : 0.1; for (let x = 0; x < w; x++) { const di = (y * w + x) * 4; out[di] += (160 - out[di]) * k; out[di + 1] += (168 - out[di + 1]) * k; out[di + 2] += (192 - out[di + 2]) * k; } }
    post(out, w, h);
    for (let i = 0; i < 240; i++) {
      const near = i % 4 === 0, sp = near ? 34 + hash(i * 3 + 2) * 16 : 15 + hash(i * 3 + 2) * 10;
      const y = (hash(i * 23 + 7) * (h + 20) + T * sp) % (h + 20) - 10;
      const span = w + 60, x = (((hash(i * 17 + 3) * span - T * (near ? 46 : 24)) % span) + span) % span - 20 + Math.sin(T * (0.6 + hash(i * 5 + 1)) + i) * 2;   // 전철이 달려서 눈이 뒤로 흐른다
      const px = Math.round(x), py = Math.round(y);
      for (const [dx, dy, a] of (near ? [[0, 0, 1], [1, 0, 1], [0, 1, 0.9], [1, 1, 0.9], [2, 0, 0.5]] : [[0, 0, 0.85], [1, 0, 0.4]])) {
        const qx = px + dx, qy = py + dy;
        if (qx < 0 || qx >= w || qy < 0 || qy >= h) continue;
        const di = (qy * w + qx) * 4;
        out[di] += (255 - out[di]) * a; out[di + 1] += (255 - out[di + 1]) * a; out[di + 2] += (255 - out[di + 2]) * a;
      }
    }
  }
  function draw(S, t, mode) {
    spring = mode === 'spring'; monsoon = mode === 'monsoon'; summer = mode === 'summer'; autumn = mode === 'autumn'; winter = !!mode && !spring && !monsoon && !summer && !autumn; snow = mode === 'snow';
    C = monsoon ? PAL_RAIN : PAL_DAY;
    S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    back(S, t);
    under(S, t);
    K.over(S, getCar());
    if (snow) snowRoof(S);
    riders(S, t);
    wheels(S, t);
    T = t;
    return { ambient: snow ? [0.94, 0.96, 1.02] : monsoon ? [0.9, 0.92, 0.98] : summer ? [1.03, 1.01, 0.96] : [1, 1, 1], lights: [], palette: null, dither: 0, post: snow ? postSnow : spring || autumn ? postSpring : monsoon ? postRain : post };
  }
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.morningSubwaySummer = { w: W, h: H, draw: (S, t) => draw(S, t, 'summer') };   // 맑은 여름 (2026-11-16). 차 안 판은 scene-drive.js
  root.PXScenes.morningSubwayAutumn = { w: W, h: H, draw: (S, t) => draw(S, t, 'autumn') };   // 가을 (2026-11-16): 둑길의 은행나무, 날리는 은행잎
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.morningSubway = { w: W, h: H, draw: (S, t) => draw(S, t) };
  root.PXScenes.morningSubwayWinter = { w: W, h: H, draw: (S, t) => draw(S, t, 'winter') };
  root.PXScenes.morningSubwaySnow = { w: W, h: H, draw: (S, t) => draw(S, t, 'snow') };
  root.PXScenes.morningSubwaySpring = { w: W, h: H, draw: (S, t) => draw(S, t, 'spring') };
  root.PXScenes.morningSubwayRainSummer = { w: W, h: H, draw: (S, t) => draw(S, t, 'monsoon') };   // 장마 (2026-11-16). 차 안 판은 scene-drive.js
})(typeof globalThis !== 'undefined' ? globalThis : this);
