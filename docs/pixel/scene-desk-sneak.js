// 장면: 회사 책상 아래로 몰래 보는 폰. 1인칭 컷. 195×422 도트, 화면에서는 2배로 보여 준다.
// 이야기: 오른손은 마우스 위에서 일하는 척하고, 왼손은 책상 밑 무릎 위에서 폰을 쥐고 있다.
//         가끔 "김대리" 하고 부르는 소리가 나면 책상 위로 그림자가 지고, 폰을 얼른 내린다.
// 구도 (ART_RULES.md "구도"): 가장 중요한 것은 책상 밑 어둠 속에서 혼자 빛나는 폰, 그다음은 책상 위의 일하는 척하는 손.
//   위 3분의 1은 환한 책상(내려다본 자판과 마우스), 아래는 책상 그늘. 밝기 차이로 "숨어서 본다"가 읽힌다.
// 손은 손가락이 보이게 그린다(2026-11-14 사용자 지적: 둥근 덩어리 손은 콘티처럼 보인다).
// draw(S, t, o): o.name, o.price, o.change, o.up으로 폰에 보이는 종목을 바꾼다 (scene-office-stall.js와 같다).
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash2 } = PX;
  const K = PX.kit;

  const W = 195, H = 422;
  const EY = 124;            // 책상 앞 모서리가 시작되는 줄
  const UY = 138;            // 이 아래는 책상 그늘
  const OR = '#ee8430', OR_HI = '#fbb058', OR_DK = '#c4601e', OR_LN = '#93431c';
  const SKIN = '#f4c49c', SKIN_HI = '#fbdcc0', SKIN_DK = '#dfa27e', SKIN_LN = '#b9785c';
  const NAVY = '#2b3560', NAVY_HI = '#3f4d7c', NAVY_DK = '#1f2748';

  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 손가락 하나: 윤곽, 살, 밝은 줄, 마디 주름, 손톱
  function finger(S, x0, y0, x1, y1, r, nail) {
    capsule(S, x0, y0, x1, y1, r + 1, SKIN_LN); capsule(S, x0, y0, x1, y1, r, SKIN);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), SKIN_HI);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, SKIN_DK); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, '#fbe6d2'); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }

  // ───────── 책상 위 (환하다, 내려다본 모습) ─────────
  let top = null;
  function getTop() {
    if (top) return top;
    const B = top = K.layer(W, H);
    B.L = 1;   // 겹의 lit은 덮인 정도로 쓰인다. 환하게 두는 일은 draw에서 한다
    B.rect(0, 0, W, EY, '#eadfca');
    for (let y = 0; y < EY; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 9 + 2); if (hv < 0.04) B.px(x, y, '#dfd3bc'); else if (hv > 0.97) B.px(x, y, '#f4ebd8'); }
    for (let y = 14; y < EY; y += 23) for (let x = 0; x < W; x++) if (hash2(x >> 3, y) < 0.6) B.px(x, y, '#e0d4bc');
    // 모니터 아랫부분과 받침
    B.rect(26, 0, 132, 15, '#262840'); B.hline(26, 14, 132, '#16182c'); B.rect(30, 0, 124, 9, '#fbfcf8');
    for (let x = 36; x < 150; x += 13) B.vline(x, 0, 9, '#dfe3dc'); B.hline(30, 4, 124, '#dfe3dc'); B.rect(30, 6, 124, 3, '#e8ece6'); B.rect(32, 7, 16, 1, '#2f8a5c');
    B.px(92, 12, '#6ae090');
    B.mul(60, 15, 72, 16, K.SH2);
    B.rect(84, 15, 24, 9, '#3c3e5a'); B.vline(84, 15, 9, '#5a5c7c'); B.box(70, 22, 52, 9, '#44466a'); B.hline(72, 22, 48, '#7072a0'); B.hline(72, 30, 48, '#2c2e48');
    // 자판
    B.mul(24, 92, 124, 4, K.SH);
    B.box(22, 42, 124, 50, '#e4e2e8'); B.hline(24, 42, 120, '#ffffff'); B.hline(24, 91, 120, '#9a98a8'); B.vline(145, 44, 46, '#b8b6c4');
    for (let r = 0; r < 5; r++) {
      const ky = 46 + r * 9, off = [0, 3, 5, 8, 0][r];
      if (r === 4) { B.box(26, ky, 12, 7, '#f8f8fa'); B.box(40, ky, 12, 7, '#f8f8fa'); B.box(54, ky, 58, 7, '#f8f8fa'); B.hline(55, ky + 6, 56, '#b8b6c4'); B.box(114, ky, 12, 7, '#f8f8fa'); B.box(128, ky, 14, 7, '#f8f8fa'); continue; }
      for (let kx = 26 + off; kx < 136; kx += 9) { B.box(kx, ky, 8, 7, '#f8f8fa'); B.hline(kx + 1, ky + 6, 6, '#b8b6c4'); if (hash2(kx, ky) < 0.5) B.px(kx + 3, ky + 3, '#8a8898'); }
      if (off) B.box(26, ky, off + 7, 7, '#f8f8fa');
    }
    // 머그잔 (위에서 본 모습), 쪽지
    B.mul(6, 60, 18, 16, K.SH2);
    B.disc(13, 64, 8.4, '#c4c2cc'); B.disc(13, 63, 7.6, '#f6f4ee'); B.disc(13, 63, 5.6, '#6a4030'); B.disc(12, 62, 2.4, '#8a5a40'); B.rect(20, 61, 5, 4, '#f6f4ee'); B.hline(20, 65, 5, '#c4c2cc');
    B.rect(4, 86, 18, 16, '#fbe27a'); B.hline(4, 101, 18, '#d8b840'); K.text(B, 5, 89, '퇴근', '#6a5a20', 's');
    // 마우스 판
    B.box(150, 46, 45, 62, '#3d4466'); B.hline(152, 46, 43, '#55608a'); B.hline(152, 107, 43, '#2a3050');
    // 책상 앞 모서리
    B.rect(0, EY, W, 6, '#f6eedc'); B.rect(0, EY + 6, W, 8, '#c8b898'); B.hline(0, EY + 13, W, '#8a7c70');
    return B;
  }

  // ───────── 책상 밑 (어둡다) ─────────
  let under = null;
  function getUnder() {
    if (under) return under;
    const B = under = K.layer(W, H);
    B.L = 1;
    // 바닥 카펫
    B.rect(0, UY, W, H - UY, '#566086');
    for (let y = UY; y < H; y++) for (let x = 0; x < W; x++) { const tile = ((x >> 5) + ((y - UY) >> 5)) & 1; const hv = hash2(x * 3 + 5, y * 7); B.px(x, y, hv < 0.12 ? '#4c567c' : hv > 0.93 ? '#647094' : tile ? '#566086' : '#525c82'); }
    for (let y = UY; y < H; y += 32) B.hline(0, y, W, '#465074'); for (let x = 0; x < W; x += 32) B.vline(x, UY, H - UY, '#465074');
    // 칸막이 아랫단, 본체, 멀티탭과 엉킨 줄
    B.rect(0, UY, W, 26, '#3c4468'); B.hline(0, UY + 25, W, '#2a3052'); B.hline(0, UY + 26, W, '#6a7498');
    B.rect(4, UY + 6, 34, 78, '#2a2c44'); B.vline(4, UY + 6, 78, '#44466a'); B.hline(4, UY + 6, 34, '#55587e'); B.vline(37, UY + 7, 77, '#1c1e34');
    for (let k = 0; k < 6; k++) B.hline(9, UY + 30 + k * 4, 22, '#1c1e34'); B.rect(9, UY + 12, 22, 9, '#1c1e34');
    B.mul(4, UY + 84, 38, 5, [0.6, 0.62, 0.8]);
    B.box(150, UY + 40, 40, 13, '#e4e2e8'); B.hline(152, UY + 40, 36, '#ffffff'); for (let k = 0; k < 4; k++) B.rect(154 + k * 9, UY + 44, 5, 5, '#3a3c58');
    for (const [x0, y0, x1, y1, sag, c] of [[38, UY + 60, 150, UY + 46, 12, '#1c1e34'], [38, UY + 70, 160, UY + 52, 20, '#2a2c44'], [170, UY + 53, 195, UY + 90, -6, '#1c1e34']]) K.wire(B, x0, y0, x1, y1, sag, c);
    // 책상 밑면의 짙은 그늘
    B.mul(0, UY, W, 10, [0.5, 0.52, 0.7]); B.mul(0, UY + 10, W, 14, [0.72, 0.74, 0.86]);
    // 무릎과 허벅지
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      B.ellipse(X(22), 300, 46, 74, NAVY_DK); B.ellipse(X(21), 301, 44.5, 72, NAVY);
      B.poly([[X(-30), 300], [X(64), 300], [X(88), H], [X(-30), H]], NAVY);
      for (let a = -1.5; a < -0.3; a += 0.03) B.px(X(21) - side * Math.cos(a) * 42.5, 301 + Math.sin(a) * 70, NAVY_HI);
      B.line(X(56), 270, X(64), 310, NAVY_DK); B.line(X(30), 244, X(22), 276, NAVY_DK);
    }
    B.poly([[86, 330], [109, 330], [118, H], [77, H]], '#22284a');   // 다리 사이
    return B;
  }

  function draw(S, t, o) {
    S.clear(); S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    // 부르는 소리: 13초마다. 책상 위로 그림자가 지고, 폰을 내린다
    const cyc = (t + 4) % 13, call = cyc < 3.2;
    const hide = call ? Math.min(1, cyc / 0.25) * (cyc > 2.8 ? (3.2 - cyc) / 0.4 : 1) : 0;
    K.over(S, getUnder());
    K.over(S, getTop());
    S.lit.fill(0, 0, UY * W);   // 책상 위는 그늘 조명을 받지 않는다

    // 본체의 불빛
    S.L = 0; S.px(12, UY + 16, Math.floor(t * 3) % 5 ? '#6ae090' : '#2a6a48'); S.px(15, UY + 16, '#f2c230');
    // 모니터의 깜빡이는 칸
    if (Math.floor(t * 1.6) & 1) S.rect(60 + (Math.floor(t * 0.5) % 5) * 13, 1, 11, 3, '#bfe6cc');

    // ── 마우스와 오른손 (일하는 척) ──
    const jig = Math.round(Math.sin(t * 1.7) * 1.5 + Math.sin(t * 0.6) * 1), mx = 170 + jig, my = 74 + Math.round(Math.cos(t * 1.3) * 1);
    S.L = 0;
    S.mul(mx - 9, my + 13, 20, 4, K.SH);
    S.box(mx - 9, my - 14, 19, 28, '#c4c2cc'); S.box(mx - 8, my - 14, 17, 26, '#f0eef2'); S.vline(mx, my - 13, 9, '#b8b6c4'); S.rect(mx - 1, my - 10, 3, 4, '#70748c'); S.vline(mx - 7, my - 10, 18, '#ffffff');
    S.line(mx, my - 15, mx - 2, 46, '#9a98a8');
    // 팔: 화면 오른쪽 아래에서 책상 위로 올라온다
    S.clip(0, 0, W, EY + 14);
    capsule(S, 196, 150, mx + 9, my + 30, 17, OR_LN); capsule(S, 196, 150, mx + 9, my + 30, 15.6, OR);
    for (let k = 0; k < 4; k++) S.line(mx + 2 + k * 6, my + 34 + k * 9, mx + 24 + k * 6, my + 22 + k * 9, '#d9722a');
    capsule(S, mx + 4, my + 30, mx + 18, my + 22, 3, OR_HI);
    capsule(S, mx + 2, my + 22, mx + 14, my + 26, 12, OR_LN); capsule(S, mx + 2, my + 22, mx + 14, my + 26, 10.6, OR_DK);
    // 손등과 손가락 넷, 엄지
    S.ellipse(mx + 3, my + 8, 13.4, 12.4, SKIN_LN); S.ellipse(mx + 3, my + 8, 12.4, 11.4, SKIN); S.ellipse(mx + 8, my + 11, 6, 7, SKIN_DK);
    const click = Math.floor(t * 0.9) % 4 === 0 && (t * 0.9) % 1 < 0.2 ? 1 : 0;
    finger(S, mx - 6, my + 2, mx - 5, my - 13 + click, 3.2, true); finger(S, mx + 1, my, mx + 2, my - 15, 3.3, true);
    finger(S, mx + 8, my + 2, mx + 10, my - 11, 3.1, true); finger(S, mx + 13, my + 6, mx + 17, my - 4, 2.7, true);
    finger(S, mx - 9, my + 10, mx - 15, my + 1, 3.2, true);
    for (const kx of [-5, 2, 9]) S.px(mx + kx, my + 2, SKIN_DK);                                         // 손등의 뼈마디
    S.unclip();

    // 부르는 소리가 나면: 책상 위로 그림자, 말풍선
    if (call) {
      const k = Math.min(1, cyc / 0.4) * (cyc > 2.7 ? Math.max(0, (3.2 - cyc) / 0.5) : 1);
      S.mul(0, 0, Math.round(92 * k), EY, [1 - 0.28 * k, 1 - 0.26 * k, 1 - 0.14 * k]);
      for (let y = 0; y < EY; y += 2) S.mul(Math.round(92 * k), y, 4 + ((y >> 1) % 3) * 2, 2, [0.86, 0.87, 0.93]);
      if (cyc > 0.3 && cyc < 2.6) {
        S.L = 0;
        const bx = 6, by = 18 - (cyc < 0.45 ? 2 : 0);
        S.mul(bx + 2, by + 17, 46, 2, 0.8);
        S.box(bx, by, 46, 17, '#fffdf4'); S.frame(bx + 1, by, 44, 17, '#3a3348'); S.vline(bx, by + 1, 15, '#3a3348'); S.vline(bx + 45, by + 1, 15, '#3a3348');
        S.poly([[bx + 8, by + 16], [bx + 3, by + 23], [bx + 15, by + 16]], '#fffdf4'); S.line(bx + 8, by + 17, bx + 3, by + 23, '#3a3348'); S.line(bx + 3, by + 23, bx + 15, by + 17, '#3a3348');
        K.text(S, bx + 5, by + 4, '김대리', '#3a3348', 'b');
        if (Math.floor(t * 5) & 1) { S.px(bx + 40, by + 4, '#d8454c'); S.px(bx + 40, by + 5, '#d8454c'); S.px(bx + 40, by + 6, '#d8454c'); S.px(bx + 40, by + 8, '#d8454c'); }
      }
    }

    // ── 폰과 왼손 (책상 밑) ──
    const dy = Math.round(hide * 26), px0 = 52, py0 = 196 + dy, pw = 90, ph = 186;
    S.L = 0.55;   // 폰 불빛을 받는 손과 소매는 그늘에 반쯤만 잠기게 (살색이 탁해지지 않게)
    // 왼팔 소매 (왼쪽 아래 구석에서 올라온다)
    capsule(S, 30, 400 + dy, -8, 470 + dy, 25, OR_LN); capsule(S, 30, 399 + dy, -8, 469 + dy, 23.5, OR);
    capsule(S, 33, 384 + dy, 29, 392 + dy, 22, OR_LN); capsule(S, 33, 383 + dy, 29, 391 + dy, 20.5, OR_DK);
    // 손바닥이 폰 왼쪽을 받친다
    S.ellipse(44, 338 + dy, 22, 43, SKIN_LN); S.ellipse(44, 337 + dy, 20.8, 41.8, SKIN); S.ellipse(34, 350 + dy, 9, 26, SKIN_DK);
    // 폰
    S.mul(px0 + 3, py0 + ph, pw - 4, 4, 0.7);
    S.L = 0;
    S.box(px0, py0, pw, ph, '#0d0b1a'); S.box(px0 + 1, py0 + 1, pw - 2, ph - 2, '#2a2233');
    S.vline(px0 + 1, py0 + 4, ph - 8, '#5c5470'); S.hline(px0 + 4, py0 + 1, pw - 8, '#5c5470'); S.rect(px0 + pw / 2 - 8, py0 + 4, 16, 2, '#0d0b1a');
    S.clip(0, 0, W, H);
    K.phoneScreen(S, t, px0 + 5, py0 + 9, pw - 10, ph - 22, o);
    S.unclip();
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    if (hide > 0.5) { S.A = 0.55; S.rect(px0 + 5, py0 + 9, pw - 10, ph - 22, '#0d0b1a'); S.A = 1; }      // 내릴 때는 화면도 어둑하게
    S.L = 0.4;
    // 폰 뒤로 감아 오른쪽 가장자리에 걸친 손가락 넷
    for (let k = 0; k < 4; k++) { const fy = py0 + 62 + k * 21; finger(S, px0 + pw + 9, fy + 3, px0 + pw - 3, fy, 5.2 - (k === 3 ? 0.8 : 0), true); }
    // 엄지: 화면 왼쪽 아래의 매도 위에서 망설인다
    const tap = ((t + 1) % 3.6) < 0.3 && !call ? 2 : 0;
    finger(S, 44, 372 + dy, 67, 351 + dy + tap, 9.2, true);
    S.L = 1;

    return { ambient: [0.5, 0.52, 0.76], lights: [{ x: px0 + pw / 2, y: py0 + 70, r: 120, c: [0.72 * (1 - hide * 0.6), 0.66 * (1 - hide * 0.6), 0.7 * (1 - hide * 0.6)], steps: 5, pow: 1.3, mask: (x, y) => (y > UY ? 1 : 0) }], palette: null, dither: 0 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.deskSneak = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
