// 이벤트 한 컷: 국제 유가 급등 (공식 발표), 멀리서 보는 구도. 179×120 도트.
// ART_RULES.md "멀리서 그릴 때": 주인공은 치솟는 가격판(화면의 3분의 1 이상, 가장 밝은 곳),
// 사람은 실루엣과 자세로(주유기 앞에서 머리를 감싸 쥔 사람), 앞·중간·뒤 세 겹.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, rng } = PX;

  const W = 179, H = 120;

  function draw(S, t) {
    S.clear();
    const lights = [];
    const PAL = root.PXScenes.homeNight.palette;

    // ── 뒤: 밤하늘과 먼 도시 ──
    S.L = 0;
    S.vgrad(0, 0, W, 72, [[0, '#0d0b1a'], [0.6, '#1e1a38'], [1, '#393268']]);
    const rs = rng(71);
    for (let i = 0; i < 22; i++) {
      const sx = Math.floor(rs() * W), sy = Math.floor(rs() * 30), ph = rs() * 6.28;
      if (Math.sin(t * (0.6 + rs()) + ph) > -0.2) S.px(sx, sy, rs() < 0.3 ? '#fffbe6' : '#7d74bd');
    }
    const rb = rng(9);
    for (let x = -2; x < W;) {
      const bw = 7 + Math.floor(rb() * 10), bh = 12 + Math.floor(rb() * 22);
      S.rect(x, 70 - bh, bw, bh + 4, '#231e44');
      for (let wy = 72 - bh; wy < 70; wy += 3) for (let wx = x + 1; wx < x + bw - 1; wx += 2) if (hash(wx * 31 + wy) < 0.05) S.px(wx, wy, '#7d4335');
      x += bw + (rb() < 0.4 ? 1 : 0);
    }
    S.L = 1;

    // ── 바닥 ──
    S.rect(0, 72, W, 48, '#2a2550');
    S.rect(4, 86, 118, 12, '#3a3348');            // 지붕 아래 콘크리트
    S.hline(4, 86, 118, '#544b5c');
    for (let x = 6; x < W; x += 22) S.rect(x, 108, 10, 1, '#544b5c'); // 차선

    // ── 중간: 주유소 지붕과 기둥 ──
    S.rect(30, 32, 4, 56, '#73687a'); S.vline(30, 32, 56, '#948a94');
    S.rect(92, 32, 4, 56, '#73687a'); S.vline(92, 32, 56, '#948a94');
    S.rect(4, 29, 118, 3, '#544b5c');               // 지붕 아랫면
    S.L = 0;
    S.rect(4, 20, 118, 9, '#948a94');               // 지붕 앞면 (가격판보다 어둡게)
    S.rect(4, 23, 118, 3, '#b02f45');
    S.hline(4, 20, 118, '#b5aba9');
    S.sprite(9, 21, ['..d..', '.ddd.', 'ddddd', 'ddddd', '.ddd.'], { d: '#ece5d6' }); // 기름방울 표시
    
    for (const lx of [16, 46, 76, 106]) S.rect(lx, 31, 10, 1, '#fffbe6'); // 지붕 아래 등
    S.L = 1;
    for (const lx of [21, 51, 81, 111]) {
      lights.push({ x: lx, y: 52, r: 56, c: [1.0, 1.05, 1.15], mask: (x, y) => (y > 31 ? 1 : 0) });
    }

    // 주유기 두 대
    const pump = (x, rate, ph) => {
      S.rect(x - 2, 84, 16, 3, '#544b5c'); S.hline(x - 2, 84, 16, '#73687a'); // 받침
      S.rect(x, 56, 12, 28, '#ece5d6');
      S.rect(x, 56, 12, 4, '#e04855');
      S.vline(x + 11, 60, 24, '#b5aba9');
      S.L = 0;
      S.rect(x + 2, 62, 8, 6, '#151228');
      const cost = Math.floor((t * rate + ph) * 10) % 1000; // 빠르게 올라가는 금액
      S.digits(x + 2, 62, String(cost).padStart(3, '0').slice(-2), '#79b06a');
      S.L = 1;
      S.rect(x + 3, 71, 6, 4, '#b5aba9'); S.rect(x + 3, 77, 6, 3, '#544b5c');
    };
    pump(44, 3.1, 0);
    pump(74, 2.2, 37);
    // 호스와 차
    S.line(56, 70, 60, 78, '#151228'); S.line(60, 78, 64, 79, '#151228');
    // 주유 중인 차 (옆모습)
    S.poly([[62, 86], [62, 78], [70, 77], [76, 71], [96, 71], [103, 77], [112, 78], [113, 86]], '#3f78e0');
    S.poly([[72, 77], [77, 72], [86, 72], [86, 77]], '#1f4e6a'); S.poly([[88, 72], [95, 72], [100, 77], [88, 77]], '#1f4e6a');
    S.hline(77, 72, 18, '#62a2ff');
    S.hline(62, 81, 51, '#2b4fb0');
    S.disc(71, 86, 4, '#151228'); S.disc(103, 86, 4, '#151228'); S.px(71, 86, '#73687a'); S.px(103, 86, '#73687a');
    S.L = 0; S.rect(111, 79, 2, 2, '#ff6b6b'); S.L = 1;
    S.mul(62, 88, 52, 2, 0.6);

    // 머리를 감싸 쥔 사람 (주유기 옆, 실루엣과 자세로 읽히게)
    const shake = Math.floor(t * 2) % 2;
    S.rect(33, 64, 8, 15, '#f0a03c');              // 주황 겉옷 (주인공)
    S.vline(40, 64, 15, '#c97a2c');
    S.rect(33, 79, 3, 8, '#2a2550'); S.rect(38, 79, 3, 8, '#2a2550');
    S.rect(32, 87, 4, 1, '#151228'); S.rect(38, 87, 4, 1, '#151228');
    S.disc(37, 59, 3.8, '#3a3348');                // 머리 (지붕 불빛을 받아 윤곽이 보이게)
    S.hline(35, 55, 5, '#73687a'); S.px(34, 56, '#73687a'); S.px(40, 56, '#73687a');
    S.rect(35, 61, 5, 2, '#e8b796');
    // 머리로 올린 두 팔 (굵게)
    S.rect(30 + shake, 57, 2, 9, '#f0a03c'); S.rect(31, 64, 3, 2, '#f0a03c');
    S.rect(42 - shake, 57, 2, 9, '#f0a03c'); S.rect(40, 64, 3, 2, '#f0a03c');
    S.rect(31 + shake, 55, 3, 2, '#e8b796'); S.rect(40 - shake, 55, 3, 2, '#e8b796');
    S.mul(31, 87, 12, 1, 0.6);

    // ── 앞: 차례를 기다리는 차들 (아래쪽 도로) ──
    const car = (x, y, body, dk) => {
      S.poly([[x, y + 10], [x, y + 4], [x + 6, y + 3], [x + 11, y - 2], [x + 25, y - 2], [x + 30, y + 3], [x + 36, y + 4], [x + 36, y + 10]], body);
      S.poly([[x + 12, y + 3], [x + 16, y - 1], [x + 22, y - 1], [x + 26, y + 3]], '#151228');
      S.hline(x, y + 6, 36, dk);
      S.disc(x + 7, y + 10, 3, '#151228'); S.disc(x + 29, y + 10, 3, '#151228');
      S.L = 0;
      S.rect(x, y + 4, 2, 2, '#fdf0b8');          // 전조등 (왼쪽, 주유소 쪽)
      S.rect(x + 35, y + 4, 1, 2, '#e04855');     // 미등
      S.L = 1;
      lights.push({ x: x - 3, y: y + 6, r: 22, c: [0.8, 0.7, 0.4] });
    };
    const creep = Math.min(2, Math.floor((t % 9) / 4.5) * 2); // 가끔 한 칸씩 앞으로
    car(98 - creep, 96, '#948a94', '#73687a');
    car(138 - creep, 96, '#b65482', '#84407a');
    // 배기가스
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.5 + k / 3) % 1;
      S.A = (1 - u) * 0.35;
      S.rect(Math.round(175 - creep + u * 4), Math.round(103 - u * 6), 2, 1, '#9d97d6');
    }
    S.A = 1;

    // ── 주인공: 가격판 (가장 밝은 곳) ──
    S.rect(146, 74, 6, 26, '#3a3348'); S.vline(146, 74, 26, '#544b5c');      // 기둥
    S.L = 0;
    S.rect(124, 4, 51, 72, '#b5aba9');
    S.rect(126, 6, 47, 68, '#0d0b1a');
    S.rect(126, 6, 47, 13, '#e04855');
    S.sprite(144, 8, ['...d...', '..ddd..', '.ddddd.', 'ddddddd', 'ddddddd', '.ddddd.', '..ddd..'], { d: '#ffffff' });
    const rows = [
      { y: 23, chip: '#fcd58e', base: 1987, rate: 1.4 },
      { y: 41, chip: '#4a8d5e', base: 1902, rate: 1.1 },
      { y: 59, chip: '#3f78e0', base: 1288, rate: 0.6 },
    ];
    rows.forEach((r, i) => {
      const v = r.base + Math.floor(((t + i * 1.3) % 14) * r.rate);
      const up = Math.floor(t * 2.4 + i) % 2 === 0;
      S.rect(128, r.y + 1, 3, 9, r.chip);
      S.sprite(132, r.y + 2, ['..r..', '.rrr.', 'rrrrr', '..r..', '..r..', '..r..'], { r: up ? '#ff6b6b' : '#e04855' });
      // 마지막 자리가 바뀌는 순간 잠깐 흐려진다
      const flip = (((t + i * 1.3) % 14) * r.rate) % 1 < 0.12;
      S.digits(139, r.y, String(v), flip ? '#b02f45' : '#ff6b6b', 2);
      if (i < 2) S.hline(127, r.y + 14, 45, '#2a2550');
    });
    S.L = 1;
    lights.push({ x: 149, y: 40, r: 70, c: [0.95, 0.32, 0.3] });

    // 젖은 바닥에 비친 가격판과 지붕 불빛
    S.L = 0;
    [[108, 40, 0.32], [111, 34, 0.26], [114, 26, 0.2], [117, 16, 0.14]].forEach((r, i) => {
      const wob = Math.round(Math.sin(t * 1.6 + i * 1.3));
      S.A = r[2];
      S.hline(150 - (r[1] >> 1) + wob, r[0], r[1], '#e04855');
    });
    S.A = 0.18; S.rect(14, 99, 98, 1, '#d4cbbf'); S.A = 1;
    S.L = 1;

    return { ambient: [0.4, 0.4, 0.66], lights, palette: PAL, dither: 3 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventOil = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
