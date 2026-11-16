// 이벤트 한 컷: 먼나라 단체 관광 재개 (전용 그림, group-tour). 수채화 펜 담채판, 358×240.
//   busPier: 아침 항구. 큰 흰 여객선에서 내린 관광객들이 깃발 든 가이드 둘레에 모이고, 부두에는 번호판 50번부터 관광버스가 끝없이 줄을 섰다.
// 읽혀야 하는 것: ① 줄 선 관광버스 행렬(50번부터) ② 큰 배 ③ 깃발 둘레의 모자 쓴 관광객 무리.
// 구도 (ART_RULES.md "멀리서 그릴 때"): 주인공 덩어리는 버스 행렬(화면 3분의 1), 사람은 뒷모습과 모자로만. 앞 = 가이드와 깃발, 중간 = 버스, 뒤 = 배와 바다.
//   소문(홈페이지에 올라왔다 내려감)·재개·해명(직원 실수) 세 단계에 같은 그림. 여행사·선사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function busPier(canvases, dpr) {
    const W = 358, H = 240, seed = 941;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);

    // ── 아침 하늘 → 바다 → 부두 콘크리트 ──
    const HZ = 92;
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 2, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fc0e8'); g.addColorStop(0.3, '#d8e8f0'); g.addColorStop(0.38, '#fbeedc'); g.addColorStop(0.385, '#4a90b8'); g.addColorStop(0.52, '#2a6a98'); g.addColorStop(0.54, '#c8c4b8'); g.addColorStop(1, '#9a968c'); return g; } });
    // 먼 섬 둘
    P.wash(smooth([[20, HZ], [40, HZ - 8], [70, HZ - 10], [96, HZ]], true, 3), '#9ab0c8', { a: 0.5, amp: 1, edge: 0.2 });
    P.wash(smooth([[300, HZ], [320, HZ - 6], [354, HZ - 7], [356, HZ]], true, 3), '#9ab0c8', { a: 0.45, amp: 1, edge: 0.2 });
    // 바다의 결
    for (let k = 0; k < 10; k++) line([[10 + k * 7, HZ + 4 + k * 3.2], [60 + k * 30, HZ + 5 + k * 3.2]], { c: '#1e5a88', w: 0.7, a: 0.3, gap: 0.3, wob: 0.6 });
    // 부두 바닥: 이음선과 노란 안전선
    for (let k = 0; k < 6; k++) line([[4, 136 + k * 20], [354, 132 + k * 20]], { c: '#6a665c', w: 0.7, a: 0.3, gap: 0.3, wob: 0.8 });
    fill([[4, 150], [354, 142], [354, 146], [4, 154]], '#f0c030', { a: 0.6 });

    // ── 큰 흰 여객선 (오른쪽 뒤): 선체, 갑판 셋, 굴뚝 둘, 창 줄, 트랩 ──
    { const hx0 = 128, hx1 = 356, hy = 128, ht = 30;
      const hull = smooth([[hx0, hy], [hx0 + 10, hy - ht], [hx1, hy - ht - 6], [hx1, hy + 2], [hx0 + 4, hy + 2]], true, 3);
      fill(hull, '#f6f3ee', { a: 0.95 }); line(hull, { w: 1, closed: true });
      fill([[hx0 + 2, hy - 4], [hx1, hy - 8], [hx1, hy + 2], [hx0 + 4, hy + 2]], '#1f3a6a', { a: 0.95 });                                 // 흘수선 아래 남색
      line([[hx0 + 6, hy - 12], [hx1, hy - 16]], { w: 0.7, a: 0.5, c: '#1f3a6a' });
      for (let k = 0; k < 22; k++) fill(El(hx0 + 24 + k * 10, hy - 20 - k * 0.1, 2.2, 2.2, 8), '#5a7aa8', { a: 0.9 });                     // 둥근 창
      for (let d = 0; d < 3; d++) { const dy = hy - ht - 6 - d * 13, x0 = hx0 + 30 + d * 16, x1 = hx1 - d * 2; fill([[x0, dy], [x1, dy - 2], [x1, dy + 13 - 2], [x0 - 6, dy + 13]], '#fbfaf6', { a: 0.95 }); line([[x0, dy], [x1, dy - 2]], { w: 0.8 }); line([[x0, dy], [x0 - 6, dy + 13]], { w: 0.8 }); for (let k = 0; k < 18 - d * 2; k++) P.base(R(x0 + 8 + k * 11, dy + 4, 6, 4), '#8fb8d8', 0.1); }   // 갑판 셋
      for (const fx of [hx1 - 70, hx1 - 36]) { const fy = hy - ht - 45; fill(smooth([[fx, fy + 10], [fx + 2, fy - 8], [fx + 16, fy - 10], [fx + 20, fy + 8]], true, 2), '#c8242c', { a: 0.95 }); line([[fx + 2, fy - 8], [fx + 16, fy - 10]], { w: 0.9 }); fill(R(fx + 2, fy - 6, 14, 3), '#1a1a26', { a: 0.9 }); }   // 굴뚝 둘
      P.base(R(hx0 + 60, hy - 24, 46, 6), '#9a9aa8', 0.1); P.wash(R(hx0 + 60, hy - 24, 46, 6), '#7a7a8a', { a: 0.4, amp: 0.4, edge: 0 });   // 배 이름 자리 흐린 띠
      // 트랩: 배에서 부두로 내려오는 비스듬한 통로
      fill([[hx0 + 40, hy - 10], [hx0 + 58, hy - 10], [hx0 + 24, hy + 30], [hx0 + 8, hy + 30]], '#d8d4cc', { a: 0.9 }); line([[hx0 + 40, hy - 10], [hx0 + 8, hy + 30]], { w: 0.8 }); line([[hx0 + 58, hy - 10], [hx0 + 24, hy + 30]], { w: 0.8 });
      for (let k = 0; k < 6; k++) line([[hx0 + 36 - k * 5, hy - 4 + k * 6], [hx0 + 54 - k * 5, hy - 4 + k * 6]], { w: 0.5, a: 0.4 });
    }

    // ── 관광버스 행렬: 뒤(작게, 오른쪽)에서 앞(크게, 왼쪽)으로 비스듬히. 번호판 50, 49, 48 … ──
    function bus(x, y, s, n) {   // (x, y) 버스 앞 왼쪽 아래, s 크기 배율
      const w = 70 * s, h = 34 * s, side = 26 * s;
      P.wash([[x + 6 * s, y + 4], [x + w + side + 6 * s, y + 4 - side * 0.3], [x + w + side + 6 * s, y + 8], [x + 6 * s, y + 8]], '#3a3a44', { a: 0.3, amp: 1, edge: 0 });   // 그림자
      const body = smooth([[x, y], [x, y - h + 4 * s], [x + 4 * s, y - h], [x + w - 2 * s, y - h], [x + w, y - h + 3 * s], [x + w, y]], true, 2);
      fill(body, '#f7f6f2', { a: 0.95 }); line(body, { w: 0.9, closed: true });
      const sd = [[x + w, y], [x + w, y - h + 3 * s], [x + w + side, y - h + 3 * s - side * 0.35], [x + w + side, y - side * 0.35]];
      fill(sd, '#e6e4de', { a: 0.95 }); line(sd, { w: 0.9, closed: true });
      fill([[x, y - 12 * s], [x + w, y - 12 * s], [x + w + side, y - 12 * s - side * 0.35], [x + w + side, y - 8 * s - side * 0.35], [x + w, y - 8 * s], [x, y - 8 * s]], '#2a62b8', { a: 0.95 });   // 파란 띠
      const ws = R(x + 4 * s, y - h + 5 * s, w - 8 * s, 14 * s); fill(ws, '#9ac8e8', { a: 0.85 }); line(ws, { w: 0.7, closed: true });                     // 앞 유리
      P.wash([[x + 6 * s, y - h + 6 * s], [x + 20 * s, y - h + 6 * s], [x + 10 * s, y - h + 18 * s], [x + 5 * s, y - h + 18 * s]], '#ffffff', { a: 0.4, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
      for (let k = 0; k < 4; k++) { const wx = x + w + 3 * s + k * side * 0.23, wy = y - h + 8 * s - (3 * s + k * side * 0.23) * 0.35; fill([[wx, wy], [wx + side * 0.18, wy - side * 0.18 * 0.35], [wx + side * 0.18, wy + 11 * s - side * 0.18 * 0.35], [wx, wy + 11 * s]], '#7ab0d8', { a: 0.85 }); }   // 옆 창
      for (const wx of [x + 12 * s, x + w - 12 * s]) { fill(El(wx, y + 1, 5 * s, 5 * s, 12), '#1a1a22', { a: 0.95 }); fill(El(wx, y + 1, 2 * s, 2 * s, 8), '#8a8a94', { a: 0.9 }); }   // 바퀴
      for (const lx of [x + 6 * s, x + w - 6 * s]) fill(El(lx, y - 16 * s, 2.4 * s, 2 * s, 8), '#f0c030', { a: 0.9 });   // 전조등
      P.base(R(x + w / 2 - 9 * s, y - h + 7 * s, 18 * s, 8 * s), '#fbfaf6', 0.1); line(R(x + w / 2 - 9 * s, y - h + 7 * s, 18 * s, 8 * s), { w: 0.6, closed: true, a: 0.7 });
      P.text(String(n), x + w / 2, y - h + 13.5 * s, NOTO(700, 8 * s + 1), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });   // 앞 유리의 번호판
    }
    // 멀리: 작은 버스들이 부두 끝까지 (번호 없이 점점 작게)
    for (let k = 0; k < 8; k++) { const s = 0.22 + k * 0.03, x = 318 - k * 20, y = 131 + k * 2.2; bus(x, y, s, ''); }
    bus(230, 152, 0.5, 46); bus(176, 170, 0.66, 47); bus(104, 194, 0.86, 48); bus(6, 226, 1.0, 49);
    // 맨 앞 버스의 앞 유리에 "50"은 화면 왼쪽 아래 끝: 가장 큰 50번 버스는 왼쪽 가장자리에서 반쯤 잘린다
    bus(-50, 262, 1.3, 50);

    // ── 관광객 무리 (배와 버스 사이, 뒷모습): 모자, 캐리어. 앞쪽 가이드의 노란 깃발 ──
    function person(x, y, s, hat, top) {
      const body = smooth([[x - 5 * s, y], [x - 5 * s, y - 10 * s], [x - 3 * s, y - 13 * s], [x + 3 * s, y - 13 * s], [x + 5 * s, y - 10 * s], [x + 5 * s, y]], true, 2);
      fill(body, top, { a: 0.9 }); line(body, { w: 0.6, closed: true, a: 0.7 });
      const head = El(x, y - 16 * s, 3.2 * s, 3.4 * s, 10); P.base(head, '#f0c8a8', 0.2); P.wash(head, '#d8a888', { a: 0.4, amp: 0.3 });
      if (hat) { fill(El(x, y - 18 * s, 4.6 * s, 1.6 * s, 10), hat, { a: 0.95 }); fill(El(x, y - 19.5 * s, 3 * s, 2.2 * s, 10), hat, { a: 0.95 }); } else P.wash(El(x, y - 17.5 * s, 3.2 * s, 2 * s, 10), '#2a2230', { a: 0.9, amp: 0.3 });
    }
    const TOPS = ['#e8e4dc', '#c85a5a', '#5a7ab8', '#f0d070', '#7ab08a', '#d8d4e8', '#3a3a4a'];
    const HATS = ['#ffffff', '#c8242c', null, '#f0c030', '#ffffff', null, '#ffffff'];
    const CROWD = [];
    for (let k = 0; k < 26; k++) { const x = 60 + (k * 37) % 190 + (k % 3) * 5, y = 146 + Math.floor(k / 5) * 7 + (k % 2) * 3; CROWD.push([x, y, 0.55 + (y - 146) / 90]); }
    CROWD.sort((a, b) => a[1] - b[1]).forEach(([x, y, s], k) => person(x, y, s, HATS[k % 7], TOPS[k % 7]));
    for (const [cx, cy] of [[86, 172], [150, 176], [212, 168]]) { fill(R(cx - 4, cy - 12, 8, 12), ['#8a4a7a', '#2a5a9a', '#c8c4c0'][cx % 3], { a: 0.95 }); line(R(cx - 4, cy - 12, 8, 12), { w: 0.6, closed: true }); line([[cx - 2, cy - 12], [cx - 2, cy - 18], [cx + 2, cy - 18], [cx + 2, cy - 12]], { w: 0.7 }); }   // 캐리어
    // 가이드: 왼쪽 앞, 노란 깃발을 높이 들었다 (화면 높이 절반). 깃발 천은 frame이 펄럭이게 다시 그린다
    const GX = 70, GY = 206;
    { const s = 1.4; const body = smooth([[GX - 7 * s, GY], [GX - 7 * s, GY - 14 * s], [GX - 4 * s, GY - 18 * s], [GX + 4 * s, GY - 18 * s], [GX + 7 * s, GY - 14 * s], [GX + 7 * s, GY]], true, 3); fill(body, '#2a62b8', { a: 0.95 }); line(body, { w: 0.9, closed: true });
      const head = El(GX, GY - 23 * s, 4.6 * s, 5 * s, 14); P.base(head, '#f0c8a8', 0.3); P.wash(head, '#d8a888', { a: 0.4, amp: 0.4 }); line(head, { w: 0.8, closed: true });
      fill(El(GX, GY - 26 * s, 6.5 * s, 2 * s, 12), '#f0c030', { a: 0.95 }); fill(El(GX, GY - 28 * s, 4.4 * s, 3 * s, 12), '#f0c030', { a: 0.95 }); line(El(GX, GY - 26 * s, 6.5 * s, 2 * s, 12), { w: 0.7, closed: true });   // 노란 모자
      const arm = smooth([[GX + 6 * s, GY - 16 * s], [GX + 12 * s, GY - 24 * s], [GX + 16 * s, GY - 34 * s], [GX + 20 * s, GY - 33 * s], [GX + 15 * s, GY - 22 * s], [GX + 9 * s, GY - 13 * s]], true, 3); fill(arm, '#2a62b8', { a: 0.95 }); line(arm, { w: 0.9, closed: true });
      P.base(El(GX + 18 * s, GY - 35 * s, 3 * s, 3 * s, 10), '#f0c8a8', 0.3); line(El(GX + 18 * s, GY - 35 * s, 3 * s, 3 * s, 10), { w: 0.8, closed: true });
      line([[GX + 25, GY - 52], [GX + 27, GY - 140]], { w: 1.4, c: '#5a4a3a', gap: 0 });   // 깃대
    }
    // 손 흔드는 관광객 몇은 frame에서

    const FLAG = { x: GX + 27, y: GY - 140 };
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 노란 깃발이 펄럭인다 ("1조")
      { fg.save(); fg.globalAlpha = 0.95; fg.fillStyle = '#f6c82a'; fg.strokeStyle = '#8a6a1a'; fg.lineWidth = 0.9; fg.beginPath(); fg.moveTo(FLAG.x, FLAG.y); for (let k = 0; k <= 12; k++) { const u = k / 12; fg.lineTo(FLAG.x + u * 56, FLAG.y - 2 + Math.sin(t * 7 - u * 6) * 3 * u); } for (let k = 12; k >= 0; k--) { const u = k / 12; fg.lineTo(FLAG.x + u * 56, FLAG.y + 30 - u * 6 + Math.sin(t * 7 - u * 6 + 0.6) * 3 * u); } fg.closePath(); fg.fill(); fg.stroke();
        fg.fillStyle = '#2a2436'; fg.font = NOTO(700, 11); fg.textAlign = 'center'; fg.fillText('1조', FLAG.x + 24, FLAG.y + 18 + Math.sin(t * 7 - 2.6) * 1.2); fg.restore(); }
      // 갈매기 둘
      for (let i = 0; i < 2; i++) { const u = ((t * 0.05 + i * 0.5) % 1), x = 40 + u * 300, y = 30 + i * 18 + Math.sin(t * 1.5 + i) * 4, f = Math.sin(t * 9 + i) * 2.5; fg.strokeStyle = '#3a3a4a'; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(x - 6, y + f); fg.quadraticCurveTo(x - 3, y - 2, x, y + 1); fg.quadraticCurveTo(x + 3, y - 2, x + 6, y + f); fg.stroke(); }
      // 굴뚝의 김
      for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const u = ((t * 0.25 + k * 0.33 + i * 0.15) % 1); fg.globalAlpha = 0.5 * (1 - u); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(286 + i * 34 + Math.sin(t + k + i) * 3 + u * 10, 44 - u * 26, 3 + u * 6, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
      // 물결 반짝
      for (let i = 0; i < 9; i++) { fg.globalAlpha = 0.35 + 0.4 * Math.sin(t * 2.2 + i * 1.3); fg.fillStyle = '#ffffff'; fg.fillRect(14 + i * 36 + Math.sin(t * 0.8 + i) * 4, HZ + 10 + (i % 3) * 7, 5, 1.2); }
      fg.globalAlpha = 1;
      // 버스 비상등이 번갈아 깜빡 (앞 넷)
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff9a2a'; fg.globalAlpha = 0.9; [[233, 141], [268, 141], [180, 156], [232, 156], [108, 176], [168, 176], [12, 205], [70, 205]].forEach(([x, y]) => { fg.beginPath(); fg.arc(x, y, 2, 0, 6.28); fg.fill(); }); fg.globalAlpha = 1; }
      // 관광객 몇이 손을 흔든다
      for (let i = 0; i < 4; i++) { const [x, y, s] = CROWD[i * 6 + 2]; const a = Math.sin(t * 5 + i) * 0.5; fg.strokeStyle = '#f0c8a8'; fg.lineWidth = 2 * s; fg.lineCap = 'round'; fg.beginPath(); fg.moveTo(x + 5 * s, y - 12 * s); fg.lineTo(x + 5 * s + Math.sin(a) * 7 * s, y - 20 * s - Math.cos(a) * 3 * s); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.busPier = { w: 358, h: 240, setup: busPier };
})(typeof globalThis !== 'undefined' ? globalThis : this);
