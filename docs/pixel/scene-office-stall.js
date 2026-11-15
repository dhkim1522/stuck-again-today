// 장면: 회사 화장실 칸 (근무 시간에 숨어서 폰을 본다). 1인칭 컷. 195×422 도트, 화면에서는 2배로 보여 준다.
// 이야기: 문을 잠그고 앉아 두 손으로 폰을 쥐고 있다. 엄지는 매도와 매수 위에서 망설인다.
//         문 아래 틈으로 누군가의 구두가 지나가다 가끔 멈추고, 폰 위쪽에는 부장님의 알림이 내려온다.
// 구도 (2026-11-13 사용자 지적으로 다시 잡음): 중요한 것은 폰 화면 하나, 그다음이 문틈의 구두다.
//   폰과 손을 화면 폭의 절반 가까이로 크게 그리고, 배경은 문·잠금 표시·문틈만 남겼다. 무릎은 양옆을 가리는 어두운 덩어리다.
//   (처음 판은 문에 가방·금연 딱지·점검표·광고를 붙였다가 시선을 흩뜨린다는 지적을 받고 지웠다.)
// 색은 직접 고른다(팔레트 맞춤 없음). 낮의 회사 책상(scene-day-office.js)과 같은 방식.
// draw(S, t, o): o.name('별빛엔터'), o.price('48350'), o.change('+8.4%'), o.up(참/거짓)으로 폰에 보이는 종목을 바꾼다.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash } = PX;
  const K = PX.kit;

  const W = 195, H = 422;
  const VX = 97, VY = 58;                              // 소실점 (문 쪽, 화면 위쪽)
  const DL = 22, DR = 172, DB = 114, FY = 126;         // 문 면의 왼쪽·오른쪽·아래, 칸 안 바닥이 시작되는 줄

  // 배경은 대비를 낮춘다 (시선이 폰으로 가도록)
  const WALL = '#c3ccc9', WALL_SH = '#b3bdbb';
  const DOOR = '#ccd4cf', DOOR_SH = '#c0c9c5', DOOR_DK = '#aab4b1';
  const POST = '#a4aeb2', POST_HI = '#c9d1d4', POST_DK = '#869196';
  const TILE = '#99a4b6', TILE2 = '#a0abbc', GROUT = '#8a95a9';
  const NAVY = '#2b3560', NAVY_HI = '#3f4d7c', NAVY_DK = '#1f2748';
  const OR = '#ee8430', OR_HI = '#fbb058', OR_DK = '#c4601e', OR_LN = '#93431c';
  const SKIN = '#f4c49c', SKIN_HI = '#fbdcc0', SKIN_DK = '#dfa27e', SKIN_LN = '#b9785c';
  const P = { b: SKIN, hi: SKIN_HI, dk: SKIN_DK, ln: SKIN_LN, nail: '#fbe6d2' };

  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 손가락 한 마디: 윤곽 → 살 → 빛 받는 줄(늘 위쪽) → 마디 주름 둘 → (끝이면) 손톱. (x1,y1)이 손끝. scene-special.js와 같은 방식
  function finger(S, x0, y0, x1, y1, r, nail, P) {
    capsule(S, x0, y0, x1, y1, r + 1, P.ln); capsule(S, x0, y0, x1, y1, r, P.b);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, up = dx > 0 ? -1 : 1, nx = -dy / len * up, ny = dx / len * up;
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), P.hi);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, P.dk); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, P.nail); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }

  // ───────── 폰 화면: 증권 앱 (글자가 읽히는 크기) ─────────
  function phoneScreen(S, t, sx, sy, sw, sh, o) {
    const up = !o || o.up == null ? true : !!o.up, col = up ? '#ff6b6b' : '#62a2ff';
    S.rect(sx, sy, sw, sh, '#151228');
    // 종목 이름
    S.px(sx + 5, sy + 7, '#9d97d6'); S.px(sx + 4, sy + 8, '#9d97d6'); S.px(sx + 3, sy + 9, '#9d97d6'); S.px(sx + 4, sy + 10, '#9d97d6'); S.px(sx + 5, sy + 11, '#9d97d6');
    S.box(sx + 10, sy + 4, 11, 11, '#84407a'); S.rect(sx + 14, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + 12, sy + 8, 7, 3, '#fcd58e');
    K.text(S, sx + 24, sy + 5, (o && o.name) || '별빛엔터', '#ece5d6', 's');
    S.rect(sx + sw - 9, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + sw - 11, sy + 8, 7, 3, '#fcd58e');
    // 지금 값과 오늘 등락
    const xe = S.digits(sx + 5, sy + 22, (o && o.price) || '48350', '#ece5d6', 2);
    K.text(S, xe + 1, sy + 23, '원', '#9d97d6', 's');
    K.text(S, sx + 5, sy + 37, (o && o.change) || '+8.4%', col, 'b');
    // 선 차트 (끝이 살아 움직인다)
    const cx = sx + 4, cy = sy + 52, cw = sw - 8, ch = 58;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 4) S.rect(cx + x, cy + ch - 14, 2, 1, '#2a2550');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = 0.16 + u * 0.14 + (u > 0.56 ? 0.42 : 0) + (PX.vnoise(x / 5.3, 3, 7) - 0.5) * 0.16 + (PX.vnoise(x / 1.9, 9, 4) - 0.5) * 0.05;
      if (x >= cw - 4) v += Math.sin(t * 2.3 + x) * 0.03 + (hash(Math.floor(t * 3) + x) - 0.5) * 0.04;
      if (!up) v = 1 - v;
      const y = Math.round(cy + ch - 4 - v * (ch - 12));
      S.A = 0.16; S.rect(cx + x, y + 2, 1, cy + ch - y - 2, col); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 2, col);
      py = y;
    }
    if (Math.floor(t * 2) % 2) S.rect(cx + cw - 3, py - 1, 4, 4, '#fbf7ea');
    // 기간
    for (let i = 0; i < 4; i++) S.box(sx + 4 + i * 18, sy + 114, 16, 9, i === 0 ? '#ece5d6' : '#1e1a38');
    // 매도 / 매수
    S.box(sx + 4, sy + 130, 34, 20, '#2a4a9c'); S.box(sx + 4, sy + 130, 34, 17, '#3f6fd8');
    K.text(S, sx + 12, sy + 134, '매도', '#fff8ee', 's');
    S.box(sx + sw - 38, sy + 130, 34, 20, '#9c2a38'); S.box(sx + sw - 38, sy + 130, 34, 17, '#d8454c');
    K.text(S, sx + sw - 30, sy + 134, '매수', '#fff8ee', 's');
    // 부장님의 알림이 위에서 내려왔다가 올라간다
    const ph = ((t + 5) % 13);
    if (ph < 4.4) {
      const k = ph < 0.3 ? ph / 0.3 : ph > 4.1 ? (4.4 - ph) / 0.3 : 1, by = Math.round(sy + 2 - 28 * (1 - k));
      S.clip(sx, sy, sw, sh);
      S.mul(sx + 3, by + 24, sw - 6, 3, 0.7);
      S.box(sx + 2, by, sw - 4, 25, '#ece5d6');
      S.box(sx + 5, by + 4, 15, 16, '#d39858'); S.rect(sx + 9, by + 7, 7, 6, '#f4c49c'); S.rect(sx + 9, by + 6, 7, 2, '#3a3348'); S.rect(sx + 8, by + 14, 9, 6, '#3d4466'); // 부장님 얼굴
      K.text(S, sx + 23, by + 3, '부장님', '#151228', 's');
      K.text(S, sx + 23, by + 13, '어디야', '#6b5d92', 's');
      S.rect(sx + sw - 10, by + 5, 4, 4, '#d8454c');
      S.unclip();
    }
  }

  // ───────── 전체 장면 ─────────
  function draw(S, t, o) {
    S.clear();
    S.lit.fill(1); S.L = 1; S.A = 1;

    // 문틈 밖 복도 바닥 (환하다)
    S.rect(DL, DB, DR - DL, FY - DB, '#d6dce4');
    S.hline(DL, DB + 6, DR - DL, '#c6cdd8');

    // 문틈으로 지나가는 구두: 9초마다 한 번, 세 번에 한 번은 문 앞에서 멈춰 선다
    {
      const period = 9, n = Math.floor((t + 2) / period), ph = (t + 2) - n * period;
      const stops = n % 3 === 1;
      let x = null, step = 0;
      if (stops) {
        if (ph < 2) x = DL - 20 + ph / 2 * 88; else if (ph < 5.5) x = DL + 68; else if (ph < 7.5) x = DL + 68 + (ph - 5.5) / 2 * 110;
        step = ph >= 2 && ph < 5.5 ? 0 : Math.floor(ph * 4) % 2;
      } else if (ph < 3.6) { x = DL - 20 + ph / 3.6 * 180; step = Math.floor(ph * 4) % 2; }
      if (x != null) {
        S.clip(DL + 1, DB, DR - DL - 2, FY - DB);
        const sx = Math.round(x);
        S.mul(sx - 2, DB + 9, 34, 3, 0.78);
        S.rect(sx + 1, DB, 10, 4, '#3a3348'); S.rect(sx + 18, DB, 10, 5, '#3a3348');                     // 바짓단
        S.box(sx, DB + 3 - step, 14, 7, '#221e30'); S.hline(sx + 1, DB + 3 - step, 9, '#5c5470');           // 구두 두 짝
        S.box(sx + 17, DB + 4 - (1 - step), 14, 7, '#221e30'); S.hline(sx + 18, DB + 4 - (1 - step), 9, '#5c5470');
        S.unclip();
      }
    }

    // 칸 안 바닥 타일 (줄눈이 소실점으로 모인다. 대비는 낮게)
    for (let y = FY; y < H; y++) {
      const d = (y - VY) / (FY - VY);
      const xl = Math.max(0, VX + (DL - VX) * d), xr = Math.min(W, VX + (DR - VX) * d);
      const row = Math.floor(Math.log(d) / Math.log(1.22));
      const edge = Math.floor(Math.log((y + 1 - VY) / (FY - VY)) / Math.log(1.22)) !== row;
      for (let x = Math.ceil(xl); x < xr; x++) {
        const u = (x - VX) / d;
        const col = Math.floor((u + 400) / 15);
        const near = Math.abs(((u + 400) % 15) - 7.5) > 7.5 - 0.5 / d - 0.2;
        S.px(x, y, edge || near ? GROUT : ((col + row) & 1 ? TILE : TILE2));
      }
    }
    S.mul(0, FY, W, 3, 0.84); S.mul(0, FY + 3, W, 4, 0.93); // 문 아래 그늘

    // 양쪽 칸막이 (바닥과 만나는 선이 소실점으로 모인다)
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : DR + 1, x1 = side < 0 ? DL : W, px = side < 0 ? DL : DR;
      for (let x = x0; x < x1; x++) {
        const k = (x - VX) / (px - VX), yb = Math.round(VY + (FY - VY) * k);
        S.rect(x, 0, 1, yb, side < 0 ? WALL_SH : WALL);
        S.px(x, yb, POST_DK); S.px(x, yb - 1, POST_DK);
      }
    }

    // 문기둥과 문 (아무것도 붙이지 않는다. 잠금 표시만 남긴다)
    for (const x of [DL - 6, DR + 1]) {
      S.rect(x, 0, 6, FY, POST); S.vline(x, 0, FY, POST_HI); S.vline(x + 5, 0, FY, POST_DK);
      S.rect(x - 1, FY - 3, 8, 4, POST_DK);
    }
    S.rect(DL, 0, DR - DL + 1, DB, DOOR);
    for (let x = DL; x <= DR; x++) if (PX.vnoise(x / 11, 2, 5) > 0.64) S.vline(x, 0, DB, DOOR_SH);
    S.vline(DL, 0, DB, DOOR_DK); S.vline(DR, 0, DB, DOOR_DK);
    S.rect(DL, DB - 12, DR - DL + 1, 12, POST); S.hline(DL, DB - 12, DR - DL + 1, POST_HI); S.hline(DL, DB - 1, DR - DL + 1, POST_DK); // 아래 쇠판
    // 잠금쇠 (빨간 표시: 사용 중)
    S.mul(31, 84, 26, 2, 0.88);
    S.box(30, 68, 26, 16, POST_DK); S.box(30, 68, 25, 15, POST);
    S.hline(31, 69, 23, POST_HI);
    S.rect(34, 74, 17, 5, '#69757c'); S.rect(42, 73, 7, 7, POST_HI); S.vline(48, 73, 7, POST_DK);
    S.disc(36, 61, 4.4, POST_DK); S.disc(36, 61, 3.4, '#d8454c'); S.hline(34, 61, 5, '#fbf7ea');
    S.mul(0, 0, W, 50, 0.95); // 위쪽은 살짝 눌러 둔다

    // ───────── 1인칭: 무릎(양옆을 가리는 덩어리), 폰을 쥔 두 손 ─────────
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      S.ellipse(X(12), 262, 37, 62, NAVY_DK);
      S.ellipse(X(11), 263, 35.5, 60, NAVY);
      S.poly([[X(-30), 262], [X(46), 262], [X(74), H], [X(-30), H]], NAVY);
      for (let a = -1.5; a < -0.25; a += 0.03) S.px(X(11) - side * Math.cos(a) * 33.5, 263 + Math.sin(a) * 58, NAVY_HI);
      S.line(X(40), 236, X(46), 268, NAVY_DK); S.line(X(22), 214, X(16), 240, NAVY_DK);
    }

    const tap = ((t + 1) % 3.6) < 0.3 ? 2 : 0;
    const px0 = 52, py0 = 156, pw = 90, ph = 186;
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      // 주황 누빔 소매 (아래 구석에서 올라온다)
      capsule(S, X(30), 360, X(-8), 430, 25, OR_LN);
      capsule(S, X(30), 359, X(-8), 429, 23.5, OR);
      for (let k = 1; k < 5; k++) { const cx = 30 - k * 9, cy = 359 + k * 17; S.line(X(cx - 22), cy - 10, X(cx + 24), cy + 12, '#d9722a'); }
      capsule(S, X(46), 346, X(22), 388, 4, OR_HI);
      capsule(S, X(33), 344, X(29), 352, 22, OR_LN); capsule(S, X(33), 343, X(29), 351, 20.5, OR_DK); // 소매 끝단
      // 손: 아래는 손바닥 날(새끼손가락 쪽), 위는 폰 옆을 감아 쥔 네 손가락. 검지가 위, 바깥쪽이 불룩한 마디이고 손끝은 폰 뒤로 숨는다
      // (2026-11-15: 전에는 손가락 없는 둥근 덩어리에 금 세 줄뿐이었다)
      S.ellipse(X(40), 319, 19, 27, SKIN_LN);
      S.ellipse(X(40), 318, 17.8, 25.8, SKIN);
      S.ellipse(X(31), 326, 8, 17, SKIN_DK);
      S.ellipse(X(28), 332, 3.5, 11, '#cf9272');
      for (let i = 0; i < 4; i++) {
        const fy = 263 + i * 13, r = [6, 6, 5.6, 5][i];
        finger(S, X(27 + (i === 3 ? 4 : 0)), fy + 1, X(58), fy - 2, r, false, P);
      }
    }
    // 폰
    S.mul(px0 + 3, py0 + ph, pw - 4, 4, 0.75);
    S.box(px0, py0, pw, ph, '#0d0b1a');
    S.box(px0 + 1, py0 + 1, pw - 2, ph - 2, '#2a2233');
    S.vline(px0 + 1, py0 + 4, ph - 8, '#5c5470'); S.hline(px0 + 4, py0 + 1, pw - 8, '#5c5470');
    S.rect(px0 + pw / 2 - 8, py0 + 4, 16, 2, '#0d0b1a');
    phoneScreen(S, t, px0 + 5, py0 + 9, pw - 10, ph - 22, o);
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    // 엄지: 왼쪽은 매도, 오른쪽은 매수 위에 떠 있다. 오른쪽 엄지가 가끔 눌렀다 뗀다.
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      const d = side > 0 ? tap : 0;
      const tx0 = X(47), ty0 = 332, tx1 = X(67), ty1 = 311 + d;
      capsule(S, tx0, ty0 + 1, tx1, ty1 + 1, 10.4, SKIN_LN);
      capsule(S, tx0, ty0, tx1, ty1, 9.4, SKIN);
      capsule(S, tx0 + side * 2, ty0 - 5, tx1 + side * 1, ty1 - 5, 2.4, SKIN_HI);
      S.line(X(54), 327, X(60), 332, SKIN_DK); S.line(X(57), 323, X(63), 328, SKIN_DK);               // 마디 주름
      S.box(tx1 - 5 - side * 1, ty1 - 8, 11, 9, '#fbe6d2'); S.hline(tx1 - 4 - side * 1, ty1, 9, SKIN_DK); // 손톱
      S.hline(tx1 - 3 - side * 1, ty1 - 7, 5, '#ffffff');
    }

    // 형광등이 가끔 깜빡인다
    const fl = ((t + 3) % 11) < 0.17 ? 0.92 : 1;
    return { ambient: [fl, fl, fl], lights: [], palette: null, dither: 0 };
  }

  K.phoneScreen = phoneScreen;   // 다른 1인칭 컷(scene-desk-sneak.js)도 같은 폰 화면을 쓴다
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.officeStall = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
