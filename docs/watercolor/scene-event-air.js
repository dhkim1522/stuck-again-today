// 이벤트 한 컷: 공항 (항공·여행 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 관광객 증가, 새 노선, 결항처럼 "사람들이 떠나거나 못 떠난다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 출발 안내판의 줄마다 상태가 다르다(탑승 중, 지연, 결항). 여행 가방을 든 사람이 그것을 올려다본다. 창밖에는 비행기.
// 구도: 앞에 여행 가방과 사람(뒷모습, 크게) → 출발 안내판 → 큰 창과 비행기 → 하늘. 가장 밝은 곳은 창밖 하늘과 비행기 몸통.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a3048';

  // 출발 안내판: [시각, 가는 곳(가상의 이름), 상태]
  const FLIGHTS = [['09:10', '남쪽섬', 0], ['09:25', '큰나라', 1], ['09:40', '달빛섬', 0], ['10:05', '먼나라', 2], ['10:20', '휴양지', 1]];
  const STATE = [['탑승 중', '#6ae090'], ['지연', '#ffc24a'], ['결항', '#ff6b5e']];

  function airGate(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 251);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 252);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 창밖 하늘: 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 10, 0, 150); g.addColorStop(0, '#5a9ae0'); g.addColorStop(0.6, '#a8d4f0'); g.addColorStop(1, '#f6e2c0'); return g; } });
    for (const [x, y, rx, ry] of [[250, 40, 44, 9], [290, 52, 30, 7], [150, 64, 36, 6]]) { P.base(El(x, y, rx, ry, 22), '#fbfaf4', 2.5); P.wash(El(x + 4, y + 3, rx * 0.8, ry * 0.6, 18), '#b8c8e8', { a: 0.4, amp: 1.5, edge: 0.2 }); }
    // 활주로와 먼 관제탑
    fill(R(4, 126, 350, 26), '#9aa4b4', { a: 0.6 }); line([[6, 126], [352, 126]], { w: 0.6, a: 0.6 });
    fill(R(326, 84, 6, 42), '#8a94a8', { a: 0.7 }); fill([[320, 76], [338, 76], [336, 86], [322, 86]], '#6a7890', { a: 0.8 }); P.ink([[320, 76], [338, 76], [336, 86], [322, 86], [320, 76]], { w: 0.6, a: 0.7 });

    // ── 비행기 (오른쪽을 본다) ──
    const body = smooth([[168, 116], [176, 104], [200, 98], [292, 98], [318, 104], [330, 112], [318, 121], [292, 124], [200, 124], [178, 122]], true, 5);
    P.wash(El(250, 131, 84, 5, 20), '#3a4460', { a: 0.4, amp: 1, edge: 0.1 });
    P.base(body, '#fdfdfb', 0.6); P.wash(smooth([[178, 118], [200, 118], [292, 118], [322, 114], [318, 121], [292, 124], [200, 124], [178, 122]], true, 4), '#b4c4dc', { a: 0.5, amp: 0.5 });
    fill([[176, 104], [162, 72], [176, 72], [202, 98]], '#18a48c', { a: 0.9 }); P.ink([[176, 104], [162, 72], [176, 72], [202, 98]], { w: 1 });           // 꼬리 날개
    P.base(El(176, 84, 4.5, 4.5, 14), '#ffe070', 0.2); P.base(El(178, 82.6, 4, 4, 14), '#18a48c', 0.2);
    fill([[228, 116], [262, 116], [236, 134], [214, 134]], '#dfe6f0', { a: 0.6 }); P.ink([[228, 116], [214, 134], [236, 134], [262, 116]], { w: 0.9 });       // 주 날개
    fill(R(232, 126, 16, 8), '#70788c', { a: 0.9 }); P.inkRect(232, 126, 16, 8, { w: 0.7 });
    line(body.concat([body[0]]), { w: 1.1 });
    for (let x = 208; x < 300; x += 9) { P.base(R(x, 106, 4, 5), '#3a5a8c', 0.2); }
    P.base([[306, 104], [318, 105], [322, 110], [306, 110]], '#3a5a8c', 0.3);
    line([[200, 114], [296, 114]], { c: '#18a48c', w: 1.4, gap: 0 });
    for (const x of [222, 296]) { line([[x, 124], [x, 131]], { w: 1.2 }); fill(El(x, 132, 3, 3, 10), '#2a3048', { a: 0.95 }); }

    // ── 창틀 ──
    for (const x of [16, 100, 184, 268, 340]) { fill(R(x, 12, 5, 142), '#55607a', { a: 0.85 }); line([[x, 12], [x, 154]], { w: 0.7 }); line([[x + 5, 12], [x + 5, 154]], { w: 0.7 }); }
    fill(R(6, 150, 346, 8), '#55607a', { a: 0.9 }); line([[6, 150], [352, 150]], { w: 0.9 });
    for (const x of [40, 124, 290]) P.wash([[x, 14], [x + 10, 14], [x - 22, 150], [x - 32, 150]], '#ffffff', { a: 0.2, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });

    // ── 바닥: 반들반들하다 ──
    const floor = smooth([[4, 158], [120, 157], [240, 159], [354, 157], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(floor, null, 1.2);
    P.wash(floor, null, { a: 0.8, amp: 1.5, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(0, 158, 0, 236); g.addColorStop(0, '#c8d0dc'); g.addColorStop(1, '#8a94ac'); return g; } });
    for (const x of [58, 142, 226, 310]) P.wash([[x - 24, 160], [x + 24, 160], [x + 38, 232], [x - 38, 232]], '#eef6ff', { a: 0.3, mode: 'screen', amp: 1.2, edge: 0, gran: 0 });
    // 줄 세우는 띠
    for (const x of [236, 286, 336]) { fill(R(x, 168, 3, 26), '#55607a', { a: 0.9 }); fill(El(x + 1.5, 195, 5, 2, 10), '#55607a', { a: 0.9 }); }
    line([[237, 171], [287, 171]], { c: '#c8443c', w: 2.2, gap: 0 }); line([[287, 171], [337, 171]], { c: '#c8443c', w: 2.2, gap: 0 });

    // ── 출발 안내판 (글자와 상태는 frame에서 깜빡인다) ──
    line([[52, 12], [52, 24]], { w: 1.2 }); line([[154, 12], [154, 24]], { w: 1.2 });
    const board = R(26, 24, 154, 84);
    P.base(board, '#101430', 0.8); P.base(R(26, 24, 154, 14), '#1d2460', 0.4);
    P.text('출발', 32, 35, '700 10px "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.95 });
    FLIGHTS.forEach(([time, city], i) => {
      const y = 40 + i * 13.4;
      P.text(time, 32, y + 10, '700 9px "Noto Sans KR", sans-serif', '#aab4e0', { mode: 'source-over', a: 0.95 });
      P.text(city, 66, y + 10, '700 9px "Noto Sans KR", sans-serif', '#e8ecff', { mode: 'source-over', a: 0.95 });
      if (i) P.ink([[28, y], [178, y]], { c: '#2a3070', w: 0.6, gap: 0, a: 1 });
    });
    P.inkRect(26, 24, 154, 84, { c: '#05061a', w: 1.5 }); P.ink([[27, 25], [179, 25]], { c: '#8a8ec0', w: 1, gap: 0 });

    // ── 뒤쪽의 다른 여행객 (작게) ──
    function small(x, c, bag) {
      fill(R(x - 4, 178, 4, 16), '#2a3048', { a: 0.9 }); fill(R(x + 1, 178, 4, 16), '#2a3048', { a: 0.9 });
      const b = smooth([[x - 8, 180], [x - 8, 162], [x - 4, 156], [x + 4, 156], [x + 8, 162], [x + 8, 180]], false, 4);
      fill(b, c, { a: 0.88 }); line(b, { w: 0.8 });
      P.base(El(x, 150, 5, 5.5, 14), '#3a2a34', 0.3); P.ink(El(x, 150, 5, 5.5, 14), { w: 0.7, closed: true });
      fill(R(x + 11, 176, 10, 16), bag, { a: 0.9 }); P.inkRect(x + 11, 176, 10, 16, { w: 0.7 }); line([[x + 13, 176], [x + 13, 166], [x + 9, 166]], { w: 0.8 });
    }
    small(256, '#d8a03a', '#3f78c8'); small(306, '#8a5cc0', '#2f8a5c');

    // ── 앞: 여행 가방을 든 사람 (뒷모습, 안내판을 올려다본다) ──
    const px = 122;
    for (const dx of [-11, 3]) { fill(R(px + dx, 196, 9, 44), '#2f3a66', { a: 0.9 }); P.inkRect(px + dx, 196, 9, 44, { w: 0.8 }); }
    const coat = smooth([[px - 24, 206], [px - 23, 160], [px - 16, 144], [px - 6, 138], [px + 6, 138], [px + 16, 144], [px + 23, 160], [px + 24, 206]], false, 5);
    fill(coat, '#f2c230', { a: 0.9, blooms: 1 }); P.wash([[px + 6, 140], [px + 23, 160], [px + 24, 206], [px + 8, 206]], '#b8861c', { a: 0.4, amp: 0.6 }); line(coat, { w: 1.1 }); line([[px - 24, 206], [px + 24, 206]], { w: 0.9 });
    fill(smooth([[px - 12, 150], [px + 12, 150], [px + 14, 186], [px - 14, 186]], true, 3), '#5a6a8e', { a: 0.9 }); P.ink(smooth([[px - 12, 150], [px + 12, 150], [px + 14, 186], [px - 14, 186]], true, 3), { w: 0.9, closed: true }); line([[px - 8, 160], [px + 8, 160]], { w: 0.6, a: 0.6 });   // 배낭
    const head = El(px, 124, 13, 14, 24);
    P.base(head, '#2a2230', 0.5); P.ink(head, { c: INK, w: 1, closed: true });
    P.base(El(px - 13, 127, 3, 4.5, 10), '#f0c8a4', 0.3); P.base(El(px + 13, 127, 3, 4.5, 10), '#f0c8a4', 0.3);
    fill(smooth([[px - 15, 118], [px - 10, 108], [px, 105], [px + 10, 108], [px + 15, 118]], false, 5).concat([[px + 16, 121], [px - 16, 121]]), '#c8443c', { a: 0.9 });   // 모자
    // 손잡이를 쥔 팔과 큰 여행 가방
    P.ink(smooth([[px + 20, 160], [px + 30, 178], [px + 38, 186]], false, 6), { c: '#f2c230', w: 8, gap: 0, a: 1 }); line(smooth([[px + 23, 157], [px + 33, 175], [px + 41, 183]], false, 6), { w: 0.8 });
    line([[px + 40, 184], [px + 40, 200]], { w: 1.6 }); line([[px + 54, 184], [px + 54, 200]], { w: 1.6 }); line([[px + 40, 184], [px + 54, 184]], { w: 2 });
    const bag = smooth([[px + 30, 200], [px + 64, 200], [px + 66, 204], [px + 66, 236], [px + 28, 236], [px + 28, 204]], true, 3);
    fill(bag, '#d8443c', { a: 0.9, blooms: 1 }); P.wash(R(px + 52, 201, 14, 35), '#8a2030', { a: 0.4, amp: 0.5 }); P.ink(bag, { w: 1.1, closed: true });
    for (const x of [px + 38, px + 47, px + 56]) line([[x, 202], [x, 235]], { w: 0.6, a: 0.6 });
    fill(R(px + 33, 210, 12, 9), '#fbf8ea', { a: 0.3 }); P.inkRect(px + 33, 210, 12, 9, { w: 0.6 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 11);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 안내판의 상태: 지연과 결항은 깜빡인다
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = '700 9px "Noto Sans KR", sans-serif';
      FLIGHTS.forEach(([, , st], i) => {
        const y = 40 + i * 13.4, [label, c] = STATE[st];
        if (st && !(Math.floor(t * 1.6 + i) & 1)) return;
        fg.fillStyle = c; fg.shadowColor = c; fg.shadowBlur = 4; fg.fillText(label, 174, y + 10);
      });
      fg.shadowBlur = 0;
      // 멀리 떠오르는 비행기
      const u = (t % 16) / 16, ax = 196 + u * 160, ay = 92 - u * 62;
      fg.save(); fg.translate(ax, ay); fg.rotate(-0.2); fg.fillStyle = '#fdfdfb'; fg.strokeStyle = INK; fg.lineWidth = 0.6;
      fg.beginPath(); fg.ellipse(0, 0, 7, 1.6, 0, 0, 7); fg.fill(); fg.stroke(); fg.beginPath(); fg.moveTo(-1, 0); fg.lineTo(-4, 4); fg.lineTo(1, 0.5); fg.fill(); fg.stroke(); fg.beginPath(); fg.moveTo(-6, -0.5); fg.lineTo(-8, -3.5); fg.lineTo(-4.5, -0.5); fg.fill(); fg.stroke();
      fg.restore();
      // 날개 끝의 깜빡이는 등
      if (Math.floor(t * 1.4) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(215, 134, 1.6, 0, 7); fg.fill(); }
      if (Math.floor(t * 1.4 + 0.5) & 1) { fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(163, 72, 1.5, 0, 7); fg.fill(); }
      // 여행 가방의 꼬리표가 흔들린다
      const sw = Math.sin(t * 2.2) * 2.5;
      fg.strokeStyle = INK; fg.lineWidth = 0.8; fg.beginPath(); fg.moveTo(176, 186); fg.lineTo(178 + sw, 194); fg.stroke();
      fg.fillStyle = '#fbf8ea'; fg.fillRect(175 + sw, 194, 7, 9); fg.strokeRect(175 + sw, 194, 7, 9);
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.airGate = { w: 358, h: 240, setup: airGate };
})(typeof globalThis !== 'undefined' ? globalThis : this);
