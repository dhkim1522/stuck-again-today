// 장면: 낮의 회사, 창가 자리 (13시대). 195×422 도트. "풍부한 도트" 기준의 실내 낮 장면.
// 모니터에는 엑셀, 그 옆에 몰래 세워 둔 폰에는 주식 차트. 창으로 든 햇빛이 블라인드 살 사이로 책상에 줄무늬를 만든다.
// 겹: 하늘 → 구름 → 먼 도시 → 건너편 빌딩 → 창틀과 블라인드 → (지나가는 부장) → 칸막이·책상·모니터·주인공.
// 움직임: 구름, 지나가는 부장, 폰 차트, 엑셀 칸, 커피 김, 타자 치는 손, 화분 잎, 벽시계.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const { clamp, SH, SH2, LEAF, tuft } = K;
  const W = 195, H = 422;
  // 창 (유리 안쪽)
  const WX = 10, WY = 14, WW = 175, WH = 168;
  const PY = 200;   // 칸막이 윗줄
  const DY = 268;   // 책상 윗면이 시작하는 줄

  const SKY_KEYS = [[0, '#2a60bc'], [0.4, '#4a8ad8'], [0.75, '#7cb6ec'], [1, '#bcdcf6']];
  let sky = null, clouds = null;
  function back(S, t) {
    S.col.set(sky || (sky = K.bandSky(W, H, SKY_KEYS, 16, 190)));
    if (!clouds) clouds = [
      { c: K.makeCloud(21, 110, 70, 70), x: 60, y: 150, v: 0.05 },
      { c: K.makeCloud(22, 60, 22, 26, { puff: 0.13 }), x: 150, y: 60, v: 0.12 },
      { c: K.makeCloud(23, 36, 10, 12, { puff: 0.13 }), x: 40, y: 44, v: 0.1 },
    ];
    for (const c of clouds) { const span = W + 200; K.blitCloud(S, c.c, ((c.x + t * c.v + 100) % span + span) % span - 100, c.y); }
    // 먼 도시 두 겹
    for (const L of [{ base: 150, n: 14, h: [10, 40], body: '#9bb9e7', lit: '#bcd3f1', dark: '#86a7de', seed: 5 }, { base: 166, n: 10, h: [14, 52], body: '#7f9fda', lit: '#a8c3ec', dark: '#6a8bcd', seed: 6 }]) {
      const r = rng(L.seed);
      S.rect(0, L.base - 4, W, 60, L.body);
      for (let i = 0; i < L.n; i++) {
        const w = 7 + (r() * 9 | 0), x = Math.round((i + r() * 0.8) * (W / L.n)) - 3, h = L.h[0] + (r() * (L.h[1] - L.h[0]) | 0), y = L.base - h;
        S.rect(x, y, w, h + 60, L.body); S.rect(x, y, 2, h + 60, L.lit); S.vline(x + w - 1, y, h + 60, L.dark); S.hline(x, y, w, L.lit);
        for (let yy = y + 3; yy < L.base + 30; yy += 3) for (let xx = x + 3; xx < x + w - 1; xx += 2) if (r() < 0.7) S.px(xx, yy, L.dark);
        if (r() < 0.4) S.vline(x + (w >> 1), y - 5, 5, L.dark);
      }
    }
    // 건너편 유리 빌딩 (오른쪽)과 낮은 건물 (왼쪽)
    S.rect(118, 52, 70, 140, '#5f84c4'); S.rect(118, 52, 3, 140, '#a9c6ee'); S.hline(118, 52, 70, '#cfe2f8');
    for (let y = 58; y < 190; y += 9) { S.hline(121, y + 7, 67, '#4a6cae'); for (let x = 124; x < 188; x += 10) { S.rect(x, y, 7, 6, '#7fa6de'); S.px(x, y, '#d6e8fa'); S.hline(x, y + 5, 7, '#5a80c4'); if (hash2(x, y) < 0.2) S.rect(x, y, 7, 6, '#bcd8f4'); } }
    S.rect(140, 40, 26, 12, '#5273b8'); S.vline(152, 26, 14, '#5273b8'); S.px(152, 25, '#e8788a');
    S.rect(0, 132, 70, 60, '#d9c8b4'); S.rect(0, 132, 70, 3, '#f0e4d0'); S.rect(66, 132, 4, 60, '#b09a8c');
    for (let y = 140; y < 190; y += 11) for (let x = 5; x < 62; x += 12) { S.rect(x, y, 8, 7, '#4f6a9c'); S.hline(x, y, 8, '#8fb0dc'); }
    S.rect(8, 122, 16, 10, '#c9b8a4'); S.box(40, 118, 14, 14, '#3f78c8'); S.vline(41, 120, 10, '#7fb0ec');
    tuft(S, 31, 76, 190, 10, 12, K.LEAF_FAR, 30); tuft(S, 32, 96, 194, 9, 8, K.LEAF_FAR, 22);
  }

  // 창틀과 블라인드 (유리 자리는 비워 둔다)
  let frame = null;
  function getFrame() {
    if (frame) return frame;
    const B = frame = K.layer(W, H);
    B.L = 1;
    B.rect(0, 0, W, PY, '#e6e1d8');
    for (let y = 0; y < PY; y++) for (let x = 0; x < W; x++) if (hash2(x * 3, y * 5) < 0.03) B.px(x, y, '#dcd6cc');
    B.rect(WX - 4, WY - 4, WW + 8, WH + 8, '#f6f4ee'); B.frame(WX - 4, WY - 4, WW + 8, WH + 8, '#b8b6c0'); B.hline(WX - 3, WY - 3, WW + 6, '#ffffff');
    // 유리 구멍
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) { const i = y * W + x; B.lit[i] = 0; B.col[i * 3] = B.col[i * 3 + 1] = B.col[i * 3 + 2] = 0; }
    for (const mx of [WX + 57, WX + 116]) { B.rect(mx, WY, 3, WH, '#f6f4ee'); B.vline(mx + 2, WY, WH, '#b8b6c0'); }
    B.frame(WX - 1, WY - 1, WW + 2, WH + 2, '#a09eac');
    // 유리의 엷은 빗금
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) { const k = (x + y * 0.8) % 61; if (k < 3) { B.A = 0.16; B.px(x, y, '#ffffff'); } else if (k > 7 && k < 8.5) { B.A = 0.1; B.px(x, y, '#ffffff'); } }
    B.A = 1;
    // 블라인드: 위쪽 3분의 1만 내렸다
    for (let y = WY; y < WY + 58; y += 4) { B.rect(WX, y, WW, 3, '#f4efe2'); B.hline(WX, y, WW, '#fffdf4'); B.hline(WX, y + 2, WW, '#cdc6b8'); }
    B.rect(WX, WY + 58, WW, 3, '#d8d2c6'); B.hline(WX, WY + 60, WW, '#a8a2a0');
    for (const cx of [WX + 30, WX + 146]) B.vline(cx, WY, 60, '#bdb6aa');
    B.vline(WX + WW - 5, WY + 60, 54, '#e8e2d6'); B.rect(WX + WW - 6, WY + 114, 3, 5, '#c9c2b6');
    // 창턱과 그 위의 물건
    B.rect(WX - 6, WY + WH + 4, WW + 12, 5, '#f2efe8'); B.hline(WX - 6, WY + WH + 4, WW + 12, '#ffffff'); B.hline(WX - 6, WY + WH + 8, WW + 12, '#a8a6b2');
    B.mul(0, WY + WH + 9, W, 3, SH2);
    // 벽시계
    return B;
  }

  // 칸막이, 책상, 모니터, 주인공
  let front = null;
  function getFront() {
    if (front) return front;
    const B = front = K.layer(W, H);
    B.L = 1;
    // 칸막이
    B.rect(0, PY, W, DY - PY, '#6d86b2');
    for (let y = PY + 3; y < DY; y++) for (let x = 0; x < W; x++) { if (((x + y) & 1) === 0 && hash2(x, y) < 0.5) B.px(x, y, '#667fac'); else if (hash2(x * 7, y * 3) < 0.04) B.px(x, y, '#7b93bc'); }
    B.rect(0, PY, W, 3, '#dfe1e8'); B.hline(0, PY, W, '#ffffff'); B.hline(0, PY + 2, W, '#9a9cb0');
    for (const x of [46, 150]) { B.vline(x, PY + 3, DY - PY - 3, '#586f9c'); B.vline(x + 1, PY + 3, DY - PY - 3, '#8098c4'); }
    // 칸막이에 꽂은 것: 달력, 쪽지, 사진, 사원증
    B.rect(8, PY + 10, 30, 34, '#fbf8f0'); B.rect(8, PY + 10, 30, 8, '#d8454c'); K.text(B, 20, PY + 11, '6', '#fffaea', 's');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) B.px(11 + c * 5, PY + 23 + r * 5, r === 2 && c === 3 ? '#d8454c' : '#9a98a8');
    B.frame(24, PY + 31, 5, 5, '#d8454c'); B.mul(9, PY + 44, 30, 2, SH2); B.px(22, PY + 8, '#e8b830');
    for (const [x, y, c, d] of [[156, PY + 9, '#fbe27a', '#d8b840'], [171, PY + 14, '#f8a8b8', '#d87a90'], [160, PY + 26, '#a8e0c0', '#70b890']]) { B.rect(x, y, 13, 12, c); B.hline(x, y + 11, 13, d); B.hline(x + 2, y + 3, 8, '#6a6880'); B.hline(x + 2, y + 6, 6, '#6a6880'); B.px(x + 6, y - 1, '#d8454c'); }
    B.rect(176, PY + 32, 14, 11, '#fbf8f0'); B.rect(177, PY + 33, 12, 7, '#7fb0e0'); B.rect(177, PY + 37, 12, 3, '#6aa060'); B.px(186, PY + 34, '#fbe27a');
    B.vline(148, PY + 2, 16, '#3a6ac8'); B.rect(143, PY + 18, 11, 15, '#fbf8f0'); B.frame(143, PY + 18, 11, 15, '#9a98a8'); B.rect(146, PY + 21, 5, 5, '#f0c098'); B.rect(146, PY + 20, 5, 2, '#221e36'); B.hline(145, PY + 29, 7, '#3a6ac8');
    // 책상 윗면
    B.rect(0, DY, W, 76, '#eadfca');
    for (let y = DY; y < DY + 76; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 9 + 2); if (hv < 0.04) B.px(x, y, '#dfd3bc'); else if (hv > 0.97) B.px(x, y, '#f4ebd8'); }
    for (let y = DY + 9; y < DY + 76; y += 17) for (let x = 0; x < W; x++) if (hash2(x >> 3, y) < 0.6) B.px(x, y + (hash2(x >> 4, y + 1) < 0.3 ? 1 : 0), '#e0d4bc');
    B.mul(0, DY, W, 3, SH2);
    B.rect(0, DY + 76, W, 5, '#c8b898'); B.hline(0, DY + 76, W, '#f6eedc'); B.hline(0, DY + 80, W, '#8a7c70');
    B.rect(0, DY + 81, W, H - DY - 81, '#3c4060');
    for (let y = DY + 81; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x * 3 + 5, y * 7) < 0.1) B.px(x, y, '#444968');
    B.mul(0, DY + 81, W, 8, [0.7, 0.72, 0.85]);
    // 모니터
    B.mul(60, DY + 2, 86, 5, SH);
    B.rect(88, DY - 10, 20, 12, '#3c3e5a'); B.vline(88, DY - 10, 12, '#5a5c7c'); B.rect(76, DY + 1, 44, 4, '#44466a'); B.hline(76, DY + 1, 44, '#7072a0');
    B.rect(48, PY - 6, 100, 70, '#262840'); B.hline(48, PY - 6, 100, '#4a4c6c'); B.vline(48, PY - 6, 70, '#3a3c5a'); B.rect(48, PY + 60, 100, 4, '#1c1e34');
    B.px(98, PY + 61, '#6ae090');
    // 엑셀 화면
    const sx = 51, sy = PY - 3, sw = 94, sh = 61;
    B.rect(sx, sy, sw, sh, '#fbfcf8');
    B.rect(sx, sy, sw, 5, '#2f8a5c'); B.hline(sx + 2, sy + 2, 14, '#bfe6cc'); B.px(sx + sw - 3, sy + 2, '#ffffff'); B.px(sx + sw - 6, sy + 2, '#bfe6cc');
    B.rect(sx, sy + 5, sw, 4, '#e8ece6'); for (let k = 0; k < 9; k++) B.rect(sx + 2 + k * 6, sy + 6, 4, 2, k === 2 ? '#2f8a5c' : '#b8beb8');
    B.rect(sx, sy + 9, 6, sh - 9, '#eef0ec');
    for (let y = sy + 13; y < sy + sh; y += 5) B.hline(sx, y, sw, '#dfe3dc');
    for (let x = sx + 6; x < sx + sw; x += 13) B.vline(x, sy + 9, sh - 9, '#dfe3dc');
    const r = rng(8);
    for (let ry = 0; ry < 9; ry++) for (let cx = 0; cx < 4; cx++) { const q = r(); if (q < 0.8) B.hline(sx + 8 + cx * 13, sy + 11 + ry * 5, 3 + (q * 9 | 0), cx === 0 ? '#3a3c58' : q < 0.15 ? '#d8454c' : '#70748c'); }
    B.rect(sx + 6, sy + 9, sw - 6, 4, '#d6ecd8'); for (let cx = 0; cx < 7; cx++) B.hline(sx + 8 + cx * 13, sy + 10, 7, '#2f8a5c');
    B.rect(sx + 60, sy + 26, 31, 26, '#ffffff'); B.frame(sx + 60, sy + 26, 31, 26, '#b8beb8');
    [9, 13, 7, 16, 11].forEach((hh, k) => B.rect(sx + 63 + k * 5, sy + 49 - hh, 3, hh, k === 3 ? '#e8a030' : '#4a8ad8'));
    for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) { const k = (x + y * 0.9) % 53; if (k < 2.5) { B.A = 0.22; B.px(x, y, '#cfe4ff'); } }
    B.A = 1;
    // 왼쪽: 화분, 서류 더미, 머그잔
    B.mul(4, DY + 18, 26, 4, SH);
    B.rect(8, DY + 4, 16, 3, '#d8814a'); B.hline(8, DY + 4, 16, '#f0a868'); B.rect(10, DY + 7, 12, 12, '#c06a3c'); B.vline(10, DY + 7, 12, '#e08a54'); B.vline(21, DY + 7, 12, '#8e4a30');
    tuft(B, 51, 16, DY - 8, 11, 12, LEAF, 40);
    B.mul(28, DY + 40, 34, 4, SH);
    for (let k = 0; k < 5; k++) { B.rect(24 + (k & 1), DY + 36 - k * 3, 34, 3, k === 2 ? '#f4e8b8' : '#fbfaf4'); B.hline(24 + (k & 1), DY + 38 - k * 3, 34, '#b9b6c0'); }
    B.hline(28, DY + 26, 20, '#9a98a8'); B.hline(28, DY + 28, 14, '#9a98a8'); B.rect(50, DY + 24, 5, 5, '#d8454c');
    B.mul(34, DY + 60, 16, 3, SH);
    B.rect(32, DY + 46, 13, 14, '#f6f4ee'); B.vline(32, DY + 46, 14, '#ffffff'); B.vline(44, DY + 47, 13, '#c4c2cc'); B.hline(33, DY + 46, 11, '#6a4030'); B.hline(33, DY + 47, 11, '#8a5a40');
    B.rect(45, DY + 49, 3, 2, '#f6f4ee'); B.rect(47, DY + 51, 2, 5, '#f6f4ee'); B.rect(45, DY + 56, 3, 2, '#dcdae0'); B.rect(35, DY + 52, 6, 4, '#3f78c8');
    // 오른쪽: 몰래 세워 둔 폰 (화면은 draw에서), 볼펜통
    B.mul(153, DY + 12, 22, 4, SH);
    B.rect(150, DY - 26, 21, 38, '#1c1e34'); B.hline(150, DY - 26, 21, '#4a4c6c'); B.vline(150, DY - 26, 38, '#3a3c5a'); B.rect(148, DY + 8, 25, 5, '#70748c'); B.hline(148, DY + 8, 25, '#a0a4b8');
    B.mul(178, DY + 26, 14, 3, SH);
    B.rect(177, DY + 8, 13, 18, '#4a5068'); B.vline(177, DY + 8, 18, '#70768e'); B.hline(177, DY + 8, 13, '#2c3048');
    B.vline(180, DY - 2, 10, '#d8454c'); B.vline(183, DY - 5, 13, '#3f78c8'); B.vline(186, DY - 1, 9, '#e8b830'); B.px(183, DY - 6, '#1c1e34');
    // 자판과 마우스
    B.mul(58, DY + 52, 82, 4, SH);
    B.rect(56, DY + 34, 82, 18, '#e4e2e8'); B.hline(56, DY + 34, 82, '#ffffff'); B.hline(56, DY + 51, 82, '#9a98a8');
    for (let ry = 0; ry < 4; ry++) for (let kx = 0; kx < 19; kx++) { B.rect(58 + kx * 4 + (ry & 1), DY + 36 + ry * 4, 3, 3, '#f8f8fa'); B.px(60 + kx * 4 + (ry & 1), DY + 38 + ry * 4, '#b8b6c4'); }
    B.mul(146, DY + 50, 12, 3, SH);
    B.box(145, DY + 36, 10, 14, '#f0eef2'); B.vline(150, DY + 37, 4, '#b8b6c4'); B.hline(146, DY + 49, 8, '#a8a6b4');

    // 창으로 든 햇빛: 블라인드 살 그림자가 칸막이와 책상에 줄무늬로 진다
    const m = new Uint8Array(W * H), c = B.col;
    for (let y = PY + 3; y < DY + 76; y++) for (let x = 0; x < W; x++) {
      if ((x >= 51 && x < 145 && y < PY + 58) || (x >= 150 && x < 171 && y < DY + 12)) continue;   // 스스로 빛나는 화면은 그늘지지 않는다
      const u = x + (y - PY) * 0.5;
      if (u < 74 || u > 214) { m[y * W + x] = 1; continue; }        // 햇빛이 닿지 않는 곳
      const band = (y - PY) * 1.0 + x * 0.22;
      if (y < DY + 20 ? (band % 9) < 3.2 : false) m[y * W + x] = 1; // 블라인드 살
    }
    K.shade(B, m, [0.74, 0.77, 0.94]);

    // 의자와 주인공 (뒷모습)
    B.mul(52, DY + 70, 92, 6, SH);
    B.rect(58, 352, 80, 70, '#2a2c46'); B.box(60, 346, 76, 10, '#34365a'); B.hline(62, 346, 72, '#55587e');
    for (let y = 356; y < H; y += 2) for (let x = 60; x < 136; x += 2) if (((x + y) >> 1) & 1) B.px(x, y, '#33355a');
    B.vline(58, 352, 70, '#44466a'); B.vline(137, 352, 70, '#1c1e34');
    const shl = [[56, 352], [58, 334], [70, 322], [88, 318], [108, 318], [126, 322], [138, 334], [140, 352]];
    B.poly(shl, '#ee8430');
    B.poly([[108, 318], [126, 322], [138, 334], [140, 352], [118, 352], [114, 330]], '#f9a850');           // 햇빛 받는 오른쪽 어깨
    B.poly([[56, 352], [58, 334], [70, 322], [78, 320], [76, 352]], '#c4601e');
    for (let k = 0; k < 3; k++) B.hline(60, 330 + k * 8, 78, k === 0 ? '#d87226' : '#c4601e');
    B.line(58, 334, 70, 322, '#93431c'); B.line(126, 322, 138, 334, '#fcc878');
    B.rect(90, 312, 16, 8, '#e0a078'); B.hline(90, 318, 16, '#b87858');
    B.ellipse(98, 298, 18, 18, '#221e36'); B.ellipse(104, 291, 8, 6, '#3d3860'); B.px(108, 288, '#5a5488');
    for (let x = 82; x < 115; x += 3) B.px(x, 314 + (hash(x) * 3 | 0), '#221e36');
    // 헤드폰
    for (let a = 0; a <= 40; a++) { const q = Math.PI + a / 40 * Math.PI, hx = 98 + Math.cos(q) * 19, hy = 296 + Math.sin(q) * 19; B.rect(Math.round(hx), Math.round(hy), 2, 2, a > 22 ? '#f47868' : '#d83a40'); }
    B.box(76, 290, 7, 15, '#d83a40'); B.vline(76, 292, 11, '#8f1f30'); B.box(113, 290, 7, 15, '#e84a4a'); B.vline(119, 292, 11, '#f8a090');
    return B;
  }

  function boss(S, t) {
    const per = 21, u = (t % per) / per;
    if (u > 0.42) return;
    const x = Math.round(-26 + (u / 0.42) * (W + 50)), bob = Math.floor(t * 4) & 1, y = 164 + bob;
    S.ellipse(x, y + 36, 18, 14, '#2c3250'); S.rect(x - 16, y + 30, 32, 20, '#2c3250');
    S.rect(x - 3, y + 21, 7, 5, '#c89a80'); S.poly([[x - 5, y + 24], [x + 6, y + 24], [x + 1, y + 34]], '#f2f0ea'); S.vline(x, y + 26, 9, '#8a3040');
    S.ellipse(x, y + 11, 10, 11, '#d8a888'); S.ellipse(x - 2, y + 6, 9, 5, '#3a3448'); S.rect(x - 10, y + 6, 4, 9, '#3a3448');
    S.hline(x - 3, y + 2, 9, '#e6bc9c');                                           // 훤한 정수리
    S.rect(x + 3, y + 11, 6, 3, '#2c2a44'); S.px(x + 9, y + 12, '#d8a888'); S.hline(x - 8, y + 12, 11, '#2c2a44'); // 안경
    S.hline(x + 4, y + 17, 4, '#9a6a58');
  }

  function live(S, t) {
    // 폰 화면: 오르는 빨간 선
    const px = 152, py = DY - 24, pw = 17, ph = 30;
    S.rect(px, py, pw, ph, '#151228');
    S.hline(px + 1, py + 2, 8, '#ece5d6'); S.hline(px + 1, py + 5, 11, '#ff6b6b'); S.px(px + pw - 3, py + 2, '#fcd58e');
    let last = 0;
    for (let x = 0; x < pw - 2; x++) {
      const v = 18 - x * 0.55 + Math.sin(x * 0.9 + 2) * 2 + (x > 9 ? -4 : 0) + Math.sin(t * 2 + x) * (x > 12 ? 1 : 0);
      const y = clamp(Math.round(py + 8 + v * 0.8), py + 8, py + ph - 6);
      if (x) S.vline(px + 1 + x, Math.min(last, y), Math.abs(last - y) + 1, '#ff6b6b'); else S.px(px + 1, y, '#ff6b6b');
      last = y;
    }
    S.rect(px + 1, py + ph - 4, 7, 3, '#3f6fd8'); S.rect(px + 9, py + ph - 4, 7, 3, '#d8454c');
    if (Math.floor(t * 2) & 1) S.px(px + pw - 2, last, '#ffffff');
    // 엑셀: 고른 칸이 옮겨 다닌다
    const cell = Math.floor(t * 0.7) % 12, cx = 57 + (cell % 3) * 13, cy = PY + 6 + Math.floor(cell / 3) * 5 + 5;
    S.frame(cx, cy, 14, 6, '#2f8a5c');
    // 커피 김
    for (let k = 0; k < 3; k++) { const u = (t * 0.4 + k / 3) % 1; S.A = 0.7 * (1 - u); S.px(38 + Math.round(Math.sin(u * 6 + k * 2) * 1.5), DY + 44 - Math.round(u * 12), '#ffffff'); }
    S.A = 1;
    // 타자 치는 손
    const tap = Math.floor(t * 7) % 4;
    S.rect(60, DY + 46 - (tap === 0 ? 1 : 0), 9, 6, '#e0a078'); S.hline(60, DY + 46 - (tap === 0 ? 1 : 0), 9, '#f4c49c'); S.rect(56, DY + 50, 8, 8, '#ee8430');
    S.rect(124, DY + 46 - (tap === 2 ? 1 : 0), 9, 6, '#f4c49c'); S.hline(124, DY + 51, 9, '#e0a078'); S.rect(130, DY + 50, 8, 8, '#f9a850');
    // 화분 잎 하나가 살랑인다
    if (Math.sin(t * 1.1) > 0.4) { S.px(27, DY - 12, LEAF[6]); S.px(28, DY - 13, LEAF[7]); }
  }

  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  function draw(S, t) {
    S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    back(S, t);
    K.over(S, getFrame());
    boss(S, t);
    K.over(S, getFront());
    live(S, t);
    return OPT;
  }
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.dayOffice = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
