// A안 장면 3: 회사 (13:20, 낮). 창가 자리, 모니터 옆에 몰래 세운 폰. 195×422.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, rng } = PX;
  const W = 195, H = 422;

  function draw(S, t) {
    S.clear();
    const lights = [];

    // 창밖 (낮 하늘과 빌딩숲)
    S.L = 0;
    S.vgrad(0, 0, W, 230, [[0, '#58a8bd'], [0.6, '#96d6d8'], [1, '#d4f2ee']]);
    [[30, 40, 1.2], [130, 22, 0.8]].forEach((c, i) => {
      const x = ((c[0] + t * c[2]) % (W + 60)) - 30;
      S.ellipse(x, c[1], 14, 5, '#fffbe6'); S.ellipse(x + 10, c[1] - 3, 10, 5, '#fffbe6'); S.hline(Math.round(x - 12), c[1] + 4, 30, '#c3c0ea');
    });
    const rb = rng(31);
    for (let x = -4; x < W;) {
      const bw = 14 + Math.floor(rb() * 16), bh = 70 + Math.floor(rb() * 120);
      const col = rb() < 0.5 ? '#c3c0ea' : '#d4cbbf';
      S.rect(x, 230 - bh, bw, bh, col); S.vline(x, 230 - bh, bh, '#ece5d6');
      for (let wy = 234 - bh; wy < 228; wy += 5) for (let wx = x + 2; wx < x + bw - 2; wx += 4) S.rect(wx, wy, 2, 3, '#7f9cc0');
      x += bw + 2 + Math.floor(rb() * 4);
    }
    S.L = 1;
    // 창틀과 블라인드
    for (let x = 0; x < W; x += 48) S.rect(x + 22, 0, 4, 236, '#73687a');
    for (let y = 4; y < 92; y += 6) { S.rect(0, y, W, 3, '#ece5d6'); S.hline(0, y + 3, W, '#b5aba9'); }
    S.rect(0, 236, W, 10, '#d4cbbf'); S.hline(0, 236, W, '#ece5d6');

    // 사무실 안 (아래)
    S.rect(0, 246, W, H - 246, '#73687a');
    for (let y = 250; y < H; y += 8) S.hline(0, y, W, '#6a6074');
    // 칸막이
    S.rect(0, 250, 22, 120, '#7d84a8'); S.rect(173, 250, 22, 120, '#7d84a8');
    S.vline(21, 250, 120, '#9da4c8'); S.vline(173, 250, 120, '#5c6690');
    // 옆자리 동료 머리
    S.disc(8, 246, 8, '#2a2233'); S.disc(188, 244, 8, '#5f2f30');
    // 책상
    S.rect(16, 300, 163, 8, '#d4cbbf'); S.hline(16, 300, 163, '#ece5d6');
    S.rect(16, 308, 163, 60, '#b5aba9'); S.mul(16, 308, 163, 60, 0.8);
    // 모니터 (엑셀)
    S.rect(70, 248, 56, 40, '#2a2233');
    S.L = 0;
    S.rect(73, 251, 50, 34, '#ece5d6'); S.rect(73, 251, 50, 4, '#4a8d5e');
    for (let x = 73; x < 123; x += 8) S.vline(x, 255, 30, '#c3c0ea');
    for (let y = 258; y < 285; y += 3) S.hline(73, y, 50, '#d4cbbf');
    S.rect(82, 263, 6, 1, '#4a8d5e'); S.rect(98, 270, 8, 1, '#4a8d5e');
    S.L = 1;
    S.rect(95, 288, 6, 12, '#3a3348'); S.rect(86, 298, 24, 2, '#3a3348');
    // 몰래 세운 폰 (차트)
    S.rect(142, 278, 10, 20, '#151228');
    S.L = 0;
    S.rect(143, 279, 8, 17, '#1e1a38');
    let v = 290; const r = rng(4);
    for (let i = 0; i < 7; i++) { const nv = i === 6 ? 282 - Math.round(Math.sin(t * 1.3) + 1) : Math.max(281, Math.min(294, v + Math.round((r() - 0.6) * 4))); S.vline(144 + i, Math.min(v, nv), Math.max(1, Math.abs(nv - v)), '#ff6b6b'); v = nv; }
    S.L = 1;
    lights.push({ x: 147, y: 288, r: 14, c: [0.4, 0.15, 0.2] });
    // 서류, 화분, 머그잔
    for (let k = 0; k < 6; k++) S.rect(28 + (k % 2), 296 - k * 3, 30, 3, k % 2 ? '#ece5d6' : '#fffbe6');
    S.rect(158, 286, 12, 12, '#ece5d6'); for (let k = 0; k < 5; k++) S.line(164, 286, 158 + k * 3, 270 + (k % 2) * 4, '#4a8d5e');
    S.rect(116, 292, 8, 8, '#3f78e0');
    // 의자와 주인공 (뒷모습)
    const typing = Math.floor(t * 8) % 2;
    S.rect(70, 300, 4, 4, '#e8b796'); S.rect(122, 300, 4, 4, '#e8b796');
    S.rect(84, 300 - typing, 8, 4, '#e8b796'); S.rect(104, 300 - (1 - typing), 8, 4, '#e8b796');
    S.rect(76, 296, 44, 46, '#f0a03c'); S.vline(76, 296, 46, '#ffc06a'); S.vline(119, 296, 46, '#c97a2c');
    S.rect(70, 300, 7, 26, '#f0a03c'); S.rect(119, 300, 7, 26, '#c97a2c');
    S.rect(78, 330, 40, 40, '#2a2233'); S.hline(78, 330, 40, '#3a3348');
    S.disc(98, 284, 12, '#2a2233'); S.px(92, 276, '#544b5c'); S.px(93, 275, '#544b5c');
    for (let a = 0; a < 6.28; a += 0.08) S.px(98 + Math.cos(a) * 13, 297 + Math.sin(a) * 3, '#e04855'); // 목에 건 헤드폰
    S.rect(86, 370, 10, 24, '#2b4fb0'); S.rect(100, 370, 10, 24, '#2b4fb0');

    // 블라인드 사이 햇빛 (책상과 바닥에 줄무늬)
    for (let k = 0; k < 7; k++) {
      const y0 = 304 + k * 14;
      for (let y = y0; y < y0 + 6; y++) S.mul(10 + k * 6, y, 120, 1, [1.18, 1.14, 1.04]);
    }
    // 지나가는 부장 (12초마다 앞쪽을 크게)
    const c = (t % 12) / 12;
    if (c < 0.35) {
      const bx = Math.round(-60 + (c / 0.35) * 320), step = Math.floor(t * 4) % 2;
      S.rect(bx, 250, 60, 172, '#2d3558'); S.rect(bx + 22, 256, 16, 30, '#ece5d6'); S.rect(bx + 27, 258, 5, 26, '#e04855');
      S.disc(bx + 30, 230, 20, '#2a2626'); S.rect(bx + 10, 238 - step, 40, 8, '#e8b796');
      S.vline(bx + 59, 250, 172, '#4a5480');
    }
    lights.push({ x: 100, y: 120, r: 380, c: [0.55, 0.52, 0.42] });
    return { ambient: [0.7, 0.72, 0.84], lights, palette: root.PXScenes.homeNight.palette, dither: 4 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.aOffice = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
