// 이벤트 한 컷: 유상증자 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   printPress 발표: 윤전기에서 "신주" 증서가 띠처럼 줄줄이 찍혀 나와 바닥에 쌓인다. 벽의 "발행 주식 수"가 오른다. 내 몫이 얇아진다.
//   emptySafe  철회: 활짝 열린 회사 금고. 안은 텅 비어 거미줄과 동전 하나. 문에 붙은 공시에는 빨간 "철회" 도장.
// 구도 (ART_RULES.md "물건 사건"): 기계와 금고를 화면 가운데에 크게. 사람은 없다. 가장 밝은 곳은 나오는 종이 / 금고 안쪽.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262a3c';

  function printPress(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 461);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 462);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 인쇄소: 형광등 아래 푸르스름한 벽. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#6a7a8c'); g.addColorStop(0.55, '#8a98a8'); g.addColorStop(1, '#3a4254'); return g; } });
    fill(R(60, 10, 180, 6), '#f6f8f0', { a: 0.9 }); P.wash(El(150, 30, 150, 26, 24), '#ffffff', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 형광등
    line([[6, 160], [352, 160]], { w: 0.9 }); P.wash(R(6, 160, 346, 76), '#2c3244', { a: 0.5, amp: 1, gran: 0.08 });
    // 벽의 계수기: 발행 주식 수 (숫자는 frame에서)
    P.base(R(236, 30, 108, 40), '#0e1020', 0.5); P.inkRect(236, 30, 108, 40, { c: '#05061a', w: 1.2 });
    P.text('발행 주식 수', 244, 44, '700 8px "Noto Sans KR", sans-serif', '#aab4e0', { mode: 'source-over', a: 0.95 });
    P.base(R(322, 36, 18, 10), '#d8403c', 0.2); P.text('+30%', 331, 44, '700 6.5px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });

    // ── 윤전기: 왼쪽의 큰 기계, 롤러 둘 ──
    const mx = 18, my = 44;
    P.wash(R(mx + 8, my + 8, 132, 128), '#1c1e34', { a: 0.4, amp: 1, edge: 0.1 });
    const bodyM = smooth([[mx, my + 10], [mx + 10, my], [mx + 120, my], [mx + 130, my + 10], [mx + 130, my + 126], [mx, my + 126]], true, 2);
    fill(bodyM, '#4a6a7a', { a: 0.92 }); P.wash(R(mx, my + 86, 130, 40), '#243a4a', { a: 0.5, amp: 0.6 }); P.ink(bodyM, { w: 1.1, closed: true });
    for (const [cy, r, c] of [[my + 36, 24, '#2a2a3c'], [my + 84, 20, '#8a4a3a']]) {
      P.base(El(mx + 66, cy, r, r, 28), c, 0.5); P.wash(El(mx + 66, cy, r, r, 28), '#15121c', { a: 0.4, amp: 0.5, grad: (t) => { const g = t.createLinearGradient(0, cy - r, 0, cy + r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.9)'); return g; } });
      P.ink(El(mx + 66, cy, r, r, 28), { w: 1, closed: true }); P.base(El(mx + 66, cy, 4, 4, 12), '#c8ccd8', 0.2);
    }
    for (let k = 0; k < 4; k++) { P.base(El(mx + 16 + k * 10, my + 112, 3.5, 3.5, 10), k === 2 ? '#d8403c' : k === 3 ? '#6af0b8' : '#f2c230', 0.2); P.ink(El(mx + 16 + k * 10, my + 112, 3.5, 3.5, 10), { w: 0.5, closed: true }); }
    P.text('달빛인쇄', mx + 64, my + 118, '700 8px "Noto Sans KR", sans-serif', '#dfe8ff', { mode: 'source-over', a: 0.7 });
    // 조절 손잡이와 계기, 위의 잉크통
    for (let k = 0; k < 3; k++) { P.base(El(mx + 108, my + 20 + k * 16, 5, 5, 12), '#2a2a3c', 0.2); P.ink(El(mx + 108, my + 20 + k * 16, 5, 5, 12), { w: 0.6, closed: true }); line([[mx + 108, my + 20 + k * 16], [mx + 111, my + 17 + k * 16]], { c: '#c8ccd8', w: 1, gap: 0 }); }
    P.base(El(mx + 108, my + 78, 9, 9, 16), '#f6f8f0', 0.2); P.ink(El(mx + 108, my + 78, 9, 9, 16), { w: 0.7, closed: true }); line([[mx + 108, my + 78], [mx + 113, my + 72]], { c: '#d8403c', w: 1, gap: 0 });
    for (const [x, c] of [[mx + 22, '#2a2a6c'], [mx + 40, '#d8403c'], [mx + 58, '#f2c230']]) { fill(R(x, my - 12, 12, 14), c, { a: 0.9 }); P.inkRect(x, my - 12, 12, 14, { w: 0.7 }); }
    P.base(R(mx + 124, my + 54, 10, 18), '#15121c', 0.3);                                                                         // 종이 나오는 틈
    // ── 띠: 기계에서 오른쪽으로 길게 나가 끝에서 바닥의 더미로 흘러내린다 ──
    const path = smooth([[mx + 128, my + 62], [220, my + 58], [296, my + 68], [330, my + 96], [332, 150], [306, 186]], false, 8);
    const nrm = (i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const up = path.map(([x, y], i) => { const [nx, ny] = nrm(i); return [x - nx * 17, y - ny * 17]; }), dn = path.map(([x, y], i) => { const [nx, ny] = nrm(i); return [x + nx * 17, y + ny * 17]; });
    const sheet = up.concat(dn.slice().reverse());
    // 바닥의 더미 (띠보다 먼저 그려 띠 끝이 더미 위에 얹힌다)
    for (let k = 0; k < 7; k++) { const y = 228 - k * 7, x = 236 + (k % 2) * 3; const q = [[x, y], [x + 96, y - 2], [x + 100, y + 5], [x + 4, y + 7]]; P.base(q, k % 2 ? '#f4efe0' : '#fbf8ee', 0.6); line(q.concat([q[0]]), { w: 0.7, a: 0.8 }); }
    P.text('신주', 290, 206, '700 8px "Noto Sans KR", sans-serif', '#4a2a6c', { a: 0.8, align: 'center' });
    const pile2 = [[150, 232], [222, 228], [226, 238], [152, 240]]; P.base(pile2, '#f4efe0', 0.6); line(pile2.concat([pile2[0]]), { w: 0.7 });
    P.wash(sheet.map(([x, y]) => [x + 4, y + 6]), '#1c1e34', { a: 0.3, amp: 1, edge: 0.1 });
    P.base(sheet, '#fbf8ee', 0.5); P.wash(up.slice(40).concat(dn.slice(40).reverse()), '#d8ccb8', { a: 0.25, amp: 0.5 }); line(up, { w: 0.9 }); line(dn, { w: 0.9 });
    // 띠의 증서 틀은 frame에서 흘러간다. 길이를 재 둔다
    const seg = []; let L = 0; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(L); L += d; }
    const at = (s) => { s = Math.max(0, Math.min(L - 0.01, s)); let i = 0; while (i < seg.length - 1 && seg[i + 1] < s) i++; const a = path[i], b = path[i + 1], f = (s - seg[i]) / ((seg[i + 1] || L) - seg[i]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; };

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 46);
    const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 띠 위의 증서가 흘러간다
      const step = 40, off = (t * 28) % step;
      fg.save(); fg.beginPath(); P.path(fg, sheet, true); fg.clip();
      for (let s = off - step; s < L + step; s += step) {
        const [x, y, a] = at(s); fg.save(); fg.translate(x, y); fg.rotate(a);
        fg.strokeStyle = '#8a6a3a'; fg.lineWidth = 0.7; fg.globalAlpha = 0.8; fg.strokeRect(-16, -12, 32, 24); fg.strokeRect(-14, -10, 28, 20);
        fg.fillStyle = '#4a2a6c'; fg.globalAlpha = 0.95; fg.font = '700 8px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText('신주', 0, -3);
        fg.fillStyle = '#d8403c'; fg.beginPath(); fg.arc(9, 6, 2.4, 0, 7); fg.fill();
        fg.strokeStyle = INK; fg.lineWidth = 0.5; fg.globalAlpha = 0.5; fg.beginPath(); fg.moveTo(-10, 5); fg.lineTo(4, 5); fg.moveTo(-10, 8); fg.lineTo(0, 8); fg.stroke();
        fg.restore();
      }
      fg.restore(); fg.globalAlpha = 1;
      // 롤러의 회전 표시
      for (const [cy, r, dir] of [[my + 36, 24, 1], [my + 84, 20, -1]]) { const a = t * 3 * dir; fg.strokeStyle = '#c8ccd8'; fg.lineWidth = 1.2; fg.globalAlpha = 0.7; fg.beginPath(); fg.moveTo(mx + 66 + Math.cos(a) * 5, cy + Math.sin(a) * 5); fg.lineTo(mx + 66 + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); fg.stroke(); }
      fg.globalAlpha = 1;
      // 계수기
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = '700 13px "Noto Sans KR", sans-serif'; fg.fillStyle = '#ff7a5a'; fg.shadowColor = '#ff5a3a'; fg.shadowBlur = 5;
      fg.fillText(won(100000000 + Math.floor(t * 7) * 13700), 338, 63); fg.shadowBlur = 0;
      // 기계 불빛이 깜빡인다
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#6af0b8'; fg.beginPath(); fg.arc(mx + 46, my + 112, 3.5, 0, 7); fg.fill(); }
      // 기계가 덜컹인다: 형광등 아래 그림자가 살짝
      fg.globalAlpha = 0.06 + 0.04 * Math.sin(t * 12); fg.fillStyle = '#000'; fg.fillRect(mx, my + 126, 130, 4); fg.globalAlpha = 1;
    };
  }

  function emptySafe(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 471);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 472);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 어두운 금고실. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(150, 120, 40, 150, 120, 260); g.addColorStop(0, '#5a5a74'); g.addColorStop(1, '#1c1a30'); return g; } });
    line([[6, 196], [352, 196]], { w: 0.9 }); P.wash(R(6, 196, 346, 40), '#2a2838', { a: 0.5, amp: 1, gran: 0.08 });
    // ── 금고 몸통 ──
    const sx = 56, sy = 30, sw = 190, sh = 166;
    P.wash(R(sx + 8, sy + 8, sw, sh), '#0e0c18', { a: 0.4, amp: 1, edge: 0.1 });
    fill(R(sx, sy, sw, sh), '#3a4a5c', { a: 0.92 }); P.inkRect(sx, sy, sw, sh, { w: 1.3 });
    // 안쪽: 텅 빈 선반 둘
    const ix = sx + 14, iy = sy + 14, iw = sw - 28, ih = sh - 28;
    P.base(R(ix, iy, iw, ih), '#1a1826', 0.5); P.wash(R(ix, iy, iw, ih), null, { a: 0.6, amp: 0.5, grad: (t) => { const g = t.createLinearGradient(ix, 0, ix + iw, 0); g.addColorStop(0, '#0c0a14'); g.addColorStop(1, '#3a3850'); return g; } });
    for (const y of [iy + 46, iy + 92]) { fill(R(ix, y, iw, 5), '#5a6a7c', { a: 0.9 }); line([[ix, y], [ix + iw, y]], { w: 0.8 }); }
    P.inkRect(ix, iy, iw, ih, { w: 1 });
    // 거미줄 (왼쪽 위 구석)
    for (let k = 0; k < 5; k++) { const a = k * 0.33; line([[ix, iy], [ix + Math.cos(a) * 40, iy + Math.sin(a) * 40]], { c: '#c8ccd8', w: 0.5, a: 0.6, gap: 0 }); }
    for (const r of [12, 22, 32]) { const pts = []; for (let k = 0; k <= 4; k++) { const a = k * 0.33; pts.push([ix + Math.cos(a) * r, iy + Math.sin(a) * r]); } line(pts, { c: '#c8ccd8', w: 0.45, a: 0.6, gap: 0 }); }
    // 동전 하나와 먼지
    P.base(El(ix + iw - 40, iy + 134, 7, 3, 12), '#d8b050', 0.3); P.ink(El(ix + iw - 40, iy + 134, 7, 3, 12), { w: 0.6, closed: true }); P.text('100', ix + iw - 40, iy + 136, '700 4px "Noto Sans KR", sans-serif', '#8a6a20', { a: 0.9, align: 'center' });
    P.text('비어 있음', ix + iw / 2, iy + 76, '500 7px "Noto Sans KR", sans-serif', '#8a90a8', { mode: 'source-over', a: 0.35, align: 'center' });
    // ── 활짝 열린 문 (오른쪽으로, 비스듬히) ──
    const door = [[sx + sw - 6, sy - 6], [sx + sw + 100, sy + 18], [sx + sw + 100, sy + sh - 18], [sx + sw - 6, sy + sh + 6]];
    P.wash(door.map(([x, y]) => [x + 6, y + 8]), '#0e0c18', { a: 0.45, amp: 1, edge: 0.1 });
    fill(door, '#4a5c70', { a: 0.95 }); P.wash([[sx + sw - 6, sy - 6], [sx + sw + 30, sy + 2], [sx + sw + 30, sy + sh - 2], [sx + sw - 6, sy + sh + 6]], '#2a3444', { a: 0.5, amp: 0.6 }); line(door.concat([door[0]]), { w: 1.3 });
    const dial = El(sx + sw + 62, sy + 78, 20, 24, 24);
    P.base(dial, '#c8ccd8', 0.4); P.wash(dial, '#8a92a8', { a: 0.5, amp: 0.5 }); P.ink(dial, { w: 1, closed: true });
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line([[sx + sw + 62 + Math.cos(a) * 14, sy + 78 + Math.sin(a) * 17], [sx + sw + 62 + Math.cos(a) * 18, sy + 78 + Math.sin(a) * 21]], { w: 0.7 }); }
    P.base(El(sx + sw + 62, sy + 78, 6, 7, 12), '#2a2a3c', 0.3);
    line([[sx + sw + 44, sy + 118], [sx + sw + 80, sy + 126]], { c: '#c8ccd8', w: 4, gap: 0, a: 1 }); line([[sx + sw + 44, sy + 118], [sx + sw + 80, sy + 126]], { w: 0.7 });   // 손잡이
    for (const y of [sy + 20, sy + sh - 20]) { P.base(El(sx + sw + 2, y, 5, 7, 12), '#8a92a8', 0.3); P.ink(El(sx + sw + 2, y, 5, 7, 12), { w: 0.7, closed: true }); }      // 경첩
    // 문에 붙은 공시
    const note = [[sx + sw + 14, sy + 28], [sx + sw + 48, sy + 36], [sx + sw + 46, sy + 66], [sx + sw + 12, sy + 60]];
    P.base(note, '#fbf6ea', 0.5); line(note.concat([note[0]]), { w: 0.8 }); P.base(El(sx + sw + 30, sy + 32, 2.5, 2.5, 10), '#d8403c', 0.2);
    const g = P.ctx; g.save(); g.translate(sx + sw + 17, sy + 42); g.rotate(0.2); g.fillStyle = INK; g.globalAlpha = 0.9; g.font = '700 6px "Noto Sans KR", sans-serif'; g.fillText('유상증자', 0, 0); g.fillText('결정', 0, 7);
    g.lineWidth = 0.5; g.strokeStyle = INK; g.globalAlpha = 0.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 12 + k * 4); g.lineTo(26, 12 + k * 4); g.stroke(); } g.restore();
    // 바닥의 열쇠와 먼지
    line([[112, 216], [130, 222]], { c: '#c8b050', w: 2.4, gap: 0, a: 1 }); P.ink(El(109, 215, 4, 4, 10), { c: '#c8b050', w: 1.6, closed: true, gap: 0, a: 1 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 47);
    const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 공시에 "철회" 도장이 찍힌다 (한 번)
      const k = Math.min(1, Math.max(0, (t - 1) * 6));
      if (k > 0) {
        fg.save(); fg.translate(sx + sw + 32, sy + 52); fg.rotate(-0.4); fg.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k); fg.globalAlpha = 0.9 * k;
        fg.strokeStyle = '#d8403c'; fg.lineWidth = 1.6; fg.strokeRect(-13, -7, 26, 14);
        fg.fillStyle = '#d8403c'; fg.font = '700 10px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText('철회', 0, 0.5);
        fg.restore();
      }
      // 거미가 줄을 타고 오르내린다
      const u = 0.5 + 0.5 * Math.sin(t * 0.6), spy = iy + 36 + u * 40;
      fg.strokeStyle = '#c8ccd8'; fg.lineWidth = 0.5; fg.globalAlpha = 0.7; fg.beginPath(); fg.moveTo(ix + 30, iy); fg.lineTo(ix + 30, spy); fg.stroke();
      fg.fillStyle = '#1a1826'; fg.globalAlpha = 1; fg.beginPath(); fg.ellipse(ix + 30, spy, 2.4, 2, 0, 0, 7); fg.fill();
      for (let s = -1; s <= 1; s += 2) for (let l = 0; l < 3; l++) { fg.strokeStyle = '#1a1826'; fg.lineWidth = 0.6; fg.beginPath(); fg.moveTo(ix + 30, spy); fg.lineTo(ix + 30 + s * (3 + l), spy - 2 + l * 2 + Math.sin(t * 8 + l) * 0.6); fg.stroke(); }
      // 먼지가 떠다닌다
      for (let d = 0; d < 14; d++) { const x = ix + 10 + rnd(d) * (iw - 20) + Math.sin(t * 0.5 + d) * 4, y = iy + 10 + ((rnd(d + 7) + t * 0.01 * (1 + d % 3)) % 1) * (ih - 20); fg.globalAlpha = 0.3 + 0.2 * Math.sin(t * 2 + d); fg.fillStyle = '#e8e4f0'; fg.beginPath(); fg.arc(x, y, 0.8, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 동전이 반짝인다
      if ((t % 3) < 0.25) { fg.fillStyle = '#fff6c0'; fg.beginPath(); fg.arc(ix + iw - 44, iy + 132, 1.6, 0, 7); fg.fill(); fg.strokeStyle = '#fff6c0'; fg.lineWidth = 0.8; fg.beginPath(); fg.moveTo(ix + iw - 50, iy + 132); fg.lineTo(ix + iw - 38, iy + 132); fg.moveTo(ix + iw - 44, iy + 126); fg.lineTo(ix + iw - 44, iy + 138); fg.stroke(); }
      // 금고 안의 어둠이 숨 쉬듯
      fg.globalAlpha = 0.05 + 0.03 * Math.sin(t * 0.9); fg.fillStyle = '#ffffff'; fg.fillRect(ix, iy, iw, ih); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.printPress = { w: 358, h: 240, setup: printPress };
  root.WCScenes.emptySafe = { w: 358, h: 240, setup: emptySafe };
})(typeof globalThis !== 'undefined' ? globalThis : this);
