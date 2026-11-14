// 이벤트 한 컷: 반도체 (칩·AI 칩 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 방진복을 입은 사람이 둥근 웨이퍼를 두 손으로 들어 올린다. 무지갯빛이 번쩍인다. 이 한 장에 수백 개의 칩이 있다.
// 구도 (ART_RULES.md "물건 사건"): 웨이퍼를 가운데에 크게(지름이 화면 높이의 절반), 그것을 든 장갑 낀 두 손. 가장 밝은 곳은 웨이퍼.
//   뒤는 노란 조명의 공정실과 장비, 방진복의 눈만 보이는 얼굴.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2c44';

  function cleanRoom(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 351);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 352);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const WX = 150, WY = 124, WR = 62;

    // ── 공정실: 노란 조명 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 2, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 8, 0, 236); g.addColorStop(0, '#f2cc5a'); g.addColorStop(0.6, '#d89a3a'); g.addColorStop(1, '#9a6a2c'); return g; } });
    // 천장 조명 줄, 벽의 판
    for (const x of [40, 130, 220, 310]) { P.base(R(x - 26, 14, 52, 7), '#fff8d8', 0.5); P.inkRect(x - 26, 14, 52, 7, { w: 0.6, a: 0.6 }); }
    for (let x = 14; x < 350; x += 42) line([[x, 26], [x, 180]], { c: '#8a5a1c', w: 0.6, a: 0.4 });
    line([[8, 180], [352, 180]], { c: '#6a4418', w: 0.9, a: 0.6 });
    // 장비: 창이 달린 상자와 신호등
    for (const [x, w] of [[14, 70], [276, 68]]) {
      fill(R(x, 60, w, 120), '#e8e4dc', { a: 0.75 }); P.wash(R(x + w * 0.72, 60, w * 0.28, 120), '#8a8a9c', { a: 0.4, amp: 0.6 }); P.inkRect(x, 60, w, 120, { w: 0.9 });
      P.base(R(x + 8, 74, w - 22, 36), '#2a3a5c', 0.3); P.inkRect(x + 8, 74, w - 22, 36, { w: 0.7 }); P.wash([[x + 12, 74], [x + 20, 74], [x + 12, 110], [x + 8, 110]], '#ffffff', { a: 0.3, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
      for (let k = 0; k < 4; k++) line([[x + 8, 122 + k * 7], [x + w - 14, 122 + k * 7]], { w: 0.5, a: 0.5 });
      fill(R(x + w - 10, 44, 6, 16), '#55587a', { a: 0.9 });
    }

    // ── 방진복 (머리와 어깨) ──
    const hx = 258, hy = 78;
    const suit = smooth([[196, 244], [200, 176], [216, 148], [240, 136], [280, 136], [306, 150], [322, 180], [326, 244]], false, 6);
    P.base(suit, '#fbfbf8', 0.7); P.wash([[268, 138], [306, 150], [322, 180], [326, 244], [280, 244]], '#b4c0d8', { a: 0.45, amp: 0.8 }); line(suit, { w: 1.1 });
    const hood = smooth([[hx - 34, hy + 20], [hx - 32, hy - 16], [hx - 14, hy - 36], [hx + 14, hy - 36], [hx + 32, hy - 16], [hx + 34, hy + 20], [hx + 22, hy + 50], [hx - 22, hy + 50]], true, 5);
    P.base(hood, '#fbfbf8', 0.5); P.wash(smooth([[hx + 8, hy - 36], [hx + 32, hy - 16], [hx + 34, hy + 20], [hx + 22, hy + 50], [hx + 10, hy + 20]], true, 4), '#b4c0d8', { a: 0.45, amp: 0.6 }); line(hood.concat([hood[0]]), { w: 1 });
    // 눈만 보이는 창
    const visor = smooth([[hx - 22, hy - 8], [hx, hy - 12], [hx + 22, hy - 8], [hx + 22, hy + 8], [hx, hy + 12], [hx - 22, hy + 8]], true, 4);
    P.base(visor, '#f6d2b4', 0.3); P.wash(visor, '#ffd070', { a: 0.25, amp: 0.3 }); line(visor.concat([visor[0]]), { w: 1 });
    // 마스크 주름
    for (let k = 0; k < 3; k++) line(smooth([[hx - 16, hy + 20 + k * 7], [hx, hy + 23 + k * 7], [hx + 16, hy + 20 + k * 7]], false, 4), { w: 0.5, a: 0.5 });

    // ── 웨이퍼에서 번지는 빛 ──
    P.wash(El(WX, WY, WR + 40, WR + 34, 30), '#fffbe0', { a: 0.4, mode: 'screen', amp: 3, edge: 0, gran: 0 });

    // ── 웨이퍼 ──
    const disc = El(WX, WY, WR, WR, 44);
    P.base(disc, '#dfe6f4', 0.4);
    P.wash(disc, null, { a: 0.8, amp: 0.5, edge: 0.3, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(WX - WR, WY - WR, WX + WR, WY + WR); g.addColorStop(0, '#ff9ac8'); g.addColorStop(0.25, '#ffd28a'); g.addColorStop(0.5, '#a8f0c8'); g.addColorStop(0.75, '#8ac8ff'); g.addColorStop(1, '#c8a0ff'); return g; } });
    // 칩 칸
    for (let gx = -5; gx <= 5; gx++) for (let gy = -5; gy <= 5; gy++) {
      const x = WX + gx * 11 - 5, y = WY + gy * 11 - 5;
      if (Math.hypot(x + 5 - WX, y + 5 - WY) > WR - 8) continue;
      P.ink([[x, y], [x + 10, y], [x + 10, y + 10], [x, y + 10], [x, y]], { c: '#5a6a9a', w: 0.45, gap: 0, wob: 0.1, a: 0.7 });
      if ((gx * 7 + gy * 3) % 5 === 0) P.base(R(x + 3, y + 3, 4, 4), '#fbfbff', 0.1);
    }
    P.ink(disc.concat([disc[0]]), { c: INK, w: 1.2 });
    P.base([[WX - 9, WY + WR - 3], [WX + 9, WY + WR - 3], [WX + 9, WY + WR + 3], [WX - 9, WY + WR + 3]], '#d89a3a', 0.2);                 // 아래쪽의 평평한 자리

    // ── 장갑 낀 두 손: 가장자리만 잡는다 ──
    for (const side of [-1, 1]) {
      const X = (x) => WX + side * x;
      const palm = smooth([[X(WR - 6), WY + 8], [X(WR + 12), WY - 4], [X(WR + 26), WY + 8], [X(WR + 30), WY + 44], [X(WR + 16), WY + 60], [X(WR), WY + 50]], true, 5);
      P.base(palm, '#bfe6f0', 0.4); P.wash(palm, '#7ab8d0', { a: 0.5, amp: 0.5 }); P.ink(palm, { c: INK, w: 1, closed: true });
      for (let k = 0; k < 3; k++) {                                                    // 웨이퍼 위로 넘어온 손가락
        const y = WY + 4 + k * 12, f = smooth([[X(WR + 6), y - 5], [X(WR - 14), y - 4], [X(WR - 19), y], [X(WR - 14), y + 5], [X(WR + 6), y + 5]], true, 4);
        P.base(f, '#cfeef6', 0.3); P.wash(f, '#7ab8d0', { a: 0.35, amp: 0.3 }); P.ink(f, { c: INK, w: 0.8, closed: true });
      }
      const sleeve = [[X(WR + 14), WY + 56], [X(WR + 32), WY + 40], [X(WR + 62), WY + 110], [X(WR + 34), WY + 120]];
      P.base(sleeve, '#fbfbf8', 0.5); P.wash([[X(WR + 30), WY + 70], [X(WR + 62), WY + 110], [X(WR + 34), WY + 120]], '#b4c0d8', { a: 0.4, amp: 0.5 }); line(sleeve.concat([sleeve[0]]), { w: 1 });
    }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 21);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 웨이퍼 위를 쓸고 지나가는 빛줄기
      fg.save(); fg.beginPath(); fg.arc(WX, WY, WR - 1, 0, 7); fg.clip();
      const u = (t % 4.5) / 4.5, bx = WX - WR - 40 + u * (WR * 2 + 80);
      const g = fg.createLinearGradient(bx - 22, 0, bx + 22, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      fg.fillStyle = g; fg.transform(1, 0, -0.5, 1, 0, 0); fg.fillRect(bx - 22 + WY * 0.5, WY - WR, 44, WR * 2);
      fg.restore();
      // 칩 몇 개가 번갈아 반짝인다
      for (let i = 0; i < 9; i++) {
        const gx = ((i * 7) % 9) - 4, gy = ((i * 5) % 9) - 4, x = WX + gx * 11, y = WY + gy * 11;
        if (Math.hypot(x - WX, y - WY) > WR - 12) continue;
        fg.globalAlpha = Math.max(0, Math.sin(t * 2.6 + i * 1.9)) * 0.9; fg.fillStyle = '#ffffff'; fg.fillRect(x - 3, y - 3, 6, 6);
      }
      fg.globalAlpha = 1;
      // 눈: 웨이퍼를 내려다본다. 가끔 깜빡인다
      const blink = (t % 4.1) > 3.95;
      fg.fillStyle = INK; fg.strokeStyle = INK; fg.lineWidth = 1.3; fg.lineCap = 'round';
      for (const ex of [248, 268]) { if (blink) { fg.beginPath(); fg.moveTo(ex - 4, 80); fg.lineTo(ex + 4, 80); fg.stroke(); } else { fg.beginPath(); fg.arc(ex - 1.5, 80.5, 2.6, 0, 7); fg.fill(); } fg.beginPath(); fg.moveTo(ex - 6, 73); fg.lineTo(ex + 4, 72); fg.stroke(); }
      // 장비의 신호등
      for (const [x, k] of [[77, 0], [337, 1.6]]) { const on = Math.floor(t * 1.4 + k) % 3; fg.fillStyle = ['#6ae090', '#ffc24a', '#6ae090'][on]; fg.beginPath(); fg.arc(x, 48 + on * 4, 2.2, 0, 7); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.cleanRoom = { w: 358, h: 240, setup: cleanRoom };
})(typeof globalThis !== 'undefined' ? globalThis : this);
