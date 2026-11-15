// 이벤트 한 컷: 원금 보장 상품 손실 (전용 그림, mis-selling). 수채화 펜 담채판, 358×240.
//   bankProtest: 흐린 아침, 은행 본사 유리 로비 앞. "은행이 안전하다고 했다"는 고객들이 모였다. 흰머리 뒷모습들 위로 손글씨 피켓이 올라왔다.
//   회전문은 잠겼고, 유리 안에서 정장 둘이 블라인드 틈으로 내다본다. 왼쪽 가장자리에 기자의 카메라.
// 읽혀야 하는 것: ① 피켓의 글("원금 보장이라더니", "내 퇴직금 돌려줘") ② 흰머리·모자의 뒷모습 무리 ③ 닫힌 회전문과 그 안의 정장.
// 구도 (ART_RULES.md "큰 사건"·"멀리서 그릴 때"): 주인공 덩어리는 피켓 둘(화면 높이 절반). 가장 밝은 곳은 피켓 종이. 은행 이름 자리는 빈 판. 배상 명령 단계도 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function bankProtest(canvases, dpr) {
    const W = 358, H = 240, seed = 733;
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

    // ── 흐린 하늘과 유리 빌딩 ──
    const blob = smooth([[8, 10], [120, 5], [240, 9], [346, 5], [353, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.75, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9aa2b8'); g.addColorStop(0.5, '#c2c6d2'); g.addColorStop(1, '#6a6a78'); return g; } });
    // 빌딩: 위로 올라가는 유리 격자 (왼쪽은 하늘이 비친다)
    const BX = 92, BW = 250;
    P.base(R(BX, 6, BW, 150), '#6a7a9a', 0.5); P.wash(R(BX, 6, BW, 150), '#4a5a80', { a: 0.6, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(BX, 0, BX + BW, 0); g.addColorStop(0, '#8a98b4'); g.addColorStop(0.5, '#4a5a80'); g.addColorStop(1, '#3a4668'); return g; } });
    for (let y = 14; y < 150; y += 14) line([[BX, y], [BX + BW, y]], { c: '#2a3250', w: 0.8, a: 0.45, gap: 0.08 });
    for (let x = BX + 24; x < BX + BW; x += 24) line([[x, 6], [x, 150]], { c: '#2a3250', w: 0.7, a: 0.35, gap: 0.1 });
    P.wash([[BX + 30, 6], [BX + 60, 6], [BX + 10, 150], [BX - 10, 150]], '#ffffff', { a: 0.18, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 비낀 하늘빛
    // 건물 옆 (왼쪽): 낮은 보도수와 가로등
    line([[40, 40], [40, 150]], { w: 1.4, c: '#3a3a4a' }); P.base(R(36, 36, 10, 6), '#d8d8e0', 0.3); line(R(36, 36, 10, 6), { w: 0.8, closed: true });
    P.foliage(30, 92, 30, 24, { greens: ['#8aa070', '#5a7a52', '#3a5a40', '#2a4030'], n: 28, inkC: '#3a4a3a' }); line([[30, 112], [28, 150]], { w: 1.6, c: '#3a2a20' });
    // ── 로비: 회전문과 유리, 간판 빈 판, 안의 정장 둘과 블라인드 ──
    const LY = 96, LH = 72, DX = 196;
    P.base(R(BX, LY, BW, LH), '#1e2440', 0.4); P.wash(R(BX, LY, BW, LH), '#2a3258', { a: 0.5, amp: 1, gran: 0.05 });
    P.wash(R(BX + 6, LY + 4, BW - 12, 22), '#fff4d8', { a: 0.4, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });   // 천장 등 빛
    P.base(R(DX - 40, LY - 24, 112, 18), '#eef0f6', 0.3); line(R(DX - 40, LY - 24, 112, 18), { w: 1, closed: true });   // 간판: 글자 자리는 빈 판
    P.wash(R(DX - 30, LY - 19, 92, 8), '#c8ccd8', { a: 0.4, amp: 0.6, edge: 0 });
    for (const [x, c] of [[BX + 30, '#3a4060'], [BX + 70, '#4a3a50'], [DX + 84, '#3a4060']]) {   // 안의 사람 셋 (팔짱, 정장, 실루엣)
      const b = smooth([[x - 12, LY + LH], [x - 11, LY + 34], [x - 6, LY + 26], [x + 6, LY + 26], [x + 11, LY + 34], [x + 12, LY + LH]], false, 3);
      fill(b, c, { a: 0.9 }); P.wash(El(x, LY + 20, 6, 7, 14), '#2a2436', { a: 0.85, amp: 0.5 });
      line([[x - 9, LY + 42], [x + 9, LY + 44]], { w: 1.2, a: 0.7 });
    }
    for (let y = LY + 2; y < LY + 40; y += 4) line([[BX + 4, y], [DX - 36, y]], { c: '#c8ccd8', w: 1.1, a: 0.55, gap: 0.05 });   // 왼쪽 유리의 블라인드 (반쯤 내림)
    for (let y = LY + 2; y < LY + 30; y += 4) line([[DX + 66, y], [BX + BW - 4, y]], { c: '#c8ccd8', w: 1.1, a: 0.55, gap: 0.05 });
    // 회전문
    const door = R(DX - 28, LY + 6, 60, LH - 6); P.base(door, '#2e3a60', 0.3); P.wash(door, '#1c2444', { a: 0.5, amp: 0.8, gran: 0.04 }); line(door, { w: 1.6, closed: true, c: '#141830', gap: 0 });
    line([[DX + 2, LY + 6], [DX + 2, LY + LH]], { w: 1.4, c: '#141830', gap: 0 }); line([[DX - 24, LY + 20], [DX + 28, LY + 20]], { w: 1.2, c: '#141830', gap: 0 });
    line(El(DX + 2, LY + LH - 4, 26, 5, 20), { w: 1, c: '#141830', closed: true, gap: 0 });
    P.base(R(DX - 12, LY + 28, 28, 14), '#f8f0d8', 0.2); line(R(DX - 12, LY + 28, 28, 14), { w: 0.8, closed: true });   // 문에 붙인 종이
    P.text('영업 중단', DX + 2, LY + 37, NOTO(700, 5.5), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    for (const x of [DX - 44, DX + 46]) { fill(R(x - 2, LY + LH - 30, 4, 30), '#2a2a3a', { a: 0.9 }); }   // 문 양옆의 안내 봉
    P.wash(R(BX, LY + LH - 4, BW, 4), '#8a8a94', { a: 0.4, amp: 0.5, edge: 0 });
    // 보도
    P.wash(R(4, LY + LH, 350, 72), '#6a6878', { a: 0.5, amp: 1, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, LY + LH, 0, H); g.addColorStop(0, '#8a8898'); g.addColorStop(1, '#4a4858'); return g; } });

    // ── 무리: 흰머리·모자의 뒷모습 (앞으로 올수록 크다) ──
    const COAT = ['#3a3a4a', '#5a4a40', '#2e3a4a', '#6a5a5a', '#4a4a5a', '#3a2e3a', '#505a68', '#6a6060'];
    const HAIR = ['#e8e8ec', '#c8c8d0', '#d8d4d0', '#a0a0a8'];
    const rows = [
      { y: 158, n: 9, s: 0.62, x0: 100, dx: 30 },
      { y: 176, n: 8, s: 0.8, x0: 70, dx: 40 },
      { y: 200, n: 6, s: 1, x0: 40, dx: 60 },
    ];
    const people = [];
    rows.forEach((row, ri) => { for (let i = 0; i < row.n; i++) people.push({ x: row.x0 + i * row.dx + ((i * 7 + ri * 3) % 5) * 3, y: row.y + ((i * 3 + ri) % 3) * 2, s: row.s, k: i + ri * 3 }); });
    for (const p of people) {
      const s = p.s, cx = p.x, cy = p.y;
      const body = smooth([[cx - 20 * s, cy + 46 * s], [cx - 20 * s, cy + 14 * s], [cx - 12 * s, cy + 2 * s], [cx + 12 * s, cy + 2 * s], [cx + 20 * s, cy + 14 * s], [cx + 20 * s, cy + 46 * s]], false, 3);
      fill(body, COAT[p.k % COAT.length], { a: 0.95 }); line(body, { w: 0.9 });
      const head = El(cx, cy - 8 * s, 11 * s, 12 * s, 18); P.base(head, '#e8c4a4', 0.4); P.wash(head, '#d4a888', { a: 0.4, amp: 0.6 });
      if (p.k % 4 === 1) { const cap = smooth([[cx - 12 * s, cy - 8 * s], [cx - 11 * s, cy - 16 * s], [cx, cy - 21 * s], [cx + 11 * s, cy - 16 * s], [cx + 12 * s, cy - 8 * s]], false, 3); fill(cap, p.k % 8 === 1 ? '#8a3a3a' : '#2a3a5a', { a: 0.95 }); line(cap, { w: 0.9 }); line([[cx - 14 * s, cy - 7 * s], [cx + 14 * s, cy - 7 * s]], { w: 1.1 }); }
      else { const hair = smooth([[cx - 11 * s, cy - 6 * s], [cx - 11 * s, cy - 15 * s], [cx, cy - 21 * s], [cx + 11 * s, cy - 15 * s], [cx + 11 * s, cy - 6 * s], [cx, cy - 9 * s]], true, 3); fill(hair, HAIR[p.k % HAIR.length], { a: 0.9 }); line(hair, { w: 0.9, closed: true }); }
      line(head, { w: 0.9, closed: true });
      if (p.k % 5 === 2) { fill(El(cx + 14 * s, cy + 30 * s, 7 * s, 9 * s, 14), '#8a6a4a', { a: 0.9 }); line(El(cx + 14 * s, cy + 30 * s, 7 * s, 9 * s, 14), { w: 0.8, closed: true }); }   // 손가방
    }
    // 왼쪽 가장자리의 기자: 카메라 (플래시는 frame)
    { const cx = 22, cy = 196; const b = smooth([[cx - 18, H + 4], [cx - 16, cy + 10], [cx - 8, cy], [cx + 10, cy], [cx + 16, cy + 12], [cx + 18, H + 4]], false, 3); fill(b, '#2a2e3a', { a: 0.95 }); line(b, { w: 0.9 });
      fill(El(cx + 2, cy - 12, 11, 12, 16), '#4a3a30', { a: 0.95 }); fill(R(cx + 8, cy - 6, 20, 14), '#1c1c24', { a: 0.95 }); line(R(cx + 8, cy - 6, 20, 14), { w: 0.9, closed: true }); fill(El(cx + 30, cy + 1, 6, 6, 12), '#2a2a34', { a: 0.95 }); line(El(cx + 30, cy + 1, 6, 6, 12), { w: 0.8, closed: true }); }

    // ── 피켓: 앞줄 둘 크게, 뒤에 하나 더. 종이가 그림에서 가장 밝다 ──
    function picket(cx, cy, w, h, rot, lines, stickC) {
      P.ctx.save(); P.ctx.translate(cx, cy); P.ctx.rotate(rot); P.ctx.translate(-cx, -cy);
      fill(R(cx - 2, cy + h / 2, 4, 60), stickC || '#b89060', { a: 0.95 }); line(R(cx - 2, cy + h / 2, 4, 60), { w: 0.8, closed: true });
      P.wash(R(cx - w / 2 + 3, cy - h / 2 + 4, w, h), '#2a2436', { a: 0.3, amp: 1, edge: 0 });
      P.base(R(cx - w / 2, cy - h / 2, w, h), '#fffdf4', 0.6); P.wash(R(cx - w / 2, cy - h / 2, w, h), '#f4efe0', { a: 0.2, amp: 0.8, gran: 0.1 }); line(R(cx - w / 2, cy - h / 2, w, h), { w: 1.1, closed: true });
      lines.forEach(([s, size, c], i) => P.text(s, cx, cy - h / 2 + 8 + (i + 1) * (h - 8) / (lines.length + 1) + size * 0.35, GAEGU(700, size), c || '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' }));
      P.ctx.restore();
    }
    picket(232, 130, 72, 44, 0.06, [['은행 말', 11], ['믿었다', 11]]);
    picket(108, 108, 112, 58, -0.07, [['원금 보장', 20, '#c8242c'], ['이라더니', 17]]);
    picket(268, 90, 104, 54, 0.05, [['내 퇴직금', 17], ['돌려줘!', 19, '#c8242c']]);
    // 피켓 든 손 (앞줄 둘)
    for (const [hx, hy] of [[104, 190], [272, 170]]) { const hand = smooth([[hx - 9, hy + 8], [hx - 8, hy - 6], [hx, hy - 10], [hx + 8, hy - 6], [hx + 9, hy + 8]], true, 3); P.base(hand, '#e8c4a4', 0.4); P.wash(hand, '#d4a888', { a: 0.3, amp: 0.5 }); line(hand, { w: 0.9, closed: true }); line([[hx - 3, hy - 6], [hx - 3, hy + 4]], { w: 0.6, a: 0.5 }); line([[hx + 3, hy - 6], [hx + 3, hy + 4]], { w: 0.6, a: 0.5 }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 플래시 (6초마다 한 번, 왼쪽 기자 쪽에서)
      { const u = (t % 6) / 6; if (u < 0.05) { fg.globalAlpha = 0.5 * (1 - u / 0.05); fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, W, H); fg.globalAlpha = 1; } }
      // 피켓이 흔들린다 (앞줄 둘, 종이 위쪽의 흰 띠로 움직임을 암시)
      { const k = Math.sin(t * 2.6) * 3; fg.globalAlpha = 0.2; fg.fillStyle = '#ffffff'; fg.fillRect(52 + k, 80, 110, 3); fg.fillRect(216 - k, 64, 100, 3); fg.globalAlpha = 1; }
      // 구호: "!"가 떠올랐다 사라진다
      { const u = (t % 2.4) / 2.4; if (u < 0.5) { fg.globalAlpha = 0.9 * (1 - u * 2); fg.font = GAEGU(700, 16); fg.fillStyle = '#c8242c'; fg.textAlign = 'center'; fg.fillText('!!', 150 + (Math.floor(t / 2.4) % 2) * 60, 140 - u * 20); fg.globalAlpha = 1; } }
      // 번쩍 든 주먹 (뒷줄에서 올라왔다 내려간다)
      { const u = Math.max(0, Math.sin(t * 1.3)); const fx = 176, fy = 150 - u * 16; fg.fillStyle = '#d4a888'; fg.strokeStyle = INK; fg.lineWidth = 0.9; fg.beginPath(); fg.ellipse(fx, fy, 6, 7, 0, 0, 6.28); fg.fill(); fg.stroke(); fg.fillStyle = '#3a3a4a'; fg.fillRect(fx - 3, fy + 6, 6, 160 - fy); }
      // 로비 천장 등이 떨린다
      if ((t % 7) > 6.85 && Math.floor(t * 24) & 1) { fg.globalAlpha = 0.18; fg.fillStyle = '#1e2440'; fg.fillRect(BX, LY, BW, LH); fg.globalAlpha = 1; }
      // 안의 정장이 블라인드를 살짝 벌린다
      { const o = Math.max(0, Math.sin(t * 0.7)) * 3; fg.globalAlpha = 0.5; fg.fillStyle = '#fff4d8'; fg.fillRect(BX + 24, LY + 14, 14, o); fg.globalAlpha = 1; }
      // 가는 빗방울 몇 (흐린 날)
      fg.strokeStyle = 'rgba(230,236,250,0.5)'; fg.lineWidth = 0.8;
      for (let i = 0; i < 18; i++) { const u = ((t * 0.9 + i * 0.37) % 1); const x = 10 + (i * 53) % 340, y = u * H; fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x - 1, y + 6); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.bankProtest = { w: 358, h: 240, setup: bankProtest };
})(typeof globalThis !== 'undefined' ? globalThis : this);
