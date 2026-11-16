// 이벤트 한 컷: 게임 규제 (전용 그림, game-regulation). 수채화 펜 담채판, 358×240.
//   gachaOdds: 두 손으로 가로로 쥔 폰. 뽑기 화면의 반짝이는 상자 위로 새로 의무가 된 "확률 공개" 창이 떴다 — 전설 0.003%.
//   오른쪽 엄지는 "10연차 33,000원" 단추 위에서 멈췄다. "뽑기 확률 공개와 수수료 인하가 한꺼번에 왔다."
// 읽혀야 하는 것: ① 확률표의 0.003% ② 뽑기 상자와 33,000원 단추 ③ 멈춘 엄지.
// 구도 (ART_RULES.md "물건 사건" + "틀 안의 틀"): 가로로 쥔 폰이 화면 거의 전부, 가장 밝은 곳은 확률 창. 게임·회사 이름 없음(제목 자리는 흐린 띠).
//   발표·한발 물러섬 두 단계에 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const rr = (x, y, w, h, r) => smooth([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], true, 3);

  function gachaOdds(canvases, dpr) {
    const W = 358, H = 240, seed = 1501;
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

    // ── 바탕: 밤의 이불 (짙은 남색, 주름) ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, '#2c2a52', { a: 0.85, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3 });
    [[[4, 60], [60, 40], [130, 56]], [[260, 236], [300, 200], [354, 190]], [[4, 200], [50, 214], [90, 236]]].forEach((l) => line(smooth(l, false, 4), { c: '#6a6aa8', w: 0.9, a: 0.5, wob: 1.2 }));   // 이불 주름

    // ── 폰: 가로로. 뒤의 손가락(위 가장자리) → 폰 → 화면 → 엄지 둘 ──
    const PX = 16, PY = 28, PW = 326, PH = 184;
    const SK = '#f2c6a2', SKD = '#d49878';
    // 위 가장자리로 나온 손가락 끝 (왼손 둘, 오른손 둘)
    [[48, PY + 2], [74, PY + 1], [284, PY + 1], [310, PY + 2]].forEach(([x, y]) => { const f = smooth([[x - 9, y + 10], [x - 8, y - 6], [x, y - 10], [x + 8, y - 6], [x + 9, y + 10]], true, 2); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line([[x - 2, y - 6], [x + 2, y - 6]], { w: 0.6, a: 0.6 }); });
    P.wash(rr(PX + 4, PY + 5, PW, PH, 16), '#0a0818', { a: 0.4, amp: 1, edge: 0 });
    fill(rr(PX, PY, PW, PH, 16), '#1e1a28', { a: 0.97 }); line(rr(PX, PY, PW, PH, 16), { w: 1.2, closed: true });
    const SX = PX + 7, SY = PY + 7, SW = PW - 14, SH = PH - 14;
    // 게임 화면: 보라 → 남색 하늘, 바닥의 제단, 반짝이는 상자
    P.base(rr(SX, SY, SW, SH, 10), '#2a1a4a', 0.2);
    P.wash(rr(SX, SY, SW, SH, 10), null, { a: 0.9, amp: 0.4, edge: 0, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(0, SY, 0, SY + SH); g.addColorStop(0, '#1a1438'); g.addColorStop(0.55, '#4a2a7a'); g.addColorStop(0.75, '#2a1a4a'); g.addColorStop(1, '#141028'); return g; } });
    for (let i = 0; i < 26; i++) { const x = SX + 8 + (i * 37) % (SW - 16), y = SY + 6 + (i * 23) % (SH * 0.5); P.wash(El(x, y, 0.8, 0.8, 6), '#ffffff', { a: 0.6, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 }); }   // 별
    const CX = SX + SW * 0.68, CY = SY + SH * 0.54;
    P.wash(El(CX, CY + 26, 70, 10, 20), '#6a4aa8', { a: 0.6, amp: 1, edge: 0.2 }); P.wash(El(CX, CY + 24, 52, 7, 18), '#9a7ad8', { a: 0.6, amp: 0.6, edge: 0.2 });   // 제단
    P.wash(El(CX, CY - 4, 46, 34, 24), '#ffd880', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    // 보물 상자: 금 테두리 자주색 상자, 뚜껑이 살짝 열려 빛이 샌다
    { const bx = CX - 26, by = CY - 6, bw = 52, bh = 28;
      fill(R(bx, by, bw, bh), '#7a2a5a', { a: 0.95 }); line(R(bx, by, bw, bh), { w: 1, closed: true, c: '#f6d048' });
      const lid = smooth([[bx - 2, by - 2], [bx + 4, by - 16], [bx + bw - 4, by - 18], [bx + bw + 2, by - 4]], true, 3); fill(lid, '#8a3a6a', { a: 0.95 }); line(lid, { w: 1, closed: true, c: '#f6d048' });
      P.wash([[bx + 2, by - 1], [bx + bw - 2, by - 2], [bx + bw - 4, by + 2], [bx + 4, by + 2]], '#fff0a0', { a: 0.9, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });   // 새는 빛
      line([[bx + bw / 2, by], [bx + bw / 2, by + bh]], { w: 1, c: '#f6d048', gap: 0 }); fill(El(bx + bw / 2, by + 10, 4, 5, 10), '#f6d048', { a: 0.95 }); line(El(bx + bw / 2, by + 10, 4, 5, 10), { w: 0.6, closed: true });
      [[bx + 6, by + 6], [bx + bw - 6, by + 6], [bx + 6, by + bh - 6], [bx + bw - 6, by + bh - 6]].forEach(([x, y]) => P.wash(El(x, y, 1.6, 1.6, 6), '#f6d048', { a: 0.9, amp: 0.1, edge: 0 }));
    }
    // 위 왼쪽: 게임 이름 자리(흐린 띠)와 보석 100, 위 오른쪽: 공지 종
    P.wash(R(SX + 8, SY + 6, 54, 8), '#9a8ab8', { a: 0.45, amp: 0.3, edge: 0 });
    P.base(rr(SX + SW - 62, SY + 5, 54, 11, 5), '#1a1430', 0.2); P.wash(El(SX + SW - 54, SY + 10.5, 3, 3.6, 8), '#60d0f0', { a: 0.95, amp: 0.1, edge: 0 }); P.text('100', SX + SW - 46, SY + 14, NOTO(700, 7), '#ffffff', { mode: 'source-over', a: 0.95 }); P.text('+', SX + SW - 16, SY + 14, NOTO(700, 8), '#f6d048', { mode: 'source-over', a: 0.95 });
    // 아래 단추 둘: "1회 3,300" 과 "10연차 33,000" (오른쪽이 빛난다)
    const B1 = [SX + 30, SY + SH - 30, 100, 20], B2 = [SX + SW - 150, SY + SH - 32, 122, 24];
    fill(rr(...B1, 6), '#4a3a7a', { a: 0.95 }); line(rr(...B1, 6), { w: 0.8, closed: true, c: '#9a8ad8' }); P.text('1회 뽑기  3,300', B1[0] + 50, B1[1] + 13.5, NOTO(700, 7.5), '#e8e0ff', { mode: 'source-over', a: 0.95, align: 'center' });
    P.wash(rr(B2[0] - 4, B2[1] - 4, B2[2] + 8, B2[3] + 8, 8), '#ffd880', { a: 0.5, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    fill(rr(...B2, 6), '#e8a020', { a: 0.95 }); line(rr(...B2, 6), { w: 0.9, closed: true }); P.text('10연차 뽑기  33,000원', B2[0] + 8, B2[1] + 15.5, NOTO(700, 8), '#2a1a08', { mode: 'source-over', a: 0.97 });
    P.text('전설 확정 아님', B2[0] + 61, B2[1] + 32, NOTO(500, 5.5), '#c8b8e8', { mode: 'source-over', a: 0.9, align: 'center' });

    // ── 가장 밝은 곳: 확률 공개 창 (왼쪽 위에 겹쳐 뜸) ──
    { const x = SX + 14, y = SY + 22, w = 150, h = 108;
      P.wash(rr(x + 3, y + 4, w, h, 6), '#0a0818', { a: 0.4, amp: 1, edge: 0 });
      P.base(rr(x, y, w, h, 6), '#fbfaf6', 0.3); line(rr(x, y, w, h, 6), { w: 1, closed: true });
      P.base(R(x, y + 2, w, 16), '#2e5c9c', 0.2); P.text('확률 공개  (법정 의무)', x + 8, y + 13.5, NOTO(700, 8), '#ffffff', { mode: 'source-over', a: 0.97 });
      P.text('×', x + w - 9, y + 14, NOTO(700, 9), '#ffffff', { mode: 'source-over', a: 0.9, align: 'center' });
      const ROWS = [['전설', '0.003%', '#c8303c'], ['영웅', '0.8%', '#8a4ac0'], ['희귀', '9.2%', '#2a6ab8'], ['일반', '89.997%', '#5a5a6a']];
      ROWS.forEach(([n, p, c], i) => { const ry = y + 34 + i * 16; P.wash(El(x + 14, ry - 3, 4, 4, 10), c, { a: 0.9, amp: 0.2, edge: 0 }); P.text(n, x + 24, ry, NOTO(700, 8), '#2a2436', { mode: 'source-over', a: 0.95 }); P.text(p, x + w - 10, ry, NOTO(700, i === 0 ? 11 : 8), c, { mode: 'source-over', a: 1, align: 'right' }); line([[x + 8, ry + 5], [x + w - 8, ry + 5]], { w: 0.5, a: 0.3, c: '#9a9aa8' }); });
      P.text('※ 10연차 모두 일반일 확률 34.8%', x + 8, y + h - 7, NOTO(500, 6), '#8a8a9a', { mode: 'source-over', a: 0.9 });
      // 비스듬한 빨간 도장 "정부 고시"
      P.ctx.save(); P.ctx.translate(x + w - 44, y + 90); P.ctx.rotate(-0.22);
      line(rr(-26, -11, 52, 22, 3), { w: 1.6, closed: true, c: '#d8303c', a: 0.85, gap: 0.06 });
      P.text('정부 고시', 0, 4, NOTO(700, 10), '#d8303c', { mode: 'source-over', a: 0.85, align: 'center' });
      P.ctx.restore();
    }
    // 창 옆의 작은 안내: 수수료
    P.base(rr(SX + 176, SY + 22, 118, 14, 4), '#1a1430', 0.2); P.text('플랫폼 수수료 30% → 15% (규제)', SX + 235, SY + 31.5, NOTO(500, 5.5), '#c8d8ff', { mode: 'source-over', a: 0.95, align: 'center' });

    // ── 엄지 둘: 왼쪽은 화면 왼쪽 아래 가장자리, 오른쪽은 33,000원 단추 위에서 멈췄다 ──
    { const lt = smooth([[PX - 8, 220], [PX + 10, 196], [PX + 26, 186], [PX + 34, 194], [PX + 22, 208], [PX + 12, 232], [PX - 6, 244]], true, 3); P.base(lt, SK, 0.4); P.wash(lt, SKD, { a: 0.3, amp: 0.6, edge: 0.3 }); line(lt, { w: 1, closed: true }); line([[PX + 22, 190], [PX + 30, 196]], { w: 0.6, a: 0.5 }); }
    { const bx = B2[0] + B2[2] - 4, by = B2[1] + 8;
      const rt = smooth([[PX + PW + 10, 226], [PX + PW - 20, 206], [bx + 12, by + 2], [bx, by - 6], [bx - 6, by + 4], [bx + 6, by + 14], [PX + PW - 30, 224], [PX + PW + 6, 246]], true, 3);
      P.base(rt, SK, 0.4); P.wash(rt, SKD, { a: 0.3, amp: 0.6, edge: 0.3 }); line(rt, { w: 1, closed: true }); line([[bx + 2, by - 2], [bx + 8, by + 2]], { w: 0.6, a: 0.5 });
      P.wash(El(bx, by + 2, 6, 4, 10), '#fff4c8', { a: 0.5, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });   // 손톱의 빛
    }
    // 소매: 양쪽 아래 귀퉁이의 잠옷 소매 (주인공은 밤에 이불 속)
    { const lc = smooth([[-4, 232], [PX + 4, 224], [PX + 18, 236], [PX + 10, H + 6], [-6, H + 6]], true, 3); fill(lc, '#e88a3a', { a: 0.95 }); line(lc, { w: 1, closed: true }); }
    { const rc = smooth([[W + 4, 232], [PX + PW - 2, 226], [PX + PW - 14, 238], [PX + PW - 6, H + 6], [W + 6, H + 6]], true, 3); fill(rc, '#e88a3a', { a: 0.95 }); line(rc, { w: 1, closed: true }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 상자의 빛이 숨 쉰다 + 반짝이 입자
      { const a = 0.12 + 0.1 * Math.sin(t * 2.1); fg.globalAlpha = a; fg.fillStyle = '#ffe8a0'; fg.beginPath(); fg.ellipse(CX, CY - 4, 60, 44, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      for (let i = 0; i < 8; i++) { const u = (t * 0.35 + i * 0.125) % 1; fg.globalAlpha = (1 - u) * 0.9; fg.fillStyle = i % 2 ? '#ffffff' : '#ffd880'; const x = CX - 30 + i * 9 + Math.sin(t * 2 + i) * 4, y = CY - 10 - u * 44; fg.fillRect(x - 1, y - 1, 2, 2); }
      fg.globalAlpha = 1;
      // 0.003%가 깜빡인다 (빨간 밑줄)
      if (Math.sin(t * 3.4) > 0) { fg.fillStyle = '#c8303c'; fg.fillRect(SX + 14 + 150 - 50, SY + 22 + 37, 40, 1.4); }
      // 단추가 숨 쉰다
      { const a = 0.1 + 0.1 * Math.sin(t * 3); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(B2[0], B2[1], B2[2], B2[3]); fg.globalAlpha = 1; }
      // 오른쪽 엄지가 망설인다 (손톱의 빛이 위아래로)
      { const d = Math.sin(t * 1.8) * 1.5; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(B2[0] + B2[2] - 12, B2[1] + 6 + d, 14, 2); fg.globalAlpha = 1; }
      // 공지 종이 흔들린다
      { const d = Math.sin(t * 5) * (Math.sin(t * 0.6) > 0.6 ? 1.5 : 0); fg.fillStyle = '#f6d048'; fg.save(); fg.translate(SX + SW - 10, SY + 12); fg.rotate(d * 0.2); fg.beginPath(); fg.moveTo(-3, 2); fg.lineTo(-2, -3); fg.lineTo(2, -3); fg.lineTo(3, 2); fg.closePath(); fg.fill(); fg.restore(); }
      // 폰 빛이 손과 이불에 어린다
      { const a = 0.05 + 0.03 * Math.sin(t * 1.3); fg.globalAlpha = a; fg.fillStyle = '#c8b8ff'; fg.beginPath(); fg.ellipse(W / 2, H / 2, 200, 120, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.gachaOdds = { w: 358, h: 240, setup: gachaOdds };
})(typeof globalThis !== 'undefined' ? globalThis : this);
