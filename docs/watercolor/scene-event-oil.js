// 이벤트 한 컷: 유가 급등 (큰 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 기름값이 치솟는다. 주유소 가격판의 숫자가 계속 올라가고, 값이 더 오르기 전에 넣으려는 차들이 줄을 섰다.
// 구도 (ART_RULES.md "멀리서 그릴 때"): 주인공은 사람이 아니라 가격판. 화면 왼쪽 3분의 1을 차지하고 가장 밝다.
//   앞: 가격판과 기름통을 든 사람(올려다보는 자세) / 중간: 주유소 지붕과 줄 선 차 / 뒤: 노을과 먼 정유 공장.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#3a2e44';

  function oilSign(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 201);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 202);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const lin = (y0, y1, stops) => (t) => { const g = t.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; };

    // ── 노을 하늘: 가장자리는 칠하지 않은 종이로 남긴다 ──
    const HZ = 152;
    const blob = smooth([[7, 15], [90, 6], [200, 10], [300, 5], [351, 12], [354, 120], [351, 228], [220, 235], [100, 232], [9, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.14, edge: 0.3, grad: lin(8, HZ, [[0, '#4a4a92'], [0.42, '#93609c'], [0.72, '#ec8a5c'], [1, '#f8c878']]) });
    // 구름: 아래가 물든 긴 줄
    for (const [x, y, rx, ry, c, a] of [[250, 44, 70, 7, '#3c3a7c', 0.4], [150, 66, 60, 6, '#6a4a8c', 0.35], [290, 92, 56, 6, '#d8607a', 0.4], [170, 112, 70, 5, '#e8705c', 0.35]]) {
      P.wash(El(x, y, rx, ry, 26), c, { a, amp: 2.2, seg: 6, edge: 0.3 });
    }
    // 해: 지평선에 반쯤 걸렸다
    P.wash(El(144, HZ - 3, 30, 30, 30), '#fff2c0', { a: 0.5, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.base(El(144, HZ - 3, 12, 12, 24), '#fff6d8', 0.5);

    // ── 먼 정유 공장 ──
    const far = '#5a4684';
    const sky = [[160, HZ], [160, 146], [168, 142], [168, 124], [176, 124], [176, 144], [226, 146], [240, 144], [240, 134], [262, 134], [262, 144], [286, 144], [354, 140], [354, HZ]];
    fill(sky, far, { a: 0.8 });
    for (const [x, y, w, h] of [[296, 110, 6, 36], [312, 100, 5, 46], [330, 118, 5, 28]]) { fill(R(x, y, w, h), far, { a: 0.85 }); line([[x, y + h], [x, y], [x + w, y], [x + w, y + h]], { w: 0.6, a: 0.7 }); }
    fill(El(268, 142, 15, 10, 20), far, { a: 0.85 }); fill(El(342, 141, 12, 9, 18), far, { a: 0.85 });
    line(sky.slice(1, -1), { w: 0.6, a: 0.6 });

    // ── 땅과 길 ──
    const ground = smooth([[3, HZ], [120, HZ + 1], [240, HZ], [355, HZ], [352, 228], [220, 235], [100, 232], [8, 234]], true, 5);
    P.base(ground, null, 1.2);
    P.wash(ground, null, { a: 0.9, amp: 1.5, blooms: 0, gran: 0.1, grad: lin(HZ, 236, [[0, '#8a6a9a'], [0.4, '#5c5488'], [1, '#34346a']]) });
    line([[6, HZ], [352, HZ]], { w: 0.7, a: 0.7 });
    for (const [x0, x1] of [[150, 40], [186, 150], [214, 270]]) line([[x0, HZ + 6], [x1, 234]], { c: '#c9b8d8', w: 0.6, a: 0.35 });

    // ── 주유소: 지붕과 불빛 ──
    // 지붕 아래로 떨어지는 불빛
    P.wash([[160, 97], [344, 90], [356, 178], [136, 178]], '#ffe9a0', { a: 0.34, mode: 'source-over', amp: 1.2, edge: 0, gran: 0.05 });
    // 뒤쪽 가게
    fill(R(192, 110, 104, 46), '#5a4a84', { a: 0.9 }); P.inkRect(192, 110, 104, 46, { w: 0.8 });
    for (const x of [200, 236, 264]) { P.base(R(x, 118, 24, 20), '#ffe9a8', 0.4); P.wash(R(x, 130, 24, 8), '#e89a48', { a: 0.5, amp: 0.4 }); P.inkRect(x, 118, 24, 20, { w: 0.7 }); }
    // 기둥
    for (const [x, y, w] of [[174, 96, 7], [304, 90, 8]]) { fill(R(x, y, w, 174 - y), '#d8d2e2', { a: 0.6 }); P.wash(R(x + w - 3, y, 3, 174 - y), '#6a5a8a', { a: 0.5, amp: 0.4 }); P.inkRect(x, y, w, 174 - y, { w: 0.8 }); }
    // 지붕
    const roof = [[148, 72], [348, 58], [352, 80], [150, 90]];
    fill(roof, '#ece6dc', { a: 0.5 });
    fill([[149, 82], [352, 71], [352, 80], [150, 90]], '#c8443c', { a: 0.9 });
    const under = [[150, 90], [352, 80], [342, 92], [162, 98]];
    P.base(under, '#fff0b8', 0.5); P.wash(under, '#f2b85a', { a: 0.4, amp: 0.5 });
    line(roof.concat([roof[0]]), { w: 1 }); line([[149, 82], [352, 71]], { w: 0.6 }); line(under.concat([under[0]]), { w: 0.7 });
    P.text('달빛주유소', 214, 78, '700 11px Gaegu, "Noto Sans KR", sans-serif', '#2c356c', { a: 0.9 });
    // 주유기
    for (const x of [210, 262]) {
      fill(R(x, 136, 13, 34), '#e4e0ea', { a: 0.5 }); P.wash(R(x, 136, 13, 9), '#2c356c', { a: 0.85, amp: 0.4 }); P.wash(R(x, 160, 13, 10), '#c8443c', { a: 0.8, amp: 0.4 });
      P.inkRect(x, 136, 13, 34, { w: 0.8 });
      P.ink(smooth([[x + 13, 148], [x + 20, 156], [x + 17, 168]], false, 5), { c: INK, w: 0.9 });
    }

    // ── 줄 선 차 (뒷모습, 멀리서 가까이로) ──
    const tails = [];
    function car(cx, by, s, c, dark) {
      const w = 46 * s, h = 30 * s, x = cx - w / 2, y = by - h;
      P.wash(El(cx, by, w * 0.56, 3.2 * s, 16), '#1c1c48', { a: 0.6, amp: 0.6, edge: 0.2 });
      const body = smooth([[x, by - 3 * s], [x + 1 * s, y + 13 * s], [x + 7 * s, y + 3 * s], [x + 12 * s, y], [x + w - 12 * s, y], [x + w - 7 * s, y + 3 * s], [x + w - 1 * s, y + 13 * s], [x + w, by - 3 * s], [x + w - 3 * s, by], [x + 3 * s, by]], true, 4);
      fill(body, c, { a: 0.9 });
      P.wash([[x, y + 18 * s], [x + w, y + 18 * s], [x + w, by], [x, by]], dark, { a: 0.45, amp: 0.5 });
      const glass = [[x + 9 * s, y + 12 * s], [x + 13 * s, y + 3 * s], [x + w - 13 * s, y + 3 * s], [x + w - 9 * s, y + 12 * s]];
      fill(glass, '#2a2c5c', { a: 0.9 }); line(glass.concat([glass[0]]), { w: 0.7 });
      line(body.concat([body[0]]), { w: 0.9 });
      line([[x + 2 * s, y + 20 * s], [x + w - 2 * s, y + 20 * s]], { w: 0.5, a: 0.6 });
      fill(R(cx - 6 * s, y + 21 * s, 12 * s, 5 * s), '#f4f0e4', { a: 0.3 }); P.inkRect(cx - 6 * s, y + 21 * s, 12 * s, 5 * s, { w: 0.5 });
      for (const tx of [x + 6 * s, x + w - 6 * s]) { P.base(El(tx, y + 16 * s, 3.4 * s, 2.2 * s, 10), '#ff5a48', 0.3); tails.push([tx, y + 16 * s, s]); }
      for (const wx of [x + 6 * s, x + w - 6 * s]) fill(R(wx - 3.5 * s, by - 1, 7 * s, 4 * s), '#15142c', { a: 0.95 });
    }
    car(232, 172, 0.44, '#e8e2d6', '#8a7aa0');
    car(250, 184, 0.62, '#5a7ab8', '#2c3a78');
    car(274, 201, 0.9, '#e0a23a', '#9a5a2a');
    car(312, 232, 1.42, '#c85a4a', '#7a2c3c');

    // ── 가격판: 화면의 주인공 ──
    // 판에서 번지는 빛
    P.wash(El(68, 106, 84, 116, 30), '#ffa85a', { a: 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    fill(R(58, 196, 16, 40), '#4a466e', { a: 0.9 }); P.inkRect(58, 196, 16, 40, { w: 0.9 });
    fill(R(48, 228, 36, 7), '#6a6690', { a: 0.9 }); P.inkRect(48, 228, 36, 7, { w: 0.8 });
    const panel = R(18, 16, 98, 182);
    P.base(panel, '#232654', 0.8); P.wash(panel, '#14153a', { a: 0.5, amp: 0.8, gran: 0.05 });
    // 머리띠: 초승달과 이름
    P.base(R(18, 16, 98, 28), '#18a48c', 0.6); P.wash(R(18, 34, 98, 10), '#0f6e62', { a: 0.4, amp: 0.5 });
    P.base(El(36, 30, 8, 8, 20), '#ffe070', 0.3); P.base(El(39.5, 28, 7, 7, 20), '#18a48c', 0.2);
    P.text('달빛', 52, 37, '700 20px Gaegu, "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.98 });
    const ROWS = [['휘발유', 52], ['고급', 89], ['경유', 126], ['등유', 163]];
    for (const [name, y] of ROWS) {
      P.base(R(22, y, 90, 31), '#0d0e26', 0.4);
      P.inkRect(22, y, 90, 31, { c: '#5a5e96', w: 0.7 });
      P.text(name, 26, y + 11, '700 9px "Noto Sans KR", sans-serif', '#d8dcf4', { mode: 'source-over', a: 0.95 });
    }
    P.inkRect(18, 16, 98, 182, { c: '#0c0d20', w: 1.4 }); line([[18, 44], [116, 44]], { c: '#0c0d20', w: 1 });
    P.ink([[19, 17], [115, 17]], { c: '#8a8ec0', w: 1, gap: 0 });

    // ── 기름통을 들고 가격판을 올려다보는 사람 ──
    const legs = [[128, 232], [130, 204], [142, 204], [145, 232], [139, 232], [136, 212], [134, 232]];
    P.base(legs, '#26264e', 0.4); line(legs.concat([legs[0]]), { w: 0.8 });
    const coat = smooth([[124, 208], [123, 188], [127, 178], [136, 175], [145, 179], [148, 190], [147, 208]], true, 4);
    P.base(coat, '#3f4f96', 0.4); P.wash(coat, '#283064', { a: 0.5, amp: 0.5 }); line(coat.concat([coat[0]]), { w: 0.9 });
    const head = smooth([[128, 170], [129, 163], [135, 160], [141, 163], [141, 171], [136, 176], [131, 175]], true, 4);
    P.base(head, '#f2c8a4', 0.3); line(head.concat([head[0]]), { w: 0.8 });
    P.dab(130.5, 166, 0.8, 1, INK, 1); P.dab(130, 171.5, 1, 1.3, '#8a3040', 0.95);                                      // 올려다보는 눈, 벌어진 입
    const hair = smooth([[133, 159], [140, 159], [144, 164], [143, 172], [139, 170], [138, 164]], true, 4);
    P.base(hair, '#241c30', 0.3);
    P.ink(smooth([[124, 206], [123, 188], [127, 178], [133, 175]], false, 5), { c: '#ffd98a', w: 1.3, gap: 0, a: 0.95 });     // 가격판 불빛을 받은 쪽
    P.ink([[128, 170], [129, 163]], { c: '#ffe9b0', w: 1.1, gap: 0, a: 0.95 });
    // 팔과 기름통
    P.ink(smooth([[145, 184], [150, 196], [152, 208]], false, 5), { c: '#283064', w: 3.2, gap: 0, a: 1 }); line(smooth([[147, 184], [152, 196], [154, 208]], false, 5), { w: 0.7 });
    const can = [[146, 212], [158, 212], [160, 216], [160, 229], [146, 229]];
    P.base(can, '#d8403c', 0.4); P.wash([[153, 213], [160, 216], [160, 229], [153, 229]], '#8a2030', { a: 0.5, amp: 0.4 }); line(can.concat([can[0]]), { w: 0.9 });
    line([[149, 212], [149, 208], [155, 208], [155, 212]], { w: 0.9 }); line([[148, 219], [158, 226]], { c: '#fbe9d0', w: 0.7, a: 0.8 }); line([[158, 219], [148, 226]], { c: '#fbe9d0', w: 0.7, a: 0.8 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 6);
    const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/, ',');
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 가격판 숫자: 조금씩, 쉬지 않고 오른다
      const cyc = t % 14, step = Math.floor(cyc / 0.9), since = cyc - step * 0.9, base = 2148 + step * 9;
      const prices = [base, base + 214, base - 131, 1596 + Math.floor(step / 2) * 7];
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = '700 17px "Noto Sans KR", sans-serif';
      ROWS.forEach(([, y], i) => {
        const flash = since < 0.16 && (i < 3 || step % 2 === 0);
        fg.shadowColor = '#ff8a2a'; fg.shadowBlur = flash ? 9 : 5;
        fg.fillStyle = flash ? '#fff6d8' : '#ffb84a';
        fg.fillText(won(prices[i]), 109, y + 27 - (flash ? 1 : 0));
      });
      fg.shadowBlur = 0;
      // 오름 표시
      if (Math.floor(t * 2.2) & 1) { fg.fillStyle = '#ff5a48'; fg.beginPath(); fg.moveTo(100, 62); fg.lineTo(105, 55); fg.lineTo(110, 62); fg.closePath(); fg.fill(); }
      // 뒤따르는 차의 브레이크 등
      tails.forEach(([x, y, s], i) => {
        const on = Math.sin(t * 1.3 + Math.floor(i / 2) * 1.9) > -0.2;
        const r = (on ? 9 : 5) * s, g = fg.createRadialGradient(x, y, 0.5, x, y, r);
        g.addColorStop(0, 'rgba(255,90,72,' + (on ? 0.9 : 0.4) + ')'); g.addColorStop(1, 'rgba(255,90,72,0)');
        fg.fillStyle = g; fg.fillRect(x - r, y - r, r * 2, r * 2);
      });
      // 정유 공장 굴뚝의 불꽃
      for (const [x, y, k] of [[299, 108, 0], [314.5, 98, 1.7]]) {
        const fl = 3.5 + Math.sin(t * 9 + k) * 1.2 + Math.sin(t * 5.3 + k * 2) * 0.8;
        fg.fillStyle = '#ffb040'; fg.beginPath(); fg.ellipse(x, y - fl * 0.6, 2, fl, 0, 0, 7); fg.fill();
        fg.fillStyle = '#fff2b8'; fg.beginPath(); fg.ellipse(x, y - fl * 0.3, 1, fl * 0.5, 0, 0, 7); fg.fill();
      }
      // 맨 앞 차의 배기
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.45 + k / 3) % 1;
        fg.globalAlpha = (1 - u) * 0.45; fg.fillStyle = '#ffffff';
        fg.beginPath(); fg.arc(286 - u * 14 + Math.sin(u * 5 + k) * 2, 228 - u * 16, 2 + u * 4, 0, 7); fg.fill();
      }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.oilSign = { w: 358, h: 240, setup: oilSign };
})(typeof globalThis !== 'undefined' ? globalThis : this);
