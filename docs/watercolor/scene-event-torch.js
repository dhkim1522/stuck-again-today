// 이벤트 한 컷: 꿈의 배터리(전고체) 시연 (전용 그림, solid-state-demo. 소문·성공·연기 모두 한 그림). 수채화 펜 담채판, 358×240.
//   torchCell: 시연대. 집게에 물린 은빛 파우치 배터리 아래에서 토치 불꽃이 올라오고, 유리 보호벽 너머로 보안경을 쓴 세 사람이 숨죽이고 본다.
//   오른쪽 전압계는 "3.7 V 정상". 배터리 귀퉁이에서 가는 흰 김이 한 줄 — 연기인지 수증기인지는 보는 사람 마음("연기가 아니라 수증기").
// 읽혀야 하는 것: ① 불꽃 위의 배터리 ② 지켜보는 보안경들 ③ 3.7 V와 한 줄기 김.
// 구도 (ART_RULES.md "물건 사건"): 배터리와 불꽃이 화면 가운데에 크게, 사람은 유리 뒤에 얼굴만. 가장 밝은 곳은 불꽃. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e1c30';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function torchCell(canvases, dpr) {
    const W = 358, H = 240, seed = 861;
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

    // ── 어두운 시연실: 불꽃만 밝다 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.88, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(170, 150, 20, 170, 150, 240); g.addColorStop(0, '#3a3046'); g.addColorStop(0.5, '#1e1c34'); g.addColorStop(1, '#121020'); return g; } });
    const TY = 176;   // 시연대 윗면
    // 유리 보호벽 너머의 세 사람: 보안경 쓴 얼굴, 아래에서 불빛을 받는다
    function watcher(x, y, r, tone) {
      const body = smooth([[x - r * 2.2, TY], [x - r * 2, y + r * 1.6], [x - r, y + r * 1.1], [x + r, y + r * 1.1], [x + r * 2, y + r * 1.6], [x + r * 2.2, TY]], false, 4);
      P.base(body, tone, 0.6); P.wash(body, '#0e0c1a', { a: 0.35, amp: 0.6, edge: 0 });
      const face = smooth([[x - r * 0.85, y - r * 0.6], [x - r * 0.4, y - r * 1.1], [x + r * 0.4, y - r * 1.1], [x + r * 0.85, y - r * 0.6], [x + r * 0.9, y + r * 0.3], [x + r * 0.5, y + r * 1], [x - r * 0.5, y + r * 1], [x - r * 0.9, y + r * 0.3]], true, 3);
      P.base(face, '#b88c74', 0.4); P.wash(face, '#5a3a3a', { a: 0.5, amp: 0.5, edge: 0.2, grad: (t) => { const g = t.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#3a2a3a'); g.addColorStop(1, '#d89a74'); return g; } }); line(face, { w: 0.9, closed: true, a: 0.7 });
      const hair = smooth([[x - r * 0.95, y - r * 0.4], [x - r * 0.9, y - r * 1.1], [x - r * 0.3, y - r * 1.5], [x + r * 0.5, y - r * 1.45], [x + r, y - r * 0.9], [x + r * 0.95, y - r * 0.4], [x + r * 0.5, y - r * 0.9], [x - r * 0.4, y - r * 0.85]], true, 3); P.base(hair, '#16121e', 0.5); line(hair, { w: 0.8, closed: true, a: 0.7 });
      // 보안경: 불꽃이 비친 밝은 렌즈 둘
      const gg = R(x - r * 0.9, y - r * 0.55, r * 1.8, r * 0.5); P.base(gg, '#2a3448', 0.3); line(gg, { w: 0.9, closed: true });
      for (const lx of [x - r * 0.45, x + r * 0.45]) { P.base(El(lx, y - r * 0.3, r * 0.34, r * 0.2, 10), '#f6c86a', 0.2); P.wash(El(lx, y - r * 0.3, r * 0.34, r * 0.2, 10), '#fff2c0', { a: 0.6, mode: 'screen', amp: 0.2, edge: 0, gran: 0 }); }
      line([[x - r * 0.1, y + r * 0.55], [x + r * 0.12, y + r * 0.55]], { w: 0.8, gap: 0, a: 0.8 });   // 꾹 다문 입
    }
    watcher(96, 96, 20, '#2a2a44'); watcher(178, 84, 24, '#3a3a52'); watcher(262, 98, 20, '#2a2a44');
    // 유리 보호벽: 가장자리의 밝은 선과 비스듬한 반사
    const GX = 54, GY = 30, GW = 250, GH = TY - GY - 6;
    P.wash(R(GX, GY, GW, GH), '#9ab8d8', { a: 0.1, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    line(R(GX, GY, GW, GH), { w: 1.2, c: '#b8d0e8', a: 0.8, closed: true }); line(R(GX + 3, GY + 3, GW - 6, GH - 6), { w: 0.5, c: '#b8d0e8', a: 0.4, closed: true });
    P.wash([[GX + 20, GY + 4], [GX + 60, GY + 4], [GX + 150, GY + GH - 4], [GX + 110, GY + GH - 4]], '#ffffff', { a: 0.1, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    for (const x of [GX, GX + GW]) { fill(R(x - 4, GY - 4, 8, GH + 8), '#4a4c5c', { a: 0.95 }); line(R(x - 4, GY - 4, 8, GH + 8), { w: 0.8, closed: true }); }   // 틀 기둥
    P.base(R(GX + GW / 2 - 24, GY - 2, 48, 10), '#f6c230', 0.3); line(R(GX + GW / 2 - 24, GY - 2, 48, 10), { w: 0.7, closed: true }); P.text('화기 시험 중', GX + GW / 2, GY + 5.5, NOTO(700, 5.5), INK, { mode: 'source-over', a: 1, align: 'center' });

    // ── 시연대: 검은 석판, 버너, 집게 ──
    const bench = [[4, TY], [354, TY], [354, 236], [4, 236]];
    P.base(bench, '#2a2a38', 0.8); P.wash(bench, null, { a: 0.6, amp: 1, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, TY, 0, 236); g.addColorStop(0, '#3e3e50'); g.addColorStop(1, '#1a1a26'); return g; } }); line([[4, TY], [354, TY]], { w: 1 });
    // 버너 (왼쪽 아래)와 호스
    { const bx = 150, by = TY; fill([[bx - 14, by], [bx + 14, by], [bx + 10, by - 10], [bx - 10, by - 10]], '#5a5c6c', { a: 0.95 }); line([[bx - 14, by], [bx + 14, by], [bx + 10, by - 10], [bx - 10, by - 10]], { w: 0.9, closed: true });
      fill(R(bx - 4, by - 30, 8, 20), '#7a7c8c', { a: 0.95 }); line(R(bx - 4, by - 30, 8, 20), { w: 0.8, closed: true }); fill(R(bx - 6, by - 34, 12, 5), '#3a3a48', { a: 0.95 });
      P.ink(smooth([[bx + 10, by - 6], [bx + 40, by + 10], [bx + 70, by + 4], [bx + 120, by + 30]], false, 6), { c: '#c8443c', w: 3, gap: 0, a: 0.9 });
      fill(R(bx + 16, by - 4, 10, 6), '#3a3a48', { a: 0.95 }); }   // 밸브
    // 집게: 오른쪽에서 뻗어 배터리를 물었다 (받침대에 고정)
    { line([[330, TY], [330, 108]], { w: 3, c: '#5a5c6c', gap: 0 }); fill(R(318, TY - 6, 24, 6), '#3a3a48', { a: 0.95 }); line([[330, 112], [250, 106]], { w: 3.2, c: '#6a6c7c', gap: 0 }); line([[330, 112], [250, 106]], { w: 0.6, c: INK, gap: 0.1, a: 0.6 });
      fill([[232, 98], [250, 100], [250, 112], [232, 114]], '#4a4c5c', { a: 0.95 }); line([[232, 98], [250, 100], [250, 112], [232, 114]], { w: 0.8, closed: true }); fill(El(330, 112, 5, 5, 10), '#8a8c9c', { a: 0.95 }); }
    // 배터리: 은빛 파우치, 위에 구리·알루미늄 탭. 아랫변(y 약 136) 밑으로만 불꽃이 보인다
    const CX = 180, CY = 106, CW = 112, CH = 62, rot = -0.06, BOT = 136;
    const cp = (x, y) => [CX + x * Math.cos(rot) - y * Math.sin(rot), CY + x * Math.sin(rot) + y * Math.cos(rot)];
    const pouch = smooth([cp(-CW / 2, -CH / 2), cp(CW / 2 - 2, -CH / 2 - 1), cp(CW / 2, CH / 2 - 1), cp(-CW / 2 + 1, CH / 2)], true, 1.5);
    P.wash(pouch.map(([x, y]) => [x + 4, y + 8]), '#08080f', { a: 0.4, amp: 1, edge: 0 });
    P.base(pouch, '#d8dce4', 0.5); P.wash(pouch, null, { a: 0.6, amp: 0.6, edge: 0.3, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(CX - CW / 2, CY - CH / 2, CX + CW / 2, CY + CH / 2); g.addColorStop(0, '#f4f6fa'); g.addColorStop(0.45, '#aab0c0'); g.addColorStop(0.7, '#e8ecf4'); g.addColorStop(1, '#8a90a4'); return g; } });
    P.wash([cp(-CW / 2 + 8, -CH / 2 + 8), cp(CW / 2 - 8, -CH / 2 + 7), cp(CW / 2 - 8, CH / 2 - 8), cp(-CW / 2 + 8, CH / 2 - 7)], '#8a90a4', { a: 0.25, amp: 0.4, edge: 0.3 });   // 가운데 눌린 자리
    P.wash([cp(-CW / 2, CH / 2 - 14), cp(CW / 2, CH / 2 - 14), cp(CW / 2, CH / 2), cp(-CW / 2, CH / 2)], '#ff9a40', { a: 0.4, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });   // 아래에서 받는 불빛
    line(pouch, { w: 1.1, closed: true }); for (const k of [-1, 1]) line([cp(k * (CW / 2 - 6), -CH / 2 + 2), cp(k * (CW / 2 - 6), CH / 2 - 2)], { w: 0.5, a: 0.5 });
    for (const [x, c] of [[-26, '#c87a3c'], [22, '#dfe4ec']]) { const tb = [cp(x - 7, -CH / 2 + 1), cp(x + 7, -CH / 2 + 1), cp(x + 7, -CH / 2 - 14), cp(x - 7, -CH / 2 - 14)]; fill(tb, c, { a: 0.95 }); line(tb, { w: 0.8, closed: true }); }
    P.text('전고체', ...cp(-4, 6), NOTO(700, 7), '#4a4e62', { a: 0.6, align: 'center' });
    P.wash(El(...cp(26, -8), 4, 2.5, 8), '#8a90a4', { a: 0.4, amp: 0.3, edge: 0 });   // 상표 자리 흐림
    // 불꽃 자리의 밝은 빛 (frame이 불꽃을 그린다)
    P.wash(El(150, TY - 52, 36, 46, 20), '#ffb050', { a: 0.3, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.wash(El(150, TY - 2, 70, 10, 20), '#ff9a40', { a: 0.25, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    // 전압계 (오른쪽 아래)
    { const mx = 268, my = 186, mw = 78, mh = 46;
      fill(R(mx, my, mw, mh), '#3a3c4c', { a: 0.95 }); line(R(mx, my, mw, mh), { w: 1, closed: true });
      P.base(R(mx + 6, my + 6, mw - 12, 22), '#0e1a22', 0.3); line(R(mx + 6, my + 6, mw - 12, 22), { w: 0.7, closed: true, c: '#8a9aa8' });
      P.text('전압', mx + 10, my + 15, NOTO(500, 5.5), '#9ad0c0', { mode: 'source-over', a: 0.9 });
      P.base(R(mx + 10, my + 34, 6, 6), '#5af0a0', 0.2); P.text('정상', mx + 20, my + 40, NOTO(700, 6), '#5af0a0', { mode: 'source-over', a: 0.95 });
      P.text('불 넣고 00:03:12', mx + mw - 4, my + 40, NOTO(400, 4.5), '#9ad0c0', { mode: 'source-over', a: 0.8, align: 'right' });
      P.ink(smooth([[mx + 4, my + 20], [mx - 20, my + 10], [mx - 60, my + 2], [cp(CW / 2 - 4, 0)[0], cp(CW / 2 - 4, 0)[1]]], false, 6), { c: '#c8443c', w: 1.4, gap: 0, a: 0.9 }); }   // 측정선

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 토치 불꽃: 파란 속불꽃 + 주황 겉불꽃, 떨린다
      { const bx = 150, by = TY - 34, fl = 1.35 + 0.16 * Math.sin(t * 17) + 0.1 * Math.sin(t * 31);
        const g = fg.createRadialGradient(bx, by - 14, 2, bx, by - 14, 84); g.addColorStop(0, 'rgba(255,180,80,0.4)'); g.addColorStop(1, 'rgba(255,140,60,0)'); fg.fillStyle = g; fg.fillRect(bx - 84, by - 100, 168, 140);
        // 배터리 아랫면에 부딪혀 옆으로 퍼지는 불길 (아랫변 아래에서만 보인다)
        fg.save(); fg.beginPath(); fg.rect(0, BOT - 1, W, H - BOT + 1); fg.clip();
        for (const [dx, k] of [[-1, 0], [1, 1]]) { const len = 26 + 8 * Math.sin(t * 15 + k * 2), a = 0.55 + 0.2 * Math.sin(t * 23 + k); fg.globalAlpha = a; fg.fillStyle = '#ffb050'; fg.beginPath(); fg.ellipse(bx + dx * (10 + len / 2), BOT + 3, len / 2 + 4, 4 + Math.sin(t * 19 + k) * 1.2, 0, 0, 6.28); fg.fill(); fg.globalAlpha = a * 0.6; fg.fillStyle = '#fff2c0'; fg.beginPath(); fg.ellipse(bx + dx * (8 + len / 3), BOT + 3, len / 3, 2, 0, 0, 6.28); fg.fill(); }
        fg.globalAlpha = 0.85; fg.fillStyle = '#ff9a3c'; fg.beginPath(); fg.moveTo(bx - 12, by); fg.quadraticCurveTo(bx - 14, by - 24 * fl, bx + Math.sin(t * 13) * 4, by - 46 * fl); fg.quadraticCurveTo(bx + 14, by - 24 * fl, bx + 12, by); fg.closePath(); fg.fill();
        fg.fillStyle = '#5ab0ff'; fg.beginPath(); fg.moveTo(bx - 7, by); fg.quadraticCurveTo(bx - 7, by - 15 * fl, bx + Math.sin(t * 19) * 2, by - 28 * fl); fg.quadraticCurveTo(bx + 7, by - 15 * fl, bx + 7, by); fg.closePath(); fg.fill();
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.moveTo(bx - 3.5, by); fg.quadraticCurveTo(bx - 3, by - 9, bx, by - 15 * fl); fg.quadraticCurveTo(bx + 3, by - 9, bx + 3.5, by); fg.closePath(); fg.fill(); fg.globalAlpha = 1;
        fg.restore();
        // 불꽃이 배터리 아랫면을 핥는 빛 (은박에 비친 주황)
        fg.globalAlpha = 0.2 + 0.1 * Math.sin(t * 11); fg.fillStyle = '#ffb050'; fg.beginPath(); fg.ellipse(158, BOT - 6, 50, 7, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 배터리 귀퉁이의 흰 김 한 줄 (연기? 수증기?)
      fg.strokeStyle = 'rgba(240,244,255,0.55)'; fg.lineWidth = 1.6; fg.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const u = ((t * 0.35 + k * 0.33) % 1), x0 = 232, y0 = 76; fg.globalAlpha = (1 - u) * 0.6; fg.beginPath(); fg.moveTo(x0 + Math.sin(u * 6) * 3, y0 - u * 10); fg.quadraticCurveTo(x0 + 6 + Math.sin(u * 5 + 1) * 6, y0 - 16 - u * 24, x0 + 2 + Math.sin(u * 4 + 2) * 10, y0 - 34 - u * 36); fg.stroke(); }
      fg.globalAlpha = 1;
      // 전압 숫자: 3.7에서 가끔 3.6으로 흔들린다
      { const v = (Math.floor(t * 4) % 11 === 0) ? '3.6' : '3.7'; fg.fillStyle = '#6ae0a0'; fg.font = NOTO(700, 13); fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.fillText(v, 326, 208); fg.font = NOTO(700, 6); fg.fillText('V', 338, 208); }
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#5af0a0'; fg.fillRect(278, 220, 6, 6); }
      // 보안경에 비친 불꽃이 일렁인다, 가운데 사람 이마의 땀
      for (const [x, y, r] of [[96, 96, 20], [178, 84, 24], [262, 98, 20]]) for (const lx of [x - r * 0.45, x + r * 0.45]) { fg.globalAlpha = 0.25 + 0.2 * Math.sin(t * 9 + lx); fg.fillStyle = '#fff2c0'; fg.beginPath(); fg.ellipse(lx, y - r * 0.3, r * 0.3, r * 0.16, 0, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
      { const u = (t * 0.3) % 1; fg.globalAlpha = u < 0.8 ? 0.9 : (1 - u) * 4.5; fg.fillStyle = '#cfe8ff'; fg.beginPath(); fg.ellipse(178 + 18, 64 + u * 20, 1.4, 2.4, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.torchCell = { w: 358, h: 240, setup: torchCell };
})(typeof globalThis !== 'undefined' ? globalThis : this);
