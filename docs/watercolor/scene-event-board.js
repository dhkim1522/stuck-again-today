// 이벤트 한 컷: 시세판 (시장·숫자 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 금리, 환율, 증시 급락·급등, 실적, 배당, 증자처럼 "숫자가 움직였다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 시세판의 빨간 숫자와 파란 숫자, 그 앞에서 머리를 감싸 쥔 사람과 만세를 부르는 사람이 나란히 있다.
// 구도 (ART_RULES.md "멀리서 그릴 때"): 주인공은 시세판(화면의 절반 이상, 가장 밝다). 사람은 뒷모습 실루엣과 자세로.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#0e0f28';

  // 시세판에 뜨는 종목 (게임의 종목 이름). [이름, 값, 등락률의 중심]
  const ROWS = [
    ['별빛엔터', 27800, 8.4], ['큰바다정유', 128500, -3.2], ['새싹바이오', 6820, 29.9], ['늘봄제약', 48350, -6.7],
    ['백년제약', 61800, 0.8], ['기름길석유', 23750, -11.4], ['푸른가스', 36900, 2.1], ['수소미래', 11560, -29.8],
    ['매일라면', 412000, -1.3], ['한빛반도체', 72000, 4.6],
  ];

  function marketBoard(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 221);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 222);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 객장: 시세판에서 멀수록 짙은 남색. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.94, amp: 3, seg: 9, gran: 0.07, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 80, 60, 179, 80, 250); g.addColorStop(0, '#4a4a8c'); g.addColorStop(1, '#1c1c4c'); return g; } });
    // 바닥: 시세판 불빛이 어린다
    const floor = smooth([[4, 176], [120, 175], [240, 177], [354, 175], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.wash(floor, '#15153c', { a: 0.5, amp: 1.2, gran: 0.06 });
    line([[6, 176], [352, 176]], { c: '#6a6aa8', w: 0.7, a: 0.6 });
    for (const [x, w, c] of [[70, 60, '#ff7a6a'], [180, 70, '#6a9aff'], [270, 50, '#ff7a6a']]) P.wash(El(x, 200, w, 14, 20), c, { a: 0.16, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    // ── 시세판 ──
    P.wash(El(179, 86, 190, 100, 30), '#8a9aff', { a: 0.22, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    const board = R(24, 18, 310, 142);
    P.base(board, '#0b0c26', 0.8);
    P.base(R(24, 18, 310, 17), '#1d2158', 0.5);
    P.text('달빛증권', 31, 31, '700 11px "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.95 });
    P.base(El(86, 26.5, 4.5, 4.5, 14), '#ffe070', 0.2); P.base(El(88, 25.2, 4, 4, 14), '#1d2158', 0.2);
    for (let i = 0; i < 5; i++) {
      const y = 38 + i * 21.5;
      P.ink([[26, y + 20.5], [332, y + 20.5]], { c: '#2a2e66', w: 0.7, gap: 0, a: 1 });
      for (const [col, k] of [[0, i * 2], [1, i * 2 + 1]]) P.text(ROWS[k][0], 31 + col * 155, y + 14, '700 9.5px "Noto Sans KR", sans-serif', '#d8dcf4', { mode: 'source-over', a: 0.95 });
    }
    P.ink([[179, 36], [179, 146]], { c: '#2a2e66', w: 0.8, gap: 0, a: 1 });
    P.base(R(24, 146, 310, 14), '#14163c', 0.4);
    P.inkRect(24, 18, 310, 142, { c: '#05061a', w: 1.6 }); P.ink([[25, 19], [333, 19]], { c: '#8a8ec0', w: 1, gap: 0 });
    line([[24, 35], [334, 35]], { c: '#05061a', w: 0.9 }); line([[24, 146], [334, 146]], { c: '#05061a', w: 0.9 });
    fill(R(60, 160, 8, 16), '#2a2a58', { a: 0.9 }); fill(R(290, 160, 8, 16), '#2a2a58', { a: 0.9 });

    // ── 시세판을 올려다보는 사람들 (뒷모습) ──
    const RIM = '#aab8ff';
    function person(x, c, pose) {
      const top = 150;
      const body = smooth([[x - 22, 240], [x - 21, top + 38], [x - 15, top + 24], [x - 5, top + 19], [x + 5, top + 19], [x + 15, top + 24], [x + 21, top + 38], [x + 22, 240]], false, 5);
      P.base(body, c[0], 0.7); P.wash(body, c[1], { a: 0.5, amp: 0.8, gran: 0.05 });
      P.ink(smooth([[x - 21, top + 38], [x - 15, top + 24], [x - 5, top + 19], [x + 5, top + 19], [x + 15, top + 24], [x + 21, top + 38]], false, 5), { c: RIM, w: 1.2, gap: 0.04, a: 0.85 });
      const head = El(x, top + 8, 10, 11.5, 22);
      P.base(head, c[2], 0.5); P.ink(smooth([[x - 10, top + 8], [x - 7, top - 1], [x, top - 3.5], [x + 7, top - 1], [x + 10, top + 8]], false, 5), { c: RIM, w: 1.1, gap: 0.04, a: 0.85 });
      const arm = (pts) => { P.ink(smooth(pts, false, 6), { c: c[0], w: 7.5, gap: 0, a: 1, wob: 0.3 }); P.ink(smooth(pts.map(([px, py]) => [px, py - 3.6]), false, 6), { c: RIM, w: 0.9, gap: 0.05, a: 0.7 }); };
      const hand = (hx, hy) => { P.base(El(hx, hy, 4, 4, 12), '#e8b894', 0.3); P.ink(El(hx, hy, 4, 4, 12), { c: INK, w: 0.6, closed: true }); };
      if (pose === 'cap') { // 납작모자를 쓴 어르신: 뒷짐을 지고 본다
        const cap = smooth([[x - 12, top + 3], [x - 10, top - 4], [x, top - 7], [x + 10, top - 4], [x + 13, top + 3]], false, 5);
        P.base(cap.concat([[x + 13, top + 5], [x - 12, top + 5]]), '#6a5a4a', 0.4); line(cap, { w: 0.8 });
        P.ink(smooth([[x - 14, top + 44], [x - 2, top + 56], [x + 14, top + 44]], false, 6), { c: c[1], w: 6, gap: 0, a: 1 }); hand(x, top + 56);
      } else if (pose === 'head') { // 머리를 감싸 쥔 사람
        arm([[x - 19, top + 34], [x - 25, top + 12], [x - 10, top + 1]]); arm([[x + 19, top + 34], [x + 25, top + 12], [x + 10, top + 1]]);
        hand(x - 8, top + 1); hand(x + 8, top + 1);
      } else if (pose === 'phone') { // 전화를 거는 사람
        arm([[x + 19, top + 36], [x + 24, top + 20], [x + 12, top + 9]]);
        P.base(R(x + 9, top + 2, 5, 11), '#dfe6ff', 0.3); P.inkRect(x + 9, top + 2, 5, 11, { c: INK, w: 0.6 }); hand(x + 14, top + 12);
        const hair = smooth([[x - 11, top + 6], [x - 9, top - 3], [x, top - 5], [x + 9, top - 3], [x + 11, top + 8], [x + 12, top + 26], [x - 12, top + 26]], true, 5);
        P.base(hair, '#3a2630', 0.5); P.ink(hair.slice(0, 24), { c: RIM, w: 1, gap: 0.05, a: 0.8 });
      } else { // 만세를 부르는 사람
        arm([[x - 19, top + 34], [x - 29, top + 10], [x - 22, top - 12]]); arm([[x + 19, top + 34], [x + 29, top + 10], [x + 22, top - 12]]);
        hand(x - 21, top - 15); hand(x + 21, top - 15);
      }
    }
    person(52, ['#3a3448', '#22202e', '#2a2630'], 'cap');
    person(128, ['#34407e', '#1c2450', '#1c1a2c'], 'head');
    person(216, ['#8a3a52', '#521e34', '#3a2630'], 'phone');
    person(300, ['#c8742a', '#7a3e1c', '#1c1a2c'], 'up');

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 8);
    const won = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.textBaseline = 'alphabetic';
      // 값과 등락: 조금씩 흔들린다. 오르면 빨강, 내리면 파랑
      ROWS.forEach(([, price, mid], k) => {
        const i = k >> 1, col = k & 1, y = 38 + i * 21.5, x1 = 31 + col * 155 + 142;
        const tick = Math.floor(t * 1.6 + k * 0.7), pct = Math.max(-30, Math.min(30, mid + Math.sin(tick * 1.9 + k) * 1.4)), up = pct >= 0;
        const fresh = (t * 1.6 + k * 0.7) % 1 < 0.18 && tick % 3 === k % 3;
        fg.fillStyle = fresh ? '#ffffff' : up ? '#ff6b5e' : '#6aa2ff'; fg.shadowColor = up ? '#ff4a3a' : '#3a7aff'; fg.shadowBlur = fresh ? 7 : 3;
        fg.textAlign = 'right'; fg.font = '700 10px "Noto Sans KR", sans-serif';
        fg.fillText(won(price * (1 + (pct - mid) / 100)), x1 - 44, y + 14);
        fg.fillText((up ? '+' : '') + pct.toFixed(1) + '%', x1, y + 14);
      });
      fg.shadowBlur = 0;
      // 아래 한 줄: 흘러가는 지수
      fg.save(); fg.beginPath(); fg.rect(26, 147, 306, 12); fg.clip();
      fg.textAlign = 'left'; fg.font = '700 9px "Noto Sans KR", sans-serif';
      const msg = [['종합 2,614.3', '#d8dcf4'], ['▼ 41.2', '#6aa2ff'], ['거래 대금 역대 최고', '#fcd58e'], ['환율 1,512', '#d8dcf4'], ['▲ 9.5', '#ff6b5e'], ['상한가 3 · 하한가 2', '#d8dcf4']];
      let x = 334 - ((t * 26) % 520);
      for (let rep = 0; rep < 2; rep++) for (const [m, c] of msg) { fg.fillStyle = c; fg.fillText(m, x, 157); x += fg.measureText(m).width + 16; }
      fg.restore();
      // 시세판 한 칸이 번쩍인다
      const k = Math.floor(t * 0.9) % 10, i = k >> 1, col = k & 1;
      fg.globalAlpha = 0.1 + 0.08 * Math.sin(t * 9); fg.fillStyle = '#ffffff'; fg.fillRect(26 + col * 154, 38 + i * 21.5, 152, 20);
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.marketBoard = { w: 358, h: 240, setup: marketBoard };
})(typeof globalThis !== 'undefined' ? globalThis : this);
