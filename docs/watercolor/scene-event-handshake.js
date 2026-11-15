// 이벤트 한 컷: 인수 계약 체결식 (인수합병설의 발표 단계). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 두 대표가 가운데에서 악수하고, 뒤 현수막에 "인수 계약 체결식", 플래시가 터진다. 왼쪽은 작은 회사(회색 양복, 좀 긴장), 오른쪽은 대기업(남색 양복, 여유).
// 구도 (ART_RULES.md "사람 사건"): 두 사람 허리 위를 크게, 맞잡은 손이 화면 가운데. 가장 밝은 곳은 플래시를 받은 손. 앞에는 기자들의 뒤통수.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1c1c34';

  function handshakeDeal(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 481);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 482);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 행사장: 현수막 벽. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 2, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 120, 40, 179, 120, 250); g.addColorStop(0, '#8a9ad0'); g.addColorStop(1, '#2a2e66'); return g; } });
    // 현수막
    const bn = R(30, 22, 298, 46);
    P.wash(R(34, 26, 298, 46), '#0e1030', { a: 0.3, amp: 1, edge: 0.1 });
    P.base(bn, '#2a4aa8', 0.6); P.wash(bn, '#1c3488', { a: 0.4, amp: 0.8 }); P.inkRect(30, 22, 298, 46, { w: 1 });
    P.text('인수 계약 체결식', 179, 52, '700 19px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.97, align: 'center' });
    P.base(R(179 - 44, 58, 32, 7), '#ffe070', 0.22); P.text('×', 179, 64, '500 7.5px "Noto Sans KR", sans-serif', '#ffe070', { mode: 'source-over', a: 0.95, align: 'center' }); P.base(R(179 + 12, 58, 32, 7), '#ffe070', 0.22);   // 두 회사 이름 자리는 흐린 띠
    // 탁자와 꽃
    fill(R(6, 176, 346, 34), '#f4f2ee', { a: 0.5 }); line([[6, 176], [352, 176]], { w: 1 });
    P.foliage(179, 176, 26, 10, { greens: ['#bcd47c', '#72ae5c', '#2f7a52', '#1e5648'], n: 14, inkC: '#35543f', opaque: true });
    for (let i = 0; i < 9; i++) P.base(El(160 + i * 5 - (i % 2) * 2, 170 + (i % 3) * 3, 2.6, 2.6, 8), ['#ff7a8a', '#ffd860', '#fbf9f2'][i % 3], 0.3);

    // ── 두 사람 ──
    function person(cx, s, suit, suitD, hair, tie, smile) {                              // s: -1 왼쪽 사람(오른쪽을 본다), +1 오른쪽 사람
      const body = smooth([[cx - 54 * s, 244], [cx - 52 * s, 200], [cx - 46 * s, 160], [cx - 30 * s, 138], [cx - 8 * s, 128], [cx + 14 * s, 130], [cx + 30 * s, 142], [cx + 40 * s, 170], [cx + 42 * s, 244]], false, 6);
      P.base(body, suit, 0.6); P.wash(smooth([[cx - 54 * s, 244], [cx - 52 * s, 200], [cx - 46 * s, 160], [cx - 30 * s, 138], [cx - 22 * s, 150], [cx - 24 * s, 244]], true, 4), suitD, { a: 0.5, amp: 0.8, gran: 0.05 });
      line(body, { w: 1.1 });
      P.base([[cx - 4 * s, 132], [cx + 10 * s, 134], [cx + 2 * s, 160]], '#f6f6fa', 0.3);                                                                         // 셔츠
      P.base([[cx + 1 * s, 136], [cx + 6 * s, 136], [cx + 6 * s, 170], [cx + 2 * s, 172]], tie, 0.2);                                                             // 넥타이
      line(smooth([[cx - 6 * s, 132], [cx + 4 * s, 150], [cx + 2 * s, 170]], false, 5), { w: 0.7, a: 0.6 });
      // 머리: 4분의 3 옆모습, 가운데(상대)를 향한다
      const face = smooth([[cx - 18 * s, 78], [cx - 12 * s, 66], [cx + 4 * s, 62], [cx + 18 * s, 70], [cx + 23 * s, 86], [cx + 22 * s, 104], [cx + 14 * s, 122], [cx - 2 * s, 128], [cx - 14 * s, 120], [cx - 20 * s, 100]], true, 5);
      P.base(face, '#fadcc2', 0.5); P.wash(face, '#f4b894', { a: 0.2, amp: 0.5 });
      P.wash(smooth([[cx - 18 * s, 78], [cx - 20 * s, 100], [cx - 14 * s, 120], [cx - 2 * s, 128], [cx - 6 * s, 110], [cx - 10 * s, 86]], true, 4), '#d89a78', { a: 0.35, amp: 0.5 });   // 뒤통수 쪽 그늘
      line(face, { w: 1, closed: true });
      const hr = smooth([[cx - 22 * s, 92], [cx - 22 * s, 70], [cx - 12 * s, 56], [cx + 6 * s, 52], [cx + 20 * s, 60], [cx + 24 * s, 76], [cx + 16 * s, 70], [cx + 4 * s, 68], [cx - 8 * s, 72], [cx - 14 * s, 82]], true, 4);
      P.base(hr, hair, 0.6); P.wash(hr, '#15101c', { a: 0.3, amp: 0.6 }); line(hr, { w: 0.9, closed: true });
      P.base(El(cx - 18 * s, 98, 3.5, 5, 10), '#f2c4a0', 0.3); P.ink(El(cx - 18 * s, 98, 3.5, 5, 10), { w: 0.6, closed: true });                                  // 귀
      // 눈·눈썹·입
      line([[cx + 4 * s, 86], [cx + 14 * s, 85]], { w: 1.2 }); P.dab(cx + 11 * s, 90, 1.6, 1.9, INK, 1);
      if (smile) line(smooth([[cx + 4 * s, 110], [cx + 12 * s, 114], [cx + 19 * s, 109]], false, 4), { c: '#8a3a3a', w: 1.2, gap: 0 });
      else line([[cx + 6 * s, 112], [cx + 18 * s, 111]], { c: '#8a3a3a', w: 1.2, gap: 0 });
      P.dab(cx + 6 * s, 102, 3, 2, '#f28f80', 0.4);
      // 팔: 가운데로 뻗는다
      P.ink(smooth([[cx + 26 * s, 150], [cx + 46 * s, 160], [cx + 62 * s, 150]], false, 6), { c: suit, w: 20, gap: 0, a: 1, wob: 0.3 });
      P.ink(smooth([[cx + 26 * s, 141], [cx + 46 * s, 151], [cx + 60 * s, 142]], false, 6), { c: INK, w: 0.8, a: 0.6 });
      P.ink(smooth([[cx + 26 * s, 159], [cx + 46 * s, 169], [cx + 60 * s, 158]], false, 6), { c: INK, w: 0.8, a: 0.6 });
      P.base([[cx + 60 * s, 138], [cx + 66 * s, 140], [cx + 66 * s, 160], [cx + 60 * s, 160]], '#f6f6fa', 0.3);                                                  // 소맷단
    }
    person(104, 1, '#6a6a78', '#3a3a48', '#2a2230', '#6a2a3a', false);
    person(254, -1, '#2a2c58', '#15162e', '#1c1a2c', '#c8443c', true);
    // 맞잡은 손 (가운데, 가장 밝다)
    P.wash(El(179, 150, 40, 30, 20), '#ffffff', { a: 0.4, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    const hL = smooth([[166, 138], [186, 136], [196, 146], [192, 160], [176, 164], [164, 156]], true, 4);
    P.base(hL, '#f6d2b0', 0.4); P.wash(smooth([[176, 164], [192, 160], [196, 146], [186, 152]], true, 3), '#d89a78', { a: 0.35, amp: 0.4 }); line(hL, { w: 1, closed: true });
    const hR = smooth([[172, 146], [190, 142], [198, 150], [194, 164], [178, 168], [168, 158]], true, 4);
    P.base(hR, '#f8d8b8', 0.4); line(hR, { w: 1, closed: true });
    for (let k = 0; k < 3; k++) line([[174 + k * 6, 158 + k * 1.5], [184 + k * 5, 154 + k * 1.5]], { w: 0.6, a: 0.6 });

    // ── 앞: 기자들의 뒤통수와 사진기 ──
    const cams = [];
    function reporter(x, y, r, cam) {
      const sh = smooth([[x - r * 2.2, 244], [x - r * 1.9, y + r * 1.9], [x - r, y + r * 1.2], [x + r, y + r * 1.2], [x + r * 1.9, y + r * 1.9], [x + r * 2.2, 244]], false, 5);
      P.base(sh, '#141430', 0.7); P.base(El(x, y, r, r * 1.15, 20), '#101026', 0.5);
      P.ink(smooth([[x - r, y], [x - r * 0.7, y - r * 0.9], [x, y - r * 1.15], [x + r * 0.7, y - r * 0.9], [x + r, y]], false, 5), { c: '#8a9ae0', w: 1, gap: 0.05, a: 0.7 });
      if (cam) {
        const kx = x + cam * r * 1.7, ky = y - r * 1.5;
        P.ink([[x + cam * r * 1.6, y + r * 1.6], [kx, ky + 8]], { c: '#141430', w: r * 0.75, gap: 0, a: 1 });
        P.base(R(kx - 11, ky - 6, 22, 14), '#1c1c3a', 0.4); P.base(R(kx - 4, ky - 10, 9, 5), '#1c1c3a', 0.3); P.inkRect(kx - 11, ky - 6, 22, 14, { c: '#05061a', w: 0.9 });
        cams.push([kx, ky - 12]);
      }
    }
    reporter(36, 222, 14, 1); reporter(120, 230, 16, 0); reporter(236, 230, 16, 0); reporter(322, 222, 14, -1);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 48);
    const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 플래시
      cams.forEach(([x, y], i) => {
        const per = 2.3 + i * 0.7, tf = (t + i * 0.9) % per, f = tf < 0.08 ? 1 : tf < 0.34 ? (0.34 - tf) / 0.26 * 0.5 : 0;
        if (f <= 0) return;
        const g = fg.createRadialGradient(x, y, 2, x, y, 40 + f * 170);
        g.addColorStop(0, 'rgba(255,255,246,' + f * 0.9 + ')'); g.addColorStop(1, 'rgba(255,255,246,0)');
        fg.fillStyle = g; fg.fillRect(0, 0, W, H);
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x, y, 3 + f * 6, 0, 7); fg.fill();
        fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.4; const r = 8 + f * 16;
        fg.beginPath(); fg.moveTo(x - r, y); fg.lineTo(x + r, y); fg.moveTo(x, y - r); fg.lineTo(x, y + r); fg.stroke();
      });
      // 손을 흔든다: 맞잡은 손 위에 살짝 움직이는 밝은 띠
      const sh = Math.sin(t * 4) * 2;
      fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(181, 150 + sh, 16, 9, 0.2, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 색종이
      for (let k = 0; k < 26; k++) {
        const u = (t * (0.07 + rnd(k) * 0.07) + rnd(k + 50)) % 1, x = 8 + rnd(k + 100) * 342 + Math.sin(t * 2 + k) * 6, y = 10 + u * 200;
        fg.fillStyle = ['#ffe070', '#ff7a8a', '#8ad8ff', '#ffffff'][k % 4]; fg.globalAlpha = 0.9;
        fg.save(); fg.translate(x, y); fg.rotate(t * 3 + k); fg.fillRect(-2.5, -1.2, 5, 2.4); fg.restore();
      }
      fg.globalAlpha = 1;
      // 왼쪽 사람의 식은땀 (긴장)
      const u = (t * 0.4) % 1;
      fg.globalAlpha = u < 0.8 ? 0.9 : (1 - u) * 4.5; fg.fillStyle = '#cfe8ff'; fg.beginPath(); fg.ellipse(84, 80 + u * 22, 1.6, 2.6, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 현수막 위 "+40%" 풍선 글자가 둥실
      fg.font = '700 11px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillStyle = '#ffe070'; fg.strokeStyle = '#c8443c'; fg.lineWidth = 3;
      const by = 92 + Math.sin(t * 1.2) * 3; fg.strokeText('웃돈 +40%', 316, by); fg.fillText('웃돈 +40%', 316, by);
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.handshakeDeal = { w: 358, h: 240, setup: handshakeDeal };
})(typeof globalThis !== 'undefined' ? globalThis : this);
