// 이벤트 한 컷: 배달앱 수수료 인상 (전용 그림, fee-hike). 수채화 펜 담채판, 358×240.
//   shopNote: 저녁 골목, 분식집 유리문 안쪽에 사장님이 손글씨 쪽지를 붙이고 있다. "다른 앱으로 주문해 주세요". 옆 가게 유리에도 같은 쪽지.
// 읽혀야 하는 것: ① 유리문 한가운데의 손글씨 쪽지(글의 "다른 앱으로 주문하세요") ② 테이프를 누르는 사장님의 손 ③ 옆 가게들에도 붙은 같은 쪽지("가게마다").
// 구도 (ART_RULES.md "물건 사건", "틀 안의 틀"): 유리문이 틀, 쪽지가 화면 높이의 절반. 안은 따뜻한 가게 불빛, 밖은 푸른 저녁. 앱 이름·회사 이름은 없다.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function shopNote(canvases, dpr) {
    const W = 358, H = 240, seed = 661;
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
    // ── 저녁 골목의 가게 앞: 푸른 바탕, 가운데 유리문은 환하다 ──
    const blob = smooth([[8, 10], [100, 5], [220, 9], [340, 5], [353, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.88, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a2e5a'); g.addColorStop(0.6, '#3a3a66'); g.addColorStop(1, '#1e1c38'); return g; } });
    // 옆 가게 둘 (왼쪽·오른쪽 가장자리): 어두운 유리와 작은 쪽지
    function sideShop(x0, w, lit) {
      P.base(R(x0, 14, w, 200), lit ? '#6a5a4a' : '#2e3050', 0.4); P.wash(R(x0, 14, w, 200), lit ? '#8a6a40' : '#1c1e3a', { a: 0.5, amp: 1, gran: 0.06 }); line(R(x0, 14, w, 200), { w: 1.2, closed: true, c: '#14142a' });
      const nx = x0 + w / 2 - 15, ny = 78;
      P.base(R(nx, ny, 30, 40), '#fbf6e4', 0.4); line(R(nx, ny, 30, 40), { w: 0.7, closed: true, a: 0.8 });
      for (let k = 0; k < 4; k++) line([[nx + 4, ny + 9 + k * 8], [nx + 26 - (k === 3 ? 10 : 0), ny + 9 + k * 8]], { c: '#3a3a5a', w: 1.1, gap: 0.1, a: 0.7 });
      P.base(R(nx + 10, ny - 3, 10, 5), '#f2dc8a', 0.2);
    }
    sideShop(2, 56, false); sideShop(300, 56, true);
    P.wash(R(2, 214, 354, 26), '#1a1a30', { a: 0.5, amp: 1, gran: 0.05 });   // 보도
    // 유리문: 틀, 안쪽은 따뜻한 가게 안 (카운터, 떡볶이 판, 메뉴판, 전등)
    const gx = 70, gy = 6, gw = 218, gh = 212;
    P.base(R(gx - 6, gy - 4, gw + 12, gh + 8), '#1c1a2c', 0.4);
    P.base(R(gx, gy, gw, gh), '#f4e2c0', 0.3);
    P.wash(R(gx, gy, gw, gh), '#f0c890', { a: 0.5, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, '#f8e2b0'); g.addColorStop(0.5, '#e8b878'); g.addColorStop(1, '#a86a3c'); return g; } });
    P.wash(El(gx + 110, gy + 30, 60, 26, 18), '#fff4d0', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 전등 빛
    P.base(El(gx + 110, gy + 12, 14, 6, 14), '#f2c230', 0.3); line([[gx + 110, gy - 4], [gx + 110, gy + 8]], { w: 0.8 });
    // 안쪽 메뉴판 (뒷벽 위): 글자는 흐리게
    P.base(R(gx + 20, gy + 26, 70, 30), '#fbfaf4', 0.3); line(R(gx + 20, gy + 26, 70, 30), { w: 0.7, closed: true, a: 0.7 });
    [['떡볶이', '4,000'], ['김밥', '3,500'], ['순대', '4,500']].forEach(([n, p], i) => { P.text(n, gx + 24, gy + 36 + i * 9, NOTO(700, 6), '#3a3a4a', { mode: 'source-over', a: 0.7 }); P.text(p, gx + 86, gy + 36 + i * 9, NOTO(500, 6), '#3a3a4a', { mode: 'source-over', a: 0.6, align: 'right' }); });
    // 카운터와 떡볶이 판 (김은 frame이 올린다)
    fill(R(gx + 10, gy + 140, gw - 20, 12), '#c49058', { a: 0.9 }); line([[gx + 10, gy + 140], [gx + gw - 10, gy + 140]], { w: 0.9 });
    P.wash(R(gx + 10, gy + 152, gw - 20, gh - 152), '#7a4e2a', { a: 0.5, amp: 1 });
    const PAN = [gx + 34, gy + 136];
    const pan = El(PAN[0], PAN[1], 34, 10, 20); fill(pan, '#3a3238', { a: 0.95 }); line(pan, { w: 0.9, closed: true }); fill(El(PAN[0], PAN[1], 29, 7, 18), '#d8402c', { a: 0.95 }); P.wash(El(PAN[0], PAN[1] - 1, 18, 4, 12), '#f88a6a', { a: 0.5, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    // ── 사장님: 유리 안쪽에서 쪽지를 붙인다. 머릿수건, 앞치마. 얼굴은 쪽지 위로 보이고 팔이 쪽지 모서리로 ──
    const sx = gx + 150, sy = 28;
    const body = smooth([[sx - 44, gy + 142], [sx - 40, 72], [sx - 30, 56], [sx - 12, 50], [sx + 12, 50], [sx + 30, 56], [sx + 40, 72], [sx + 44, gy + 142]], false, 5);
    fill(body, '#6a5a8a', { a: 0.95 }); line(body, { w: 1 });
    const apron = smooth([[sx - 26, 64], [sx + 26, 64], [sx + 30, gy + 142], [sx - 30, gy + 142]], true, 2); fill(apron, '#e8e2d2', { a: 0.95 }); line(apron, { w: 0.9, closed: true });
    P.base(El(sx, 46, 8, 9, 12), '#f2c4a0', 0.3);
    const headS = El(sx, sy, 20, 22, 22); P.base(headS, '#f6cfae', 0.6); P.wash(El(sx - 8, sy + 6, 10, 14, 12), '#e0a888', { a: 0.3, amp: 0.8, edge: 0.2 }); line(headS, { w: 1, closed: true });
    const scarf = smooth([[sx - 22, sy - 2], [sx - 20, sy - 18], [sx - 8, sy - 26], [sx + 10, sy - 26], [sx + 22, sy - 16], [sx + 22, sy - 2], [sx + 10, sy - 8], [sx - 10, sy - 8]], true, 3); fill(scarf, '#d85a6a', { a: 0.95 }); line(scarf, { w: 0.9, closed: true });
    for (const s of [-1, 1]) { line([[sx + s * 12, sy - 4], [sx + s * 4, sy - 4]], { w: 1.4, gap: 0 }); P.ink([[sx + s * 8, sy + 1], [sx + s * 7, sy + 1]], { w: 2, gap: 0 }); }
    line(smooth([[sx - 5, sy + 10], [sx, sy + 12], [sx + 5, sy + 10]], false, 4), { w: 1, gap: 0 });
    const armS = smooth([[sx + 26, 60], [sx + 40, 50], [sx + 56, 46], [sx + 62, 56], [sx + 46, 64], [sx + 30, 74]], true, 3); fill(armS, '#6a5a8a', { a: 0.95 }); line(armS, { w: 0.9, closed: true });
    // ── 쪽지: 유리 안쪽에 붙인 손글씨 종이. 살짝 기울었다. 글자는 손글씨 ──
    const nx = 112, ny = 46, nw = 134, nh = 118;
    P.ctx.save(); P.ctx.translate(nx + nw / 2, ny + nh / 2); P.ctx.rotate(-0.035); P.ctx.translate(-(nx + nw / 2), -(ny + nh / 2));
    P.wash(R(nx + 3, ny + 4, nw, nh), '#4a3a2a', { a: 0.3, amp: 1, edge: 0 });
    P.base(R(nx, ny, nw, nh), '#fdfaf0', 0.6); P.wash(R(nx, ny, nw, nh), '#f4ecd6', { a: 0.25, amp: 1, gran: 0.1 }); line(R(nx, ny, nw, nh), { w: 0.9, closed: true });
    P.text('다른 앱으로', nx + nw / 2, ny + 30, GAEGU(700, 19), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('주문해 주세요!', nx + nw / 2, ny + 54, GAEGU(700, 19), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
    line([[nx + 18, ny + 60], [nx + nw - 18, ny + 61]], { c: '#c8242c', w: 1.6, gap: 0.05, a: 0.9, wob: 0.8 });
    P.text('수수료가 또 올랐어요 ㅠㅠ', nx + nw / 2, ny + 78, GAEGU(700, 11), '#3a3a4a', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('전화 주문은 2천 원 할인', nx + nw / 2, ny + 94, GAEGU(700, 11), '#c8242c', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('- 사장 올림', nx + nw - 12, ny + 110, GAEGU(700, 10), '#3a3a4a', { mode: 'source-over', a: 0.9, align: 'right' });
    // 테이프 네 귀퉁이 (오른쪽 위는 손이 누르는 중)
    for (const [tx, ty] of [[nx - 6, ny - 3], [nx - 6, ny + nh - 7], [nx + nw - 12, ny + nh - 7]]) { P.base(R(tx, ty, 18, 9), '#f2dc8a', 0.2); P.wash(R(tx, ty, 18, 9), '#e8c860', { a: 0.3, amp: 0.4, edge: 0 }); }
    P.ctx.restore();
    // 손: 유리 안쪽에서 오른쪽 위 귀퉁이의 테이프를 누른다 (손가락 둘을 편 채)
    const hx = nx + nw - 6, hy = ny + 2;
    P.base(R(hx - 14, hy - 4, 18, 9), '#f2dc8a', 0.2);
    const hand = smooth([[hx - 4, hy + 2], [hx + 6, hy - 6], [hx + 20, hy - 10], [hx + 30, hy], [hx + 26, hy + 16], [hx + 12, hy + 20], [hx, hy + 12]], true, 3);
    P.base(hand, '#f2c4a0', 0.5); P.wash(hand, '#d89a78', { a: 0.3, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(hx, hy, hx + 30, hy + 20); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c88a6a'); return g; } }); line(hand, { w: 1, closed: true });
    const fingers = [smooth([[hx - 2, hy + 4], [hx - 14, hy + 2], [hx - 16, hy + 7], [hx - 4, hy + 10]], true, 2), smooth([[hx, hy + 10], [hx - 12, hy + 10], [hx - 13, hy + 15], [hx - 2, hy + 16]], true, 2)];
    for (const f of fingers) { P.base(f, '#f2c4a0', 0.4); line(f, { w: 0.9, closed: true }); }
    // 유리: 비낀 빛과 바깥의 비친 모습 (가로등)
    P.wash([[gx + 20, gy], [gx + 50, gy], [gx - 10, gy + gh], [gx - 40, gy + gh]], '#ffffff', { a: 0.12, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.wash([[gx + 170, gy], [gx + 190, gy], [gx + 120, gy + gh], [gx + 100, gy + gh]], '#ffffff', { a: 0.08, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.ink(R(gx, gy, gw, gh), { c: '#14142a', w: 3, closed: true, gap: 0 });
    line([[gx + gw * 0.5, gy + gh - 36], [gx + gw * 0.5, gy + gh]], { c: '#14142a', w: 2, gap: 0 });
    P.base(R(gx + 14, gy + 176, 60, 6), '#b8b8c8', 0.2); line(R(gx + 14, gy + 176, 60, 6), { w: 0.8, closed: true });   // 손잡이
    P.base(R(gx + gw - 46, gy + 10, 36, 12), '#d8282c', 0.2); P.text('영업 중', gx + gw - 28, gy + 19, NOTO(700, 6.5), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 떡볶이 판의 김
      fg.strokeStyle = 'rgba(255,255,255,0.6)'; fg.lineWidth = 1.2; fg.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const u = ((t * 0.4 + i * 0.33) % 1); fg.globalAlpha = 0.6 * (1 - u); fg.beginPath(); for (let k = 0; k <= 7; k++) { const yy = PAN[1] - 6 - u * 30 - k * 3, xx = PAN[0] - 10 + i * 9 + Math.sin((yy + t * 20) / 6 + i) * 3; if (k === 0) fg.moveTo(xx, yy); else fg.lineTo(xx, yy); } fg.stroke(); }
      fg.globalAlpha = 1;
      // 배달 오토바이 불빛이 유리에 비쳐 지나간다 (8초마다)
      { const u = (t % 8) / 8; if (u < 0.3) { const x = gx - 40 + (u / 0.3) * (gw + 80); fg.save(); fg.beginPath(); fg.rect(gx, gy, gw, gh); fg.clip(); const lg = fg.createLinearGradient(x - 40, 0, x + 40, 0); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,240,200,0.22)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); fg.fillStyle = lg; fg.fillRect(x - 40, gy, 80, gh); fg.restore(); } }
      // 손이 테이프를 꾹꾹 누른다 (살짝 아래위)
      { const d = Math.sin(t * 5) > 0.6 ? 1 : 0; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.fillRect(hx - 14, hy - 4 + d, 18, 2); fg.globalAlpha = 1; }
      // 쪽지 아래 귀퉁이가 바람에 살짝 들린다
      { const k = Math.max(0, Math.sin(t * 1.3)) * 4; if (k > 0.5) { fg.fillStyle = '#fdfaf0'; fg.globalAlpha = 0.9; fg.beginPath(); fg.moveTo(nx, ny + nh); fg.lineTo(nx + 10 + k, ny + nh - 10 - k); fg.lineTo(nx + 14 + k * 2, ny + nh - 2 + k * 0.5); fg.closePath(); fg.fill(); fg.globalAlpha = 1; } }
      // 가게 안 전등이 가끔 떨린다
      if ((t % 9) > 8.8 && Math.floor(t * 24) & 1) { fg.globalAlpha = 0.14; fg.fillStyle = '#2a2e5a'; fg.fillRect(gx, gy, gw, gh); fg.globalAlpha = 1; }
      // "영업 중" 불빛 깜빡
      if (Math.floor(t * 1.5) & 1) { fg.globalAlpha = 0.3; fg.fillStyle = '#ff8a7a'; fg.fillRect(gx + gw - 46, gy + 10, 36, 12); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.shopNote = { w: 358, h: 240, setup: shopNote };
})(typeof globalThis !== 'undefined' ? globalThis : this);
