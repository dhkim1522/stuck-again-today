// A안 장면 2: 출근길 (08:12, 맑은 아침). 골목의 동네 슈퍼 앞. 195×422.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;

  function clump(S, cx, cy, r, seed, light) {
    const g = ['#1d4a4c', '#2e6b58', '#4a8d5e', '#79b06a', '#b0d07e'];
    const rr = rng(seed);
    for (let i = 0; i < r * 5; i++) {
      const a = rr() * 6.28, d = Math.sqrt(rr()) * r;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
      const lit = (cx - x) * light[0] + (cy - y) * light[1];
      const k = lit > r * 0.35 ? 4 : lit > 0 ? 3 : lit > -r * 0.4 ? 2 : 1;
      S.disc(x, y, 2 + rr() * 2.5, g[k]);
    }
  }

  function draw(S, t) {
    S.clear();
    const lights = [];

    // 하늘과 해
    S.L = 0;
    S.vgrad(0, 0, W, 210, [[0, '#2f7896'], [0.45, '#58a8bd'], [0.8, '#96d6d8'], [1, '#d4f2ee']]);
    S.A = 0.25; S.disc(170, 40, 28, '#fffbe6'); S.A = 0.5; S.disc(170, 40, 16, '#fffbe6'); S.A = 1; S.disc(170, 40, 8, '#fffbe6');
    // 구름 (천천히 흐른다)
    [[20, 40, 0.8, [[0, 0, 7], [9, -3, 9], [20, -1, 8], [29, 1, 6]]], [110, 70, 0.5, [[0, 0, 5], [7, -2, 7], [16, 0, 5]]], [60, 26, 1.1, [[0, 0, 4], [6, -2, 5], [12, 0, 4]]]].forEach((c) => {
      const span = W + 70, ox = ((c[0] + t * c[2]) % span + span) % span - 35, base = c[1] + 5;
      const inside = (x, y) => { if (y >= base) return false; for (const p of c[3]) { const dx = x - (ox + p[0]), dy = y - (c[1] + p[1]); if (dx * dx + dy * dy <= p[2] * p[2]) return true; } return false; };
      for (let y = base - 16; y < base; y++) for (let x = Math.floor(ox) - 9; x < ox + 40; x++) {
        if (!inside(x, y)) continue;
        S.px(x, y, !inside(x, y - 2) ? '#fffbe6' : !inside(x, y + 2) ? '#c3c0ea' : '#ece5d6');
      }
    });
    // 새
    for (let i = 0; i < 2; i++) {
      const bx = Math.round(W + 20 - ((t * (8 + i * 3) + i * 90) % (W + 40))), by = 58 + i * 12 + Math.round(Math.sin(t + i) * 2), f = Math.floor(t * 5 + i) % 2 ? -1 : 1;
      S.px(bx - 2, by + f, '#393268'); S.px(bx - 1, by, '#393268'); S.px(bx, by, '#393268'); S.px(bx + 1, by, '#393268'); S.px(bx + 2, by + f, '#393268');
    }
    // 먼 빌딩 (아침 빛에 옅은 보라)
    const rb = rng(9);
    for (let x = 30; x < W;) {
      const bw = 10 + Math.floor(rb() * 12), bh = 30 + Math.floor(rb() * 50);
      S.rect(x, 200 - bh, bw, bh, '#9d97d6'); S.vline(x + bw - 1, 200 - bh, bh, '#c3c0ea');
      for (let wy = 204 - bh; wy < 198; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) S.px(wx, wy, '#7d74bd');
      x += bw + 1;
    }
    S.L = 1;

    // ── 슈퍼 뒤의 나무 ──
    S.rect(140, 150, 5, 60, '#5f2f30');
    for (const c of [[112, 150, 22, 3], [146, 136, 26, 5], [178, 150, 22, 7], [128, 170, 18, 11], [168, 176, 18, 13]]) clump(S, c[0], c[1], c[2], c[3], [0.6, 0.8]);

    // ── 슈퍼 ──
    S.rect(84, 196, 111, 150, '#e8b96e');
    S.rect(84, 196, 111, 40, '#efdcb8');
    S.mul(84, 236, 111, 4, 0.85);
    // 간판 (숫자와 색 블록만, 가짜 글자 없음)
    S.rect(92, 204, 96, 26, '#fffbe6'); S.frame(92, 204, 96, 26, '#3a3348');
    S.rect(96, 208, 18, 18, '#3f78e0'); S.digits(98, 213, '24', '#fffbe6', 1);
    S.rect(120, 209, 62, 9, '#e04855'); S.rect(120, 221, 46, 4, '#4a8d5e');
    for (let x = 122; x < 180; x += 8) S.rect(x, 211, 5, 5, '#fffbe6');
    // 차양
    for (let x = 80; x < W; x++) {
      const st = Math.floor((x - 80) / 8) % 2;
      const sc = [0, 1, 2, 3, 3, 2, 1, 0][(x - 80) % 8];
      S.vline(x, 240, 18 + sc, st ? '#fffbe6' : '#3f78e0');
      S.px(x, 240 + 18 + sc, st ? '#c3c0ea' : '#2b4fb0');
    }
    S.hline(80, 240, 115, '#2b4fb0');
    S.mul(84, 261, 111, 6, 0.75);
    // 냉장고
    S.rect(90, 268, 30, 76, '#e04855'); S.rect(93, 272, 24, 60, '#96d6d8');
    for (let r = 0; r < 5; r++) { S.hline(93, 283 + r * 11, 24, '#7a6a70'); for (let k = 0; k < 7; k++) S.rect(94 + k * 3, 275 + r * 11, 2, 7, ['#e04855', '#fcd58e', '#4a8d5e', '#3f78e0', '#f28f80'][(r + k) % 5]); }
    S.L = 0; S.rect(93, 272, 24, 2, '#fffbe6'); S.L = 1;
    lights.push({ x: 105, y: 300, r: 30, c: [0.15, 0.3, 0.32] });
    // 가게 안
    S.rect(124, 268, 36, 76, '#f0a03c');
    S.rect(124, 318, 36, 26, '#c97a2c');
    for (let s = 0; s < 3; s++) { S.hline(124, 282 + s * 12, 36, '#7d4335'); for (let x = 126; x < 158; x += 3) S.rect(x, 276 + s * 12, 2, 5, ['#e04855', '#fdf0b8', '#ece5d6', '#3f78e0', '#4a8d5e'][(x + s) % 5]); }
    S.L = 0; S.rect(126, 270, 32, 2, '#fdf0b8'); S.L = 1;
    lights.push({ x: 142, y: 290, r: 40, c: [0.45, 0.3, 0.12] });
    // 등
    ['#e04855', '#fcd58e', '#4a8d5e', '#f28f80'].forEach((c, k) => { S.disc(166, 272 + k * 9, 4, c); S.px(165, 270 + k * 9, '#fffbe6'); });
    // 냉동고와 창
    S.rect(172, 270, 23, 30, '#58a8bd'); S.rect(174, 274, 9, 12, '#4a8d5e'); S.rect(184, 276, 9, 8, '#fcd58e');
    S.rect(170, 314, 25, 30, '#ece5d6'); S.rect(170, 312, 25, 4, '#3f78e0');
    // 빨간 의자와 고양이
    S.ellipse(146, 330, 9, 2.5, '#e04855');
    for (const lx of [139, 144, 149, 153]) S.vline(lx, 332, 13, '#b02f45');
    S.ellipse(148, 324, 10, 5, '#f0a03c'); S.disc(138, 322, 4.5, '#f0a03c');
    S.poly([[134, 319], [135, 314], [138, 318]], '#f0a03c'); S.poly([[139, 318], [142, 314], [142, 319]], '#f0a03c');
    for (let k = 0; k < 3; k++) S.vline(146 + k * 4, 320, 4, '#c97a2c');
    S.hline(136, 322, 2, '#2a1622'); S.hline(140, 322, 2, '#2a1622');
    const ta = Math.sin(t * 1.4);
    for (let k = 0; k < 9; k++) S.rect(Math.round(157 + k * 0.8), Math.round(324 - k * (0.8 + ta * 0.4)), 2, 2, k % 3 ? '#f0a03c' : '#c97a2c');

    // 건물 사이로 보이는 골목 안쪽
    S.rect(70, 196, 16, 150, '#9d97d6'); S.rect(72, 300, 12, 46, '#c3c0ea'); S.rect(74, 220, 8, 10, '#fdf0b8'); S.mul(70, 196, 16, 150, 0.9);
    // ── 왼쪽 흰 벽 건물 ──
    S.rect(0, 126, 72, 220, '#ece5d6');
    S.rect(62, 126, 10, 220, '#c3c0ea');
    S.rect(0, 300, 62, 46, '#f2b0a0');
    for (let y = 300; y < 304; y++) S.mul(0, y, 62, 1, 1.02 - (304 - y) * 0.01);
    S.poly([[-2, 118], [66, 112], [76, 124], [74, 130], [-2, 132]], '#b5573a');
    for (let x = 0; x < 74; x += 4) S.vline(x, 120 + Math.round(x * -0.06), 10, '#8a3a28');
    // 창, 발코니, 꽃
    S.rect(14, 150, 22, 30, '#7f9cc0'); S.rect(14, 150, 6, 30, '#9c5a3c'); S.rect(30, 150, 6, 30, '#9c5a3c'); S.frame(14, 150, 22, 30, '#5f2f30');
    S.rect(8, 182, 34, 3, '#948a94');
    for (let x = 9; x < 42; x += 3) S.vline(x, 185, 11, '#3a3348');
    S.hline(8, 185, 34, '#3a3348'); S.hline(8, 195, 34, '#3a3348');
    for (let k = 0; k < 6; k++) S.disc(12 + k * 5, 180, 2, k % 2 ? '#e04855' : '#4a8d5e');
    // 실외기와 배관
    S.rect(8, 220, 24, 16, '#d4cbbf'); S.frame(8, 220, 24, 16, '#73687a'); S.disc(17, 228, 5, '#948a94'); S.disc(17, 228, 1.5, '#544b5c');
    S.vline(36, 222, 120, '#b5aba9');
    S.rect(44, 250, 14, 18, '#7f9cc0'); S.frame(44, 250, 14, 18, '#5f2f30');

    // ── 전봇대, 신호등, 표지판 ──
    S.rect(64, 70, 5, 280, '#948a94'); S.vline(64, 70, 280, '#b5aba9');
    S.rect(52, 80, 30, 3, '#73687a');
    for (const x of [54, 60, 74, 80]) S.rect(x, 77, 2, 3, '#ece5d6');
    const wire = (x0, y0, x1, y1, sag) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { const u = (x - x0) / (x1 - x0); S.px(x, Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag), '#2a2233'); } };
    wire(55, 79, -5, 100, 6); wire(80, 79, 200, 108, 10); wire(74, 79, 200, 92, 8);
    S.disc(58, 210, 7, '#e04855'); S.disc(58, 210, 5, '#fffbe6'); S.digits(55, 208, '30', '#2a2233', 1);
    S.rect(70, 226, 10, 26, '#3a3348');
    const c = t % 10, k = c < 5 ? 0 : c < 9 ? 2 : 1;
    S.L = 0;
    for (let i = 0; i < 3; i++) S.disc(75, 231 + i * 8, 2.5, i === k ? ['#ff6b6b', '#fcd58e', '#79b06a'][i] : '#2a2233');
    S.L = 1;

    // ── 바닥과 잎 그림자 ──
    S.rect(0, 346, W, H - 346, '#b5aba9');
    for (let y = 352; y < H; y += 10) S.hline(0, y, W, '#948a94');
    for (let y = 346; y < H; y += 10) for (let x = ((y / 10) & 1) * 12; x < W; x += 24) S.vline(x, y, 10, '#948a94');
    S.rect(0, 346, W, 3, '#d4cbbf');
    const drift = Math.sin(t * 0.6) * 1.5;
    for (let y = 350; y < H; y++) for (let x = 0; x < W; x++) {
      const n = PX.vnoise((x + drift) / 9, y / 5, 3) + PX.vnoise((x + drift) / 4, y / 3, 5) * 0.35;
      if (n > 0.78 && x > 50) S.mul(x, y, 1, 1, [0.66, 0.66, 0.82]);
    }
    S.mul(84, 344, 111, 4, 0.8);

    // ── 주인공 (뒷모습, 커피) ──
    const bob = Math.sin(t * 1.25) > 0.15 ? 0 : 1;
    const px0 = 98, fy = 392;
    S.ellipse(px0, fy, 14, 3, '#948a94'); S.mul(px0 - 14, fy - 2, 28, 4, 0.85);
    S.rect(px0 - 8, fy - 32, 7, 32, '#2b4fb0'); S.rect(px0 + 1, fy - 32, 7, 32, '#2b4fb0');
    S.vline(px0 - 8, fy - 32, 32, '#3f78e0');
    S.rect(px0 - 9, fy - 2, 9, 3, '#2a2233'); S.rect(px0 + 1, fy - 2, 9, 3, '#2a2233');
    S.rect(px0 - 13, fy - 76 + bob, 26, 46, '#f0a03c');
    S.vline(px0 - 13, fy - 76 + bob, 46, '#ffc06a'); S.vline(px0 + 12, fy - 76 + bob, 46, '#c97a2c');
    S.rect(px0 - 17, fy - 72 + bob, 5, 30, '#f0a03c'); S.rect(px0 + 12, fy - 72 + bob, 5, 24, '#c97a2c');
    S.rect(px0 + 14, fy - 50 + bob, 6, 9, '#ece5d6'); S.rect(px0 + 14, fy - 47 + bob, 6, 3, '#9c5a3c'); // 커피
    S.rect(px0 - 9, fy - 70 + bob, 18, 24, '#2f7896'); S.rect(px0 - 6, fy - 58 + bob, 12, 8, '#1f4e6a'); // 가방
    S.disc(px0, fy - 86 + bob, 10, '#2a2233');
    for (let a = -2.8; a <= -0.34; a += 0.05) S.px(px0 + Math.cos(a) * 11.5, fy - 85 + bob + Math.sin(a) * 11.5, '#ece5d6');
    S.rect(px0 - 13, fy - 89 + bob, 4, 8, '#e04855'); S.rect(px0 + 9, fy - 89 + bob, 4, 8, '#e04855');
    for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; S.A = (1 - u) * 0.6; S.L = 0; S.px(Math.round(px0 + 17 + Math.sin(u * 6 + k) * 2), Math.round(fy - 53 - u * 16), '#fffbe6'); S.A = 1; S.L = 1; }

    // 아침 햇빛
    lights.push({ x: 175, y: 30, r: 420, c: [0.5, 0.42, 0.26] });
    return { ambient: [0.78, 0.8, 0.9], lights, palette: root.PXScenes.homeNight.palette, dither: 4 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.aAlley = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
