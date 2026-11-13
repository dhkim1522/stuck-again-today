// B안 나머지 장면: 방안(밤), 회사(낮), 퇴근길(비 오는 저녁), 이벤트(열애설).
// 각 장면은 setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter } = root.WC;
  const R = Painter.rect, E = Painter.ellipse;
  const INK = '#4e3a42', SOFT = '#8a7684';

  function prep(canvases, w, h, dpr) {
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(w * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(h * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, w, h, dpr, 5);
    return { fg, cg };
  }
  function grad(stops, x0, y0, x1, y1) {
    return (t) => { const l = t.createLinearGradient(x0, y0, x1, y1); stops.forEach((s) => l.addColorStop(s[0], s[1])); return l; };
  }
  function radial(cx, cy, r0, r1, inner, outer) {
    return (t) => { const g = t.createRadialGradient(cx, cy, r0, cx, cy, r1); g.addColorStop(0, inner); g.addColorStop(1, outer); return g; };
  }
  // 뒷모습 주인공 (주황 겉옷, 빨간 헤드폰)
  function hero(P, x, y, s, o) {
    o = o || {};
    const sc = (v) => v * s;
    if (!o.seated) {
      P.wash(R(x - sc(11), y - sc(56), sc(10), sc(54)), '#3f4f86', { a: 0.85 }); P.wash(R(x + sc(2), y - sc(56), sc(10), sc(54)), '#3f4f86', { a: 0.85 });
    }
    const coat = [[x - sc(20), y - sc(120)], [x + sc(20), y - sc(120)], [x + sc(27), y - sc(48)], [x - sc(27), y - sc(48)]];
    P.base(coat); P.wash(coat, '#f0a03c', { a: 0.85, blooms: 1 });
    P.wash([[x - sc(20), y - sc(120)], [x - sc(8), y - sc(120)], [x - sc(14), y - sc(48)], [x - sc(27), y - sc(48)]], '#d27f2a', { a: 0.45, edge: 0.2 });
    P.ink(coat, { c: INK, w: 1.1, closed: true });
    P.wash(E(x, y - sc(134), sc(15), sc(15), 30), '#2c2633', { a: 0.9, edge: 0.3 });
    P.ink(E(x, y - sc(134), sc(15), sc(15), 30), { c: INK, w: 1, closed: true });
    if (o.phones !== false) {
      const band = []; for (let a = Math.PI * 1.05; a <= Math.PI * 1.95; a += 0.08) band.push([x + Math.cos(a) * sc(17), y - sc(132) + Math.sin(a) * sc(17)]);
      P.ink(band, { c: '#e8e2dc', w: 2.2, gap: 0, a: 1 }); P.ink(band, { c: INK, w: 0.6, gap: 0 });
      P.wash(E(x - sc(16), y - sc(130), sc(5), sc(8), 16), '#e04855', { a: 0.9 }); P.wash(E(x + sc(16), y - sc(130), sc(5), sc(8), 16), '#e04855', { a: 0.9 });
    }
  }

  // ───────── 방안 ─────────
  function room(canvases, dpr) {
    const W = 390, H = 844;
    const back = new Painter(canvases.back, W, H, dpr, 61);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 62);
    const wx = 80, wy = 120, ww = 230, wh = 230;
    // 벽 (등불 쪽은 칠을 덜 해서 밝게)
    P.wash(R(-5, -5, W + 10, H + 10), null, {
      a: 0.75, edge: 0, gran: 0.2, blooms: 4, grad: radial(110, 470, 20, 360, 'rgba(240,190,120,0.25)', '#5a4a7a'),
    });
    // 창 (노을 하늘과 도시)
    P.base(R(wx, wy, ww, wh));
    P.wash(R(wx, wy, ww, wh), null, { a: 0.85, edge: 0, gran: 0.3, blooms: 3, grad: grad([[0, '#2f2a6a'], [0.45, '#7a3f8a'], [0.75, '#e0707c'], [1, '#f6b07a']], 0, wy, 0, wy + wh) });
    for (let k = 0; k < 9; k++) {
      const bx = wx + k * 27 - 6, bh = 50 + (k * 37) % 70;
      P.wash(R(bx, wy + wh - bh, 24, bh), '#3a2c5a', { a: 0.8, edge: 0.4 });
      for (let j = 0; j < 6; j++) P.dab(bx + 4 + (j % 3) * 7, wy + wh - bh + 8 + Math.floor(j / 3) * 12, 1.6, 2.2, '#f9b27c', 0.9);
    }
    P.wash(E(wx + 175, wy + 40, 14, 14, 20), '#fdf0b8', { a: 0.6, mode: 'source-over', edge: 0 });
    P.wash(R(wx, wy + 182, ww, 6), '#2a2248', { a: 0.85 });                                  // 고가 선로
    P.wash(R(0, 600, W, 244), '#7a5a48', { a: 0.6, blooms: 2 });                              // 바닥
    // 창틀과 커튼
    P.inkRect(wx, wy, ww, wh, { c: INK, w: 1.4 }); P.ink([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], { c: INK, w: 1.2 });
    P.wash(R(wx - 10, wy + wh, ww + 20, 8), '#9c6a44', { a: 0.85 });
    for (const sx of [wx - 48, wx + ww + 6]) { P.wash(R(sx, wy - 10, 42, 260), '#5a7ab0', { a: 0.6, blooms: 2 }); for (let k = 0; k < 4; k++) P.ink([[sx + 8 + k * 9, wy - 6], [sx + 6 + k * 9, wy + 246]], { c: '#3e5a8a', w: 0.8 }); }
    // 벽 소품
    P.base(R(90, 50, 34, 42)); P.wash(R(90, 50, 34, 10), '#e04855', { a: 0.85 }); P.inkRect(90, 50, 34, 42, { c: INK, w: 0.9 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) P.dab(95 + c * 6, 66 + r * 6, 1, 1, SOFT, 0.8);
    P.ink(E(117, 84, 3.5, 3, 12), { c: '#e04855', w: 1, closed: true });
    P.wash(R(150, 52, 44, 32), '#58a8bd', { a: 0.6 }); P.wash(R(150, 72, 44, 12), '#4a8d5e', { a: 0.6 }); P.inkRect(150, 52, 44, 32, { c: INK, w: 1 });
    P.base(E(232, 66, 16, 16, 24)); P.inkCircle(232, 66, 16, { c: INK, w: 1 }); P.ink([[232, 66], [232, 55]], { c: INK, w: 1 }); P.ink([[232, 66], [240, 66]], { c: INK, w: 1 });
    P.wash(R(268, 92, 90, 5), '#7a4a32', { a: 0.85 });
    ['#e04855', '#e8b96e', '#3f78e0', '#4a8d5e', '#ece5d6', '#84407a'].forEach((c, k) => { P.wash(R(272 + k * 11, 64 + (k % 2) * 4, 9, 28 - (k % 2) * 4), c, { a: 0.8 }); P.inkRect(272 + k * 11, 64 + (k % 2) * 4, 9, 28 - (k % 2) * 4, { c: INK, w: 0.6 }); });
    // 책상
    P.wash(R(20, 470, 350, 14), '#b98654', { a: 0.85 }); P.ink([[20, 470], [370, 470]], { c: INK, w: 1.2 });
    P.wash(R(30, 484, 80, 120), '#9a6b45', { a: 0.8 }); P.inkRect(30, 484, 80, 120, { c: INK, w: 1 }); P.inkRect(36, 494, 68, 44, { c: INK, w: 0.7 }); P.inkRect(36, 546, 68, 44, { c: INK, w: 0.7 });
    // 모니터 (켜진 화면은 칠하지 않은 흰 종이 위에 차트)
    P.wash(R(130, 380, 130, 86), '#2c2633', { a: 0.9 });
    P.base(R(136, 386, 118, 72), '#e9eaf6');
    P.wash(R(136, 386, 118, 72), '#c8cdf0', { a: 0.4, edge: 0 });
    P.wash(R(186, 466, 18, 6), '#3a3348', { a: 0.9 });
    P.inkRect(130, 380, 130, 86, { c: INK, w: 1.1 });
    // 스탠드
    P.ink([[60, 466], [52, 420], [80, 396]], { c: '#c0352e', w: 2.5, gap: 0 });
    P.wash([[70, 388], [96, 386], [104, 402], [66, 404]], '#e04855', { a: 0.9 }); P.ink([[70, 388], [96, 386], [104, 402], [66, 404], [70, 388]], { c: INK, w: 0.9 });
    P.wash(E(58, 467, 12, 4, 16), '#c0352e', { a: 0.85 });
    // 머그잔, 컵라면
    P.base(R(100, 448, 14, 18)); P.wash(R(100, 452, 14, 4), '#e04855', { a: 0.8 }); P.inkRect(100, 448, 14, 18, { c: INK, w: 0.9 });
    P.wash([[300, 446], [324, 446], [320, 468], [304, 468]], '#e04855', { a: 0.75 }); P.base(R(304, 450, 16, 8)); P.ink([[300, 446], [324, 446], [320, 468], [304, 468], [300, 446]], { c: INK, w: 0.9 });
    // 의자와 주인공 (앉음)
    hero(P, 195, 600, 1.05, { seated: true });
    P.wash(R(160, 540, 70, 70), '#5c6690', { a: 0.85, blooms: 1 }); P.inkRect(160, 540, 70, 70, { c: INK, w: 1.1 });
    P.ink([[195, 610], [195, 660]], { c: INK, w: 2.5, gap: 0 }); P.ink([[165, 672], [195, 660], [225, 672]], { c: INK, w: 2, gap: 0 });
    // 방석과 고양이
    P.wash(E(80, 720, 52, 14, 24), '#e8b96e', { a: 0.85 });
    P.wash(E(82, 702, 34, 16, 24), '#9a97a4', { a: 0.85, edge: 0.5 }); P.wash(E(52, 698, 13, 12, 18), '#9a97a4', { a: 0.85 });
    P.wash([[42, 690], [44, 676], [50, 688]], '#9a97a4', { a: 0.85, amp: 0.3 }); P.wash([[54, 688], [60, 676], [62, 690]], '#9a97a4', { a: 0.85, amp: 0.3 });
    for (let k = 0; k < 4; k++) P.ink([[70 + k * 8, 690], [72 + k * 8, 700]], { c: '#6f6c7c', w: 1.2 });
    P.ink([[44, 698], [49, 698]], { c: INK, w: 1 }); P.ink([[54, 698], [59, 698]], { c: INK, w: 1 });
    P.ink(E(82, 702, 34, 16, 24), { c: INK, w: 0.9, closed: true });
    // 러그
    P.wash([[180, 700], [380, 700], [390, 800], [170, 800]], '#2f7896', { a: 0.6, blooms: 2 }); P.ink([[180, 700], [380, 700], [390, 800], [170, 800], [180, 700]], { c: INK, w: 0.9 });
    P.fadeOut(790, 844);
    const { fg, cg } = prep(canvases, W, H, dpr);
    return function frame(t) {
      cg.clearRect(0, 0, W, H);
      fg.clearRect(0, 0, W, H);
      // 창밖 전철 (창 안에서만)
      fg.save(); fg.beginPath(); fg.rect(wx, wy, ww, wh); fg.clip();
      const tx = ((t * 40) % (ww + 260)) + wx - 220;
      for (let k = 0; k < 4; k++) { fg.fillStyle = '#6258a0'; fg.fillRect(tx + k * 52, wy + 168, 50, 14); fg.fillStyle = '#fdf0b8'; for (let j = 0; j < 5; j++) fg.fillRect(tx + k * 52 + 4 + j * 9, wy + 172, 5, 5); }
      fg.restore();
      // 모니터 차트
      fg.save(); fg.beginPath(); fg.rect(136, 386, 118, 72); fg.clip();
      let v = 440; const vals = [440, 432, 436, 425, 430, 418, 422, 410, 414];
      vals.forEach((nv, i) => { if (i === vals.length - 1) nv = 410 - Math.sin(t * 1.1) * 6; fg.fillStyle = nv < v ? '#e5383b' : '#2f6fe0'; fg.fillRect(144 + i * 11, Math.min(v, nv), 6, Math.max(2, Math.abs(nv - v))); v = nv; });
      fg.restore();
      // 김
      for (let k = 0; k < 3; k++) { const u = (t * 0.35 + k / 3) % 1; fg.globalAlpha = (1 - u) * 0.6; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(107 + Math.sin(u * 6 + k) * 3, 444 - u * 24, 2 + u * 3, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 등불 빛 번짐
      const g = fg.createRadialGradient(86, 410, 2, 86, 410, 70); g.addColorStop(0, 'rgba(255,230,170,0.45)'); g.addColorStop(1, 'rgba(255,230,170,0)');
      fg.fillStyle = g; fg.fillRect(16, 340, 140, 140);
      // 고양이 숨
      fg.globalAlpha = Math.sin(t * 1.1) > 0 ? 0.25 : 0; fg.fillStyle = '#9a97a4'; fg.beginPath(); fg.ellipse(82, 688, 30, 4, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
    };
  }

  // ───────── 회사 ─────────
  function office(canvases, dpr) {
    const W = 390, H = 844;
    const back = new Painter(canvases.back, W, H, dpr, 71);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    back.wash(R(-10, -10, W + 20, 500), null, { a: 0.7, edge: 0, gran: 0.35, blooms: 4, grad: grad([[0, '#4fa3d6'], [1, '#d8edf0']], 0, 0, 0, 480) });
    const P = new Painter(canvases.front, W, H, dpr, 72);
    // 빌딩숲
    for (let k = 0; k < 9; k++) {
      const bx = -10 + k * 46, bh = 220 + (k * 53) % 180, top = 480 - bh;
      P.base(R(bx, top, 40, bh + 10)); P.wash(R(bx, top, 40, bh + 10), k % 2 ? '#c4c0dc' : '#e2ddd2', { a: 0.5, blooms: 1 });
      P.wash(R(bx + 30, top, 10, bh + 10), '#9a96c0', { a: 0.4, edge: 0 });
      for (let y = top + 10; y < 470; y += 16) for (let x = bx + 5; x < bx + 32; x += 9) P.dab(x, y, 2, 3, '#7f9cc2', 0.55);
      P.inkRect(bx, top, 40, bh + 10, { c: SOFT, w: 0.7 });
    }
    // 창틀과 블라인드
    for (let x = 30; x < W; x += 110) { P.wash(R(x, 0, 8, 490), '#8a8494', { a: 0.85 }); P.ink([[x, 0], [x, 490]], { c: INK, w: 1 }); }
    for (let y = 8; y < 190; y += 12) { P.wash(R(-5, y, W + 10, 6), '#f4efe4', { a: 0.95, mode: 'source-over', edge: 0 }); P.ink([[-5, y + 6], [W + 5, y + 6]], { c: SOFT, w: 0.7 }); }
    P.wash(R(-5, 486, W + 10, 16), '#d4cbbf', { a: 0.85 }); P.ink([[-5, 486], [W + 5, 486]], { c: INK, w: 1.1 });
    // 사무실 바닥, 칸막이
    P.wash(R(-5, 502, W + 10, 350), '#8a8aa8', { a: 0.6, blooms: 3 });
    P.wash(R(-5, 500, 46, 240), '#7a86b8', { a: 0.75 }); P.wash(R(349, 500, 46, 240), '#7a86b8', { a: 0.75 });
    P.ink([[41, 500], [41, 740]], { c: INK, w: 1 }); P.ink([[349, 500], [349, 740]], { c: INK, w: 1 });
    P.wash(E(18, 492, 16, 16, 20), '#2c2633', { a: 0.85 }); P.wash(E(372, 490, 15, 15, 20), '#6b4a3a', { a: 0.85 });
    // 책상과 물건
    P.wash(R(34, 600, 322, 14), '#d8cfc0', { a: 0.85 }); P.ink([[34, 600], [356, 600]], { c: INK, w: 1.2 });
    P.wash(R(34, 614, 322, 120), '#b5aba9', { a: 0.55 });
    P.wash(R(140, 494, 110, 78), '#2c2633', { a: 0.9 }); P.base(R(146, 500, 98, 64), '#f4f6f2');
    P.wash(R(146, 500, 98, 8), '#2f8a5a', { a: 0.75 });
    for (let x = 146; x < 244; x += 14) P.ink([[x, 508], [x, 564]], { c: '#c8d4c4', w: 0.6 }); for (let y = 512; y < 564; y += 6) P.ink([[146, y], [244, y]], { c: '#c8d4c4', w: 0.5 });
    P.inkRect(140, 494, 110, 78, { c: INK, w: 1.1 }); P.wash(R(186, 572, 18, 28), '#3a3348', { a: 0.85 });
    for (let k = 0; k < 6; k++) { P.base(R(52 + (k % 2) * 3, 590 - k * 6, 60, 6)); P.ink([[52, 596 - k * 6], [112, 596 - k * 6]], { c: SOFT, w: 0.6 }); }
    P.wash(R(286, 570, 20, 30), '#2c2633', { a: 0.95 }); P.base(R(288, 573, 16, 24), '#1e1a38');                        // 폰
    P.base(R(316, 576, 22, 24)); P.inkRect(316, 576, 22, 24, { c: INK, w: 0.9 });
    for (let k = 0; k < 5; k++) P.ink([[327, 576], [316 + k * 6, 540 + (k % 2) * 8]], { c: '#3f8f5a', w: 2, gap: 0 });
    // 주인공 (앉음, 헤드폰은 목에)
    hero(P, 195, 690, 1.0, { seated: true, phones: false });
    P.ink((() => { const p = []; for (let a = 0; a <= Math.PI * 2; a += 0.2) p.push([195 + Math.cos(a) * 20, 572 + Math.sin(a) * 5]); return p; })(), { c: '#e04855', w: 2, gap: 0 });
    P.wash(R(160, 640, 70, 70), '#2c2633', { a: 0.85 }); P.inkRect(160, 640, 70, 70, { c: INK, w: 1 });
    P.fadeOut(790, 844);
    const { fg, cg } = prep(canvases, W, H, dpr);
    return function frame(t) {
      cg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
      // 구름 (빌딩 뒤 하늘에)
      [[60, 210, 1.5], [260, 150, 1.0]].forEach((c) => {
        const x = ((c[0] + t * c[2] * 6) % (W + 160)) - 80;
        cg.fillStyle = '#ffffff'; [[0, 0, 18], [22, -8, 24], [46, 0, 18]].forEach((b) => { cg.beginPath(); cg.arc(x + b[0], c[1] + b[1], b[2], 0, 7); cg.fill(); });
        cg.strokeStyle = '#c25b3f'; cg.lineWidth = 0.9; cg.beginPath(); cg.arc(x + 22, c[1] - 8, 24, Math.PI * 1.1, Math.PI * 1.9); cg.stroke();
      });
      // 폰 차트
      let v = 590; [590, 586, 588, 582, 584, 578].forEach((nv, i) => { if (i === 5) nv = 578 - Math.sin(t * 1.3) * 3; fg.fillStyle = '#e5383b'; fg.fillRect(290 + i * 2.4, Math.min(v, nv), 1.6, Math.max(1.5, Math.abs(nv - v))); v = nv; });
      // 타자 치는 손
      const k = Math.floor(t * 8) % 2;
      fg.fillStyle = '#f3c6a5'; fg.fillRect(176, 596 - k * 2, 10, 5); fg.fillRect(204, 596 - (1 - k) * 2, 10, 5);
      // 지나가는 부장
      const c = (t % 12) / 12;
      if (c < 0.35) {
        const bx = -120 + (c / 0.35) * 640;
        fg.globalAlpha = 0.92; fg.fillStyle = '#2d3558'; fg.fillRect(bx, 500, 120, 344);
        fg.fillStyle = '#ffffff'; fg.fillRect(bx + 44, 512, 32, 60); fg.fillStyle = '#e04855'; fg.fillRect(bx + 56, 516, 9, 52);
        fg.fillStyle = '#2a2626'; fg.beginPath(); fg.arc(bx + 60, 460, 40, 0, 7); fg.fill(); fg.globalAlpha = 1;
      }
    };
  }

  // ───────── 퇴근길 ─────────
  function rain(canvases, dpr) {
    const W = 390, H = 844;
    const back = new Painter(canvases.back, W, H, dpr, 81);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    back.wash(R(-10, -10, W + 20, 520), null, { a: 0.9, edge: 0, gran: 0.4, blooms: 3, grad: grad([[0, '#1e1a3e'], [1, '#4b3a6e']], 0, 0, 0, 500) });
    const P = new Painter(canvases.front, W, H, dpr, 82);
    // 먼 빌딩
    for (let k = 0; k < 8; k++) { const bx = k * 52 - 10, bh = 120 + (k * 61) % 140; P.wash(R(bx, 420 - bh, 46, bh), '#2a2550', { a: 0.8 }); for (let j = 0; j < 10; j++) P.dab(bx + 6 + (j % 4) * 10, 420 - bh + 12 + Math.floor(j / 4) * 18, 2, 3, '#f9b27c', 0.85); }
    // 편의점 건물
    P.wash(R(92, 240, 228, 480), '#6b3a3a', { a: 0.85, blooms: 2 });
    for (let y = 250; y < 470; y += 50) for (let x = 112; x < 300; x += 52) { const on = (x + y) % 3 === 0; P.wash(R(x, y, 32, 36), on ? '#f6c46a' : '#1e1a38', { a: on ? 0.75 : 0.85 }); P.inkRect(x, y, 32, 36, { c: INK, w: 0.8 }); }
    // 간판
    P.wash(R(92, 476, 228, 38), '#1f8a86', { a: 0.9 });
    P.wash(R(92, 508, 228, 6), '#f0a03c', { a: 0.9 });
    P.text('하루마트', 150, 502, '700 26px Gaegu, cursive', '#ffffff', { mode: 'source-over', align: 'center', a: 1 });
    P.base(R(212, 484, 30, 18), '#fff1a8'); P.text('24', 227, 499, '700 15px "Noto Sans KR", sans-serif', '#1f8a86', { align: 'center' });
    P.text('편의점', 282, 500, '700 16px Gaegu, cursive', '#d4f2ee', { mode: 'source-over', align: 'center', a: 1 });
    P.inkRect(92, 476, 228, 38, { c: INK, w: 1.1 });
    // 가게 안 (밝게: 종이를 남긴다)
    P.base(R(98, 518, 216, 180), '#fffbe8');
    P.wash(R(98, 518, 216, 180), '#f6e8c0', { a: 0.35, edge: 0 });
    for (let s = 0; s < 4; s++) { P.ink([[100, 552 + s * 34], [312, 552 + s * 34]], { c: SOFT, w: 0.7 }); for (let x = 104; x < 310; x += 7) P.dab(x, 540 + s * 34, 2.2, 6, ['#e04855', '#f2c14e', '#5a8fd6', '#5fae6b', '#f08fb0'][(x + s) % 5], 0.65); }
    P.wash(R(240, 640, 60, 58), '#d4cbbf', { a: 0.7 }); P.wash(E(270, 624, 10, 10, 16), '#3a2a22', { a: 0.85 }); P.wash(R(258, 632, 24, 14), '#3f78e0', { a: 0.8 });
    for (const x of [98, 168, 240, 314]) P.ink([[x, 518], [x, 698]], { c: INK, w: 1.2 });
    P.inkRect(98, 518, 216, 180, { c: INK, w: 1.2 });
    // 양옆 건물과 네온
    P.wash(R(-5, 180, 98, 540), '#43202a', { a: 0.85, blooms: 2 });
    for (let y = 210; y < 470; y += 46) for (let x = 10; x < 80; x += 32) { const on = (x * y) % 7 < 3; P.wash(R(x, y, 18, 26), on ? '#f9b27c' : '#151228', { a: 0.85 }); }
    P.wash(R(320, 220, 75, 500), '#544b5c', { a: 0.85 });
    P.wash(R(326, 600, 69, 60), '#f9b27c', { a: 0.85 });
    P.wash(R(76, 400, 24, 92), '#1e1a38', { a: 0.95 });
    // 바닥 (젖은 길, 비친 불빛)
    P.wash(R(-5, 720, W + 10, 130), '#1e1a38', { a: 0.85 });
    P.wash(R(98, 724, 216, 100), null, { a: 0.6, edge: 0, grad: grad([[0, '#f6e8c0'], [1, 'rgba(246,232,192,0)']], 0, 724, 0, 824) });
    for (let k = 0; k < 14; k++) P.ink([[104 + k * 15, 730], [104 + k * 15 + P.rand(-2, 2), 730 + P.rand(20, 70)]], { c: '#f6e8c0', w: 1.5, a: 0.5 });
    // 우산 쓴 주인공
    hero(P, 205, 770, 1.0);
    P.ink([[226, 680], [212, 600]], { c: INK, w: 1.5, gap: 0 });
    P.wash([[140, 610], [205, 572], [270, 610], [250, 606], [230, 612], [205, 606], [180, 612], [160, 606]], '#3a6fc6', { a: 0.9, edge: 0.6 });
    P.ink([[140, 610], [205, 572], [270, 610]], { c: INK, w: 1.1 });
    P.fadeOut(800, 844);
    const { fg, cg } = prep(canvases, W, H, dpr);
    return function frame(t) {
      cg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
      // 네온
      const on = Math.floor(t * 6) % 23 !== 0;
      fg.strokeStyle = on ? '#ff6b9a' : '#5a2f6a'; fg.lineWidth = 2; fg.strokeRect(78, 402, 20, 88);
      fg.fillStyle = on ? '#ffd1e0' : '#5a2f6a'; fg.font = '700 15px Gaegu, cursive'; fg.textAlign = 'center';
      fg.fillText('치', 88, 424); fg.fillText('킨', 88, 450); fg.fillText('호', 88, 476);
      if (on) { const g = fg.createRadialGradient(88, 446, 4, 88, 446, 60); g.addColorStop(0, 'rgba(255,107,154,0.3)'); g.addColorStop(1, 'rgba(255,107,154,0)'); fg.fillStyle = g; fg.fillRect(28, 386, 120, 120); }
      // 택시
      const c = Math.min(1, (t % 16) / 3.2);
      if (c < 1) { const x = -200 + c * 800; fg.fillStyle = '#f2a516'; fg.fillRect(x, 760, 190, 44); fg.fillRect(x + 40, 732, 110, 30); fg.fillStyle = '#22304a'; fg.fillRect(x + 48, 738, 94, 20); fg.fillStyle = '#151228'; fg.beginPath(); fg.arc(x + 40, 806, 14, 0, 7); fg.arc(x + 150, 806, 14, 0, 7); fg.fill(); fg.fillStyle = '#fff3c4'; fg.fillRect(x + 184, 772, 6, 8); }
      // 비
      fg.strokeStyle = 'rgba(200,210,255,0.55)'; fg.lineWidth = 1;
      for (let i = 0; i < 160; i++) { const h = (i * 9301 + 49297) % 233280 / 233280; const x = h * (W + 40) - 20, y = ((h * 900 + t * 520) % 900) - 40; fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x - 2, y + 14); fg.stroke(); }
      for (let i = 0; i < 20; i++) { const h = ((i + Math.floor(t * 12)) * 7919 % 1000) / 1000; fg.fillStyle = 'rgba(220,225,255,0.7)'; fg.fillRect(h * W, 726 + ((i * 37) % 90), 2, 1); }
    };
  }

  // ───────── 이벤트: 열애설 (358×240) ─────────
  function cafe(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 91);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 92);
    // 바깥 밤 (테두리)
    P.wash(R(-5, -5, W + 10, H + 10), '#2a2550', { a: 0.85, blooms: 2 });
    // 가게 안 (등불 쪽을 밝게)
    P.base(R(30, 26, 298, 170));
    P.wash(R(30, 26, 298, 170), null, { a: 0.7, edge: 0, blooms: 3, grad: radial(180, 70, 10, 200, 'rgba(250,220,150,0.5)', '#b06a3a') });
    P.wash(R(30, 150, 298, 46), '#7a3a2a', { a: 0.6 });
    P.wash(R(46, 74, 60, 4), '#5f2f30', { a: 0.85 }); ['#ece5d6', '#58a8bd', '#e04855', '#fcd58e'].forEach((c, k) => P.wash(R(50 + k * 13, 62, 9, 12), c, { a: 0.8 }));
    P.wash(R(258, 56, 52, 38), '#1d4a4c', { a: 0.85 }); P.ink([[266, 66], [300, 66]], { c: '#79b06a', w: 1 }); P.ink([[266, 76], [292, 76]], { c: '#79b06a', w: 1 });
    // 등
    P.ink([[180, 26], [180, 50]], { c: INK, w: 1 }); P.wash([[166, 62], [172, 50], [188, 50], [194, 62]], '#2a1622', { a: 0.9 });
    // 탁자, 잔
    P.wash(E(180, 150, 70, 8, 24), '#7d4335', { a: 0.9 }); P.ink(E(180, 150, 70, 8, 24), { c: INK, w: 0.9, closed: true });
    P.base(R(150, 132, 14, 16)); P.inkRect(150, 132, 14, 16, { c: INK, w: 0.8 }); P.base(R(198, 126, 12, 22)); P.wash(R(198, 134, 12, 14), '#9c5a3c', { a: 0.7 }); P.inkRect(198, 126, 12, 22, { c: INK, w: 0.8 });
    // 모자와 마스크를 쓴 사람 (왼쪽, 오른쪽을 본다)
    P.wash([[96, 196], [100, 120], [140, 112], [156, 132], [150, 196]], '#393268', { a: 0.9 }); P.ink([[96, 196], [100, 120], [140, 112], [156, 132], [150, 196]], { c: INK, w: 1 });
    P.base(E(130, 92, 20, 22, 24), '#f5d3b8'); P.ink(E(130, 92, 20, 22, 24), { c: INK, w: 1, closed: true });
    P.wash([[108, 82], [112, 64], [140, 62], [152, 78], [166, 82], [150, 86], [110, 88]], '#1c1826', { a: 0.95 });
    P.base([[126, 96], [150, 94], [150, 110], [130, 112]], '#f4f1ea'); P.ink([[126, 96], [150, 94], [150, 110], [130, 112], [126, 96]], { c: INK, w: 0.8 });
    // 머리가 긴 사람 (오른쪽, 왼쪽을 본다)
    P.wash([[212, 196], [214, 126], [236, 112], [262, 120], [266, 196]], '#de6f84', { a: 0.85 }); P.ink([[212, 196], [214, 126], [236, 112], [262, 120], [266, 196]], { c: INK, w: 1 });
    P.wash([[232, 70], [260, 66], [272, 90], [270, 132], [250, 136], [244, 98]], '#7d4335', { a: 0.9 });
    P.base(E(234, 92, 19, 22, 24), '#f5d3b8'); P.ink(E(234, 92, 19, 22, 24), { c: INK, w: 1, closed: true });
    P.wash([[218, 76], [234, 66], [254, 72], [252, 84], [222, 84]], '#7d4335', { a: 0.9 });
    P.dab(222, 98, 3.5, 2, '#f28f80', 0.6);
    // 몰래 찍는 사람 (앞쪽 오른쪽 구석)
    P.wash(E(330, 250, 70, 50, 24), '#151228', { a: 0.95 }); P.wash(E(320, 200, 26, 26, 24), '#151228', { a: 0.95 });
    P.ink(E(320, 200, 26, 26, 24).filter((q) => q[0] < 330 && q[1] < 210), { c: '#d39858', w: 1.4 });
    P.wash(R(276, 196, 30, 20), '#2a2233', { a: 0.95 }); P.wash(E(276, 206, 9, 9, 16), '#0d0b1a', { a: 0.95 });
    // 창틀과 차양
    P.inkRect(30, 26, 298, 170, { c: INK, w: 1.6 });
    for (let k = 0; k < 14; k++) P.wash(R(20 + k * 23, 4, 23, 18), k % 2 ? '#d4cbbf' : '#c0352e', { a: 0.85, edge: 0.4 });
    P.wash(R(26, 194, 306, 8), '#5f2f30', { a: 0.9 });
    const { fg, cg } = prep(canvases, W, H, dpr);
    return function frame(t) {
      cg.clearRect(0, 0, W, H); fg.clearRect(0, 0, W, H);
      const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
      const pop = (s) => (tf < s ? 0 : tf < s + 0.08 ? 1 : tf < s + 0.38 ? ((s + 0.38 - tf) / 0.3) * 0.5 : 0);
      const f = Math.max(pop(0), pop(0.62)), startled = tf < 1.6;
      // 얼굴 (펜 선)
      fg.strokeStyle = INK; fg.fillStyle = INK; fg.lineWidth = 1.4; fg.lineCap = 'round';
      if (startled) { fg.beginPath(); fg.arc(141, 88, 2.2, 0, 7); fg.fill(); }
      else { fg.beginPath(); fg.moveTo(137, 88); fg.lineTo(145, 88); fg.stroke(); }
      if (startled) { fg.beginPath(); fg.arc(224, 90, 2.4, 0, 7); fg.fill(); fg.fillStyle = '#b02f45'; fg.beginPath(); fg.ellipse(222, 104, 3, 4, 0, 0, 7); fg.fill(); }
      else { fg.beginPath(); fg.arc(224, 92, 3.5, Math.PI * 1.15, Math.PI * 1.85); fg.stroke(); fg.strokeStyle = '#b02f45'; fg.beginPath(); fg.arc(222, 101, 4, Math.PI * 0.15, Math.PI * 0.85); fg.stroke(); }
      // 김
      for (let k = 0; k < 3; k++) { const u = (t * 0.32 + k / 3) % 1; fg.globalAlpha = (1 - u) * 0.6; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(157 + Math.sin(u * 6 + k) * 2, 128 - u * 20, 1.6 + u * 2, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 플래시
      if (f > 0) {
        const g = fg.createRadialGradient(290, 190, 2, 290, 190, 40 + f * 200); g.addColorStop(0, 'rgba(255,255,240,' + f + ')'); g.addColorStop(1, 'rgba(255,255,240,0)');
        fg.fillStyle = g; fg.fillRect(0, 0, W, H);
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(290, 190, 6 + f * 8, 0, 7); fg.fill();
      }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.room = { w: 390, h: 844, setup: room };
  root.WCScenes.office = { w: 390, h: 844, setup: office };
  root.WCScenes.rain = { w: 390, h: 844, setup: rain };
  root.WCScenes.cafe = { w: 358, h: 240, setup: cafe };
})(typeof globalThis !== 'undefined' ? globalThis : this);
