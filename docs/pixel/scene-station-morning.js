// 장면: 아침 출근길 승강장 (08시 무렵). 195×422 도트.
// 밤의 집 책상과 다른 그림체: 조명 번짐 없이 납작한 파스텔 색면, 앞쪽 사물에만 짙은 윤곽선.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng } = PX;

  const W = 195, H = 422;

  const PAL = [
    '#ffffff', '#fff6e6', '#fbeed8', '#fbdcc8', '#f7e7cf', '#edd3b4', '#e0b894', '#c99a76', '#a8765a',
    '#fbe3dc', '#f6c9c4', '#eba9a8', '#d9838a', '#b85f72',
    '#e3d9ea', '#c4b5d6', '#9c8bb8', '#74659a', '#4f456f', '#2e2a45', '#1f1b2e',
    '#cfe8e6', '#e6efe0', '#bfe0e2', '#9ccfcf', '#62a8b0', '#3e7f8f', '#2b5a6e',
    '#465640', '#5d6f55', '#66784f', '#8a9a6a', '#b3bf8f', '#d5dcb4',
    '#f6cf5a', '#d9a93a', '#f4a259', '#e8793e', '#c85a2e',
    '#e05a5a', '#b83a48', '#4f7fd0', '#2f5aa8', '#4fa66a', '#2f7d4f',
    '#d9d2c7', '#c9c0b4', '#bfb6aa', '#9c9388', '#756d68', '#5a534f', '#edeae4',
    '#e6ddd0', '#cdc3c4', '#d6ccc0',
  ];

  const OUT = '#4f456f';      // 윤곽선
  const SHADE = [0.84, 0.8, 0.92]; // 바닥 그림자
  const CYCLE = 26;           // 전철 한 번의 주기(초)

  // 전철의 앞머리 위치와 바람 세기. 0~5초 들어옴, 5~11초 정차, 11~17초 떠남.
  function train(ct) {
    if (ct < 5) { const u = ct / 5; return { x: W + 10 - (W + 50) * (1 - (1 - u) * (1 - u)), wind: 1 - u, open: 0, on: true }; }
    if (ct < 11) { const o = Math.min(1, (ct - 5.6) / 0.8, (10.4 - ct) / 0.8); return { x: -40, wind: 0, open: Math.max(0, o), on: true }; }
    if (ct < 17) { const u = (ct - 11) / 6; return { x: -40 - 420 * u * u, wind: Math.min(1, u * 1.6), open: 0, on: true }; }
    return { x: 0, wind: 0, open: 0, on: false };
  }

  function car(S, x0, i, n, open, t) {
    if (x0 > W || x0 + 96 < 0) return;
    const body = '#edeae4', glass = '#3e7f8f';
    // 지붕과 몸통
    S.rect(x0 + 3, 163, 90, 3, '#bfb6aa');
    S.rect(x0 + 18, 160, 24, 3, '#9c9388'); S.rect(x0 + 56, 160, 22, 3, '#9c9388');
    if (i === 0) S.poly([[x0 + 8, 166], [x0 + 96, 166], [x0 + 96, 211], [x0 + 1, 211], [x0 + 1, 188]], body);
    else S.rect(x0 + 1, 166, 95, 45, body);
    S.rect(x0 + (i === 0 ? 8 : 1), 167, i === 0 ? 88 : 95, 1, '#4fa66a');
    S.rect(x0 + 1, 199, 95, 3, '#4fa66a');
    S.rect(x0 + 1, 202, 95, 1, '#2f7d4f');
    S.rect(x0 + 1, 208, 95, 3, '#bfb6aa');
    // 창문과 승객
    const wins = i === 0 ? [[22, 6], [36, 20], [66, 20]] : [[3, 9], [26, 16], [56, 16], [86, 8]];
    for (const w of wins) {
      S.rect(x0 + w[0], 172, w[1], 17, glass);
      for (let k = 2; k < w[1] - 2; k += 5) {
        const id = i * 97 + w[0] * 7 + k;
        if (hash(id) < 0.7) {
          S.rect(x0 + w[0] + k, 179 + Math.floor(hash(id + 1) * 3), 3, 10, '#2b5a6e');
          S.px(x0 + w[0] + k + 1, 178 + Math.floor(hash(id + 1) * 3), '#2b5a6e');
        }
      }
      for (let k = 1; k < w[1]; k += 3) S.px(x0 + w[0] + k, 174, '#cfe8e6');
      S.line(x0 + w[0] + w[1] - 5, 172, x0 + w[0] + w[1] - 9, 188, '#62a8b0');
      S.hline(x0 + w[0], 172, w[1], '#2b5a6e');
    }
    // 문 (정차하면 열린다)
    const doors = i === 0 ? [58] : [14, 44, 74];
    const o = Math.round(open * 5);
    for (const d of doors) {
      const dx = x0 + d;
      S.rect(dx, 170, 12, 38, '#fff6e6');
      if (o > 1 && hash(i * 31 + d) < 0.55) { S.rect(dx + 4, 181, 4, 20, hash(i + d) < 0.5 ? '#74659a' : '#3e7f8f'); S.disc(dx + 5.5, 178, 2.4, '#2e2a45'); }
      for (const side of [0, 1]) {
        const lx = side === 0 ? dx - o : dx + 6 + o;
        const wdt = 6 - o;
        if (wdt <= 0) continue;
        const sx = side === 0 ? lx + o : lx;
        S.rect(sx, 170, wdt, 38, '#f7f4ee');
        S.rect(sx + (side === 0 ? 1 : 0), 173, Math.max(0, wdt - 1), 13, glass);
        S.vline(side === 0 ? sx + wdt - 1 : sx, 170, 38, '#bfb6aa');
      }
      S.frame(dx - 1, 169, 14, 40, '#bfb6aa');
      S.px(dx + 5, 168, o > 0 ? '#f6cf5a' : '#9c9388'); S.px(dx + 6, 168, o > 0 ? '#f6cf5a' : '#9c9388');
    }
    // 앞머리
    if (i === 0) {
      S.poly([[x0 + 9, 170], [x0 + 18, 170], [x0 + 18, 188], [x0 + 3, 188]], glass);
      S.line(x0 + 12, 171, x0 + 7, 187, '#62a8b0');
      S.line(x0 + 8, 166, x0 + 1, 188, '#bfb6aa');
      S.rect(x0 + 2, 203, 3, 3, '#ffffff'); S.px(x0 + 1, 204, '#fff6e6'); S.px(x0, 204, '#fff6e6');
      S.rect(x0 + 10, 191, 8, 5, '#1f1b2e'); S.digits(x0 + 12, 191, '2', '#f6cf5a');
    }
    if (i === n - 1) { S.rect(x0 + 93, 203, 2, 3, '#e05a5a'); S.vline(x0 + 95, 166, 45, '#bfb6aa'); }
    // 집전 장치
    if (i === 1) { S.line(x0 + 44, 160, x0 + 48, 154, '#5a534f'); S.line(x0 + 52, 160, x0 + 48, 154, '#5a534f'); S.hline(x0 + 44, 154, 9, '#5a534f'); }
    // 아래
    S.rect(x0 + 6, 211, 84, 6, '#5a534f');
    S.rect(x0 + 34, 212, 26, 5, '#756d68');
    for (const wx of [14, 25, 71, 82]) {
      S.disc(x0 + wx, 221, 3.6, '#2e2a45');
      S.px(x0 + wx, 221, '#9c9388');
      const a = t * 0; // 바퀴살은 그리지 않는다
      void a;
    }
    S.vline(x0, 170, 40, '#756d68');
  }

  function person(S, x, feet, k, t, walking) {
    const coats = ['#4f456f', '#3e7f8f', '#b85f72', '#74659a', '#5d6f55', '#a8765a', '#2f5aa8', '#d9838a'];
    const coat = coats[k % coats.length];
    const tall = 22 + (k * 5) % 4;
    const bob = walking ? Math.floor(t * 6 + k) % 2 : Math.sin(t * 0.7 + k * 2.1) > 0.92 ? 1 : 0;
    const top = feet - tall + bob;
    const legs = k % 3 === 0 ? '#2e2a45' : '#4f456f';
    if (walking && Math.floor(t * 6 + k) % 2) { S.rect(x - 3, feet - 8, 2, 8, legs); S.rect(x + 1, feet - 8, 2, 7, legs); }
    else { S.rect(x - 2, feet - 8, 2, 8, legs); S.rect(x + 1, feet - 8, 2, 8, legs); }
    S.rect(x - 3, top + 5, 7, tall - 12, coat);
    S.vline(x + 3, top + 5, tall - 12, '#e3d9ea');
    S.disc(x, top + 2, 2.6, '#fbdcc8');
    S.rect(x - 2, top - 1, 5, 2, k % 4 === 1 ? '#a8765a' : '#2e2a45');
    S.px(x - 3, top + 1, k % 4 === 1 ? '#a8765a' : '#2e2a45');
    if (k % 2 === 0 && !walking) { S.px(x + 3, top + 9, '#2e2a45'); S.px(x + 3, top + 8, '#cfe8e6'); }
    if (k % 3 === 1) S.rect(x - 5, top + 10, 2, 5, '#a8765a');
  }

  function draw(S, t) {
    S.clear();
    const ct = ((t % CYCLE) + CYCLE) % CYCLE;
    const tr = train(ct);

    // 하늘과 해
    S.rect(0, 0, W, 66, '#bfe0e2');
    S.vgrad(0, 60, W, 150, [[0, '#bfe0e2'], [0.3, '#e6efe0'], [0.55, '#fbeed8'], [0.8, '#fbdcc8'], [1, '#f6c9c4']]);
    S.A = 0.35; S.disc(152, 112, 30, '#fff6e6');
    S.A = 0.5; S.disc(152, 112, 20, '#fff6e6');
    S.A = 1; S.disc(152, 112, 11, '#ffffff');
    // 구름
    const clouds = [
      { x: 10, y: 96, s: 0.7, parts: [[0, 0, 5], [7, -3, 7], [16, -1, 6], [24, 1, 4]] },
      { x: 120, y: 84, s: 0.45, parts: [[0, 0, 4], [6, -2, 5], [13, 0, 4]] },
    ];
    for (const c of clouds) {
      const span = W + 70;
      const ox = (((c.x + t * c.s) % span) + span) % span - 35;
      const base = c.y + 4;
      const inside = (x, y) => {
        if (y >= base) return false;
        for (const p of c.parts) { const dx = x - (ox + p[0]), dy = y - (c.y + p[1]); if (dx * dx + dy * dy <= p[2] * p[2]) return true; }
        return false;
      };
      for (let y = base - 13; y < base; y++) for (let x = Math.floor(ox) - 7; x < ox + 32; x++) {
        if (inside(x, y)) S.px(x, y, !inside(x, y + 2) ? '#fbdcc8' : '#ffffff');
      }
    }
    // 새
    for (let i = 0; i < 3; i++) {
      const span = W + 60;
      const bx = Math.round(W + 30 - ((t * (7 + i * 2.5) + i * 83) % span));
      const by = Math.round(84 + i * 10 + Math.sin(t * 0.8 + i * 2) * 3);
      const f = Math.floor(t * 5 + i) % 2 ? -1 : 1;
      S.px(bx - 2, by + f, '#74659a'); S.px(bx - 1, by, '#74659a'); S.px(bx, by, '#74659a'); S.px(bx + 1, by, '#74659a'); S.px(bx + 2, by + f, '#74659a');
    }

    // 먼 도시: 뒤로 갈수록 옅다
    const base = 180;
    const r1 = rng(3);
    for (let x = -4; x < W;) {
      const bw = 8 + Math.floor(r1() * 9), bh = 30 + Math.floor(r1() * 46);
      S.rect(x, base - bh, bw, bh, '#f6c9c4');
      S.vline(x + bw - 1, base - bh, bh, '#fbe3dc');
      x += bw + (r1() < 0.35 ? 2 : 0);
    }
    const r2 = rng(8);
    for (let x = -6; x < W;) {
      const bw = 15 + Math.floor(r2() * 6), bh = 28 + Math.floor(r2() * 30);
      S.rect(x, base - bh, bw, bh, '#c4b5d6');
      S.vline(x + bw - 1, base - bh, bh, '#e3d9ea');
      S.rect(x + 3, base - bh - 3, 5, 3, '#c4b5d6');
      for (let wy = base - bh + 3; wy < base - 2; wy += 4) for (let wx = x + 2; wx < x + bw - 2; wx += 3) {
        S.px(wx, wy, hash2(wx, wy) < 0.12 ? '#fff6e6' : '#9c8bb8');
      }
      x += bw + 3 + Math.floor(r2() * 6);
    }
    // 타워크레인
    S.vline(96, base - 78, 78, '#9c8bb8'); S.hline(78, base - 76, 44, '#9c8bb8'); S.line(96, base - 84, 121, base - 76, '#9c8bb8'); S.line(96, base - 84, 80, base - 76, '#9c8bb8');
    S.vline(84, base - 75, 14 + Math.round(Math.sin(t * 0.25) * 4), '#9c8bb8');
    const r3 = rng(14);
    for (let x = -2; x < W;) {
      const bw = 10 + Math.floor(r3() * 14), bh = 6 + Math.floor(r3() * 16);
      S.rect(x, base - bh, bw, bh, '#9c8bb8');
      S.hline(x, base - bh, bw, '#c4b5d6');
      if (r3() < 0.5) S.rect(x + 2, base - bh - 3, 4, 3, '#9c8bb8');
      x += bw + Math.floor(r3() * 3);
    }
    for (let x = 4; x < W; x += 21) S.disc(x + Math.floor(hash(x) * 8), base - 3, 4 + Math.floor(hash(x + 1) * 3), '#8a9a6a');

    // 맞은편 승강장
    S.rect(0, 178, W, 27, '#f7e7cf');
    S.hline(0, 178, W, '#fff6e6'); S.hline(0, 179, W, '#e0b894');
    for (let x = 10; x < W; x += 24) S.vline(x, 180, 25, '#edd3b4');
    S.rect(0, 199, W, 6, '#edd3b4');
    S.rect(30, 184, 16, 12, OUT); S.rect(31, 185, 14, 10, '#ffffff');
    S.line(33, 190, 43, 190, '#4fa66a'); S.line(35, 187, 41, 193, '#e05a5a'); S.line(36, 193, 42, 187, '#4f7fd0');
    S.rect(146, 186, 8, 12, '#e05a5a'); S.rect(148, 188, 4, 4, '#fff6e6'); S.hline(146, 186, 8, '#b83a48');
    S.rect(176, 184, 12, 8, '#cfe8e6'); S.frame(176, 184, 12, 8, '#9c9388'); S.hline(178, 187, 8, '#9c9388');
    // 광고판
    S.rect(19, 151, 40, 26, OUT);
    S.rect(20, 152, 38, 24, '#eba9a8');
    S.rect(26, 164, 12, 12, '#fff6e6'); S.disc(32, 161, 4.4, '#2e2a45'); S.disc(32, 162.5, 3, '#fbe3dc'); S.rect(28, 157, 8, 2, '#2e2a45');
    S.sprite(42, 155, ['..y..', '.yyy.', 'yyyyy', '.yyy.', 'y...y'], { y: '#f6cf5a' });
    S.hline(42, 164, 12, '#ffffff'); S.hline(42, 167, 9, '#ffffff'); S.hline(42, 170, 12, '#fbe3dc');
    S.rect(121, 151, 40, 26, OUT);
    S.rect(122, 152, 38, 24, '#9ccfcf');
    for (let k = 0; k < 4; k++) { S.rect(127, 170 - k * 4, 12, 3, '#f6cf5a'); S.hline(127, 172 - k * 4, 12, '#d9a93a'); }
    S.digits(143, 156, '5', '#2b5a6e'); S.px(148, 156, '#2b5a6e'); S.px(150, 160, '#2b5a6e'); S.line(150, 156, 148, 160, '#2b5a6e');
    S.hline(143, 165, 13, '#ffffff'); S.hline(143, 168, 10, '#ffffff'); S.hline(143, 171, 13, '#cfe8e6');
    // 역 이름판
    S.vline(80, 149, 6, OUT); S.vline(102, 149, 6, OUT);
    S.rect(73, 155, 36, 15, OUT);
    S.rect(74, 156, 34, 13, '#ffffff');
    S.rect(74, 165, 34, 4, '#4fa66a');
    S.disc(80, 160, 3.4, '#4fa66a'); S.digits(79, 158, '2', '#ffffff');
    S.hline(86, 158, 16, '#2e2a45'); S.hline(86, 160, 12, '#2e2a45'); S.hline(88, 162, 8, '#9c9388');
    // 지붕과 기둥
    S.rect(0, 138, W, 8, '#8a9a6a'); S.hline(0, 138, W, '#d5dcb4'); S.hline(0, 139, W, '#b3bf8f');
    S.rect(0, 146, W, 3, '#5d6f55');
    for (const x of [8, 62, 112, 166]) {
      S.rect(x, 149, 4, 56, '#8a9a6a'); S.vline(x, 149, 56, '#66784f'); S.vline(x + 3, 149, 56, '#d5dcb4');
    }
    // 전차선
    S.hline(0, 153, W, '#74659a');
    for (const x of [10, 64, 114, 168]) S.px(x, 152, '#74659a');
    // 바닥과 의자
    S.rect(0, 205, W, 3, '#d9d2c7'); S.hline(0, 206, W, '#f6cf5a');
    S.rect(86, 199, 20, 2, '#9ccfcf'); S.vline(88, 201, 4, '#756d68'); S.vline(103, 201, 4, '#756d68');
    // 사람들: 전철이 떠난 뒤 하나씩 걸어 들어와 다음 전철을 기다린다
    const spots = [24, 40, 54, 78, 124, 140, 156, 184];
    spots.forEach((sx, k) => {
      const enter = 17.2 + k * 0.95;
      if (ct >= 7 && ct < enter) return;
      let x = sx, walking = false;
      if (ct >= enter && ct < enter + 2.6) {
        const u = (ct - enter) / 2.6;
        const from = sx < 97 ? -6 : W + 6;
        x = Math.round(from + (sx - from) * u);
        walking = true;
      }
      person(S, x, 206, k, t, walking);
    });
    S.rect(0, 208, W, 12, '#9c9388'); S.hline(0, 208, W, '#756d68');
    for (let x = 6; x < W; x += 30) S.vline(x, 209, 11, '#756d68');

    // 선로
    S.rect(0, 220, W, 30, '#756d68');
    for (let i = 0; i < 300; i++) S.px(Math.floor(hash(i * 3 + 1) * W), 220 + Math.floor(hash(i * 7 + 2) * 30), hash(i) < 0.5 ? '#9c9388' : '#5a534f');
    for (let x = 1; x < W; x += 7) S.rect(x, 221, 3, 8, '#5a534f');
    S.hline(0, 222, W, '#c9c0b4'); S.hline(0, 227, W, '#c9c0b4'); S.hline(0, 223, W, '#4f456f'); S.hline(0, 228, W, '#4f456f');
    if (tr.on) for (let i = 0; i < 4; i++) car(S, Math.round(tr.x) + i * 97, i, 4, tr.open, t);
    for (let x = 3; x < W; x += 8) S.rect(x, 235, 4, 11, '#5a534f');
    S.hline(0, 237, W, '#edeae4'); S.hline(0, 243, W, '#edeae4'); S.hline(0, 238, W, '#4f456f'); S.hline(0, 244, W, '#4f456f');

    // 우리 승강장
    S.rect(0, 247, W, 3, '#4f456f');
    S.rect(0, 250, W, 3, '#fff6e6');
    S.rect(0, 253, W, 3, '#e6ddd0');
    S.rect(0, 256, W, 8, '#f6cf5a');
    for (let x = 1; x < W; x += 3) { S.px(x, 258, '#d9a93a'); S.px(x + 1, 261, '#d9a93a'); }
    S.rect(0, 264, W, H - 264, '#e6ddd0');
    // 아침 볕의 긴 그림자 (해가 오른쪽 뒤에 있다)
    const shadows = [
      [[172, 300], [180, 300], [122, 372], [108, 372]],
      [[12, 300], [20, 300], [-30, 362], [-44, 362]],
      [[30, 300], [63, 300], [34, 336], [-6, 336]],
      [[66, 300], [86, 300], [74, 314], [52, 314]],
      [[132, 300], [170, 300], [152, 322], [112, 322]],
      [[98, 316], [111, 316], [76, 356], [58, 356]],
    ];
    for (const pts of shadows) S.poly(pts, '#cdc3c4');
    for (let y = 278, r = 0; y < H; y += 14, r++) {
      S.hline(0, y, W, '#d6ccc0');
      for (let x = (r & 1) * 14 - 2; x < W; x += 28) S.vline(x, y, 14, '#d6ccc0');
    }
    for (let x = 12; x < W; x += 28) S.vline(x, 264, 14, '#d6ccc0');
    // 점자 유도 블록
    S.rect(0, 344, W, 7, '#f6cf5a');
    S.hline(0, 346, W, '#d9a93a'); S.hline(0, 348, W, '#d9a93a');
    for (let x = 13; x < W; x += 14) S.vline(x, 344, 7, '#d9a93a');
    S.clip(0, 344, W, 7);
    for (const pts of shadows) {
      for (let y = 344; y < 351; y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length], sy = y + 0.5;
          if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) S.mul(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1, SHADE);
      }
    }
    S.unclip();
    // 타는 곳 번호
    S.box(66, 267, 21, 9, '#4fa66a');
    S.digits(70, 269, '2-3', '#ffffff');
    // 떨어진 낙엽
    for (const l of [[24, 304, 0], [26, 306, 1], [140, 328, 2], [166, 304, 1], [84, 360, 0], [182, 318, 2], [48, 324, 1]]) {
      const c = ['#e8793e', '#d9a93a', '#c85a2e'][l[2]];
      S.rect(l[0], l[1], 2, 1, c); S.px(l[0] + 1, l[1] + 1, c);
    }

    // 우리 쪽 지붕
    S.rect(0, 0, W, 58, '#5d6f55');
    for (const y of [10, 28, 46]) { S.rect(0, y, W, 3, '#465640'); S.hline(0, y + 3, W, '#66784f'); }
    for (const x of [0, 48, 96, 144, 192]) S.rect(x - 2, 0, 4, 58, '#465640');
    S.rect(0, 58, W, 8, '#8a9a6a'); S.hline(0, 58, W, '#d5dcb4'); S.hline(0, 59, W, '#b3bf8f'); S.hline(0, 65, W, '#465640');
    S.rect(18, 50, 30, 2, '#d5dcb4'); S.rect(19, 52, 28, 2, '#ffffff');
    S.rect(148, 50, 30, 2, '#d5dcb4'); S.rect(149, 52, 28, 2, '#ffffff');
    // 기둥 (아래는 빨간 줄무늬)
    for (const x of [12, 172]) {
      S.rect(x, 66, 8, 234, '#8a9a6a');
      S.rect(x, 66, 2, 234, '#66784f');
      S.rect(x + 6, 66, 2, 234, '#d5dcb4');
      for (let y = 264; y < 298; y++) for (let i = 0; i < 8; i++) S.px(x + i, y, ((i + y) >> 2) & 1 ? '#e05a5a' : '#fff6e6');
      S.vline(x, 264, 34, '#b83a48');
      S.rect(x - 1, 298, 10, 3, '#756d68');
    }
    S.box(11, 118, 10, 11, '#4fa66a'); S.digits(14, 121, '2', '#ffffff');
    S.rect(11, 131, 10, 9, '#ffffff'); S.digits(12, 133, '37', '#2e2a45'); S.frame(11, 131, 10, 9, OUT);
    // 감시 카메라
    S.rect(184, 66, 5, 2, '#756d68'); S.disc(186, 69, 2.2, '#2e2a45'); S.px(186, 70, Math.sin(t * 3) > 0 ? '#e05a5a' : '#756d68');

    // 전광판
    S.vline(50, 66, 5, OUT); S.vline(110, 66, 5, OUT);
    S.box(34, 70, 92, 21, '#2e2a45');
    S.rect(36, 72, 88, 17, '#1f1b2e');
    S.disc(44, 80, 5, '#4fa66a'); S.digits(43, 78, '2', '#ffffff');
    S.clip(52, 73, 46, 15);
    const scroll = Math.floor(t * 9);
    for (let g = 0; g < 16; g++) {
      const id = g + Math.floor(scroll / 7);
      if (id % 5 === 4) continue;
      const gx = 52 + g * 7 - (scroll % 7);
      for (let dy = 0; dy < 7; dy++) for (let dx = 0; dx < 5; dx++) {
        if (hash2(id * 13 + dx, dy + id) < 0.52) S.px(gx + dx, 77 + dy, '#f4a259');
      }
    }
    S.unclip();
    S.vline(99, 73, 15, '#2e2a45');
    S.digits(102, 75, '08', '#f6cf5a');
    if (Math.sin(t * 6) > 0) { S.px(110, 76, '#f6cf5a'); S.px(110, 78, '#f6cf5a'); }
    S.digits(112, 75, '12', '#f6cf5a');
    const left = tr.on && ct >= 5 ? 0 : Math.max(1, Math.ceil(((CYCLE - ct) % CYCLE) / 4));
    S.digits(104, 82, String(left), tr.on && ct >= 5 ? '#e05a5a' : '#9ccfcf');
    S.hline(109, 84, 4, '#9ccfcf'); S.hline(109, 86, 6, '#9ccfcf'); S.px(116, 83, '#9ccfcf'); S.vline(117, 82, 5, '#9ccfcf');
    // 나가는 곳
    S.vline(136, 66, 6, OUT); S.vline(154, 66, 6, OUT);
    S.box(130, 72, 31, 14, '#f6cf5a');
    S.frame(130, 72, 31, 14, '#d9a93a');
    S.poly([[134, 79], [139, 75], [139, 77], [145, 77], [145, 81], [139, 81], [139, 83]], '#2e2a45');
    S.digits(151, 76, '3', '#2e2a45');

    // 자판기
    S.rect(29, 231, 34, 70, OUT);
    S.rect(30, 232, 32, 68, '#fff6e6');
    S.rect(30, 232, 3, 68, '#e3d9ea');
    S.rect(30, 232, 32, 7, '#4f7fd0'); S.hline(30, 238, 32, '#2f5aa8');
    S.hline(36, 234, 8, '#ffffff'); S.hline(36, 236, 5, '#cfe8e6'); S.rect(52, 234, 6, 3, '#f6cf5a');
    S.rect(34, 241, 25, 32, OUT);
    S.rect(35, 242, 23, 30, '#2b5a6e');
    const cans = ['#e05a5a', '#f6cf5a', '#4fa66a', '#f4a259', '#9ccfcf', '#eba9a8', '#ffffff', '#c4b5d6'];
    for (let r = 0; r < 3; r++) {
      const y = 244 + r * 9;
      for (let i = 0; i < 5; i++) {
        const c = cans[(r * 3 + i * 2) % cans.length];
        S.rect(37 + i * 4, y, 3, 6, c);
        S.px(37 + i * 4, y, '#ffffff');
        S.px(38 + i * 4, y + 7, r === 1 && i === 3 ? (Math.sin(t * 5) > 0 ? '#e05a5a' : '#2b5a6e') : '#4fa66a');
      }
      S.hline(35, y + 6, 23, '#3e7f8f');
    }
    S.A = 0.18; S.poly([[52, 242], [58, 242], [44, 272], [38, 272]], '#ffffff'); S.A = 1;
    S.rect(35, 276, 9, 6, '#2e2a45'); S.px(37, 278, Math.sin(t * 2.4) > 0.3 ? '#4fa66a' : '#2f7d4f'); S.hline(39, 280, 4, '#756d68');
    S.rect(50, 276, 3, 2, '#756d68'); S.rect(55, 276, 3, 4, '#756d68'); S.px(51, 280, '#e05a5a');
    S.rect(35, 286, 23, 10, OUT); S.rect(36, 287, 21, 8, '#74659a'); S.hline(36, 287, 21, '#9c8bb8');
    S.rect(31, 300, 3, 1, OUT); S.rect(58, 300, 3, 1, OUT);
    // 분리수거함
    S.rect(65, 283, 21, 18, OUT);
    S.rect(66, 284, 9, 16, '#4f7fd0'); S.rect(66, 284, 9, 3, '#2f5aa8'); S.rect(68, 289, 5, 2, '#1f1b2e');
    S.rect(76, 284, 9, 16, '#4fa66a'); S.rect(76, 284, 9, 3, '#2f7d4f'); S.rect(78, 289, 5, 2, '#1f1b2e');

    // 의자와 조는 직장인
    for (let k = 0; k < 3; k++) {
      const x = 131 + k * 13, c = ['#eba9a8', '#9ccfcf', '#fbeed8'][k], d = ['#d9838a', '#62a8b0', '#edd3b4'][k];
      S.rect(x - 1, 270, 13, 15, OUT);
      S.rect(x, 271, 11, 13, c); S.hline(x, 283, 11, d);
      S.rect(x - 1, 285, 13, 6, OUT);
      S.rect(x, 286, 11, 4, c); S.hline(x, 289, 11, d);
    }
    S.rect(134, 291, 2, 9, '#756d68'); S.rect(164, 291, 2, 9, '#756d68'); S.hline(132, 293, 36, '#756d68');
    // 서류 가방
    S.rect(157, 278, 12, 9, OUT); S.rect(158, 279, 10, 7, '#a8765a'); S.hline(158, 281, 10, '#c99a76'); S.rect(161, 276, 4, 2, OUT); S.px(163, 282, '#f6cf5a');
    // 조는 사람: 고개가 천천히 떨어지다 화들짝 든다
    const np = t % 7.5;
    const nod = np < 5.6 ? Math.floor((np / 5.6) * 4) : np < 5.9 ? -1 : 0;
    S.rect(144, 284, 5, 14, '#4f456f'); S.rect(152, 284, 5, 14, '#4f456f');
    S.vline(148, 284, 14, '#74659a'); S.vline(156, 284, 14, '#74659a');
    S.rect(143, 297, 6, 3, '#2e2a45'); S.rect(152, 297, 6, 3, '#2e2a45');
    S.rect(142, 261, 17, 24, OUT);
    S.rect(143, 262, 15, 22, '#4f456f');
    S.poly([[147, 262], [154, 262], [150.5, 271]], '#ffffff');
    S.vline(150, 264, 8, '#e05a5a');
    S.rect(143, 273, 15, 4, '#74659a'); S.hline(143, 276, 15, OUT);
    S.rect(145, 274, 3, 2, '#fbdcc8'); S.rect(154, 274, 3, 2, '#fbdcc8');
    const hy = 253 + nod;
    S.disc(150.5, hy, 6.4, OUT);
    S.disc(150.5, hy, 5.5, '#fbdcc8');
    S.rect(145, hy - 6, 11, 4, '#2e2a45'); S.px(145, hy - 2, '#2e2a45'); S.px(155, hy - 2, '#2e2a45');
    S.rect(146, hy + 1, 9, 4, '#ffffff'); S.hline(147, hy + 3, 7, '#e3d9ea');
    S.hline(147, hy - 1, 2, '#2e2a45'); S.hline(152, hy - 1, 2, '#2e2a45');
    if (nod > 0) for (let k = 0; k < 2; k++) {
      const u = ((t * 0.35 + k * 0.5) % 1);
      S.A = 1 - u;
      const zx = Math.round(160 + u * 7), zy = Math.round(246 - u * 12);
      S.hline(zx, zy, 3, '#74659a'); S.px(zx + 1, zy + 1, '#74659a'); S.hline(zx, zy + 2, 3, '#74659a');
      S.A = 1;
    }

    // 비둘기 두 마리
    const pigeon = (x0, y0, span, period, ph) => {
      const wk = ((t + ph) / period) % 1;
      const tri = wk < 0.5 ? wk * 2 : 2 - wk * 2;
      const bx = Math.round(x0 + tri * span), goingRight = wk < 0.5;
      const peck = ((t + ph) * 1.7) % 3 < 0.45;
      const hop = Math.floor((t + ph) * 4) % 2 && !peck ? 1 : 0;
      const bird = peck
        ? ['.........', '..ggg....', '.ggwgg...', '.ggggghh.', '..gggnhhb', '..o.o....']
        : ['.....hh..', '.....hnb.', '.gggghh..', 'ggwgggn..', '.ggggg...', '..o.o....'];
      S.mul(bx, y0 + 6, 8, 1, SHADE);
      S.sprite(bx, y0 - hop, bird, { g: '#9c9388', w: '#756d68', h: '#74659a', n: '#4fa66a', b: '#f4a259', o: '#e8793e' }, !goingRight);
    };
    pigeon(26, 322, 30, 16, 0);
    pigeon(128, 332, 24, 13, 5.2);

    // 주인공 (뒷모습). 밤 장면과 같은 주황 겉옷과 빨간 헤드폰.
    const down = t % 11 < 4.5 ? 1 : 0;
    const w = tr.wind;
    S.rect(98, 313, 5, 3, '#2e2a45'); S.rect(105, 313, 5, 3, '#2e2a45');
    S.rect(98, 289, 5, 24, '#4f456f'); S.rect(105, 289, 5, 24, '#4f456f');
    S.vline(102, 291, 22, '#74659a'); S.vline(109, 291, 22, '#74659a');
    S.poly([[94, 263], [114, 263], [116, 292], [92, 292]], OUT);
    S.poly([[95, 264], [113, 264], [115, 291], [93, 291]], '#f4a259');
    S.vline(94, 270, 21, '#e8793e'); S.vline(95, 266, 25, '#e8793e');
    S.vline(113, 266, 25, '#f6cf5a');
    S.hline(94, 289, 21, '#e8793e');
    // 팔과 커피
    S.rect(90, 265, 5, 20, OUT); S.rect(91, 266, 3, 18, '#e8793e');
    S.rect(113, 265, 5, 14, OUT); S.rect(114, 266, 3, 12, '#f4a259'); S.vline(116, 266, 12, '#f6cf5a');
    S.rect(89, 284, 6, 8, OUT); S.rect(90, 285, 4, 6, '#ffffff'); S.hline(90, 287, 4, '#a8765a'); S.hline(90, 288, 4, '#a8765a'); S.hline(90, 285, 4, '#e3d9ea');
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.4 + k / 3) % 1);
      S.A = (1 - u) * 0.7;
      S.px(Math.round(92 + Math.sin(u * 5 + k) * 1.5 - w * u * 5), Math.round(283 - u * 9), '#ffffff');
      S.A = 1;
    }
    S.rect(117, 271, 4, 7, OUT); S.rect(118, 272, 2, 5, '#cfe8e6');
    // 가방
    S.rect(96, 265, 16, 19, OUT);
    S.rect(97, 266, 14, 17, '#3e7f8f');
    S.vline(110, 267, 15, '#62a8b0');
    S.rect(99, 274, 10, 7, '#2b5a6e'); S.hline(99, 274, 10, '#62a8b0'); S.px(104, 277, '#f6cf5a');
    S.rect(101, 264, 6, 2, '#2b5a6e');
    // 목도리 (전철이 지나가면 날린다)
    S.rect(97, 259, 15, 5, OUT);
    S.rect(98, 259, 13, 4, '#fff6e6'); S.hline(98, 262, 13, '#e3d9ea');
    for (let k = 0; k < 11; k++) {
      const x = 110 + k * (0.25 + w * 0.95) * -1 + Math.sin(t * 9 + k * 0.8) * w * 1.3;
      const y = 262 + k * (1.15 - w * 0.75);
      S.rect(Math.round(x), Math.round(y), 3, 2, k % 4 < 2 ? '#fff6e6' : '#e3d9ea');
    }
    // 머리와 헤드폰
    const py = 251 + down;
    S.disc(104.5, py, 8.2, OUT);
    S.disc(104.5, py, 7.2, '#2e2a45');
    for (let a = -1.1; a < 0.7; a += 0.14) S.px(104.5 + Math.cos(a) * 6.4, py + Math.sin(a) * 6.4, '#74659a');
    for (let a = -2.8; a <= -0.34; a += 0.05) { S.px(104.5 + Math.cos(a) * 8.6, py + 1 + Math.sin(a) * 8.6, '#edeae4'); S.px(104.5 + Math.cos(a) * 9.6, py + 1 + Math.sin(a) * 9.6, OUT); }
    S.rect(94, py - 3, 5, 9, OUT); S.rect(95, py - 2, 3, 7, '#e05a5a');
    S.rect(110, py - 3, 5, 9, OUT); S.rect(111, py - 2, 3, 7, '#e05a5a'); S.vline(113, py - 2, 7, '#eba9a8');
    // 입김
    const bp = t % 3.6;
    if (bp < 1.6) {
      const u = bp / 1.6;
      S.A = (1 - u) * 0.75;
      S.rect(Math.round(113 + u * 6 - w * u * 8), Math.round(py + 2 - u * 5), 2 + (u > 0.4 ? 1 : 0), 2, '#ffffff');
      S.px(Math.round(116 + u * 8 - w * u * 8), Math.round(py - u * 7), '#ffffff');
      S.A = 1;
    }
    // 바람에 구르는 낙엽
    if (w > 0.15) {
      const lx = W + 10 - ((ct * 46) % (W + 40)), ly = 306 + Math.round(Math.sin(ct * 7) * 2);
      S.rect(Math.round(lx), ly, 2, 2, '#c85a2e'); S.px(Math.round(lx) + 2, ly - 1, '#e8793e');
      const lx2 = W + 60 - ((ct * 38) % (W + 80));
      S.rect(Math.round(lx2), 332 + Math.round(Math.sin(ct * 6 + 1) * 2), 2, 1, '#d9a93a');
    }

    return { ambient: [1, 1, 1], lights: [], palette: PAL, dither: 0 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.stationMorning = { w: W, h: H, draw, palette: PAL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
