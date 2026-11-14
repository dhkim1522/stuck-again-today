// 이벤트 한 컷: 공장 화재. 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 밤, 공장 지붕에서 불길과 검은 연기가 솟는다. 소방차가 물을 쏘고, 생산은 멈췄다.
// 구도: 불타는 공장이 화면 위쪽 절반(불길이 가장 밝다). 앞은 소방차와 호스를 잡은 사람들의 실루엣.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#16142c';

  function factoryFire(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 291);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 292);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const FX = 236, FY = 96;   // 불길의 뿌리

    // ── 밤하늘: 불빛에 물들었다 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.94, amp: 3, seg: 9, gran: 0.07, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(FX, FY, 20, FX, FY, 280); g.addColorStop(0, '#c8502c'); g.addColorStop(0.35, '#6a2c4c'); g.addColorStop(1, '#161638'); return g; } });
    // 검은 연기 기둥: 왼쪽 위로 쓸려 간다
    for (const [x, y, r] of [[226, 70, 26], [204, 48, 30], [174, 34, 30], [140, 26, 28], [104, 22, 24], [70, 22, 20], [250, 52, 18], [40, 26, 16]]) {
      P.wash(El(x, y, r, r * 0.74, 20), '#1c1830', { a: 0.72, amp: 2.4, seg: 6, edge: 0.3, gran: 0.05 });
      P.wash(El(x + 6, y + r * 0.34, r * 0.7, r * 0.3, 14), '#e8683a', { a: 0.3, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    }

    // ── 공장 ──
    const fac = [[24, 170], [24, 112], [52, 96], [52, 112], [80, 96], [80, 112], [108, 96], [108, 112], [136, 96], [136, 112], [300, 112], [300, 170]];
    P.base(fac, '#2a2848', 0.6); P.wash(fac, '#15142e', { a: 0.5, amp: 0.8, gran: 0.05 });
    P.wash([[170, 112], [300, 112], [300, 170], [170, 170]], '#ff8a4a', { a: 0.3, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    P.ink(fac.concat([fac[0]]), { c: INK, w: 1.1 });
    fill(R(306, 60, 14, 110), '#2a2848', { a: 0.95 }); P.inkRect(306, 60, 14, 110, { w: 0.9 }); P.base(R(306, 70, 14, 5), '#c8443c', 0.3); P.base(R(306, 84, 14, 5), '#c8443c', 0.3);
    for (let x = 34; x < 160; x += 28) { P.base(R(x, 126, 16, 12), '#15143a', 0.3); P.inkRect(x, 126, 16, 12, { w: 0.6 }); }
    for (let x = 178; x < 290; x += 28) { P.base(R(x, 124, 18, 14), '#ffb040', 0.4); P.wash(R(x, 131, 18, 7), '#e84a20', { a: 0.6, amp: 0.4 }); P.inkRect(x, 124, 18, 14, { w: 0.7 }); }
    fill(R(120, 142, 30, 28), '#15143a', { a: 0.95 }); P.inkRect(120, 142, 30, 28, { w: 0.8 }); for (let y = 147; y < 170; y += 5) line([[121, y], [149, y]], { w: 0.5, a: 0.5 });
    P.text('달빛산업', 30, 122, '700 9px "Noto Sans KR", sans-serif', '#c8c4e0', { mode: 'source-over', a: 0.8 });
    // 무너진 지붕 자리
    P.base([[196, 112], [214, 104], [232, 110], [256, 102], [276, 112]], '#ffd070', 0.8);

    // ── 땅: 젖은 바닥에 불빛이 어린다 ──
    const ground = smooth([[4, 170], [120, 169], [240, 171], [354, 169], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(ground, null, 1.2); P.wash(ground, '#1a1a3c', { a: 0.92, amp: 1.5, gran: 0.06 });
    line([[6, 170], [352, 170]], { w: 0.8 });
    for (let k = 0; k < 6; k++) P.wash(El(FX + ((k * 31) % 60) - 30, 180 + k * 8, 46 - k * 4, 2.6, 14), '#ff8a3a', { a: 0.45, mode: 'screen', amp: 1, edge: 0, gran: 0 });

    // ── 소방차 ──
    const tx = 30, ty = 220;
    P.wash(El(tx + 62, ty + 2, 70, 5, 20), '#08081c', { a: 0.5, amp: 1, edge: 0.1 });
    const cab = smooth([[tx + 92, ty - 6], [tx + 92, ty - 40], [tx + 116, ty - 40], [tx + 128, ty - 26], [tx + 130, ty - 6]], false, 3);
    fill(cab, '#d8403c', { a: 0.92 }); line(cab, { w: 1 });
    fill(R(tx, ty - 34, 92, 28), '#d8403c', { a: 0.92, blooms: 1 }); P.wash(R(tx, ty - 16, 130, 10), '#8a2030', { a: 0.45, amp: 0.5 }); P.inkRect(tx, ty - 34, 92, 28, { w: 1 });
    P.base([[tx + 100, ty - 36], [tx + 114, ty - 36], [tx + 124, ty - 24], [tx + 100, ty - 24]], '#bfe0f0', 0.3); P.ink([[tx + 100, ty - 36], [tx + 114, ty - 36], [tx + 124, ty - 24], [tx + 100, ty - 24], [tx + 100, ty - 36]], { w: 0.8 });
    fill(R(tx, ty - 22, 130, 3), '#fbf8ea', { a: 0.3 });
    for (let k = 0; k < 4; k++) { P.base(R(tx + 6 + k * 21, ty - 31, 16, 8), '#70748c', 0.3); P.inkRect(tx + 6 + k * 21, ty - 31, 16, 8, { w: 0.6 }); }
    P.text('119', tx + 34, ty - 9, '700 10px "Noto Sans KR", sans-serif', '#fbf8ea', { mode: 'source-over', a: 0.95 });
    for (const wx of [tx + 22, tx + 104]) { fill(El(wx, ty - 4, 10, 10, 18), '#12122a', { a: 0.97 }); P.inkCircle(wx, ty - 4, 10, { w: 0.9 }); P.base(El(wx, ty - 4, 4, 4, 10), '#9a9cb4', 0.2); }
    fill(R(tx + 98, ty - 45, 12, 5), '#3a3c58', { a: 0.95 });
    // 사다리: 지붕 쪽으로 뻗었다
    const lx0 = tx + 20, ly0 = ty - 36, lx1 = 170, ly1 = 130;
    line([[lx0, ly0], [lx1, ly1]], { c: '#c8ccd8', w: 1.4, gap: 0 }); line([[lx0 + 5, ly0 - 5], [lx1 + 4, ly1 - 5]], { c: '#c8ccd8', w: 1.4, gap: 0 });
    for (let k = 1; k < 12; k++) { const u = k / 12; line([[lx0 + (lx1 - lx0) * u, ly0 + (ly1 - ly0) * u], [lx0 + 5 + (lx1 - lx0) * u, ly0 - 5 + (ly1 - ly0) * u]], { c: '#c8ccd8', w: 0.8, gap: 0 }); }

    // ── 호스를 잡은 두 사람 ──
    function man(x, y, lean) {
      const b = smooth([[x - 8, y], [x - 8 + lean, y - 26], [x - 4 + lean, y - 31], [x + 5 + lean, y - 31], [x + 9 + lean, y - 26], [x + 8, y]], false, 4);
      P.base(b, '#2a2440', 0.5); line(b, { w: 0.8 });
      P.base(R(x - 8 + lean * 0.6, y - 18, 17, 3), '#f6e060', 0.2); P.base(R(x - 8 + lean * 0.3, y - 9, 17, 3), '#f6e060', 0.2);
      P.base(El(x + lean, y - 38, 6.5, 7, 14), '#2a2440', 0.4);
      const hat = smooth([[x - 8 + lean, y - 38], [x - 6 + lean, y - 45], [x + lean, y - 47], [x + 6 + lean, y - 45], [x + 9 + lean, y - 37]], false, 4);
      P.base(hat.concat([[x + lean, y - 36]]), '#f2c230', 0.3); line(hat, { w: 0.8 });
      P.ink(smooth([[x + 5 + lean, y - 26], [x + 14 + lean, y - 22], [x + 20 + lean, y - 26]], false, 5), { c: '#2a2440', w: 4.5, gap: 0, a: 1 });
      P.ink(smooth([[x + 6 + lean, y - 45], [x + 9 + lean, y - 37], [x + 9 + lean, y - 26]], false, 4), { c: '#ffb070', w: 1, gap: 0.05, a: 0.9 });
    }
    man(196, 222, 4); man(226, 226, 5);
    P.ink(smooth([[150, 216], [176, 226], [200, 200], [226, 204], [248, 198]], false, 8), { c: '#e8e4d0', w: 2.6, gap: 0, a: 1 });
    P.ink([[246, 199], [258, 192]], { c: '#c8ccd8', w: 3, gap: 0 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 15);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 불길: 혀 여러 개가 제각각 일렁인다
      for (let k = 0; k < 7; k++) {
        const x = 200 + k * 12, h = 26 + ((k * 7) % 5) * 5 + Math.sin(t * (6 + k) + k * 2) * 6 + Math.sin(t * 13 + k) * 3, sw = Math.sin(t * 4 + k * 1.7) * 4 - 6;
        for (const [w, s, c] of [[9, 1, '#ff6a2a'], [6, 0.74, '#ffb040'], [3, 0.46, '#fff2a8']]) {
          fg.fillStyle = c; fg.beginPath(); fg.moveTo(x - w, 110); fg.quadraticCurveTo(x - w + sw * 0.4, 110 - h * s * 0.6, x + sw, 110 - h * s); fg.quadraticCurveTo(x + w + sw * 0.4, 110 - h * s * 0.5, x + w, 110); fg.closePath(); fg.fill();
        }
      }
      // 불티
      for (let i = 0; i < 16; i++) {
        const u = (t * (0.25 + (i % 4) * 0.05) + i * 0.19) % 1, x = 204 + ((i * 29) % 70) - u * 50 + Math.sin(t * 2 + i) * 4, y = 104 - u * 80;
        fg.globalAlpha = 1 - u; fg.fillStyle = i & 1 ? '#ffd060' : '#ff8a3a'; fg.fillRect(x, y, 1.6, 1.6);
      }
      fg.globalAlpha = 1;
      // 물줄기: 호스 끝에서 지붕으로 휘어 날아간다
      fg.strokeStyle = '#dff0ff'; fg.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        fg.globalAlpha = 0.5 - k * 0.12; fg.lineWidth = 2.6 - k * 0.6; fg.setLineDash([7, 5]); fg.lineDashOffset = -t * 60 - k * 4;
        fg.beginPath(); fg.moveTo(258, 192); fg.quadraticCurveTo(276 + k * 3, 120 - k * 4, 246 + k * 6, 108); fg.stroke();
      }
      fg.setLineDash([]); fg.globalAlpha = 1;
      // 소방차 경광등
      const on = Math.floor(t * 5) & 1;
      for (const [x, c, o] of [[131, '#ff4a40', on], [137, '#4a8aff', !on]]) {
        if (!o) continue;
        const g = fg.createRadialGradient(x, 173, 1, x, 173, 26); g.addColorStop(0, c); g.addColorStop(1, c + '00');
        fg.globalAlpha = 0.8; fg.fillStyle = g; fg.fillRect(x - 26, 147, 52, 52); fg.globalAlpha = 1;
      }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.factoryFire = { w: 358, h: 240, setup: factoryFire };
})(typeof globalThis !== 'undefined' ? globalThis : this);
