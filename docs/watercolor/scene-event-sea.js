// 이벤트 한 컷: 바다 (시추·뱃길 사건). 수채화 펜 담채판, 358×240.
// 가스전 시추 결과, 크루즈 노선처럼 "바다에서 무슨 일이 난다"는 사건에 쓴다.
// 읽혀야 하는 것: 먼바다의 시추선에서 불꽃이 오르고, 큰 여객선이 그 옆을 지나간다. 나올지 안 나올지는 바다만 안다.
// 구도: 시추선(왼쪽, 세로로 높다)과 여객선(오른쪽, 가로로 길다)이 수평선 위에 마주 선다. 앞은 넘실대는 물결.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22304c';

  function seaRig(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 311);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 312);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const HZ = 138;

    // ── 하늘 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, HZ); g.addColorStop(0, '#3f8ad8'); g.addColorStop(0.7, '#a8d4ee'); g.addColorStop(1, '#f4ecd4'); return g; } });
    P.cloud([[196, 54, 20], [222, 44, 26], [252, 50, 22], [278, 58, 15]], { bottom: 68 }); P.cloud([[30, 96, 12], [48, 90, 16], [68, 96, 12]], { bottom: 104 });

    // ── 바다 ──
    const sea = smooth([[4, HZ], [120, HZ + 1], [240, HZ], [354, HZ], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(sea, null, 1.2);
    P.wash(sea, null, { a: 0.9, amp: 1.5, blooms: 2, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(0, HZ, 0, 236); g.addColorStop(0, '#5ab4c8'); g.addColorStop(0.4, '#2f7ab0'); g.addColorStop(1, '#1c3f84'); return g; } });
    line([[6, HZ], [352, HZ]], { w: 0.7, a: 0.7 });
    for (let k = 0; k < 9; k++) { const y = HZ + 8 + k * k * 1.1 + k * 3, x0 = 12 + ((k * 61) % 90); for (let x = x0; x < 340; x += 70 + k * 9) P.ink(smooth([[x, y], [x + 8 + k, y - 2 - k * 0.3], [x + 18 + k * 2, y], [x + 28 + k * 3, y - 2 - k * 0.3]], false, 5), { c: '#dff2f8', w: 0.8 + k * 0.12, a: 0.7, gap: 0.03 }); }

    // ── 여객선 (오른쪽, 왼쪽으로 간다) ──
    const sx = 250, sy = HZ + 6;
    const hull = [[sx - 70, sy - 14], [sx + 78, sy - 14], [sx + 70, sy + 2], [sx - 56, sy + 2]];
    P.base(hull, '#fdfdf8', 0.6); P.wash([[sx - 64, sy - 6], [sx + 74, sy - 6], [sx + 70, sy + 2], [sx - 56, sy + 2]], '#1f3f84', { a: 0.9, amp: 0.4 });
    for (const [x0, x1, y, hgt] of [[sx - 50, sx + 66, sy - 24, 10], [sx - 36, sx + 56, sy - 33, 9], [sx - 20, sx + 40, sy - 41, 8]]) { P.base(R(x0, y, x1 - x0, hgt), '#fdfdf8', 0.4); P.wash(R(x0, y + hgt - 3, x1 - x0, 3), '#b4c4dc', { a: 0.5, amp: 0.3 }); P.inkRect(x0, y, x1 - x0, hgt, { w: 0.7 }); for (let x = x0 + 5; x < x1 - 5; x += 7) P.base(R(x, y + 3, 4, 3), '#3a6aa8', 0.2); }
    for (const fx of [sx + 4, sx + 22]) { fill([[fx, sy - 41], [fx + 2, sy - 54], [fx + 11, sy - 54], [fx + 12, sy - 41]], '#18a48c', { a: 0.9 }); P.ink([[fx, sy - 41], [fx + 2, sy - 54], [fx + 11, sy - 54], [fx + 12, sy - 41]], { w: 0.8 }); P.base(R(fx + 2, sy - 54, 9, 3), '#22304c', 0.2); }
    P.ink(hull.concat([hull[0]]), { c: INK, w: 1.1 }); line([[sx - 64, sy - 6], [sx + 74, sy - 6]], { w: 0.6 });
    P.text('달빛호', sx - 44, sy - 7.5, '700 7px "Noto Sans KR", sans-serif', '#fdfdf8', { mode: 'source-over', a: 0.95 });
    P.wash(El(sx, sy + 6, 80, 4, 20), '#16306c', { a: 0.45, amp: 1, edge: 0.1 });

    // ── 시추선 (왼쪽) ──
    const rx = 92, ry = HZ + 10;
    for (const lx of [rx - 34, rx - 12, rx + 12, rx + 34]) { fill(R(lx - 3, ry - 26, 6, 32), '#d8a03a', { a: 0.9 }); P.inkRect(lx - 3, ry - 26, 6, 32, { w: 0.7 }); }
    line([[rx - 34, ry - 6], [rx + 34, ry - 22]], { w: 0.7 }); line([[rx - 34, ry - 22], [rx + 34, ry - 6]], { w: 0.7 });
    fill(R(rx - 44, ry - 38, 88, 12), '#e8e2d6', { a: 0.6 }); P.wash(R(rx - 44, ry - 31, 88, 5), '#8a94ac', { a: 0.5, amp: 0.4 }); P.inkRect(rx - 44, ry - 38, 88, 12, { w: 1 });
    fill(R(rx - 40, ry - 56, 26, 18), '#c8443c', { a: 0.9 }); P.inkRect(rx - 40, ry - 56, 26, 18, { w: 0.8 }); for (let k = 0; k < 3; k++) P.base(R(rx - 37 + k * 8, ry - 52, 5, 4), '#fbf8ea', 0.2);
    fill(El(rx - 27, ry - 60, 12, 3, 14), '#f4f6f8', { a: 0.6 }); P.ink(El(rx - 27, ry - 60, 12, 3, 14), { w: 0.7, closed: true });                                   // 헬기장
    // 시추탑
    const tb = ry - 38, tt = ry - 118;
    line([[rx - 6, tb], [rx + 6, tt]], { w: 1.2 }); line([[rx + 24, tb], [rx + 12, tt]], { w: 1.2 }); line([[rx + 6, tt], [rx + 12, tt]], { w: 1.2 });
    for (let k = 0; k < 6; k++) { const u0 = k / 6, u1 = (k + 1) / 6, xl0 = rx - 6 + 12 * u0, xr0 = rx + 24 - 12 * u0, xl1 = rx - 6 + 12 * u1, xr1 = rx + 24 - 12 * u1, y0 = tb + (tt - tb) * u0, y1 = tb + (tt - tb) * u1; line([[xl0, y0], [xr1, y1]], { w: 0.6 }); line([[xr0, y0], [xl1, y1]], { w: 0.6 }); line([[xl0, y0], [xr0, y0]], { w: 0.6 }); }
    // 기중기와 불꽃 대
    line([[rx + 30, ry - 38], [rx + 62, ry - 78]], { c: '#d8a03a', w: 2 }); line([[rx + 62, ry - 78], [rx + 62, ry - 60]], { w: 0.7 });
    line([[rx - 44, ry - 36], [rx - 72, ry - 62]], { w: 1.6 });
    P.wash(El(rx, ry + 12, 52, 4, 18), '#16306c', { a: 0.45, amp: 1, edge: 0.1 });

    // ── 앞의 큰 물결 ──
    const wave = [[4, 244]]; for (let x = 4; x <= 354; x += 6) wave.push([x, 214 + Math.sin(x * 0.045) * 7 + Math.sin(x * 0.13) * 2]); wave.push([354, 244]);
    P.wash(wave, '#12296a', { a: 0.6, amp: 1.2, gran: 0.08 });
    P.ink(wave.slice(1, -1), { c: '#dff2f8', w: 1.2, a: 0.8, gap: 0.04 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 17);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round';
      // 불꽃 대 끝의 불
      const fl = 9 + Math.sin(t * 11) * 2 + Math.sin(t * 6.3) * 1.5, bx = 20, byy = 86;
      for (const [w, s, c] of [[5, 1, '#ff7a2a'], [3.2, 0.7, '#ffc040'], [1.6, 0.4, '#fff6c8']]) { fg.fillStyle = c; fg.beginPath(); fg.moveTo(bx - w, byy); fg.quadraticCurveTo(bx - w - 2, byy - fl * s * 0.6, bx - 3, byy - fl * s * 1.3); fg.quadraticCurveTo(bx + w, byy - fl * s * 0.5, bx + w, byy); fg.closePath(); fg.fill(); }
      // 여객선 굴뚝의 연기
      for (let k = 0; k < 5; k++) { const u = (t * 0.22 + k / 5) % 1; fg.globalAlpha = (1 - u) * 0.6; fg.fillStyle = '#f4f2ee'; fg.beginPath(); fg.arc(262 + u * 46 + (k & 1) * 16, 88 - u * 22, 3 + u * 7, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 갈매기
      fg.strokeStyle = INK; fg.lineWidth = 1.1;
      for (let i = 0; i < 4; i++) { const x = (40 + i * 83 + t * (7 + i * 2)) % 380 - 10, y = 78 + i * 9 + Math.sin(t * 1.4 + i) * 4, fl2 = Math.sin(t * 7 + i * 2) * 2.4; fg.beginPath(); fg.moveTo(x - 5, y - fl2); fg.quadraticCurveTo(x - 2, y - 2, x, y); fg.quadraticCurveTo(x + 2, y - 2, x + 5, y - fl2); fg.stroke(); }
      // 물결의 반짝임, 시추탑 꼭대기의 등
      for (let i = 0; i < 14; i++) { const u = (t * 0.5 + i * 0.37) % 1; fg.globalAlpha = Math.sin(u * Math.PI) * 0.8; fg.fillStyle = '#ffffff'; fg.fillRect(20 + ((i * 53) % 320), 150 + ((i * 29) % 70), 3 + (i % 3), 1); }
      fg.globalAlpha = 1;
      if (Math.floor(t * 1.5) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(101, 28, 1.8, 0, 7); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.seaRig = { w: 358, h: 240, setup: seaRig };
})(typeof globalThis !== 'undefined' ? globalThis : this);
