// 이벤트 한 컷: 방산 수출 (전차·함정·탄약 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 부두에서 전차가 기중기에 매달려 배에 실린다. 그 아래에서 두 사람이 악수한다. 수출이다.
// 구도 (ART_RULES.md "물건 사건"): 공중에 매달린 전차가 화면 가운데에 크게(가장 밝은 하늘을 등진다). 아래는 부두와 화물선, 작은 사람들.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262c34';

  function tankDock(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 371);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 372);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const GY = 190;

    // ── 아침 하늘과 바다 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 170); g.addColorStop(0, '#7aa4c8'); g.addColorStop(0.7, '#d8dccc'); g.addColorStop(1, '#f6e4b8'); return g; } });
    P.cloud([[60, 50, 14], [80, 44, 18], [102, 50, 13]], { bottom: 60 }); P.cloud([[286, 74, 11], [302, 69, 14], [318, 75, 10]], { bottom: 82 });
    fill(R(4, 150, 350, 42), '#5a8aa4', { a: 0.7 }); line([[6, 150], [352, 150]], { w: 0.6, a: 0.6 });
    for (let k = 0; k < 6; k++) P.ink(smooth([[20 + k * 58, 160 + (k % 3) * 8], [32 + k * 58, 158 + (k % 3) * 8], [46 + k * 58, 160 + (k % 3) * 8]], false, 4), { c: '#dff2f8', w: 0.8, a: 0.7 });

    // ── 화물선 (오른쪽) ──
    const sx = 262;
    const hull = [[sx - 60, 150], [sx + 110, 150], [sx + 100, 192], [sx - 44, 192]];
    P.base(hull, '#3a4a66', 0.6); P.wash([[sx - 54, 172], [sx + 104, 172], [sx + 100, 192], [sx - 44, 192]], '#8a2a34', { a: 0.85, amp: 0.5 }); P.ink(hull.concat([hull[0]]), { w: 1.1 });
    fill(R(sx + 54, 110, 40, 40), '#e8e4dc', { a: 0.7 }); P.inkRect(sx + 54, 110, 40, 40, { w: 0.9 }); for (let k = 0; k < 3; k++) P.base(R(sx + 59 + k * 11, 116, 7, 6), '#3a5a8c', 0.2);
    fill(R(sx + 66, 92, 14, 18), '#18a48c', { a: 0.9 }); P.inkRect(sx + 66, 92, 14, 18, { w: 0.8 });
    // 이미 실린 전차 한 대 (갑판 위, 작게)
    fill(R(sx - 30, 138, 44, 12), '#5a6a44', { a: 0.9 }); fill(R(sx - 18, 130, 22, 9), '#4a5a38', { a: 0.9 }); line([[sx + 4, 133], [sx + 26, 131]], { w: 2 }); P.inkRect(sx - 30, 138, 44, 12, { w: 0.7 });

    // ── 부두 ──
    const dock = smooth([[4, GY], [120, GY - 1], [240, GY + 1], [354, GY - 1], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(dock, null, 1.2); P.wash(dock, '#9a9aa4', { a: 0.85, amp: 1.5, gran: 0.12 }); P.wash(R(4, GY, 350, 5), '#55586a', { a: 0.5, amp: 0.6 });
    line([[6, GY], [352, GY]], { w: 0.9 });
    for (let k = 0; k < 10; k++) { const x = 8 + k * 36; if (k & 1) P.wash([[x, GY + 2], [x + 18, GY + 2], [x + 12, GY + 8], [x - 6, GY + 8]], '#f2c230', { a: 0.8, amp: 0.4 }); }
    // 쌓인 컨테이너 (왼쪽)
    for (const [x, y, c] of [[10, GY - 26, '#c8683e'], [10, GY - 52, '#3f78c8'], [58, GY - 26, '#2f8a5c']]) { fill(R(x, y, 46, 26), c, { a: 0.88 }); P.inkRect(x, y, 46, 26, { w: 0.9 }); for (let k = 1; k < 6; k++) line([[x + k * 7.6, y + 3], [x + k * 7.6, y + 23]], { w: 0.5, a: 0.5 }); }

    // ── 기중기 ──
    const kx = 30;
    for (const dx of [0, 14]) line([[kx + dx, GY - 52], [kx + dx + 4, 20]], { c: '#c8443c', w: 3.2, gap: 0 });
    for (let y = 30; y < GY - 52; y += 14) { line([[kx + 3, y], [kx + 15, y + 14]], { c: '#8e2a34', w: 0.9 }); line([[kx + 17, y], [kx + 1, y + 14]], { c: '#8e2a34', w: 0.9 }); }
    line([[kx - 14, 22], [228, 16]], { c: '#c8443c', w: 4.4, gap: 0 }); line([[kx + 8, 6], [kx - 14, 22]], { c: '#8e2a34', w: 1.2 }); line([[kx + 8, 6], [150, 18]], { c: '#8e2a34', w: 1.2 });
    fill(R(kx - 8, 24, 30, 16), '#e8e4dc', { a: 0.7 }); P.inkRect(kx - 8, 24, 30, 16, { w: 0.8 }); P.base(R(kx - 4, 28, 12, 8), '#3a5a8c', 0.2);

    // ── 악수하는 두 사람 (부두 위, 작게) ──
    function man(x, c, hat, dir) {
      const GY = 220;                                                                                   // 앞쪽 부두에 선다(매달린 전차에 가리지 않게)
      fill(R(x - 5, GY - 16, 4.4, 16), '#2a2c44', { a: 0.92 }); fill(R(x + 0.6, GY - 16, 4.4, 16), '#2a2c44', { a: 0.92 });
      const b = smooth([[x - 8, GY - 14], [x - 8, GY - 34], [x - 4, GY - 39], [x + 4, GY - 39], [x + 8, GY - 34], [x + 8, GY - 14]], true, 3);
      P.base(b, c, 0.4); P.ink(b, { w: 0.8, closed: true });
      P.base(El(x, GY - 45, 5.5, 6, 14), '#f6d2b4', 0.3); P.ink(El(x, GY - 45, 5.5, 6, 14), { w: 0.7, closed: true });
      if (hat) { P.base([[x - 7, GY - 48], [x + 7, GY - 48], [x + 5, GY - 54], [x - 5, GY - 54]], hat, 0.2); P.ink([[x - 8, GY - 48], [x + 8, GY - 48]], { w: 1 }); }
      else P.base(smooth([[x - 6, GY - 46], [x - 5, GY - 52], [x + 5, GY - 52], [x + 6, GY - 46]], false, 3).concat([[x, GY - 49]]), '#2a2230', 0.2);
      P.ink([[x + dir * 7, GY - 32], [x + dir * 15, GY - 27]], { c, w: 4, gap: 0, a: 1 });
    }
    man(250, '#2f3a66', null, 1); man(280, '#5a6a44', '#4a5a38', -1);
    P.base(El(265, 193, 4, 3, 10), '#f6d2b4', 0.2); P.ink(El(265, 193, 4, 3, 10), { w: 0.6, closed: true });
    // 서류 가방
    fill(R(234, 208, 10, 9), '#7a4e32', { a: 0.9 }); P.inkRect(234, 208, 10, 9, { w: 0.6 });

    // ── 전차는 frame에서 그린다 (줄에 매달려 흔들린다) ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 23);
    // 전차를 한 번 수채화로 그려 두고(따로 둔 캔버스) 매 장 흔들어 붙인다
    const tc = document.createElement('canvas'), TW = 190, TH = 96, T = new Painter(tc, TW, TH, dpr, 373);
    {
      const tf = (pts, c, o) => { T.base(pts, null, 0.6); T.wash(pts, c, Object.assign({ a: 0.88, amp: 0.7, seg: 4 }, o || {})); };
      const tl = (pts, o) => T.ink(pts, Object.assign({ c: INK, w: 1 }, o || {}));
      const OL = '#6a7a4a', OD = '#3c4a30', OH = '#8a9a5a';
      // 무한궤도
      const tr = smooth([[18, 66], [26, 56], [150, 56], [164, 66], [156, 82], [28, 82]], true, 3);
      tf(tr, '#2a2c34', { a: 0.95 }); T.ink(tr, { c: INK, w: 1.1, closed: true });
      for (let k = 0; k < 7; k++) { const wx = 34 + k * 19; tf(El(wx, 70, 8, 8, 14), '#55586a', { a: 0.95 }); T.inkCircle(wx, 70, 8, { w: 0.7 }); T.base(El(wx, 70, 2.6, 2.6, 8), '#9a9cb4', 0.2); }
      // 차체
      const hullT = [[10, 56], [22, 40], [160, 40], [176, 56]];
      tf(hullT, OL, { blooms: 1 }); T.wash([[10, 56], [176, 56], [170, 50], [16, 50]], OD, { a: 0.45, amp: 0.5 }); T.ink(hullT.concat([hullT[0]]), { c: INK, w: 1.1 });
      for (let k = 0; k < 5; k++) tl([[40 + k * 26, 42], [40 + k * 26, 54]], { w: 0.5, a: 0.5 });
      // 포탑과 포신
      const tur = smooth([[58, 40], [64, 22], [120, 20], [134, 40]], false, 3);
      tf(tur.concat([[58, 40]]), OL); T.wash([[100, 21], [120, 20], [134, 40], [104, 40]], OD, { a: 0.4, amp: 0.5 }); T.ink(tur.concat([[58, 40]]), { c: INK, w: 1.1 });
      T.ink([[122, 28], [186, 22]], { c: OD, w: 5.4, gap: 0, a: 1 }); T.ink([[122, 25.4], [186, 19.6]], { c: INK, w: 0.8 }); T.ink([[122, 30.6], [186, 24.4]], { c: INK, w: 0.8 }); tf(R(178, 17.5, 8, 9), OD, { a: 0.95 });
      tf(R(78, 13, 18, 8), OD, { a: 0.95 }); T.inkRect(78, 13, 18, 8, { w: 0.7 }); tl([[86, 13], [84, 4]], { w: 0.8 });
      T.ink([[66, 24], [116, 22]], { c: OH, w: 1.4, gap: 0, a: 0.9 });
      T.text('달빛', 30, 53, '700 8px "Noto Sans KR", sans-serif', '#fbf8ea', { mode: 'source-over', a: 0.85 });
    }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round';
      // 줄에 매달린 전차: 천천히 내려가며 좌우로 살짝 흔들린다
      const hx = 150 + Math.sin(t * 0.25) * 6, sw = Math.sin(t * 1.1) * 0.035, drop = 6 + Math.sin(t * 0.4) * 5;
      const px = hx + Math.sin(sw) * 70, py = 60 + drop;
      fg.strokeStyle = INK; fg.lineWidth = 1.2; fg.beginPath(); fg.moveTo(hx, 18); fg.lineTo(px, py - 30); fg.stroke();
      fg.fillStyle = '#f2c230'; fg.fillRect(px - 5, py - 34, 10, 7); fg.strokeRect(px - 5, py - 34, 10, 7);
      fg.save(); fg.translate(px, py); fg.rotate(sw * 1.5);
      fg.lineWidth = 1; fg.beginPath(); fg.moveTo(0, -27); fg.lineTo(-70, 12); fg.moveTo(0, -27); fg.lineTo(60, 12); fg.moveTo(0, -27); fg.lineTo(-30, 12); fg.moveTo(0, -27); fg.lineTo(30, 12); fg.stroke();
      fg.drawImage(tc, -TW / 2 - 6, -8, TW, TH);
      fg.restore();
      // 부두에 떨어지는 전차 그림자
      fg.globalAlpha = 0.25; fg.fillStyle = '#1c1c2c'; fg.beginPath(); fg.ellipse(px, GY + 22, 70 - drop, 6, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 굴뚝 연기, 기중기 경고등, 갈매기
      for (let k = 0; k < 4; k++) { const u = (t * 0.2 + k / 4) % 1; fg.globalAlpha = (1 - u) * 0.55; fg.fillStyle = '#f4f2ee'; fg.beginPath(); fg.arc(335 + u * 20, 90 - u * 26, 3 + u * 7, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ffb040'; fg.beginPath(); fg.arc(38, 5, 2.4, 0, 7); fg.fill(); }
      fg.strokeStyle = INK; fg.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) { const x = (260 + i * 60 + t * (6 + i * 2)) % 380 - 10, y = 40 + i * 12 + Math.sin(t * 1.4 + i) * 4, fl = Math.sin(t * 7 + i * 2) * 2.4; fg.beginPath(); fg.moveTo(x - 5, y - fl); fg.quadraticCurveTo(x - 2, y - 2, x, y); fg.quadraticCurveTo(x + 2, y - 2, x + 5, y - fl); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.tankDock = { w: 358, h: 240, setup: tankDock };
})(typeof globalThis !== 'undefined' ? globalThis : this);
