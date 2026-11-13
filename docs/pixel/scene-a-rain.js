// A안 장면 4: 퇴근길 (19:40, 비 오는 저녁). 골목 편의점 앞. 195×422.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;

  function draw(S, t) {
    S.clear();
    const lights = [];

    // 밤하늘과 먼 빌딩
    S.L = 0;
    S.vgrad(0, 0, W, 200, [[0, '#0d0b1a'], [0.6, '#1e1a38'], [1, '#393268']]);
    const rb = rng(12);
    for (let x = -3; x < W;) {
      const bw = 10 + Math.floor(rb() * 14), bh = 40 + Math.floor(rb() * 90);
      S.rect(x, 200 - bh, bw, bh, '#2a2550');
      for (let wy = 204 - bh; wy < 198; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) {
        const id = wx * 31 + wy;
        if (hash(id) < 0.25) S.rect(wx, wy, 1, 2, hash(id + 1) < 0.4 ? '#fdf0b8' : '#f9b27c');
      }
      x += bw + 1;
    }
    S.L = 1;

    // 왼쪽 건물 (치킨집 세로 간판)
    S.rect(0, 90, 46, 270, '#43202a');
    for (let y = 92; y < 360; y += 4) { S.hline(0, y, 46, '#2a1622'); for (let x = ((y / 4) & 1) * 4; x < 46; x += 8) S.px(x, y + 1, '#2a1622'); }
    for (let y = 104; y < 250; y += 22) for (let x = 6; x < 40; x += 14) { const on = hash(x * 7 + y) < 0.5; S.L = on ? 0 : 1; S.rect(x, y, 8, 12, on ? '#f9b27c' : '#151228'); S.L = 1; }
    const neonOn = Math.floor(t * 6) % 23 !== 0;
    S.L = 0;
    S.rect(40, 200, 12, 46, '#1e1a38'); S.frame(40, 200, 12, 46, neonOn ? '#ff6b9a' : '#5a2f6a');
    for (let k = 0; k < 3; k++) S.rect(43, 205 + k * 14, 6, 9, neonOn ? '#ffd1e0' : '#5a2f6a');
    S.L = 1;
    if (neonOn) lights.push({ x: 46, y: 222, r: 40, c: [0.7, 0.2, 0.4] });
    S.rect(0, 300, 40, 60, '#544b5c'); for (let y = 302; y < 360; y += 3) S.hline(0, y, 40, '#3a3348'); // 셔터

    // 오른쪽 건물 (호프집)
    S.rect(160, 110, 35, 250, '#544b5c');
    for (let y = 120; y < 260; y += 24) { S.L = 0; S.rect(166, y, 12, 14, hash(y) < 0.6 ? '#fdf0b8' : '#151228'); S.L = 1; }
    S.L = 0; S.rect(162, 300, 33, 30, '#f9b27c'); for (let x = 165; x < 195; x += 6) S.vline(x, 300, 30, '#9c5a3c'); S.L = 1;
    lights.push({ x: 178, y: 315, r: 34, c: [0.6, 0.35, 0.12] });
    S.L = 0; S.disc(168, 288, 4, '#ff6b6b'); S.disc(178, 288, 4, '#ff6b6b'); S.L = 1;

    // 편의점 건물
    S.rect(46, 120, 114, 240, '#5f2f30');
    for (let y = 122; y < 240; y += 4) { S.hline(46, y, 114, '#43202a'); for (let x = 46 + ((y / 4) & 1) * 4; x < 160; x += 8) S.px(x, y + 1, '#43202a'); }
    for (let y = 132; y < 228; y += 30) for (let x = 56; x < 150; x += 26) { const on = hash(x + y * 3) < 0.4; S.L = on ? 0 : 1; S.rect(x, y, 16, 20, on ? '#fcd58e' : '#1e1a38'); S.hline(x, y + 10, 16, on ? '#e8b96e' : '#2a2550'); S.L = 1; }
    // 간판
    S.L = 0;
    S.rect(46, 240, 114, 18, '#1f8a86'); S.rect(46, 258, 114, 3, '#f0a03c'); S.rect(46, 261, 114, 2, '#e04855');
    S.rect(54, 244, 26, 10, '#ece5d6'); S.rect(86, 244, 14, 10, '#fdf0b8'); S.digits(88, 247, '24', '#1f8a86', 1);
    S.rect(106, 246, 44, 6, '#96d6d8');
    S.L = 1;
    lights.push({ x: 103, y: 252, r: 40, c: [0.15, 0.5, 0.48] });
    // 가게 안 (밝은 유리창)
    S.L = 0;
    S.rect(50, 264, 106, 90, '#ece5d6');
    S.rect(50, 264, 106, 4, '#fffbe6');
    for (let s = 0; s < 4; s++) { S.hline(50, 284 + s * 16, 106, '#b5aba9'); for (let x = 52; x < 154; x += 3) S.rect(x, 277 + s * 16, 2, 6, ['#e04855', '#fcd58e', '#3f78e0', '#4a8d5e', '#f28f80'][(x + s * 2) % 5]); }
    S.rect(120, 324, 28, 30, '#d4cbbf'); S.disc(134, 316, 5, '#3a2a22'); S.rect(128, 320, 12, 8, '#3f78e0'); // 계산대와 점원
    S.L = 1;
    for (const x of [50, 84, 120, 154]) S.rect(x, 264, 2, 92, '#d4cbbf');
    lights.push({ x: 103, y: 330, r: 110, c: [1.1, 0.95, 0.75] });
    // 자판기
    S.rect(160, 330, 18, 36, '#e04855'); S.L = 0; S.rect(162, 334, 14, 16, '#96d6d8'); for (let k = 0; k < 6; k++) S.rect(163 + (k % 3) * 4, 336 + Math.floor(k / 3) * 7, 3, 5, ['#3f78e0', '#fcd58e', '#4a8d5e'][k % 3]); S.L = 1;

    // 젖은 바닥과 반사
    S.rect(0, 356, W, H - 356, '#1e1a38');
    S.rect(0, 356, W, 4, '#544b5c');
    const wob = Math.round(Math.sin(t * 2.7) * 1);
    S.L = 0;
    for (let y = 362; y < H; y += 2) {
      const a = 0.5 - (y - 362) * 0.007;
      if (a <= 0) break;
      S.A = a;
      S.hline(50 + wob + ((y >> 1) & 1), y, 106, y % 6 ? '#b5aba9' : '#ece5d6');
      S.A = a * 0.7; S.hline(46 + wob, y, 114 * 0 + 6, '#1f8a86');
      S.hline(40 + wob, y, 12, '#ff6b9a');
      S.hline(162 + wob, y, 33, '#f9b27c');
    }
    S.A = 1; S.L = 1;

    // 우산 쓴 주인공 (뒷모습)
    const step = Math.floor(t * 2) % 2;
    const px0 = 100, fy = 392 + step;
    S.A = 0.4; S.ellipse(px0, fy + 2, 14, 2, '#0d0b1a'); S.A = 1;
    S.rect(px0 - 8, fy - 30, 7, 30, '#2a2550'); S.rect(px0 + 1, fy - 30, 7, 30, '#2a2550');
    S.rect(px0 - 13, fy - 72, 26, 44, '#f0a03c'); S.vline(px0 - 13, fy - 72, 44, '#c97a2c'); S.vline(px0 + 12, fy - 72, 44, '#ffc06a');
    S.rect(px0 + 12, fy - 70, 5, 24, '#f0a03c'); S.line(px0 + 15, fy - 48, px0 + 4, fy - 100, '#2a2233');
    S.disc(px0, fy - 82, 10, '#2a2233');
    S.rect(px0 - 13, fy - 85, 4, 8, '#e04855'); S.rect(px0 + 9, fy - 85, 4, 8, '#e04855');
    // 우산
    for (let y = 0; y < 18; y++) { const w = Math.round(6 + y * 1.9); S.hline(px0 + 4 - w, fy - 118 + y, w * 2, y === 17 ? '#1f4e6a' : '#3f78e0'); }
    for (let k = -2; k <= 2; k++) S.line(px0 + 4, fy - 118, px0 + 4 + k * 16, fy - 101, '#2b4fb0');

    // 비
    S.L = 0;
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(hash(i * 3 + 1) * (W + 20)) - 10, sp = 9 + hash(i) * 4;
      const y = Math.floor(((hash(i * 7) * 500 + t * sp * 26) % 470)) - 40;
      S.A = 0.5;
      S.line(x, y, x - 1, y + 7, '#7d74bd');
    }
    // 튀는 물방울
    for (let i = 0; i < 24; i++) {
      const x = Math.floor(hash(i + Math.floor(t * 12) * 17) * W), y = 362 + Math.floor(hash(i * 5 + Math.floor(t * 12)) * 60);
      S.A = 0.8; S.px(x, y, '#c3c0ea'); S.px(x - 1, y - 1, '#9d97d6'); S.px(x + 1, y - 1, '#9d97d6');
    }
    S.A = 1; S.L = 1;

    return { ambient: [0.42, 0.42, 0.66], lights, palette: root.PXScenes.homeNight.palette, dither: 5 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.aRain = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
