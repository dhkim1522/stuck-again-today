// 이벤트 한 컷: 정부 전산망 클라우드 수주 (전용 그림, cloud-deal). 수채화 펜 담채판, 358×240.
//   cloudMove: 밤의 관공서 문서고. 천장까지 닿는 회색 캐비닛의 서랍이 열렸고, 누런 서류철("대외비" 띠)이 줄지어 날아올라
//   오른쪽의 서버 랙(문에 구름 표시, 파란 불)으로 빨려 들어간다. 빈 캐비닛 앞에서 팔토시를 낀 공무원이 뒤통수를 긁는다 — "공무원 백만 명의 문서가 서버로 옮겨 온다".
// 읽혀야 하는 것: ① 날아가는 서류철의 줄 ② 구름 표시의 서버 랙 ③ 머리 긁는 공무원.
// 구도 (ART_RULES.md "물건 사건"): 서류철의 호가 화면을 가로지르고, 가장 밝은 곳은 구름 표시. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function cloudMove(canvases, dpr) {
    const W = 358, H = 240, seed = 851;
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

    // ── 문서고: 올리브빛 어두운 벽, 형광등 하나, 리놀륨 바닥 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.84, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4a5048'); g.addColorStop(0.66, '#6e7468'); g.addColorStop(0.68, '#8a8470'); g.addColorStop(1, '#5a5648'); return g; } });
    const FY = 162;
    line([[6, FY], [352, FY]], { w: 0.8, a: 0.5 });
    fill(R(140, 8, 70, 6), '#f4f2e4', { a: 0.6 }); P.wash(R(120, 6, 110, 40), '#fff8d8', { a: 0.2, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 형광등
    for (let k = 0; k < 6; k++) line([[6, FY + 12 + k * 13], [352, FY + 14 + k * 13]], { w: 0.5, a: 0.2, gap: 0.3, wob: 0.6 });

    // ── 왼쪽: 철제 캐비닛 세 줄, 서랍 몇 개 열림 ──
    function cabinet(x, open) {
      const w = 44, y0 = 22, h = FY - y0;
      fill(R(x, y0, w, h), '#8a9098', { a: 0.95 }); P.wash(R(x + w * 0.6, y0, w * 0.4, h), '#4a5058', { a: 0.4, amp: 0.5, edge: 0.1 }); line(R(x, y0, w, h), { w: 1, closed: true });
      for (let k = 0; k < 5; k++) {
        const dy = y0 + 4 + k * 27, dh = 24;
        if (open.indexOf(k) >= 0) { // 열린 서랍: 앞으로 당겨져 안의 서류철이 보인다
          fill([[x + 2, dy], [x + w - 2, dy], [x + w + 10, dy + dh + 6], [x + 14, dy + dh + 6]], '#5a6068', { a: 0.95 });
          for (let f = 0; f < 5; f++) { const fx = x + 6 + f * 7; P.base([[fx, dy + 2], [fx + 5, dy + 2], [fx + 11, dy + dh], [fx + 6, dy + dh]], f % 2 ? '#e8c878' : '#d8b460', 0.3); }
          line([[x + 2, dy], [x + w - 2, dy], [x + w + 10, dy + dh + 6], [x + 14, dy + dh + 6], [x + 2, dy]], { w: 0.9 });
          P.base(R(x + w / 2 + 2, dy + dh + 1, 10, 3), '#c8ccd0', 0.2);
        } else {
          line(R(x + 2, dy, w - 4, dh), { w: 0.7, closed: true, a: 0.7 }); P.base(R(x + w / 2 - 6, dy + dh / 2 - 1.5, 12, 3), '#c8ccd0', 0.2);
          P.base(R(x + 6, dy + 4, 14, 8), '#f4f2e4', 0.2);
        }
      }
    }
    cabinet(10, [1, 3]); cabinet(58, [0, 2]); cabinet(106, [2]);
    P.text('문서고', 32, 18, NOTO(700, 7), '#d8d8c8', { mode: 'source-over', a: 0.8, align: 'center' });

    // ── 오른쪽: 서버 랙 (문에 구름 표시) ──
    const rx = 262, ry = 24, rw = 76, rh = FY - ry + 10;
    P.wash(R(rx - 14, ry - 10, rw + 28, rh + 20), '#7ab8ff', { a: 0.25, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    fill(R(rx, ry, rw, rh), '#1c1e2e', { a: 0.97 }); line(R(rx, ry, rw, rh), { w: 1.2, closed: true });
    for (let k = 0; k < 9; k++) { const y = ry + 10 + k * 14; line([[rx + 6, y], [rx + rw - 6, y]], { w: 0.5, c: '#4a4e6a', a: 0.6, gap: 0 }); for (let d = 0; d < 4; d++) P.base(R(rx + 10 + d * 6, y + 3, 3, 2), '#1a3a5a', 0.1); }
    // 문 위쪽의 투입구 (서류철이 들어가는 자리)와 구름 표시
    fill(R(rx + 12, ry + 6, rw - 24, 8), '#06070f', { a: 1 }); line(R(rx + 12, ry + 6, rw - 24, 8), { w: 0.8, closed: true, c: '#6a7aa0' });
    { const cx = rx + rw / 2, cy = ry + 60;
      P.wash(El(cx, cy, 34, 24, 20), '#9ad0ff', { a: 0.45, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      const cl = [[cx - 18, cy + 6, 11], [cx - 6, cy - 4, 14], [cx + 10, cy - 1, 12], [cx + 20, cy + 7, 9]];
      for (const [x, y, r] of cl) P.base(El(x, y, r, r, 20), '#eaf4ff', 0.6);
      P.base(R(cx - 29, cy + 2, 58, 13), '#eaf4ff', 0.5);
      P.ink(smooth([[cx - 29, cy + 14], [cx - 30, cy + 4], [cx - 22, cy - 4], [cx - 12, cy - 6], [cx - 6, cy - 17], [cx + 6, cy - 14], [cx + 12, cy - 10], [cx + 22, cy - 2], [cx + 29, cy + 6], [cx + 28, cy + 14]], false, 5), { c: '#3f78c8', w: 1.4, gap: 0, a: 0.9 });
      line([[cx - 29, cy + 14], [cx + 28, cy + 14]], { c: '#3f78c8', w: 1.4, gap: 0 });
      P.text('공공 클라우드', cx, ry + 96, NOTO(700, 6.5), '#9ad0ff', { mode: 'source-over', a: 0.95, align: 'center' });
      P.text('문서 1,000,000건', cx, ry + 106, NOTO(500, 5), '#9ad0ff', { mode: 'source-over', a: 0.8, align: 'center' }); }
    // 바닥에 떨어진 파란 빛
    P.wash([[rx - 10, FY + 8], [rx + rw + 10, FY + 8], [rx + rw + 40, 236], [rx - 50, 236]], '#7ab8ff', { a: 0.14, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    // ── 서류철 (정지 그림 셋: 서랍에서 막 떠오른 것들). 움직이는 것은 frame ──
    const ARC = (u) => [150 + (rx + rw / 2 - 150) * u, 110 - Math.sin(u * Math.PI) * 78 + (ry + 10 - 110) * u];   // 서랍(150,110) → 투입구
    function folder(x, y, r, s) {
      const q = (ux, uy) => [x + ux * Math.cos(r) - uy * Math.sin(r), y + ux * Math.sin(r) + uy * Math.cos(r)];
      const f = [q(-13 * s, -9 * s), q(13 * s, -9 * s), q(13 * s, 9 * s), q(-13 * s, 9 * s)];
      P.base(f, '#e8c878', 0.4); P.wash(f, '#c8a050', { a: 0.35, amp: 0.4, edge: 0.3 }); line(f, { w: 0.9, closed: true });
      P.base([q(-13 * s, -9 * s), q(-4 * s, -9 * s), q(-2 * s, -12 * s), q(-13 * s, -12 * s)], '#e8c878', 0.2); line([q(-13 * s, -12 * s), q(-2 * s, -12 * s), q(-4 * s, -9 * s)], { w: 0.7 });
      P.base([q(-11 * s, -2 * s), q(11 * s, -2 * s), q(11 * s, 2 * s), q(-11 * s, 2 * s)], '#c8303c', 0.15);
      P.text('대외비', ...q(0, 1.5 * s), NOTO(700, 5 * s), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' });
    }
    folder(...ARC(0.05), -0.5, 1); folder(...ARC(0.14), -0.7, 1); folder(...ARC(0.24), -0.9, 0.95);
    // 서랍에서 쏟아져 나오는 종이 몇 장
    for (let k = 0; k < 5; k++) { const x = 128 + k * 6, y = 118 - k * 3; P.base([[x, y], [x + 9, y - 3], [x + 11, y + 6], [x + 2, y + 9]], '#fbf8ea', 0.2); line([[x, y], [x + 9, y - 3], [x + 11, y + 6], [x + 2, y + 9]], { w: 0.5, closed: true, a: 0.6 }); }

    // ── 공무원: 뒷모습, 하늘색 셔츠와 팔토시, 뒤통수를 긁는다. 옆에 손수레와 "문서" 상자 ──
    const cx = 196;
    { const body = smooth([[cx - 30, 240], [cx - 30, 176], [cx - 22, 150], [cx - 8, 142], [cx + 8, 142], [cx + 22, 150], [cx + 30, 176], [cx + 30, 240]], false, 4);
      fill(body, '#8ab8d8', { a: 0.95 }); P.wash(smooth([[cx + 6, 144], [cx + 22, 150], [cx + 30, 176], [cx + 30, 240], [cx + 8, 240]], true, 3), '#4a7a9a', { a: 0.4, amp: 0.6, edge: 0.2 }); line(body, { w: 1.1 });
      P.base(R(cx - 10, 142, 20, 8), '#dfe8f0', 0.3);   // 깃
      const neck = R(cx - 6, 128, 12, 16); P.base(neck, '#e8bc9a', 0.4); P.wash(neck, '#c89070', { a: 0.4, amp: 0.5, edge: 0 });
      const head = smooth([[cx - 15, 118], [cx - 14, 102], [cx - 6, 94], [cx + 6, 94], [cx + 14, 102], [cx + 15, 118], [cx + 8, 130], [cx - 8, 130]], true, 4);
      fill(head, '#2a2228', { a: 0.97 }); line(head, { w: 1, closed: true });
      P.wash(El(cx + 4, 104, 6, 3, 8), '#6a6070', { a: 0.5, amp: 0.3, edge: 0 });   // 정수리의 빛
      // 왼팔: 허리에, 오른팔: 올라가 뒤통수를 긁는다 (팔토시)
      P.ink(smooth([[cx - 26, 160], [cx - 42, 180], [cx - 30, 196]], false, 5), { c: '#8ab8d8', w: 11, gap: 0, a: 1 }); P.ink(smooth([[cx - 26, 160], [cx - 42, 180], [cx - 30, 196]], false, 5), { c: INK, w: 0.8, gap: 0.1, a: 0.5 });
      P.ink([[cx - 36, 170], [cx - 30, 196]], { c: '#2a2a44', w: 11, gap: 0, a: 1 });   // 팔토시
      P.ink(smooth([[cx + 26, 158], [cx + 46, 136], [cx + 22, 104]], false, 5), { c: '#8ab8d8', w: 11, gap: 0, a: 1 }); P.ink(smooth([[cx + 26, 158], [cx + 46, 136], [cx + 22, 104]], false, 5), { c: INK, w: 0.8, gap: 0.1, a: 0.5 });
      P.ink([[cx + 44, 140], [cx + 30, 114]], { c: '#2a2a44', w: 11, gap: 0, a: 1 });
      const hand = smooth([[cx + 10, 96], [cx + 24, 92], [cx + 32, 104], [cx + 24, 114], [cx + 12, 110]], true, 3); P.base(hand, '#e8bc9a', 0.4); P.wash(hand, '#c89070', { a: 0.35, amp: 0.4 }); line(hand, { w: 0.9, closed: true });
      for (let k = 0; k < 3; k++) line([[cx + 14 + k * 5, 97], [cx + 10 + k * 5, 106]], { w: 0.5, a: 0.5 });
      // 왼손 옆의 손수레와 상자 "문서"
      const kx = 150, ky = 236;
      line([[kx - 22, ky], [kx - 6, 170]], { w: 2, c: '#3a3a44', gap: 0 }); line([[kx - 22, ky], [kx + 8, ky - 2]], { w: 2, c: '#3a3a44', gap: 0 }); fill(El(kx - 22, ky, 6, 6, 12), '#1e1e26', { a: 0.95 });
      for (let b = 0; b < 2; b++) { const bx = kx - 20, by = ky - 30 - b * 28, bw = 30, bh = 26; fill(R(bx, by, bw, bh), '#e4b678', { a: 0.9 }); line(R(bx, by, bw, bh), { w: 0.8, closed: true }); P.text('문서', bx + bw / 2, by + 16, NOTO(700, 7), INK, { a: 0.9, align: 'center' }); } }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 날아가는 서류철 넷 (호를 따라)
      for (let i = 0; i < 4; i++) {
        const u = 0.3 + ((t * 0.16 + i * 0.25) % 1) * 0.7, [x, y] = ARC(u), s = 1 - u * 0.4, r = -0.9 + u * 1.2;
        fg.save(); fg.translate(x, y); fg.rotate(r); fg.globalAlpha = u > 0.94 ? (1 - u) / 0.06 : 1;
        fg.fillStyle = '#e8c878'; fg.fillRect(-13 * s, -9 * s, 26 * s, 18 * s); fg.strokeStyle = INK; fg.lineWidth = 0.8; fg.strokeRect(-13 * s, -9 * s, 26 * s, 18 * s);
        fg.fillRect(-13 * s, -12 * s, 10 * s, 3 * s); fg.fillStyle = '#c8303c'; fg.fillRect(-11 * s, -2 * s, 22 * s, 4 * s);
        fg.fillStyle = '#ffffff'; fg.font = NOTO(700, 5 * s); fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.fillText('대외비', 0, 0.2);
        fg.restore();
        // 뒤에 남는 종잇조각
        fg.globalAlpha = 0.5; fg.fillStyle = '#fbf8ea'; fg.fillRect(x - 10 - u * 6, y + 6 + Math.sin(t * 3 + i) * 2, 2, 1.4); fg.globalAlpha = 1;
      }
      // 구름 표시의 숨, 랙의 파란 불
      { const a = 0.08 + 0.08 * Math.sin(t * 1.8); fg.globalAlpha = a; fg.fillStyle = '#9ad0ff'; fg.beginPath(); fg.ellipse(rx + rw / 2, ry + 60, 36, 26, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      for (let k = 0; k < 9; k++) for (let d = 0; d < 4; d++) { const on = Math.floor(t * (3 + d) + k * 1.7) % 3 === 0; fg.fillStyle = on ? '#5ab0ff' : '#1a3a5a'; fg.fillRect(rx + 10 + d * 6, ry + 13 + k * 14, 3, 2); }
      // 투입구가 빨아들이는 빛
      { const a = 0.3 + 0.2 * Math.sin(t * 5); fg.globalAlpha = a; fg.fillStyle = '#9ad0ff'; fg.fillRect(rx + 12, ry + 6, rw - 24, 8); fg.globalAlpha = 1; }
      // 긁는 손이 움직인다, 형광등 깜빡임
      { const d = Math.sin(t * 6) * 1.2; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(cx + 22, 103 + d, 10, 8, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      if ((t % 7) > 6.85 && Math.floor(t * 30) & 1) { fg.globalAlpha = 0.1; fg.fillStyle = '#000000'; fg.fillRect(0, 0, W, H); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.cloudMove = { w: 358, h: 240, setup: cloudMove };
})(typeof globalThis !== 'undefined' ? globalThis : this);
