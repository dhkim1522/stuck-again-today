// 이벤트 한 컷: 유세장 (대선 테마주의 소문 단계). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 유세 트럭 위에서 손을 흔드는 후보와 몰려든 사람들. 군중이 든 현수막에는 "달빛고 총동문회", 앞사람의 폰에는 회사와 상관없는 종목이 치솟는다.
// 구도 (ART_RULES.md "큰 사건"): 트럭과 현수막을 크게, 사람은 뒷모습과 풍선으로. 가장 밝은 곳은 트럭 위의 후보. 앞 오른쪽에 치켜든 폰이 이야기(테마주)를 잇는다.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2c2a44';

  function rallyCrowd(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 421);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 422);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 맑은 낮: 하늘과 건물. 가장자리는 칠하지 않은 종이 ──
    const sky = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 150], [10, 150], [4, 120]], true, 8);
    P.wash(sky, null, { a: 0.7, amp: 3, seg: 9, blooms: 3, gran: 0.2, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 150); g.addColorStop(0, '#6aa4e0'); g.addColorStop(1, '#d8e8f4'); return g; } });
    // 건물 줄 (멀리, 옅게)
    for (const [x, w, h, c] of [[6, 70, 80, '#b8b4cc'], [78, 50, 100, '#c4c0d4'], [230, 60, 90, '#b8b4cc'], [292, 62, 110, '#c8c4d8']]) {
      P.wash(R(x, 150 - h, w, h), c, { a: 0.55, amp: 1 }); line([[x, 150 - h], [x + w, 150 - h], [x + w, 150]], { w: 0.7, a: 0.6 });
      for (let yy = 150 - h + 10; yy < 140; yy += 14) for (let xx = x + 8; xx < x + w - 8; xx += 14) P.wash(R(xx, yy, 7, 8), '#8a90b8', { a: 0.4, amp: 0.3 });
    }

    // ── 유세 트럭: 뒤판의 큰 현수막, 그 앞의 후보 ──
    const tx = 64, ty = 112, tw = 170;                                         // 짐칸 바닥의 왼쪽 위
    fill(R(tx, ty, tw, 22), '#3a5aa8', { a: 0.9 }); line([[tx, ty], [tx + tw, ty], [tx + tw, ty + 22], [tx, ty + 22], [tx, ty]], { w: 1 });
    P.text('기호 7', tx + 10, ty + 16, '700 13px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.95 });
    P.text('달빛을 바꾸겠습니다', tx + 62, ty + 15, '700 9px "Noto Sans KR", sans-serif', '#ffe070', { mode: 'source-over', a: 0.95 });
    // 운전석 (왼쪽)
    const cab = smooth([[tx - 46, ty + 22], [tx - 46, ty - 4], [tx - 36, ty - 20], [tx - 4, ty - 20], [tx, ty + 22]], true, 2);
    fill(cab, '#4a6ab8', { a: 0.9 }); P.base(R(tx - 38, ty - 16, 28, 18), '#c8e4f8', 0.3); P.inkRect(tx - 38, ty - 16, 28, 18, { w: 0.7 }); line(cab, { w: 1, closed: true });
    for (const wx of [tx - 30, tx + 40, tx + 150]) { P.base(El(wx, ty + 24, 9, 9, 16), '#2a2a3c', 0.4); P.base(El(wx, ty + 24, 4, 4, 12), '#b8bcc8', 0.3); P.ink(El(wx, ty + 24, 9, 9, 16), { w: 0.9, closed: true }); }
    // 뒤판 현수막
    const bn = R(tx + 2, 38, tw - 4, 72);
    P.wash(R(tx + 6, 42, tw - 4, 72), '#2a2a4c', { a: 0.25, amp: 1, edge: 0.1 });
    P.base(bn, '#f6f2e6', 0.6); P.wash(R(tx + 2, 38, tw - 4, 14), '#d8403c', { a: 0.9, amp: 0.5 }); P.inkRect(tx + 2, 38, tw - 4, 72, { w: 1 });
    P.text('새 시대, 새 달빛', tx + 10, 49, '700 10px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.95 });
    P.text('기호', tx + 112, 90, '700 16px "Noto Sans KR", sans-serif', '#2a3a8c', { a: 0.95 });
    P.text('7', tx + 146, 96, '700 34px "Noto Sans KR", sans-serif', '#d8403c', { a: 0.95 });
    // 기둥
    for (const px of [tx + 2, tx + tw - 2]) line([[px, 38], [px, ty]], { w: 1.4 });
    // 후보: 두 팔을 번쩍 든 사람 (오른팔은 frame에서 흔든다)
    const cx = tx + 56, feet = ty;
    const suit = smooth([[cx - 16, feet], [cx - 15, feet - 30], [cx - 10, feet - 40], [cx, feet - 43], [cx + 10, feet - 40], [cx + 15, feet - 30], [cx + 16, feet]], false, 5);
    P.base(suit, '#2a2c48', 0.5); P.wash(suit, '#15162e', { a: 0.4, amp: 0.6 }); line(suit, { w: 1 });
    P.base([[cx - 4, feet - 40], [cx + 4, feet - 40], [cx, feet - 24]], '#f6f6fa', 0.3);
    const sash = [[cx - 12, feet - 38], [cx + 12, feet - 10], [cx + 16, feet - 16], [cx - 6, feet - 42]];
    P.base(sash, '#d8403c', 0.4); line(sash.concat([sash[0]]), { w: 0.7 }); P.text('7', cx - 3, feet - 22, '700 8px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.95 });
    const head = El(cx, feet - 52, 8.5, 9.5, 20);
    P.base(head, '#f6d2b0', 0.4); P.wash([[cx + 3, feet - 60], [cx + 9, feet - 54], [cx + 8, feet - 46], [cx + 3, feet - 44]], '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(head, { w: 0.9, closed: true });
    const hair = smooth([[cx - 9, feet - 54], [cx - 7, feet - 61], [cx, feet - 63], [cx + 7, feet - 61], [cx + 9, feet - 54], [cx + 4, feet - 57], [cx - 4, feet - 57]], true, 4);
    P.base(hair, '#2a2230', 0.4); P.ink(hair, { w: 0.7, closed: true });
    P.ink(smooth([[cx - 4, feet - 50], [cx - 1, feet - 47], [cx + 4, feet - 50]], false, 4), { c: '#b02f45', w: 1, gap: 0 });                 // 웃는 입
    P.dab(cx - 3, feet - 52, 0.9, 1.2, INK, 1); P.dab(cx + 3, feet - 52, 0.9, 1.2, INK, 1);
    // 왼팔 (멈춤): 번쩍
    P.ink(smooth([[cx - 14, feet - 34], [cx - 24, feet - 48], [cx - 26, feet - 66]], false, 6), { c: '#2a2c48', w: 6, gap: 0, a: 1, wob: 0.3 });
    P.base(El(cx - 26, feet - 69, 3.6, 3.6, 12), '#f6d2b0', 0.3); P.ink(El(cx - 26, feet - 69, 3.6, 3.6, 12), { w: 0.6, closed: true });
    // 마이크 스탠드
    line([[cx + 24, feet], [cx + 24, feet - 34]], { w: 1.2 }); P.base(El(cx + 24, feet - 37, 3, 4.5, 12), '#55587a', 0.3); P.ink(El(cx + 24, feet - 37, 3, 4.5, 12), { w: 0.7, closed: true });

    // ── 군중: 뒷머리, 풍선, 피켓. 앞으로 올수록 크게 ──
    const balloons = [];
    function headBack(x, y, r, hair, coat) {
      const sh = smooth([[x - r * 2.1, y + r * 4], [x - r * 1.8, y + r * 1.8], [x - r, y + r * 1.1], [x + r, y + r * 1.1], [x + r * 1.8, y + r * 1.8], [x + r * 2.1, y + r * 4]], false, 5);
      P.base(sh, coat, 0.6); P.wash(sh, '#2a2a4c', { a: 0.25, amp: 0.5 }); line(sh, { w: 0.7, a: 0.8 });
      P.base(El(x, y, r, r * 1.12, 18), hair, 0.5); P.ink(El(x, y, r, r * 1.12, 18), { w: 0.7, closed: true, a: 0.8 });
    }
    const hairs = ['#2a2230', '#4a3024', '#1c1a2c', '#6a4a3a', '#8a8a96', '#3a2630'], coats = ['#8a5a7a', '#5a6a4a', '#4a5a8a', '#a8683a', '#6a8aa8', '#c8b088', '#3a3448'];
    const rows = [[146, 7, 24, 0], [162, 9, 30, 11], [184, 12, 40, 5], [214, 16, 54, 20]];
    rows.forEach(([y, r, step, off], ri) => {
      for (let x = off; x < 380; x += step) {
        const k = Math.floor(x / 7 + ri * 3);
        if (ri === 3 && x > 230) continue;                                                      // 앞줄 오른쪽은 폰을 든 사람 자리
        headBack(x + (k % 3) * 2, y + (k % 2) * 3, r, hairs[k % hairs.length], coats[(k + ri) % coats.length]);
        if (ri < 2 && k % 3 === 0 && (x < 104 || x > 228)) balloons.push([x + 6, y - 22 - (k % 4) * 6, k % 2 ? '#d8403c' : '#3a5aa8']);
      }
    });
    // 동문회 현수막: 군중이 양쪽에서 든다
    const bx0 = 28, bx1 = 214, by = 166;
    const cloth = smooth([[bx0, by], [bx0 + 60, by + 3], [bx1 - 60, by + 2], [bx1, by - 1], [bx1, by + 22], [bx1 - 60, by + 24], [bx0 + 60, by + 25], [bx0, by + 22]], true, 4);
    P.base(cloth, '#fff8dc', 0.6); P.wash(cloth, '#f0d070', { a: 0.5, amp: 0.8 }); P.ink(cloth, { w: 1, closed: true });
    P.text('달빛고 총동문회', (bx0 + bx1) / 2, by + 17, '700 13px "Noto Sans KR", sans-serif', '#2a3a8c', { a: 0.95, align: 'center' });
    for (const px of [bx0, bx1]) { line([[px, by - 8], [px, by + 46]], { w: 1.6 }); }
    // 피켓
    for (const [px, py, txt] of [[262, 150, '7번'], [330, 158, '기호7']]) { line([[px, py + 24], [px, py]], { w: 1.2 }); P.base(R(px - 14, py - 14, 28, 15), '#fbf8ee', 0.4); P.inkRect(px - 14, py - 14, 28, 15, { w: 0.8 }); P.text(txt, px, py - 3, '700 9px "Noto Sans KR", sans-serif', '#d8403c', { a: 0.95, align: 'center' }); }

    // ── 앞 오른쪽: 치켜든 폰. 회사와 상관없는 종목이 치솟는다 ──
    const phx = 300, phy = 100;
    P.wash(El(phx, phy + 36, 40, 50, 24), '#ffe8a0', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    const arm = smooth([[phx + 36, 244], [phx + 30, 200], [phx + 24, 170], [phx + 22, 150], [phx + 18, 142]], false, 6);
    P.ink(arm, { c: '#5a6a4a', w: 16, gap: 0, a: 1, wob: 0.3 }); P.ink(arm, { c: INK, w: 0.8, a: 0.4 });
    const hand = smooth([[phx + 6, 142], [phx + 28, 140], [phx + 32, 156], [phx + 16, 162], [phx + 4, 156]], true, 4);
    P.base(hand, '#f6d2b0', 0.4); P.wash(smooth([[phx + 20, 150], [phx + 32, 156], [phx + 16, 162], [phx + 8, 158]], true, 3), '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(hand, { w: 0.9, closed: true });
    const phone = smooth([[phx - 20, phy], [phx + 20, phy], [phx + 22, phy + 2], [phx + 22, phy + 72], [phx + 20, phy + 74], [phx - 20, phy + 74], [phx - 22, phy + 72], [phx - 22, phy + 2]], true, 2);
    P.base(phone, '#1c1e34', 0.5);
    const sx = phx - 19, sy = phy + 3, sw = 38, sh = 60;
    P.base(R(sx, sy, sw, sh), '#fbf8f1', 0.3);
    P.text('달빛고무', sx + 3, sy + 9, '700 7px "Noto Sans KR", sans-serif', INK, { a: 0.95 });
    P.text('+29.9%', sx + 3, sy + 20, '700 9px "Noto Sans KR", sans-serif', '#d8403c', { a: 0.98 });
    P.text('거래량 ×50', sx + 3, sy + 56, '700 6.5px "Noto Sans KR", sans-serif', '#5a6a90', { a: 0.95 });
    P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 0.8 }); P.ink(phone, { c: '#05061a', w: 1.3, closed: true });
    // 그 사람의 뒷머리 (폰 아래, 오른쪽 아래 구석)
    headBack(phx + 20, 206, 22, '#2a2230', '#5a6a4a');

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 41);
    const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round';
      // 후보의 오른팔이 흔들린다
      const sw0 = Math.sin(t * 5) * 0.5;
      fg.strokeStyle = '#2a2c48'; fg.lineWidth = 6; fg.beginPath(); fg.moveTo(cx + 14, feet - 34); fg.quadraticCurveTo(cx + 26 + sw0 * 6, feet - 50, cx + 22 + sw0 * 14, feet - 66); fg.stroke();
      fg.fillStyle = '#f6d2b0'; fg.beginPath(); fg.arc(cx + 22 + sw0 * 15, feet - 69, 3.8, 0, 7); fg.fill(); fg.strokeStyle = INK; fg.lineWidth = 0.7; fg.stroke();
      // 풍선이 까딱인다
      balloons.forEach(([x, y, c], i) => {
        const dx = Math.sin(t * 1.4 + i) * 2, dy = Math.cos(t * 1.1 + i * 2) * 1.5;
        fg.strokeStyle = INK; fg.lineWidth = 0.6; fg.beginPath(); fg.moveTo(x, y + 22); fg.lineTo(x + dx, y + dy + 8); fg.stroke();
        fg.fillStyle = c; fg.beginPath(); fg.ellipse(x + dx, y + dy, 6, 7.5, 0, 0, 7); fg.fill();
        fg.fillStyle = 'rgba(255,255,255,0.6)'; fg.beginPath(); fg.ellipse(x + dx - 2, y + dy - 3, 1.6, 2.4, 0, 0, 7); fg.fill();
      });
      // 색종이
      for (let k = 0; k < 40; k++) {
        const u = (t * (0.08 + rnd(k) * 0.08) + rnd(k + 50)) % 1, x = 8 + rnd(k + 100) * 342 + Math.sin(t * 2 + k) * 6, y = 10 + u * 220;
        fg.fillStyle = ['#d8403c', '#3a5aa8', '#ffe070', '#ffffff'][k % 4]; fg.globalAlpha = 0.9;
        fg.save(); fg.translate(x, y); fg.rotate(t * 3 + k); fg.fillRect(-2.5, -1.2, 5, 2.4); fg.restore();
      }
      fg.globalAlpha = 1;
      // 폰의 차트가 계속 오른다
      fg.strokeStyle = '#d8403c'; fg.lineWidth = 1.4; fg.beginPath();
      for (let k = 0; k <= 12; k++) { const u = k / 12, yy = sy + 46 - u * u * 20 - Math.sin(k * 2.3 + Math.floor(t * 2)) * 1.5; if (k === 0) fg.moveTo(sx + 3 + u * 32, yy); else fg.lineTo(sx + 3 + u * 32, yy); }
      fg.stroke();
      if (Math.floor(t * 3) & 1) { fg.fillStyle = '#d8403c'; fg.beginPath(); fg.arc(sx + 35, sy + 26, 1.8, 0, 7); fg.fill(); }
      // 현수막이 바람에 살랑인다 (살짝 밝은 띠가 지나간다)
      fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; const wx = bx0 + ((t * 40) % (bx1 - bx0)); fg.fillRect(wx, by, 16, 24); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.rallyCrowd = { w: 358, h: 240, setup: rallyCrowd };
})(typeof globalThis !== 'undefined' ? globalThis : this);
