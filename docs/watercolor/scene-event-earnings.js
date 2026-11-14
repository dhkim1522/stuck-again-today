// 이벤트 한 컷: 실적 발표 (실적·배당·자사주 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 계산기에서 숫자 띠가 끝없이 풀려 나온다. 그 옆에 "분기 실적" 보고서와 식은 커피. 숫자가 좋을지 나쁠지는 띠 끝에 있다.
// 구도 (ART_RULES.md "물건 사건"): 책상을 위에서 비스듬히 내려다본다. 계산기와 종이 띠가 화면을 대각선으로 가른다. 가장 밝은 곳은 종이 띠.
// 같은 책상의 세 판 (V2-7 단계별 그림):
//   earningsDesk  대표 그림. 도장이 "흑자"와 "적자"로 번갈아 찍힌다 (배당·분할처럼 방향이 하나인 사건에).
//   earningsBeat  실적이 좋았던 발표: 따뜻한 불빛, 오르는 막대, 빨간 "흑자" 도장이 한 번 찍혀 남는다.
//   earningsMiss  실적이 나빴던 발표(어닝 쇼크): 식은 푸른 불빛, 내려앉는 막대, 띠의 숫자가 거의 빨갛고, 파란 "적자" 도장. 구겨 버린 종이.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2c2838';

  function desk(mode) {
    const beat = mode === 'beat', miss = mode === 'miss';
    return function earningsDesk(canvases, dpr) {
      const W = 358, H = 240;
      const back = new Painter(canvases.back, W, H, dpr, 361);
      back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
      const P = new Painter(canvases.front, W, H, dpr, 362);
      const fine = { amp: 0.7, seg: 4 };
      const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
      const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

      // ── 책상 (밤, 스탠드 불빛이 왼쪽 위에서). 나쁜 날은 불빛이 식어 푸르다 ──
      const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
      const stops = miss ? ['#8a8aa4', '#4c4a68', '#1c1a30'] : ['#c88a54', '#7a4a34', '#2c2034'];
      P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(120, 80, 30, 120, 80, 300); g.addColorStop(0, stops[0]); g.addColorStop(0.5, stops[1]); g.addColorStop(1, stops[2]); return g; } });
      for (let y = 30; y < 232; y += 26) line(smooth([[8, y], [120, y + 3], [240, y - 2], [352, y + 2]], false, 6), { c: miss ? '#2c2c44' : '#4a2c24', w: 0.6, a: 0.35 });
      P.wash(El(120, 84, 150, 110, 30), miss ? '#c8d4f0' : '#ffe2a0', { a: miss ? 0.2 : 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 });

      // ── 보고서 ──
      const rep = [[196, 34], [322, 22], [338, 150], [212, 164]];
      P.wash([[202, 40], [328, 28], [344, 156], [218, 170]], '#1c1424', { a: 0.4, amp: 1, edge: 0.1 });
      P.base(rep, '#fbf8ee', 0.6); P.ink(rep.concat([rep[0]]), { w: 1 });
      const tctx = P.ctx; tctx.save(); tctx.translate(208, 56); tctx.rotate(-0.095);
      tctx.fillStyle = INK; tctx.globalAlpha = 0.95; tctx.font = '700 14px "Noto Sans KR", sans-serif'; tctx.fillText('분기 실적', 0, 0);
      tctx.fillStyle = '#18a48c'; tctx.fillRect(0, 6, 110, 2);
      // 막대 그림: 좋은 날은 계단처럼 오르고, 나쁜 날은 마지막 막대가 주저앉는다
      const bars = beat ? [[0, 18], [18, 26], [36, 30], [54, 38], [72, 52]] : miss ? [[0, 44], [18, 40], [36, 42], [54, 36], [72, 12]] : [[0, 22], [18, 34], [36, 28], [54, 46], [72, 40]];
      const hot = beat || miss ? 4 : 3;
      bars.forEach(([x, h], i) => { tctx.fillStyle = i === hot ? (miss ? '#2f5fb8' : '#c8443c') : '#5a7ab8'; tctx.globalAlpha = 0.85; tctx.fillRect(x + 4, 76 - h, 12, h); });
      tctx.globalAlpha = 0.9; tctx.strokeStyle = INK; tctx.lineWidth = 0.9; tctx.beginPath(); tctx.moveTo(0, 28); tctx.lineTo(0, 76); tctx.lineTo(96, 76); tctx.stroke();
      if (beat || miss) { // 막대 위에 그은 화살표
        tctx.strokeStyle = miss ? '#2f5fb8' : '#c8443c'; tctx.lineWidth = 1.6; tctx.globalAlpha = 0.9; tctx.beginPath();
        if (beat) { tctx.moveTo(6, 54); tctx.lineTo(80, 20); tctx.moveTo(70, 20); tctx.lineTo(80, 20); tctx.lineTo(80, 30); } else { tctx.moveTo(6, 30); tctx.lineTo(80, 62); tctx.moveTo(70, 62); tctx.lineTo(80, 62); tctx.lineTo(80, 52); }
        tctx.stroke();
      }
      tctx.lineWidth = 0.6; tctx.globalAlpha = 0.5; for (let k = 0; k < 4; k++) { tctx.beginPath(); tctx.moveTo(0, 88 + k * 6); tctx.lineTo(110 - (k % 2) * 24, 88 + k * 6); tctx.stroke(); }
      tctx.restore();
      // ── 커피잔 ──
      P.wash(El(318, 204, 30, 10, 20), '#1c1424', { a: 0.4, amp: 1, edge: 0.1 });
      fill(El(312, 196, 26, 15, 26), '#e8e4dc', { a: 0.5 }); P.ink(El(312, 196, 26, 15, 26), { w: 1, closed: true });
      fill(El(312, 196, 19, 10, 22), '#f6f4ee', { a: 0.4 }); fill(El(312, 196, 15.5, 7.6, 20), '#4a2c20', { a: 0.95 }); P.ink(El(312, 196, 15.5, 7.6, 20), { w: 0.7, closed: true });
      P.ink(smooth([[334, 190], [346, 190], [348, 200], [336, 204]], false, 5), { c: INK, w: 1.6 });
      // 펜
      P.ink([[176, 196], [248, 214]], { c: '#2c356c', w: 4.4, gap: 0, a: 1 }); P.ink([[176, 196], [248, 214]], { c: INK, w: 0.6, a: 0.6 }); P.ink([[248, 214], [256, 216]], { c: '#c8ccd8', w: 2.4, gap: 0 });
      if (miss) { // 구겨 버린 종이 둘
        for (const [x, y, r] of [[262, 200, 11], [292, 226, 9]]) {
          const ball = smooth(El(x, y, r, r * 0.85, 9).map(([px, py], i) => [px + (i % 2 ? 2 : -2), py + (i % 3 ? 1.5 : -1.5)]), true, 3);
          P.base(ball, '#f4efe2', 0.8); P.wash(ball, '#b8b0c4', { a: 0.4, amp: 0.8, blooms: 1 }); P.ink(ball, { w: 0.8, closed: true });
          for (let k = 0; k < 4; k++) line([[x - r * 0.5 + k * 3, y - r * 0.6 + (k % 2) * 4], [x + 2 - k * 2, y + r * 0.5 - (k % 2) * 3]], { w: 0.5, a: 0.5 });
        }
      }

      // ── 종이 띠: 계산기에서 풀려 나와 화면 아래로 굽이친다 (숫자는 frame에서) ──
      const tape = smooth([[92, 70], [100, 110], [84, 150], [112, 184], [150, 204], [170, 240]], false, 8);
      const left = tape.map(([x, y], i) => [x - 19 + (i / tape.length) * 4, y]), right = tape.map(([x, y], i) => [x + 19 + (i / tape.length) * 4, y]);
      const strip = left.concat(right.slice().reverse());
      P.wash(strip.map(([x, y]) => [x + 6, y + 5]), '#1c1424', { a: 0.35, amp: 1, edge: 0.1 });
      P.base(strip, '#fffdf4', 0.5); P.wash(left.slice(10, 30).concat(right.slice(10, 30).reverse()), '#d8ccb8', { a: 0.3, amp: 0.5 });
      line(left, { w: 0.9 }); line(right, { w: 0.9 });

      // ── 계산기 ──
      const cx0 = 40, cy0 = 22;
      P.wash(R(cx0 + 8, cy0 + 60, 100, 12), '#1c1424', { a: 0.4, amp: 1, edge: 0.1 });
      const body = smooth([[cx0, cy0 + 8], [cx0 + 8, cy0], [cx0 + 96, cy0], [cx0 + 104, cy0 + 8], [cx0 + 104, cy0 + 62], [cx0, cy0 + 62]], true, 2);
      fill(body, '#55587a', { a: 0.92 }); P.wash(R(cx0, cy0 + 44, 104, 18), '#2c2e4c', { a: 0.45, amp: 0.5 }); P.ink(body, { w: 1.1, closed: true });
      P.base(R(cx0 + 10, cy0 + 8, 84, 20), '#bfe8c8', 0.3); P.inkRect(cx0 + 10, cy0 + 8, 84, 20, { w: 0.8 });
      for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const c = k === 5 ? '#c8443c' : k === 4 ? '#f2a03a' : '#e8e4dc'; P.base(R(cx0 + 10 + k * 14.4, cy0 + 34 + r * 12, 11, 8), c, 0.2); P.inkRect(cx0 + 10 + k * 14.4, cy0 + 34 + r * 12, 11, 8, { w: 0.5 }); }
      fill(R(cx0 + 30, cy0 + 60, 44, 8), '#2c2e4c', { a: 0.95 });                                                             // 띠가 나오는 틈

      // ── 움직이는 것 ──
      const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
      canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
      canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
      cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
      root.WC.paperTexture(canvases.paper, W, H, dpr, 22);
      const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
      const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
      const negRate = beat ? 0.08 : miss ? 0.72 : 0.28;
      return function frame(t) {
        fg.clearRect(0, 0, W, H);
        // 띠 위의 숫자: 계산기에서 나와 띠를 따라 흘러 내려간다. 빨간 줄(손실)이 섞인다 (나쁜 날은 거의 다 빨갛다)
        const scroll = t * 0.9, n = 13;
        fg.textAlign = 'right'; fg.textBaseline = 'middle'; fg.font = '700 8px "Noto Sans KR", sans-serif';
        for (let k = 0; k < n; k++) {
          const pos = ((k + scroll) % n) / n, idx = pos * (tape.length - 1), i0 = Math.floor(idx), f = idx - i0;
          const a = tape[i0], b = tape[Math.min(tape.length - 1, i0 + 1)], x = a[0] + (b[0] - a[0]) * f + pos * 4, y = a[1] + (b[1] - a[1]) * f;
          const neg = rnd(k * 3 + Math.floor((k + scroll) / n)) < negRate;
          fg.save(); fg.translate(x, y); fg.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2);
          fg.globalAlpha = Math.min(1, pos * 8) * 0.9; fg.fillStyle = neg ? '#c8303c' : '#2c2838';
          fg.fillText((neg ? '-' : '') + won(1000 + Math.floor(rnd(k + Math.floor((k + scroll) / n) * 17) * 98000)), 15, 0);
          fg.restore();
        }
        fg.globalAlpha = 1;
        // 계산기 창: 합계가 계속 바뀐다 (나쁜 날은 마이너스)
        fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = '700 14px "Noto Sans KR", sans-serif'; fg.fillStyle = '#1c3a2c';
        fg.fillText((miss ? '-' : '') + won(128400 + Math.floor(t * 3) * 7310 % 900000), 130, 45);
        // 보고서에 찍히는 도장: 대표 그림은 5초마다 "흑자"와 "적자"가 번갈아, 단계 그림은 한 번 찍혀 남는다
        const cyc = beat || miss ? Math.min(t, 2) : t % 5, round = Math.floor(t / 5), good = beat ? true : miss ? false : round % 2 === 0;
        if (cyc > 1.2) {
          const k = Math.min(1, (cyc - 1.2) * 8), c = good ? '#c8303c' : '#2f5fb8';
          fg.save(); fg.translate(292, 128); fg.rotate(-0.28); fg.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k); fg.globalAlpha = 0.85 * k;
          fg.strokeStyle = c; fg.lineWidth = 2; fg.strokeRect(-22, -11, 44, 22);
          fg.fillStyle = c; fg.font = '700 14px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText(good ? '흑자' : '적자', 0, 1);
          fg.restore();
        }
        // 커피의 김 (나쁜 날은 커피가 다 식어 김이 없다)
        if (!miss) for (let k = 0; k < 3; k++) { const u = (t * 0.3 + k / 3) % 1; fg.globalAlpha = (1 - u) * 0.5; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(312 + Math.sin(u * 6 + k * 2) * 4, 190 - u * 30, 2 + u * 4, 0, 7); fg.fill(); }
        fg.globalAlpha = 1;
      };
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.earningsDesk = { w: 358, h: 240, setup: desk('alt') };
  root.WCScenes.earningsBeat = { w: 358, h: 240, setup: desk('beat') };
  root.WCScenes.earningsMiss = { w: 358, h: 240, setup: desk('miss') };
})(typeof globalThis !== 'undefined' ? globalThis : this);
