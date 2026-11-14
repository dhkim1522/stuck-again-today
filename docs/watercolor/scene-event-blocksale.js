// 이벤트 한 컷: 대주주 매각 (전용 그림). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 장이 끝난 저녁, 노을 진 큰 창 앞에 뒷모습의 회장이 전화를 들고 섰다. 책상 위에는 서명한 "주식 매매 계약서", 옆에는 꾸려 둔 여행 가방.
// 구도 (ART_RULES.md "사람 사건", 틀 안의 틀): 창이 화면 위 3분의 2, 그 앞에 역광의 실루엣을 크게. 가장 밝은 곳은 창의 노을. 단서는 계약서와 가방 둘뿐.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2c2234';

  function chairmanDusk(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 441);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 442);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 어두운 회장실: 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#3a2a44'); g.addColorStop(0.6, '#4a3044'); g.addColorStop(1, '#2a1c2c'); return g; } });

    // ── 창: 노을 진 도시 ──
    const wx = 26, wy = 16, ww = 306, wh = 142;
    P.base(R(wx, wy, ww, wh), '#fbf8f1', 0.6);
    P.wash(R(wx, wy, ww, wh), null, { a: 0.9, amp: 1, edge: 0.2, blooms: 4, gran: 0.15, grad: (t) => { const g = t.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#5a3a7a'); g.addColorStop(0.35, '#d86a6a'); g.addColorStop(0.62, '#f8b060'); g.addColorStop(0.8, '#ffe0a0'); g.addColorStop(1, '#e8c090'); return g; } });
    // 해
    P.wash(El(236, wy + 98, 30, 30, 30), '#fff0c0', { a: 0.9, mode: 'screen', amp: 1, edge: 0, gran: 0 }); P.wash(El(236, wy + 98, 16, 16, 24), '#ffffff', { a: 0.9, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    // 가로로 길게 흐르는 구름
    for (const [x, y, w] of [[40, 40, 90], [150, 30, 70], [230, 52, 100], [60, 70, 60], [280, 84, 50]]) P.wash(smooth([[x, y], [x + w * 0.5, y - 4], [x + w, y + 1], [x + w * 0.7, y + 7], [x + w * 0.2, y + 6]], true, 4), '#5a3a6a', { a: 0.35, amp: 1.5, edge: 0.2 });
    // 멀리 도시: 먼 것은 옅은 보라, 가까운 것은 짙은 남색
    const far = []; for (let x = wx; x < wx + ww; x += 9 + (x % 7)) far.push([x, wy + 106 - (3 + (x * 13) % 22)]);
    const skyline = [[wx, wy + 128]].concat(far.flatMap(([x, y], i) => [[x, y], [x + 7 + (i % 3) * 2, y]])).concat([[wx + ww, wy + 128]]);
    P.wash(skyline.concat([[wx + ww, wy + wh], [wx, wy + wh]]), '#8a5a8a', { a: 0.6, amp: 0.5, gran: 0.05 });
    const near = []; for (let x = wx - 4; x < wx + ww; x += 14 + (x % 11)) near.push([x, wy + 134 - (2 + (x * 7) % 26)]);
    const sk2 = [[wx, wy + wh]].concat(near.flatMap(([x, y], i) => [[x, y], [x + 11 + (i % 4) * 3, y]])).concat([[wx + ww, wy + wh]]);
    P.base(sk2, '#2a1c3c', 0.5); P.wash(sk2, '#1c1430', { a: 0.6, amp: 0.5 });
    for (let k = 0; k < 60; k++) { const x = wx + 6 + ((k * 37) % (ww - 12)), y = wy + 112 + ((k * 13) % 26); P.dab(x, y, 1, 1.2, k % 4 ? '#ffd890' : '#8ac8ff', 0.9); }
    // 창틀
    P.inkRect(wx, wy, ww, wh, { w: 1.4 }); for (const x of [wx + 102, wx + 204]) line([[x, wy], [x, wy + wh]], { w: 1.2 }); line([[wx, wy + 70], [wx + ww, wy + 70]], { w: 1 });
    fill(R(wx - 6, wy + wh, ww + 12, 8), '#5a3c44', { a: 0.9 }); line([[wx - 6, wy + wh + 8], [wx + ww + 6, wy + wh + 8]], { w: 1 });

    // ── 회장: 역광의 뒷모습, 전화를 귀에 ──
    const cx = 150;
    const body = smooth([[cx - 62, 244], [cx - 60, 190], [cx - 54, 150], [cx - 36, 126], [cx - 12, 116], [cx + 12, 116], [cx + 36, 126], [cx + 54, 150], [cx + 60, 190], [cx + 62, 244]], false, 6);
    P.base(body, '#241a2c', 0.6); P.wash(body, '#120c1a', { a: 0.5, amp: 0.8, gran: 0.04 });
    P.ink(smooth([[cx - 54, 150], [cx - 36, 126], [cx - 12, 116], [cx + 12, 116], [cx + 36, 126], [cx + 54, 150]], false, 6), { c: '#ffb878', w: 1.6, gap: 0.03, a: 0.9 });     // 어깨의 테두리 빛
    line([[cx, 118], [cx, 244]], { c: '#4a3a50', w: 0.8, a: 0.6 });
    const head = El(cx, 92, 20, 23, 26);
    P.base(head, '#1c1420', 0.5); P.ink(smooth([[cx - 20, 92], [cx - 15, 74], [cx, 69], [cx + 15, 74], [cx + 20, 92]], false, 5), { c: '#ffb878', w: 1.4, gap: 0.03, a: 0.9 });
    P.ink(smooth([[cx - 12, 76], [cx - 4, 72], [cx + 6, 73]], false, 4), { c: '#8a8ab0', w: 1.2, gap: 0, a: 0.7 });                                                 // 희끗한 머리 결
    P.base(smooth([[cx - 10, 108], [cx + 10, 108], [cx + 12, 122], [cx - 12, 122]], true, 3), '#1c1420', 0.5);                                                       // 목
    // 오른팔: 전화를 귀에
    P.ink(smooth([[cx + 52, 160], [cx + 66, 130], [cx + 48, 104], [cx + 26, 96]], false, 6), { c: '#241a2c', w: 15, gap: 0, a: 1, wob: 0.3 });
    P.ink(smooth([[cx + 52, 154], [cx + 64, 128], [cx + 48, 106]], false, 6), { c: '#ffb878', w: 1, gap: 0.05, a: 0.6 });
    P.base(El(cx + 24, 96, 5, 5, 12), '#f2c4a0', 0.3); P.base(R(cx + 16, 84, 7, 16), '#0e0c18', 0.3); P.inkRect(cx + 16, 84, 7, 16, { c: '#6a6a90', w: 0.6 });
    // 왼손: 뒷짐 대신 주머니
    P.ink(smooth([[cx - 52, 160], [cx - 62, 190], [cx - 54, 206]], false, 5), { c: '#241a2c', w: 14, gap: 0, a: 1, wob: 0.3 });

    // ── 책상: 계약서와 펜, 도장 ──
    const desk = [[6, 182], [352, 182], [352, 236], [6, 236]];
    P.base(desk, '#4a2c24', 0.8); P.wash(desk, '#2c1a1c', { a: 0.5, amp: 1, gran: 0.08 }); line([[6, 182], [352, 182]], { w: 1 });
    P.wash(El(80, 182, 90, 6, 20), '#ffb878', { a: 0.2, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    const doc = [[30, 192], [132, 186], [140, 232], [36, 238]];
    P.wash([[36, 198], [138, 192], [146, 238], [42, 244]], '#0e0810', { a: 0.4, amp: 1, edge: 0.1 });
    P.base(doc, '#fbf6ea', 0.5); line(doc.concat([doc[0]]), { w: 1 });
    const g = P.ctx; g.save(); g.translate(40, 204); g.rotate(-0.06);
    g.fillStyle = INK; g.globalAlpha = 0.95; g.font = '700 9px "Noto Sans KR", sans-serif'; g.fillText('주식 매매 계약서', 0, 0);
    g.globalAlpha = 0.5; g.lineWidth = 0.6; g.strokeStyle = INK; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 8 + k * 6); g.lineTo(80 - (k % 2) * 20, 8 + k * 6); g.stroke(); }
    g.globalAlpha = 0.9; g.font = '500 6px "Noto Sans KR", sans-serif'; g.fillText('매도인', 0, 30); g.beginPath(); g.moveTo(24, 31); g.lineTo(86, 31); g.stroke();
    g.strokeStyle = '#2c2a6c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(30, 29); g.bezierCurveTo(40, 18, 46, 34, 56, 24); g.bezierCurveTo(62, 20, 66, 30, 76, 24); g.stroke();   // 서명
    g.restore();
    P.base(El(118, 222, 7, 7, 14), '#d8403c', 0.4); P.text('印', 118, 225, '700 8px "Noto Sans KR", sans-serif', '#fbf6ea', { mode: 'source-over', a: 0.95, align: 'center' });   // 도장
    P.ink([[150, 196], [196, 222]], { c: '#1c1c34', w: 3.6, gap: 0, a: 1 }); P.ink([[196, 222], [202, 225]], { c: '#c8ccd8', w: 2, gap: 0 });                                        // 만년필
    P.base(El(214, 206, 9, 9, 14), '#6a2a2c', 0.4); P.ink(El(214, 206, 9, 9, 14), { w: 0.9, closed: true }); P.base(El(214, 206, 5, 5, 12), '#d8403c', 0.3);                              // 인주
    // ── 여행 가방: 바닥에 세워 둠 ──
    const bag = smooth([[262, 128], [330, 128], [334, 134], [334, 232], [330, 238], [262, 238], [258, 232], [258, 134]], true, 2);
    P.base(bag, '#8a3a3c', 0.6); P.wash(smooth([[300, 130], [334, 134], [334, 232], [300, 236]], true, 2), '#4a1c22', { a: 0.5, amp: 0.8 }); P.ink(bag, { w: 1.1, closed: true });
    for (const x of [280, 296, 312]) line([[x, 130], [x, 236]], { c: '#3a1418', w: 0.8, a: 0.6 });
    fill(R(286, 110, 20, 18), '#2a2230', { a: 0.9 }); line([[290, 112], [290, 128]], { c: '#8a8ab0', w: 1 }); line([[302, 112], [302, 128]], { c: '#8a8ab0', w: 1 }); line([[290, 112], [302, 112]], { c: '#8a8ab0', w: 1.4 });   // 손잡이
    P.base(R(266, 150, 22, 14), '#f6e8c0', 0.3); P.inkRect(266, 150, 22, 14, { w: 0.7 }); P.text('ICN', 277, 160, '700 7px "Noto Sans KR", sans-serif', INK, { a: 0.9, align: 'center' });                                           // 꼬리표
    for (const y of [236]) { P.base(El(268, y + 2, 4, 3, 10), '#1c1420', 0.3); P.base(El(324, y + 2, 4, 3, 10), '#1c1420', 0.3); }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 44);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.save(); fg.beginPath(); fg.rect(wx, wy, ww, wh); fg.clip();
      // 비행기가 노을을 가로지른다 (40초에 한 번)
      const ax = wx + ((t * 9) % 420) - 60, ay = wy + 36 + Math.sin(t * 0.3) * 2;
      fg.fillStyle = '#2a1c3c'; fg.fillRect(ax, ay, 7, 1.6); if (Math.floor(t * 3) & 1) { fg.fillStyle = '#ff6a5a'; fg.fillRect(ax + 7, ay, 1.6, 1.6); }
      // 도시의 창이 하나씩 켜진다
      for (let k = 0; k < 24; k++) { if (((t * 0.7 + k * 0.37) % 6) < 3) continue; const x = wx + 10 + ((k * 41) % (ww - 20)), y = wy + 116 + ((k * 17) % 22); fg.fillStyle = k % 3 ? '#ffe0a0' : '#9ad8ff'; fg.fillRect(x, y, 1.6, 1.8); }
      // 해가 천천히 내려앉는다 (빛이 숨 쉬듯)
      fg.globalAlpha = 0.08 + 0.05 * Math.sin(t * 0.8); fg.fillStyle = '#ffe8b0'; fg.beginPath(); fg.arc(236, wy + 98, 60, 0, 7); fg.fill();
      fg.restore(); fg.globalAlpha = 1;
      // 전화기 불빛
      if (Math.floor(t * 1.4) % 3 === 0) { fg.fillStyle = '#6af0b8'; fg.fillRect(cx + 17, 86, 5, 1.6); }
      // 회장이 가끔 고개를 끄덕인다: 머리 그림자가 살짝
      const nod = Math.max(0, Math.sin(t * 0.9)) * 2;
      fg.globalAlpha = 0.5; fg.fillStyle = '#1c1420'; fg.beginPath(); fg.ellipse(cx, 92 + nod + 16, 19, 6, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 책상 위의 빛이 흔들린다
      fg.globalAlpha = 0.07 + 0.04 * Math.sin(t * 1.1 + 1); fg.fillStyle = '#ffb878'; fg.fillRect(6, 182, 346, 54); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.chairmanDusk = { w: 358, h: 240, setup: chairmanDusk };
})(typeof globalThis !== 'undefined' ? globalThis : this);
