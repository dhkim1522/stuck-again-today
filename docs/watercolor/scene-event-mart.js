// 이벤트 한 컷: 밀가루·설탕값 급등 (전용 그림, cost-spike). 수채화 펜 담채판, 358×240.
//   priceTagSwap: 마트 라면 진열대 앞. 초록 조끼의 직원 손이 라벨기로 새 가격표를 옛 가격표 위에 붙이고 있다(1,250 → 1,650).
//   선반 가장자리마다 가격표, 맨 위 선반은 과자, 맨 아래는 밀가루 포대. 왼쪽 아래 손님 카트에는 라면 묶음이 미리 가득.
// 읽혀야 하는 것: ① 옛값 위에 붙는 새 가격표(값이 오른다) ② 선반에 붙은 "가격 인상 안내" ③ 라면·과자·밀가루.
// 구도 (ART_RULES.md "물건 사건"): 진열대가 화면을 채우고, 가격표와 손이 가운데 가장 크다. 상표 자리는 흐린 띠와 일반 낱말.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function priceTagSwap(canvases, dpr) {
    const W = 358, H = 240, seed = 761;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);

    // ── 마트 안: 흰 형광등 아래 진열대 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.7, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e8e6dc'); g.addColorStop(0.5, '#d8d4c8'); g.addColorStop(1, '#b8b0a4'); return g; } });
    // 선반 세 단 (앞면 띠 = 가격표 자리)
    const SH = [58, 128, 196];   // 각 선반의 윗면 y
    const shelfBack = '#c8c0b0';
    P.wash(R(4, 4, 350, H - 8), shelfBack, { a: 0.25, amp: 1, edge: 0, gran: 0.1 });
    for (const y of SH) { P.wash(R(4, y - 48, 350, 48), '#b8b0a0', { a: 0.2, amp: 0.8, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, y - 48, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#6a6058'); return g; } }); }

    // 물건들
    function ramen(x, y, w, h, c1, c2, k) {   // 봉지라면: 윗부분 색, 아랫부분 색, 가운데 흐린 상표 띠와 작은 "라면"
      const bag = smooth([[x, y + h], [x + 1, y + 2], [x + 3, y], [x + w - 3, y], [x + w - 1, y + 2], [x + w, y + h]], true, 2);
      P.base(bag, c1, 0.4); P.wash(bag, c2, { a: 0.45, amp: 0.5, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(x, y, x, y + h); g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c1); return g; } }); line(bag, { w: 0.8, closed: true });
      line([[x + 2, y + 4], [x + w - 2, y + 4]], { w: 0.6, a: 0.5 });
      P.base(R(x + 4, y + h * 0.28, w - 8, 5), '#f6f2e8', 0.2); P.wash(R(x + 5, y + h * 0.28 + 1, w - 10, 3), '#8a8090', { a: 0.4, amp: 0.3, edge: 0 });
      P.text('라면', x + w / 2, y + h * 0.66, NOTO(700, k ? 6.5 : 6), '#fff8e8', { mode: 'source-over', a: 0.95, align: 'center' });
      P.dab(x + w / 2, y + h * 0.82, w * 0.22, 3, '#f4e4b0', 0.6);   // 면 사리 그림
    }
    // 맨 위: 과자 봉지
    const SNACK = [['#f0b040', '#e07a20'], ['#5aa8e0', '#2a68b0'], ['#e86a8a', '#b83060'], ['#8ac860', '#3a8a40'], ['#f0d060', '#d8a020'], ['#c080e0', '#7a40a8'], ['#f09a60', '#c85a20'], ['#70c8c0', '#2a8a88'], ['#f0b040', '#e07a20'], ['#5aa8e0', '#2a68b0']];
    for (let i = 0; i < 10; i++) { const x = 10 + i * 35, w = 30, y = SH[0] - 40, h = 40; const bag = smooth([[x, y + h], [x + 2, y + 3], [x + 5, y], [x + w - 5, y], [x + w - 2, y + 3], [x + w, y + h]], true, 2); P.base(bag, SNACK[i][0], 0.5); P.wash(bag, SNACK[i][1], { a: 0.4, amp: 0.6, edge: 0.3 }); line(bag, { w: 0.8, closed: true }); P.base(R(x + 5, y + 12, w - 10, 4), '#f6f2e8', 0.2); P.wash(R(x + 6, y + 13, w - 12, 2.5), '#8a8090', { a: 0.4, amp: 0.3, edge: 0 }); P.text('과자', x + w / 2, y + 30, NOTO(700, 6), '#fff8e8', { mode: 'source-over', a: 0.95, align: 'center' }); P.dab(x + w / 2, y + 22, 6, 3, '#fff0c0', 0.5); }
    // 가운데: 라면 (주인공 줄). 가격표 자리를 위해 가운데에서 끊지 않고 쭉
    const RAM = [['#e84a3a', '#a82a20'], ['#f0a030', '#c86a10'], ['#3a7ad0', '#1a4a98'], ['#e84a3a', '#a82a20'], ['#2a9a60', '#106a40'], ['#f0a030', '#c86a10'], ['#e84a3a', '#a82a20'], ['#8a4ab0', '#5a2a80'], ['#3a7ad0', '#1a4a98'], ['#e84a3a', '#a82a20']];
    for (let i = 0; i < 10; i++) ramen(8 + i * 35, SH[1] - 46, 32, 46, RAM[i][0], RAM[i][1], i === 4 || i === 5);
    // 맨 아래: 밀가루·설탕 포대
    for (let i = 0; i < 6; i++) { const x = 10 + i * 58, y = SH[2] - 44, w = 52, h = 44; const sugar = i % 3 === 2; const bag = smooth([[x, y + h], [x + 2, y + 6], [x + 6, y], [x + w - 6, y], [x + w - 2, y + 6], [x + w, y + h]], true, 3); P.base(bag, sugar ? '#f8f4ec' : '#f4ecd8', 0.5); P.wash(bag, sugar ? '#dfe4ec' : '#e4d4b4', { a: 0.4, amp: 0.8, edge: 0.3, gran: 0.1 }); line(bag, { w: 0.9, closed: true }); line([[x + 4, y + 8], [x + w - 4, y + 8]], { w: 0.6, a: 0.5 }); P.text(sugar ? '설탕' : '밀가루', x + w / 2, y + 26, NOTO(700, 8), sugar ? '#3a5a9a' : '#9a4a2a', { mode: 'source-over', a: 1, align: 'center' }); P.text(sugar ? '1kg' : '1kg', x + w / 2, y + 37, NOTO(500, 6), '#4a4a5a', { mode: 'source-over', a: 0.8, align: 'center' }); P.dab(x + w / 2 - 14, y + 16, 4, 2.5, sugar ? '#b8c8e0' : '#e0b070', 0.5); }
    // 선반 판과 앞면 띠, 작은 가격표들 (주인공 가격표는 따로 크게)
    function tag(x, y, w, h, price, old, red) {
      P.base(R(x, y, w, h), '#fffdf6', 0.3); line(R(x, y, w, h), { w: 0.7, closed: true, a: 0.7 });
      P.text(price, x + w - 3, y + h - 3, NOTO(700, h * 0.5), red ? '#c8242c' : '#1a1a2c', { mode: 'source-over', a: 1, align: 'right' });
      if (old) { P.text(old, x + 3, y + h - 3, NOTO(500, h * 0.36), '#6a6a7a', { mode: 'source-over', a: 0.8 }); line([[x + 3, y + h - 5.5], [x + 3 + old.length * h * 0.21, y + h - 6.5]], { w: 0.8, c: '#c8242c', gap: 0 }); }
    }
    for (const y of SH) { fill(R(4, y, 350, 10), '#8a8a94', { a: 0.9 }); line([[4, y], [354, y]], { w: 1 }); line([[4, y + 10], [354, y + 10]], { w: 0.8 }); P.wash(R(4, y + 10, 350, 4), '#4a4a54', { a: 0.4, amp: 0.4, edge: 0 }); }
    for (let i = 0; i < 10; i++) if (i < 3 || i > 6) tag(10 + i * 35, SH[0] + 1, 30, 8, ['1,800', '2,100', '1,500', '', '', '', '', '2,400', '1,900', '1,700'][i], null, i === 1 || i === 7);
    for (let i = 0; i < 10; i++) if (i < 3 || i > 6) tag(8 + i * 35, SH[1] + 1, 32, 8, ['1,350', '1,650', '1,450', '', '', '', '', '1,980', '1,650', '1,350'][i], null, i === 0 || i === 7);
    for (let i = 0; i < 6; i++) tag(10 + i * 58, SH[2] + 1, 52, 8, ['3,900', '4,400', '2,980', '3,900', '4,400', '2,980'][i], ['2,900', '3,200', '1,980', '2,900', '3,200', '1,980'][i], true);
    // 안내문: 선반 위쪽 과자 줄 사이에 붙은 종이
    { const x = 116, y = 10, w = 90, h = 38; P.wash(R(x + 2, y + 3, w, h), '#2a2436', { a: 0.25, amp: 1, edge: 0 }); P.base(R(x, y, w, h), '#fffdf4', 0.5); line(R(x, y, w, h), { w: 1, closed: true });
      P.text('가격 인상 안내', x + w / 2, y + 13, NOTO(700, 8.5), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
      P.text('밀가루·설탕 등 원재료 값이 올라', x + w / 2, y + 24, NOTO(500, 5.2), '#3a3a4a', { mode: 'source-over', a: 0.9, align: 'center' });
      P.text('부득이하게 가격을 조정합니다', x + w / 2, y + 32, NOTO(500, 5.2), '#3a3a4a', { mode: 'source-over', a: 0.9, align: 'center' });
      P.base(R(x + w / 2 - 6, y - 3, 12, 5), '#e8e0c0', 0.2); }   // 테이프

    // ── 주인공: 가운데 큰 가격표. 옛값 1,250 위에 새 가격표 1,650을 붙이는 손 ──
    const TX = 118, TY = SH[1] - 6, TW = 120, TH = 30;
    P.wash(R(TX + 3, TY + 4, TW, TH), '#2a2436', { a: 0.3, amp: 1, edge: 0 });
    P.base(R(TX, TY, TW, TH), '#fffdf6', 0.5); line(R(TX, TY, TW, TH), { w: 1.1, closed: true });
    P.text('봉지라면 120g', TX + 6, TY + 10, NOTO(500, 6.5), '#4a4a5a', { mode: 'source-over', a: 0.9 });
    P.text('1,250', TX + 6, TY + 26, NOTO(700, 15), '#6a6a7a', { mode: 'source-over', a: 0.9 });
    line([[TX + 4, TY + 20], [TX + 50, TY + 18]], { w: 1.6, c: '#c8242c', gap: 0 });
    // 새 가격표 (살짝 기울어 반쯤 붙었다)
    P.ctx.save(); P.ctx.translate(TX + 86, TY + 14); P.ctx.rotate(0.06);
    P.wash(R(-28, -10, 60, 24), '#2a2436', { a: 0.25, amp: 0.8, edge: 0 });
    P.base(R(-30, -12, 60, 24), '#fff6a0', 0.5); line(R(-30, -12, 60, 24), { w: 1, closed: true });
    P.text('1,650', 0, 8, NOTO(700, 17), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('원', 27, 8, NOTO(700, 7), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    P.ctx.restore();
    // 직원의 손 (오른쪽에서 들어옴): 엄지로 새 가격표를 누른다, 초록 조끼 소매와 라벨기
    { const hx = 262, hy = 112;
      const sleeve = smooth([[hx + 20, hy + 30], [hx + 40, hy - 10], [hx + 100, hy - 30], [hx + 100, hy + 60], [hx + 44, hy + 60]], true, 4);
      fill(sleeve, '#3a9a5a', { a: 0.95 }); line(sleeve, { w: 1, closed: true });
      P.wash(smooth([[hx + 24, hy + 30], [hx + 44, hy - 6], [hx + 52, hy + 2], [hx + 36, hy + 36]], true, 2), '#f4f0e8', { a: 0.9, amp: 0.4, edge: 0.3 }); line(smooth([[hx + 24, hy + 30], [hx + 44, hy - 6]], false, 2), { w: 0.8 });   // 셔츠 소맷단
      const SK = '#f2c6a2', SKD = '#d49878';
      const hand = smooth([[hx - 36, hy + 6], [hx - 20, hy - 8], [hx + 10, hy - 12], [hx + 34, hy - 2], [hx + 38, hy + 24], [hx + 16, hy + 36], [hx - 14, hy + 34], [hx - 34, hy + 22]], true, 4);
      P.base(hand, SK, 0.5); P.wash(hand, SKD, { a: 0.35, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(hx - 36, 0, hx + 38, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(hand, { w: 1, closed: true });
      const thumb = smooth([[hx - 30, hy + 8], [hx - 50, hy + 2], [hx - 58, hy + 8], [hx - 52, hy + 16], [hx - 32, hy + 20]], true, 3);
      P.base(thumb, SK, 0.5); P.wash(thumb, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(thumb, { w: 1, closed: true }); line([[hx - 56, hy + 6], [hx - 52, hy + 13]], { w: 0.7, a: 0.6 });
      for (let k = 0; k < 3; k++) line(smooth([[hx - 20 + k * 14, hy - 8 + k * -1], [hx - 12 + k * 14, hy + 10]], false, 2), { w: 0.6, a: 0.45 });   // 손가락 사이
      // 라벨기 (손 위쪽에 쥔 손잡이가 삐죽)
      const gun = smooth([[hx - 6, hy - 10], [hx + 4, hy - 34], [hx + 28, hy - 36], [hx + 30, hy - 20], [hx + 16, hy - 12]], true, 3);
      fill(gun, '#e05a30', { a: 0.95 }); line(gun, { w: 1, closed: true }); fill(R(hx + 6, hy - 44, 16, 10), '#3a3a44', { a: 0.95 }); line(R(hx + 6, hy - 44, 16, 10), { w: 0.8, closed: true });
      P.base(R(hx + 9, hy - 42, 10, 5), '#fff6a0', 0.1);
    }
    // ── 왼쪽 아래: 손님 카트 손잡이와 라면 묶음 ──
    { const kx = 10, ky = 206;
      fill(R(kx, ky, 100, 6), '#c8c8d0', { a: 0.9 }); line(R(kx, ky, 100, 6), { w: 0.9, closed: true });
      fill(R(kx + 4, ky - 10, 92, 10), '#d83a3a', { a: 0.95 }); line(R(kx + 4, ky - 10, 92, 10), { w: 0.8, closed: true });
      for (const x of [kx + 10, kx + 90]) line([[x, ky + 6], [x - 4, H]], { w: 1.4, c: '#8a8a94' });
      for (let k = 0; k < 4; k++) line([[kx + 14 + k * 24, ky + 8], [kx + 10 + k * 24, H]], { w: 0.7, c: '#8a8a94', a: 0.6 });
      for (let k = 0; k < 3; k++) { const x = kx + 16 + k * 26, y = ky + 12; fill(R(x, y, 24, 20), ['#e84a3a', '#f0a030', '#3a7ad0'][k], { a: 0.9 }); line(R(x, y, 24, 20), { w: 0.8, closed: true }); P.text('5입', x + 12, y + 14, NOTO(700, 6), '#fff8e8', { mode: 'source-over', a: 0.9, align: 'center' }); }
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 형광등 반사가 선반 위를 스친다
      { const x = ((t * 18) % 420) - 40; fg.globalAlpha = 0.1; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.moveTo(x, 4); fg.lineTo(x + 24, 4); fg.lineTo(x - 10, H - 4); fg.lineTo(x - 34, H - 4); fg.fill(); fg.globalAlpha = 1; }
      // 엄지가 새 가격표를 문지른다 (옆으로 쓸기)
      { const d = Math.sin(t * 2.2) * 4; fg.globalAlpha = 0.16; fg.fillStyle = '#ffffff'; fg.fillRect(206 + d, 114, 16, 10); fg.globalAlpha = 1; }
      // 라벨기 창의 다음 숫자가 깜빡인다
      if (Math.floor(t * 1.5) & 1) { fg.font = NOTO(700, 4.5); fg.fillStyle = '#1a1a2c'; fg.textAlign = 'center'; fg.fillText('1650', 262 + 14, 112 - 38); }
      // 새 가격표 귀퉁이가 아직 들떠 있다 (반짝)
      { const a = 0.3 + 0.3 * Math.sin(t * 3); fg.globalAlpha = a; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.2; fg.beginPath(); fg.moveTo(174, 118); fg.lineTo(178, 112); fg.stroke(); fg.globalAlpha = 1; }
      // 카트가 조금 흔들린다 (손님이 더 담는다)
      { const d = Math.max(0, Math.sin(t * 1.1)) * 1.5; fg.globalAlpha = 0.2; fg.fillStyle = '#ffffff'; fg.fillRect(14, 196 + d, 92, 2); fg.globalAlpha = 1; }
      // 가격표 종이의 빛
      for (let i = 0; i < 3; i++) { fg.globalAlpha = 0.25 + 0.2 * Math.sin(t * 1.4 + i * 2); fg.fillStyle = '#ffffff'; fg.fillRect(124 + i * 30, 126, 14, 1.2); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.priceTagSwap = { w: 358, h: 240, setup: priceTagSwap };
})(typeof globalThis !== 'undefined' ? globalThis : this);
