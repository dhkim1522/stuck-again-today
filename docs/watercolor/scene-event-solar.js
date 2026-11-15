// 이벤트 한 컷: 태양전지 신기록 (전용 그림, solar-record. 발표·사막 단지 수주 모두 한 그림). 수채화 펜 담채판, 358×240.
//   solarCell: 연구실 측정대. 장갑 낀 손이 짙은 남색 태양전지 판을 인공 태양등 아래 들어 올렸고, 옆 측정기 화면에 "변환 효율 33.1%"와
//   이전 기록보다 쑥 올라간 막대. 아래 핀으로 꽂은 종이는 "사막 단지 배치도"(축구장 3천 개). 회사 이름 없음.
// 읽혀야 하는 것: ① 손에 든 태양전지 판 ② 33.1% ③ 쏟아지는 등불.
// 구도 (ART_RULES.md "물건 사건"): 물건(전지 판)을 크게, 다루는 손. 가장 밝은 곳은 등불을 받은 판의 윗부분.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function solarCell(canvases, dpr) {
    const W = 358, H = 240, seed = 831;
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

    // ── 연구실: 청록빛 어두운 벽, 아래 회색 측정대 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.82, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c3e52'); g.addColorStop(0.58, '#4a6070'); g.addColorStop(0.6, '#a8aab4'); g.addColorStop(1, '#6e7080'); return g; } });
    const TY = 144;
    line([[6, TY], [352, TY]], { w: 0.9, a: 0.5 });
    // 인공 태양등: 왼쪽 위 등갓과 쏟아지는 빛
    { const lx = 120; fill([[lx - 40, 4], [lx + 40, 4], [lx + 30, 30], [lx - 30, 30]], '#3a3c4c', { a: 0.95 }); line([[lx - 40, 4], [lx + 40, 4], [lx + 30, 30], [lx - 30, 30]], { w: 1, closed: true }); P.base(R(lx - 26, 26, 52, 5), '#fff6d0', 0.2);
      P.wash([[lx - 30, 30], [lx + 30, 30], [lx + 110, TY + 40], [lx - 100, TY + 40]], '#fff4c8', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      P.wash([[lx - 14, 30], [lx + 14, 30], [lx + 56, TY + 10], [lx - 40, TY + 10]], '#fffbe8', { a: 0.22, mode: 'screen', amp: 2, edge: 0, gran: 0 }); }
    // 뒷벽 선반의 병과 모니터 (분위기만)
    P.base(R(240, 40, 100, 3), '#5a6478', 0.3); for (const [x, h, c] of [[250, 16, '#8ab8c8'], [262, 12, '#c8b060'], [278, 20, '#7a9ac0'], [296, 10, '#d8d8e0']]) { fill(R(x, 40 - h, 9, h), c, { a: 0.6 }); line(R(x, 40 - h, 9, h), { w: 0.6, a: 0.6, closed: true }); }

    // ── 측정기: 화면에 변환 효율 ──
    { const mx = 246, my = 62, mw = 102, mh = 84;
      fill(R(mx, my, mw, mh), '#3a3c4c', { a: 0.95 }); line(R(mx, my, mw, mh), { w: 1.1, closed: true });
      const sx = mx + 8, sy = my + 8, sw = mw - 16, sh = 50;
      P.base(R(sx, sy, sw, sh), '#0e1a22', 0.3); line(R(sx, sy, sw, sh), { w: 0.8, closed: true, c: '#8a9aa8' });
      P.text('변환 효율', sx + 4, sy + 10, NOTO(500, 6.5), '#9ad0c0', { mode: 'source-over', a: 0.95 });
      P.text('세계 최고', sx + sw - 3, sy + 10, NOTO(700, 5.5), '#ff8a7a', { mode: 'source-over', a: 0.95, align: 'right' });
      // 막대: 이전 25.4 / 이번 33.1
      P.base(R(sx + 6, sy + 42 - 18, 12, 18), '#4a7a7a', 0.2); P.text('25.4', sx + 12, sy + 48, NOTO(500, 4.5), '#9ad0c0', { mode: 'source-over', a: 0.9, align: 'center' });
      P.base(R(sx + 24, sy + 42 - 26, 12, 26), '#6ae0a0', 0.2); P.text('33.1', sx + 30, sy + 48, NOTO(700, 4.5), '#6ae0a0', { mode: 'source-over', a: 1, align: 'center' });
      line([[sx + 4, sy + 42], [sx + 40, sy + 42]], { w: 0.6, c: '#8a9aa8', gap: 0 });
      // 큰 숫자는 frame이 세어 올린다 (자리만)
      P.base(R(sx + 44, sy + 16, 38, 26), '#0e1a22', 0.1);
      for (let k = 0; k < 3; k++) { fill(El(mx + 20 + k * 22, my + 72, 5, 5, 12), '#5a5c6c', { a: 0.95 }); line(El(mx + 20 + k * 22, my + 72, 5, 5, 12), { w: 0.6, closed: true }); line([[mx + 20 + k * 22, my + 72], [mx + 20 + k * 22 + 3, my + 69]], { w: 0.8, gap: 0 }); }
      P.base(R(mx + 84, my + 68, 8, 8), '#ff8a7a', 0.2); }   // 측정 중 불

    // ── 태양전지 판: 짙은 남색, 은색 전극 줄, 살짝 기울어 손에 들렸다 ──
    const ccx = 150, ccy = 118, S = 60, rot = -0.14;
    const rp = (x, y) => [ccx + x * Math.cos(rot) - y * Math.sin(rot), ccy + x * Math.sin(rot) + y * Math.cos(rot)];
    const cell = [rp(-S, -S), rp(S, -S), rp(S, S), rp(-S, S)];
    P.wash(cell.map(([x, y]) => [x + 6, y + 8]), '#141a2e', { a: 0.4, amp: 1.2, edge: 0 });   // 그림자
    // 장갑 낀 손 (판 뒤에 오는 부분을 먼저): 팔뚝과 손바닥은 판 왼쪽 아래 모서리 뒤, 손가락 끝은 왼쪽 가장자리 너머로 조금
    const GL = { base: '#f0f3f6', wash: '#b8c4d0' };
    { const hx = 100;
      P.ink(smooth([[hx + 2, 240], [hx - 4, 216], [hx + 2, 198]], false, 5), { c: '#e8ecf0', w: 30, gap: 0, a: 1 }); P.ink(smooth([[hx + 2, 240], [hx - 4, 216], [hx + 2, 198]], false, 5), { c: INK, w: 0.9, gap: 0.1, a: 0.5 });
      P.base(R(hx - 20, 226, 40, 14), '#e8ecf0', 0.4); line(R(hx - 20, 226, 40, 14), { w: 0.8, closed: true }); for (let k = 0; k < 4; k++) line([[hx - 17 + k * 10, 228], [hx - 17 + k * 10, 240]], { w: 0.4, a: 0.4 });   // 소맷단 주름
      const palm = smooth([[hx - 24, 206], [hx - 22, 184], [hx - 10, 170], [hx + 10, 168], [hx + 26, 180], [hx + 26, 204], [hx + 10, 214], [hx - 10, 214]], true, 3);
      P.base(palm, GL.base, 0.5); P.wash(palm, GL.wash, { a: 0.45, amp: 0.6, edge: 0.3, gran: 0.06 }); line(palm, { w: 1, closed: true });
    }
    P.base(cell, '#1c2a6a', 0.5); P.wash(cell, null, { a: 0.6, amp: 0.6, edge: 0.3, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(ccx - S, ccy - S, ccx + S, ccy + S); g.addColorStop(0, '#4a74c8'); g.addColorStop(0.35, '#1c2a6a'); g.addColorStop(1, '#101848'); return g; } });
    for (let k = -4; k <= 4; k++) { const y = k * 13; line([rp(-S + 3, y), rp(S - 3, y)], { c: '#b8c4d8', w: 0.5, gap: 0.08, wob: 0.2, a: 0.6 }); }   // 가는 전극
    for (const x of [-30, 0, 30]) line([rp(x, -S + 2), rp(x, S - 2)], { c: '#e8ecf4', w: 1.6, gap: 0, wob: 0.2, a: 0.9 });   // 굵은 전극 셋
    for (let i = 0; i < 24; i++) { const x = (P.rand(-S + 6, S - 6)), y = P.rand(-S + 6, S - 6); P.wash(El(...rp(x, y), 3, 2, 8), '#6a94e0', { a: 0.25, amp: 0.3, edge: 0 }); }   // 결정 무늬
    line(cell, { w: 1.2, closed: true });
    P.ink([rp(-S + 4, -S + 8), rp(S - 20, -S + 8)], { c: '#ffffff', w: 2, gap: 0.02, wob: 0.2, a: 0.5 });   // 윗변의 반사

    // ── 엄지: 판 앞면 아래 모서리 위에 얹혀 아랫변을 따라 눌렀다 (손바닥은 판 뒤) ──
    { const [bx0, by0] = rp(-S, S), [bx1, by1] = rp(S, S), ux = (bx1 - bx0) / 120, uy = (by1 - by0) / 120;
      const tx0 = bx0 + ux * 2 + 2, ty0 = by0 + uy * 2 + 2, tx1 = bx0 + ux * 34, ty1 = by0 + uy * 34 - 7;
      const th = smooth([[tx0 - 12, ty0 + 12], [tx0 - 9, ty0 - 4], [tx0 + 4, ty0 - 9], [tx1 - 2, ty1 - 9], [tx1 + 9, ty1 - 4], [tx1 + 9, ty1 + 5], [tx1 - 2, ty1 + 9], [tx0 + 4, ty0 + 13]], true, 3);
      P.base(th, GL.base, 0.5); P.wash(th, GL.wash, { a: 0.45, amp: 0.5, edge: 0.3, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(0, ty1 - 10, 0, ty0 + 12); g.addColorStop(0, '#f8fafc'); g.addColorStop(1, '#a8b8c8'); return g; } }); line(th, { w: 1, closed: true });
      line([[tx0 + 12, ty0 - 4], [tx0 + 14, ty0 + 6]], { w: 0.5, a: 0.5 }); line([[tx0 + 16, ty0 - 5], [tx0 + 18, ty0 + 5]], { w: 0.5, a: 0.4 });   // 마디 주름
      P.base(El(tx1 + 1, ty1 - 1, 5, 3.4, 10), '#f8fafc', 0.2); line(El(tx1 + 1, ty1 - 1, 5, 3.4, 10), { w: 0.5, closed: true, a: 0.6 });   // 장갑 손톱 자리의 주름
      // 판 왼쪽 가장자리 너머로 넘어온 손가락 끝 셋 (판 앞에)
      const [lx0, ly0] = rp(-S, -S), [lx1, ly1] = rp(-S, S), ex = (x) => lx0 + (lx1 - lx0) * ((x - ly0) / (ly1 - ly0));
      for (const fy of [150, 162, 174]) { const fx = ex(fy) + 1; const tip = smooth([[fx - 6, fy - 5], [fx + 4, fy - 5], [fx + 7, fy], [fx + 4, fy + 5], [fx - 6, fy + 5]], true, 2); P.base(tip, GL.base, 0.3); P.wash(tip, GL.wash, { a: 0.35, amp: 0.4, edge: 0.2 }); line(tip, { w: 0.7, closed: true, a: 0.8 }); } }

    // ── 핀으로 꽂은 종이: 사막 단지 배치도 (수주 단계) ──
    { const px = 262, py = 160, pw = 84, ph = 62, r = 0.08;
      const q = (x, y) => [px + x * Math.cos(r) - y * Math.sin(r), py + x * Math.sin(r) + y * Math.cos(r)];
      const paper = [q(0, 0), q(pw, 0), q(pw, ph), q(0, ph)];
      P.wash(paper.map(([x, y]) => [x + 2, y + 3]), '#2a2a3a', { a: 0.3, amp: 0.8, edge: 0 }); P.base(paper, '#fbf8ea', 0.5); P.wash(paper, '#efe6cc', { a: 0.25, amp: 0.5, gran: 0.06 }); line(paper, { w: 0.9, closed: true });
      P.text('사막 단지 배치도', ...q(4, 10), NOTO(700, 6), INK, { a: 0.95 });
      P.text('축구장 3,000개', ...q(4, 18), NOTO(400, 4.5), '#6a6a7a', { a: 0.9 });
      for (let rr = 0; rr < 4; rr++) for (let c = 0; c < 8; c++) { const [x, y] = q(6 + c * 9, 24 + rr * 8); P.base([[x, y], [x + 7, y - 0.5], [x + 7, y + 4], [x, y + 4.5]], '#3f5fb8', 0.15); }
      P.base(El(...q(pw - 10, 12), 5, 5, 12), '#f6c230', 0.2); line(El(...q(pw - 10, 12), 5, 5, 12), { w: 0.5, closed: true, c: '#c88a10' });
      fill(El(...q(pw / 2, 3), 2.6, 2.6, 8), '#d8443c', { a: 1 }); }   // 압정

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 큰 숫자: 0에서 33.1까지 세어 올라 멈춘다 (8초 한 바퀴)
      { const u = (t % 8) / 8, v = u < 0.3 ? 33.1 * Math.pow(u / 0.3, 0.7) : 33.1; fg.fillStyle = '#6ae0a0'; fg.font = NOTO(700, 15); fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.fillText(v.toFixed(1), 334, 105); fg.font = NOTO(700, 7); fg.fillText('%', 342, 105); }
      // 등불이 미세하게 떨린다 + 판 위를 지나가는 반짝임
      { const a = 0.06 + 0.04 * Math.sin(t * 9.1) * Math.sin(t * 2.3); fg.globalAlpha = a; fg.fillStyle = '#fff6d0'; fg.beginPath(); fg.moveTo(90, 30); fg.lineTo(150, 30); fg.lineTo(230, 184); fg.lineTo(20, 184); fg.closePath(); fg.fill(); fg.globalAlpha = 1; }
      { const u = ((t * 0.18) % 1), x0 = 90 + u * 120; fg.save(); fg.globalAlpha = 0.35; fg.strokeStyle = '#ffffff'; fg.lineWidth = 3; fg.lineCap = 'round'; fg.beginPath(); fg.moveTo(x0 + 18, 62); fg.lineTo(x0 - 18, 172); fg.stroke(); fg.restore(); }
      // 측정 중 불, 측정기 자리의 깜빡임
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff8a7a'; fg.fillRect(330, 130, 8, 8); }
      // 빛 속 먼지
      for (let i = 0; i < 10; i++) { const u = (t * 0.04 + i * 0.1) % 1, x = 70 + ((i * 47) % 150) + Math.sin(t * 0.5 + i) * 4, y = 36 + u * 110; fg.globalAlpha = 0.45 * Math.sin(u * Math.PI); fg.fillStyle = '#fffbe6'; fg.beginPath(); fg.arc(x, y, 0.9, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.solarCell = { w: 358, h: 240, setup: solarCell };
})(typeof globalThis !== 'undefined' ? globalThis : this);
