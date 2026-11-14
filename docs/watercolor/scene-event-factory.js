// 이벤트 한 컷: 공장 (공장·제품 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 대형 계약, 신제품 품절, 수출, 원가, 재고처럼 "물건을 만들고 판다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 상자가 줄줄이 실려 나온다. 맨 앞의 큰 상자가 주인공이고, 로봇 팔과 안전모 쓴 사람이 일한다.
// 구도 (ART_RULES.md "물건 사건"): 컨베이어가 뒤 왼쪽에서 앞 오른쪽으로 오며 상자가 커진다. 가장 밝은 곳은 맨 앞 상자.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#3a3440';

  function factoryLine(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 231);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 232);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 공장 안: 높은 창으로 빛이 든다. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 10, 0, 150); g.addColorStop(0, '#8a9aa8'); g.addColorStop(0.5, '#c8c4b0'); g.addColorStop(1, '#d8c8a0'); return g; } });
    // 높은 창
    for (const [x, w] of [[26, 92], [132, 96], [242, 92]]) {
      P.base(R(x, 20, w, 44), '#e4f2f6', 0.6); P.wash(R(x, 20, w, 44), '#a8d4e4', { a: 0.4, amp: 0.6 }); P.wash(R(x, 48, w, 16), '#f6e2b0', { a: 0.35, amp: 0.6 });
      P.inkRect(x, 20, w, 44, { w: 1 }); for (let k = 1; k < 4; k++) line([[x + w * k / 4, 20], [x + w * k / 4, 64]], { w: 0.6, a: 0.7 }); line([[x, 42], [x + w, 42]], { w: 0.6, a: 0.7 });
    }
    // 창에서 떨어지는 빛줄기
    for (const [x0, x1] of [[40, 110], [150, 220], [256, 320]]) P.wash([[x0, 64], [x1, 64], [x1 + 46, 170], [x0 + 46, 170]], '#fff6d0', { a: 0.2, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    // 지붕 뼈대, 안전제일
    line([[8, 16], [350, 14]], { w: 1.4 }); for (let x = 30; x < 350; x += 40) { line([[x, 15], [x + 20, 6]], { w: 0.7, a: 0.6 }); line([[x + 20, 6], [x + 40, 15]], { w: 0.7, a: 0.6 }); }
    fill(R(150, 72, 62, 17), '#2f8a5c', { a: 0.9 }); P.inkRect(150, 72, 62, 17, { w: 0.9 });
    P.text('안전제일', 181, 85, '700 11px "Noto Sans KR", sans-serif', '#fbf8ea', { mode: 'source-over', a: 0.95, align: 'center' });
    // 뒤에 쌓아 둔 상자
    for (const [x, y, w, h] of [[18, 104, 26, 20], [44, 104, 24, 20], [30, 86, 26, 18], [300, 96, 26, 22], [326, 100, 22, 18]]) { fill(R(x, y, w, h), '#c49a62', { a: 0.6 }); P.inkRect(x, y, w, h, { w: 0.6, a: 0.7 }); line([[x + w / 2, y], [x + w / 2, y + h]], { w: 0.5, a: 0.5 }); }

    // ── 바닥 ──
    const floor = smooth([[4, 124], [120, 123], [240, 125], [354, 123], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(floor, null, 1.2);
    P.wash(floor, null, { a: 0.85, amp: 1.5, gran: 0.12, grad: (t) => { const g = t.createLinearGradient(0, 124, 0, 236); g.addColorStop(0, '#a8a8b4'); g.addColorStop(1, '#6e6e84'); return g; } });
    line([[6, 124], [352, 124]], { w: 0.8 });
    for (let k = 0; k < 9; k++) { const x = 6 + k * 14, q = [[x, 196 + k * 4.4], [x + 7, 198 + k * 4.4], [x - 5, 240], [x - 14, 240]]; if (k & 1) P.wash(q, '#f2c230', { a: 0.8, amp: 0.5 }); }   // 노란 안전선

    // ── 로봇 팔 ──
    fill(R(34, 150, 40, 26), '#70748c', { a: 0.9 }); P.inkRect(34, 150, 40, 26, { w: 0.9 }); fill(R(42, 140, 24, 10), '#55587a', { a: 0.9 }); P.inkRect(42, 140, 24, 10, { w: 0.8 });
    const seg1 = [[46, 142], [62, 142], [74, 90], [60, 86]], seg2 = [[58, 92], [66, 78], [124, 70], [126, 84]];
    for (const sgm of [seg1, seg2]) { fill(sgm, '#f2c230', { a: 0.9 }); P.wash(sgm.slice(1, 3).concat([[sgm[2][0] - 5, sgm[2][1] + 4], [sgm[1][0] - 5, sgm[1][1]]]), '#b8861c', { a: 0.4, amp: 0.4 }); line(sgm.concat([sgm[0]]), { w: 1 }); }
    for (const [x, y] of [[54, 142], [66, 88], [124, 77]]) { fill(El(x, y, 7, 7, 16), '#4a4c66', { a: 0.95 }); P.inkCircle(x, y, 7, { w: 0.9 }); P.base(El(x, y, 2, 2, 8), '#c8ccd8', 0.2); }
    line([[122, 84], [116, 98]], { w: 2 }); line([[128, 84], [136, 98]], { w: 2 }); line([[116, 98], [120, 101]], { w: 1.6 }); line([[136, 98], [132, 101]], { w: 1.6 });
    // 경광등
    fill(R(22, 118, 5, 34), '#55587a', { a: 0.9 }); P.base(El(24.5, 114, 5, 5.5, 14), '#ff9a3a', 0.3); P.inkCircle(24.5, 114, 5.2, { w: 0.8 });

    // ── 안전모를 쓴 사람 (컨베이어 뒤) ──
    const wx = 330;
    const cover = smooth([[wx - 22, 176], [wx - 20, 136], [wx - 12, 124], [wx, 120], [wx + 12, 124], [wx + 20, 136], [wx + 22, 176]], false, 5);
    fill(cover, '#3f6fb8', { a: 0.88 }); P.wash([[wx + 4, 122], [wx + 20, 136], [wx + 22, 176], [wx + 6, 176]], '#274a86', { a: 0.45, amp: 0.6 }); line(cover, { w: 1 });
    fill(R(wx - 5, 112, 10, 10), '#e8b894', { a: 0.6 });
    const face = smooth([[wx - 11, 96], [wx, 92], [wx + 11, 96], [wx + 12, 108], [wx + 6, 117], [wx - 6, 117], [wx - 12, 108]], true, 5);
    P.base(face, '#fadcc4', 0.4); P.wash(face, '#f2b894', { a: 0.2, amp: 0.4 }); line(face.concat([face[0]]), { w: 0.9 });
    P.dab(wx - 6, 105, 1, 1.2, INK, 1); P.dab(wx + 3, 105, 1, 1.2, INK, 1); P.ink([[wx - 4, 111], [wx + 1, 111.5]], { c: '#8a3040', w: 0.9, gap: 0 });   // 점검판을 내려다보는 눈
    const hat = smooth([[wx - 15, 99], [wx - 13, 88], [wx - 5, 81], [wx + 5, 81], [wx + 13, 88], [wx + 15, 99]], false, 5).concat([[wx + 17, 101], [wx - 17, 101]]);
    P.base(hat, '#f6cc3a', 0.5); P.wash([[wx + 2, 82], [wx + 13, 88], [wx + 15, 99], [wx + 3, 99]], '#c89a1c', { a: 0.4, amp: 0.4 }); line(hat.concat([hat[0]]), { w: 0.9 }); line([[wx, 81], [wx, 99]], { w: 0.6, a: 0.6 });
    // 점검판을 든 팔
    P.ink(smooth([[wx - 18, 138], [wx - 26, 152], [wx - 14, 158]], false, 6), { c: '#3f6fb8', w: 7, gap: 0, a: 1 });
    fill([[wx - 22, 144], [wx - 2, 142], [wx, 166], [wx - 20, 168]], '#fbf8ea', { a: 0.4 }); P.ink([[wx - 22, 144], [wx - 2, 142], [wx, 166], [wx - 20, 168], [wx - 22, 144]], { w: 0.9 });
    for (let k = 0; k < 4; k++) { line([[wx - 14, 149 + k * 4.5], [wx - 4, 148.4 + k * 4.5]], { w: 0.5, a: 0.6 }); P.ink([[wx - 19, 149.4 + k * 4.5], [wx - 17.5, 151 + k * 4.5], [wx - 15.5, 148 + k * 4.5]], { c: '#2f8a5c', w: 0.9, gap: 0 }); }
    P.base(El(wx - 22, 158, 4, 4, 12), '#f2c8a4', 0.3); P.ink(El(wx - 22, 158, 4, 4, 12), { w: 0.6, closed: true });

    // ── 컨베이어: 뒤 왼쪽에서 앞 오른쪽으로 ──
    const belt = [[96, 122], [150, 116], [362, 186], [362, 246], [266, 246]];
    P.base(belt, '#3c3e54', 0.8); P.wash(belt, '#22243a', { a: 0.5, amp: 0.8, gran: 0.06 });
    const side = [[96, 122], [266, 246], [240, 246], [88, 132]];
    fill(side, '#f2c230', { a: 0.9 }); line(side.concat([side[0]]), { w: 1 }); line([[96, 122], [150, 116], [362, 186]], { w: 1 });
    for (let k = 0; k < 7; k++) { const u = k / 7, x = 92 + u * 160, y = 127 + u * 117; fill(El(x, y + 4, 3 + u * 3, 3 + u * 3, 12), '#55587a', { a: 0.95 }); }
    fill([[88, 132], [94, 132], [94, 176], [88, 176]], '#55587a', { a: 0.9 }); fill([[150, 176], [158, 176], [158, 240], [150, 240]], '#55587a', { a: 0.9 });

    // ── 상자: 가까울수록 크다 ──
    function box(x, y, w, h, d, big) {
      // (x, y) = 앞면 왼쪽 위. d = 윗면과 옆면이 물러나는 길이
      const front = R(x, y, w, h), top = [[x, y], [x + d * 0.9, y - d * 0.5], [x + w + d * 0.9, y - d * 0.5], [x + w, y]], sd = [[x + w, y], [x + w + d * 0.9, y - d * 0.5], [x + w + d * 0.9, y + h - d * 0.5], [x + w, y + h]];
      P.wash(El(x + w * 0.6, y + h + 2, w * 0.7, 5, 16), '#15142c', { a: 0.4, amp: 0.8, edge: 0.1 });
      P.base(front, '#e4b678', 0.5); P.wash(front, '#d09a54', { a: 0.35, amp: 0.5, gran: 0.12 });
      P.base(top, '#f4d4a0', 0.4); P.base(sd, '#b8844a', 0.4); P.wash(sd, '#8a5a30', { a: 0.3, amp: 0.4 });
      P.base(R(x + w * 0.42, y, w * 0.16, h), '#f6eedc', 0.3); P.base([[x + w * 0.42, y], [x + w * 0.42 + d * 0.9, y - d * 0.5], [x + w * 0.58 + d * 0.9, y - d * 0.5], [x + w * 0.58, y]], '#fffaf0', 0.2);
      line(front.concat([front[0]]), { w: 1 }); line(top.concat([top[0]]), { w: 0.9 }); line(sd.concat([sd[0]]), { w: 0.9 });
      if (big) {
        const lx = x + 6, ly = y + h * 0.5;
        P.base(R(lx, ly, w * 0.3, h * 0.36), '#fffdf4', 0.3); P.inkRect(lx, ly, w * 0.3, h * 0.36, { w: 0.6 });
        P.base(El(lx + 7, ly + 8, 4.5, 4.5, 14), '#18a48c', 0.2); P.base(El(lx + 9, ly + 6.8, 4, 4, 14), '#fffdf4', 0.2);
        P.text('달빛', lx + 13, ly + 12, '700 8px "Noto Sans KR", sans-serif', '#0f6e62', { a: 0.95 });
        for (let k = 0; k < 9; k++) P.ink([[lx + 3 + k * 2, ly + 16], [lx + 3 + k * 2, ly + h * 0.36 - 3]], { c: INK, w: k % 3 ? 0.6 : 1.1, gap: 0, wob: 0 });
        // 깨지기 쉬움 표시
        const gx = x + w * 0.72, gy = y + h * 0.3;
        P.ink([[gx, gy], [gx + 2, gy + 9], [gx + 8, gy + 9], [gx + 10, gy]], { c: '#c8443c', w: 1.1, gap: 0 }); P.ink([[gx + 5, gy + 9], [gx + 5, gy + 15]], { c: '#c8443c', w: 1.1, gap: 0 }); P.ink([[gx + 1, gy + 15], [gx + 9, gy + 15]], { c: '#c8443c', w: 1.1, gap: 0 });
      }
    }
    box(118, 96, 24, 22, 10, false);
    box(166, 108, 36, 32, 14, false);
    box(232, 130, 64, 60, 22, true);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 9);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 경광등: 돌면서 번쩍인다
      const a = 0.35 + 0.45 * Math.max(0, Math.sin(t * 4.2));
      let g = fg.createRadialGradient(24.5, 114, 1, 24.5, 114, 22);
      g.addColorStop(0, 'rgba(255,170,60,' + a + ')'); g.addColorStop(1, 'rgba(255,170,60,0)');
      fg.fillStyle = g; fg.fillRect(0, 90, 50, 50);
      // 컨베이어 옆면의 눈금이 흘러간다
      fg.strokeStyle = '#7a5a10'; fg.lineWidth = 1.2; fg.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const u = ((k + (t * 0.5) % 1) / 9), x = 91 + u * 161, y = 127 + u * 117;
        fg.globalAlpha = 0.7; fg.beginPath(); fg.moveTo(x + 2, y - 4); fg.lineTo(x - 2 - u * 3, y + 3 + u * 2); fg.stroke();
      }
      fg.globalAlpha = 1;
      // 로봇 팔 관절의 불빛, 집게가 살짝 벌어졌다 닫힌다
      for (const [x, y, k] of [[54, 142, 0], [66, 88, 1], [124, 77, 2]]) { fg.fillStyle = Math.floor(t * 2 + k) % 3 ? '#6ae090' : '#eafff0'; fg.beginPath(); fg.arc(x, y, 1.6, 0, 7); fg.fill(); }
      // 맨 앞 상자에 찍히는 도장
      const s = t % 5;
      if (s > 1) {
        const al = Math.min(1, (s - 1) * 6) * 0.85;
        fg.save(); fg.translate(255, 147); fg.rotate(-0.2); fg.globalAlpha = al;
        fg.strokeStyle = '#c8303c'; fg.lineWidth = 1.6; fg.strokeRect(-17, -8, 34, 16);
        fg.fillStyle = '#c8303c'; fg.font = '700 10px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText('출하', 0, 0.5);
        fg.restore();
      }
      // 햇빛 속 먼지
      for (let i = 0; i < 10; i++) {
        const u = (t * 0.04 + i * 0.137) % 1, x = 60 + ((i * 53) % 260) + Math.sin(t * 0.5 + i) * 4, y = 70 + u * 80;
        fg.globalAlpha = 0.5 * Math.sin(u * Math.PI); fg.fillStyle = '#fffbe6'; fg.beginPath(); fg.arc(x, y, 0.9, 0, 7); fg.fill();
      }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.factoryLine = { w: 358, h: 240, setup: factoryLine };
})(typeof globalThis !== 'undefined' ? globalThis : this);
