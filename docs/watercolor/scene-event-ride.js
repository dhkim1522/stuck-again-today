// 이벤트 한 컷: 새로운 탈것 (무인 택시·하늘 택시·새 전기차 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 운전석이 빈 택시가 도심을 달리고, 뒷자리 손님은 어쩔 줄 모른다. 빌딩 사이로는 하늘 택시가 난다.
// 구도 (ART_RULES.md "물건 사건"): 택시를 화면 가운데에 크게(옆모습). 가장 밝은 곳은 택시 몸통. 뒤는 낮의 도심과 하늘.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2c44';

  function futureRide(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 301);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 302);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const GY = 196;

    // ── 하늘 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 160); g.addColorStop(0, '#4a90dc'); g.addColorStop(1, '#cfe6f4'); return g; } });
    P.cloud([[70, 46, 15], [90, 40, 19], [112, 46, 14]], { bottom: 56 }); P.cloud([[262, 30, 11], [278, 26, 14], [294, 31, 10]], { bottom: 38 });
    // ── 도심: 먼 빌딩과 가까운 빌딩 ──
    for (const [x, w, h, c] of [[20, 34, 70, '#9ab4dc'], [58, 26, 96, '#86a4d4'], [150, 30, 84, '#9ab4dc'], [212, 28, 108, '#86a4d4'], [300, 36, 76, '#9ab4dc']]) {
      fill(R(x, 150 - h, w, h + 10), c, { a: 0.7 }); P.inkRect(x, 150 - h, w, h + 10, { w: 0.5, a: 0.5 });
      for (let yy = 156 - h; yy < 146; yy += 8) for (let xx = x + 4; xx < x + w - 4; xx += 7) P.dab(xx + 1.5, yy + 2, 1.6, 2, '#e8f2fc', 0.7);
    }
    for (const [x, w, h, c, d] of [[4, 62, 58, '#e8d0b0', '#b89878'], [96, 58, 72, '#c8d4e4', '#8a9ab8'], [246, 66, 64, '#f0c8b8', '#c08a80'], [316, 40, 50, '#d8e0c8', '#98a888']]) {
      fill(R(x, GY - 34 - h, w, h + 34), c, { a: 0.85 }); P.wash(R(x + w * 0.7, GY - 34 - h, w * 0.3, h + 34), d, { a: 0.4, amp: 0.6 }); P.inkRect(x, GY - 34 - h, w, h + 34, { w: 0.8 });
      for (let yy = GY - 26 - h; yy < GY - 50; yy += 14) for (let xx = x + 6; xx < x + w - 10; xx += 14) { P.base(R(xx, yy, 8, 9), '#5a78a8', 0.3); P.inkRect(xx, yy, 8, 9, { w: 0.5, a: 0.7 }); }
      fill(R(x + 4, GY - 46, w - 8, 12), '#3a4a70', { a: 0.6 });
    }
    P.text('달빛카페', 104, GY - 37, '700 8px "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.9 });
    // 가로수
    for (const x of [84, 238]) { line([[x, GY - 6], [x, GY - 40]], { c: '#6a4a3a', w: 2.2 }); P.foliage(x, GY - 54, 17, 16, { n: 18 }); }
    // 충전기
    fill(R(22, GY - 44, 14, 38), '#f4f6f8', { a: 0.5 }); P.inkRect(22, GY - 44, 14, 38, { w: 0.8 }); P.base(R(24, GY - 41, 10, 9), '#18a48c', 0.3);
    P.ink(smooth([[36, GY - 30], [48, GY - 20], [44, GY - 8]], false, 5), { c: INK, w: 1.3 });
    P.ink([[27, GY - 26], [31, GY - 22], [28, GY - 22], [31, GY - 17]], { c: '#f2c230', w: 1.2, gap: 0 });

    // ── 길 ──
    const road = smooth([[4, GY - 6], [120, GY - 7], [240, GY - 5], [354, GY - 7], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(road, null, 1.2); P.wash(road, '#6a6e88', { a: 0.85, amp: 1.5, gran: 0.1 });
    fill(R(4, GY - 6, 350, 5), '#c8ccd8', { a: 0.7 }); line([[6, GY - 6], [352, GY - 6]], { w: 0.8 });

    // ── 무인 택시 (오른쪽으로 달린다) ──
    const cx = 178, by = GY + 22;
    P.wash(El(cx, by + 4, 96, 6, 22), '#22243c', { a: 0.5, amp: 1, edge: 0.1 });
    const body = smooth([[cx - 92, by - 6], [cx - 92, by - 30], [cx - 80, by - 44], [cx - 56, by - 66], [cx + 40, by - 66], [cx + 70, by - 44], [cx + 90, by - 36], [cx + 94, by - 6]], false, 4);
    P.base(body.concat([[cx - 92, by - 6]]), '#fdfdf8', 0.5);
    P.wash([[cx - 92, by - 22], [cx + 94, by - 22], [cx + 94, by - 6], [cx - 92, by - 6]], '#18a48c', { a: 0.9, amp: 0.5 });
    P.wash([[cx - 92, by - 12], [cx + 94, by - 12], [cx + 94, by - 6], [cx - 92, by - 6]], '#0f6e62', { a: 0.5, amp: 0.4 });
    // 창: 앞자리는 비었고(운전대도 없다) 뒷자리에 손님
    const win = smooth([[cx - 74, by - 42], [cx - 54, by - 61], [cx + 38, by - 61], [cx + 62, by - 42]], false, 3);
    P.base(win.concat([[cx - 74, by - 42]]), '#bfe0f0', 0.3); P.wash([[cx - 30, by - 61], [cx - 14, by - 61], [cx - 34, by - 42], [cx - 50, by - 42]], '#ffffff', { a: 0.4, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
    // 손님 (뒷자리, 창에 두 손을 붙이고 놀란 얼굴)
    const hx = cx - 40;
    P.base(R(hx - 12, by - 47, 24, 6), '#c8683e', 0.3);
    const face = El(hx, by - 52, 7.5, 8, 16); P.base(face, '#fadcc4', 0.3); P.ink(face, { w: 0.8, closed: true });
    P.base(smooth([[hx - 8, by - 53], [hx - 6, by - 60], [hx + 2, by - 61.5], [hx + 8, by - 56], [hx + 4, by - 57], [hx - 4, by - 56]], true, 3), '#2a2230', 0.2);
    P.base(El(hx + 14, by - 47, 3.4, 3.8, 10), '#fadcc4', 0.2); P.ink(El(hx + 14, by - 47, 3.4, 3.8, 10), { w: 0.6, closed: true });
    // 빈 앞자리: 머리받이만
    P.base(R(cx + 14, by - 58, 9, 14), '#55607a', 0.3); P.inkRect(cx + 14, by - 58, 9, 14, { w: 0.6 });
    line([[cx - 12, by - 61], [cx - 12, by - 8]], { w: 0.8 }); line(win.concat([[cx - 74, by - 42]]), { w: 0.9 });
    line(body, { w: 1.2 }); line([[cx - 92, by - 6], [cx + 94, by - 6]], { w: 1 }); line([[cx - 92, by - 22], [cx + 94, by - 22]], { w: 0.7 });
    P.base(R(cx + 2, by - 36, 7, 2.4), '#70748c', 0.2); P.base(R(cx - 60, by - 36, 7, 2.4), '#70748c', 0.2);
    P.text('무인 택시', cx - 16, by - 26, '700 9px "Noto Sans KR", sans-serif', '#0f6e62', { a: 0.95 });
    P.base(El(cx + 88, by - 28, 3, 4, 10), '#fff6c8', 0.2); P.base(El(cx - 90, by - 26, 2.4, 4, 10), '#ff5a48', 0.2);
    // 지붕의 감지기
    fill(R(cx - 14, by - 72, 24, 6), '#3a3c58', { a: 0.95 }); P.inkRect(cx - 14, by - 72, 24, 6, { w: 0.8 });
    fill(El(cx - 2, by - 77, 7, 5, 14), '#55587a', { a: 0.95 }); P.ink(El(cx - 2, by - 77, 7, 5, 14), { w: 0.8, closed: true });
    for (const wx of [cx - 56, cx + 56]) { fill(El(wx, by - 4, 14, 14, 20), '#1c1e34', { a: 0.97 }); P.inkCircle(wx, by - 4, 14, { w: 1 }); P.base(El(wx, by - 4, 6.5, 6.5, 14), '#c8ccd8', 0.2); P.inkCircle(wx, by - 4, 6.5, { w: 0.6 }); }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 16);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round';
      // 하늘 택시: 빌딩 사이를 천천히 난다. 날개 넷이 돈다
      const u = (t % 18) / 18, ax = -30 + u * 420, ay = 62 + Math.sin(t * 1.3) * 3;
      fg.strokeStyle = INK; fg.lineWidth = 1; fg.fillStyle = '#fdfdf8';
      fg.beginPath(); fg.ellipse(ax, ay, 13, 6, 0, 0, 7); fg.fill(); fg.stroke();
      fg.fillStyle = '#bfe0f0'; fg.beginPath(); fg.ellipse(ax + 4, ay - 1, 6, 3.4, 0, 0, 7); fg.fill(); fg.stroke();
      fg.fillStyle = '#18a48c'; fg.fillRect(ax - 12, ay + 2, 22, 2);
      for (const dx of [-14, -5, 5, 14]) {
        fg.beginPath(); fg.moveTo(ax + dx, ay - 4); fg.lineTo(ax + dx, ay - 10); fg.stroke();
        const rw = 6 * Math.abs(Math.cos(t * 22 + dx)); fg.globalAlpha = 0.6; fg.beginPath(); fg.ellipse(ax + dx, ay - 10, Math.max(1.5, rw), 1.1, 0, 0, 7); fg.stroke(); fg.globalAlpha = 1;
      }
      fg.beginPath(); fg.moveTo(ax - 7, ay + 6); fg.lineTo(ax - 9, ay + 10); fg.lineTo(ax + 9, ay + 10); fg.lineTo(ax + 7, ay + 6); fg.stroke();
      // 감지기가 빙글 돌며 빛을 쏜다
      const a = t * 3, sx = 176, sy = 141;
      const g = fg.createRadialGradient(sx, sy, 1, sx, sy, 40);
      g.addColorStop(0, 'rgba(120,255,220,0.5)'); g.addColorStop(1, 'rgba(120,255,220,0)');
      fg.fillStyle = g; fg.beginPath(); fg.moveTo(sx, sy); fg.arc(sx, sy, 40, a, a + 0.7); fg.closePath(); fg.fill();
      if (Math.floor(t * 3) & 1) { fg.fillStyle = '#6af0c8'; fg.beginPath(); fg.arc(sx, sy, 1.6, 0, 7); fg.fill(); }
      // 바퀴살과 길 위의 속도선
      fg.strokeStyle = '#70748c'; fg.lineWidth = 1.2;
      for (const wx of [122, 234]) for (let k = 0; k < 3; k++) { const q = t * 7 + k * 2.094; fg.beginPath(); fg.moveTo(wx, 214); fg.lineTo(wx + Math.cos(q) * 6, 214 + Math.sin(q) * 6); fg.stroke(); }
      fg.strokeStyle = '#e8ecf4';
      for (let k = 0; k < 5; k++) { const v = ((t * 0.9 + k * 0.2) % 1), x = 340 - v * 330; fg.globalAlpha = 0.6 * Math.sin(v * Math.PI); fg.lineWidth = 1.4; fg.beginPath(); fg.moveTo(x, 226 + (k % 2) * 5); fg.lineTo(x - 18, 226 + (k % 2) * 5); fg.stroke(); }
      fg.globalAlpha = 1;
      // 손님의 눈과 입: 두리번거린다
      const look = Math.sin(t * 1.8) > 0 ? 1 : -1;
      fg.fillStyle = INK; fg.beginPath(); fg.arc(135 + look, 165.6, 1.1, 0, 7); fg.fill(); fg.beginPath(); fg.arc(141 + look, 165.6, 1.1, 0, 7); fg.fill();
      fg.fillStyle = '#8a3040'; fg.beginPath(); fg.ellipse(138, 170.4, 1.6, 2, 0, 0, 7); fg.fill();
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.futureRide = { w: 358, h: 240, setup: futureRide };
})(typeof globalThis !== 'undefined' ? globalThis : this);
