// 이벤트 한 컷: 정부 발표 (규제·대책·방역 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 규제안, 지원 대책, 의무화 검토, 방역 발표처럼 "정부가 무언가를 내놓았다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 연단의 관료가 판을 가리키며 발표하고, 옆에서 수어 통역사가 손으로 옮긴다. 기자들은 받아 적는다.
// 구도 (ART_RULES.md "사람 사건"): 연단의 사람을 가운데 왼쪽에 크게, 오른쪽에 수어 통역사. 가장 밝은 곳은 뒤의 발표 판.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22263e';

  function govBrief(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 321);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 322);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 브리핑실: 짙은 청록 휘장 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 236); g.addColorStop(0, '#2f6a78'); g.addColorStop(1, '#1c3c54'); return g; } });
    for (let x = 18; x < 350; x += 22) line(smooth([[x, 12], [x + 3, 90], [x - 2, 176]], false, 6), { c: '#14303c', w: 0.8, a: 0.45 });

    // ── 발표 판: 그림 표 세 칸 ──
    const bd = R(96, 22, 166, 100);
    P.base(bd, '#fbfaf2', 0.8); P.wash(R(96, 100, 166, 22), '#d8dcd0', { a: 0.4, amp: 0.6 }); P.inkRect(96, 22, 166, 100, { w: 1.2 });
    P.base(R(96, 22, 166, 18), '#1f5a6a', 0.4); P.text('정부 합동 발표', 179, 35, '700 10px "Noto Sans KR", sans-serif', '#fbfaf2', { mode: 'source-over', a: 0.98, align: 'center' });
    // 막대 그림과 화살표 (오르락내리락은 frame에서)
    for (let k = 0; k < 4; k++) line([[106, 56 + k * 14], [182, 56 + k * 14]], { c: '#c8ccc0', w: 0.5, gap: 0 });
    line([[106, 50], [106, 106], [184, 106]], { w: 1 });
    // 오른쪽: 항목 세 줄
    for (let k = 0; k < 3; k++) { const y = 54 + k * 19; P.base(El(200, y + 5, 5.5, 5.5, 14), ['#18a48c', '#f2a03a', '#c8443c'][k], 0.2); P.ink([[197.4, y + 5], [199.4, y + 7.2], [203, y + 2.8]], { c: '#fbfaf2', w: 1.1, gap: 0 }); line([[210, y + 3], [252, y + 3]], { w: 1.1 }); line([[210, y + 8], [240, y + 8]], { w: 0.6, a: 0.6 }); }

    // ── 수어 통역사 (오른쪽, 검은 옷) ──
    const sx = 304;
    const sb = smooth([[sx - 30, 190], [sx - 28, 132], [sx - 18, 116], [sx - 6, 110], [sx + 6, 110], [sx + 18, 116], [sx + 28, 132], [sx + 30, 190]], false, 5);
    P.base(sb, '#1c1c30', 0.6); P.wash(sb, '#0c0c1c', { a: 0.4, amp: 0.6 }); line(sb, { w: 1 });
    fill(R(sx - 5, 100, 10, 12), '#e8b894', { a: 0.6 });
    const sf = smooth([[sx - 12, 82], [sx, 76], [sx + 12, 82], [sx + 13, 96], [sx + 6, 106], [sx - 6, 106], [sx - 13, 96]], true, 5);
    P.base(sf, '#fadcc4', 0.4); P.wash(sf, '#f2b894', { a: 0.2, amp: 0.4 }); line(sf.concat([sf[0]]), { w: 0.9 });
    const sh = smooth([[sx - 14, 92], [sx - 14, 78], [sx - 6, 70], [sx + 6, 70], [sx + 14, 78], [sx + 14, 92], [sx + 10, 82], [sx, 78], [sx - 10, 82]], true, 4);
    P.base(sh, '#3a2630', 0.3); line(sh.concat([sh[0]]), { w: 0.8 });
    fill(El(sx, 68, 6, 5, 12), '#3a2630', { a: 0.95 });                                                              // 올림머리
    P.dab(sx - 5, 91, 1, 1.3, INK, 1); P.dab(sx + 5, 91, 1, 1.3, INK, 1); P.ink(smooth([[sx - 3, 98], [sx, 99.4], [sx + 3, 98]], false, 4), { c: '#c8404e', w: 0.9, gap: 0 });

    // ── 연단과 발표하는 관료 ──
    const px = 60;
    const pb = smooth([[px - 40, 190], [px - 38, 138], [px - 26, 120], [px - 10, 112], [px + 10, 112], [px + 26, 120], [px + 38, 138], [px + 40, 190]], false, 5);
    P.base(pb, '#2f3a66', 0.6); P.wash([[px + 6, 114], [px + 38, 138], [px + 40, 190], [px + 8, 190]], '#1c2448', { a: 0.5, amp: 0.6 }); line(pb, { w: 1.1 });
    P.base([[px - 9, 114], [px + 9, 114], [px, 132]], '#f6f6fa', 0.3); P.base([[px - 3, 118], [px + 3, 118], [px + 2.4, 150], [px - 2.4, 150]], '#18a48c', 0.2); line([[px - 9, 114], [px, 132], [px + 9, 114]], { w: 0.7 });
    fill(R(px - 6, 100, 12, 14), '#e0aa88', { a: 0.6 });
    const pf = smooth([[px - 15, 76], [px, 70], [px + 15, 76], [px + 16, 94], [px + 8, 106], [px - 8, 106], [px - 16, 94]], true, 5);
    P.base(pf, '#f6d2b4', 0.4); P.wash(pf, '#e8a888', { a: 0.2, amp: 0.4 }); line(pf.concat([pf[0]]), { w: 0.9 });
    const ph = smooth([[px - 17, 84], [px - 15, 70], [px - 4, 64], [px + 10, 66], [px + 17, 76], [px + 16, 84], [px + 10, 74], [px - 6, 74]], true, 4);
    P.base(ph, '#4a4a58', 0.3); line(ph.concat([ph[0]]), { w: 0.8 });
    P.ink([[px - 11, 86], [px - 3, 86]], { w: 1.1, gap: 0 }); P.ink([[px + 3, 86], [px + 11, 86]], { w: 1.1, gap: 0 }); P.inkRect(px - 12, 83, 10, 7, { w: 0.8 }); P.inkRect(px + 2, 83, 10, 7, { w: 0.8 }); line([[px - 2, 86], [px + 2, 86]], { w: 0.7 });   // 안경
    P.ink(smooth([[px - 4, 98], [px, 99], [px + 4, 98]], false, 4), { c: '#8a4a50', w: 0.9, gap: 0 });
    // 판을 가리키는 팔과 지시봉
    P.ink(smooth([[px + 30, 130], [px + 46, 112], [px + 44, 92]], false, 6), { c: '#2f3a66', w: 9, gap: 0, a: 1 }); line(smooth([[px + 34, 127], [px + 50, 110], [px + 48, 92]], false, 6), { w: 0.8 });
    P.base(El(px + 44, 88, 5, 5, 12), '#f6d2b4', 0.3); P.ink(El(px + 44, 88, 5, 5, 12), { w: 0.7, closed: true });
    line([[px + 44, 86], [px + 66, 64]], { c: '#8a5a3a', w: 1.4, gap: 0 });
    // 연단
    const pod = [[px - 34, 158], [px + 34, 158], [px + 30, 240], [px - 30, 240]];
    P.base(pod, '#8a5a3a', 0.6); P.wash([[px + 8, 158], [px + 34, 158], [px + 30, 240], [px + 6, 240]], '#5a3424', { a: 0.4, amp: 0.6 }); P.ink(pod.concat([pod[0]]), { w: 1.1 });
    fill(R(px - 38, 152, 76, 7), '#a8744a', { a: 0.9 }); P.inkRect(px - 38, 152, 76, 7, { w: 0.9 });
    P.base(El(px, 190, 13, 13, 22), '#f6f2e0', 0.3); P.inkCircle(px, 190, 13, { w: 0.9 }); P.inkCircle(px, 190, 9, { c: '#1f5a6a', w: 0.8 }); P.dab(px, 190, 3.4, 3.4, '#1f5a6a', 0.95);
    for (const dx of [-8, 6]) { line([[px + dx, 152], [px + dx + 2, 136]], { w: 1.3 }); fill(El(px + dx + 2.4, 132, 3, 4.4, 10), '#3a3c58', { a: 0.95 }); }
    fill(R(px - 28, 146, 22, 7), '#fbfaf2', { a: 0.3 }); P.inkRect(px - 28, 146, 22, 7, { w: 0.6 });

    // ── 앞: 받아 적는 기자들 ──
    const laps = [];
    for (const [x, y] of [[130, 224], [262, 226], [330, 220]]) {
      const b = smooth([[x - 26, 244], [x - 23, y + 14], [x - 12, y + 6], [x + 12, y + 6], [x + 23, y + 14], [x + 26, 244]], false, 5);
      P.base(b, '#12202e', 0.6); P.base(El(x, y - 6, 12, 13.5, 18), '#0e1826', 0.5);
      P.ink(smooth([[x - 12, y - 6], [x - 8, y - 17], [x, y - 19.5], [x + 8, y - 17], [x + 12, y - 6]], false, 5), { c: '#9ad8e0', w: 0.9, gap: 0.05, a: 0.6 });
      laps.push([x + (x < 200 ? 32 : -30), y - 4]);
    }
    for (const [x, y] of laps) { P.base([[x - 12, y], [x + 12, y], [x + 14, y + 16], [x - 14, y + 16]], '#1c2c40', 0.4); P.ink([[x - 12, y], [x + 12, y], [x + 14, y + 16], [x - 14, y + 16], [x - 12, y]], { c: '#05061a', w: 0.8 }); }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 18);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round'; fg.lineJoin = 'round';
      // 판의 막대: 하나씩 자라난다
      const cyc = t % 8;
      [22, 34, 28, 46].forEach((h, k) => { const g = Math.max(0, Math.min(1, (cyc - k * 0.7) / 0.6)); fg.fillStyle = k === 3 ? '#c8443c' : '#3a8a9a'; fg.fillRect(114 + k * 17, 106 - h * g, 11, h * g); });
      // 수어 통역사의 두 손: 모양이 바뀐다
      const s = Math.floor(t * 2.2) % 4, sx = 304;
      const H2 = [[[-16, 138], [14, 126]], [[-10, 126], [16, 140]], [[-14, 132], [12, 132]], [[-6, 124], [8, 146]]][s];
      fg.strokeStyle = '#1c1c30'; fg.lineWidth = 8;
      fg.beginPath(); fg.moveTo(sx - 24, 142); fg.lineTo(sx + H2[0][0], H2[0][1]); fg.moveTo(sx + 24, 142); fg.lineTo(sx + H2[1][0], H2[1][1]); fg.stroke();
      for (const [dx, y] of H2) { fg.fillStyle = '#fadcc4'; fg.strokeStyle = INK; fg.lineWidth = 0.8; fg.beginPath(); fg.arc(sx + dx, y, 5.4, 0, 7); fg.fill(); fg.stroke(); for (let k = -1; k <= 1; k++) { fg.beginPath(); fg.moveTo(sx + dx + k * 2.6, y - 4.6); fg.lineTo(sx + dx + k * 3.4, y - 9 - (s + k & 1) * 2); fg.lineWidth = 2.2; fg.strokeStyle = '#fadcc4'; fg.stroke(); } }
      // 기자들의 노트북 불빛, 연단 마이크의 불
      laps.forEach(([x, y], i) => { fg.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3 + i * 2); fg.fillStyle = '#bfe8f0'; fg.fillRect(x - 10, y + 2, 20, 12); });
      fg.globalAlpha = 1;
      if (Math.floor(t * 1.6) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(54.4, 136, 1, 0, 7); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.govBrief = { w: 358, h: 240, setup: govBrief };
})(typeof globalThis !== 'undefined' ? globalThis : this);
