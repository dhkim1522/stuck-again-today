// 이벤트 한 컷: 유가 급등 (큰 사건), 도트판. 179×120 도트.
// 수채화판(docs/watercolor/scene-event-oil.js)과 같은 사건, 같은 구도. 그림체를 견주어 보려고 그렸다 (2026-11-14).
// 읽혀야 하는 것: 주유소 가격판의 숫자가 계속 오르고, 기름통을 든 사람이 올려다본다. 차들이 줄을 섰다.
// 겹: 가격판과 사람 → 주유소와 줄 선 차 → 먼 정유 공장 → 구름 → 노을.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash2 } = PX;
  const W = 179, H = 120, HZ = 76;

  const SKY = [[0, '#4a4a92'], [0.42, '#93609c'], [0.72, '#ec8a5c'], [1, '#f8c878']];
  const CL = ['#ffb48a', '#ee8e94', '#c070a0', '#94589c', '#744a94', '#5c4088'];
  let sky = null, clouds = null;

  const ROWS = [['휘발유', 22], ['경유', 48], ['등유', 74]];

  // 뒤에서 본 차. (cx, by) = 뒤 범퍼 아래 가운데, w = 너비
  function car(S, t, cx, by, w, c, k) {
    const h = Math.round(w * 0.62), x = Math.round(cx - w / 2), y = by - h, top = Math.max(2, Math.round(h * 0.42));
    S.A = 0.45; S.rect(x - 1, by - 1, w + 2, 3, '#1c1c48'); S.A = 1;
    S.box(x + Math.round(w * 0.14), y, w - Math.round(w * 0.28), top + 1, c[0]);                 // 지붕
    S.box(x, y + top, w, h - top, c[0]); S.rect(x, y + Math.round(h * 0.7), w, h - Math.round(h * 0.7), c[1]);
    S.hline(x + Math.round(w * 0.14) + 1, y, w - Math.round(w * 0.28) - 2, c[2]); S.hline(x + 1, y + top, w - 2, c[2]);
    const gx = x + Math.round(w * 0.2), gw = w - Math.round(w * 0.4);
    if (top > 2) { S.rect(gx, y + 1, gw, top - 1, '#2a2c5c'); S.hline(gx, y + 1, gw, '#4a4e8c'); if (w > 18) S.line(gx + 2, y + top - 1, gx + 5, y + 2, '#5a60a0'); }
    const ly = y + top + Math.max(1, Math.round(h * 0.12)), lw = Math.max(1, Math.round(w * 0.14)), lh = Math.max(1, Math.round(h * 0.14));
    const on = Math.sin(t * 1.3 + k * 1.9) > -0.2;
    for (const lx of [x + 1, x + w - 1 - lw]) {
      if (on) { S.A = 0.3; S.disc(lx + lw / 2 - 0.5, ly + lh / 2 - 0.5, lw + 2.5, '#ff5a48'); S.A = 1; }
      S.rect(lx, ly, lw, lh, on ? '#ff6a50' : '#b83a40'); if (on && lw > 1) S.px(lx, ly, '#ffd0b0');
    }
    if (w > 12) { const pw = Math.round(w * 0.26); S.rect(Math.round(cx - pw / 2), by - Math.max(2, Math.round(h * 0.3)), pw, Math.max(1, Math.round(h * 0.14)), '#f4f0e4'); }
    const ww = Math.max(1, Math.round(w * 0.16));
    S.rect(x + 1, by, ww, Math.max(1, Math.round(w * 0.08)), '#15142c'); S.rect(x + w - 1 - ww, by, ww, Math.max(1, Math.round(w * 0.08)), '#15142c');
  }

  function draw(S, t) {
    S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    // ── 노을 ──
    S.col.set(sky || (sky = K.bandSky(W, H, SKY, 14, HZ)));
    for (const [r, a] of [[30, 0.14], [22, 0.18], [15, 0.24], [10, 0.36]]) { S.A = a; S.disc(72, HZ - 2, r, '#ffe2a0'); }
    S.A = 1; S.disc(72, HZ - 2, 6, '#fff6d8');
    if (!clouds) clouds = [
      { c: K.makeCloud(41, 70, 8, 30, { puff: 0.08 }), x: 126, y: 24, v: 0.25 },
      { c: K.makeCloud(42, 56, 7, 24, { puff: 0.08 }), x: 76, y: 35, v: 0.18 },
      { c: K.makeCloud(43, 50, 6, 20, { puff: 0.09 }), x: 150, y: 50, v: 0.12 },
    ];
    for (const c of clouds) { const span = W + 120; K.blitCloud(S, c.c, ((c.x + t * c.v + 60) % span + span) % span - 60, c.y, CL); }

    // ── 먼 정유 공장 ──
    const far = '#6a4c8c', farE = '#8a5c96';
    for (const [x, y, w] of [[80, 72, 6], [86, 70, 5], [112, 73, 10], [122, 71, 12], [134, 73, 44]]) { S.rect(x, y, w, HZ - y, far); S.hline(x, y, w, farE); }
    S.disc(134, 71, 7, far); S.disc(172, 71, 6, far); S.hline(130, 65, 8, farE);
    for (const [x, y] of [[148, 55], [156, 50], [165, 59]]) { S.rect(x, y, 3, HZ - y, far); S.vline(x, y, HZ - y, farE); }
    for (const [x, y, k] of [[149, 54, 0], [157, 49, 1.7]]) {
      const fl = 2 + Math.round(Math.sin(t * 9 + k) * 0.8 + Math.sin(t * 5.3 + k * 2) * 0.6);
      S.A = 0.35; S.disc(x, y - 2, 4, '#ffb040'); S.A = 1;
      S.vline(x, y - fl, fl, '#ffb040'); S.vline(x, y - Math.max(1, fl - 2), Math.max(1, fl - 2), '#fff2b8'); if (fl > 2) S.px(x + (Math.floor(t * 6) & 1 ? 1 : -1), y - 2, '#ff8a3a');
    }

    // ── 땅 ──
    const G = ['#8a6a9a', '#7c6296', '#6c5a90', '#5c5488', '#4c4a7e', '#3e3e72', '#34346a'];
    for (let y = HZ; y < H; y++) {
      const f = (y - HZ) / (H - HZ) * (G.length - 1) + ((y & 1) ? 0.12 : -0.12), i = Math.max(0, Math.min(G.length - 1, Math.round(f)));
      S.hline(0, y, W, G[i]);
      for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 9 + 3); if (hv < 0.05) S.px(x, y, G[Math.min(G.length - 1, i + 1)]); else if (hv > 0.97) S.px(x, y, G[Math.max(0, i - 1)]); }
    }
    S.hline(0, HZ, W, '#a07aa4');
    for (const [x0, x1] of [[76, 22], [94, 76]]) S.line(x0, HZ + 3, x1, H - 1, '#8a7aac');

    // ── 주유소 ──
    // 지붕 아래로 떨어지는 불빛 (계단으로)
    for (const [k, a] of [[0, 0.1], [5, 0.1], [10, 0.12]]) { S.A = a; S.poly([[80 + k, 46], [172 - k, 46], [178 - k * 0.4, 90 - k], [70 + k * 1.6, 90 - k]], '#ffe9a0'); }
    S.A = 1;
    S.rect(96, 55, 52, 23, '#5a4a84'); S.hline(96, 55, 52, '#7a68a4'); S.vline(96, 55, 23, '#6a5894'); S.vline(147, 55, 23, '#463a6c');
    for (const x of [100, 116, 132]) { S.rect(x, 59, 12, 10, '#ffe9a8'); S.rect(x, 65, 12, 4, '#f0b060'); S.hline(x, 59, 12, '#fff6d0'); S.frame(x - 1, 58, 14, 12, '#3a3060'); if (x === 116) { S.rect(x + 4, 62, 3, 7, '#8a5a48'); S.rect(x + 4, 60, 3, 2, '#3a2a40'); } }
    for (const x of [87, 152]) { S.rect(x, 46, 4, HZ + 10 - 46, '#d8d2e2'); S.vline(x, 46, HZ + 10 - 46, '#f6f2fa'); S.vline(x + 3, 46, HZ + 10 - 46, '#8a7aa4'); S.rect(x - 1, HZ + 9, 6, 2, '#6a5a8a'); }
    S.rect(74, 28, 105, 11, '#ece6dc'); S.hline(74, 28, 105, '#fffaf0'); S.rect(74, 39, 105, 4, '#c8443c'); S.hline(74, 42, 105, '#8e2a34');
    S.rect(74, 43, 105, 3, '#fff0b8'); S.hline(74, 45, 105, '#f2b85a'); S.vline(74, 28, 18, '#b0a8b8');
    K.text(S, 102, 29, '달빛주유소', '#2c356c', 's');
    for (const x of [106, 132]) {
      S.rect(x, 68, 7, 17, '#e4e0ea'); S.vline(x, 68, 17, '#ffffff'); S.vline(x + 6, 69, 16, '#9a94b0'); S.rect(x, 68, 7, 5, '#2c356c'); S.rect(x + 1, 69, 5, 3, '#0d0e26');
      S.hline(x + 1, 70, 2 + (Math.floor(t * 4 + x) % 3), '#79e0a0'); S.rect(x, 80, 7, 5, '#c8443c'); S.hline(x, 84, 7, '#8e2a34');
      S.line(x + 7, 74, x + 10, 78, '#2a2444'); S.line(x + 10, 78, x + 9, 84, '#2a2444'); S.rect(x - 1, 85, 9, 2, '#6a5a8a');
    }

    // ── 줄 선 차 (먼 것부터) ──
    car(S, t, 116, 87, 10, ['#e8e2d6', '#a89ab4', '#ffffff'], 0);
    car(S, t, 125, 93, 15, ['#5a7ab8', '#34488a', '#8aa8dc'], 1);
    car(S, t, 138, 102, 22, ['#e0a23a', '#a8642a', '#f8cc70'], 2);
    car(S, t, 157, 119, 36, ['#c85a4a', '#84303e', '#e8846a'], 3);
    for (let k = 0; k < 3; k++) { // 맨 앞 차의 배기
      const u = (t * 0.45 + k / 3) % 1;
      S.A = (1 - u) * 0.5; S.disc(142 - u * 7 + Math.sin(u * 5 + k), 116 - u * 8, 1 + u * 2, '#f4eef8');
    }
    S.A = 1;

    // ── 가격판 ──
    for (const [r, a] of [[46, 0.1], [38, 0.1], [30, 0.12]]) { S.A = a; S.ellipse(33, 54, r, r * 1.3, '#ffa85a'); }
    S.A = 1;
    S.rect(29, 100, 8, 16, '#4a466e'); S.vline(29, 100, 16, '#6a6690'); S.vline(36, 100, 16, '#2e2c50'); S.rect(24, 115, 18, 4, '#6a6690'); S.hline(24, 115, 18, '#8a86ac'); S.hline(24, 118, 18, '#3a3860');
    S.rect(8, 5, 51, 96, '#0c0d20'); S.rect(9, 6, 49, 94, '#1a1c44'); S.hline(9, 6, 49, '#8a8ec0');
    S.rect(9, 7, 49, 14, '#18a48c'); S.rect(9, 18, 49, 3, '#0f6e62'); S.hline(9, 7, 49, '#5ad0b8');
    for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { // 초승달
      if (xx * xx + yy * yy > 18) continue;
      const ex = xx - 2.4, ey = yy + 1.2;
      if (ex * ex + ey * ey <= 12) continue;
      S.px(18 + xx, 13 + yy, '#ffe070');
    }
    K.text(S, 27, 8, '달빛', '#fffbe6', 'b');
    const cyc = t % 14, step = Math.floor(cyc / 0.9), since = cyc - step * 0.9, base = 2148 + step * 9;
    const prices = [base, base - 131, 1596 + Math.floor(step / 2) * 7];
    ROWS.forEach(([name, y], i) => {
      S.rect(11, y, 45, 24, '#0d0e26'); S.frame(11, y, 45, 24, '#3a3e76'); S.hline(12, y, 43, '#5a5e96');
      K.text(S, 13, y + 2, name, '#d8dcf4', 's');
      const flash = since < 0.16 && (i < 2 || step % 2 === 0);
      S.digits(24, y + 13, String(prices[i]), '#7a3a18', 2); S.digits(23, y + 12, String(prices[i]), flash ? '#fff6d8' : '#ffb84a', 2);
      if ((Math.floor(t * 2.2) + i) & 1) S.sprite(48, y + 3, ['..r..', '.rrr.', 'rrrrr'], { r: '#ff5a48' });
    });

    // ── 기름통을 들고 올려다보는 사람 ──
    S.A = 0.4; S.rect(62, 115, 16, 2, '#1c1c48'); S.A = 1;
    S.rect(64, 101, 4, 14, '#26264e'); S.rect(69, 101, 4, 14, '#26264e'); S.vline(64, 101, 14, '#3c3c6c'); S.rect(63, 114, 5, 2, '#15142c'); S.rect(69, 114, 5, 2, '#15142c');
    S.box(62, 86, 13, 16, '#3f4f96'); S.rect(70, 87, 5, 15, '#283064'); S.vline(62, 87, 14, '#ffd98a'); S.hline(63, 86, 4, '#ffd98a');
    S.rect(66, 83, 5, 4, '#d8a482');
    S.box(64, 75, 9, 9, '#f2c8a4'); S.vline(64, 76, 6, '#ffe6c4');                 // 고개를 젖힌 얼굴
    S.rect(67, 74, 7, 3, '#241c30'); S.rect(71, 75, 3, 8, '#241c30'); S.px(66, 75, '#241c30');
    S.px(65, 78, '#241c30'); S.px(65, 81, '#8a3040'); S.px(66, 81, '#8a3040');
    S.line(74, 89, 77, 100, '#283064'); S.line(75, 89, 78, 100, '#283064'); S.rect(77, 100, 2, 2, '#f2c8a4');
    S.rect(75, 104, 8, 9, '#d8403c'); S.vline(75, 104, 9, '#f06a5c'); S.rect(80, 105, 3, 8, '#8a2030'); S.frame(76, 101, 5, 4, '#2a2444'); S.px(77, 107, '#fbe9d0'); S.px(78, 108, '#fbe9d0'); S.px(79, 109, '#fbe9d0'); S.px(79, 107, '#fbe9d0'); S.px(77, 109, '#fbe9d0');

    return OPT;
  }
  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventOilDusk = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
