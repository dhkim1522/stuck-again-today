// 이벤트 한 컷: 사과 기자회견 (회사 사고의 대표 그림). 수채화 펜 담채판, 358×240.
// 횡령, 정보 유출, 먹통, 리콜, 이물질, 실언처럼 "회사가 사고를 쳤다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 대표가 마이크 다발 앞에서 고개를 깊이 숙이고, 기자들의 플래시가 터진다.
// 구도 (ART_RULES.md "사람 사건"): 고개 숙인 사람을 가운데에 크게(정수리가 보인다). 가장 밝은 곳은 플래시를 받은 그 사람.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1c1c34';

  function pressBow(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 241);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 242);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 회견장 뒷벽: 회사 이름이 줄줄이 찍힌 판. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 2, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 110, 40, 179, 110, 250); g.addColorStop(0, '#4f78c0'); g.addColorStop(1, '#1e2a66'); return g; } });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
      const x = 22 + c * 58 + (r & 1) * 29, y = 34 + r * 27;
      if (x > 340) continue;
      P.base(El(x, y - 4, 4.5, 4.5, 12), '#dfe8ff', 0.2); P.wash(El(x + 2, y - 5.2, 4, 4, 12), '#36549c', { a: 0.95, amp: 0.2, edge: 0, gran: 0, mode: 'source-over' });
      P.text('달빛', x + 8, y, '700 10px "Noto Sans KR", sans-serif', '#dfe8ff', { mode: 'source-over', a: 0.5 });
    }

    // ── 고개 숙인 대표 ──
    const cx = 179;
    const suit = smooth([[cx - 74, 170], [cx - 70, 134], [cx - 52, 112], [cx - 24, 102], [cx + 24, 102], [cx + 52, 112], [cx + 70, 134], [cx + 74, 170]], false, 6);
    P.base(suit, '#2a2c48', 0.7); P.wash(suit, '#15162e', { a: 0.5, amp: 0.8, gran: 0.05 });
    P.wash(smooth([[cx - 60, 124], [cx - 24, 104], [cx + 24, 104], [cx + 60, 124], [cx + 30, 118], [cx, 114], [cx - 30, 118]], true, 5), '#5a6088', { a: 0.5, mode: 'screen', amp: 0.8, edge: 0, gran: 0 });   // 플래시를 받은 어깨
    line(suit, { w: 1.1 });
    // 숙인 머리: 정수리가 이쪽을 본다
    const head = El(cx, 112, 25, 21, 30);
    P.base(head, '#2a2230', 0.5); P.wash(head, '#15101c', { a: 0.4, amp: 0.5 });
    const thin = El(cx + 1, 104, 10, 5.5, 18);
    P.base(thin, '#f0c8a4', 0.5); P.wash(thin, '#d89a78', { a: 0.25, amp: 0.4 });                          // 휑한 정수리
    for (const l of [[[cx - 12, 101], [cx - 2, 104], [cx + 9, 102]], [[cx - 10, 105], [cx, 107], [cx + 11, 105]], [[cx - 6, 108], [cx + 3, 109.5]]]) P.ink(smooth(l, false, 4), { c: '#2a2230', w: 0.8, gap: 0 });
    P.ink(head.concat([head[0]]), { c: INK, w: 1 });
    P.base(El(cx - 25, 116, 4, 6, 12), '#e8b894', 0.3); P.ink(El(cx - 25, 116, 4, 6, 12), { w: 0.7, closed: true });
    P.base(El(cx + 25, 116, 4, 6, 12), '#e8b894', 0.3); P.ink(El(cx + 25, 116, 4, 6, 12), { w: 0.7, closed: true });
    P.ink(smooth([[cx - 18, 96], [cx, 91], [cx + 18, 96]], false, 5), { c: '#c8d4ff', w: 1.4, gap: 0.03, a: 0.9 });       // 머리 위의 테두리 빛
    // 셔츠 깃과 넥타이가 살짝 보인다
    P.base([[cx - 9, 131], [cx + 9, 131], [cx, 143]], '#f6f6fa', 0.3); P.base([[cx - 3, 133], [cx + 3, 133], [cx + 2, 152], [cx - 2, 152]], '#8a2a3a', 0.2);

    // ── 탁자: 흰 보 ──
    const cloth = [[6, 160], [352, 160], [352, 214], [6, 214]];
    P.base(cloth, '#f4f2ee', 1); P.wash(R(6, 172, 346, 42), '#b8bcd4', { a: 0.4, amp: 0.8 }); P.wash(R(6, 160, 346, 12), '#dfe2f0', { a: 0.3, amp: 0.6 });
    line([[6, 160], [352, 160]], { w: 1 }); line([[6, 172], [352, 172]], { w: 0.7, a: 0.7 });
    for (let x = 30; x < 350; x += 44) line(smooth([[x, 173], [x + 3, 190], [x - 2, 213]], false, 5), { w: 0.5, a: 0.4 });
    // 탁자를 짚은 두 손
    for (const hx of [cx - 62, cx + 62]) { const hd = smooth([[hx - 11, 162], [hx - 8, 153], [hx + 8, 153], [hx + 11, 162]], false, 4); P.base(hd.concat([[hx + 11, 163], [hx - 11, 163]]), '#f2c8a4', 0.3); line(hd, { w: 0.8 }); for (let k = -1; k <= 1; k++) line([[hx + k * 5, 155], [hx + k * 5, 161]], { w: 0.5, a: 0.5 }); P.base(R(hx - 12, 149, 24, 5), '#f6f6fa', 0.3); line([[hx - 12, 154], [hx + 12, 154]], { w: 0.6 }); }
    // 이름표
    fill([[cx + 90, 148], [cx + 136, 148], [cx + 138, 162], [cx + 88, 162]], '#fbf8ea', { a: 0.3 }); P.ink([[cx + 90, 148], [cx + 136, 148], [cx + 138, 162], [cx + 88, 162], [cx + 90, 148]], { w: 0.9 });
    P.text('대표이사', cx + 113, 159, '700 9px "Noto Sans KR", sans-serif', INK, { a: 0.95, align: 'center' });
    // 물병
    fill(R(cx - 118, 138, 9, 22), '#cfe8f4', { a: 0.5 }); P.inkRect(cx - 118, 138, 9, 22, { w: 0.7 }); fill(R(cx - 116, 134, 5, 4), '#3f78c8', { a: 0.9 }); P.wash(R(cx - 118, 146, 9, 8), '#3f78c8', { a: 0.6, amp: 0.3 });

    // ── 마이크 다발 ──
    const mics = [[-34, '#d8443c'], [-21, '#f2c230'], [-9, '#3f78c8'], [3, '#2f8a5c'], [15, '#f08a34'], [28, '#8a5cc0']];
    mics.forEach(([dx, c], i) => {
      const bx = cx + dx * 0.7, by = 160, tx = cx + dx, ty = 136 - Math.abs(dx) * 0.12 - (i & 1) * 5;
      P.ink([[bx, by], [tx, ty + 8]], { c: '#3a3c58', w: 2.4, gap: 0 });
      const hd = El(tx, ty, 4.2, 6, 12);
      P.base(hd, '#55587a', 0.3); P.ink(hd, { c: INK, w: 0.7, closed: true }); P.ink([[tx - 2.5, ty - 2], [tx + 2.5, ty - 2]], { c: '#9a9cb8', w: 0.6, gap: 0 });
      P.base(R(tx - 5, ty + 5, 10, 8), c, 0.3); P.inkRect(tx - 5, ty + 5, 10, 8, { w: 0.7 }); P.ink([[tx - 2.5, ty + 9], [tx + 2.5, ty + 9]], { c: '#fbf8ea', w: 1.2, gap: 0 });
    });

    // ── 앞: 기자들의 뒤통수와 치켜든 사진기 ──
    const cams = [];
    function reporter(x, y, r, cam) {
      const sh = smooth([[x - r * 2.2, 244], [x - r * 1.9, y + r * 1.9], [x - r, y + r * 1.2], [x + r, y + r * 1.2], [x + r * 1.9, y + r * 1.9], [x + r * 2.2, 244]], false, 5);
      P.base(sh, '#141430', 0.7); P.base(El(x, y, r, r * 1.15, 20), '#101026', 0.5);
      P.ink(smooth([[x - r, y], [x - r * 0.7, y - r * 0.9], [x, y - r * 1.15], [x + r * 0.7, y - r * 0.9], [x + r, y]], false, 5), { c: '#8a9ae0', w: 1, gap: 0.05, a: 0.7 });
      if (cam) {
        const kx = x + cam * r * 1.7, ky = y - r * 1.5;
        P.ink([[x + cam * r * 1.6, y + r * 1.6], [kx, ky + 8]], { c: '#141430', w: r * 0.75, gap: 0, a: 1 });
        P.base(R(kx - 11, ky - 6, 22, 14), '#1c1c3a', 0.4); P.base(R(kx - 4, ky - 10, 9, 5), '#1c1c3a', 0.3); P.inkRect(kx - 11, ky - 6, 22, 14, { c: '#05061a', w: 0.9 });
        P.ink([[kx - 10, ky - 5], [kx + 10, ky - 5]], { c: '#7c80a8', w: 0.8, gap: 0 });
        cams.push([kx, ky - 12]);
      }
    }
    reporter(40, 214, 15, 1); reporter(112, 224, 17, 0); reporter(190, 218, 14, -1); reporter(262, 226, 17, 1); reporter(332, 214, 15, 0);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 10);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 플래시: 사진기마다 제각각 터진다
      cams.forEach(([x, y], i) => {
        const per = 1.9 + i * 0.63, tf = (t + i * 0.8) % per, f = tf < 0.08 ? 1 : tf < 0.34 ? (0.34 - tf) / 0.26 * 0.5 : 0;
        if (f <= 0) return;
        const g = fg.createRadialGradient(x, y, 2, x, y, 40 + f * 170);
        g.addColorStop(0, 'rgba(255,255,246,' + f * 0.9 + ')'); g.addColorStop(1, 'rgba(255,255,246,0)');
        fg.fillStyle = g; fg.fillRect(0, 0, W, H);
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x, y, 3 + f * 6, 0, 7); fg.fill();
        fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.4; const r = 8 + f * 16;
        fg.beginPath(); fg.moveTo(x - r, y); fg.lineTo(x + r, y); fg.moveTo(x, y - r); fg.lineTo(x, y + r); fg.stroke();
      });
      // 정수리에서 흐르는 식은땀
      const u = (t * 0.45) % 1;
      fg.globalAlpha = u < 0.8 ? 0.9 : (1 - u) * 4.5; fg.fillStyle = '#cfe8ff';
      fg.beginPath(); fg.ellipse(179 + 21, 104 + u * 26, 1.6, 2.6, 0, 0, 7); fg.fill();
      fg.globalAlpha = 1;
      // 마이크의 녹음 불빛
      mics.forEach(([dx], i) => { if (Math.floor(t * 1.5 + i * 0.4) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(179 + dx + 3.4, 136 - Math.abs(dx) * 0.12 - (i & 1) * 5 + 7, 0.9, 0, 7); fg.fill(); } });
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.pressBow = { w: 358, h: 240, setup: pressBow };
})(typeof globalThis !== 'undefined' ? globalThis : this);
