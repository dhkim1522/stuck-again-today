// 이벤트 한 컷: 무대 (엔터 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 데뷔, 드라마 흥행, 재계약처럼 "스타가 주인공"인 사건에 두루 쓴다.
// 읽혀야 하는 것: 조명 세 줄기가 무대 위의 세 사람에게 꽂히고, 객석에서는 응원봉이 물결친다.
// 구도 (ART_RULES.md "사람 사건"): 무대의 세 사람을 가운데에 크게. 가장 밝은 곳은 가운데 사람. 앞은 객석의 뒤통수와 응원봉.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1a1230';

  function stageLight(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 261);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 262);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 공연장: 무대에서 멀수록 짙은 보라. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.94, amp: 3, seg: 9, gran: 0.07, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 110, 30, 179, 110, 250); g.addColorStop(0, '#7a3a9a'); g.addColorStop(0.5, '#3c2470'); g.addColorStop(1, '#1c1444'); return g; } });
    // 뒤의 큰 화면: 별 하나
    const scr = R(70, 24, 218, 96);
    P.wash(scr, '#ff8ac8', { a: 0.22, mode: 'screen', amp: 1, edge: 0.3, gran: 0 }); P.inkRect(70, 24, 218, 96, { c: '#c070c0', w: 0.8, a: 0.6 });
    const star = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k & 1 ? 15 : 36; star.push([179 + Math.cos(a) * r, 70 + Math.sin(a) * r]); }
    P.wash(star, '#ffe9a0', { a: 0.4, mode: 'screen', amp: 1, edge: 0.3, gran: 0 });
    // 조명 틀
    line([[20, 14], [338, 13]], { c: '#0c0820', w: 2.2 });
    for (const x of [58, 119, 179, 239, 300]) { fill([[x - 6, 14], [x + 6, 14], [x + 4, 23], [x - 4, 23]], '#0c0820', { a: 0.95 }); P.base(El(x, 24, 3.4, 2, 10), '#fff6d0', 0.2); }
    // 조명 줄기
    for (const [x0, x1, c, a] of [[58, 130, '#ff7ac0', 0.26], [179, 179, '#fff2b0', 0.34], [300, 228, '#7ad8ff', 0.26], [119, 179, '#c8a0ff', 0.14], [239, 179, '#c8a0ff', 0.14]]) {
      P.wash([[x0 - 3, 24], [x0 + 3, 24], [x1 + 30, 152], [x1 - 30, 152]], c, { a, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    }

    // ── 무대 바닥 ──
    fill([[14, 150], [344, 150], [352, 166], [6, 166]], '#5a3a8a', { a: 0.9 }); line([[14, 150], [344, 150]], { c: '#e8b0ff', w: 0.9, a: 0.8 });
    for (const [x, c] of [[130, '#ff7ac0'], [179, '#fff2b0'], [228, '#7ad8ff']]) P.wash(El(x, 157, 30, 5.5, 20), c, { a: 0.4, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    fill(R(6, 166, 346, 10), '#241650', { a: 0.95 }); line([[6, 166], [352, 166]], { w: 0.9 });

    // ── 무대 위의 세 사람 ──
    function idol(x, s, outfit, hair, pose) {
      const top = 150 - 84 * s, u = (v) => v * s;
      // 다리
      for (const dx of [-7, 2]) { fill(R(x + u(dx), 150 - u(34), u(6), u(34)), outfit[1], { a: 0.92 }); P.inkRect(x + u(dx), 150 - u(34), u(6), u(34), { w: 0.7 }); }
      fill(R(x - u(9), 150 - u(4), u(9), u(4)), '#fbf8ea', { a: 0.4 }); fill(R(x + u(1), 150 - u(4), u(9), u(4)), '#fbf8ea', { a: 0.4 });
      // 몸통
      const body = [[x - u(8), 150 - u(31)], [x - u(11), 150 - u(57)], [x - u(8), 150 - u(64)], [x + u(8), 150 - u(64)], [x + u(11), 150 - u(57)], [x + u(8), 150 - u(31)]];
      P.base(body, outfit[0], 0.5); P.wash(smooth([[x + u(3), 150 - u(63)], [x + u(11), 150 - u(57)], [x + u(8), 150 - u(31)], [x + u(3), 150 - u(31)]], true, 2), outfit[1], { a: 0.4, amp: 0.4 });
      P.ink(body, { c: INK, w: 0.9, closed: true });
      for (let k = 0; k < 4; k++) P.dab(x - u(6) + ((k * 5) % 9) * s, 150 - u(58) + k * u(6), 0.9, 0.9, '#fffbe6', 1);            // 반짝이
      // 팔
      const arm = (pts) => { P.ink(smooth(pts, false, 6), { c: outfit[0], w: u(5), gap: 0, a: 1, wob: 0.2 }); P.ink(smooth(pts, false, 6), { c: INK, w: 0.6, a: 0.5 }); const e = pts[pts.length - 1]; P.base(El(e[0], e[1], u(2.8), u(2.8), 10), '#f6d2b4', 0.2); };
      if (pose === 'up') { arm([[x - u(11), 150 - u(58)], [x - u(19), 150 - u(46)], [x - u(13), 150 - u(36)]]); arm([[x + u(11), 150 - u(58)], [x + u(18), 150 - u(72)], [x + u(14), 150 - u(90)]]); }
      else if (pose === 'hip') { arm([[x - u(11), 150 - u(58)], [x - u(20), 150 - u(48)], [x - u(11), 150 - u(40)]]); arm([[x + u(11), 150 - u(58)], [x + u(22), 150 - u(62)], [x + u(30), 150 - u(72)]]); }
      else { arm([[x - u(11), 150 - u(58)], [x - u(22), 150 - u(66)], [x - u(28), 150 - u(80)]]); arm([[x + u(11), 150 - u(58)], [x + u(19), 150 - u(47)], [x + u(12), 150 - u(38)]]); }
      // 머리
      P.base(R(x - u(3), 150 - u(68), u(6), u(5)), '#f0c8a8', 0.2);
      const face = El(x, top + u(10), u(8.5), u(9.5), 20);
      P.base(face, '#fbe0c8', 0.3); P.ink(face, { c: INK, w: 0.8, closed: true });
      const hr = smooth([[x - u(9.5), top + u(12)], [x - u(9), top + u(3)], [x - u(2), top - u(1)], [x + u(7), top + u(1)], [x + u(10), top + u(9)], [x + u(6), top + u(5)], [x - u(3), top + u(6)], [x - u(7), top + u(10)]], true, 4);
      P.base(hr, hair, 0.3); P.ink(hr, { c: INK, w: 0.7, closed: true });
      P.dab(x - u(3), top + u(11), u(0.9), u(1.2), INK, 1); P.dab(x + u(3.4), top + u(11), u(0.9), u(1.2), INK, 1);
      P.ink(smooth([[x - u(2.4), top + u(15)], [x + u(0.5), top + u(16.4)], [x + u(3), top + u(15)]], false, 4), { c: '#c8404e', w: 0.9, gap: 0 });
      P.dab(x - u(5.6), top + u(13.6), u(1.6), u(1), '#ff9aa8', 0.7); P.dab(x + u(5.8), top + u(13.6), u(1.6), u(1), '#ff9aa8', 0.7);
      // 조명을 받은 테두리
      P.ink(smooth([[x - u(9), top + u(4)], [x - u(2), top - u(1.5)], [x + u(7), top + u(0.5)]], false, 5), { c: '#fff6d8', w: 1.1, gap: 0.04, a: 0.9 });
    }
    idol(130, 0.92, ['#ff8ab8', '#c84a88'], '#3a2040', 'point');
    idol(228, 0.92, ['#7ad0e8', '#3a8ab8'], '#5a3424', 'hip');
    idol(179, 1.06, ['#fdf6e4', '#d8c090'], '#1c1424', 'up');

    // ── 객석: 뒤통수와 치켜든 팔 ──
    const sticks = [];
    const crowd = [[4, 240]];
    for (let x = 4; x <= 354; x += 2) crowd.push([x, 205 + Math.sin(x * 0.21) * 5 + Math.sin(x * 0.083 + 1) * 6 - Math.max(0, Math.sin(x * 0.105 + 0.6)) * 9]);
    crowd.push([354, 240]);
    P.base(crowd, '#100a26', 0.6);
    for (let i = 0; i < 9; i++) {
      const x = 22 + i * 39 + ((i * 13) % 9), y = 200 + ((i * 7) % 11);
      P.base(El(x, y, 12, 13, 18), '#100a26', 0.5); P.ink(smooth([[x - 12, y], [x - 8, y - 11], [x, y - 13], [x + 8, y - 11], [x + 12, y]], false, 5), { c: '#c890ff', w: 0.9, gap: 0.06, a: 0.6 });
      if (i % 3 !== 1) { const ax = x + (i & 1 ? 16 : -16), ay = y - 24 - ((i * 5) % 9); P.ink([[x + (i & 1 ? 10 : -10), y + 6], [ax, ay + 8]], { c: '#100a26', w: 6, gap: 0, a: 1 }); sticks.push([ax, ay + 6, i]); }
    }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 12);
    const COL = ['#ff8ac8', '#fff2b0', '#8ae0ff'];
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round';
      // 응원봉: 박자에 맞춰 좌우로 흔들린다
      sticks.forEach(([x, y, i]) => {
        const sw = Math.sin(t * 3.2 + i * 0.5) * 0.42, tx = x + Math.sin(sw) * 16, ty = y - Math.cos(sw) * 16, c = COL[i % 3];
        fg.strokeStyle = '#e8e4f4'; fg.lineWidth = 1.6; fg.beginPath(); fg.moveTo(x, y); fg.lineTo(tx, ty); fg.stroke();
        const g = fg.createRadialGradient(tx, ty, 0.5, tx, ty, 11);
        g.addColorStop(0, c); g.addColorStop(0.3, c + 'cc'); g.addColorStop(1, c + '00');
        fg.fillStyle = g; fg.fillRect(tx - 11, ty - 11, 22, 22);
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(tx, ty, 2, 0, 7); fg.fill();
      });
      // 떨어지는 색종이
      for (let i = 0; i < 22; i++) {
        const u = (t * (0.1 + (i % 5) * 0.02) + i * 0.137) % 1, x = 30 + ((i * 47) % 300) + Math.sin(t * 1.2 + i) * 6, y = 20 + u * 140;
        fg.save(); fg.translate(x, y); fg.rotate(t * 2 + i); fg.globalAlpha = 0.85 * Math.sin(u * Math.PI); fg.fillStyle = COL[i % 3]; fg.fillRect(-1.6, -0.9, 3.2, 1.8); fg.restore();
      }
      fg.globalAlpha = 1;
      // 무대 조명의 깜빡임
      [58, 119, 179, 239, 300].forEach((x, i) => {
        const a = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.3), g = fg.createRadialGradient(x, 24, 0.5, x, 24, 10);
        g.addColorStop(0, 'rgba(255,246,208,' + a + ')'); g.addColorStop(1, 'rgba(255,246,208,0)');
        fg.fillStyle = g; fg.fillRect(x - 10, 14, 20, 20);
      });
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.stageLight = { w: 358, h: 240, setup: stageLight };
})(typeof globalThis !== 'undefined' ? globalThis : this);
