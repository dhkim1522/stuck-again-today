// 이벤트 한 컷: 특허 소송 (전용 그림, patent-suit). 수채화 펜 담채판, 358×240.
//   patentPapers: 밤의 연구실 책상. 오른쪽에서 들어온 손이 방금 뜯은 국제 우편 봉투(빨강·파랑 빗금 테)에서 꺼낸 두꺼운 소장을 들고 있다 — 겉장에 빨간 법원 인장과 "소장", 보낸 회사 이름 자리는 흐린 띠.
//   왼쪽 책상에는 돋보기 아래 똑같이 생긴 칩 둘이 나란히 놓였고 포스트잇 "우리 것" "경쟁사 것". 스탠드 불빛 하나, 창밖은 파란 밤.
// 읽혀야 하는 것: ① 두껍고 무거운 소장(인장·"소장") ② 나란히 놓인 똑같은 칩 둘 ③ 늦은 밤의 연구실.
// 구도 (ART_RULES.md "물건 사건"): 물건(소장 뭉치)을 크게, 다루는 손. 가장 밝은 곳은 스탠드 아래의 소장과 칩.
// 그림 속 글자: "소장", 포스트잇 "우리 것" "경쟁사 것". 회사 이름 없음. 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e2432';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function patentPapers(canvases, dpr) {
    const W = 358, H = 240, seed = 623;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // ── 방: 어두운 연구실. 가장자리는 종이로 남긴다 ──
    const room = smooth([[8, 10], [120, 6], [240, 9], [350, 7], [352, 120], [349, 232], [240, 236], [120, 233], [10, 234], [6, 120]], true, 8);
    P.wash(room, null, { a: 0.9, amp: 3, seg: 9, blooms: 0, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a2234'); g.addColorStop(0.5, '#2a3448'); g.addColorStop(0.62, '#4a3e38'); g.addColorStop(1, '#2a2220'); return g; } });
    // 창: 파란 밤, 건물 불빛 몇 점 (왼쪽 위)
    const win = R(22, 24, 96, 86);
    P.base(win, '#223a62', 0.5); P.wash(win, '#16284c', { a: 0.5, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(0, 24, 0, 110); g.addColorStop(0, '#0e1a3a'); g.addColorStop(1, '#3a5a8c'); return g; } });
    line(win, { c: '#0a0e18', w: 1.2, closed: true, gap: 0 }); line([[70, 24], [70, 110]], { c: '#0a0e18', w: 1, gap: 0 }); line([[22, 66], [118, 66]], { c: '#0a0e18', w: 1, gap: 0 });
    for (let i = 0; i < 18; i++) { const x = 28 + (i * 37) % 86, y = 70 + (i * 23) % 36; P.base(R(x, y, 2.2, 1.6), i % 3 ? '#f4d890' : '#c8e0f0', 0.1); }
    // 선반의 장비·책 (위 오른쪽, 어둡게)
    for (const [x, w, c] of [[196, 14, '#4a4a5a'], [212, 10, '#6a3a3a'], [224, 16, '#3a4a5a'], [242, 9, '#5a5a4a'], [253, 13, '#4a3a5a']]) { P.base(R(x, 30, w, 42), c, 0.3); line(R(x, 30, w, 42), { w: 0.6, closed: true, a: 0.5 }); }
    P.base(R(190, 72, 84, 3), '#5a5048', 0.3); line([[190, 72], [274, 72]], { w: 0.8, gap: 0 });
    P.base(R(276, 46, 48, 26), '#2a3038', 0.3); line(R(276, 46, 48, 26), { w: 0.7, closed: true, a: 0.6 }); P.base(R(280, 50, 40, 18), '#1a3a3a', 0.2);   // 꺼진 모니터 하나
    // ── 책상: 스탠드 불빛이 떨어진 자리가 밝다 ──
    const desk = [[0, 150], [W, 142], [W, 240], [0, 240]];
    P.base(desk, '#8a6a4c', 0.6); P.wash(desk, '#5a4030', { a: 0.55, amp: 1.2, gran: 0.1, grad: (t) => { const g = t.createRadialGradient(170, 190, 10, 170, 190, 190); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#2a1c16'); return g; } });
    line([[0, 150], [W, 142]], { w: 1, gap: 0 });
    P.wash(El(166, 186, 120, 44, 26), '#ffe2a0', { a: 0.5, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    // 스탠드 (위 가운데에서 들어온 갓)
    const shade = smooth([[132, 0], [204, 0], [214, 26], [122, 26]], true, 1);
    P.base(shade, '#2a4a3c', 0.5); P.wash(shade, '#1a3028', { a: 0.4, amp: 1 }); line(shade, { w: 1, closed: true });
    P.wash(El(168, 28, 40, 6, 18), '#fff4c8', { a: 0.8, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    P.wash(smooth([[128, 26], [208, 26], [300, 150], [40, 150]], true, 1), '#ffe8b0', { a: 0.22, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    // ── 칩 둘 (왼쪽 책상): 똑같이 생겼다. 검은 사각 패키지, 금빛 다리, 가운데 둥근 각인 ──
    function chip(x, y) {
      P.wash(El(x + 2, y + 15, 16, 5, 12), '#2a1c16', { a: 0.4, amp: 0.5, edge: 0 });
      for (let k = 0; k < 7; k++) { line([[x - 13 + k * 4.4, y - 11], [x - 13 + k * 4.4, y - 15]], { c: '#c8a040', w: 1, gap: 0 }); line([[x - 13 + k * 4.4, y + 11], [x - 13 + k * 4.4, y + 15]], { c: '#c8a040', w: 1, gap: 0 }); }
      P.base(R(x - 15, y - 11, 30, 22), '#1a1c22', 0.4); P.wash(R(x - 15, y - 11, 30, 22), '#3a3c48', { a: 0.4, amp: 0.5, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(x - 15, y - 11, x + 15, y + 11); g.addColorStop(0, '#5a5c68'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; } });
      line(R(x - 15, y - 11, 30, 22), { w: 0.9, closed: true, gap: 0 });
      P.base(El(x, y, 5, 5, 14), '#2a2c36', 0.2); line(El(x, y, 5, 5, 14), { c: '#8a8c98', w: 0.6, closed: true, gap: 0 }); P.base(El(x - 10, y - 7, 1.2, 1.2, 6), '#c8ccd8', 0.1);
      for (let k = 0; k < 3; k++) line([[x - 9, y + 6 + k * 1.6], [x - 2 + k * 2, y + 6 + k * 1.6]], { c: '#9a9ca8', w: 0.5, gap: 0, a: 0.7 });
    }
    chip(70, 186); chip(126, 190);
    // 돋보기 (오른쪽 칩 위에 비스듬히): 둥근 테와 손잡이, 유리 안은 조금 밝다
    P.wash(El(126, 190, 22, 22, 22), '#ffffff', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    line(El(126, 190, 23, 23, 26), { c: '#2a2a30', w: 3.2, closed: true, gap: 0, a: 0.95 }); line(El(126, 190, 21, 21, 26), { c: '#8a8c98', w: 0.7, closed: true, gap: 0, a: 0.7 });
    line(smooth([[142, 206], [168, 232]], false, 2), { c: '#2a2a30', w: 5, gap: 0, a: 0.95 }); line(smooth([[143, 207], [167, 231]], false, 2), { c: '#6a4a3a', w: 2.4, gap: 0, a: 0.9 });
    // 포스트잇 둘: 노랑 "우리 것", 분홍 "경쟁사 것"
    const note = (x, y, c, txt) => { const q = smooth([[x, y], [x + 32, y - 1], [x + 33, y + 17], [x + 1, y + 18]], true, 1); P.wash(smooth([[x + 2, y + 2], [x + 34, y + 1], [x + 35, y + 19], [x + 3, y + 20]], true, 1), '#2a1c16', { a: 0.3, amp: 0.5, edge: 0 }); P.base(q, c, 0.4); line(q, { w: 0.6, closed: true, a: 0.6 }); P.text(txt, x + 16.5, y + 12.5, NOTO(700, 7.5), '#2a2a3a', { mode: 'source-over', a: 0.95, align: 'center' }); };
    note(50, 158, '#f8e880', '우리 것'); note(110, 160, '#f8b8c8', '경쟁사 것');
    // ── 국제 우편 봉투 (뜯긴 채 책상에): 빨강·파랑 빗금 테, 우표 자리, 보낸 이는 흐린 띠 ──
    const env = smooth([[196, 164], [336, 156], [340, 222], [200, 232]], true, 1);
    P.wash(smooth([[200, 168], [340, 160], [344, 226], [204, 236]], true, 1), '#1a120e', { a: 0.4, amp: 1, edge: 0 });
    P.base(env, '#f2ede2', 0.5); P.wash(env, '#d8d0c0', { a: 0.3, amp: 0.8, gran: 0.08 }); line(env, { w: 0.9, closed: true });
    for (let k = 0; k < 14; k++) { const u = k / 14, x0 = 196 + u * 140, y0 = 164 - u * 8; P.base(smooth([[x0, y0], [x0 + 6, y0 - 0.4], [x0 + 4, y0 + 5], [x0 - 2, y0 + 5.4]], true, 1), k % 2 ? '#d8342c' : '#2a4ab8', 0.2); const x1 = 200 + u * 140, y1 = 232 - u * 10; P.base(smooth([[x1, y1], [x1 + 6, y1 - 0.4], [x1 + 4, y1 - 5], [x1 - 2, y1 - 4.6]], true, 1), k % 2 ? '#2a4ab8' : '#d8342c', 0.2); }
    P.base(R(306, 170, 20, 16), '#c8d8e8', 0.3); line(R(306, 170, 20, 16), { w: 0.6, closed: true, gap: 0.3, a: 0.6 }); for (let k = 0; k < 3; k++) line(El(316, 178, 7 - k * 2, 7 - k * 2, 14), { c: '#4a5a8a', w: 0.5, closed: true, gap: 0.5, a: 0.5 });   // 우표와 소인
    P.base(R(214, 186, 56, 3), '#9a9690', 0.4); P.base(R(214, 194, 40, 3), '#b4b0a8', 0.4);   // 보낸 이 (흐린 띠)
    line(smooth([[196, 164], [230, 176], [336, 156]], false, 3), { w: 0.8, a: 0.6, gap: 0.1 });   // 뜯긴 뚜껑 자국
    // ── 소장 뭉치 (크게, 오른쪽 가운데): 두꺼운 종이 더미, 옆면의 줄, 겉장의 제목·인장·흐린 글줄 ──
    const dx = 232, dy = 92, dw = 96, dh = 118, th = 14;   // 겉장 왼쪽 위, 크기, 두께
    const side = smooth([[dx, dy + dh], [dx + dw, dy + dh], [dx + dw + th * 0.5, dy + dh + th], [dx + th * 0.5, dy + dh + th]], true, 1);
    P.base(side, '#e8e0cc', 0.4); P.wash(side, '#b8ac94', { a: 0.5, amp: 0.6, gran: 0.12 }); line(side, { w: 0.8, closed: true });
    for (let k = 1; k < th; k += 1.4) line([[dx + k * 0.5, dy + dh + k], [dx + dw + k * 0.5, dy + dh + k]], { c: '#8a8070', w: 0.4, gap: 0.05, a: 0.55 });
    const rside = smooth([[dx + dw, dy], [dx + dw + th * 0.5, dy + th], [dx + dw + th * 0.5, dy + dh + th], [dx + dw, dy + dh]], true, 1);
    P.base(rside, '#d8d0bc', 0.4); P.wash(rside, '#a89c84', { a: 0.5, amp: 0.6, gran: 0.1 }); line(rside, { w: 0.8, closed: true });
    const cover = R(dx, dy, dw, dh);
    P.base(cover, '#faf6ec', 0.5); P.wash(cover, '#ece4d2', { a: 0.35, amp: 0.8, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(dx, dy, dx + dw, dy + dh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c8bca4'); return g; } });
    line(cover, { w: 1.1, closed: true });
    // 겉장: 위에 보낸 법원 이름 자리(흐린 띠), 가운데 큰 "소장", 아래 작은 글줄 띠, 빨간 인장
    P.base(R(dx + 14, dy + 10, 68, 4), '#8a8680', 0.4); P.base(R(dx + 24, dy + 17, 48, 3), '#aaa6a0', 0.4);
    P.text('소장', dx + dw / 2, dy + 56, NOTO(900, 24), '#1e2432', { mode: 'source-over', a: 0.96, align: 'center' });
    line([[dx + 26, dy + 62], [dx + dw - 26, dy + 62]], { w: 1, gap: 0 });
    for (let k = 0; k < 4; k++) P.base(R(dx + 12, dy + 72 + k * 7, 72 - (k % 2) * 18, 2.4), '#a8a49c', 0.4);
    { const sx = dx + 24, sy = dy + 96; P.wash(El(sx, sy, 13, 13, 22), '#d8342c', { a: 0.75, amp: 1, gran: 0.12, edge: 0.4 }); line(El(sx, sy, 13, 13, 22), { c: '#a8201c', w: 0.9, closed: true, gap: 0.2, a: 0.8 }); line(El(sx, sy, 9, 9, 18), { c: '#a8201c', w: 0.6, closed: true, gap: 0.3, a: 0.7 }); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; line([[sx + Math.cos(a) * 5, sy + Math.sin(a) * 5], [sx + Math.cos(a + 2.5) * 5, sy + Math.sin(a + 2.5) * 5]], { c: '#f8e8e0', w: 1, gap: 0, a: 0.9 }); } }
    // 포스트잇 색인 탭 (오른쪽 옆면에 삐죽 나온 것들: 소송 서류의 두께)
    for (let k = 0; k < 6; k++) { const y = dy + 16 + k * 16; P.base(R(dx + dw + th * 0.5 - 1, y + k * 0.9, 9, 7), ['#f8e880', '#f8b8c8', '#a8e0f0', '#c8f0a8', '#f8c890', '#d8c8f8'][k], 0.3); line(R(dx + dw + th * 0.5 - 1, y + k * 0.9, 9, 7), { w: 0.5, closed: true, a: 0.5 }); }
    // ── 손 (오른쪽 아래에서 들어와 뭉치의 아래 귀퉁이를 받쳐 든다): 흰 셔츠 소매, 손가락 넷이 겉장 위로 ──
    const SKIN = '#f0c8a8', SKIN2 = '#d8a080';
    const sleeve = smooth([[318, 240], [312, 232], [330, 222], [358, 226], [358, 240]], true, 3);
    P.base(sleeve, '#e8eef6', 0.5); P.wash(sleeve, '#b8c4d4', { a: 0.4, amp: 1, gran: 0.06 }); line(sleeve, { w: 0.9, closed: true });
    line(smooth([[314, 233], [334, 226], [356, 230]], false, 3), { w: 0.7, a: 0.6 });   // 소맷단
    const palm = smooth([[280, 236], [278, 220], [288, 212], [314, 210], [330, 214], [334, 226], [326, 238], [300, 240]], true, 3);
    P.base(palm, SKIN, 0.5); P.wash(palm, SKIN2, { a: 0.4, amp: 0.8, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(278, 210, 334, 238); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08868'); return g; } }); line(palm, { w: 0.9, closed: true });
    // 손가락 넷: 뭉치 아래 귀퉁이를 받쳐 들어, 겉장 아래 가장자리를 넘어 종이 위에 놓인다
    for (let k = 0; k < 4; k++) {
      const x0 = 283 + k * 10, y0 = 216 - k * 1.5, len = 16 - k * 1.2;
      const f = smooth([[x0 - 3.5, y0], [x0 - 3.8, y0 - len * 0.6], [x0 - 1.5, y0 - len], [x0 + 2.2, y0 - len], [x0 + 3.8, y0 - len * 0.6], [x0 + 3.5, y0]], true, 2);
      P.base(f, SKIN, 0.4); P.wash(f, SKIN2, { a: 0.3, amp: 0.5, gran: 0.05 }); line(f, { w: 0.8, closed: true });
      line([[x0 - 3, y0 - len * 0.5], [x0 + 3, y0 - len * 0.5]], { w: 0.5, a: 0.5, gap: 0 });
      P.base(El(x0 + 0.3, y0 - len + 2.4, 1.8, 1.4, 8), '#fbe8e0', 0.2);   // 손톱
    }
    // 엄지는 뭉치 뒤 (옆면 위로 끝만)
    const thumb = smooth([[330, 216], [336, 204], [340, 194], [336, 190], [330, 196], [324, 210]], true, 2);
    P.base(thumb, SKIN, 0.4); line(thumb, { w: 0.8, closed: true });
    // 뭉치가 책상에 드리운 그림자와 손 그림자
    P.wash(smooth([[dx - 10, dy + dh + th + 2], [dx + dw + 6, dy + dh + th + 4], [dx + dw + 2, dy + dh + th + 16], [dx - 14, dy + dh + th + 12]], true, 2), '#1a120e', { a: 0.4, amp: 1.5, edge: 0.2 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 스탠드 불빛이 미세하게 떨리고, 돋보기 유리에 빛이 돌고, 인장이 번쩍, 불빛 속 먼지
      const fl = 0.5 + 0.5 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
      fg.globalAlpha = 0.06 + 0.05 * fl; fg.fillStyle = '#ffe8b0'; fg.beginPath(); fg.ellipse(166, 186, 124, 46, 0, 0, 7); fg.fill();
      const ga = (t * 0.9) % (Math.PI * 2);
      fg.globalAlpha = 0.5; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.6; fg.beginPath(); fg.arc(126, 190, 18, ga, ga + 0.9); fg.stroke();
      const sp = (t % 4.2); if (sp < 0.25) { fg.globalAlpha = 0.7 * (1 - sp / 0.25); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(304 - 6 + sp * 40, 188 - 4, 2.2, 0, 7); fg.fill(); }
      for (let i = 0; i < 10; i++) { const u = ((t * 0.05 + i / 10) % 1), x = 100 + i * 16 + Math.sin(t * 0.6 + i * 2) * 6, y = 40 + u * 110; fg.globalAlpha = 0.25 * Math.sin(u * Math.PI); fg.fillStyle = '#fff4d0'; fg.fillRect(x, y, 1.2, 1.2); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.patentPapers = { w: 358, h: 240, setup: patentPapers };
})(typeof globalThis !== 'undefined' ? globalThis : this);
