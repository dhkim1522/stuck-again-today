// 장면: 가까이 잡은 특별 장면 넷 (V2-4, 기획서 7장 "특별 장면"). 모두 1인칭 컷. 195×422 도트, 화면에서는 2배로 보여 준다.
//   specialLimitUp  상한가 날 (퇴근길): 폰에 상한가가 떴다. 한 손은 폰, 한 손은 불끈 쥔 주먹.
//   specialBigLoss  크게 물린 날 (밤의 집): 바닥에 누워 천장을 본다. 고양이가 내려다본다. 가끔 폰을 얼굴에 떨어뜨린다.
//   specialJackpot  대박 날 (밤의 집): 책상 위에 치킨과 피자를 다 시켰다. 고양이 발이 슬쩍 들어온다.
//   specialPayday   월급날 (퇴근길): 월급이 들어오자마자 줄줄이 빠져나가는 알림.
//   *Winter         퇴근길 둘의 겨울 판: 소매가 흰 롱패딩(kit.js HEROMAP_WINTER와 같은 색)과 초록 니트 소맷단. 집 안 둘은 옷이 같다.
// 구도 (ART_RULES.md "구도"): 중요한 것 하나(폰 또는 음식)를 화면 가운데에 크게, 배경은 흐린 불빛이나 단색으로 뺀다.
// 조명을 쓰지 않는다: 색을 그 자리의 빛에 맞춰 직접 고른다(스스로 빛나는 것처럼 L=0으로 찍는다).
// 손은 손가락이 보이게 그린다(scene-desk-sneak.js의 finger와 같은 방식). 엄지는 화면을 가리지 않게 폰 아래 테두리를 받친다.
// draw(S, t, o): o.name·o.price·o.change(종목 화면), o.amount(물린 날의 손익 금액), o.rows(물린 날의 가진 종목 [[이름, 등락], …]),
//   o.pay(월급날 알림 [[뜨는 초, 이름, 만 원], …])·o.start(월급 전 잔액)·o.rent(월세 만 원: 있으면 "다음 달 1일 월세" 예고 줄), o.winter(겨울 옷). 없는 값은 예시로 그린다 (src/ui/App.tsx specialPhone이 넘긴다).
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;
  const OR = '#ee8430', OR_HI = '#fbb058', OR_DK = '#c4601e', OR_LN = '#93431c';
  void OR_HI;
  // 살색: 그 자리의 빛에 맞춘 세 벌
  const SKIN_NIGHT = { b: '#e0b090', hi: '#f4cfb0', dk: '#bf8a6c', ln: '#8e5c50', nail: '#f6dccc' };
  const SKIN_BLUE = { b: '#b49ab0', hi: '#cfbad0', dk: '#8c7896', ln: '#5a4c72', nail: '#d8cce0' };
  const SKIN_WARM = { b: '#f4c49c', hi: '#fbdcc0', dk: '#dfa27e', ln: '#b9785c', nail: '#fbe6d2' };
  // 옷: 소매 색 [바탕, 그늘, 윤곽], 소맷단 [윤곽, 바탕], 주름 색(후드), 누빔 솔기(패딩)
  const HOOD = { c: [OR, OR_DK, OR_LN], cuff: [OR_LN, OR_DK], crease: '#d9722a' };
  const HOOD_DIM = { c: [OR_DK, OR_LN, '#5e2c18'], cuff: ['#5e2c18', OR_LN], crease: '#7a3a1c' };          // 어두운 방
  const PUFF = { c: ['#d8d4d0', '#a6a2b6', '#7a7790'], hi: '#f2efe8', cuff: ['#1f5a44', '#2f7a5c'], rib: '#58a880', quilt: true };

  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  function finger(S, x0, y0, x1, y1, r, nail, P) {
    capsule(S, x0, y0, x1, y1, r + 1, P.ln); capsule(S, x0, y0, x1, y1, r, P.b);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, up = dx > 0 ? -1 : 1, nx = -dy / len * up, ny = dx / len * up; // 빛 받는 줄은 늘 위쪽
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), P.hi);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, P.dk); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, P.nail); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }
  // 소매: (x0,y0)이 화면 밖의 팔꿈치 쪽, (x1,y1)이 손목 쪽. 패딩이면 가로지르는 누빔 솔기와 빛 받는 가장자리
  function sleeve(S, x0, y0, x1, y1, r, wear) {
    const w = wear || HOOD, c = w.c;
    capsule(S, x0, y0 + 1, x1, y1 + 1, r + 1.5, c[2]); capsule(S, x0, y0, x1, y1, r, c[0]);
    if (!w.quilt) return;
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    for (let d = 7; d < len - 2; d += 14) {
      const mx = x0 + ux * d, my = y0 + uy * d;
      for (let s = -r + 1; s <= r - 1; s++) {
        const bulge = (1 - (s / r) * (s / r)) * 3, px = mx + nx * s - ux * bulge, py = my + ny * s - uy * bulge;
        S.px(Math.round(px), Math.round(py), c[1]); S.px(Math.round(px + ux * 1.5), Math.round(py + uy * 1.5), w.hi);
      }
    }
    capsule(S, x0 + nx * r * 0.62, y0 + ny * r * 0.62, x1 + nx * r * 0.62, y1 + ny * r * 0.62, 1.3, w.hi);
  }
  // 소맷단: 손목을 감싼 고리. 니트 소맷단이면 골이 보인다
  function cuff(S, x, y, r, wear) {
    const w = wear || HOOD;
    capsule(S, x, y, x + 6, y + 8, r, w.cuff[0]); capsule(S, x, y - 1, x + 6, y + 7, r - 1.5, w.cuff[1]);
    if (w.rib) for (let k = -3; k <= 3; k++) { const ox = k * 5; S.line(x + ox, y - r + 5 + Math.abs(k) * 0.6, x + 6 + ox * 0.6, y + 8 - r + 5 + Math.abs(k) * 0.6, w.rib); }
  }
  // 흐린 불빛 (초점이 나간 밤거리)
  function bokeh(B, seed, colors, y0, y1, n) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = y0 + r() * (y1 - y0), rad = 4 + r() * 11, c = colors[(r() * colors.length) | 0];
      B.A = 0.16 + r() * 0.14; B.disc(x, y, rad, c);
      B.A = 0.2; for (let a = 0; a < 6.283; a += 0.9 / rad) B.px(Math.round(x + Math.cos(a) * rad), Math.round(y + Math.sin(a) * rad), c);
    }
    B.A = 1;
  }
  // 초점이 나간 밝은 네모 (광고판, 간판): 가장자리로 갈수록 옅어진다
  function softRect(B, x, y, w, h, c, a) {
    for (let i = 3; i >= 0; i--) { B.A = a * (0.35 + 0.22 * (3 - i)); B.rect(x - i * 3, y - i * 3, w + i * 6, h + i * 6, c); }
    B.A = 1;
  }
  // 네 갈래 반짝임
  function spark(S, x, y, k, c) {
    S.px(x, y, '#ffffff');
    for (let i = 1; i <= k; i++) { S.px(x - i, y, c); S.px(x + i, y, c); S.px(x, y - i, c); S.px(x, y + i, c); }
  }
  // 폰 몸체
  function phoneBody(S, x, y, w, h) {
    S.A = 0.35; S.rect(x + 3, y + h, w - 4, 4, '#0d0b1a'); S.A = 1;
    S.box(x, y, w, h, '#0d0b1a'); S.box(x + 1, y + 1, w - 2, h - 2, '#2a2233');
    S.vline(x + 1, y + 4, h - 8, '#5c5470'); S.hline(x + 4, y + 1, w - 8, '#5c5470'); S.rect(x + w / 2 - 8, y + 4, 16, 2, '#0d0b1a');
  }
  // 왼손으로 쥔 폰: 소매(왼쪽 아래) → 손바닥 → 폰 → 감아 쥔 손가락 넷 → 엄지. screen(sx, sy, sw, sh)이 화면을 그린다
  // 엄지는 화면 위가 아니라 폰 아래 테두리를 받친다(매도 버튼·잔액 글자를 가리지 않게).
  function holdPhone(S, t, px0, py0, pw, ph, P, screen, wear) {
    sleeve(S, px0 - 60, py0 + 274, px0 - 22, py0 + 204, 23.5, wear);
    cuff(S, px0 - 19, py0 + 188, 22, wear);
    S.ellipse(px0 - 8, py0 + 142, 22, 43, P.ln); S.ellipse(px0 - 8, py0 + 141, 20.8, 41.8, P.b); S.ellipse(px0 - 18, py0 + 154, 9, 26, P.dk);
    phoneBody(S, px0, py0, pw, ph);
    screen(px0 + 5, py0 + 9, pw - 10, ph - 22);
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    for (let k = 0; k < 4; k++) { const fy = py0 + 62 + k * 21; finger(S, px0 + pw + 9, fy + 3, px0 + pw - 3, fy, 5.2 - (k === 3 ? 0.8 : 0), true, P); }
    finger(S, px0 - 22, py0 + ph - 8, px0 + 12, py0 + ph + 1, 8.2, true, P);
  }

  // ═════════ 1. 상한가 날 ═════════
  let streetBase = null;
  function getStreet() {
    if (streetBase) return streetBase;
    const B = streetBase = new PX.Surface(W, H);
    B.L = 0;
    B.vgrad(0, 0, W, H, [[0, '#0c0f2e'], [0.42, '#221c50'], [0.62, '#4a2c66'], [0.7, '#2a2048'], [1, '#12122c']]);
    // 초점이 나간 편의점: 초록 간판 띠와 환한 창
    for (const [rx, ry, a] of [[130, 46, 0.18], [104, 34, 0.24], [78, 24, 0.3]]) { B.A = a; B.ellipse(96, 250, rx, ry, '#ffd27a'); }
    for (const [rx, ry, a] of [[100, 9, 0.3], [84, 5, 0.4]]) { B.A = a; B.ellipse(96, 206, rx, ry, '#2fd0b0'); }
    B.A = 1;
    bokeh(B, 31, ['#ff5a8a', '#ffd27a', '#6ad8ff', '#ff6b5e', '#c08aff', '#7fffc0'], 60, 300, 34);
    // 젖은 길에 길게 번진 불빛
    const r = rng(8);
    for (let i = 0; i < 22; i++) { const x = r() * W | 0, w = 2 + (r() * 5 | 0), c = ['#ffd27a', '#ff5a8a', '#6ad8ff', '#2fd0b0'][(r() * 4) | 0]; B.A = 0.1 + r() * 0.14; B.rect(x, 300 + (r() * 20 | 0), w, 60 + (r() * 60 | 0), c); }
    B.A = 1;
    return B;
  }
  function limitScreen(S, t, sx, sy, sw, sh, o) {
    S.rect(sx, sy, sw, sh, '#151228');
    K.text(S, sx + 5, sy + 6, (o && o.name) || '별빛엔터', '#ece5d6', 's');
    const on = Math.floor(t * 3) & 1;
    S.box(sx + 4, sy + 21, 41, 16, on ? '#ff6b6b' : '#e04855'); K.text(S, sx + 8, sy + 23, '상한가', '#fffbe6', 'b');
    spark(S, sx + 54, sy + 26, on ? 3 : 2, '#fcd58e');
    K.text(S, sx + 5, sy + 42, '+30.0%', '#ff6b6b', 'b');
    const xe = S.digits(sx + 5, sy + 60, (o && o.price) || '62850', '#ece5d6', 2); K.text(S, xe + 1, sy + 61, '원', '#9d97d6', 's');
    // 차트: 계단처럼 오르다가 천장(상한가 줄)에 붙어 버렸다
    const cx = sx + 4, cy = sy + 78, cw = sw - 8, ch = 50;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 3) S.px(cx + x, cy + 4, '#ff6b6b');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = u < 0.25 ? 0.12 + u * 0.3 : u < 0.5 ? 0.3 + (u - 0.25) * 1.6 : 1;
      if (u < 0.5) v += (PX.vnoise(x / 3.1, 2, 5) - 0.5) * 0.1;
      const y = Math.round(cy + ch - 4 - Math.min(1, v) * (ch - 8));
      S.A = 0.2; S.rect(cx + x, y + 2, 1, cy + ch - y - 2, '#ff6b6b'); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 2, '#ff6b6b'); py = y;
    }
    if (on) S.rect(cx + cw - 3, py - 1, 4, 4, '#fbf7ea');
    // 매도는 되고, 매수는 상한가라 꺼져 있다
    const by = sy + sh - 30, bw = (sw - 12) >> 1;
    S.box(sx + 4, by, bw, 20, '#3f78e0'); S.hline(sx + 5, by + 18, bw - 2, '#2b4fb0'); K.text(S, sx + 4 + ((bw - 22) >> 1), by + 4, '매도', '#fffbe6', 'b');
    S.box(sx + 8 + bw, by, bw, 20, '#2a2550'); K.text(S, sx + 8 + bw + ((bw - 22) >> 1), by + 4, '매수', '#6258a0', 'b');
  }
  // 차 안 판 (…Car, 2026-11-15): 빨간불 앞에 선 차 안(scene-drive.js의 퇴근길 컷)에서 거치대의 폰을 빼 들었다.
  // 차 안 컷을 그대로 바탕으로 깔고(거치대는 비고 손은 핸들에 없다) 그 위에 같은 손과 폰을 얹는다. 겨울이면 유리에 성에.
  function carBase(S, t, o) {
    const car = root.PXScenes.nightClearCar;
    car.draw(S, t, { winter: !!(o && o.winter), handheld: true, name: o && o.name, price: o && o.price, change: o && o.change });
    S.L = 0; S.A = 1; S.unclip();
  }
  function limitUp(S, t, o) {
    const inCar = !!(o && o.car);
    if (inCar) carBase(S, t, o);
    else { const B = getStreet(); S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip(); }
    const P = SKIN_NIGHT, wear = o && o.winter ? PUFF : HOOD, px0 = 30, py0 = 168, pw = 90, ph = 186;
    // 폰의 붉은 빛이 번진다
    for (const [r, a] of [[120, 0.07], [84, 0.08], [56, 0.1]]) { S.A = a * (0.8 + 0.2 * Math.sin(t * 6)); S.disc(px0 + pw / 2, py0 + 80, r, '#ff5a5a'); }
    S.A = 1;
    // 오른손: 불끈 쥔 주먹. 4초마다 세 번 흔든다
    const cyc = t % 4, burst = cyc < 1.2, pump = burst ? Math.round(-Math.abs(Math.sin(cyc * Math.PI * 2.5)) * 10) : Math.round(Math.sin(t * 9) * 0.6);
    const fx = 156, fy = 112 + pump;
    sleeve(S, 206, 330 + pump * 0.3, fx + 6, fy + 62, 20, wear);
    if (wear.crease) for (let k = 0; k < 5; k++) S.line(fx - 6 + k * 7, fy + 86 + k * 12, fx + 22 + k * 7, fy + 74 + k * 12, wear.crease);
    cuff(S, fx + 2, fy + 50, 21, wear);
    S.ellipse(fx, fy + 24, 22, 22, P.ln); S.ellipse(fx, fy + 24, 20.8, 20.8, P.b); S.ellipse(fx + 8, fy + 30, 10, 12, P.dk);
    for (let k = 0; k < 4; k++) finger(S, fx - 15 + k * 10, fy + 12, fx - 15 + k * 10, fy + 1 - (k === 1 || k === 2 ? 2 : 0), 5.2, false, P);
    for (let k = 0; k < 4; k++) S.hline(fx - 18 + k * 10, fy + 13, 7, P.dk);
    finger(S, fx - 21, fy + 24, fx + 5, fy + 15, 6.2, true, P);   // 엄지: 접은 손가락 아랫마디 위를 가로지른다 (2026-11-15: 손가락과 떨어져 있던 것을 붙였다)
    if (burst) { // 흔들 때 튀는 선
      const c = '#fcd58e';
      S.line(fx - 22, fy - 14, fx - 28, fy - 24, c); S.line(fx, fy - 18, fx, fy - 30, c); S.line(fx + 22, fy - 14, fx + 28, fy - 24, c);
    }
    // 왼손과 폰 (살짝 떨린다)
    const sh = burst ? Math.round(Math.sin(t * 40) * 1) : 0;
    holdPhone(S, t, px0 + sh, py0, pw, ph, P, (sx, sy, sw, shh) => limitScreen(S, t, sx, sy, sw, shh, o), wear);
    // 반짝임
    for (const [x, y, ph0] of [[22, 150, 0], [134, 250, 1.3], [18, 262, 2.1], [128, 330, 3.2], [78, 150, 4.4], [150, 214, 5.1]]) {
      const b = Math.sin(t * 3 + ph0 * 2);
      if (b > 0.2) spark(S, x, y, b > 0.75 ? 3 : 1, '#fcd58e');
    }
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  // ═════════ 2. 월급날 ═════════
  let duskBase = null;
  function getDusk() {
    if (duskBase) return duskBase;
    const B = duskBase = new PX.Surface(W, H);
    B.L = 0;
    B.vgrad(0, 0, W, H, [[0, '#262a6e'], [0.3, '#5c4488'], [0.5, '#c0648a'], [0.62, '#f49c6e'], [0.68, '#3a2c58'], [1, '#16152e']]);
    for (const [rx, ry, a] of [[120, 40, 0.16], [90, 28, 0.2]]) { B.A = a; B.ellipse(110, 262, rx, ry, '#ffd27a'); }
    B.A = 1;
    // 가로등: 화면 위 오른쪽의 큰 불빛
    for (const [r, a] of [[26, 0.12], [17, 0.2], [10, 0.5]]) { B.A = a; B.disc(160, 52, r, '#ffe6a0'); }
    B.A = 0.45; B.rect(171, 62, 3, 120, '#1a1a36'); B.A = 1;
    // 왼쪽: 버스 정류장. 불 켜진 광고판과 도착 안내 전광판, 지붕
    B.A = 0.55; B.rect(0, 150, 50, 7, '#1a1a36'); B.rect(44, 157, 3, 110, '#1a1a36'); B.A = 1;
    softRect(B, 4, 162, 32, 84, '#fff0c0', 0.5);
    B.A = 0.35; B.rect(10, 176, 20, 6, '#ff9a6a'); B.rect(10, 192, 20, 18, '#6ad8ff'); B.rect(10, 222, 20, 4, '#ff9a6a'); B.A = 1;
    B.A = 0.6; B.rect(6, 136, 30, 12, '#2a1a30'); B.A = 1;
    // 오른쪽: 신호등 기둥 (불은 draw가 켠다)
    B.A = 0.5; B.rect(176, 128, 4, 170, '#1a1a36'); B.rect(168, 128, 20, 52, '#201c36'); B.A = 1;
    bokeh(B, 47, ['#ffd27a', '#ffb060', '#ff6b5e', '#fff0c0', '#6ad8ff', '#ff8ab0'], 150, 310, 30);
    const r = rng(12);
    for (let i = 0; i < 18; i++) { const x = r() * W | 0; B.A = 0.1 + r() * 0.12; B.rect(x, 304 + (r() * 16 | 0), 2 + (r() * 4 | 0), 50 + (r() * 60 | 0), ['#ffd27a', '#ff6b5e', '#ffb060'][(r() * 3) | 0]); }
    B.A = 1;
    return B;
  }
  // [뜨는 시각(초), 이름, 금액(만 원)]
  const PAY = [[0.6, '월급', 250], [2.4, '월세', -50], [3.2, '카드값', -128], [4.0, '통신비', -7], [4.8, '보험', -11], [5.6, '적금', -30], [6.4, '관리비', -15]];
  const PAY_START = 312400, PAY_LEN = 13;
  const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  // 게임이 넘겨 주는 값(o.pay: PAY와 같은 모양, o.start: 월급 들어오기 전 잔액)이 있으면 그것을, 없으면 예시를 쓴다
  // 게임은 월급 한 줄만 넘긴다(잔액을 실제 현금과 맞추려고). 허전하지 않게 o.rent(만 원)가 있으면 2.4초에 "다음 달 1일 월세" 예고 줄을 흐리게 덧붙인다(값이 없으면 없다)
  const payOf = (o) => (o && o.pay && o.pay.length ? o.pay : PAY);
  const startOf = (o) => (o && o.start != null ? o.start : PAY_START);
  const NEXT_AT = 2.4;
  const nextOf = (o) => (o && o.rent != null && o.rent > 0 ? [[NEXT_AT, '1일 월세', -o.rent]] : []);   // 달력 그림 + "1일 월세" (칸이 63칸이라 "다음 달"까지 쓰면 금액과 겹친다)
  function payScreen(S, t, sx, sy, sw, sh, o) {
    const PAY = payOf(o), PAY_START = startOf(o);
    const cyc = t % PAY_LEN;
    S.rect(sx, sy, sw, sh, '#151228');
    // 머리: 종 그림과 "알림"
    S.rect(sx + 6, sy + 6, 5, 6, '#fcd58e'); S.hline(sx + 5, sy + 12, 7, '#fcd58e'); S.px(sx + 8, sy + 5, '#fcd58e'); S.px(sx + 8, sy + 14, '#fcd58e');
    K.text(S, sx + 16, sy + 5, '알림', '#ece5d6', 's');
    const shown = PAY.filter((p) => cyc >= p[0]);
    if (shown.length) { S.rect(sx + sw - 11, sy + 6, 7, 7, '#e04855'); S.digits(sx + sw - 9, sy + 7, String(shown.length), '#fffbe6'); }
    // 줄: 새 알림이 위에서 밀고 내려온다. 예고 줄(월세)은 맨 아래에 흐리게
    const next = nextOf(o).filter((p) => cyc >= p[0]);
    const rows = shown.slice().reverse().concat(next);
    const lastAt = Math.max(shown.length ? shown[shown.length - 1][0] : -9, next.length ? next[0][0] : -9), age = cyc - lastAt;
    S.clip(sx, sy + 20, sw, sh - 56);
    for (let i = 0; i < rows.length; i++) {
      const p = rows[i], soon = i >= shown.length;
      const y = sy + 22 + i * 18 - (age < 0.24 ? Math.round((1 - age / 0.24) * 3) * 6 : 0), plus = p[2] > 0;
      if (soon) {   // 예고: 점선 테두리 상자, 흐린 글자, 작은 달력
        S.box(sx + 3, y, sw - 6, 16, '#19152e');
        for (let k = sx + 3; k < sx + sw - 3; k += 3) { S.px(k, y, '#4a4478'); S.px(k, y + 15, '#4a4478'); }
        for (let k = y + 1; k < y + 15; k += 3) { S.px(sx + 3, k, '#4a4478'); S.px(sx + sw - 4, k, '#4a4478'); }
        S.rect(sx + 7, y + 4, 7, 8, '#9d97d6'); S.rect(sx + 8, y + 6, 5, 5, '#19152e'); S.px(sx + 8, y + 3, '#9d97d6'); S.px(sx + 12, y + 3, '#9d97d6'); S.px(sx + 10, y + 8, '#9d97d6');
        K.text(S, sx + 17, y + 3, p[1], '#9d97d6', 's');
        const amt = p[2] + '만';
        K.text(S, sx + sw - 6 - K.textW(amt, 's'), y + 3, amt, '#9d97d6', 's');
        continue;
      }
      S.box(sx + 3, y, sw - 6, 16, i === 0 && age < 0.5 && !next.length ? '#2a2550' : '#1e1a38');
      S.rect(sx + 3, y + 2, 2, 12, plus ? '#79d0a0' : '#ff8f8f');
      K.text(S, sx + 8, y + 3, p[1], '#ece5d6', 's');
      const amt = (plus ? '+' : '') + p[2] + '만';
      K.text(S, sx + sw - 6 - K.textW(amt, 's'), y + 3, amt, plus ? '#79d0a0' : '#ff8f8f', 's');
    }
    S.unclip();
    // 잔액: 숫자가 따라 움직인다
    let bal = PAY_START;
    for (const p of PAY) { const u = Math.max(0, Math.min(1, (cyc - p[0]) / 0.5)); bal += Math.round(p[2] * 10000 * u / 1000) * 1000; }
    const fy = sy + sh - 34;
    S.rect(sx, fy, sw, 34, '#1e1a38'); S.hline(sx, fy, sw, '#393268');
    K.text(S, sx + 6, fy + 4, '잔액', '#9d97d6', 's');
    const str = comma(bal), falling = PAY.some((p) => p[2] < 0 && cyc >= p[0] && cyc < p[0] + 0.5);
    K.text(S, sx + sw - 16 - K.textW(str, 'b'), fy + 17, str, falling ? '#ff8f8f' : cyc >= PAY[0][0] && cyc < PAY[0][0] + 1.6 ? '#79d0a0' : '#ece5d6', 'b');
    K.text(S, sx + sw - 14, fy + 19, '원', '#9d97d6', 's');
  }
  function payday(S, t, o) {
    const inCar = !!(o && o.car);
    if (inCar) carBase(S, t, o);
    else { const B = getDusk(); S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip(); }
    const P = SKIN_NIGHT, wear = o && o.winter ? PUFF : HOOD, cyc = t % PAY_LEN, px0 = 34, py0 = 168, pw = 96, ph = 186, PAY = payOf(o);
    const hit = PAY.some((p) => p[2] < 0 && cyc >= p[0] && cyc < p[0] + 0.14), got = cyc >= PAY[0][0] && cyc < PAY[0][0] + 1.5;
    // 신호등: 한 바퀴에 빨강 → 초록. 초록이 끝나 갈 때 깜빡인다 (차 안 판은 차 안 컷의 신호등이 따로 있다)
    const green = cyc > 5.5 && cyc < 12, blinkG = cyc > 10.5 && (Math.floor(t * 4) & 1);
    if (!inCar) for (const [r, a] of [[11, 0.14], [7, 0.4], [4, 1]]) { S.A = a; S.disc(178, 142, r, green ? '#4a2030' : '#ff4a4a'); S.disc(178, 164, r, green && !blinkG ? '#49e08c' : '#1e3a30'); }
    S.A = 1;
    // 전광판: 흐린 주황 글자가 왼쪽으로 흐른다
    if (!inCar) { S.clip(8, 137, 26, 10);
    for (let i = 0; i < 5; i++) { const x = 34 - ((t * 9 + i * 11) % 44); S.A = 0.5; S.rect(Math.round(x), 139, 6, 6, '#ff9a3c'); S.A = 0.9; S.rect(Math.round(x) + 1, 140, 4, 4, '#ffc080'); }
    S.A = 1; S.unclip(); }
    // 가끔 버스가 지나간다: 노란 창 불빛이 뒤로 흐른다
    const bus = !inCar && cyc > 8.6 && cyc < 11.2;
    if (bus) {
      const u = (cyc - 8.6) / 2.6, bx = Math.round(W + 60 - u * (W + 150));
      S.A = 0.28; S.rect(bx, 238, 80, 30, '#2a2048'); S.A = 1;
      for (let i = 0; i < 5; i++) { for (const [r, a] of [[9, 0.18], [5, 0.5]]) { S.A = a; S.disc(bx + 8 + i * 16, 252, r, '#ffd27a'); } }
      for (const [r, a] of [[12, 0.2], [7, 0.6]]) { S.A = a; S.disc(bx - 4, 266, r, '#fff6d8'); }
      S.A = 1;
    }
    for (const [r, a] of [[110, 0.06], [70, 0.08]]) { S.A = a; S.disc(px0 + pw / 2, py0 + 80, r, got ? '#79d0a0' : '#c3c0ea'); }
    S.A = 1;
    holdPhone(S, t, px0 + (hit ? 1 : 0), py0 + (hit ? 1 : 0), pw, ph, P, (sx, sy, sw, sh) => payScreen(S, t, sx, sy, sw, sh, o), wear);
    // 오른손: 집게손가락이 화면 앞에서 멈칫한다. 돈이 빠질 때마다 움찔
    const fl = hit ? 3 : 0, bx = 176 + fl, by = 330 + fl;
    sleeve(S, 215, 440, bx + 6, by + 44, 22, wear);
    cuff(S, bx + 2, by + 34, 21, wear);
    S.ellipse(bx, by + 10, 19, 21, P.ln); S.ellipse(bx, by + 10, 17.8, 19.8, P.b); S.ellipse(bx + 7, by + 16, 8, 11, P.dk);
    for (let k = 1; k < 4; k++) finger(S, bx - 12 + k * 9, by + 2, bx - 14 + k * 9, by - 7, 4.6, false, P);       // 접은 세 손가락
    finger(S, bx - 14, by + 8, bx - 26, by - 4, 5.2, true, P);                                                    // 엄지: 집게손가락 옆에 붙여 세웠다 (2026-11-15: 전에는 아래로 늘어져 다섯째 손가락처럼 보였다)
    const hov = got ? -6 : Math.round(Math.sin(t * 2.2) * 2);
    finger(S, bx - 12, by - 2, bx - 34 + fl, by - 40 + hov + fl, 5.6, true, P);                                   // 집게손가락
    // 월급이 들어온 순간: 반짝
    if (got) for (const [x, y, ph0] of [[24, 160, 0], [140, 176, 1], [20, 240, 2], [146, 300, 3]]) { if (Math.sin(t * 8 + ph0) > 0) spark(S, x, y, 2, '#b0f0c8'); }
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  // ═════════ 3. 크게 물린 날: 누워서 본 천장 ═════════
  let ceilBase = null;
  function getCeil() {
    if (ceilBase) return ceilBase;
    const B = ceilBase = new PX.Surface(W, H);
    B.L = 0;
    const CEIL = '#2e2e56', WALL = '#262448', WALL_D = '#1e1c3e', WALL_R = '#1b1a38', MOLD = '#4c4c7c', MOLD_HI = '#62628f', MOLD_SH = '#1e1e3c';
    // 천장: 넓은 면에 옅은 결
    B.rect(0, 0, W, H, CEIL);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 3 + 1, y * 5 + 2); if (hv < 0.05) B.px(x, y, '#2a2a50'); else if (hv > 0.97) B.px(x, y, '#33335e'); }
    // 머리맡 벽 (위): 줄무늬 벽지. 옆 벽 둘은 발치로 갈수록 좁아진다
    B.poly([[0, 0], [W, 0], [W - 26, 58], [26, 58]], WALL);
    for (let x = 2; x < W; x += 7) B.vline(x, 0, 58, WALL_D);
    B.poly([[0, 0], [26, 58], [16, H], [0, H]], WALL_D); B.poly([[W, 0], [W - 26, 58], [W - 16, H], [W, H]], WALL_R);
    for (let y = 60; y < H; y += 9) { B.hline(0, y, 16 - Math.round((y - 58) / (H - 58) * 0) , WALL_R); B.hline(W - 16, y, 16, '#17162f'); }
    // 몰딩: 벽과 천장 사이의 밝은 띠와 그 아래 그늘 (방으로 읽히는 선)
    B.line(26, 58, W - 26, 58, MOLD); B.line(26, 57, W - 26, 57, MOLD_HI); B.line(26, 59, W - 26, 59, MOLD_SH);
    B.line(26, 58, 16, H, MOLD); B.line(27, 58, 17, H, MOLD_SH); B.line(25, 58, 15, H, MOLD_HI);
    B.line(W - 26, 58, W - 16, H, MOLD); B.line(W - 27, 58, W - 17, H, MOLD_SH); B.line(W - 25, 58, W - 15, H, MOLD_HI);
    // 창 위쪽과 커튼 봉 (머리맡 벽). 커튼 봉의 작은 그림자
    B.rect(52, 0, 92, 30, '#3a2c68'); B.vgrad(56, 0, 84, 26, [[0, '#63377a'], [1, '#2f2560']]); B.rect(97, 0, 2, 26, '#3a2c50'); B.rect(46, 30, 104, 3, '#3a2c50'); B.hline(46, 33, 104, '#1c1a38');
    B.rect(40, 0, 14, 40, '#3c4a72'); B.rect(142, 0, 14, 40, '#3c4a72'); for (let x = 42; x < 54; x += 4) { B.vline(x, 0, 40, '#56668f'); B.vline(x + 102, 0, 40, '#56668f'); }
    // 꺼진 사각 LED 방등 (원룸 천장의 그것): 테두리, 뿌연 판, 모니터 빛이 닿은 오른쪽 가장자리
    const lx = 97, ly = 176, hs = 31;
    B.A = 0.35; B.rect(lx - hs - 3, ly - hs + 3, hs * 2 + 6, hs * 2 + 6, '#1c1c3a'); B.A = 1;
    B.box(lx - hs, ly - hs, hs * 2, hs * 2, '#48487a'); B.box(lx - hs + 1, ly - hs + 1, hs * 2 - 2, hs * 2 - 2, '#5a5a8c');
    B.rect(lx - hs + 4, ly - hs + 4, hs * 2 - 8, hs * 2 - 8, '#3a3a66'); B.vgrad(lx - hs + 5, ly - hs + 5, hs * 2 - 10, hs * 2 - 10, [[0, '#3c3c6a'], [1, '#30305a']]);
    for (let y = ly - hs + 6; y < ly + hs - 5; y += 4) for (let x = lx - hs + 6; x < lx + hs - 5; x += 4) B.px(x, y, '#44447a');
    B.vline(lx + hs - 5, ly - hs + 5, hs * 2 - 10, '#5868a0'); B.hline(lx - hs + 5, ly + hs - 6, hs * 2 - 10, '#2a2a52');
    // 화재감지기 (오른쪽 위)와 스프링클러 (왼쪽 아래)
    B.disc(152, 112, 6, '#22223f'); B.disc(152, 111, 5.4, '#4a4a72'); B.disc(152, 111, 3, '#3a3a60');
    B.disc(44, 300, 3.4, '#22223f'); B.disc(44, 299, 2.6, '#6a6a90'); B.px(44, 299, '#c0c0d8');
    // 모니터에서 올라온 푸른 빛 (오른쪽 벽과 천장 모서리)
    for (const [w, a] of [[46, 0.1], [30, 0.12], [16, 0.14]]) { B.A = a; B.rect(W - w, 60, w, 220, '#62a2ff'); }
    B.A = 1;
    return B;
  }
  // 물린 날의 폰 화면: 내 투자. 오늘 손익이 크게 파랗고, 들고 있는 것이 모두 파랗다
  function lossScreen(S, t, sx, sy, sw, sh, o) {
    S.rect(sx, sy, sw, sh, '#151228');
    K.text(S, sx + 5, sy + 5, '내 투자', '#ece5d6', 's');
    S.rect(sx + sw - 9, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + sw - 11, sy + 8, 7, 3, '#fcd58e');
    K.text(S, sx + 5, sy + 19, '오늘', '#9d97d6', 's');
    K.text(S, sx + 5, sy + 30, (o && o.change) || '-8.2%', '#62a2ff', 'b');
    const xe = K.text(S, sx + 5, sy + 44, (o && o.amount) || '-412,000', '#62a2ff', 's'); K.text(S, xe + 1, sy + 44, '원', '#9d97d6', 's');
    // 오늘 하루 선: 아침에 잠깐 올랐다가 쭉 내려왔다
    const cx = sx + 4, cy = sy + 58, cw = sw - 8, ch = 40;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 4) S.rect(cx + x, cy + 8, 2, 1, '#2a2550');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = u < 0.15 ? 0.78 + u * 0.8 : u < 0.5 ? 0.9 - (u - 0.15) * 1.9 : 0.24 - (u - 0.5) * 0.3;
      v += (PX.vnoise(x / 2.7, 6, 3) - 0.5) * 0.08;
      if (x >= cw - 3) v += Math.sin(t * 2.3 + x) * 0.03;
      const y = Math.round(cy + ch - 4 - Math.max(0, Math.min(1, v)) * (ch - 8));
      S.A = 0.16; S.rect(cx + x, y + 2, 1, cy + ch - y - 2, '#62a2ff'); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 2, '#62a2ff'); py = y;
    }
    if (Math.floor(t * 2) & 1) S.rect(cx + cw - 3, py - 1, 4, 4, '#fbf7ea');
    // 들고 있는 것 셋 (게임이 o.rows = [[이름, 등락 글자], …]로 넘겨 주면 그것을 쓴다)
    const rows = (o && o.rows && o.rows.length ? o.rows : [[(o && o.name) || '별빛엔터', '-12%'], ['동현증권', '-6%'], ['은빈제과', '-10%']]).slice(0, 3);
    rows.forEach((r, i) => {
      const y = sy + 104 + i * 16;
      S.box(sx + 3, y, sw - 6, 14, '#1e1a38'); S.rect(sx + 3, y + 2, 2, 10, '#62a2ff');
      K.text(S, sx + 8, y + 2, r[0], '#ece5d6', 's');
      K.text(S, sx + sw - 6 - K.textW(r[1], 's'), y + 2, r[1], '#62a2ff', 's');
    });
  }
  function cat(S, t, scared) {
    const cx = 58, cy = 62 + (scared ? -6 : Math.round(Math.sin(t * 0.8) * 1)), G = '#77748e', GD = '#565470', GW = '#c8c6d8';
    // 몸은 화면 위로 나가 있다
    S.ellipse(cx, cy - 46, 40, 34, GD); S.ellipse(cx, cy - 46, 38, 32, G);
    // 귀
    const ear = (t % 6.5) < 0.3 ? 2 : 0;
    S.poly([[cx - 27, cy - 12], [cx - 31 - ear, cy - 40], [cx - 8, cy - 24]], GD); S.poly([[cx + 27, cy - 12], [cx + 31, cy - 40], [cx + 8, cy - 24]], GD);
    S.poly([[cx - 25, cy - 16], [cx - 28 - ear, cy - 34], [cx - 13, cy - 24]], '#a87a90'); S.poly([[cx + 25, cy - 16], [cx + 28, cy - 34], [cx + 13, cy - 24]], '#a87a90');
    // 얼굴
    S.ellipse(cx, cy, 31, 25, GD); S.ellipse(cx, cy, 29.6, 23.6, G);
    for (const dx of [-8, 0, 8]) S.vline(cx + dx, cy - 23, dx ? 7 : 10, GD);
    S.line(cx - 29, cy - 2, cx - 21, cy, GD); S.line(cx - 28, cy + 5, cx - 21, cy + 5, GD); S.line(cx + 29, cy - 2, cx + 21, cy, GD); S.line(cx + 28, cy + 5, cx + 21, cy + 5, GD);
    S.ellipse(cx, cy + 11, 13, 9, GW);
    // 눈: 내려다본다. 가끔 깜빡이고, 폰이 떨어지면 동그래진다
    const blink = !scared && (t % 4.7) < 0.16;
    for (const sx of [-13, 13]) {
      if (blink) { S.hline(cx + sx - 6, cy - 3, 12, '#2a2233'); continue; }
      S.ellipse(cx + sx, cy - 4, 7.4, scared ? 7.4 : 6, '#2a2233'); S.ellipse(cx + sx, cy - 4, 6.4, scared ? 6.4 : 5, '#c8d86a');
      if (scared) S.disc(cx + sx, cy - 3, 4.4, '#1a1a2c'); else S.ellipse(cx + sx, cy - 2, 2, 4.6, '#1a1a2c');
      S.px(cx + sx - 2, cy - 6, '#ffffff'); S.px(cx + sx - 3, cy - 6, '#ffffff');
    }
    S.poly([[cx - 3, cy + 5], [cx + 3, cy + 5], [cx, cy + 9]], '#d88a9a'); S.vline(cx, cy + 9, 3, GD); S.line(cx, cy + 12, cx - 4, cy + 14, GD); S.line(cx, cy + 12, cx + 4, cy + 14, GD);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) S.line(cx + s * 12, cy + 9 + k * 2, cx + s * 36, cy + 5 + k * 5, '#d8d6e4');
    // 가끔 앞발로 이마를 톡톡 친다
    const pc = (t + 2) % 9;
    if (!scared && pc < 2.2) {
      const reach = Math.min(1, pc / 0.5) * (pc > 1.8 ? (2.2 - pc) / 0.4 : 1), tapk = pc > 0.6 && pc < 1.8 ? Math.round(Math.abs(Math.sin(pc * 9)) * 4) : 0;
      const py = cy + 20 + reach * 34 + tapk;
      capsule(S, cx + 30, cy - 10, cx + 34, py, 8, GD); capsule(S, cx + 30, cy - 10, cx + 34, py, 6.8, G);
      S.ellipse(cx + 34, py + 4, 8.4, 6.4, GD); S.ellipse(cx + 34, py + 4, 7.2, 5.2, GW);
      S.vline(cx + 31, py + 5, 4, GD); S.vline(cx + 37, py + 5, 4, GD);
    }
  }
  function bigLoss(S, t, o) {
    const B = getCeil();
    S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip();
    const P = SKIN_BLUE;
    // 11초에 한 번 폰을 얼굴에 떨어뜨린다: 8.0 떨어짐 → 8.35 퍽 → 9.0 다시 든다
    const cyc = t % 11, fall = cyc > 8 && cyc < 8.35 ? (cyc - 8) / 0.35 : 0, dark = cyc >= 8.35 && cyc < 9, lift = cyc >= 9 && cyc < 9.6 ? 1 - (cyc - 9) / 0.6 : 0;
    const k = 1 + (fall * fall + lift) * 1.7;
    // 화재감지기의 빨간 점: 느리게 깜빡인다
    if ((t % 3) < 0.25) { S.px(152, 111, '#ff5a5a'); S.A = 0.3; S.disc(152, 111, 3, '#ff5a5a'); S.A = 1; } else S.px(152, 111, '#5a2a3a');
    // 꼬마전구: 머리맡 벽에 그대로 걸려 있다
    const cols = ['#fcd58e', '#f28f80', '#96d6d8', '#fdf0b8'];
    for (let i = 0; i < 12; i++) {
      const u = i / 11, x = Math.round(26 + u * 143), y = Math.round(42 + Math.sin(u * Math.PI * 3) * 4), b = 0.55 + 0.45 * Math.sin(t * 1.4 + i * 1.9);
      if (i < 11) S.line(x, y, Math.round(26 + (i + 1) / 11 * 143), Math.round(42 + Math.sin((i + 1) / 11 * Math.PI * 3) * 4), '#16162e');
      if (b > 0.35) { S.A = 0.25; S.disc(x, y + 2, 4, cols[i % 4]); S.A = 1; S.rect(x, y + 1, 2, 2, cols[i % 4]); } else S.rect(x, y + 1, 2, 2, '#4a4a70');
    }
    // 폰의 푸른 빛
    for (const [r, a] of [[130, 0.07], [90, 0.08], [60, 0.1]]) { S.A = a; S.disc(118, 250, r, '#62a2ff'); }
    S.A = 1;
    cat(S, t, dark || fall > 0.6);
    // 팔: 오른쪽 아래에서 올라와 폰을 얼굴 위로 들고 있다
    const sway = Math.round(Math.sin(t * 0.7) * 2), cx = 116 + sway, cy = 252 + Math.round(Math.sin(t * 0.9) * 1.5);
    const pw = Math.round(86 * k), ph = Math.round(176 * k), px0 = Math.round(cx - pw / 2 - (k - 1) * 10), py0 = Math.round(cy - ph / 2 - (k - 1) * 8);
    if (k === 1) {
      sleeve(S, 214, 452, cx + 44, cy + 96, 24, HOOD_DIM);
      for (let i = 0; i < 4; i++) S.line(cx + 40 + i * 10, cy + 112 + i * 16, cx + 74 + i * 10, cy + 98 + i * 16, HOOD_DIM.crease);
      cuff(S, cx + 40, cy + 86, 24, HOOD_DIM);
      S.ellipse(cx + 26, cy + 62, 26, 30, P.ln); S.ellipse(cx + 26, cy + 62, 24.8, 28.8, P.dk); S.ellipse(cx + 30, cy + 66, 16, 20, P.b);   // 폰 뒤로 보이는 손바닥 아래쪽
    }
    phoneBody(S, px0, py0, pw, ph);
    if (k === 1) lossScreen(S, t, px0 + 5, py0 + 9, pw - 10, ph - 22, o);
    else { // 떨어지는 동안: 화면이 커지며 다가온다
      S.rect(px0 + 5, py0 + 9, pw - 10, ph - 22, '#151228');
      S.A = 0.5; S.rect(px0 + 5, py0 + Math.round(ph * 0.3), pw - 10, Math.round(ph * 0.34), '#2b4fb0'); S.A = 1;
      for (let i = 0; i < 5; i++) S.rect(px0 + 12, py0 + Math.round(ph * (0.12 + i * 0.045)), Math.round((pw - 24) * (0.4 + (i % 3) * 0.2)), Math.max(2, Math.round(2 * k)), i === 2 ? '#62a2ff' : '#393268');
    }
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    if (k === 1) { // 오른손 한 손 쥐기: 손바닥은 폰 뒤(오른쪽 아래), 네 손가락 끝은 폰 왼쪽 테두리로 넘어오고, 엄지는 오른쪽 테두리를 따라 위로
      // (2026-11-15 고침: 전에는 손가락이 오른쪽, 엄지가 왼쪽에 있어 오른팔에 왼손이 붙은 모양이었다)
      for (let i = 0; i < 4; i++) { const fy = py0 + 66 + i * 21; finger(S, px0 - 9 + (i === 3 ? 2 : 0), fy + 2, px0 + 4, fy, 5 - (i === 3 ? 0.8 : 0), true, P); }
      finger(S, px0 + pw + 9, py0 + 126, px0 + pw + 1, py0 + 76, 6.2, true, P);
    }
    if (dark) { // 퍽
      const u = (cyc - 8.35) / 0.65;
      S.A = 0.94 - u * 0.3; S.rect(0, 0, W, H, '#0d0b1a'); S.A = 1;
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, r0 = 16 + u * 26, r1 = r0 + 14 - u * 8; S.line(97 + Math.cos(a) * r0, 200 + Math.sin(a) * r0, 97 + Math.cos(a) * r1, 200 + Math.sin(a) * r1, i & 1 ? '#fcd58e' : '#fffbe6'); }
      if (u < 0.5) { spark(S, 60, 150, 4, '#fcd58e'); spark(S, 140, 250, 3, '#fcd58e'); spark(S, 126, 140, 2, '#fffbe6'); spark(S, 52, 262, 2, '#fffbe6'); }
    }
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  // ═════════ 4. 대박 날: 다 시켰다 ═════════
  let feastBase = null;
  function chickenPiece(B, x, y, rx, ry, seed) {
    B.ellipse(x, y + 1, rx + 1, ry + 1, '#7a3c18'); B.ellipse(x, y, rx, ry, '#c8782c');
    const r = rng(seed);
    for (let i = 0; i < rx * ry * 0.5; i++) { const a = r() * 6.283, d = Math.sqrt(r()), px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * ry, q = r(); B.px(Math.round(px), Math.round(py), q < 0.4 ? '#e8a850' : q < 0.7 ? '#a85c20' : '#f4c878'); }
    for (let a = 3.6; a < 5.6; a += 0.25) B.px(Math.round(x + Math.cos(a) * (rx - 1)), Math.round(y + Math.sin(a) * (ry - 1)), '#f4c878');
  }
  function getFeast() {
    if (feastBase) return feastBase;
    const B = feastBase = new PX.Surface(W, H);
    B.L = 0;
    // 책상 (위에서 내려다봄)
    B.rect(0, 0, W, H, '#b98654');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 2 + 3); if (hv < 0.05) B.px(x, y, '#ad7a4a'); else if (hv > 0.96) B.px(x, y, '#c6945e'); }
    for (let y = 30; y < H; y += 47) for (let x = 0; x < W; x++) if (hash2(x >> 4, y) < 0.7) B.px(x, y + Math.round(Math.sin(x * 0.05 + y) * 2), '#a57244');
    for (const [r, a] of [[190, 0.1], [130, 0.12], [80, 0.14]]) { B.A = a; B.disc(30, 70, r, '#ffe2a0'); }                 // 스탠드 불빛
    B.A = 1;
    // 모니터 아랫부분과 자판 (밀어 올려 뒀다)
    B.rect(22, 0, 150, 14, '#262840'); B.hline(22, 13, 150, '#16182c'); B.rect(84, 14, 26, 8, '#3c3e5a'); B.box(68, 20, 58, 8, '#44466a'); B.hline(70, 20, 54, '#7072a0');
    B.A = 0.3; B.rect(60, 28, 74, 5, '#5e3c24'); B.A = 1;
    B.box(30, 36, 122, 34, '#d8d4dc'); B.hline(32, 36, 118, '#f6f4f8'); B.hline(32, 69, 118, '#8e8c9c');
    for (let r0 = 0; r0 < 3; r0++) for (let kx = 34 + r0 * 3; kx < 144; kx += 9) { B.box(kx, 40 + r0 * 9, 8, 7, '#f2f0f4'); B.hline(kx + 1, 46 + r0 * 9, 6, '#b0aebc'); }
    // 치킨 상자
    B.A = 0.3; B.rect(10, 172, 102, 6, '#5e3c24'); B.A = 1;
    B.box(4, 86, 106, 88, '#e8e0d0'); B.rect(4, 86, 106, 9, '#d84838'); B.hline(4, 95, 106, '#a82c28'); K.text(B, 42, 86, '치킨', '#fff4d8', 's');
    B.rect(9, 99, 96, 70, '#f6eeda'); B.frame(9, 99, 96, 70, '#cfc4a8');
    for (let y = 100; y < 168; y += 6) for (let x = 10 + ((y / 6) & 1) * 6; x < 104; x += 12) B.px(x, y, '#e6dcc2');
    const cps = [[26, 114, 13, 10], [52, 110, 14, 9], [80, 114, 15, 11], [22, 136, 12, 10], [46, 132, 14, 11], [72, 136, 13, 10], [94, 140, 9, 12], [32, 156, 14, 9], [60, 156, 15, 10], [86, 158, 12, 8]];
    cps.forEach((c, i) => chickenPiece(B, c[0], c[1], c[2], c[3], 40 + i));
    for (let i = 0; i < 30; i++) B.px(10 + (hash(i * 7) * 94 | 0), 100 + (hash(i * 13 + 1) * 68 | 0), '#c8782c');             // 부스러기
    // 치킨 무와 양념
    B.A = 0.3; B.disc(131, 106, 13, '#5e3c24'); B.A = 1;
    B.disc(129, 102, 13, '#d8dce0'); B.disc(129, 102, 11.4, '#f4f8fa'); for (let i = 0; i < 9; i++) B.rect(121 + (i % 3) * 6 + ((i / 3) & 1), 95 + ((i / 3) | 0) * 5, 4, 4, i % 2 ? '#ffffff' : '#e4eef0');
    B.A = 0.3; B.disc(133, 134, 10, '#5e3c24'); B.A = 1;
    B.disc(131, 131, 10, '#e8e0d0'); B.disc(131, 131, 8.2, '#c8342c'); B.disc(129, 129, 3, '#e8584a'); B.px(134, 133, '#8a1c20');
    // 피자 (오른쪽, 화면 밖으로 조금 나갔다): 한 조각은 벌써 먹었다
    B.A = 0.3; B.rect(118, 250, 80, 6, '#5e3c24'); B.A = 1;
    B.rect(112, 160, 90, 92, '#d8c8a8'); B.frame(112, 160, 90, 92, '#a8946c'); B.rect(116, 164, 82, 84, '#e6dabc');
    const pcx = 158, pcy = 206;
    for (let y = -40; y <= 40; y++) for (let x = -40; x <= 40; x++) {
      const d = Math.hypot(x, y), a = Math.atan2(y, x);
      if (d > 38 || (a > -2.5 && a < -1.75)) continue;                                                                       // 빈 조각
      B.px(pcx + x, pcy + y, d > 33 ? (hash2(x, y) < 0.3 ? '#b87830' : '#d09848') : hash2(x * 3, y * 5) < 0.12 ? '#f09a40' : hash2(x, y * 7) > 0.9 ? '#fff0b0' : '#f6d470');
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 - 0.55; B.line(pcx, pcy, pcx + Math.cos(a) * 33, pcy + Math.sin(a) * 33, '#d8a848'); }
    for (const [a, d] of [[0.2, 20], [1.0, 24], [1.9, 18], [2.8, 25], [3.5, 16], [-0.6, 22], [-1.2, 14], [0.6, 9], [2.3, 9], [4.4, 26]]) {
      const x = pcx + Math.cos(a) * d, y = pcy + Math.sin(a) * d; B.disc(x, y, 4.2, '#a82c28'); B.disc(x, y, 3.2, '#d84838'); B.px(Math.round(x - 1), Math.round(y - 1), '#f0786a');
    }
    for (let i = 0; i < 14; i++) { const a = hash(i * 3) * 6.283, d = hash(i * 7 + 2) * 30; if (a > 3.78 && a < 4.53) continue; B.rect(Math.round(pcx + Math.cos(a) * d), Math.round(pcy + Math.sin(a) * d), 2, 1, '#4a8d5e'); }
    // 맥주 캔 둘 (위에서 본 모습), 하나는 땄다
    for (const [x, y, open] of [[26, 204, 1], [52, 216, 0]]) {
      B.A = 0.3; B.disc(x + 2, y + 4, 12, '#5e3c24'); B.A = 1;
      B.disc(x, y, 12, '#2f9a8c'); B.disc(x, y, 10.4, '#c4cad6'); B.disc(x, y, 8.6, '#e4e8f0'); B.disc(x - 2, y - 2, 4, '#f6f8fc');
      B.ellipse(x + 1, y + 2, 3.4, 2.4, open ? '#2a2233' : '#9aa0b4'); B.rect(x - 1, y - 4, 3, 4, '#9aa0b4');
    }
    // 영수증
    B.A = 0.25; B.rect(72, 232, 34, 3, '#5e3c24'); B.A = 1;
    B.poly([[66, 196], [100, 192], [104, 230], [70, 234]], '#fbf8ee'); for (let k = 0; k < 4; k++) B.hline(72 + (k >> 1), 201 + k * 5, 22 - (k % 2) * 6, '#b8b4c0');
    K.text(B, 71, 221, '52,000', '#3a3348', 's');
    // 젓가락과 물티슈 (피자 상자 아래, 오른쪽)
    B.line(114, 266, 170, 254, '#e8d8b0'); B.line(114, 270, 170, 258, '#d8c498'); B.rect(150, 272, 30, 18, '#e8f0f4'); B.frame(150, 272, 30, 18, '#a8b8c8'); B.rect(156, 277, 18, 3, '#58a8bd');
    return B;
  }
  function jackpot(S, t, o) {
    const B = getFeast();
    S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip();
    const P = SKIN_WARM;
    // 모니터가 온통 빨갛다
    S.rect(26, 0, 142, 9, '#2a1420');
    for (let i = 0; i < 10; i++) { const hgt = 2 + (hash(i * 5 + Math.floor(t * 2 + i * 0.3)) * 6 | 0); S.rect(30 + i * 14, 9 - hgt, 9, hgt, i % 4 === 3 ? '#b02f45' : '#ff6b6b'); }
    S.A = 0.14 + 0.05 * Math.sin(t * 3); S.rect(0, 0, W, 40, '#ff5a5a'); S.A = 1;
    S.px(97, 11, '#6ae090');
    // 책상 위 폰 (왼쪽, 닭다리에 가리지 않는 자리): 빨간 숫자
    const fx = 12, fy = 250;
    S.A = 0.18 + 0.06 * Math.sin(t * 4); S.disc(fx + 17, fy + 30, 34, '#ff5a5a'); S.A = 1;
    S.A = 0.3; S.rect(fx + 3, fy + 62, 32, 4, '#5e3c24'); S.A = 1;
    S.box(fx, fy, 35, 62, '#0d0b1a'); S.rect(fx + 2, fy + 4, 31, 53, '#151228');
    K.text(S, fx + 4, fy + 8, (o && o.change) || '+9.3%', '#ff6b6b', 's');
    let py = null;
    for (let x = 0; x < 27; x++) { const v = 0.15 + x / 27 * 0.6 + (PX.vnoise(x / 3, 4, 9) - 0.5) * 0.2 + (x > 23 ? Math.sin(t * 3 + x) * 0.04 : 0), y = Math.round(fy + 52 - v * 26); S.rect(fx + 4 + x, py == null ? y : Math.min(py, y), 1, (py == null ? 0 : Math.abs(py - y)) + 1, '#ff6b6b'); py = y; }
    if (Math.floor(t * 2) & 1) S.rect(fx + 29, py - 1, 3, 3, '#fbf7ea');
    // 김
    for (let i = 0; i < 7; i++) { const u = (t * 0.3 + i / 7) % 1, x = 30 + (i * 13) % 70 + Math.sin(u * 5 + i) * 3, y = 150 - u * 50; S.A = 0.3 * (1 - u); S.disc(Math.round(x), Math.round(y), 2 + u * 3, '#fffbe6'); }
    S.A = 1;
    // 고양이 앞발: 왼쪽에서 치킨 쪽으로 슬금슬금. 손이 움직이면 쏙 들어간다
    const cc = t % 7, reach = cc < 1.5 ? 0 : cc < 3.4 ? (cc - 1.5) / 1.9 : cc < 5.2 ? 1 : cc < 5.4 ? 1 - (cc - 5.2) / 0.2 : 0;
    if (reach > 0) {
      const tipx = -14 + reach * 40 + (cc > 3.4 && cc < 5.2 ? Math.round(Math.sin(t * 12) * 1) : 0), y = 128;
      capsule(S, -12, y + 4, tipx, y, 8.4, '#565470'); capsule(S, -12, y + 4, tipx, y, 7.2, '#8a8798');
      S.ellipse(tipx + 2, y, 8.4, 7, '#565470'); S.ellipse(tipx + 2, y, 7.2, 5.8, '#ece8f0');
      S.hline(tipx + 5, y - 3, 3, '#8a8798'); S.hline(tipx + 6, y, 3, '#8a8798'); S.hline(tipx + 5, y + 3, 3, '#8a8798');
    }
    // 왼손: 닭다리를 들었다 (가끔 입으로 가져간다)
    const bite = (t % 5) < 1.1 ? Math.sin((t % 5) / 1.1 * Math.PI) : 0, hx = 54 + Math.round(bite * 10), hy = 340 + Math.round(bite * 40) + Math.round(Math.sin(t * 1.6) * 1);
    sleeve(S, -14, 450 + bite * 20, hx - 14, hy + 40, 23);
    cuff(S, hx - 18, hy + 30, 22);
    // 닭다리: 뼈 끝은 손 안에, 살은 위로
    S.ellipse(hx + 22, hy - 38, 20, 24, '#7a3c18'); S.ellipse(hx + 22, hy - 39, 18.6, 22.6, '#c8782c');
    { const r = rng(77); for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()), q = r(); S.px(Math.round(hx + 22 + Math.cos(a) * d * 17), Math.round(hy - 39 + Math.sin(a) * d * 21), q < 0.4 ? '#e8a850' : q < 0.7 ? '#a85c20' : '#f4c878'); } }
    capsule(S, hx + 14, hy - 16, hx + 6, hy + 2, 5.4, '#7a3c18'); capsule(S, hx + 14, hy - 16, hx + 6, hy + 2, 4.2, '#f4ecd8');
    S.ellipse(hx - 2, hy + 8, 19, 20, P.ln); S.ellipse(hx - 2, hy + 8, 17.8, 18.8, P.b); S.ellipse(hx - 9, hy + 14, 8, 11, P.dk);
    for (let k = 0; k < 4; k++) finger(S, hx - 14 + k * 8, hy + 12 - k * 2, hx - 4 + k * 7, hy - 6 - k * 2, 4.6, k > 0, P);
    finger(S, hx - 15, hy + 3, hx + 7, hy - 8, 5.4, true, P);   // 엄지: 주먹 위를 가로질러 뼈를 누른다 (2026-11-15: 전에는 주먹 아래에 있어 뼈 반대쪽이었다)
    // 오른손: 맥주 캔을 들었다 (건배하듯 까딱)
    const ch = Math.round(Math.sin(t * 1.3) * 2 + (bite ? -bite * 6 : 0)), bx = 146, by = 318 + ch;
    sleeve(S, 214, 452, bx + 22, by + 78, 23);
    cuff(S, bx + 16, by + 66, 22);
    S.ellipse(bx + 16, by + 34, 20, 26, P.ln); S.ellipse(bx + 16, by + 34, 18.8, 24.8, P.b);
    S.box(bx - 14, by - 6, 32, 62, '#1f7468'); S.rect(bx - 13, by - 4, 30, 58, '#2f9a8c'); S.rect(bx - 13, by - 4, 5, 58, '#62c4b4'); S.rect(bx + 12, by - 4, 5, 58, '#1f7468');
    S.rect(bx - 13, by + 12, 30, 20, '#f4f6f0'); K.text(S, bx - 9, by + 17, '달빛', '#1f7468', 's');
    S.ellipse(bx + 2, by - 6, 16, 5, '#9aa0b4'); S.ellipse(bx + 2, by - 7, 15, 4, '#e4e8f0'); S.ellipse(bx + 4, by - 6, 4, 1.6, '#2a2233');
    for (let k = 0; k < 4; k++) finger(S, bx + 22, by + 8 + k * 11, bx - 6, by + 6 + k * 11, 4.8 - (k === 3 ? 0.6 : 0), true, P);
    finger(S, bx + 26, by + 4, bx + 14, by - 12, 5.4, true, P);
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  const winter = (fn) => (S, t, o) => fn(S, t, Object.assign({}, o, { winter: true }));
  const car = (fn, w) => (S, t, o) => fn(S, t, Object.assign({}, o, { car: true, winter: !!w }));
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.specialLimitUp = { w: W, h: H, draw: limitUp };
  root.PXScenes.specialLimitUpWinter = { w: W, h: H, draw: winter(limitUp) };
  root.PXScenes.specialPayday = { w: W, h: H, draw: payday };
  root.PXScenes.specialPaydayWinter = { w: W, h: H, draw: winter(payday) };
  // 차를 산 사람 (게임이 이름 뒤에 Car를 붙인다. src/ui/App.tsx variantScene): 빨간불 앞 차 안에서 폰을 빼 들었다
  root.PXScenes.specialLimitUpCar = { w: W, h: H, draw: car(limitUp) };
  root.PXScenes.specialLimitUpWinterCar = { w: W, h: H, draw: car(limitUp, true) };
  root.PXScenes.specialPaydayCar = { w: W, h: H, draw: car(payday) };
  root.PXScenes.specialPaydayWinterCar = { w: W, h: H, draw: car(payday, true) };
  root.PXScenes.specialBigLoss = { w: W, h: H, draw: bigLoss };
  root.PXScenes.specialJackpot = { w: W, h: H, draw: jackpot };
})(typeof globalThis !== 'undefined' ? globalThis : this);
