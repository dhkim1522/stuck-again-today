// 이벤트 한 컷: 발사 (우주·시험 발사 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 새벽 바닷가 발사대에서 로켓이 막 떠오른다. 언덕 위 사람들이 숨죽이고 본다. 성공할지는 아직 모른다.
// 구도: 로켓과 불기둥이 화면 가운데 오른쪽에 세로로 크게(가장 밝다). 앞은 구경하는 사람들의 뒷모습, 뒤는 새벽 하늘과 바다.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1c1c3a';

  function rocketLaunch(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 281);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 282);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const RX = 214, HZ = 168;

    // ── 새벽 하늘 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, HZ); g.addColorStop(0, '#161a4c'); g.addColorStop(0.55, '#3c3a7c'); g.addColorStop(0.85, '#b05a7c'); g.addColorStop(1, '#f6a868'); return g; } });
    // 불기둥이 밝힌 하늘과 연기
    P.wash(El(RX, 150, 120, 96, 30), '#ffb060', { a: 0.4, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.wash(El(RX, 160, 60, 50, 24), '#fff0b0', { a: 0.45, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    for (const [x, y, r, c] of [[RX - 46, 160, 26, '#e8c8c0'], [RX + 44, 162, 28, '#e8c8c0'], [RX - 76, 166, 20, '#c8a8b4'], [RX + 78, 166, 22, '#c8a8b4'], [RX - 18, 164, 22, '#fbe6d0'], [RX + 16, 166, 22, '#fbe6d0'], [RX - 104, 170, 14, '#a88aa4'], [RX + 108, 170, 14, '#a88aa4']]) {
      P.base(El(x, y, r, r * 0.8, 20), c, 2.2); P.wash(El(x + 3, y + r * 0.3, r * 0.8, r * 0.4, 16), '#7a5a8a', { a: 0.35, amp: 1.2, edge: 0.2 });
      P.ink(smooth([[x - r, y], [x - r * 0.6, y - r * 0.66], [x, y - r * 0.8], [x + r * 0.6, y - r * 0.66], [x + r, y]], false, 5), { c: '#8a5a70', w: 0.7, a: 0.6 });
    }
    // 바다와 땅
    const sea = smooth([[4, HZ], [120, HZ + 1], [240, HZ], [354, HZ], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(sea, null, 1.2);
    P.wash(sea, null, { a: 0.9, amp: 1.5, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, HZ, 0, 236); g.addColorStop(0, '#6a5a8c'); g.addColorStop(1, '#1e2050'); return g; } });
    for (let k = 0; k < 7; k++) P.wash(El(RX + ((k * 37) % 50) - 25, HZ + 8 + k * 7, 30 - k * 2, 2, 12), '#ffc078', { a: 0.5, mode: 'screen', amp: 0.8, edge: 0, gran: 0 });
    line([[6, HZ], [352, HZ]], { c: '#3a2a5c', w: 0.7, a: 0.7 });

    // ── 발사대 ──
    fill(R(RX - 60, HZ - 6, 120, 8), '#2a2848', { a: 0.95 });
    const tw = RX - 34;
    for (let y = 60; y < HZ - 6; y += 12) { line([[tw - 8, y], [tw + 8, y + 12]], { w: 0.7 }); line([[tw + 8, y], [tw - 8, y + 12]], { w: 0.7 }); line([[tw - 8, y], [tw + 8, y]], { w: 0.7 }); }
    line([[tw - 8, 60], [tw - 8, HZ - 6]], { w: 1.3 }); line([[tw + 8, 60], [tw + 8, HZ - 6]], { w: 1.3 }); line([[tw, 60], [tw, 46]], { w: 1 });
    line([[tw + 8, 96], [RX - 12, 100]], { w: 1.1 }); line([[tw + 8, 124], [RX - 12, 128]], { w: 1.1 });

    // ── 로켓 (막 떠올랐다) ──
    const top = 34, bot = 138;
    const hull = smooth([[RX - 9, bot], [RX - 9, top + 22], [RX - 6, top + 8], [RX, top], [RX + 6, top + 8], [RX + 9, top + 22], [RX + 9, bot]], false, 5);
    P.base(hull, '#fdfdfb', 0.5); P.wash([[RX + 2, top + 4], [RX + 9, top + 22], [RX + 9, bot], [RX + 2, bot]], '#9aa8c8', { a: 0.5, amp: 0.5 });
    P.wash([[RX - 9, top + 22], [RX - 6, top + 8], [RX, top], [RX - 2, top + 22]], '#ffd098', { a: 0.5, amp: 0.4 });                  // 불빛을 받은 쪽
    P.base(R(RX - 9, 74, 18, 6), '#c8443c', 0.3); P.base(R(RX - 9, 112, 18, 5), '#2c356c', 0.3);
    P.base(El(RX - 1, 58, 3.4, 3.4, 12), '#3a5a8c', 0.2); P.ink(El(RX - 1, 58, 3.4, 3.4, 12), { w: 0.6, closed: true });
    P.text('달', RX - 4.5, 98, '700 9px "Noto Sans KR", sans-serif', '#2c356c', { a: 0.95 }); P.text('빛', RX - 4.5, 109, '700 9px "Noto Sans KR", sans-serif', '#2c356c', { a: 0.95 });
    fill([[RX - 9, bot - 18], [RX - 20, bot + 2], [RX - 9, bot]], '#c8443c', { a: 0.9 }); fill([[RX + 9, bot - 18], [RX + 20, bot + 2], [RX + 9, bot]], '#8e2a34', { a: 0.9 });
    line(hull, { w: 1.1 }); line([[RX - 9, bot], [RX + 9, bot]], { w: 1 }); P.ink([[RX - 9, bot - 18], [RX - 20, bot + 2], [RX - 9, bot]], { w: 0.9 }); P.ink([[RX + 9, bot - 18], [RX + 20, bot + 2], [RX + 9, bot]], { w: 0.9 });
    fill([[RX - 6, bot], [RX + 6, bot], [RX + 8, bot + 6], [RX - 8, bot + 6]], '#55587a', { a: 0.95 });

    // ── 앞: 언덕과 구경하는 사람들 ──
    const hill = smooth([[4, 244], [4, 214], [50, 200], [110, 198], [170, 208], [230, 224], [280, 244]], false, 6);
    P.base(hill, '#12122e', 0.8);
    function watcher(x, y, s, pose) {
      const b = smooth([[x - 9 * s, y], [x - 8 * s, y - 24 * s], [x - 4 * s, y - 30 * s], [x + 4 * s, y - 30 * s], [x + 8 * s, y - 24 * s], [x + 9 * s, y]], false, 4);
      P.base(b, '#12122e', 0.5); P.base(El(x, y - 37 * s, 6 * s, 7 * s, 14), '#12122e', 0.4);
      P.ink(smooth([[x + 2 * s, y - 43 * s], [x + 6 * s, y - 38 * s], [x + 5 * s, y - 30 * s], [x + 8.5 * s, y - 24 * s], [x + 9 * s, y - 8 * s]], false, 5), { c: '#ffb878', w: 1.1, gap: 0.04, a: 0.9 });
      if (pose === 'point') P.ink(smooth([[x + 6 * s, y - 26 * s], [x + 18 * s, y - 34 * s], [x + 28 * s, y - 46 * s]], false, 5), { c: '#12122e', w: 4.5 * s, gap: 0, a: 1 });
      if (pose === 'pray') P.ink(smooth([[x - 6 * s, y - 24 * s], [x, y - 14 * s], [x + 6 * s, y - 24 * s]], false, 5), { c: '#2a2a4c', w: 4 * s, gap: 0, a: 1 });
      if (pose === 'kid') { P.ink([[x + 4 * s, y - 24 * s], [x + 10 * s, y - 40 * s]], { c: '#12122e', w: 3 * s, gap: 0, a: 1 }); }
    }
    watcher(46, 214, 1.1, 'pray'); watcher(84, 210, 1.2, 'point'); watcher(124, 212, 0.7, 'kid');
    // 삼각대 위의 사진기
    for (const dx of [-9, 0, 9]) P.ink([[160, 196], [160 + dx, 220]], { c: '#12122e', w: 1.4, gap: 0 });
    P.base(R(152, 186, 18, 11), '#12122e', 0.4); P.base(R(168, 189, 8, 5), '#12122e', 0.3);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 14);
    const stars = []; { const r = root.WC.rng(77); for (let i = 0; i < 26; i++) stars.push([20 + r() * 320, 16 + r() * 70, r() * 6]); }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      for (const [x, y, ph] of stars) { if (Math.abs(x - RX) < 14) continue; fg.globalAlpha = 0.35 + 0.45 * Math.max(0, Math.sin(t * 1.6 + ph)); fg.fillStyle = '#fffbe6'; fg.fillRect(x, y, 1.2, 1.2); }
      fg.globalAlpha = 1;
      // 불기둥: 길이와 굵기가 떨린다
      const fl = 26 + Math.sin(t * 17) * 3 + Math.sin(t * 9.3) * 2, wv = Math.sin(t * 23) * 1.2;
      for (const [w, len, c] of [[9, fl, '#ff8a3a'], [6, fl * 0.78, '#ffd060'], [3, fl * 0.5, '#fffbe0']]) {
        fg.fillStyle = c; fg.beginPath(); fg.moveTo(RX - w, 144); fg.quadraticCurveTo(RX - w * 0.8 + wv, 144 + len * 0.6, RX + wv, 144 + len); fg.quadraticCurveTo(RX + w * 0.8 + wv, 144 + len * 0.6, RX + w, 144); fg.closePath(); fg.fill();
      }
      // 발사대 아래에서 번져 나오는 연기
      for (let k = 0; k < 8; k++) {
        const u = (t * 0.3 + k / 8) % 1, dir = k & 1 ? 1 : -1, x = RX + dir * (10 + u * 80), y = 166 - Math.sin(u * Math.PI) * 10;
        fg.globalAlpha = (1 - u) * 0.5; fg.fillStyle = '#fff0e0'; fg.beginPath(); fg.arc(x, y, 4 + u * 12, 0, 7); fg.fill();
      }
      fg.globalAlpha = 1;
      // 발사탑의 빨간 등, 사진기의 녹화 불빛
      if (Math.floor(t * 1.5) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(RX - 34, 45, 1.8, 0, 7); fg.fill(); }
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(155, 189, 1.2, 0, 7); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.rocketLaunch = { w: 358, h: 240, setup: rocketLaunch };
})(typeof globalThis !== 'undefined' ? globalThis : this);
