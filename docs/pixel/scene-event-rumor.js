// 이벤트 한 컷: 아이돌 열애설 (소문). 179×120 도트, 모달 위쪽에 2배로 들어간다.
// 밤거리 카페 창가의 두 사람과, 덤불 뒤에서 플래시를 터뜨리는 사람.
// eventRumor는 도트판, eventRumorWater는 같은 그림을 수채화처럼 다시 칠한 것(358×240).
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng } = PX;

  const W = 179, H = 120;

  function draw(S, t) {
    S.clear();
    const lights = [];
    const PAL = root.PXScenes.homeNight.palette;

    // 플래시: 4.6초마다 두 번 연달아 터진다
    const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
    const pop = (s) => (tf < s ? 0 : tf < s + 0.09 ? 1 : tf < s + 0.42 ? ((s + 0.42 - tf) / 0.33) * 0.45 : 0);
    const flash = Math.max(pop(0), pop(0.62));

    // 하늘과 먼 건물
    S.L = 0;
    S.vgrad(0, 0, W, 66, [[0, '#131026'], [0.55, '#272250'], [1, '#473f80']]);
    const rs = rng(31);
    for (let i = 0; i < 30; i++) {
      const sx = Math.floor(rs() * W), sy = Math.floor(rs() * 34), ph = rs() * 6.28, sp = 0.6 + rs() * 1.5;
      const b = 0.5 + 0.5 * Math.sin(t * sp + ph);
      if (b > 0.35) S.px(sx, sy, b > 0.78 ? '#fffbe6' : '#9d97d6');
    }
    const rb = rng(44);
    for (let x = -3; x < W;) {
      const bw = 10 + Math.floor(rb() * 13), bh = 22 + Math.floor(rb() * 30);
      const top = 70 - bh;
      S.rect(x, top, bw, bh, '#2a2550');
      S.vline(x, top, bh, '#393268');
      if (rb() < 0.35) { S.vline(x + (bw >> 1), top - 5, 5, '#2a2550'); if (Math.sin(t * 2.6 + x) > 0.1) S.px(x + (bw >> 1), top - 6, '#ff6b6b'); }
      for (let wy = top + 3; wy < 68; wy += 4) for (let wx = x + 2; wx < x + bw - 1; wx += 3) {
        const id = wx * 97 + wy * 13;
        if (hash(id) > 0.3) continue;
        if (hash(id + Math.floor(t / (5 + hash(id + 2) * 8) + hash(id + 5) * 7) * 31) < 0.2) continue;
        S.rect(wx, wy, 1, 2, hash(id + 1) < 0.3 ? '#fdf0b8' : '#f9b27c');
      }
      x += bw + (rb() < 0.4 ? 1 : 0);
    }
    S.L = 1;

    // 왼쪽 이웃 건물과 내려진 셔터
    S.rect(0, 30, 36, 68, '#6f6578');
    S.hline(0, 30, 36, '#948a94');
    S.rect(16, 62, 18, 35, '#8a8090');
    for (let y = 64; y < 97; y += 3) S.hline(16, y, 18, '#5f566a');
    S.frame(15, 61, 20, 37, '#4a4258');
    S.rect(4, 40, 9, 9, '#3a3348'); S.frame(4, 40, 9, 9, '#4a4258'); S.vline(8, 40, 9, '#4a4258');
    S.rect(20, 40, 9, 9, '#3a3348'); S.frame(20, 40, 9, 9, '#4a4258');
    // 자판기
    S.box(3, 67, 12, 30, '#ece5d6');
    S.rect(3, 67, 12, 4, '#3f78e0');
    S.L = 0;
    S.rect(5, 73, 8, 12, '#96d6d8');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) S.rect(6 + i * 2 + (i > 0 ? i : 0) - (i > 1 ? 1 : 0), 74 + r * 4, 1, 3, ['#e04855', '#fcd58e', '#3f78e0', '#4a8d5e'][(r + i) % 4]);
    S.px(12, 88, Math.sin(t * 3.3) > 0 ? '#79b06a' : '#2e6b58');
    S.L = 1;
    S.rect(5, 91, 8, 4, '#3a3348');
    lights.push({ x: 9, y: 84, r: 30, c: [0.12, 0.36, 0.38] });

    // 카페 건물
    S.rect(34, 20, 100, 78, '#a8674a');
    for (let y = 22, r = 0; y < 98; y += 4, r++) {
      S.hline(34, y, 100, '#8a5038');
      for (let x = 36 + (r & 1) * 5; x < 134; x += 10) S.vline(x, y, 4, '#8a5038');
    }
    S.rect(32, 17, 104, 4, '#d39858'); S.hline(32, 17, 104, '#e8b96e'); S.hline(32, 20, 104, '#7d4335');
    // 2층 창
    [46, 76, 106].forEach((x, i) => {
      S.rect(x - 1, 25, 18, 16, '#5c3929');
      S.L = 0;
      if (i === 1) {
        S.rect(x, 26, 16, 14, '#f6d68c');
        S.rect(x + 9, 33, 5, 7, '#7d4335'); S.disc(x + 11, 31, 3, '#2e6b58');
        S.rect(x, 26, 4, 14, '#e8b96e');
      } else {
        S.rect(x, 26, 16, 14, '#1e1a38');
        S.rect(x, 26, 16, 5, '#2a2550');
      }
      S.L = 1;
      S.vline(x + 8, 26, 14, '#5c3929');
      S.rect(x - 2, 41, 20, 2, '#d39858');
    });
    S.box(100, 44, 0, 0, '#000000');
    // 간판 (네온 한 글자가 깜빡인다)
    S.rect(38, 45, 92, 9, '#16383a');
    S.frame(38, 45, 92, 9, '#0d0b1a');
    S.L = 0;
    S.sprite(42, 46, ['.s.s...', 'ccccc..', 'cccccc.', 'ccccc..', '.ccc...', 'ccccc..'], { c: '#f28f80', s: '#fdf0b8' });
    for (let g = 0; g < 9; g++) {
      if (g === 4) continue;
      const dead = g === 6 && hash(Math.floor(t * 7)) < 0.4;
      for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) {
        if (hash2(g * 11 + dx + 3, dy + g * 5) < 0.55) S.px(54 + g * 8 + dx, 47 + dy, dead ? '#7d4335' : '#fcd58e');
      }
    }
    S.L = 1;
    lights.push({ x: 84, y: 50, r: 30, c: [0.4, 0.26, 0.18] });
    // 차양
    for (let x = 38; x < 130; x++) {
      const stripe = ((x - 38) / 6 | 0) & 1;
      const scallop = [0, 1, 2, 2, 1, 0][(x - 38) % 6];
      S.vline(x, 55, 6 + scallop, stripe ? '#ece5d6' : '#e04855');
    }
    S.hline(38, 55, 92, '#ff8f8f');
    S.mul(38, 63, 92, 2, 0.7);

    // 큰 창과 안쪽
    S.rect(41, 64, 61, 30, '#5c3929');
    S.L = 0;
    S.rect(43, 66, 57, 26, '#f6d68c');
    S.rect(43, 66, 57, 5, '#fdf0b8');
    S.hline(43, 73, 57, '#e8b96e');
    for (let i = 0; i < 9; i++) S.rect(46 + i * 6, 70 + (i % 3 === 0 ? 0 : 1), 2, 3 - (i % 3 === 0 ? 0 : 1), ['#b97848', '#de6f84', '#58a8bd', '#ece5d6'][i % 4]);
    // 매달린 등
    for (const lx of [58, 86]) {
      S.vline(lx, 66, 4, '#5f2f30');
      S.poly([[lx - 3, 73], [lx - 1, 70], [lx + 2, 70], [lx + 4, 73]], '#43202a');
      S.rect(lx - 1, 73, 3, 1, '#fffbe6');
    }
    // 뒤쪽 카운터와 커피 기계
    S.rect(43, 82, 12, 10, '#d39858'); S.hline(43, 82, 12, '#e8b96e');
    S.rect(45, 77, 6, 5, '#9c5a3c'); S.px(47, 79, '#fffbe6');
    // 탁자와 두 사람
    const lean = Math.sin(t * 0.9) > 0.6 ? 1 : 0;
    S.rect(64, 86, 16, 2, '#7d4335'); S.vline(71, 88, 4, '#7d4335'); S.vline(72, 88, 4, '#7d4335');
    S.rect(66, 84, 2, 2, '#fffbe6'); S.rect(75, 84, 2, 2, '#fffbe6');
    // 모자와 마스크를 쓴 사람 (왼쪽)
    S.rect(53, 80, 11, 12, '#393268');
    S.rect(62, 83, 4, 2, '#393268');
    S.disc(59, 76, 3.6, '#e8b796');
    S.rect(55, 72, 8, 3, '#151228'); S.hline(60, 75, 5, '#151228');
    S.rect(59, 77, 4, 3, '#ece5d6');
    // 머리가 긴 사람 (오른쪽)
    S.rect(80 - lean, 80, 12, 12, '#de6f84');
    S.rect(77 - lean, 83, 4, 2, '#de6f84');
    S.rect(82 - lean, 72, 9, 12, '#7d4335');
    S.disc(84 - lean, 76, 3.3, '#e8b796');
    S.rect(82 - lean, 72, 8, 2, '#7d4335');
    S.px(83 - lean, 76, '#43202a');
    // 김
    for (let k = 0; k < 4; k++) {
      const u = (t * 0.33 + k / 4) % 1;
      S.A = (1 - u) * 0.6;
      S.px(Math.round((k & 1 ? 67 : 76) + Math.sin(u * 5 + k) * 1.2), Math.round(83 - u * 7), '#fffbe6');
      S.A = 1;
    }
    // 유리의 글씨와 비친 빛
    S.A = 0.1;
    S.poly([[88, 66], [96, 66], [84, 92], [76, 92]], '#ffffff');
    S.A = 1;
    S.L = 1;
    S.vline(71, 66, 26, '#5c3929'); S.vline(72, 66, 26, '#5c3929');
    S.hline(41, 64, 61, '#7d4335');
    lights.push({ x: 71, y: 95, r: 62, c: [0.9, 0.56, 0.22] });

    // 문
    S.rect(105, 62, 21, 36, '#5c3929');
    S.rect(107, 64, 17, 34, '#2e6b58');
    S.vline(107, 64, 34, '#4a8d5e');
    S.L = 0;
    S.rect(110, 67, 11, 15, '#e8b96e'); S.rect(110, 67, 11, 3, '#fdf0b8');
    S.L = 1;
    S.vline(115, 67, 15, '#1d4a4c');
    S.rect(111, 84, 9, 5, '#ece5d6'); S.hline(113, 86, 5, '#e04855');
    S.px(122, 84, '#fcd58e'); S.px(122, 85, '#fcd58e');
    S.rect(104, 97, 23, 2, '#948a94');
    lights.push({ x: 115, y: 96, r: 30, c: [0.45, 0.28, 0.12] });

    // 보도와 차도
    S.rect(0, 98, W, 10, '#9a909c');
    S.hline(0, 98, W, '#b5aba9');
    for (let x = 5; x < W; x += 13) S.vline(x, 99, 9, '#7a7082');
    S.rect(0, 107, W, 2, '#6a6074');
    S.rect(0, 109, W, 11, '#40384e');
    for (let x = 6; x < W; x += 26) S.rect(x, 114, 12, 1, '#b5aba9');
    // 젖은 바닥에 비친 불빛
    for (let x = 44; x < 100; x += 2) { S.A = 0.1 + hash(x) * 0.16; S.vline(x, 99, 5 + Math.floor(hash(x + 9) * 5), '#fcd58e'); }
    for (let x = 108; x < 124; x += 2) { S.A = 0.1 + hash(x) * 0.12; S.vline(x, 99, 4 + Math.floor(hash(x + 3) * 4), '#e8b96e'); }
    for (let x = 4; x < 14; x += 2) { S.A = 0.14; S.vline(x, 99, 4 + Math.floor(hash(x + 5) * 3), '#96d6d8'); }
    S.A = 1;

    // 화분과 입간판
    S.rect(35, 90, 6, 8, '#b5573a'); S.hline(34, 90, 8, '#cf7350');
    S.disc(38, 86, 4, '#2e6b58'); S.disc(36, 84, 2.4, '#4a8d5e'); S.px(40, 83, '#79b06a');
    S.poly([[128, 98], [130, 83], [137, 83], [139, 98]], '#2a1622');
    S.rect(130, 84, 7, 12, '#1d4a4c');
    S.hline(131, 86, 5, '#ece5d6'); S.hline(131, 89, 4, '#ece5d6'); S.hline(131, 92, 5, '#fcd58e');

    // 가로등
    S.rect(24, 34, 2, 64, '#2a2233');
    S.rect(24, 34, 9, 2, '#2a2233');
    S.rect(28, 36, 7, 2, '#3a3348');
    S.L = 0;
    S.rect(29, 38, 5, 2, '#fffbe6');
    for (let k = 0; k < 3; k++) { const a = t * (2 + k * 0.7) + k * 2.1; S.px(Math.round(31 + Math.cos(a) * (4 + k)), Math.round(42 + Math.sin(a * 1.3) * 3), '#fdf0b8'); }
    S.L = 1;
    S.rect(23, 96, 4, 2, '#2a2233');
    lights.push({
      x: 31.5, y: 40, r: 74, c: [1.0, 0.68, 0.3],
      mask: (x, y) => { const dy = y - 38; if (dy <= 0) return 0.08; const a = Math.abs(Math.atan2(x - 31.5, dy)); return a < 0.7 ? 1 : a < 1.2 ? 0.08 + ((1.2 - a) / 0.5) * 0.92 : 0.08; },
    });

    // 오른쪽: 전봇대와 전깃줄
    S.rect(134, 26, 45, 72, '#5d546c');
    S.hline(134, 26, 45, '#8a8090');
    S.rect(140, 70, 16, 28, '#3a3348'); for (let y = 72; y < 97; y += 3) S.hline(140, y, 16, '#2a2233');
    S.rect(162, 40, 10, 12, '#1e1a38'); S.frame(162, 40, 10, 12, '#3a3348');
    S.rect(167, 0, 3, 100, '#2a2233');
    S.vline(167, 0, 100, '#3a3348');
    S.rect(158, 8, 21, 2, '#2a2233');
    S.rect(163, 14, 9, 9, '#3a3348'); S.frame(163, 14, 9, 9, '#2a2233');
    for (let x = 0; x < 160; x++) {
      const u = x / 160;
      S.px(x, Math.round(4 + Math.sin(u * Math.PI) * 7 + u * 4), '#0d0b1a');
      S.px(x, Math.round(9 + Math.sin(u * Math.PI) * 8 + u * 1), '#0d0b1a');
    }

    // 덤불 뒤의 사람과 사진기
    S.rect(152, 89, 13, 12, '#2a2550');
    S.rect(146, 88, 8, 3, '#2a2550');
    S.disc(158, 84, 4.4, '#e8b796');
    S.ellipse(158, 81.6, 5, 3, '#151228'); S.hline(153, 83, 4, '#151228');
    S.px(155, 85, '#2a1622');
    S.rect(145, 84, 8, 6, '#151228'); S.hline(145, 84, 8, '#3a3348');
    S.rect(139, 85, 6, 4, '#3a3348');
    S.L = 0; S.vline(139, 85, 4, Math.sin(t * 1.7) > 0.5 ? '#c3c0ea' : '#62a2ff'); S.L = 1;
    S.px(153, 82, '#544b5c'); S.px(156, 80, '#3a3348');
    S.rect(147, 80, 5, 4, '#544b5c');
    if (flash > 0) {
      S.L = 0;
      const r = 2 + flash * 5;
      S.A = Math.min(1, flash * 1.4);
      S.disc(149, 81, r, '#fffbe6');
      S.hline(149 - r * 2, 81, r * 4, '#fffbe6'); S.vline(149, 81 - r * 1.6, r * 3.2, '#fffbe6');
      S.A = 1; S.L = 1;
      lights.push({ x: 149, y: 82, r: 175, c: [2.3 * flash, 2.3 * flash, 2.6 * flash] });
    }
    // 덤불
    const bush = (cx, cy, rx, ry) => {
      S.ellipse(cx, cy, rx, ry, '#1d4a4c');
      for (let i = 0; i < rx * 3; i++) {
        const a = hash(i * 7 + cx) * 6.28, d = Math.sqrt(hash(i * 3 + cy));
        const x = cx + Math.cos(a) * rx * d * 0.85, y = cy + Math.sin(a) * ry * d * 0.85 - 1;
        S.px(Math.round(x), Math.round(y), hash(i + cx) < 0.5 ? '#2e6b58' : '#4a8d5e');
      }
    };
    bush(146, 101, 11, 8); bush(162, 99, 12, 10); bush(176, 103, 9, 8);
    S.rect(134, 106, 45, 3, '#6a6074');

    // 떨어지는 잎
    for (let i = 0; i < 4; i++) {
      const u = ((t * 0.09 + i * 0.27) % 1);
      S.px(Math.round(20 + i * 38 + Math.sin(u * 9 + i) * 7), Math.round(u * 100), i & 1 ? '#b97848' : '#e8b96e');
    }

    return { ambient: [0.36, 0.36, 0.6], lights, palette: PAL, dither: 5 };
  }

  let WS = null;
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventRumor = { w: W, h: H, draw };
  root.PXScenes.eventRumorWater = {
    w: W * 2, h: H * 2,
    frame(t) {
      WS = WS || new PX.Surface(W, H);
      return PX.watercolor(WS, draw(WS, t));
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
