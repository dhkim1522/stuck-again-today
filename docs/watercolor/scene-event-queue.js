// 이벤트 한 컷: 줄 선 가게 (품절·유행 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 해외 1호점 대기 줄, 품절 대란, 반값 도시락처럼 "사람들이 그걸 사려고 줄을 선다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 가게 앞에서 시작한 줄이 화면 앞까지 구불구불 이어진다. 유리문에는 "품절" 쪽지.
// 구도: 줄이 뒤 오른쪽 가게에서 앞 왼쪽으로 오며 사람이 커진다. 가장 밝은 곳은 가게 안의 불빛.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#3a2e3c';

  function queueShop(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 331);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 332);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 아침 거리 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 130); g.addColorStop(0, '#f6c8a0'); g.addColorStop(1, '#fbe8cc'); return g; } });
    // 옆 건물들
    for (const [x, w, h, c] of [[4, 70, 92, '#c8b8d0'], [74, 60, 76, '#b8c8d8']]) { fill(R(x, 128 - h, w, h), c, { a: 0.7 }); P.inkRect(x, 128 - h, w, h, { w: 0.6, a: 0.6 }); for (let yy = 136 - h; yy < 112; yy += 14) for (let xx = x + 8; xx < x + w - 10; xx += 15) { P.base(R(xx, yy, 8, 9), '#7a8ab0', 0.3); } }

    // ── 가게 ──
    const sx = 150, sw = 204;
    fill(R(sx, 26, sw, 104), '#e8d8c0', { a: 0.85 }); P.wash(R(sx, 26, sw, 12), '#b89878', { a: 0.4, amp: 0.6 }); P.inkRect(sx, 26, sw, 104, { w: 1 });
    // 간판
    fill(R(sx + 10, 34, sw - 20, 24), '#d8443c', { a: 0.92 }); P.inkRect(sx + 10, 34, sw - 20, 24, { w: 1 });
    P.base(El(sx + 28, 46, 7, 7, 16), '#ffe070', 0.2); P.base(El(sx + 31, 44, 6.2, 6.2, 16), '#d8443c', 0.2);
    P.text('달빛 1호점', sx + 42, 52, '700 15px "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.98 });
    // 차양
    for (let k = 0; k < 12; k++) { const x0 = sx + 4 + k * 16.4; const q = [[x0, 62], [x0 + 16.4, 62], [x0 + 18.4, 76], [x0 - 2, 76]]; if (k & 1) P.base(q, '#fbf8ea', 0.4); else P.wash(q, '#d8443c', { a: 0.85, amp: 0.5 }); line([[x0, 62], [x0 - 2, 76]], { w: 0.5, a: 0.6 }); }
    line([[sx + 4, 62], [sx + sw - 2, 62]], { w: 0.9 }); line([[sx + 2, 76], [sx + sw, 76]], { w: 0.8 });
    // 유리창과 문: 안이 환하다
    P.base(R(sx + 12, 82, 96, 46), '#fff0b8', 0.5); P.wash(R(sx + 12, 108, 96, 20), '#f2b85a', { a: 0.4, amp: 0.5 }); P.inkRect(sx + 12, 82, 96, 46, { w: 0.9 }); line([[sx + 60, 82], [sx + 60, 128]], { w: 0.7 });
    for (let k = 0; k < 3; k++) { line([[sx + 18, 96 + k * 11], [sx + 102, 96 + k * 11]], { c: '#a8744a', w: 1 }); for (let j = 0; j < (k === 0 ? 2 : k === 1 ? 1 : 0); j++) fill(R(sx + 22 + j * 14, 88 + k * 11, 9, 8), ['#d8443c', '#f2c230'][j], { a: 0.9 }); }   // 거의 빈 진열대
    P.base(R(sx + 122, 80, 40, 50), '#fff0b8', 0.5); P.wash(R(sx + 122, 108, 40, 22), '#f2b85a', { a: 0.4, amp: 0.5 }); P.inkRect(sx + 122, 80, 40, 50, { w: 1 }); line([[sx + 142, 80], [sx + 142, 130]], { w: 0.8 });
    // 품절 쪽지
    P.base([[sx + 126, 92], [sx + 158, 90], [sx + 159, 106], [sx + 127, 108]], '#fffdf4', 0.3); P.ink([[sx + 126, 92], [sx + 158, 90], [sx + 159, 106], [sx + 127, 108], [sx + 126, 92]], { w: 0.8 });
    P.text('품절', sx + 142.5, 104, '700 11px "Noto Sans KR", sans-serif', '#c8303c', { a: 0.98, align: 'center' });
    // 직원: 문 앞에서 두 팔로 X
    const ex = sx + 180;
    fill(smooth([[ex - 9, 130], [ex - 8, 104], [ex - 4, 99], [ex + 4, 99], [ex + 8, 104], [ex + 9, 130]], false, 4), '#d8443c', { a: 0.9 }); P.ink(smooth([[ex - 9, 130], [ex - 8, 104], [ex - 4, 99], [ex + 4, 99], [ex + 8, 104], [ex + 9, 130]], false, 4), { w: 0.8 });
    P.base(El(ex, 92, 6, 6.5, 14), '#fadcc4', 0.3); P.ink(El(ex, 92, 6, 6.5, 14), { w: 0.7, closed: true }); P.base(R(ex - 7, 85, 14, 4), '#d8443c', 0.2);
    line([[ex - 7, 104], [ex + 6, 116]], { c: '#fadcc4', w: 2.6, gap: 0 }); line([[ex + 7, 104], [ex - 6, 116]], { c: '#fadcc4', w: 2.6, gap: 0 });

    // ── 길 ──
    const road = smooth([[4, 130], [120, 129], [240, 131], [354, 129], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(road, null, 1.2); P.wash(road, null, { a: 0.85, amp: 1.5, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(0, 130, 0, 236); g.addColorStop(0, '#d8ccc4'); g.addColorStop(1, '#a89ab0'); return g; } });
    line([[6, 130], [352, 130]], { w: 0.8 });
    P.wash([[sx + 12, 130], [sx + 164, 130], [sx + 190, 160], [sx - 10, 160]], '#fff0b8', { a: 0.3, mode: 'screen', amp: 1, edge: 0, gran: 0 });

    // ── 줄: 가게 앞에서 화면 앞까지 구불구불 ──
    const COAT = ['#3f6fb8', '#f2c230', '#8a5cc0', '#2f8a5c', '#c8683e', '#e86a8a', '#55607a', '#18a48c', '#d8a03a', '#7a4a6a', '#3f78c8', '#c8443c'];
    const HAIR = ['#2a2230', '#5a3a2a', '#1c1a2c', '#8a5a3a', '#3a2630'];
    const heads = [];
    function person(x, y, s, i) {
      const c = COAT[i % COAT.length], hgt = 34 * s;
      P.wash(El(x, y + 1, 9 * s, 2.4 * s, 12), '#5a4a6a', { a: 0.4, amp: 0.6, edge: 0.1 });
      fill(R(x - 5 * s, y - 13 * s, 4.4 * s, 13 * s), '#2f3a66', { a: 0.92 }); fill(R(x + 0.6 * s, y - 13 * s, 4.4 * s, 13 * s), '#2f3a66', { a: 0.92 });
      const b = smooth([[x - 8 * s, y - 11 * s], [x - 8 * s, y - hgt + 6 * s], [x - 4 * s, y - hgt], [x + 4 * s, y - hgt], [x + 8 * s, y - hgt + 6 * s], [x + 8 * s, y - 11 * s]], true, 3);
      P.base(b, c, 0.4); P.wash(smooth([[x + 2 * s, y - hgt], [x + 8 * s, y - hgt + 6 * s], [x + 8 * s, y - 11 * s], [x + 2 * s, y - 11 * s]], true, 2), '#22243c', { a: 0.25, amp: 0.3 }); P.ink(b, { c: INK, w: 0.6 + s * 0.3, closed: true });
      const hy = y - hgt - 6 * s;
      P.base(El(x, hy, 6 * s, 6.6 * s, 14), '#fadcc4', 0.3); P.ink(El(x, hy, 6 * s, 6.6 * s, 14), { c: INK, w: 0.6 + s * 0.2, closed: true });
      P.base(smooth([[x - 6.4 * s, hy], [x - 5 * s, hy - 6 * s], [x, hy - 7.6 * s], [x + 5 * s, hy - 6 * s], [x + 6.4 * s, hy], [x + 3 * s, hy - 3 * s], [x - 3 * s, hy - 3 * s]], true, 3), HAIR[i % HAIR.length], 0.2);
      if (i % 3 === 0) { P.base(R(x + 4 * s, y - hgt + 10 * s, 3.4 * s, 6 * s), '#dfeaff', 0.2); P.inkRect(x + 4 * s, y - hgt + 10 * s, 3.4 * s, 6 * s, { w: 0.5 }); }     // 폰을 보는 사람
      if (i % 4 === 2) { fill(R(x - 11 * s, y - 16 * s, 5 * s, 7 * s), '#fbf8ea', { a: 0.4 }); P.inkRect(x - 11 * s, y - 16 * s, 5 * s, 7 * s, { w: 0.5 }); }                // 장바구니
      heads.push([x, hy, s, i]);
    }
    // 줄의 길: u = 0(가게 앞) → 1(화면 앞)
    const N = 15;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), y = 140 + u * u * 96 + u * 6, x = 322 - u * 236 + Math.sin(u * 5.2) * 28, s = 0.5 + u * 1.15;
      person(x, y, s, i);
    }
    // 줄 끝 팻말
    const lx = 44, ly = 238;
    line([[lx, ly], [lx, ly - 70]], { c: '#8a5a3a', w: 2.2 });
    fill([[lx - 26, ly - 98], [lx + 26, ly - 100], [lx + 27, ly - 70], [lx - 25, ly - 68]], '#fffdf4', { a: 0.3 }); P.ink([[lx - 26, ly - 98], [lx + 26, ly - 100], [lx + 27, ly - 70], [lx - 25, ly - 68], [lx - 26, ly - 98]], { w: 1 });
    P.text('줄의 끝', lx, ly - 86, '700 10px "Noto Sans KR", sans-serif', INK, { a: 0.95, align: 'center' });
    P.text('3시간', lx, ly - 73, '700 11px "Noto Sans KR", sans-serif', '#c8303c', { a: 0.98, align: 'center' });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 19);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 줄 선 사람들의 얼굴: 가끔 고개를 빼고 앞을 본다
      heads.forEach(([x, y, s, i]) => {
        if (s < 0.8) return;
        const peek = Math.sin(t * 0.9 + i * 1.3) > 0.6 ? 1.5 * s : 0;
        fg.fillStyle = INK; fg.beginPath(); fg.arc(x + 1.6 * s + peek, y + 0.6 * s, 0.8 * s, 0, 7); fg.fill(); fg.beginPath(); fg.arc(x + 4.2 * s + peek, y + 0.6 * s, 0.8 * s, 0, 7); fg.fill();
        if (i % 5 === 1) { const z = (t * 0.5 + i) % 1; fg.globalAlpha = 1 - z; fg.fillStyle = '#7a8ab0'; fg.font = '700 ' + (6 + z * 4) * s + 'px sans-serif'; fg.fillText('z', x + 8 * s, y - 8 * s - z * 8); fg.globalAlpha = 1; }   // 서서 조는 사람
      });
      // 폰 불빛, 가게 간판의 전구
      heads.forEach(([x, y, s, i]) => { if (i % 3 === 0) { fg.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2 + i); fg.fillStyle = '#ffffff'; fg.fillRect(x + 4.4 * s, y + 16.6 * s, 2.6 * s, 4.6 * s); } });
      fg.globalAlpha = 1;
      for (let k = 0; k < 12; k++) { const on = (Math.floor(t * 3) + k) % 3 === 0; fg.fillStyle = on ? '#fff6c8' : '#f2c230'; fg.beginPath(); fg.arc(166 + k * 16.4, 60, on ? 2 : 1.4, 0, 7); fg.fill(); }
      // 직원이 X자 팔을 흔든다
      const w = Math.sin(t * 5) * 1.5; fg.strokeStyle = '#fadcc4'; fg.lineWidth = 2.6; fg.lineCap = 'round';
      fg.beginPath(); fg.moveTo(323, 104); fg.lineTo(336 + w, 116); fg.moveTo(337, 104); fg.lineTo(324 - w, 116); fg.stroke();
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.queueShop = { w: 358, h: 240, setup: queueShop };
})(typeof globalThis !== 'undefined' ? globalThis : this);
