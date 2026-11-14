// 이벤트 한 컷: 금리 결정 (금리·환율 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 중앙은행 총재가 의사봉을 치켜들었다. 뒤의 판에서 기준금리 숫자가 오를지 내릴지 깜빡인다. 모두가 그 손만 본다.
// 구도 (ART_RULES.md "사람 사건"): 총재를 가운데에 크게(허리 위), 치켜든 의사봉이 화면에서 가장 높다. 가장 밝은 곳은 뒤의 숫자판.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22263a';

  function centralBank(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 341);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 342);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 회의실: 짙은 초록 벽과 나무 판 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 2, gran: 0.09, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 236); g.addColorStop(0, '#2c5a4a'); g.addColorStop(1, '#1c3a34'); return g; } });
    for (let x = 30; x < 350; x += 46) { line([[x, 12], [x, 150]], { c: '#14302a', w: 0.9, a: 0.5 }); }
    // 기둥 장식 두 개
    for (const x of [22, 318]) { fill(R(x, 14, 18, 150), '#c8b488', { a: 0.6 }); P.wash(R(x + 12, 14, 6, 150), '#8a744a', { a: 0.4, amp: 0.5 }); P.inkRect(x, 14, 18, 150, { w: 0.8 }); for (let k = 1; k < 4; k++) line([[x + k * 4.5, 22], [x + k * 4.5, 158]], { w: 0.5, a: 0.5 }); fill(R(x - 3, 14, 24, 7), '#d8c498', { a: 0.7 }); P.inkRect(x - 3, 14, 24, 7, { w: 0.7 }); }

    // ── 숫자판 (숫자와 화살표는 frame에서) ──
    P.wash(El(254, 62, 100, 60, 26), '#ffe9a8', { a: 0.25, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(192, 28, 124, 70), '#0e1428', 0.8); P.inkRect(192, 28, 124, 70, { c: '#05060f', w: 1.5 }); P.ink([[193, 29], [315, 29]], { c: '#8a8ec0', w: 1, gap: 0 });
    P.text('기준금리', 200, 44, '700 11px "Noto Sans KR", sans-serif', '#d8dcf4', { mode: 'source-over', a: 0.95 });
    // 금고 문 같은 은행 표시
    fill(El(60, 46, 19, 19, 24), '#c8b488', { a: 0.6 }); P.inkCircle(60, 46, 19, { w: 1 }); P.inkCircle(60, 46, 15.5, { w: 0.6, a: 0.7 });
    P.text('달빛은행', 60, 49, '700 7px "Noto Sans KR", sans-serif', '#5a4a2a', { a: 0.9, align: 'center' });

    // ── 총재 ──
    const cx = 106;
    const suit = smooth([[cx - 62, 190], [cx - 58, 136], [cx - 44, 116], [cx - 20, 106], [cx + 20, 106], [cx + 44, 116], [cx + 58, 136], [cx + 62, 190]], false, 6);
    P.base(suit, '#2a3050', 0.7); P.wash([[cx + 8, 108], [cx + 58, 136], [cx + 62, 190], [cx + 12, 190]], '#161a34', { a: 0.5, amp: 0.7 }); line(suit, { w: 1.1 });
    P.base([[cx - 12, 108], [cx + 12, 108], [cx, 134]], '#f6f6fa', 0.3); P.base([[cx - 4, 114], [cx + 4, 114], [cx + 3, 160], [cx - 3, 160]], '#8a2a3a', 0.2); line([[cx - 12, 108], [cx, 134], [cx + 12, 108]], { w: 0.8 });
    line([[cx - 20, 108], [cx - 6, 150]], { w: 0.7, a: 0.7 }); line([[cx + 20, 108], [cx + 6, 150]], { w: 0.7, a: 0.7 });
    fill(R(cx - 8, 92, 16, 16), '#e0aa88', { a: 0.6 });
    const face = smooth([[cx - 20, 64], [cx, 56], [cx + 20, 64], [cx + 22, 84], [cx + 12, 100], [cx - 12, 100], [cx - 22, 84]], true, 5);
    P.base(face, '#f6d2b4', 0.4); P.wash(face, '#e8a888', { a: 0.2, amp: 0.4 }); P.wash(smooth([[cx + 6, 58], [cx + 20, 64], [cx + 22, 84], [cx + 12, 100], [cx + 8, 80]], true, 4), '#d09070', { a: 0.3, amp: 0.4 });
    line(face.concat([face[0]]), { w: 0.9 });
    const hair = smooth([[cx - 23, 76], [cx - 21, 60], [cx - 8, 50], [cx + 10, 50], [cx + 22, 60], [cx + 23, 76], [cx + 14, 62], [cx - 12, 62]], true, 4);
    P.base(hair, '#c8ccd4', 0.3); P.wash(hair, '#8a90a0', { a: 0.4, amp: 0.4 }); line(hair.concat([hair[0]]), { w: 0.8 });
    P.inkRect(cx - 15, 73, 12, 9, { w: 1 }); P.inkRect(cx + 3, 73, 12, 9, { w: 1 }); line([[cx - 3, 77], [cx + 3, 77]], { w: 0.8 });
    line([[cx - 16, 69], [cx - 5, 70]], { w: 1.3 }); line([[cx + 5, 70], [cx + 16, 69]], { w: 1.3 });                                         // 찌푸린 눈썹
    P.ink(smooth([[cx - 6, 92], [cx, 90.4], [cx + 6, 92]], false, 4), { c: '#8a4a50', w: 1, gap: 0 });
    // 왼손은 서류 위에
    P.ink(smooth([[cx - 54, 150], [cx - 62, 172], [cx - 40, 184]], false, 6), { c: '#2a3050', w: 13, gap: 0, a: 1 });
    P.base(El(cx - 36, 186, 8, 6, 14), '#f6d2b4', 0.3); P.ink(El(cx - 36, 186, 8, 6, 14), { w: 0.7, closed: true });

    // ── 책상 ──
    const desk = [[4, 190], [354, 190], [354, 244], [4, 244]];
    P.base(desk, '#7a4e32', 1); P.wash(R(4, 202, 350, 42), '#4a2c20', { a: 0.45, amp: 0.8 }); P.wash(R(4, 190, 350, 6), '#b88a5c', { a: 0.5, amp: 0.5 });
    line([[4, 190], [354, 190]], { w: 1.1 });
    fill([[cx - 70, 180], [cx - 20, 178], [cx - 16, 192], [cx - 74, 194]], '#fbfaf2', { a: 0.3 }); P.ink([[cx - 70, 180], [cx - 20, 178], [cx - 16, 192], [cx - 74, 194], [cx - 70, 180]], { w: 0.8 }); for (let k = 0; k < 3; k++) line([[cx - 64, 184 + k * 3], [cx - 26, 183 + k * 3]], { w: 0.5, a: 0.5 });
    // 의사봉 받침
    fill(El(cx + 96, 192, 22, 6, 18), '#5a3424', { a: 0.95 }); P.ink(El(cx + 96, 192, 22, 6, 18), { w: 0.9, closed: true }); fill(El(cx + 96, 189, 18, 4.4, 16), '#8a5a3a', { a: 0.9 });
    // 이름표, 마이크
    fill([[cx + 132, 176], [cx + 174, 176], [cx + 176, 192], [cx + 130, 192]], '#fbf8ea', { a: 0.3 }); P.ink([[cx + 132, 176], [cx + 174, 176], [cx + 176, 192], [cx + 130, 192], [cx + 132, 176]], { w: 0.9 });
    P.text('총재', cx + 153, 189, '700 11px "Noto Sans KR", sans-serif', INK, { a: 0.95, align: 'center' });
    line(smooth([[cx + 20, 190], [cx + 22, 168], [cx + 10, 150]], false, 5), { w: 1.6 }); fill(El(cx + 8, 147, 4, 6, 12), '#3a3c58', { a: 0.95 });

    // ── 앞: 기자와 사진기 ──
    for (const [x, y, r] of [[26, 224, 15], [326, 226, 16], [274, 232, 13]]) {
      const b = smooth([[x - r * 2, 246], [x - r * 1.7, y + r * 1.8], [x - r, y + r * 1.1], [x + r, y + r * 1.1], [x + r * 1.7, y + r * 1.8], [x + r * 2, 246]], false, 5);
      P.base(b, '#101c1c', 0.6); P.base(El(x, y, r, r * 1.15, 18), '#0c1616', 0.5);
      P.ink(smooth([[x - r, y], [x - r * 0.7, y - r * 0.9], [x, y - r * 1.15], [x + r * 0.7, y - r * 0.9], [x + r, y]], false, 5), { c: '#9ad8c0', w: 0.9, gap: 0.05, a: 0.55 });
    }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 20);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round'; fg.lineJoin = 'round';
      // 의사봉: 치켜들었다가 6초에 한 번 내리친다
      const cyc = t % 6, hit = cyc > 5.2 ? Math.min(1, (cyc - 5.2) / 0.16) : 0, after = cyc < 0.5;
      const ang = -1.2 + hit * 1.75 + (cyc < 5.2 ? Math.sin(t * 2.4) * 0.05 : 0);   // 어깨에서 본 팔의 각도
      const sx = cx + 48, sy = 132, ex = sx + Math.cos(ang) * 46, ey = sy + Math.sin(ang) * 46;
      fg.strokeStyle = '#2a3050'; fg.lineWidth = 13; fg.beginPath(); fg.moveTo(sx, sy); fg.lineTo(ex, ey); fg.stroke();
      fg.strokeStyle = INK; fg.lineWidth = 0.9; fg.beginPath(); fg.moveTo(sx - 5, sy - 5); fg.lineTo(ex - 5, ey - 4); fg.stroke();
      fg.fillStyle = '#f6d2b4'; fg.beginPath(); fg.arc(ex, ey, 7, 0, 7); fg.fill(); fg.stroke();
      const ha = ang - 0.5 + hit * 1.1, hx = ex + Math.cos(ha) * 30, hy = ey + Math.sin(ha) * 30;
      fg.strokeStyle = '#8a5a3a'; fg.lineWidth = 3.4; fg.beginPath(); fg.moveTo(ex - Math.cos(ha) * 6, ey - Math.sin(ha) * 6); fg.lineTo(hx, hy); fg.stroke();
      fg.save(); fg.translate(hx, hy); fg.rotate(ha + Math.PI / 2); fg.fillStyle = '#5a3424'; fg.strokeStyle = INK; fg.lineWidth = 1;
      fg.beginPath(); fg.rect(-12, -6.5, 24, 13); fg.fill(); fg.stroke(); fg.fillStyle = '#c8a860'; fg.fillRect(-3, -6.5, 6, 13); fg.restore();
      if (after) { // 내리친 직후: 받침에서 튀는 선
        fg.strokeStyle = '#fff2c0'; fg.lineWidth = 1.6; fg.globalAlpha = 1 - cyc / 0.5;
        for (let k = 0; k < 6; k++) { const a = -Math.PI * (0.15 + k * 0.14), r0 = 24 + cyc * 20; fg.beginPath(); fg.moveTo(cx + 96 + Math.cos(a) * r0, 190 + Math.sin(a) * r0 * 0.6); fg.lineTo(cx + 96 + Math.cos(a) * (r0 + 9), 190 + Math.sin(a) * (r0 + 9) * 0.6); fg.stroke(); }
        fg.globalAlpha = 1;
      }
      // 숫자판: 치기 전에는 화살표가 위아래로 깜빡이고, 친 뒤에는 숫자가 굳는다
      const round = Math.floor(t / 6), up = round % 2 === 0, decided = cyc < 2.4;
      const rate = decided ? (up ? '3.50' : '3.00') : '3.25';
      fg.textAlign = 'left'; fg.textBaseline = 'alphabetic'; fg.font = '700 30px "Noto Sans KR", sans-serif';
      fg.fillStyle = decided ? (up ? '#ff6b5e' : '#6aa2ff') : '#ffe9a8'; fg.shadowColor = fg.fillStyle; fg.shadowBlur = 7;
      fg.fillText(rate + '%', 200, 84);
      fg.shadowBlur = 0;
      const blink = Math.floor(t * 3) & 1;
      const tri = (x, y, dir, c) => { fg.fillStyle = c; fg.beginPath(); fg.moveTo(x - 7, y + 5 * dir); fg.lineTo(x, y - 6 * dir); fg.lineTo(x + 7, y + 5 * dir); fg.closePath(); fg.fill(); };
      if (decided) tri(302, up ? 64 : 76, up ? 1 : -1, up ? '#ff6b5e' : '#6aa2ff');
      else { tri(302, 60, 1, blink ? '#ff6b5e' : '#5a2a34'); tri(302, 80, -1, blink ? '#2a3a6a' : '#6aa2ff'); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.centralBank = { w: 358, h: 240, setup: centralBank };
})(typeof globalThis !== 'undefined' ? globalThis : this);
