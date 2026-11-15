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

  // ── 후속 단계: 보상으로 온 커피 쿠폰 한 장 (coffeeCoupon, 2026-11-15) ──
  // 읽혀야 하는 것: ① 손에 든 폰 화면의 "사과" 알림과 그 아래 커피 쿠폰 한 장(컵 그림, 바코드) ② 쿠폰이 화면의 절반을 차지하는 허탈함 ③ 댓글 "한 장?".
  // 1인칭: 회사 책상 위(나무 상판, 키보드 귀퉁이)에서 폰을 든 손. 회사 이름 없음.
  function coffeeCoupon(canvases, dpr) {
    const W = 358, H = 240, seed = 571;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // 책상: 위에서 본 나무 상판, 왼쪽 위에 키보드 귀퉁이, 오른쪽에 빈 종이컵 (진짜 커피는 없다)
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.75, amp: 3, seg: 9, blooms: 1, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#d8b890'); g.addColorStop(0.5, '#c4a078'); g.addColorStop(1, '#9a7a58'); return g; } });
    for (let k = 0; k < 9; k++) line([[0, 20 + k * 26], [W, 14 + k * 26 + (k % 2) * 6]], { c: '#8a6a48', w: 0.6, gap: 0.3, a: 0.35, wob: 1.2 });   // 나뭇결
    P.base(R(0, 0, 118, 54), '#3a3a4a', 0.8); for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { P.base(R(6 + c * 16, 6 + r * 16, 12, 12), '#5a5a6e', 0.3); }   // 키보드 귀퉁이
    P.wash(R(0, 0, 118, 54), '#1a1a2c', { a: 0.3, amp: 0.5, gran: 0.05 });
    const cupX = 318, cupY = 150;   // 빈 종이컵 (위에서 봄)
    P.base(El(cupX, cupY, 24, 24, 24), '#f4f0e8', 0.5); line(El(cupX, cupY, 24, 24, 24), { w: 1, closed: true });
    P.base(El(cupX, cupY, 17, 17, 20), '#e8e0d0', 0.4); P.wash(El(cupX, cupY, 17, 17, 20), '#8a6a48', { a: 0.5, amp: 0.5, gran: 0.1 }); P.wash(El(cupX + 2, cupY + 3, 9, 7, 14), '#4a2a18', { a: 0.5, amp: 0.4 });   // 바닥에 남은 커피 자국
    line(El(cupX, cupY, 17, 17, 20), { w: 0.7, closed: true, a: 0.7 });
    // 폰: 화면 가운데, 아래로 빠져나간다
    const px = 100, py = 4, pw = 166, ph = 250, sx = px + 7, sy = py + 8, sw = pw - 14;
    P.wash(smooth([[px - 6, py + 10], [px + pw + 8, py + 6], [px + pw + 12, 240], [px - 10, 240]], true, 3), '#1a1a2c', { a: 0.35, amp: 2, edge: 0.4 });   // 책상에 진 폰 그림자
    P.base(smooth([[px, py + 10], [px + 10, py], [px + pw - 10, py], [px + pw, py + 10], [px + pw, ph], [px, ph]], true, 3), '#1c1e34', 0.6);
    P.base(R(sx, sy, sw, 240 - sy), '#f4f6fa', 0.3);
    // 화면: 알림 머리줄
    P.base(R(sx, sy, sw, 16), '#eef0f6', 0.2); P.text('알림', sx + sw / 2, sy + 11, NOTO(700, 8), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
    P.text('‹', sx + 6, sy + 12, NOTO(700, 10), '#1a1a2c', { mode: 'source-over', a: 0.95 });
    // 사과 글
    let y = sy + 30;
    P.base(El(sx + 14, y, 7, 7, 14), '#3f8fe8', 0.2); P.text('!', sx + 14, y + 3, NOTO(900, 9), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.text('고객님께 사과드립니다', sx + 26, y + 3, NOTO(700, 8.5), '#1a1a2c', { mode: 'source-over', a: 0.98 });
    y += 14; P.text('어제 장애로 불편을 드려 죄송합니다.', sx + 8, y + 3, NOTO(500, 6.5), '#4a4a66', { mode: 'source-over', a: 0.95 });
    y += 10; P.text('감사의 뜻으로 전 고객께 드립니다.', sx + 8, y + 3, NOTO(500, 6.5), '#4a4a66', { mode: 'source-over', a: 0.95 });
    // 쿠폰 한 장: 화면 절반. 양쪽에 반원 홈이 파인 표, 왼쪽에 컵, 오른쪽에 글, 아래 바코드
    const kx = sx + 8, ky = y + 12, kw = sw - 16, kh = 86;
    P.wash(R(kx + 2, ky + 3, kw, kh), '#1c1e34', { a: 0.2, amp: 0.8, edge: 0.2 });
    P.base(R(kx, ky, kw, kh), '#fff8e8', 0.4); P.ink(R(kx, ky, kw, kh), { c: '#b89060', w: 0.9, closed: true, gap: 0.25 });   // 점선 테두리
    for (const s of [0, 1]) { P.base(El(kx + s * kw, ky + 58, 5, 5, 12), '#f4f6fa', 0.2); line(El(kx + s * kw, ky + 58, 5, 5, 12), { c: '#b89060', w: 0.8, closed: true, a: 0.8 }); }
    line([[kx + 6, ky + 58], [kx + kw - 6, ky + 58]], { c: '#b89060', w: 0.7, gap: 0.4, a: 0.8 });   // 절취선
    P.base(R(kx, ky, kw, 13), '#6a3a1a', 0.3); P.text('보상 쿠폰', kx + kw / 2, ky + 9.5, NOTO(700, 7), '#fff0d0', { mode: 'source-over', a: 0.98, align: 'center' });
    // 컵 그림 (왼쪽): 테이크아웃 컵과 김
    const cx2 = kx + 26, cy2 = ky + 40;
    P.base(smooth([[cx2 - 12, cy2 - 10], [cx2 + 12, cy2 - 10], [cx2 + 9, cy2 + 14], [cx2 - 9, cy2 + 14]], true, 2), '#ffffff', 0.4); line(smooth([[cx2 - 12, cy2 - 10], [cx2 + 12, cy2 - 10], [cx2 + 9, cy2 + 14], [cx2 - 9, cy2 + 14]], true, 2), { c: '#6a3a1a', w: 1, closed: true });
    P.base(R(cx2 - 14, cy2 - 14, 28, 5), '#8a4a20', 0.3); P.base(R(cx2 - 9, cy2 - 2, 18, 8), '#c8884a', 0.3);   // 뚜껑과 컵홀더
    for (const dx of [-5, 0, 5]) line(smooth([[cx2 + dx, cy2 - 18], [cx2 + dx - 2, cy2 - 23], [cx2 + dx + 1, cy2 - 28]], false, 4), { c: '#b8a090', w: 0.9, gap: 0.1, a: 0.7 });   // 김
    P.text('아메리카노', kx + 52, ky + 33, NOTO(700, 9.5), '#2a1a0a', { mode: 'source-over', a: 0.98 });
    P.text('(R) 1잔', kx + 52, ky + 46, NOTO(700, 8), '#6a3a1a', { mode: 'source-over', a: 0.95 });
    P.base(R(kx + kw - 30, ky + 18, 24, 11), '#d8282c', 0.2); P.text('1장', kx + kw - 18, ky + 26.5, NOTO(900, 7), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    // 바코드와 유효기간
    const bx = kx + 12, by = ky + 64, r = root.WC.rng(77);
    for (let x = bx; x < kx + kw - 60; x += 2) { const w = r() < 0.5 ? 0.8 : 1.6; P.base(R(x, by, w, 20), '#1a1a2c', 0.1); if (r() < 0.3) x += 1; }
    P.text('유효기간 7일', kx + kw - 8, by + 10, NOTO(700, 6.5), '#4a4a66', { mode: 'source-over', a: 0.95, align: 'right' });
    P.text('매장 제시', kx + kw - 8, by + 19, NOTO(500, 5.5), '#8a8aa8', { mode: 'source-over', a: 0.9, align: 'right' });
    // 댓글 한 줄 (쿠폰 아래): "한 장요?"
    const my = ky + kh + 10;
    P.text('댓글', sx + 8, my, NOTO(700, 6.5), '#4a4a66', { mode: 'source-over', a: 0.95 });   // 수는 frame이 쓴다
    P.base(El(sx + 14, my + 12, 4.5, 4.5, 10), '#8ad0ff', 0.2); P.text('물린개미', sx + 22, my + 10, NOTO(700, 6), '#6a6a88', { mode: 'source-over', a: 0.9 });
    P.text('한 장요…?', sx + 22, my + 19, NOTO(500, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.98 });
    // 손: 왼손으로 폰을 받쳐 들었다. 손바닥은 폰 아래, 손가락 넷은 왼쪽 테두리를 감고, 엄지는 오른쪽 아래 화면 귀퉁이에
    const SKIN = '#f2c4a0', SKIN2 = '#d89a78';
    const palm = smooth([[px - 30, 240], [px - 34, 204], [px - 22, 180], [px + 6, 190], [px + 70, 214], [px + 110, 240]], true, 4);
    P.base(palm, SKIN, 0.7); P.wash(palm, SKIN2, { a: 0.3, amp: 0.6 }); line(palm, { w: 1, closed: true });
    for (let k = 0; k < 4; k++) { const fy = 100 + k * 24, f = smooth([[px - 20, fy + 18], [px - 26, fy + 4], [px - 14, fy - 4], [px + 10, fy], [px + 14, fy + 12], [px + 6, fy + 20]], true, 3); P.base(f, SKIN, 0.6); P.wash(f, SKIN2, { a: 0.25, amp: 0.4, grad: (t) => { const g = t.createLinearGradient(px - 26, 0, px + 14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, SKIN2); return g; } }); line(f, { w: 0.9, closed: true }); P.base(El(px + 6, fy + 6, 4, 3, 10), '#f6d8c8', 0.2); line(El(px + 6, fy + 6, 4, 3, 10), { w: 0.6, closed: true, a: 0.6 }); }   // 손가락과 손톱
    // 엄지: 오른쪽 아래에서 비스듬히 올라와 끝이 화면 위에 닿는다. 손톱은 끝에
    const thumb = smooth([[px + 118, 240], [px + 98, 216], [px + 98, 202], [px + 110, 194], [px + 128, 204], [px + 160, 240]], true, 4);
    P.base(thumb, SKIN, 0.6); P.wash(thumb, SKIN2, { a: 0.25, amp: 0.5, grad: (t) => { const g = t.createLinearGradient(px + 100, 200, px + 150, 240); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, SKIN2); return g; } }); line(thumb, { w: 1, closed: true });
    line(smooth([[px + 112, 214], [px + 122, 222], [px + 130, 234]], false, 4), { w: 0.7, gap: 0.2, a: 0.5 });   // 엄지 마디 주름
    P.base(El(px + 109, 203, 5.5, 4, 10), '#f6d8c8', 0.2); line(El(px + 109, 203, 5.5, 4, 10), { w: 0.6, closed: true, a: 0.6 });
    // 소매: 주황 겉옷 소맷부리 (왼쪽 아래)
    const sleeve = smooth([[px - 60, 240], [px - 52, 206], [px - 30, 196], [px - 22, 214], [px - 26, 240]], true, 4);
    P.base(sleeve, '#ee8430', 0.6); P.wash(sleeve, '#b85a1c', { a: 0.35, amp: 0.6 }); line(sleeve, { w: 1, closed: true });
    // 화면 빛이 손가락 끝에 어린다
    P.wash(El(px + 8, 150, 14, 60, 16), '#c8e4ff', { a: 0.2, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // "1장" 딱지가 숨 쉬듯 두근거리고, 댓글 수가 늘고, 바코드에 빛이 지나간다
      const b = 0.5 + 0.5 * Math.sin(t * 3);
      fg.globalAlpha = 0.25 * b; fg.fillStyle = '#ff5a4a'; fg.fillRect(kx + kw - 32, ky + 16, 28, 15); fg.globalAlpha = 1;
      fg.textAlign = 'left'; fg.textBaseline = 'alphabetic'; fg.font = '700 6.5px "Noto Sans KR", sans-serif'; fg.fillStyle = '#4a4a66';
      fg.fillText(String(10482 + Math.floor((t % 40) * 23)).replace(/\B(?=(\d{3})+$)/g, ','), sx + 24, my);
      const u = (t * 0.35) % 1; fg.globalAlpha = 0.35; fg.fillStyle = '#ffffff'; fg.fillRect(bx + u * (kw - 76), by, 6, 20); fg.globalAlpha = 1;
      // 컵 위의 김이 흔들린다 (쿠폰 속 그림인데도)
      fg.strokeStyle = '#b8a090'; fg.lineWidth = 0.9; fg.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2);
      for (const dx of [-5, 0, 5]) { fg.beginPath(); fg.moveTo(cx2 + dx, cy2 - 18); fg.quadraticCurveTo(cx2 + dx - 3 + Math.sin(t * 2 + dx) * 2, cy2 - 24, cx2 + dx + 1, cy2 - 29); fg.stroke(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.serverSmoke = { w: 358, h: 240, setup: serverSmoke };
  root.WCScenes.coffeeCoupon = { w: 358, h: 240, setup: coffeeCoupon };
})(typeof globalThis !== 'undefined' ? globalThis : this);
