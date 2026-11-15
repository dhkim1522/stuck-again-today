// 이벤트 한 컷: 페트병 원료 공장 착공 (전용 그림, plastic-recycle). 수채화 펜 담채판, 358×240.
//   bottlePellets: 공사장. 뒤에는 압축한 페트병 덩어리가 벽처럼 쌓였고 크레인과 "착공" 현수막(이름 자리는 흐린 띠).
//   앞에서 장갑 낀 손이 찌그러진 투명 페트병을 기울이자 병 입에서 흰 알갱이(새 원료)가 쏟아져 맨손 손바닥에 쌓인다 — "버린 병이 새 원료가 된다"를 한 동작으로.
// 읽혀야 하는 것: ① 기울인 페트병과 쏟아지는 흰 알갱이 ② 뒤의 페트병 산 ③ 착공 현수막.
// 구도 (ART_RULES.md "물건 사건"): 병과 두 손이 화면 아래 절반을 차지. 가장 밝은 곳은 손바닥의 흰 알갱이. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2838';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function bottlePellets(canvases, dpr) {
    const W = 358, H = 240, seed = 841;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);

    // ── 하늘과 땅: 맑은 낮. 가장자리는 종이 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.75, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7ab0e0'); g.addColorStop(0.5, '#cfe2f2'); g.addColorStop(0.58, '#b89468'); g.addColorStop(1, '#8a6a48'); return g; } });
    const GY = 140;
    P.cloud([[60, 36, 16], [80, 28, 20], [104, 34, 15], [86, 42, 13]], { bottom: 48 });
    // 크레인 (오른쪽 뒤)
    line([[300, GY], [300, 30]], { w: 1.6, c: '#c8a030' }); line([[304, GY], [304, 34]], { w: 1, c: '#c8a030' }); for (let y = 40; y < GY; y += 10) { line([[300, y], [304, y + 6]], { w: 0.5, c: '#c8a030' }); }
    line([[300, 32], [240, 44]], { w: 1.4, c: '#c8a030' }); line([[300, 32], [346, 40]], { w: 1.2, c: '#c8a030' }); line([[300, 30], [270, 26], [240, 44]], { w: 0.6, c: '#c8a030' });
    line([[256, 42], [256, 70]], { w: 0.6, c: '#5a5a6a', gap: 0 }); fill(R(252, 70, 8, 6), '#5a5a6a', { a: 0.95 });   // 걸린 고리
    // 현수막: 착공 (이름 자리는 흐린 띠)
    { const bx = 232, by = 84, bw = 112, bh = 26;
      for (const x of [bx - 4, bx + bw + 4]) line([[x, by - 10], [x, GY]], { w: 1.4, c: '#8a7a6a' });
      const ban = smooth([[bx, by + 2], [bx + bw * 0.5, by - 2], [bx + bw, by + 1], [bx + bw, by + bh - 1], [bx + bw * 0.5, by + bh + 2], [bx, by + bh]], true, 2);
      P.base(ban, '#fbf8ea', 0.5); P.wash(ban, '#efe6cc', { a: 0.2, amp: 0.5 }); line(ban, { w: 1, closed: true });
      P.text('착공', bx + bw / 2 + 14, by + 19, NOTO(700, 13), '#c8303c', { mode: 'source-over', a: 1, align: 'center' });
      P.text('재생 원료 공장', bx + bw / 2 + 14, by + 25, NOTO(500, 4.8), INK, { mode: 'source-over', a: 0.9, align: 'center' });
      P.wash(R(bx + 8, by + 8, 36, 7), '#8a8a98', { a: 0.5, amp: 0.4, edge: 0 }); P.wash(R(bx + 10, by + 17, 30, 4), '#8a8a98', { a: 0.4, amp: 0.3, edge: 0 }); }
    // 땅: 흙과 쌓인 모래
    P.wash([[4, GY], [354, GY - 2], [354, 236], [4, 236]], '#a8865a', { a: 0.35, amp: 1.5, gran: 0.16, edge: 0.1 });
    line([[4, GY], [354, GY - 2]], { w: 0.7, a: 0.45 });

    // ── 뒤: 압축한 페트병 덩어리(베일)의 벽 ──
    function bale(x, y, w, h, tone) {
      P.base(R(x, y, w, h), '#eef2f0', 0.6); P.wash(R(x, y, w, h), tone, { a: 0.45, amp: 0.8, gran: 0.1, edge: 0.3 });
      for (let i = 0; i < Math.round(w * h / 42); i++) { const cx = P.rand(x + 3, x + w - 3), cy = P.rand(y + 3, y + h - 3), c = P.rand(0, 1); P.dab(cx, cy, 2.4, 1.8, c < 0.25 ? '#4a9a6a' : c < 0.45 ? '#3f78c8' : c < 0.55 ? '#e0b030' : '#a8c4d0', 0.5); P.dab(cx, cy, 1, 0.8, '#ffffff', 0.5); }
      for (const dy of [h * 0.3, h * 0.7]) line([[x, y + dy], [x + w, y + dy]], { w: 1, c: '#3a3a4a', a: 0.7, gap: 0 });   // 띠
      line(R(x, y, w, h), { w: 0.9, closed: true });
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 6 + c * 38 + (r & 1) * 10, y = 46 + r * 32; if (x + 36 > 232 && y < 112) continue; bale(x, y, 36, 30, ['#dfe8e4', '#d0dcd8', '#e6ece6'][(r + c) % 3]); }
    P.wash(R(4, 46, 228, 96), '#1e2a3a', { a: 0.18, amp: 1, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, 46, 0, 142); g.addColorStop(0, 'rgba(30,42,58,0)'); g.addColorStop(1, 'rgba(30,42,58,0.9)'); return g; } });

    // ── 앞: 기울인 페트병(장갑 낀 왼손)과 알갱이를 받는 맨손 ──
    // 병: 찌그러진 투명 몸통, 기울어 입이 오른쪽 아래를 본다
    const B0 = [96, 92], ang = 0.72;   // 바닥 가운데와 기울기
    const bp = (u, v) => [B0[0] + u * Math.cos(ang) - v * Math.sin(ang), B0[1] + u * Math.sin(ang) + v * Math.cos(ang)];   // u: 병 길이 방향(0 바닥 → 96 입), v: 옆
    const body = smooth([bp(0, -22), bp(10, -26), bp(30, -20), bp(44, -25), bp(60, -18), bp(74, -12), bp(84, -7), bp(96, -6), bp(96, 6), bp(84, 7), bp(74, 12), bp(60, 18), bp(44, 24), bp(30, 19), bp(10, 25), bp(0, 22)], true, 3);
    P.base(body, '#eef6fa', 0.6); P.wash(body, '#a8d0e4', { a: 0.4, amp: 0.8, edge: 0.5, gran: 0.08, blooms: 1 });
    P.wash(smooth([bp(6, -16), bp(40, -12), bp(70, -6), bp(66, 2), bp(36, 0), bp(8, -4)], true, 3), '#ffffff', { a: 0.5, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 비친 빛
    line(body, { w: 1.1, closed: true });
    for (const [u, v0, v1] of [[36, -20, 10], [50, 18, -14], [18, 22, -8]]) line([bp(u, v0), bp(u + 6, v1)], { w: 0.7, a: 0.6, c: '#5a7a90' });   // 찌그러진 주름
    P.wash(smooth([bp(30, -20), bp(44, -25), bp(44, 24), bp(30, 19)], true, 2), '#8aa0b0', { a: 0.5, amp: 0.5, edge: 0.2 });   // 라벨 자리 (흐린 띠)
    P.wash(smooth([bp(33, -10), bp(41, -12), bp(41, 12), bp(33, 10)], true, 2), '#4a5a6a', { a: 0.4, amp: 0.3, edge: 0 });
    fill([bp(96, -8), bp(104, -8), bp(104, 8), bp(96, 8)], '#3f78c8', { a: 0.9 }); line([bp(96, -8), bp(104, -8), bp(104, 8), bp(96, 8)], { w: 0.9, closed: true });   // 입 (뚜껑 고리)
    const mouth = bp(104, 0);
    // 왼손: 초록 고무장갑이 병 몸통을 쥔다 (왼쪽 아래에서 올라옴)
    { const [px, py] = bp(40, 30);   // 손바닥은 병 몸통 뒤쪽(아래 옆)에, 손가락 넷이 몸통을 가로질러 감싼다
      P.ink(smooth([[34, 240], [58, 200], [px - 8, py + 12]], false, 5), { c: '#e8a040', w: 30, gap: 0, a: 1 }); P.ink(smooth([[34, 240], [58, 200], [px - 8, py + 12]], false, 5), { c: INK, w: 0.9, gap: 0.1, a: 0.5 });   // 주황 작업복 소매
      const GR = '#3f9a6a', GD = '#1f6a48';
      const glove = smooth([bp(16, 20), bp(14, 40), bp(26, 50), bp(50, 50), bp(66, 40), bp(66, 24), bp(50, 18)], true, 3);
      P.base(glove, GR, 0.5); P.wash(glove, GD, { a: 0.5, amp: 0.7, edge: 0.3, gran: 0.06 }); line(glove, { w: 1.1, closed: true });
      P.base(R(px - 24, py + 6, 14, 18), '#f4d070', 0.3); line(R(px - 24, py + 6, 14, 18), { w: 0.7, closed: true, a: 0.7 });   // 장갑 소맷단
      for (const u of [24, 35, 46, 57]) { const a = bp(u, 32), b = bp(u - 4, -22); P.ink([a, b], { c: GR, w: 9.5, gap: 0, a: 1 }); P.ink([[a[0] - 3, a[1]], [b[0] - 3, b[1]]], { c: GD, w: 2.4, gap: 0, a: 0.5 }); P.ink([a, b], { c: INK, w: 0.8, gap: 0.1, a: 0.6 }); const tip = El(b[0], b[1], 4.8, 4.8, 10); P.base(tip, GR, 0.2); line(tip, { w: 0.7, closed: true, a: 0.7 }); }   // 손가락이 병을 감싼다
      { const a = bp(22, 30), b = bp(52, 12); P.ink([a, b], { c: GR, w: 10, gap: 0, a: 1 }); P.ink([a, b], { c: INK, w: 0.8, gap: 0.1, a: 0.6 }); const tip = El(b[0], b[1], 5, 5, 10); P.base(tip, GR, 0.2); line(tip, { w: 0.7, closed: true, a: 0.7 }); }   // 엄지는 아래쪽 옆면을 따라
      P.wash(El(...bp(40, 0), 12, 5, 10), '#8ae0b0', { a: 0.25, mode: 'screen', amp: 0.5, edge: 0, gran: 0 }); }
    // 오른손: 맨손, 손바닥을 오므려 알갱이를 받는다 (오른쪽 아래에서 올라옴)
    const HX = 214, HY = 196;
    { P.ink(smooth([[HX + 70, 240], [HX + 52, 222], [HX + 30, 208]], false, 5), { c: '#e8a040', w: 34, gap: 0, a: 1 }); P.ink(smooth([[HX + 70, 240], [HX + 52, 222], [HX + 30, 208]], false, 5), { c: INK, w: 0.9, gap: 0.1, a: 0.5 });
      P.base(R(HX + 26, 196, 16, 26), '#fbf8ea', 0.3);
      const palm = smooth([[HX - 36, HY + 4], [HX - 30, HY - 14], [HX - 10, HY - 24], [HX + 16, HY - 22], [HX + 34, HY - 8], [HX + 34, HY + 14], [HX + 16, HY + 26], [HX - 14, HY + 26], [HX - 32, HY + 18]], true, 3);
      P.base(palm, '#f2cca8', 0.5); P.wash(palm, '#d8a080', { a: 0.4, amp: 0.7, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(HX - 36, 0, HX + 34, 0); g.addColorStop(0, '#fbe0c4'); g.addColorStop(1, '#c88c6c'); return g; } }); line(palm, { w: 1.1, closed: true });
      for (const [fx, fy, tx, ty, r] of [[HX - 34, HY - 2, HX - 44, HY - 16, 5.5], [HX - 24, HY - 14, HX - 28, HY - 30, 5.5], [HX - 8, HY - 20, HX - 8, HY - 36, 5.5], [HX + 10, HY - 20, HX + 14, HY - 34, 5.2], [HX + 30, HY - 4, HX + 42, HY - 14, 5.5]]) { P.ink([[fx, fy], [tx, ty]], { c: '#f2cca8', w: r * 2, gap: 0, a: 1 }); P.ink([[fx, fy], [tx, ty]], { c: INK, w: 0.8, gap: 0.1, a: 0.6 }); P.base(El(tx, ty, r, r, 10), '#f2cca8', 0.2); line(El(tx, ty, r, r, 10), { w: 0.7, closed: true, a: 0.6 }); }
      line(smooth([[HX - 20, HY + 12], [HX, HY + 6], [HX + 18, HY + 12]], false, 3), { w: 0.6, a: 0.5 });   // 손금
      // 손바닥에 쌓인 흰 알갱이 (가장 밝은 곳)
      const pile = smooth([[HX - 24, HY + 6], [HX - 14, HY - 10], [HX + 4, HY - 16], [HX + 20, HY - 8], [HX + 24, HY + 6], [HX + 6, HY + 12], [HX - 12, HY + 12]], true, 3);
      P.base(pile, '#ffffff', 0.6); P.wash(pile, '#dfe6ea', { a: 0.3, amp: 0.6, edge: 0.4, gran: 0.1 });
      for (let i = 0; i < 70; i++) { const a = P.rand(0, 6.283), q = Math.sqrt(P.rand(0, 1)); const x = HX + Math.cos(a) * q * 22, y = HY - 2 + Math.sin(a) * q * 12; P.base(El(x, y, 1.9, 1.6, 8), i % 3 ? '#fcfdfd' : '#e8eef0', 0.3); P.ink(El(x, y, 1.9, 1.6, 8), { c: '#9aa8b0', w: 0.35, closed: true, a: 0.6 }); }
      P.wash(El(HX, HY - 4, 30, 16, 16), '#ffffff', { a: 0.4, mode: 'screen', amp: 1, edge: 0, gran: 0 }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 병 입에서 손바닥으로 떨어지는 알갱이 줄기
      const [mx, my] = mouth, tx = HX - 2, ty = HY - 12;
      for (let i = 0; i < 26; i++) {
        const u = ((t * 1.1 + i * 0.077) % 1), x = mx + (tx - mx) * u + Math.sin(i * 7.1) * (2 + u * 5), y = my + (ty - my) * (u * u * 0.6 + u * 0.4) + Math.cos(i * 3.3) * 1.5;
        fg.globalAlpha = 0.95; fg.fillStyle = i % 4 ? '#ffffff' : '#e6eef2'; fg.beginPath(); fg.ellipse(x, y, 1.9, 1.5, 0, 0, 6.28); fg.fill();
        fg.globalAlpha = 0.6; fg.strokeStyle = '#8a98a4'; fg.lineWidth = 0.35; fg.stroke();
      }
      // 튀어 오르는 알갱이 몇
      for (let i = 0; i < 6; i++) { const u = ((t * 1.4 + i * 0.17) % 1), x = HX - 18 + i * 8 + Math.sin(i) * 4, y = HY - 10 - Math.sin(u * Math.PI) * (6 + i * 1.5); fg.globalAlpha = 1 - u; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x, y, 1.4, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
      // 병에 비친 햇빛이 반짝, 현수막이 바람에 흔들림(밝기), 크레인 고리가 흔들린다
      { const a = 0.25 + 0.25 * Math.max(0, Math.sin(t * 1.7)); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(...bp(24, -10), 6, 3, -ang, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      { const a = 0.06 + 0.06 * Math.sin(t * 2.6); fg.globalAlpha = a; fg.fillStyle = '#2a2a3a'; fg.fillRect(232 + 56 + Math.sin(t * 2.6) * 20, 84, 24, 26); fg.globalAlpha = 1; }
      { const d = Math.sin(t * 0.9) * 3; fg.strokeStyle = '#5a5a6a'; fg.lineWidth = 0.7; fg.beginPath(); fg.moveTo(256, 42); fg.lineTo(256 + d, 70); fg.stroke(); fg.fillStyle = '#5a5a6a'; fg.fillRect(252 + d, 70, 8, 6); }
      // 흙먼지
      for (let i = 0; i < 6; i++) { const u = (t * 0.07 + i * 0.16) % 1; fg.globalAlpha = 0.2 * Math.sin(u * Math.PI); fg.fillStyle = '#e8d8b8'; fg.beginPath(); fg.arc(20 + i * 56 + u * 20, GY + 10 + i * 4 - u * 10, 3 + u * 5, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.bottlePellets = { w: 358, h: 240, setup: bottlePellets };
})(typeof globalThis !== 'undefined' ? globalThis : this);
