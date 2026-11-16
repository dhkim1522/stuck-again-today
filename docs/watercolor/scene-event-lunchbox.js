// 이벤트 한 컷: 3,900원 반값 도시락 (전용 그림, retail-hit). 수채화 펜 담채판, 358×240.
//   lastLunchbox: 아침 편의점 냉장 진열대. 칸마다 "품절" 딱지만 남았고 가운데 도시락 하나가 마지막. 그것을 향해 손 셋이 뻗는다.
//   왼쪽은 양복 소매와 사원증 줄, 오른쪽은 주황 후드 소매(주인공), 위에서는 분홍 블라우스 소매. 가격표 3,900(7,800에 빨간 줄). 선반 위 종이 "1인 1개".
// 읽혀야 하는 것: ① 마지막 도시락 하나(가장 밝은 곳) ② 그것을 향한 손 셋 ③ 3,900 가격표와 빈 칸의 "품절".
// 구도 (ART_RULES.md "물건 사건"): 진열대를 가까이, 도시락이 한가운데. 가게·회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function lastLunchbox(canvases, dpr) {
    const W = 358, H = 240, seed = 951;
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

    // ── 냉장 진열대: 차가운 은빛 뒷판, 선반 셋 (위 칸은 반쯤, 가운데 칸이 주인공, 아래 칸도 비었다) ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 0, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#cfd8de'); g.addColorStop(0.5, '#dde6ea'); g.addColorStop(1, '#b8c4cc'); return g; } });
    for (let k = 0; k < 14; k++) line([[12 + k * 26, 8], [12 + k * 26, 232]], { c: '#8a98a4', w: 0.6, a: 0.22, gap: 0.3, wob: 0.6 });   // 뒷판의 세로 홈
    const SHELF = [52, 134, 214];
    for (const sy of SHELF) {
      fill([[4, sy], [354, sy], [354, sy + 10], [4, sy + 10]], '#e8ecef', { a: 0.9 }); line([[4, sy], [354, sy]], { w: 0.8 }); line([[4, sy + 10], [354, sy + 10]], { w: 0.8 });
      fill(R(4, sy + 10, 350, 7), '#f6f8f9', { a: 0.9 }); line([[4, sy + 17], [354, sy + 17]], { w: 0.7, a: 0.6 });   // 가격표 레일
      P.wash(R(4, sy - 14, 350, 14), '#8a98a4', { a: 0.3, amp: 1, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, sy - 14, 0, sy); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#6a7a88'); return g; } });   // 선반 밑 그늘
    }
    // 가격표: 레일마다 같은 "3,900 / ~~7,800~~" 가 반복. 가운데 선반 것은 크게
    function tag(x, y, w, big) {
      P.base(R(x, y, w, 12), '#fffbe8', 0.1); line(R(x, y, w, 12), { w: 0.6, closed: true, a: 0.7 });
      P.text('도시락', x + 3, y + 5, NOTO(500, 4), '#5a5a6a', { mode: 'source-over', a: 0.9 });
      P.text('7,800', x + 3, y + 10.5, NOTO(500, 4.5), '#7a7a8a', { mode: 'source-over', a: 0.9 }); line([[x + 2, y + 9], [x + 16, y + 8]], { w: 0.8, c: '#d8343c', gap: 0 });
      P.text('3,900', x + w - 2, y + 10.5, NOTO(700, big ? 7.5 : 6), '#c8242c', { mode: 'source-over', a: 1, align: 'right' });
    }
    for (const sy of SHELF) for (let k = 0; k < 6; k++) tag(14 + k * 58, sy + 8, 40, sy === SHELF[1]);
    // 빈 칸의 "품절" 딱지 (뒷판에 붙은 노란 종이)
    const sold = (x, y) => { P.base(R(x, y, 26, 14), '#fde9a0', 0.2); line(R(x, y, 26, 14), { w: 0.6, closed: true, a: 0.7 }); P.text('품절', x + 13, y + 10, NOTO(700, 7), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); };
    for (let k = 0; k < 6; k++) { if (k !== 2 && k !== 3) sold(26 + k * 58, SHELF[1] - 30); sold(26 + k * 58, SHELF[2] - 30); if (k % 2) sold(26 + k * 58, SHELF[0] - 30); }
    // 위 칸에 남은 다른 물건: 삼각김밥 둘 (반값이 아니라 안 팔림)
    for (const gx of [40, 300]) { const g = [[gx, SHELF[0] - 2], [gx + 22, SHELF[0] - 2], [gx + 11, SHELF[0] - 22]]; fill(g, '#2e4038', { a: 0.95 }); line(g, { w: 0.7, closed: true }); fill(R(gx + 5, SHELF[0] - 10, 12, 4), '#d8454c', { a: 0.9 }); }
    // 선반 위 종이: "1인 1개 / 오픈런 감사합니다"
    { const nx = 150, ny = 14; P.wash(R(nx + 2, ny + 3, 72, 30), '#3a3a4a', { a: 0.25, amp: 1, edge: 0 }); P.base(R(nx, ny, 72, 30), '#fdfcf8', 0.3); line(R(nx, ny, 72, 30), { w: 0.8, closed: true });
      fill(R(nx + 28, ny - 3, 16, 6), '#c8d8e8', { a: 0.6 });   // 테이프
      P.text('1인 1개', nx + 36, ny + 13, GAEGU(700, 11), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); P.text('문 열기 전부터 줄 서신 분들께 감사드립니다', nx + 36, ny + 25, NOTO(500, 4.2), '#3a3a4a', { mode: 'source-over', a: 0.9, align: 'center' }); }

    // ── 가운데: 마지막 도시락 하나 (가장 밝은 곳). 검은 받침, 투명 뚜껑, 밥·반찬 세 칸·김치 ──
    const BX = 150, BY = SHELF[1] - 6, BW = 64, BH = 36;
    P.wash(El(BX + BW / 2, BY + 2, 46, 8, 20), '#6a7a88', { a: 0.35, amp: 1, edge: 0 });
    P.wash(El(BX + BW / 2, BY - 16, 70, 44, 24), '#fffbe8', { a: 0.55, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    const tray = smooth([[BX, BY], [BX + 4, BY - BH + 10], [BX + BW - 4, BY - BH + 10], [BX + BW, BY]], true, 2); fill(tray, '#1a1a22', { a: 0.97 }); line(tray, { w: 1, closed: true });
    const inner = [[BX + 6, BY - 4], [BX + 8, BY - BH + 14], [BX + BW - 8, BY - BH + 14], [BX + BW - 6, BY - 4]];
    fill(inner, '#f8f6ee', { a: 0.95 });                                                                                  // 밥 (왼쪽 절반)
    fill([[BX + 34, BY - 4], [BX + 35, BY - BH + 14], [BX + BW - 8, BY - BH + 14], [BX + BW - 6, BY - 4]], '#f0e4c8', { a: 0.9 });
    fill([[BX + 35, BY - 14], [BX + 36, BY - BH + 14], [BX + BW - 8, BY - BH + 14], [BX + BW - 7, BY - 14]], '#8a5a34', { a: 0.95 });   // 불고기
    fill([[BX + 34, BY - 4], [BX + 35, BY - 13], [BX + 48, BY - 13], [BX + 48, BY - 4]], '#f2c84a', { a: 0.95 });                      // 계란말이
    fill([[BX + 49, BY - 4], [BX + 49, BY - 13], [BX + BW - 7, BY - 13], [BX + BW - 6, BY - 4]], '#d8343c', { a: 0.9 });               // 김치
    fill(El(BX + 20, BY - 15, 5, 3, 10), '#2a5a3a', { a: 0.9 }); for (let k = 0; k < 5; k++) P.dab(BX + 12 + k * 4, BY - 8 + (k % 2) * 2, 1, 1, '#1a1a22', 0.8);   // 밥 위의 나물과 깨
    line([[BX + 34, BY - 4], [BX + 35, BY - BH + 14]], { w: 0.6, a: 0.6 }); line([[BX + 35, BY - 13], [BX + BW - 7, BY - 13]], { w: 0.6, a: 0.6 }); line([[BX + 48, BY - 4], [BX + 48, BY - 13]], { w: 0.6, a: 0.6 });
    // 투명 뚜껑: 비낀 빛과 라벨
    const lid = smooth([[BX - 2, BY - 2], [BX + 2, BY - BH + 4], [BX + BW - 2, BY - BH + 4], [BX + BW + 2, BY - 2]], true, 2);
    P.wash(lid, '#ffffff', { a: 0.22, mode: 'screen', amp: 0.4, edge: 0, gran: 0 }); line(lid, { w: 0.8, closed: true, a: 0.6, c: '#5a6a78' });
    P.wash([[BX + 6, BY - BH + 6], [BX + 16, BY - BH + 6], [BX + 10, BY - 6], [BX + 3, BY - 6]], '#ffffff', { a: 0.5, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
    P.base(R(BX + 18, BY - BH + 7, 30, 9), '#fbfaf6', 0.1); line(R(BX + 18, BY - BH + 7, 30, 9), { w: 0.6, closed: true, a: 0.7 }); P.text('반값 도시락', BX + 33, BY - BH + 13.5, NOTO(700, 4.8), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
    { const st = El(BX + BW - 6, BY - BH + 6, 9, 9, 14); fill(st, '#c8242c', { a: 0.95 }); P.text('3,900', BX + BW - 6, BY - BH + 8.5, NOTO(700, 4.6), '#ffffff', { mode: 'source-over', a: 1, align: 'center' }); }   // 둥근 값 딱지

    // ── 손 셋: 왼쪽(양복·사원증), 오른쪽(주황 후드, 주인공), 위(분홍 블라우스). 모두 손가락을 펴고 도시락을 향한다 ──
    const SK = '#f2c6a2', SKD = '#d49878';
    function hand(cx, cy, ang, s, sleeve, sleeveDark, cuffW) {   // (cx, cy) 손목, ang 손이 향하는 방향, s 크기
      const rot = (pts) => pts.map(([x, y]) => [cx + (x * Math.cos(ang) - y * Math.sin(ang)) * s, cy + (x * Math.sin(ang) + y * Math.cos(ang)) * s]);
      const sl = rot(smooth([[-60, -16], [0, -13], [0, 13], [-60, 16]], true, 2)); fill(sl, sleeve, { a: 0.95 }); line(sl, { w: 1, closed: true });
      if (cuffW) { const cf = rot([[-6, -14], [0, -13], [0, 13], [-6, 14]]); fill(cf, cuffW, { a: 0.95 }); line(cf, { w: 0.8, closed: true }); }
      if (sleeveDark) line(rot([[-50, -12], [-10, -10]]), { w: 0.7, a: 0.4, c: sleeveDark });
      const palm = rot(smooth([[0, -12], [16, -14], [28, -10], [30, 8], [20, 14], [0, 12]], true, 3)); P.base(palm, SK, 0.5); P.wash(palm, SKD, { a: 0.3, amp: 0.7, edge: 0.3 }); line(palm, { w: 1, closed: true });
      const FING = [[-9, 26, 3.6], [-3, 32, 3.8], [3, 31, 3.6], [9, 26, 3.2]];
      for (const [fy, len, r] of FING) { const f = rot(smooth([[22, fy - r], [22 + len, fy - r + 1], [22 + len + r, fy], [22 + len, fy + r - 1], [22, fy + r]], true, 2)); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line(rot([[22 + len + r - 2, fy - 1.2], [22 + len + r - 2, fy + 1.2]]), { w: 0.6, a: 0.6 }); line(rot([[22 + len * 0.55, fy - r + 0.6], [22 + len * 0.55, fy + r - 0.6]]), { w: 0.5, a: 0.4 }); }
      const th = rot(smooth([[6, -12], [16, -20], [30, -24], [34, -19], [26, -12], [16, -10]], true, 3)); P.base(th, SK, 0.4); P.wash(th, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(th, { w: 1, closed: true });
    }
    hand(4, 118, -0.08, 1.0, '#3a3c50', '#1a1a2c', '#fbfaf6');                 // 왼쪽: 짙은 양복 소매에 흰 셔츠 소맷단
    hand(354, 124, Math.PI + 0.1, 1.0, '#e88a3a', '#93431c', null);            // 오른쪽: 주황 후드 (주인공)
    hand(250, 20, 2.1, 0.9, '#f0a8c0', '#c8708a', null);                        // 위 오른쪽: 분홍 블라우스
    // 왼쪽 손목에서 늘어진 사원증 줄 (양복 = 출근길에 들른 직장인)
    { line(smooth([[6, 130], [14, 160], [10, 192], [16, 226]], false, 3), { w: 1.2, c: '#2a62b8', gap: 0 }); fill(R(10, 224, 12, 16), '#fbfaf6', { a: 0.95 }); line(R(10, 224, 12, 16), { w: 0.7, closed: true }); P.base(R(12, 227, 8, 6), '#9a9aa8', 0.1); }
    // 선반 위 종이 옆의 작은 시계 딱지: 7:59 (문 연 지 1분 전… 이미 마지막 하나)
    { const kx = 132, ky = 28; fill(El(kx, ky, 9, 9, 16), '#fbfaf6', { a: 0.95 }); line(El(kx, ky, 9, 9, 16), { w: 0.9, closed: true }); line([[kx, ky], [kx, ky - 6]], { w: 1, gap: 0 }); line([[kx, ky], [kx + 5, ky]], { w: 1, gap: 0 }); line([[kx - 7, ky - 2], [kx - 7, ky + 2]], { w: 0.8, gap: 0 }); }
    // 분홍 소매의 반지
    line(El(262, 38, 2.2, 2.2, 8), { w: 1, closed: true, c: '#c8a030', gap: 0 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 손 셋이 조금씩 다가온다 (손끝 쪽의 흰 떨림)
      [[70, 120, 1], [292, 126, -1], [232, 56, 0]].forEach(([x, y, d], i) => { const u = Math.sin(t * 3.4 + i * 1.1) * 2; fg.globalAlpha = 0.22; fg.fillStyle = '#ffffff'; fg.fillRect(x + d * u - 6, y - 1 + (d === 0 ? u : 0), 12, 2); fg.globalAlpha = 1; });
      // 도시락이 숨 쉰다 (가장 밝은 곳)
      { const a = 0.08 + 0.08 * Math.sin(t * 1.8); fg.globalAlpha = a; fg.fillStyle = '#fff4c8'; fg.beginPath(); fg.ellipse(BX + BW / 2, BY - 14, 60, 34, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 냉기: 아래 선반에서 흘러내리는 흰 김
      for (let i = 0; i < 5; i++) { const u = ((t * 0.22 + i * 0.2) % 1); fg.globalAlpha = 0.35 * (1 - u); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(40 + i * 70 + Math.sin(t + i) * 6, SHELF[2] + 20 + u * 16, 14 + u * 10, 4, 0, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
      // 시계 초침이 돈다 → 8:00이 가까워 온다
      { const a = t * 1.05 - 1.57; fg.strokeStyle = '#c8242c'; fg.lineWidth = 0.8; fg.beginPath(); fg.moveTo(132, 28); fg.lineTo(132 + Math.cos(a) * 7, 28 + Math.sin(a) * 7); fg.stroke(); }
      // 형광등 떨림
      if (((t + 2) % 11) < 0.12) { fg.globalAlpha = 0.14; fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, W, H); fg.globalAlpha = 1; }
      // 사원증이 흔들린다
      { const d = Math.sin(t * 2.6) * 2; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(11 + d, 226, 10, 2); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.lastLunchbox = { w: 358, h: 240, setup: lastLunchbox };
})(typeof globalThis !== 'undefined' ? globalThis : this);
