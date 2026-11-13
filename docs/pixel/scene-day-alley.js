// 장면: 맑은 날 출근길, 언덕 골목의 동네 슈퍼 (08시대). 195×422 도트.
// 목표 그림체: docs/references/dot_design* (짙은 파란 하늘, 뭉게구름, 나뭇잎 얼룩 그림자, 촘촘한 소품, 먼 도시).
// 그리는 방식
//   뒤: 하늘 → 구름 → 먼 산과 도시 (매 장 그린다)
//   앞: 건물·담·길·전봇대·나무 (한 번 그려 두고 얹는다. 나뭇잎 그림자가 흔들리는 3장)
//   맨 앞: 움직이는 것 (빨래, 새, 고양이, 주인공, 떨어지는 잎)
// 색은 팔레트로 맞추지 않고 직접 고른 색을 그대로 쓴다. 그늘은 어둡게 하면서 파랗게 민다(SH).
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng, vnoise } = PX;
  const K = PX.kit;
  const { clamp, SH, SH2, LEAF, LEAF_FAR, drawPuff, tuft, glassShine, brick, wire, wireY } = K;

  const W = 195, H = 422;
  const GY = 310;            // 건물과 담이 땅에 닿는 줄
  const BX = 110;            // 건물 오른쪽 끝
  const INK = '#1c1a34';

  // ───────── 하늘 ─────────
  const SKY_KEYS = [[0, '#1e4ca6'], [0.3, '#2f68c6'], [0.55, '#4a8cdc'], [0.78, '#74b0ea'], [1, '#b6d9f5']];
  let skyCache = null;
  function skyGrad() { return skyCache || (skyCache = K.bandSky(W, H, SKY_KEYS, 20, 236)); }

  // ───────── 구름 ─────────
  let clouds = null;
  function drawClouds(S, t) {
    if (!clouds) {
      clouds = [
        { c: K.makeCloud(202, 96, 84, 70), x: 70, y: 206, v: 0.035 },
        { c: K.makeCloud(101, 128, 112, 110, { skew: 0.08 }), x: 164, y: 244, v: 0.03 },
        { c: K.makeCloud(303, 46, 12, 16, { puff: 0.11 }), x: 146, y: 66, v: 0.1 },
        { c: K.makeCloud(404, 30, 8, 10, { puff: 0.12 }), x: 100, y: 122, v: 0.08 },
        { c: K.makeCloud(505, 24, 7, 8, { puff: 0.13 }), x: 186, y: 100, v: 0.08 },
        { c: K.makeCloud(606, 14, 4, 5, { puff: 0.16 }), x: 124, y: 82, v: 0.1 },
      ];
    }
    for (const c of clouds) {
      const span = W + 240;
      const x = ((c.x + t * c.v + 120) % span + span) % span - 120;
      K.blitCloud(S, c.c, x, c.y);
    }
  }

  // ───────── 먼 산과 도시 ─────────
  function farBuilding(S, r, x, base, w, h, c, apt) {
    const y = base - h;
    S.rect(x, y, w, h + 30, c.body);
    S.rect(x, y, 2, h + 30, c.lit);              // 햇빛 받는 왼쪽 면
    S.vline(x + w - 1, y, h + 30, c.dark);
    S.hline(x, y, w, c.lit);
    if (apt) {
      for (let yy = y + 3; yy < base + 20; yy += 3) S.hline(x + 2, yy, w - 3, c.win);
      S.rect(x + (w >> 1) - 1, y - 2, 3, 2, c.dark);
    } else {
      for (let yy = y + 3; yy < base + 20; yy += 4) for (let xx = x + 3; xx < x + w - 1; xx += 2) {
        if (r() < 0.75) S.px(xx, yy, c.win);
      }
      if (r() < 0.6) { const bw = 2 + (r() * 3 | 0); S.rect(x + 1 + (r() * (w - bw - 1) | 0), y - 2, bw, 2, c.body); }
      if (r() < 0.3) S.vline(x + 2 + (r() * (w - 3) | 0), y - 5, 5, c.dark);
    }
  }
  const FAR = [
    { base: 250, n: 15, h: [8, 24], w: [5, 10], seed: 31, c: { body: '#9bb9e7', lit: '#bcd3f1', dark: '#86a7de', win: '#89a9df' } },
    { base: 266, n: 12, h: [10, 34], w: [6, 12], seed: 32, c: { body: '#7f9fda', lit: '#a8c3ec', dark: '#6a8bcd', win: '#6b8cce' } },
    { base: 286, n: 9, h: [10, 28], w: [8, 15], seed: 33, c: { body: '#6585c8', lit: '#93b0e2', dark: '#5071b8', win: '#5274ba' } },
  ];
  function farLayer(S, L) {
    const r = rng(L.seed);
    S.rect(100, L.base - 5, 95, 40, L.c.body);
    for (let i = 0; i < L.n; i++) {
      const w = L.w[0] + (r() * (L.w[1] - L.w[0]) | 0);
      const x = 100 + Math.round((i + r() * 0.8) * (96 / L.n)) - 2;
      const apt = r() < 0.3;
      const h = (apt ? L.h[1] * 0.7 : L.h[0]) + (r() * (L.h[1] - L.h[0]) * (apt ? 0.5 : 0.7) | 0);
      farBuilding(S, r, x, L.base, w, h, L.c, apt);
    }
  }
  function drawFar(S, t) {
    // 산 두 겹
    for (let x = 96; x < W; x++) {
      const a = 226 - 16 * vnoise(x / 44, 3.1, 7) - 5 * vnoise(x / 12, 1.2, 8);
      const b = 236 - 13 * vnoise(x / 30 + 9, 4.2, 9) - 4 * vnoise(x / 9, 2.2, 10);
      const sa = vnoise((x + 1) / 44, 3.1, 7) < vnoise((x - 1) / 44, 3.1, 7); // 왼쪽을 보는 비탈
      for (let y = Math.round(a); y < 262; y++) S.px(x, y, y - a < 3 + (sa ? 3 : 0) ? '#aecaf0' : '#a0beeb');
      for (let y = Math.round(b); y < 262; y++) S.px(x, y, y - b < 2 ? '#98b6e8' : '#8cabe2');
    }
    // 산 위 송신탑
    const tx = 171, ty = Math.round(226 - 16 * vnoise(tx / 44, 3.1, 7) - 5 * vnoise(tx / 12, 1.2, 8));
    S.vline(tx, ty - 9, 9, '#8cabe2'); S.px(tx, ty - 10, '#e8788a'); S.hline(tx - 1, ty - 5, 3, '#8cabe2');

    farLayer(S, FAR[0]);
    farLayer(S, FAR[1]);
    // 고가 철길과 전철
    S.hline(100, 263, 95, '#a8c3ec'); S.hline(100, 264, 95, '#5d7ec4');
    for (let x = 104; x < W; x += 19) S.rect(x, 265, 2, 12, '#6a8bcd');
    const tt = t % 34;
    if (tt < 12) {
      const x = Math.round(84 + tt * 12);
      S.rect(x, 259, 30, 4, '#e6eef8'); S.hline(x, 259, 30, '#ffffff');
      S.hline(x, 262, 30, '#4fae8c');
      for (let k = 0; k < 9; k++) S.px(x + 2 + k * 3, 260, '#4a68ae');
      S.vline(x + 10, 259, 4, '#b8c8e4'); S.vline(x + 20, 259, 4, '#b8c8e4');
    }
    farLayer(S, FAR[2]);
  }

  // ───────── 나뭇잎 덩이 ─────────
  const CANOPY = [[14, 26, 54], [60, 10, 42], [98, -2, 28], [2, 92, 40], [22, 124, 22], [-6, 150, 26], [78, 44, 16], [48, 70, 14]];
  let canopy = null;
  function getCanopy() {
    if (!canopy) {
      canopy = K.makePuffs(71, CANOPY, 0.14, 2.0, 4.6, (x, y, q) => {
        const patch = Math.pow(vnoise(x / 17, y / 14, 41), 2.3);
        return 0.02 + patch * 1.25 + (q > 0.8 ? 0.1 : 0);
      });
    }
    return canopy;
  }

  // ───────── 작은 부품 ─────────
  function win(S, x, y, w, h, inside) {
    S.rect(x - 1, y - 1, w + 2, h + 2, '#a39caa');
    S.rect(x, y, w, h, '#fbfaf2');
    const gx = x + 2, gy = y + 2, gw = w - 4, gh = h - 4;
    S.vgrad(gx, gy, gw, gh, [[0, '#31457c'], [1, '#4a6aa8']]);
    if (inside) inside(gx, gy, gw, gh);
    glassShine(S, gx, gy, gw, gh, 0.5);
    S.hline(gx, gy, gw, '#263460');
    S.vline(x + (w >> 1), y, h, '#fbfaf2'); S.vline(x + (w >> 1) + 1, gy, gh, '#c4c4cc');
    S.rect(x - 2, y + h, w + 4, 2, '#d8d2c6'); S.hline(x - 2, y + h, w + 4, '#fbf7ea');
    S.mul(x - 1, y + h + 2, w + 4, 2, SH);
  }
  function acUnit(S, x, y) {
    S.mul(x + 3, y + 3, 18, 15, SH);
    S.rect(x, y, 18, 13, '#e8e7e1'); S.hline(x, y, 18, '#fdfcf6'); S.vline(x + 17, y, 13, '#b4b3bc'); S.hline(x, y + 12, 18, '#9e9daa');
    S.disc(x + 6.5, y + 6.5, 4.6, '#5a5e80'); S.disc(x + 6.5, y + 6.5, 3.4, '#383c5e');
    S.hline(x + 3, y + 6, 8, '#70759a'); S.vline(x + 6, y + 3, 8, '#70759a'); S.px(x + 6, y + 6, '#d0cfd6');
    for (let k = 0; k < 4; k++) S.hline(x + 13, y + 3 + k * 2, 3, '#a9a8b4');
    S.rect(x + 1, y + 13, 2, 2, '#6c6f86'); S.rect(x + 15, y + 13, 2, 2, '#6c6f86'); S.hline(x - 1, y + 15, 20, '#7d8098');
  }
  function tank(S, x, y) {
    S.rect(x + 2, y + 22, 2, 5, '#4a5068'); S.rect(x + 18, y + 22, 2, 5, '#4a5068'); S.hline(x + 1, y + 24, 20, '#5d647c');
    S.box(x, y + 2, 22, 21, '#efba32');
    S.rect(x + 2, y + 3, 4, 19, '#fbe27a'); S.vline(x + 1, y + 4, 17, '#f6d052');
    S.rect(x + 16, y + 3, 5, 19, '#c98f20'); S.vline(x + 21, y + 4, 17, '#a56c18');
    for (let k = 0; k < 4; k++) { S.hline(x + 1, y + 6 + k * 5, 20, '#cf9722'); S.hline(x + 2, y + 6 + k * 5, 4, '#e8b430'); }
    S.ellipse(x + 10.5, y + 2, 10, 2, '#f8d458'); S.hline(x + 4, y, 13, '#fdeea0');
    S.rect(x + 9, y - 2, 4, 2, '#cf9722'); S.hline(x + 9, y - 2, 4, '#f8d458');
  }
  function pot(S, x, y, w, c) { // 아래가 좁은 화분. (x, y) = 왼쪽 위
    const tones = c || ['#c8683e', '#e08a54', '#964a34'];
    S.rect(x, y, w, 2, tones[0]); S.hline(x, y, w, tones[1]);
    S.rect(x + 1, y + 2, w - 2, 5, tones[0]); S.vline(x + 1, y + 2, 5, tones[1]); S.vline(x + w - 2, y + 2, 5, tones[2]);
    S.hline(x + 1, y + 2, w - 2, tones[2]);
  }
  const HANGUL = {
    슈: ['....##.....', '....##.....', '...####....', '..##..##...', '.##....##..', '...........', '###########', '..##...##..', '..##...##..', '..##...##..'],
    퍼: ['#######..##', '.##.##...##', '.##.##...##', '.##.##.####', '.##.##.####', '.##.##...##', '#######..##', '.........##', '.........##', '.........##'],
  };
  function hangul(S, x, y, str, c) {
    for (const ch of str) {
      const g = HANGUL[ch];
      for (let r = 0; r < g.length; r++) for (let i = 0; i < g[r].length; i++) if (g[r][i] === '#') S.px(x + i, y + r, c);
      x += 14;
    }
  }

  // ───────── 앞 장면: 담 너머 ─────────
  function drawMid(B) {
    // 아랫집
    B.rect(168, 268, 27, 20, '#e6decd'); B.rect(168, 268, 27, 3, '#b9b2bb');
    B.rect(176, 273, 9, 7, '#39508a'); B.frame(176, 273, 9, 7, '#f6f3e8'); B.vline(180, 273, 7, '#f6f3e8');
    B.poly([[163, 269], [171, 257], [196, 257], [196, 269]], '#c96f58');
    for (let y = 258; y < 269; y += 2) B.hline(163, y + 1, 34, '#a9564a');
    B.poly([[158, 270], [163, 270], [171, 258], [171, 256]], '#e7a183');
    B.hline(171, 256, 25, '#edb294'); B.hline(162, 269, 34, '#8e4744');
    B.rect(184, 249, 9, 8, '#3d76c6'); B.vline(185, 250, 6, '#6fa4e6'); B.vline(192, 250, 7, '#2a569e'); B.hline(184, 249, 9, '#8fbaf0');
    // 나무 꼭대기
    tuft(B, 12, 128, 284, 12, 6, LEAF_FAR, 26);
    tuft(B, 13, 152, 281, 10, 8, LEAF_FAR, 30);
    tuft(B, 14, 166, 285, 7, 5, LEAF_FAR, 14);
    tuft(B, 15, 193, 280, 6, 7, LEAF_FAR, 14);
  }

  // ───────── 앞 장면: 낮은 담 ─────────
  function drawWall(B) {
    const x0 = 106, y0 = 288;
    B.rect(x0, y0, W - x0, GY - y0, '#cdc9c3');
    for (let y = y0, k = 0; y < GY; y += 6, k++) {
      B.hline(x0, y, W - x0, '#e0dcd4');
      B.hline(x0, y + 5, W - x0, '#a29fad');
      for (let x = x0 + (k & 1 ? 7 : 1); x < W; x += 13) { B.vline(x, y, 5, '#aeabb6'); B.vline(x + 1, y + 1, 4, '#dcd8d0'); }
    }
    for (let y = y0; y < GY; y++) for (let x = x0; x < W; x++) {
      const hv = hash2(x * 5 + 2, y * 3 + 9);
      if (hv < 0.04) B.px(x, y, '#bbb7b6');
    }
    const r = rng(8);
    for (let i = 0; i < 6; i++) { B.A = 0.35; B.vline(x0 + (r() * 88 | 0), y0, 4 + (r() * 12 | 0), '#8f8c9e'); } B.A = 1;
    // 갓돌
    B.rect(x0 - 1, 284, W - x0 + 1, 4, '#e3dfd4'); B.hline(x0 - 1, 284, W - x0 + 1, '#fbf8ee'); B.hline(x0 - 1, 287, W - x0 + 1, '#a09dab');
    B.mul(x0, 288, W - x0, 2, SH);
    // 밑동의 이끼와 풀
    for (let x = x0; x < W; x++) { const hv = hash2(x, 77); if (hv < 0.5) B.px(x, GY - 1, hv < 0.2 ? '#5f8f58' : '#86a868'); if (hv < 0.12) B.px(x, GY - 2, '#6f9c5c'); }
  }

  // ───────── 앞 장면: 건물 ─────────
  function drawRoof(B) {
    // 옥탑방
    B.rect(2, 152, 44, 26, '#e2e9d8');
    for (let y = 156; y < 178; y += 5) B.hline(2, y, 44, '#d2dccc');
    B.rect(10, 158, 14, 12, '#fbfaf2'); B.vgrad(11, 159, 12, 10, [[0, '#31457c'], [1, '#4a6aa8']]); glassShine(B, 11, 159, 12, 10, 0.5); B.vline(17, 158, 12, '#fbfaf2');
    B.rect(31, 158, 10, 20, '#2f8a7a'); B.frame(31, 158, 10, 20, '#1e6460'); B.rect(33, 160, 6, 6, '#56b09a'); B.px(39, 169, '#f8d850');
    B.rect(0, 148, 50, 4, '#7f879a'); B.hline(0, 148, 50, '#aeb5c2'); B.hline(0, 151, 50, '#555d76');
    B.mul(2, 152, 44, 3, SH);
    // 빨래 장대
    B.vline(88, 156, 22, '#6a7390'); B.vline(108, 156, 22, '#6a7390');
    // 난간 위 화분
    pot(B, 48, 171, 7); tuft(B, 21, 51, 168, 4, 4, LEAF, 9);
    B.px(50, 165, '#f47a8c'); B.px(53, 167, '#f8a0b0'); B.px(49, 168, '#f47a8c');
    // 난간
    B.rect(0, 178, BX, 8, '#dcd5c5'); B.hline(0, 178, BX, '#faf5e6'); B.hline(0, 179, BX, '#ebe4d2');
    B.hline(0, 184, BX, '#bab2b0'); B.hline(0, 185, BX, '#958ea0');
    for (let x = 14; x < BX; x += 27) B.vline(x, 180, 4, '#c9c1b6');
  }

  function drawFacade(B) {
    const y0 = 186, y1 = 238;
    B.rect(0, y0, BX, y1 - y0, '#f0e7d0');
    for (let y = y0; y < y1; y++) for (let x = 0; x < BX; x++) {
      const hv = hash2(x * 3 + 7, y * 5 + 1);
      if (hv < 0.04) B.px(x, y, '#e4dac3'); else if (hv > 0.975) B.px(x, y, '#faf4e2');
    }
    for (let y = y0 + 12; y < y1; y += 13) B.hline(0, y, BX, '#ddd3bc');
    const r = rng(5);
    for (let i = 0; i < 10; i++) { B.A = 0.55; B.vline(r() * 108 | 0, y0, 5 + (r() * 18 | 0), '#d3c8b6'); } B.A = 1;
    B.mul(0, y0, BX, 3, SH2);
    B.rect(BX - 2, y0, 2, y1 - y0, '#d5cbb9');

    // 빗물받이 홈통
    B.rect(46, 186, 3, 52, '#b9bfca'); B.vline(46, 186, 52, '#dfe3ea'); B.vline(48, 186, 52, '#8d93a6');
    B.hline(45, 200, 5, '#7d8399'); B.hline(45, 226, 5, '#7d8399');
    B.mul(49, 186, 2, 52, SH2);

    // 창 A: 커튼과 꽃 상자
    win(B, 9, 196, 32, 27, (gx, gy, gw, gh) => {
      B.rect(gx, gy, 9, gh, '#efe6d8'); for (let k = 0; k < 3; k++) B.vline(gx + 2 + k * 3, gy, gh, '#d6cbc2');
      B.rect(gx + gw - 6, gy, 6, gh, '#e6dccf'); B.vline(gx + gw - 4, gy, gh, '#cbbfb8');
    });
    B.rect(11, 219, 28, 5, '#8a5a3c'); B.hline(11, 219, 28, '#b17a50'); B.hline(11, 223, 28, '#653f30');
    tuft(B, 22, 25, 216, 13, 3, LEAF, 22);
    for (const [fx, fy] of [[14, 214], [19, 216], [24, 213], [29, 215], [34, 214], [37, 216], [17, 213], [31, 213]]) { B.px(fx, fy, '#e8485a'); B.px(fx + 1, fy, '#f47a80'); }

    // 창 B: 열린 창과 널어 둔 이불
    win(B, 53, 196, 30, 27, (gx, gy, gw, gh) => { B.rect(gx + 13, gy, gw - 13, gh, '#232a52'); B.rect(gx + 15, gy + 12, 7, gh - 12, '#3d4672'); });
    B.rect(57, 220, 21, 13, '#f2a0a8'); B.hline(57, 220, 21, '#fbc4c4');
    for (let y = 222; y < 233; y += 3) for (let x = 58 + ((y / 3 | 0) & 1) * 2; x < 77; x += 4) B.px(x, y, '#fbe6dc');
    B.vline(57, 221, 12, '#d67e8e'); B.vline(77, 221, 12, '#d67e8e'); B.hline(57, 232, 21, '#c96a80');
    B.vline(64, 224, 9, '#e58c98'); B.vline(71, 223, 10, '#e58c98');
    B.mul(58, 233, 22, 2, SH);

    // 실외기
    acUnit(B, 87, 204);
    B.vline(96, 197, 7, '#c9c8cc'); B.hline(96, 197, 6, '#c9c8cc');

    // 노란 가스관과 계량기
    B.vline(105, 188, 50, '#e8b830'); B.vline(106, 188, 50, '#b8861e');
    B.hline(84, 229, 22, '#e8b830'); B.hline(84, 230, 22, '#b8861e');
    B.rect(89, 224, 8, 9, '#aeb4c2'); B.hline(89, 224, 8, '#d6dae2'); B.rect(91, 226, 4, 3, '#f4f4ec'); B.vline(96, 225, 8, '#7f8598');
    B.mul(90, 233, 9, 2, SH);

    // 층 사이 띠
    B.rect(0, 238, BX, 3, '#bdb6b4'); B.hline(0, 238, BX, '#dcd6cc'); B.hline(0, 240, BX, '#8f899c');
  }

  function drawShop(B) {
    // 간판
    B.rect(2, 241, 106, 12, '#fffaea'); B.frame(2, 241, 106, 12, '#3a3458');
    B.rect(3, 242, 17, 10, '#2c8a68');
    B.sprite(7, 243, ['...ww....', '....w.ww.', '..wwwww..', '.wwwwwww.', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '...w.w...'], { w: '#fffaea' });
    hangul(B, 26, 242, '슈퍼', '#d23240');
    // 간판의 물건 그림: 병, 아이스크림, 빵
    B.rect(60, 244, 3, 7, '#3f9a6c'); B.px(61, 243, '#3f9a6c'); B.hline(60, 247, 3, '#fffaea');
    B.rect(68, 247, 3, 4, '#e0a860'); B.disc(69.5, 245.5, 2, '#f08ca0'); B.px(69, 244, '#fbc0c8');
    B.rect(76, 246, 7, 4, '#d89a4c'); B.hline(77, 245, 5, '#eebc70'); B.hline(76, 249, 7, '#b0763a');
    B.rect(89, 243, 16, 8, '#2f62c0'); B.digits(91, 245, '365', '#fffaea');
    B.mul(2, 253, 108, 1, SH);

    // 가게 벽과 기둥
    B.rect(0, 254, BX, GY - 254, '#e9e0cb');
    brick(B, 0, 264, 7, GY - 264);
    brick(B, 104, 264, 6, GY - 264);
    brick(B, 7, 297, 36, 13);

    // 진열창
    {
      const x = 9, y = 268, w = 33, h = 29;
      B.rect(x, y, w, h, '#cfd2da'); B.hline(x, y, w, '#f0f2f6');
      const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2;
      B.rect(gx, gy, gw, gh, '#362c48');
      B.hline(gx, gy + 1, gw, '#f6f0c8'); B.hline(gx, gy + 2, gw, '#8a7c70'); // 형광등
      const r = rng(9), cols = ['#e06a58', '#efc24c', '#62b078', '#5a94dc', '#ee9648', '#e8e4d8', '#c468ac', '#58b8b8'];
      for (let s = 0; s < 3; s++) {
        const sy = gy + 11 + s * 8;
        B.hline(gx, sy, gw, '#8f6f5c'); B.hline(gx, sy + 1, gw, '#4f3c48');
        for (let px = gx + 1; px < gx + gw - 2;) {
          const pw = 2 + (r() * 2 | 0), ph = 3 + (r() * 3 | 0), c = cols[r() * cols.length | 0];
          B.rect(px, sy - ph, pw, ph, c); B.hline(px, sy - ph + 1, pw, '#fbf7ea');
          px += pw + 1;
        }
      }
      B.mul(gx, gy + 3, gw, gh - 3, [0.86, 0.84, 0.92]);
      B.rect(gx + 1, gy + 14, 8, 10, '#f6d24c'); B.hline(gx + 2, gy + 16, 6, '#d23240'); B.hline(gx + 2, gy + 18, 4, '#d23240'); B.rect(gx + 2, gy + 20, 6, 3, '#d23240');
      glassShine(B, gx, gy, gw, gh, 0.32);
    }

    // 문
    {
      const x = 44, y = 267, w = 19, h = GY - 267;
      B.rect(x, y, w, h, '#d6d9e0'); B.vline(x, y, h, '#f2f4f8'); B.vline(x + w - 1, y, h, '#9a9eb0');
      const gx = x + 2, gy = y + 2, gw = w - 4, gh = h - 10;
      B.rect(gx, gy, gw, gh, '#30284a');
      B.rect(gx, gy + 18, gw, gh - 18, '#6f4c4e'); B.hline(gx, gy + 18, gw, '#a3745c'); // 계산대
      B.rect(gx + 2, gy + 12, 5, 6, '#c9c8cc'); B.rect(gx + 3, gy + 13, 3, 2, '#7fd0d8');   // 계산기
      B.rect(gx + 9, gy + 6, 5, 5, '#e8b060'); B.rect(gx + 9, gy + 12, 5, 6, '#d8707a');    // 주인 아주머니
      B.rect(gx + 9, gy + 4, 5, 3, '#4a3a4a');
      glassShine(B, gx, gy, gw, gh, 0.3);
      B.rect(x + 2, y + h - 8, w - 4, 8, '#b4b8c4'); B.hline(x + 2, y + h - 8, w - 4, '#8d91a4');
      B.rect(x + w - 5, y + 18, 2, 11, '#fbfaf2'); B.vline(x + w - 3, y + 19, 10, '#8d91a4');
      B.rect(x + 4, y + 13, 5, 3, '#d23240'); B.hline(x + 5, y + 14, 3, '#fffaea');
    }

    // 음료 냉장고
    {
      const x = 66, y = 269, w = 21, h = GY - 269;
      B.mul(x + w, y + 6, 3, h - 6, SH);
      B.rect(x, y, w, h, '#eef0f2'); B.vline(x, y, h, '#ffffff'); B.vline(x + w - 1, y, h, '#a9adbd'); B.vline(x + w - 2, y, h, '#cdd0da');
      B.rect(x + 1, y + 1, w - 3, 6, '#2f62c0'); B.hline(x + 1, y + 1, w - 3, '#5a8ae0');
      B.sprite(x + 3, y + 2, ['w.w.w.w.w.w.w', '.w.w.w.w.w.w.', 'wwwwwwwwwwwww'], { w: '#dceafa' });
      const gx = x + 2, gy = y + 8, gw = w - 5, gh = 27;
      B.rect(gx - 1, gy - 1, gw + 2, gh + 2, '#8e93a8');
      B.rect(gx, gy, gw, gh, '#e9f5fb');
      const rows = [['#3e9c64', '#3e9c64', '#58b47a', '#3e9c64', '#e6f0e8'], ['#d83a40', '#d83a40', '#f08a34', '#f08a34', '#2c2a44'], ['#f6d24c', '#f6d24c', '#fbf3d0', '#f6a0b0', '#f6a0b0'], ['#3f78d0', '#3f78d0', '#8a5cc0', '#58b8b8', '#58b8b8']];
      for (let s = 0; s < 4; s++) {
        const sy = gy + 6 + s * 7;
        B.hline(gx, sy, gw, '#aab8cc');
        for (let k = 0; k < 5; k++) {
          const bx = gx + 1 + k * 3, c = rows[s][k];
          B.rect(bx, sy - 4, 2, 4, c); B.px(bx, sy - 5, s === 1 ? c : '#f4f6f0'); B.px(bx, sy - 3, '#ffffff');
        }
      }
      glassShine(B, gx, gy, gw, gh, 0.28);
      B.vline(gx + gw, gy + 6, 12, '#5d6480');
      B.rect(x + 1, y + h - 5, w - 3, 4, '#6f7690'); for (let k = 0; k < 6; k++) B.vline(x + 3 + k * 3, y + h - 5, 4, '#474d68');
    }

    // 아이스크림 냉동고와 뽑기
    {
      const x = 89, y = 291, w = 20, h = GY - 291;
      B.rect(x, y, w, h, '#f2f3f0'); B.vline(x, y, h, '#ffffff'); B.vline(x + w - 1, y, h, '#a9adbd');
      B.rect(x, y, w, 3, '#6fb0e0'); B.hline(x, y, w, '#b6dcf4'); B.vline(x + 10, y, 3, '#3f78b8');
      B.rect(x + 2, y + 6, w - 4, 8, '#f6d24c'); B.frame(x + 2, y + 6, w - 4, 8, '#d23240');
      B.rect(x + 4, y + 8, 2, 4, '#f08ca0'); B.rect(x + 8, y + 8, 2, 4, '#8a5a3c'); B.rect(x + 12, y + 8, 2, 4, '#62b078'); B.px(x + 4, y + 8, '#fbd0d8');
      B.hline(x, y + h - 2, w, '#c4c7d0'); B.hline(x, y + h - 1, w, '#70768e');
      // 뽑기 두 대
      for (const [gx, c, c2] of [[91, '#d83a40', '#f47868'], [100, '#3f78d0', '#78a8f0']]) {
        B.rect(gx, 284, 7, 7, c); B.vline(gx, 284, 7, c2); B.rect(gx + 2, 287, 3, 2, '#2c2a44');
        B.box(gx, 277, 7, 7, '#dff0fa'); B.px(gx + 1, 278, '#ffffff');
        B.px(gx + 2, 280, '#f6d24c'); B.px(gx + 4, 279, '#f47868'); B.px(gx + 3, 282, '#62b078'); B.px(gx + 5, 281, '#8a5cc0'); B.px(gx + 1, 282, '#f08a34');
        B.hline(gx, 276, 7, c);
      }
      B.rect(90, 266, 9, 8, '#fbf7ea'); B.hline(91, 268, 7, '#9a98a8'); B.hline(91, 270, 5, '#9a98a8'); B.hline(91, 272, 6, '#9a98a8'); // 벽보
    }

    // 차양 (줄무늬, 물결 단)
    {
      const ay = 253;
      for (let x = 0; x < 112; x++) {
        const s = Math.floor((x + 3) / 6) & 1;
        const c = s ? ['#f8f2de', '#dcd3c2', '#fffcf0'] : ['#2f9270', '#1d6c58', '#52b48a'];
        B.vline(x, ay, 10, c[0]); B.px(x, ay, c[2]); B.px(x, ay + 9, c[1]);
        const k = (x + 3) % 6, len = (k === 0 || k === 5) ? 1 : (k === 1 || k === 4) ? 2 : 3;
        B.vline(x, ay + 10, len, c[0]); B.px(x, ay + 10 + len - 1, c[1]);
      }
      B.mul(0, ay + 10, 112, 1, [0.86, 0.86, 0.94]);
    }
    // 차양 그늘
    for (let y = 264; y < 281; y++) for (let x = 0; x < 112; x++) {
      const j = (y * W + x) * 3;
      if (y < 266 && B.col[j] > 200 && B.col[j + 1] > 180 && (x + 3) % 6 > 0) continue;
      if (y > 277 && ((x + y * 2) % 4 < y - 277)) continue;
      B.col[j] *= SH[0]; B.col[j + 1] *= SH[1]; B.col[j + 2] *= SH[2];
    }

    // 문 앞 발판
    B.rect(45, GY - 1, 17, 2, '#4f7f6c'); B.hline(45, GY - 1, 17, '#6fa088');
  }

  // 가게 앞 물건 (그림자를 받는 것)
  function drawGoods(B) {
    // 노란 상자의 대파와 배추
    B.rect(10, 300, 15, 10, '#edb632'); B.frame(10, 300, 15, 10, '#b27e1c'); B.hline(11, 301, 13, '#fbd65c');
    for (let k = 0; k < 4; k++) B.vline(12 + k * 3, 303, 6, '#c08e22');
    for (let k = 0; k < 5; k++) { B.vline(11 + k * 3, 292 - (k & 1), 8, '#4e9a52'); B.vline(12 + k * 3, 293 - (k & 1), 7, '#86c066'); B.px(12 + k * 3, 299, '#f2f4e4'); }
    // 빨간 상자의 사과
    B.rect(27, 302, 15, 8, '#d23c40'); B.frame(27, 302, 15, 8, '#8f2230'); B.hline(28, 303, 13, '#f06a5c');
    for (let k = 0; k < 3; k++) B.vline(30 + k * 4, 305, 4, '#a82c38');
    for (const [ax, ay] of [[29, 299], [33, 298], [37, 299], [31, 296], [35, 296]]) { B.disc(ax + 0.5, ay + 0.5, 1.6, '#e24a40'); B.px(ax, ay, '#fb9a80'); B.px(ax + 1, ay - 2, '#5a7a3c'); }
    // 귤 상자
    B.rect(28, 287, 12, 7, '#c69a62'); B.hline(28, 287, 12, '#e2bc84'); B.vline(39, 288, 6, '#9a7044'); B.hline(28, 293, 12, '#9a7044');
    for (let k = 0; k < 5; k++) { B.px(29 + k * 2, 286, '#f6a030'); B.px(30 + k * 2, 285, '#fbc050'); }
    // 왼쪽 큰 화분
    pot(B, -1, 300, 9, ['#8f98a8', '#b9c0cc', '#666e84']);
    B.rect(0, 307, 7, 3, '#8f98a8');
    tuft(B, 31, 3, 293, 6, 8, LEAF, 22);
    // 담 밑 스티로폼 텃밭 (상추, 고추)
    for (const [x, w] of [[166, 14], [182, 13]]) {
      B.rect(x, 303, w, 8, '#f4f2ea'); B.hline(x, 303, w, '#ffffff'); B.vline(x + w - 1, 304, 7, '#c4c2cc'); B.hline(x, 310, w, '#b0aebc');
      B.hline(x + 1, 306, w - 2, '#dddbd8');
    }
    tuft(B, 41, 172, 300, 6, 3, LEAF, 12); tuft(B, 42, 188, 298, 5, 5, LEAF, 13);
    for (const [fx, fy] of [[186, 297], [190, 299], [188, 301], [192, 296]]) B.vline(fx, fy, 2, '#e23c40');
    B.vline(188, 290, 12, '#8a9a70');
    // 길에 떨어진 잎
    const r = rng(23);
    for (let i = 0; i < 16; i++) {
      const x = 2 + (r() * 150 | 0), y = 319 + (r() * 44 | 0);
      B.px(x, y, r() < 0.5 ? '#7ea556' : '#aac46a'); if (r() < 0.5) B.px(x + 1, y, '#56894a');
    }
  }

  // ───────── 앞 장면: 길 ─────────
  function drawGround(B) {
    // 건물 앞 턱
    B.rect(0, GY, W, 7, '#d8d1c4'); B.hline(0, GY, W, '#bfb8b2');
    for (let x = 9; x < W; x += 17) B.vline(x, GY + 1, 5, '#bab3ae');
    B.hline(0, GY + 5, W, '#f0eadc'); B.hline(0, GY + 6, W, '#8f8a9a');
    // 길
    const y0 = GY + 7;
    B.rect(0, y0, W, H - y0, '#b9afa6');
    for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
      const hv = hash2(x * 7 + 3, y * 11 + 5);
      const big = vnoise(x / 22, y / 9, 61);
      if (hv < 0.06) B.px(x, y, '#a69d98'); else if (hv > 0.94) B.px(x, y, '#cbc2b6');
      else if (big > 0.68 && hv < 0.5) B.px(x, y, '#b0a69f');
    }
    B.mul(0, y0, W, 2, SH2);
    // 닳은 흰 줄
    for (let x = 0; x < W; x++) { const hv = hash2(x, 5); if (hv > 0.16) B.px(x, 323, '#f0ece0'); if (hv > 0.3) B.px(x, 324, '#e4dfd4'); }
    // 금
    const r = rng(17);
    let cx = 126, cy = 329;
    for (let i = 0; i < 40; i++) { B.px(cx, cy, '#8f8790'); cx += r() < 0.7 ? 1 : 0; cy += r() < 0.45 ? 1 : 0; }
    // 맨홀
    B.ellipse(92, 340, 9, 3.4, '#8a8590'); B.ellipse(92, 340, 7.5, 2.5, '#9f99a0');
    B.hline(86, 340, 13, '#827c8a'); B.hline(88, 338, 9, '#b1aaae'); B.hline(88, 342, 9, '#827c8a');
    // 배수구
    B.rect(120, GY + 2, 12, 4, '#6a6880'); for (let k = 0; k < 4; k++) B.vline(121 + k * 3, GY + 2, 4, '#3f3e58');
  }

  // ───────── 나뭇잎 그림자 ─────────
  function leafShadow(B, sway) {
    const m = new Uint8Array(W * H);
    for (let y = 148; y < H; y++) for (let x = 0; x < W; x++) {
      let e;
      if (y < GY) { if (x >= BX + 2) continue; e = 1.25 - x / 118 - (y - 150) / 170; }
      else e = 0.05 + (y - GY) / 60 - x / 120 + 0.25 * vnoise(x / 30, y / 30, 5);
      if (e <= 0.05) continue;
      if (K.dapple(x + sway, y + sway * 0.5) >= 1.0 - clamp(e, 0, 1) * 0.74) m[y * W + x] = 1;
    }
    K.shade(B, m, SH);
  }

  // ───────── 전봇대와 전깃줄 ─────────
  const POLE_X = 113;
  const WIRES = [
    [105, 67, 230, 44, 9], [111, 67, 230, 52, 10], [125, 67, 230, 60, 9],
    [105, 67, -30, 50, 7], [125, 67, -30, 60, 8],
    [115, 122, 230, 118, 9], [115, 125, 230, 124, 10], [115, 122, -30, 128, 7],
  ];
  function drawPole(B) {
    const x = POLE_X;
    // 길에 지는 그림자
    for (let k = 0; k < 74; k++) B.mul(x + 5 + k, GY + 4 + Math.round(k * 0.5), 1, 2, SH);
    for (const w of WIRES) wire(B, w[0], w[1], w[2], w[3], w[4], '#252848');
    wire(B, 115, 150, 100, 186, 3, '#252848'); wire(B, 115, 146, 50, 150, 2, '#252848');
    // 기둥
    B.rect(x, 60, 5, GY + 2 - 60, '#b4b6c0'); B.vline(x, 60, GY + 2 - 60, '#e2e4e8'); B.vline(x + 1, 60, GY + 2 - 60, '#cfd1d8');
    B.vline(x + 3, 60, GY + 2 - 60, '#9395a8'); B.vline(x + 4, 60, GY + 2 - 60, '#6f7290');
    for (let y = 80; y < GY; y += 23) B.hline(x, y, 5, '#8a8ca2');
    // 가로대와 애자
    B.rect(102, 68, 27, 2, '#4a4e6c'); B.hline(102, 68, 27, '#7a7e9a');
    B.rect(105, 76, 21, 2, '#4a4e6c'); B.hline(105, 76, 21, '#7a7e9a');
    for (const ix of [104, 110, 120, 126]) { B.rect(ix, 65, 2, 3, '#f2f2ec'); B.px(ix + 1, 66, '#b9b8c4'); }
    for (const ix of [107, 123]) { B.rect(ix, 73, 2, 3, '#f2f2ec'); }
    // 변압기
    B.rect(119, 84, 10, 17, '#9fa3b4'); B.vline(119, 84, 17, '#d0d3dc'); B.vline(120, 84, 17, '#bbbeca'); B.rect(126, 84, 3, 17, '#70748e');
    B.hline(119, 84, 10, '#dcdee4'); B.hline(119, 89, 10, '#7d819a'); B.hline(119, 96, 10, '#7d819a'); B.hline(119, 100, 10, '#5a5e7a');
    B.rect(121, 80, 2, 4, '#f2f2ec'); B.rect(125, 80, 2, 4, '#f2f2ec'); B.hline(117, 92, 2, '#4a4e6c');
    wire(B, 122, 80, 120, 69, -1, '#252848'); wire(B, 126, 80, 126, 69, 0, '#252848');
    // 통신함과 감아 둔 줄
    B.rect(109, 132, 5, 9, '#34385a'); B.vline(109, 132, 9, '#5a5e80');
    for (let a = 0; a < 40; a++) { const q = a / 40 * 6.283; B.px(Math.round(123 + Math.cos(q) * 4.5), Math.round(130 + Math.sin(q) * 5), '#252848'); }
    B.hline(118, 125, 4, '#252848');
    // 가로등
    B.rect(118, 160, 12, 2, '#70748e'); B.hline(118, 160, 12, '#a9adbd'); B.rect(127, 162, 7, 3, '#5a5e7a'); B.hline(128, 165, 5, '#f4efcf');
    // 속도 표지판
    B.disc(115.5, 196.5, 6.2, '#d83a40'); B.disc(115.5, 196.5, 4.4, '#fffaea'); B.digits(112, 194, '30', '#1c1a34');
    // 번호판, 벽보, 노란 띠
    B.rect(x, 228, 5, 6, '#3f78d0'); B.hline(x + 1, 230, 3, '#dceafa'); B.hline(x + 1, 232, 3, '#dceafa');
    B.rect(x, 250, 5, 9, '#f4eed8'); B.hline(x + 1, 252, 3, '#d86a78'); B.hline(x + 1, 254, 3, '#9a98a8'); B.hline(x + 1, 256, 2, '#9a98a8');
    for (let y = 286; y < 306; y++) for (let k = 0; k < 5; k++) B.px(x + k, y, ((y + k) >> 2) & 1 ? '#f2c230' : '#2c2a44');
    B.vline(x, 286, 20, '#fbe27a'); B.px(x, 290, '#55526a'); B.px(x, 294, '#fbe27a');
    B.rect(x - 1, GY, 7, 2, '#8f8c9e');
  }

  // ───────── 나무 ─────────
  function drawCanopy(B) {
    // 가지
    const br = (pts, wd) => { for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < wd; k++) { B.line(pts[i][0], pts[i][1] + k, pts[i + 1][0], pts[i + 1][1] + k, k === 0 ? '#5d4250' : '#2e2030'); } };
    br([[-2, 66], [22, 58], [50, 50], [74, 44], [92, 36]], 3);
    br([[22, 58], [28, 84], [24, 112], [18, 138]], 3);
    br([[50, 50], [56, 66], [52, 78]], 2);
    br([[74, 44], [86, 52]], 1); br([[60, 46], [70, 26], [84, 14]], 2); br([[28, 84], [42, 92]], 1);
    for (const p of getCanopy()) drawPuff(B, p, LEAF);
  }

  // ───────── 앞 장면 3장 (그림자 흔들림) ─────────
  let base = null;
  const fronts = [null, null, null];
  function getFront(ph) {
    if (fronts[ph]) return fronts[ph];
    if (!base) {
      base = K.layer(W, H);
      drawMid(base); drawWall(base); drawRoof(base); drawFacade(base); drawShop(base); drawGround(base); drawGoods(base);
    }
    const B = new PX.Surface(W, H);
    B.col.set(base.col); B.lit.set(base.lit);
    leafShadow(B, ph - 1);
    tank(B, 58, 152);
    drawPole(B);
    drawCanopy(B);
    fronts[ph] = B;
    return B;
  }
  // ───────── 움직이는 것 ─────────
  function laundry(S, t) {
    S.hline(88, 157, 21, '#3a3e60');
    const items = [[90, 7, 10, '#fbf7ea', '#d8d6dc'], [98, 5, 12, '#5a94dc', '#3f72bc'], [104, 4, 8, '#f6a0b0', '#d87a90']];
    items.forEach((it, i) => {
      for (let r = 0; r < it[2]; r++) {
        const off = Math.round(Math.sin(t * 1.7 + i * 1.3 + r * 0.25) * (r / it[2]) * 1.6);
        S.hline(it[0] + off, 158 + r, it[1], it[3]);
        S.px(it[0] + off + it[1] - 1, 158 + r, it[4]);
      }
      S.px(it[0], 157, '#f6d24c'); S.px(it[0] + it[1] - 1, 157, '#f6d24c');
    });
  }
  function shimmer(S, t) {
    const ps = getCanopy();
    for (let i = ps.length - 1; i >= 0; i -= 3) {
      const p = ps[i];
      if (p.l < 0.45) break;
      const k = Math.sin(t * 1.3 + p.ph);
      if (k > 0.55) drawPuff(S, p, LEAF, 1);
    }
  }
  function birds(S, t) {
    const w = WIRES[1];
    const list = [[146, 0], [153, 1.7], [176, 3.1]];
    for (const [bx, ph] of list) {
      const y = Math.round(wireY(w[0], w[1], w[2], w[3], w[4], bx)) - 1;
      const hop = (Math.sin(t * 0.9 + ph) > 0.96) ? 1 : 0;
      const turn = Math.sin(t * 0.5 + ph * 2) > 0;
      S.rect(bx, y - 2 - hop, 4, 3, '#8a6a58'); S.hline(bx, y - hop, 3, '#e6dccb');
      S.px(turn ? bx + 3 : bx, y - 3 - hop, '#5a4248'); S.px(turn ? bx + 4 : bx - 1, y - 2 - hop, '#f0b040');
      S.px(turn ? bx - 1 : bx + 4, y - 1 - hop, '#5a4248');
    }
    // 가끔 가로질러 나는 새
    const ft = (t % 23) / 23;
    if (ft < 0.3) {
      const u = ft / 0.3, x = Math.round(200 - u * 150), y = Math.round(150 - u * 60 + Math.sin(u * 9) * 5);
      const flap = Math.floor(t * 8) & 1;
      S.px(x, y, '#2c2a44'); S.px(x - 1, y - (flap ? 1 : -1), '#2c2a44'); S.px(x + 1, y - (flap ? 1 : -1), '#2c2a44');
    }
  }
  const CAT = ['.x...x.......', 'xwx.xox......', 'xwwxoox......', 'xwwwwox......', 'xewwewx......', 'xwwpwwxxxxx..', '.xwwwxwwkkkx.', '.xwwwwwwwkkkx', 'xwwwwwwwwwwkx', 'xwwxwwwwooowx', 'xwwxwwxwooowx'];
  const CATMAP = { x: '#2c2a44', w: '#fbf7ea', o: '#e89a48', k: '#3a3650', e: '#2c2a44', p: '#f08ca0' };
  function cat(S, t) {
    const x = 122, y = 273;
    const blink = (t % 5.3) < 0.18;
    S.sprite(x, y, CAT, CATMAP);
    S.hline(x + 1, y + 11, 11, '#b9b6c4');
    if (blink) { S.px(x + 1, y + 4, '#fbf7ea'); S.px(x + 4, y + 4, '#fbf7ea'); }
    if ((t % 7.1) < 0.25) { S.px(x + 1, y, '#fbf7ea'); S.px(x + 1, y - 1, '#2c2a44'); }
    // 담 아래로 늘어뜨린 꼬리
    let tx = x + 12, ty = y + 9;
    for (let k = 0; k < 11; k++) {
      const sw = Math.round(Math.sin(t * 1.6 - k * 0.35) * (k / 10) * 2.6);
      S.px(tx + sw, ty + k, k > 7 ? '#3a3650' : '#e89a48'); S.px(tx + sw + 1, ty + k, k > 7 ? '#2c2a44' : '#c87a38');
    }
  }

  const HERO = K.HERO, HEROMAP = K.HEROMAP;
  function hero(S, t) {
    const x = 138, y = 277;
    // 바닥 그림자
    for (let yy = -3; yy <= 3; yy++) for (let xx = -16; xx <= 16; xx++) {
      if ((xx * xx) / 256 + (yy * yy) / 9 > 1) continue;
      const px = x + 22 + xx, py = y + 69 + yy, j = (py * W + px) * 3;
      S.col[j] *= SH[0]; S.col[j + 1] *= SH[1]; S.col[j + 2] *= SH[2];
    }
    const breath = Math.sin(t * 1.5) > 0.3 ? 1 : 0;
    S.sprite(x, y + 15, HERO.slice(15), HEROMAP);          // 몸
    S.sprite(x, y + breath, HERO.slice(0, 15), HEROMAP);   // 머리 (숨)
    if ((t % 4.2) < 0.15) S.px(x + 21, y + 8 + breath, '#d89a78'); // 눈 깜빡임
    // 화면을 넘기는 엄지
    if (Math.floor(t * 1.2) % 3 === 0) S.px(x + 21, y + 24, '#f4c49c');
    // 커피 김
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.5 + k / 3) % 1);
      S.A = 0.7 * (1 - u);
      S.px(x + 21 + Math.round(Math.sin(u * 5 + k * 2) * 1.2), y + 31 - Math.round(u * 8), '#ffffff');
    }
    S.A = 1;
  }
  function fallingLeaves(S, t) {
    for (let i = 0; i < 4; i++) {
      const per = 9 + i * 2.3, u = ((t + i * 3.7) % per) / per;
      const x = 20 + i * 24 + u * 46 + Math.sin(u * 11 + i) * 6, y = 120 + u * 230;
      const c = i & 1 ? '#9dc460' : '#c8de7c';
      S.px(Math.round(x), Math.round(y), c);
      S.px(Math.round(x) + (Math.sin(u * 20 + i) > 0 ? 1 : -1), Math.round(y) + 1, '#72a652');
    }
  }
  function pinwheel(S, t) {
    const x = 36, y = 280, f = Math.floor(t * 6) & 3;
    S.vline(x, y, 8, '#fbf7ea');
    const arms = [[[-2, -2], [2, 2]], [[0, -3], [0, 3]], [[2, -2], [-2, 2]], [[-3, 0], [3, 0]]][f];
    const cs = ['#f6d24c', '#f47868'];
    arms.forEach((a, i) => { S.line(x, y, x + a[0], y + a[1], cs[i]); });
    S.px(x, y, '#fffaea');
  }

  // 높이 나는 비행기와 비행기 구름
  function plane(S, t) {
    const u = (t % 120) / 120;
    const x = Math.round(215 - u * 190), y = Math.round(118 - u * 62);
    for (let k = 2; k < 34; k++) {
      S.A = 0.85 * (1 - k / 34);
      S.px(x + k, Math.round(y + k * 0.326), '#ffffff');
    }
    S.A = 1;
    S.px(x, y, '#ffffff'); S.px(x + 1, y, '#e8eef8'); S.px(x + 1, y - 1, '#c9d6ec');
  }

  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  function draw(S, t) {
    S.col.set(skyGrad()); S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    plane(S, t);
    drawClouds(S, t);
    drawFar(S, t);
    const ph = clamp(Math.round(Math.sin(t * 0.8) * 1.3 + Math.sin(t * 2.1) * 0.3), -1, 1) + 1;
    K.over(S, getFront(ph));
    laundry(S, t);
    shimmer(S, t);
    birds(S, t);
    pinwheel(S, t);
    cat(S, t);
    hero(S, t);
    fallingLeaves(S, t);
    return OPT;
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.dayAlley = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
