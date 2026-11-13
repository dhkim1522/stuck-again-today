// 장면: 회사 화장실 칸 (근무 시간에 숨어서 폰을 본다). 1인칭 컷. 195×422 도트, 화면에서는 2배로 보여 준다.
// 이야기: 칸에 앉아 문을 마주 보고, 무릎 사이에서 두 손으로 폰을 쥐고 있다. 문은 잠갔고(빨간 표시), 가방은 고리에 걸었다.
//         문 아래 틈으로 누군가의 구두가 지나가다 가끔 멈춘다. 폰 위쪽에는 부장의 알림이 내려온다.
// 구도: 소실점은 문 한가운데(97, 150). 앞에서부터 폰과 손 → 무릎과 운동화 → 바닥 타일 → 칸막이 → 문과 문에 붙은 것들 → 문틈 밖 복도.
// 색은 직접 고른다(팔레트 맞춤 없음). 낮의 회사 책상(scene-day-office.js)과 같은 방식.
// draw(S, t, o): o.clock은 쓰지 않는다. o.price('48350'), o.change('+8.4%'), o.up(참/거짓)으로 폰에 보이는 종목 값을 바꾼다.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2 } = PX;
  const K = PX.kit;

  const W = 195, H = 422;
  const VX = 97, VY = 150;                 // 소실점
  const DL = 36, DR = 158, DT = 14, DB = 250, FY = 262; // 문 면의 왼쪽·오른쪽·위·아래, 바닥이 시작되는 줄

  // 색
  const WALL = '#d3dad6', WALL_SH = '#bcc6c4', WALL_DK = '#a2aeae';
  const DOOR = '#e3e7e0', DOOR_SH = '#d2d9d3', DOOR_DK = '#b9c2be';
  const POST = '#aeb8bc', POST_HI = '#e3e9ec', POST_DK = '#7f8b92';
  const TILE = '#9ba7bb', TILE2 = '#a9b4c7', GROUT = '#7b879d';
  const NAVY = '#2f3a66', NAVY_HI = '#4a5a8c', NAVY_DK = '#1f2748';
  const OR = '#ee8430', OR_HI = '#fbb058', OR_DK = '#c4601e', OR_LN = '#93431c';
  const SKIN = '#f4c49c', SKIN_HI = '#fbdcc0', SKIN_DK = '#d89a78', SKIN_LN = '#b9785c';

  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 문 면의 한 점을 화면 가장자리 쪽으로 끌어낸 자리 (칸막이의 선이 소실점으로 모이게)
  const out = (x, y, tx) => VY + (y - VY) * (tx - VX) / (x - VX);

  // ───────── 문에 붙은 것들 ─────────
  function doorStuff(S, t) {
    // 잠금쇠 (빨간 표시: 사용 중)
    S.mul(43, 153, 22, 2, 0.86);
    S.box(42, 139, 22, 14, POST_DK); S.box(42, 139, 21, 13, POST);
    S.hline(43, 140, 19, POST_HI);
    S.rect(46, 144, 14, 4, '#69757c'); S.rect(52, 143, 6, 6, POST_HI); S.vline(57, 143, 6, POST_DK);
    S.disc(47, 134, 3.4, POST_DK); S.disc(47, 134, 2.6, '#d8454c'); S.hline(46, 134, 3, '#fbf7ea');

    // 고리에 건 회색 가방 (열쇠고리가 조금 흔들린다)
    S.rect(95, 44, 5, 3, POST_DK); S.rect(96, 47, 3, 6, POST); S.rect(94, 52, 7, 2, POST_DK);
    S.mul(84, 62, 32, 62, 0.9);
    S.line(97, 53, 88, 68, '#3d4868'); S.line(98, 53, 107, 68, '#3d4868');
    S.box(80, 66, 34, 54, '#3d4868');
    S.box(81, 66, 32, 52, '#5b6a8e');
    S.vline(81, 68, 48, '#8494b8'); S.hline(83, 66, 28, '#8494b8');
    S.box(84, 88, 26, 26, '#4c5a7c'); S.hline(85, 88, 24, '#8494b8'); S.hline(86, 96, 22, '#3d4868'); // 앞주머니와 지퍼
    S.rect(104, 95, 3, 3, '#bdbac8');
    S.hline(83, 80, 28, '#3d4868'); S.rect(94, 78, 6, 5, '#bdbac8'); S.px(96, 80, '#3d4868');
    const sw = Math.round(Math.sin(t * 1.3) * 1.2);
    S.line(110, 96, 114 + sw, 106, '#bdbac8');
    S.box(112 + sw, 106, 6, 7, '#fcd58e'); S.px(114 + sw, 108, '#d39858'); S.px(115 + sw, 110, '#d39858');

    // 금연 딱지
    S.mul(127, 94, 24, 2, 0.88);
    S.rect(126, 62, 24, 32, '#fbf7ea');
    S.disc(138, 72, 7.6, '#d8454c'); S.disc(138, 72, 5.6, '#fbf7ea');
    S.rect(134, 71, 7, 2, '#3a3348'); S.rect(141, 71, 2, 2, '#ee8430'); S.px(143, 69, '#bdbac8'); S.px(144, 68, '#bdbac8');
    S.line(133, 67, 143, 77, '#d8454c'); S.line(134, 67, 144, 77, '#d8454c');
    K.text(S, 129, 83, '금연', '#d8454c', 's');

    // 청소 점검표
    S.mul(127, 152, 26, 2, 0.88);
    S.rect(126, 112, 26, 40, '#fbf7ea');
    S.rect(126, 112, 26, 6, '#3f6fd8'); S.hline(129, 114, 12, '#fbf7ea');
    S.rect(136, 109, 6, 5, POST_DK); S.rect(137, 110, 4, 3, POST_HI);
    for (let r = 0; r < 6; r++) {
      const y = 121 + r * 5;
      S.hline(128, y + 3, 22, '#c9d0da');
      S.hline(129, y + 1, 8, '#8e8aa0');
      if (r < 4) { S.px(144, y + 1, '#2e6b58'); S.px(145, y + 2, '#2e6b58'); S.px(146, y + 1, '#2e6b58'); S.px(147, y, '#2e6b58'); }
    }
    S.vline(141, 119, 32, '#c9d0da');

    // 달빛증권 광고 딱지
    S.mul(67, 205, 58, 2, 0.88);
    S.rect(66, 160, 58, 45, '#1f2a5c');
    S.rect(66, 160, 58, 2, '#3f6fd8'); S.rect(66, 203, 58, 2, '#3f6fd8');
    S.disc(77, 172, 6, '#fcd58e'); S.disc(80, 170, 5, '#1f2a5c');
    K.text(S, 86, 166, '달빛', '#fbf7ea', 'b'); K.text(S, 86, 178, '증권', '#fbf7ea', 'b');
    K.text(S, 70, 192, '계좌', '#fcd58e', 's'); S.rect(92, 193, 28, 7, '#d8454c'); S.hline(95, 196, 22, '#fbf7ea');

    // 누군가 긁어 쓴 글씨
    K.text(S, 44, 222, '오늘도 물렸다', '#a9b3ad', 's');
    S.line(44, 233, 96, 232, '#b6beb9');
  }

  // ───────── 폰 화면: 증권 앱 ─────────
  function phoneScreen(S, t, sx, sy, sw, sh, o) {
    const up = !o || o.up == null ? true : !!o.up, col = up ? '#ff6b6b' : '#62a2ff';
    S.rect(sx, sy, sw, sh, '#151228');
    // 종목 줄
    S.px(sx + 3, sy + 4, '#9d97d6'); S.px(sx + 2, sy + 5, '#9d97d6'); S.px(sx + 3, sy + 6, '#9d97d6');
    S.rect(sx + 7, sy + 3, 5, 5, '#84407a'); S.px(sx + 9, sy + 5, '#fcd58e');
    S.hline(sx + 14, sy + 4, 12, '#ece5d6'); S.hline(sx + 14, sy + 6, 7, '#6258a0');
    S.px(sx + sw - 5, sy + 4, '#fcd58e'); S.hline(sx + sw - 6, sy + 5, 3, '#fcd58e'); S.px(sx + sw - 5, sy + 6, '#fcd58e');
    // 지금 값과 오늘 등락
    S.digits(sx + 3, sy + 12, (o && o.price) || '48350', '#ece5d6', 1);
    K.text(S, sx + 3, sy + 19, (o && o.change) || '+8.4%', col, 's');
    // 선 차트 (끝이 살아 움직인다)
    const cx = sx + 2, cy = sy + 31, cw = sw - 4, ch = 18;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 3) S.px(cx + x, cy + ch - 5, '#2a2550');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = 0.2 + u * 0.18 + (u > 0.55 ? 0.34 : 0) + (PX.vnoise(x / 3.1, 3, 7) - 0.5) * 0.14;
      if (x >= cw - 3) v += Math.sin(t * 2.3 + x) * 0.05 + (hash(Math.floor(t * 3) + x) - 0.5) * 0.06;
      if (!up) v = 1 - v;
      const y = Math.round(cy + ch - 2 - v * (ch - 4));
      S.A = 0.18; S.rect(cx + x, y + 1, 1, cy + ch - y - 1, col); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 1, col);
      py = y;
    }
    if (Math.floor(t * 2) % 2) S.rect(cx + cw - 2, py - 1, 3, 3, '#fbf7ea');
    // 매도 / 매수
    S.box(sx + 2, sy + 52, 16, 10, '#3f6fd8'); S.hline(sx + 6, sy + 57, 8, '#fbf7ea');
    S.box(sx + sw - 18, sy + 52, 16, 10, '#d8454c'); S.hline(sx + sw - 14, sy + 57, 8, '#fbf7ea');
    // 부장의 알림이 위에서 내려왔다가 올라간다
    const ph = ((t + 5) % 13);
    if (ph < 4.2) {
      const k = ph < 0.3 ? ph / 0.3 : ph > 3.9 ? (4.2 - ph) / 0.3 : 1, by = Math.round(sy + 1 - 12 * (1 - k));
      S.clip(sx, sy, sw, sh);
      S.box(sx + 1, by, sw - 2, 12, '#ece5d6');
      S.rect(sx + 3, by + 2, 6, 7, '#d39858'); S.rect(sx + 5, by + 3, 2, 2, '#3a3348');
      K.text(S, sx + 11, by + 2, '부장', '#151228', 's');
      S.rect(sx + sw - 6, by + 3, 3, 3, '#d8454c');
      S.unclip();
    }
  }

  // ───────── 전체 장면 ─────────
  function draw(S, t, o) {
    S.clear();
    S.lit.fill(1); S.L = 1; S.A = 1;

    // 문 위로 보이는 천장과 형광등
    S.rect(0, 0, W, 20, '#e6eaec');
    S.rect(58, 2, 78, 6, '#ffffff'); S.hline(58, 8, 78, '#c9d0d6'); S.rect(56, 3, 2, 4, '#aeb8bc'); S.rect(136, 3, 2, 4, '#aeb8bc');

    // 문틈 밖 복도 바닥 (환하다)
    S.rect(DL, DB, DR - DL, FY - DB, '#cdd4de');
    S.hline(DL, DB + 5, DR - DL, '#b9c2d0');

    // 문틈으로 지나가는 구두: 9초마다 한 번, 세 번에 한 번은 문 앞에서 멈춰 선다
    {
      const period = 9, n = Math.floor((t + 2) / period), ph = (t + 2) - n * period;
      const stops = n % 3 === 1;
      let x = null, step = 0;
      if (stops) {
        if (ph < 2) x = DL - 14 + ph / 2 * 66; else if (ph < 5) x = DL + 52; else if (ph < 7) x = DL + 52 + (ph - 5) / 2 * 90;
        step = ph >= 2 && ph < 5 ? 0 : Math.floor(ph * 4) % 2;
      } else if (ph < 3.4) { x = DL - 14 + ph / 3.4 * 150; step = Math.floor(ph * 4) % 2; }
      if (x != null) {
        S.clip(DL + 1, DB, DR - DL - 2, FY - DB);
        const sx = Math.round(x);
        S.mul(sx - 2, DB + 8, 26, 3, 0.8);
        S.box(sx, DB + 3 - step, 10, 6, '#2a2233'); S.hline(sx + 1, DB + 3 - step, 6, '#544b5c');   // 구두 두 짝
        S.box(sx + 13, DB + 4 - (1 - step), 10, 6, '#2a2233'); S.hline(sx + 14, DB + 4 - (1 - step), 6, '#544b5c');
        S.rect(sx + 1, DB, 7, 3, '#3a3348'); S.rect(sx + 14, DB, 7, 4, '#3a3348');                    // 바짓단
        S.unclip();
      }
    }

    // 칸 안 바닥 타일 (줄눈이 소실점으로 모인다)
    for (let y = FY; y < H; y++) {
      const xl = y < 300 ? DL - (y - FY) * DL / 38 : 0, xr = y < 300 ? DR + (y - FY) * (W - DR) / 38 : W;
      const d = (y - VY) / (FY - VY);                         // 문 면보다 얼마나 가까운가 (1 = 문 면)
      const row = Math.floor(Math.log(d) / Math.log(1.19));
      const edge = Math.floor(Math.log((y + 1 - VY) / (FY - VY)) / Math.log(1.19)) !== row;
      for (let x = Math.ceil(xl); x < xr; x++) {
        const u = (x - VX) / d;                                // 문 면에서의 가로 자리
        const col = Math.floor((u + 400) / 13);
        const near = Math.abs(((u + 400) % 13) - 6.5) > 6.5 - 0.5 / d - 0.25;
        S.px(x, y, edge || near ? GROUT : ((col + row) & 1 ? TILE : TILE2));
      }
    }
    S.mul(0, FY, W, 3, 0.82); S.mul(0, FY + 3, W, 3, 0.92); // 문 아래 그늘

    // 양쪽 칸막이
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : DR + 1, x1 = side < 0 ? DL : W, px = side < 0 ? DL : DR, ex = side < 0 ? 0 : W;
      for (let x = x0; x < x1; x++) {
        const k = (x - VX) / (px - VX);
        const yb = Math.round(VY + (FY - VY) * k), yk = Math.round(VY + (236 - VY) * k);
        S.rect(x, 0, 1, yb, side < 0 ? WALL_SH : WALL);
        S.rect(x, yk, 1, yb - yk, side < 0 ? WALL_DK : WALL_SH);  // 걸레받이 띠
        S.px(x, yk, POST_DK);
        S.px(x, yb, POST_DK); S.px(x, yb - 1, POST_DK);
      }
      // 칸막이 이음매
      const jx = side < 0 ? 17 : 177;
      S.vline(jx, 0, Math.round(out(px, 236, jx)), side < 0 ? WALL_DK : WALL_SH);
      void ex;
    }

    // 문기둥, 윗막대, 문
    S.rect(DL - 6, 8, DR - DL + 13, 6, POST); S.hline(DL - 6, 8, DR - DL + 13, POST_HI); S.hline(DL - 6, 13, DR - DL + 13, POST_DK);
    for (const x of [DL - 6, DR + 1]) {
      S.rect(x, 8, 6, FY - 8, POST); S.vline(x, 8, FY - 8, POST_HI); S.vline(x + 5, 8, FY - 8, POST_DK);
      S.rect(x - 1, FY - 3, 8, 4, POST_DK);
    }
    S.rect(DL, DT, DR - DL + 1, DB - DT, DOOR);
    for (let x = DL; x <= DR; x++) { // 문 면의 은은한 결
      const b = PX.vnoise(x / 9, 2, 5);
      if (b > 0.62) S.vline(x, DT, DB - DT, DOOR_SH);
    }
    S.rect(DL, DT, DR - DL + 1, 3, DOOR_SH); S.hline(DL, DT, DR - DL + 1, DOOR_DK);
    S.vline(DL, DT, DB - DT, DOOR_DK); S.vline(DR, DT, DB - DT, DOOR_DK);
    S.rect(DL, 236, DR - DL + 1, DB - 236, POST); S.hline(DL, 236, DR - DL + 1, POST_HI); S.hline(DL, DB - 1, DR - DL + 1, POST_DK); // 아래 쇠판
    for (const y of [40, 132, 222]) { S.rect(DR - 2, y, 4, 12, POST_DK); S.rect(DR - 1, y + 1, 2, 10, POST_HI); } // 경첩
    doorStuff(S, t);

    // 오른쪽 칸막이: 휴지걸이 (끝자락이 흔들린다)
    S.mul(171, 230, 22, 3, 0.86);
    S.poly([[169, 192], [192, 184], [192, 232], [169, 228]], POST_DK);
    S.poly([[170, 193], [191, 186], [191, 204], [170, 207]], POST); S.line(170, 193, 191, 186, POST_HI);
    S.ellipse(181, 216, 9.5, 11, '#c9d0da'); S.ellipse(180, 215, 9, 10.5, '#fbf7ea'); S.ellipse(180, 215, 3, 3.6, '#bdbac8'); S.px(180, 215, '#8e8aa0');
    { const sw = Math.round(Math.sin(t * 0.9) * 1); S.rect(173, 224, 8, 6, '#fbf7ea'); S.rect(173 + sw, 230, 8, 5, '#fbf7ea'); S.hline(173 + sw, 234, 8, '#c9d0da'); S.hline(174, 229, 6, '#dfe4ea'); }

    // 왼쪽 바닥: 페달 휴지통
    S.mul(5, 298, 26, 4, 0.8);
    S.box(6, 270, 22, 30, '#8e98a4'); S.box(7, 270, 20, 28, '#c3cad2'); S.vline(8, 272, 24, '#e3e8ec'); S.vline(25, 272, 24, '#9aa4b0');
    S.ellipse(17, 270, 11, 3.4, '#8e98a4'); S.ellipse(17, 269, 10, 2.8, '#dfe5ea');
    S.rect(12, 298, 10, 3, '#3a3348');

    // ───────── 1인칭: 운동화, 무릎, 폰을 쥔 두 손 ─────────
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      // 운동화 (무릎 너머 바닥에 놓인 발)
      S.mul(X(side < 0 ? 38 : 66), 284, 28, 3, 0.8);
      S.ellipse(X(52), 277, 13, 8.5, '#8e8aa0');
      S.ellipse(X(52), 276, 12, 7.5, '#fbf7ea');
      S.ellipse(X(52), 272, 8, 3.4, '#e6e2d6');
      for (let i = 0; i < 3; i++) S.hline(X(52) - 3, 275 + i * 2, 7, '#bdbac8'); // 끈
      S.hline(X(52) - 9, 282, 19, '#bdbac8');
      // 정강이와 무릎, 허벅지 (남색 바지)
      S.poly([[X(40), 282], [X(64), 282], [X(70), 304], [X(26), 304]], NAVY_DK);
      S.ellipse(X(44), 312, 30, 17, NAVY_DK);
      S.ellipse(X(44), 312, 29, 16, NAVY);
      S.poly([[X(15), 312], [X(73), 312], [X(100), H], [X(-24), H]], NAVY);
      for (let a = -2.6; a < -0.6; a += 0.05) S.px(X(44) + side * -1 * Math.cos(a) * 27, 311 + Math.sin(a) * 14.4, NAVY_HI);
      S.line(X(60), 300, X(66), 318, NAVY_DK); S.line(X(30), 304, X(24), 322, NAVY_DK); S.line(X(72), 322, X(82), 360, NAVY_DK);
    }

    // 폰 (두 손으로 쥐었다)
    const tap = ((t + 1) % 3.2) < 0.25 ? 1 : 0;
    const px0 = 75, py0 = 262, pw = 44, ph = 76;
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      // 주황 누빔 소매 (아래 구석에서 올라온다)
      capsule(S, X(62), 349, X(8), 414, 15.5, OR_LN);
      capsule(S, X(62), 348, X(8), 413, 14.5, OR);
      for (let k = 1; k < 6; k++) { // 누빔 줄 (낮의 회사 책상과 같은 겉옷)
        const cx = 62 - k * 9.5, cy = 348 + k * 11.4;
        S.line(X(cx - 11), cy - 9, X(cx + 12), cy + 10, '#d9722a');
      }
      capsule(S, X(74), 334, X(52), 360, 3, OR_HI);
      capsule(S, X(66), 340, X(62), 346, 13.5, OR_LN); capsule(S, X(66), 339, X(62), 345, 12.5, OR_DK); // 소매 끝단
      // 손 (폰 옆을 감싼다)
      S.ellipse(X(71), 322, 10.5, 17.5, SKIN_LN);
      S.ellipse(X(71), 321, 9.6, 16.5, SKIN);
      S.ellipse(X(67), 328, 5, 9, SKIN_DK);
      S.vline(X(side < 0 ? 64 : 64), 310, 9, SKIN_HI);
    }
    S.mul(px0 + 2, py0 + ph, pw - 2, 3, 0.8);
    S.box(px0, py0, pw, ph, '#0d0b1a');
    S.box(px0 + 1, py0 + 1, pw - 2, ph - 2, '#2a2233');
    S.vline(px0 + 1, py0 + 3, ph - 6, '#544b5c');
    phoneScreen(S, t, px0 + 3, py0 + 5, pw - 6, ph - 11, o);
    for (const side of [-1, 1]) {
      const X = (x) => (side < 0 ? x : W - x);
      // 엄지 (왼쪽은 매도, 오른쪽은 매수 위에 올라가 있다. 오른쪽 엄지가 가끔 까딱인다)
      const d = side > 0 ? tap : 0;
      const tx0 = X(73), ty0 = 333, tx1 = X(87), ty1 = 319 + d;
      capsule(S, tx0, ty0 + 1, tx1, ty1 + 1, 5.6, SKIN_LN);
      capsule(S, tx0, ty0, tx1, ty1, 4.8, SKIN);
      S.line(tx0 + side * -1, ty0 - 4, tx1 + side * -2, ty1 - 3, SKIN_HI);
      S.box(tx1 - 3 + (side < 0 ? 1 : -1), ty1 - 4, 6, 5, SKIN_HI); S.hline(tx1 - 2 + (side < 0 ? 1 : -1), ty1, 4, SKIN_DK); // 손톱
    }

    // 형광등이 가끔 깜빡인다
    const fl = ((t + 3) % 11) < 0.17 ? 0.9 : 1;
    return { ambient: [fl, fl, fl * 1.01 > 1 ? 1 : fl], lights: [], palette: null, dither: 0 };
  }

  void hash2;
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.officeStall = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
