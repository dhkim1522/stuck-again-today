// 이벤트 한 컷: 데이터센터 먹통 (전용 그림). 수채화 펜 담채판, 358×240.
//   serverSmoke 발표: 데이터센터 복도. 양쪽으로 서버 랙이 멀어지고, 복도 끝에서 연기가 흘러나온다. 랙의 불빛은 거의 다 꺼졌고 빨간 경고등이 돈다. 앞에 노트북을 안은 기술자가 멍하니 서 있다.
// 읽혀야 하는 것: ① 줄지어 선 랙과 꺼진 불빛 ② 복도 끝의 연기와 빨간 경고등 ③ 작은 사람.
// 그림 속 글자: 회사 이름 없음. 랙의 라벨은 흐린 줄. 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22223a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function serverSmoke(canvases, dpr) {
    const W = 358, H = 240, seed = 561;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    const VX = 179, VY = 104;   // 소실점
    // 복도: 어두운 남색, 끝만 연기로 뿌옇고 붉다
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(VX, VY, 10, VX, VY, 250); g.addColorStop(0, '#5a4a5a'); g.addColorStop(0.3, '#1e1e3a'); g.addColorStop(1, '#0a0a18'); return g; } });
    // 바닥 타일 (소실점으로 모이는 선)과 천장 조명 띠
    const floor = [[0, 240], [W, 240], [VX + 40, VY + 10], [VX - 40, VY + 10]];
    P.base(floor, '#1a1c30', 0.5); P.wash(floor, '#24263e', { a: 0.4, amp: 1, gran: 0.1 });
    for (let k = -3; k <= 3; k++) line([[VX + k * 13, VY + 10], [VX + k * 70, 240]], { c: '#0e0e20', w: 0.8, gap: 0.1, a: 0.6 });
    for (let z = 1.1; z < 9; z *= 1.3) { const y = VY + 136 / z; line([[VX - 40 * (1 + (136 / z) / 136 * 2.6), y], [VX + 40 * (1 + (136 / z) / 136 * 2.6), y]], { c: '#0e0e20', w: 0.7, gap: 0.1, a: 0.5 }); }
    const ceil = [[0, 0], [W, 0], [VX + 40, VY - 10], [VX - 40, VY - 10]];
    P.base(ceil, '#0c0c1a', 0.5); line([[VX - 40, VY - 10], [0, 0]], { c: '#05050e', w: 1, gap: 0 }); line([[VX + 40, VY - 10], [W, 0]], { c: '#05050e', w: 1, gap: 0 });
    for (let z = 1.05; z < 8; z *= 1.4) { const y = VY - 100 / z, w = 18 / z; P.base(R(VX - w, y - 1.5 / z, w * 2, 3 / z + 1), '#2a2a44', 0.2); }   // 꺼진 천장등
    // 양쪽 랙: 가까운 것부터 멀리. 검은 캐비닛에 불빛 점들 (대부분 꺼짐, 몇 개 빨강·초록 없음)
    const rack = (side, z0, z1) => {
      const u = 1.55 * side, gx = (z, uu) => VX + uu * 100 / z, gy = (z) => VY + 136 / z, top = (z) => VY - 110 / z;
      const xa = gx(z0, u), xb = gx(z1, u), ya = gy(z0), yb = gy(z1), ta = top(z0), tb = top(z1);
      const face = [[xa, ta], [xb, tb], [xb, yb], [xa, ya]];
      P.base(face, '#141626', 0.5); P.wash(face, '#0a0a18', { a: 0.5, amp: 0.6, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(Math.min(xa, xb), 0, Math.max(xa, xb), 0); g.addColorStop(side < 0 ? 0 : 1, 'rgba(0,0,0,0)'); g.addColorStop(side < 0 ? 1 : 0, '#06060f'); return g; } });
      line(face, { c: '#05050e', w: 1, closed: true });
      // 선반 가로선과 불빛 점
      const n = Math.max(3, Math.round(16 / z0));
      for (let i = 1; i < n; i++) { const f = i / n; line([[xa, ta + (ya - ta) * f], [xb, tb + (yb - tb) * f]], { c: '#20223a', w: 0.7, gap: 0.05, a: 0.8 }); }
      const r = root.WC.rng(z0 * 100 + side);
      for (let i = 0; i < n * 2; i++) { const f = (i + 0.5) / (n * 2), ff = r(), x = xa + (xb - xa) * ff, y = ta + (tb - ta) * ff + ((ya - ta) + ((yb - tb) - (ya - ta)) * ff) * f; const q = r(); if (q < 0.78) P.base(El(x, y, 1.1, 1.1, 8), '#2a2a3a', 0.1); else P.base(El(x, y, 1.3, 1.3, 8), q < 0.92 ? '#ff5a4a' : '#ffb040', 0.1); }
    };
    for (const side of [-1, 1]) { rack(side, 5, 9); rack(side, 3, 5); rack(side, 1.9, 3); rack(side, 1.25, 1.9); rack(side, 0.92, 1.25); }
    // 복도 끝: 연기와 붉은 경고등 (가장 밝은 곳)
    P.wash(El(VX, VY, 38, 30, 24), '#ff6a5a', { a: 0.4, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.wash(El(VX, VY + 6, 26, 18, 20), '#fff0e0', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    for (const [dx, dy, rx, ry] of [[-6, -20, 22, 14], [10, -36, 26, 16], [-14, -50, 30, 18], [8, -66, 34, 20]]) P.wash(El(VX + dx, VY + dy, rx, ry, 20), '#9a8aa0', { a: 0.28, mode: 'screen', amp: 3, edge: 0, gran: 0.1 });   // 천장을 타고 번지는 연기
    // 바닥에 비친 붉은 빛
    P.wash(smooth([[VX - 20, VY + 12], [VX + 20, VY + 12], [VX + 60, 240], [VX - 60, 240]], true, 2), '#ff6a5a', { a: 0.16, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    // 기술자: 노트북을 안고 복도 가운데 멍하니 서 있다 (키 100, 뒷모습 반 옆모습)
    const px = 196, py = 230, h = 104, hw = 21, hr = 9, hy = py - h * 0.88;
    const coat = smooth([[px - hw, py - h * 0.46], [px - hw * 0.9, py - h * 0.72], [px - hw * 0.4, py - h * 0.8], [px + hw * 0.4, py - h * 0.8], [px + hw * 0.9, py - h * 0.72], [px + hw, py - h * 0.46], [px + hw * 0.8, py - h * 0.34], [px - hw * 0.8, py - h * 0.34]], true, 4);
    P.base(coat, '#3a4a6a', 0.6); P.wash(coat, '#1e2a44', { a: 0.4, amp: 0.6 }); line(coat, { w: 1, closed: true });
    P.wash(smooth([[px - hw * 0.9, py - h * 0.72], [px + hw * 0.9, py - h * 0.72], [px + hw * 0.6, py - h * 0.6], [px - hw * 0.6, py - h * 0.6]], true, 2), '#ff6a5a', { a: 0.3, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 어깨에 닿은 붉은 빛
    for (const s of [-1, 1]) { const leg = R(px + s * hw * 0.45 - hw * 0.3, py - h * 0.36, hw * 0.6, h * 0.34); P.base(leg, '#2a2a3a', 0.5); line(leg, { w: 0.9, closed: true }); }
    P.base(El(px, hy, hr, hr * 1.1, 18), '#f2c4a0', 0.5); P.wash(El(px, hy, hr, hr * 1.1, 18), '#d89a78', { a: 0.25, amp: 0.4 }); line(El(px, hy, hr, hr * 1.1, 18), { w: 1, closed: true });
    const hair = smooth([[px - hr, hy - 2], [px - hr * 0.9, hy - 8], [px - 3, hy - 12], [px + 4, hy - 11], [px + hr * 0.9, hy - 8], [px + hr, hy - 2], [px + hr * 0.8, hy - 5], [px, hy - 6], [px - hr * 0.8, hy - 5]], true, 3);
    P.base(hair, '#3a2a2a', 0.4); line(hair, { w: 0.9, closed: true });
    for (const s of [-1, 1]) { P.base(El(px + s * 4, hy + 1, 2.2, 2.6, 10), '#ffffff', 0.2); P.dab(px + s * 4, hy + 1.4, 1.2, 1.5, INK, 1); }   // 동그래진 눈
    P.base(El(px, hy + 6, 1.6, 2.2, 8), '#5a2a2a', 0.2);   // 벌어진 입
    P.base(R(px - 16, py - h * 0.5, 32, 4), '#2a2a3a', 0.3); P.base(smooth([[px - 16, py - h * 0.5], [px + 16, py - h * 0.5], [px + 14, py - h * 0.68], [px - 14, py - h * 0.68]], true, 2), '#1a1a2c', 0.3); line(smooth([[px - 16, py - h * 0.5], [px + 16, py - h * 0.5], [px + 14, py - h * 0.68], [px - 14, py - h * 0.68]], true, 2), { w: 0.9, closed: true });   // 안은 노트북
    P.wash(El(px, py - h * 0.58, 14, 8, 14), '#62a2ff', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    // 왼쪽 가까운 랙에 붙은 "주의" 딱지 (흐린 줄 라벨)
    P.base(R(22, 150, 22, 10), '#f2c230', 0.3); P.text('주의', 33, 158, NOTO(900, 7), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 경고등이 돈다 (복도 끝의 붉은 빛이 커졌다 작아졌다), 연기가 흐른다, 랙의 빨간 점이 깜빡인다
      const b = 0.5 + 0.5 * Math.sin(t * 5);
      fg.globalAlpha = 0.12 + 0.22 * b; fg.fillStyle = '#ff6a5a'; fg.beginPath(); fg.ellipse(VX, VY, 46 + 10 * b, 36 + 8 * b, 0, 0, 7); fg.fill();
      fg.globalAlpha = 0.06 + 0.1 * b; fg.beginPath(); fg.moveTo(VX - 20, VY + 12); fg.lineTo(VX + 20, VY + 12); fg.lineTo(VX + 60, 240); fg.lineTo(VX - 60, 240); fg.closePath(); fg.fill();
      fg.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { const u = ((t * 0.18 + i / 5) % 1), x = VX + Math.sin(u * 5 + i) * 10 - 4, y = VY - 10 - u * 90, rx = 10 + u * 36, ry = 6 + u * 18; fg.globalAlpha = 0.2 * (1 - u); fg.fillStyle = '#b0a0b8'; fg.beginPath(); fg.ellipse(x, y, rx, ry, 0, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      if (Math.floor(t * 2.5) & 1) { fg.fillStyle = '#ff5a4a'; for (const [x, y] of [[48, 126], [60, 140], [300, 120], [312, 150], [44, 170]]) { fg.beginPath(); fg.arc(x, y, 1.4, 0, 7); fg.fill(); } }
      // 노트북 화면이 깜빡인다 (연결 끊김)
      if ((t % 3) < 0.4) { fg.globalAlpha = 0.5; fg.fillStyle = '#62a2ff'; fg.beginPath(); fg.ellipse(px, py - h * 0.58, 14, 8, 0, 0, 7); fg.fill(); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.serverSmoke = { w: 358, h: 240, setup: serverSmoke };
})(typeof globalThis !== 'undefined' ? globalThis : this);
