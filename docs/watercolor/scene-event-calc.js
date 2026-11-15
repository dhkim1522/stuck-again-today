// 이벤트 한 컷: 투자사 상장 (전용 그림, vc-ipo). 수채화 펜 담채판, 358×240.
//   calc100x: 밤 사무실 책상. 반쯤 열린 서랍에서 꺼내는(혹은 넣는) 계산기 — 화면에는 "1,200억". 책상 위 메모지에 손글씨 "10억 × 100 = ?!",
//   옆의 폰에는 외신 기사(제목은 흐린 띠, "큰나라 증시 상장 추진"만 읽힘). 소문·상장·연기 세 단계에 같은 그림(연기면 "서랍에 들어간" 쪽으로 읽힌다).
// 읽혀야 하는 것: ① 계산기의 1,200억 ② 메모지의 × 100 ③ 서랍(반쯤 열림)과 계산기를 쥔 손.
// 구도 (ART_RULES.md "물건 사건"): 계산기와 손이 화면 높이의 절반, 1인칭 책상. 가장 밝은 곳은 계산기 화면과 메모지. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function calc100x(canvases, dpr) {
    const W = 358, H = 240, seed = 801;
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

    // ── 책상 위에서 내려다본 구도: 위쪽은 책상 상판(스탠드 불빛), 아래쪽은 열린 서랍 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8a6038'); g.addColorStop(0.52, '#a87a48'); g.addColorStop(0.55, '#4a3020'); g.addColorStop(1, '#2a1a12'); return g; } });
    const DY = 128;   // 책상 앞모서리
    for (let k = 0; k < 6; k++) line([[4, 14 + k * 20], [354, 16 + k * 20]], { c: '#5a3a1a', w: 0.7, a: 0.25, gap: 0.3, wob: 1.2 });   // 나뭇결
    P.wash(El(190, 60, 150, 70, 30), '#ffe8b0', { a: 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 });   // 스탠드 불빛 웅덩이
    // 책상 앞모서리와 서랍 앞판 (반쯤 열림: 앞판은 아래쪽, 안이 보인다)
    fill(R(4, DY, 350, 6), '#6a4628', { a: 0.9 }); line([[4, DY], [354, DY]], { w: 1 });
    const SX = 70, SW = 220;   // 서랍 안쪽 (위에서 본 상자)
    P.base(R(SX, DY + 6, SW, 70), '#3a2a20', 0.4); P.wash(R(SX, DY + 6, SW, 70), '#2a1c14', { a: 0.5, amp: 0.8, gran: 0.05 }); line(R(SX, DY + 6, SW, 70), { w: 1, closed: true, c: '#1a100a' });
    fill(R(SX - 8, DY + 76, SW + 16, 14), '#8a6038', { a: 0.95 }); line(R(SX - 8, DY + 76, SW + 16, 14), { w: 1, closed: true });   // 서랍 앞판
    fill(R(SX + SW / 2 - 14, DY + 80, 28, 5), '#c8b090', { a: 0.95 }); line(R(SX + SW / 2 - 14, DY + 80, 28, 5), { w: 0.8, closed: true });   // 손잡이
    // 서랍 속 잡동사니: 스테이플러, 사탕, 영수증, 옛 사원증 줄
    fill(R(SX + 12, DY + 18, 28, 10), '#c83a3a', { a: 0.9 }); line(R(SX + 12, DY + 18, 28, 10), { w: 0.7, closed: true });
    for (let k = 0; k < 4; k++) { fill(El(SX + 20 + k * 11, DY + 46, 4, 3, 10), ['#f0c040', '#e86a8a', '#5ab0e0', '#8ac860'][k], { a: 0.9 }); }
    P.base([[SX + 150, DY + 12], [SX + 200, DY + 14], [SX + 198, DY + 40], [SX + 148, DY + 38]], '#f4efe0', 0.3); for (let k = 0; k < 4; k++) line([[SX + 156, DY + 18 + k * 5], [SX + 190, DY + 19 + k * 5]], { w: 0.5, a: 0.4 });
    line(smooth([[SX + 60, DY + 60], [SX + 90, DY + 54], [SX + 120, DY + 66], [SX + 150, DY + 58]], false, 4), { w: 1.2, c: '#3a6ab8', gap: 0 });

    // ── 책상 위: 폰(외신 기사), 메모지(손글씨), 커피 ──
    { const px = 236, py = 12, pw = 72, ph = 112;   // 폰 (가로로 비스듬히 놓지 않고 세워 둠)
      P.ctx.save(); P.ctx.translate(px + pw / 2, py + ph / 2); P.ctx.rotate(0.12); P.ctx.translate(-(px + pw / 2), -(py + ph / 2));
      P.wash(R(px + 3, py + 4, pw, ph), '#1a100a', { a: 0.35, amp: 1, edge: 0 });
      fill(R(px, py, pw, ph), '#1c1a26', { a: 0.97 }); line(R(px, py, pw, ph), { w: 1.1, closed: true });
      P.base(R(px + 4, py + 5, pw - 8, ph - 10), '#fbfbfd', 0.2);
      P.text('23:48', px + 8, py + 13, NOTO(700, 5.5), '#2a2436', { mode: 'source-over', a: 0.9 });
      P.base(R(px + 8, py + 20, pw - 16, 28), '#9aa8c8', 0.2); P.wash(R(px + 8, py + 20, pw - 16, 28), '#6a7aa8', { a: 0.4, amp: 0.6, gran: 0.06 });   // 기사 사진 (유리 빌딩)
      for (let y = py + 24; y < py + 46; y += 5) line([[px + 10, y], [px + pw - 10, y]], { w: 0.5, a: 0.4, c: '#2a3250' });
      P.base(R(px + 8, py + 52, pw - 16, 5), '#9a9aa8', 0.2); P.wash(R(px + 8, py + 52, pw - 16, 5), '#7a7a8a', { a: 0.4, amp: 0.4, edge: 0 });   // 제목 흐린 띠
      P.text('큰나라 증시', px + 8, py + 68, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 1 });
      P.text('상장 추진', px + 8, py + 78, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 1 });
      for (let k = 0; k < 4; k++) P.base(R(px + 8, py + 84 + k * 5, pw - 16 - (k === 3 ? 20 : 0), 2.5), '#c8c8d4', 0.1);
      P.text('외신', px + pw - 8, py + 13, NOTO(500, 5), '#6a6a7a', { mode: 'source-over', a: 0.8, align: 'right' });
      P.ctx.restore(); }
    { const mx = 108, my = 22, mw = 112, mh = 72;   // 메모지
      P.ctx.save(); P.ctx.translate(mx + mw / 2, my + mh / 2); P.ctx.rotate(-0.06); P.ctx.translate(-(mx + mw / 2), -(my + mh / 2));
      P.wash(R(mx + 3, my + 4, mw, mh), '#1a100a', { a: 0.3, amp: 1, edge: 0 });
      P.base(R(mx, my, mw, mh), '#fffdf4', 0.5); P.wash(R(mx, my, mw, mh), '#f6f0dc', { a: 0.2, amp: 0.8, gran: 0.1 }); line(R(mx, my, mw, mh), { w: 1, closed: true });
      for (let k = 1; k < 4; k++) line([[mx + 6, my + 18 * k], [mx + mw - 6, my + 18 * k]], { w: 0.5, a: 0.25, c: '#6a8ac8' });
      P.text('10억 × 100', mx + 10, my + 16, GAEGU(700, 13), '#1a1a2c', { mode: 'source-over', a: 1 });
      P.text('= 1,000억?!', mx + 14, my + 36, GAEGU(700, 14), '#c8242c', { mode: 'source-over', a: 1 });
      P.text('우리 회사 지분 10억…', mx + 10, my + 52, GAEGU(700, 9), '#2a2436', { mode: 'source-over', a: 0.95 });
      P.text('내 주식은 얼마?', mx + 10, my + 66, GAEGU(700, 9), '#2a2436', { mode: 'source-over', a: 0.95 });
      for (let k = 0; k < 3; k++) line(smooth([[mx + 60 + k * 14, my + 40], [mx + 62 + k * 14, my + 42]], false, 2), { w: 0.6, a: 0.5, c: '#c8242c' });   // 밑줄 끄적임
      P.ctx.restore(); }
    { const cx = 48, cy = 50;   // 커피 머그 (위에서 본)
      P.wash(El(cx + 4, cy + 4, 22, 20, 24), '#1a100a', { a: 0.3, amp: 1, edge: 0 }); fill(El(cx, cy, 22, 20, 28), '#f4f0e8', { a: 0.95 }); line(El(cx, cy, 22, 20, 28), { w: 1, closed: true });
      fill(El(cx, cy, 16, 14, 24), '#5a3a28', { a: 0.95 }); line(El(cx, cy, 16, 14, 24), { w: 0.8, closed: true, a: 0.6 }); P.wash(El(cx - 5, cy - 4, 4, 3, 10), '#ffffff', { a: 0.4, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
      fill(smooth([[cx + 20, cy - 8], [cx + 32, cy - 10], [cx + 34, cy + 10], [cx + 20, cy + 8]], true, 3), '#f4f0e8', { a: 0.95 }); line(smooth([[cx + 20, cy - 8], [cx + 32, cy - 10], [cx + 34, cy + 10], [cx + 20, cy + 8]], true, 3), { w: 0.9, closed: true }); }
    // 연필 한 자루
    line([[150, 108], [220, 100]], { w: 3.2, c: '#f0c040', gap: 0 }); line([[220, 100], [228, 99]], { w: 2.2, c: '#f4e0b0', gap: 0 }); line([[228, 99], [231, 98.6]], { w: 1.2, c: '#1a1a22', gap: 0 }); line([[150, 108], [146, 108.5]], { w: 3, c: '#e86a8a', gap: 0 });

    // ── 주인공: 서랍에서 꺼내는 계산기 (화면 1,200억) 와 손 ──
    const KX = 118, KY = 96, KW = 106, KH = 120;
    P.ctx.save(); P.ctx.translate(KX + KW / 2, KY + KH / 2); P.ctx.rotate(-0.08); P.ctx.translate(-(KX + KW / 2), -(KY + KH / 2));
    P.wash(R(KX + 4, KY + 6, KW, KH), '#0a0604', { a: 0.4, amp: 1.5, edge: 0 });
    fill(R(KX, KY, KW, KH), '#3a3a44', { a: 0.97, grad: (t) => { const g = t.createLinearGradient(KX, 0, KX + KW, 0); g.addColorStop(0, '#4a4a56'); g.addColorStop(1, '#2a2a34'); return g; } }); line(R(KX, KY, KW, KH), { w: 1.2, closed: true, c: '#141420' });
    const LX = KX + 8, LY = KY + 8, LW = KW - 16, LH = 30;
    P.base(R(LX, LY, LW, LH), '#cfdcb8', 0.3); P.wash(R(LX, LY, LW, LH), '#bccaa8', { a: 0.4, amp: 0.4, gran: 0.04 }); line(R(LX, LY, LW, LH), { w: 0.9, closed: true, c: '#141420' });
    P.wash(R(LX - 3, LY - 3, LW + 6, LH + 6), '#e8f8c8', { a: 0.35, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.text('1,200', LX + LW - 22, LY + 24, NOTO(700, 20), '#141c14', { mode: 'source-over', a: 1, align: 'right' });
    P.text('억', LX + LW - 4, LY + 24, NOTO(700, 11), '#141c14', { mode: 'source-over', a: 1, align: 'right' });
    P.text('×100  =', LX + 4, LY + 8, NOTO(500, 5), '#3a4a3a', { mode: 'source-over', a: 0.8 });
    const KEYS = [['MC', 'MR', 'M-', 'M+'], ['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', '00', '.', '=']];
    KEYS.forEach((row, r) => row.forEach((k, c) => { const x = KX + 8 + c * 23, y = KY + 46 + r * 15; const red = k === '='; fill(R(x, y, 19, 11), red ? '#d84a3a' : r === 0 ? '#5a5a66' : '#e8e8ea', { a: 0.95 }); line(R(x, y, 19, 11), { w: 0.6, closed: true, a: 0.6 }); P.text(k, x + 9.5, y + 8, NOTO(700, 6), red || r === 0 ? '#ffffff' : '#1a1a22', { mode: 'source-over', a: 0.95, align: 'center' }); }));
    P.ctx.restore();
    // 손: 계산기 아래쪽을 쥐었다 (오른쪽 아래에서 들어옴), 주황 후드 소매
    { const SK = '#f2c6a2', SKD = '#d49878';
      const sleeve = smooth([[240, H + 6], [250, 206], [290, 190], [354, 184], [354, H + 6]], true, 4); fill(sleeve, '#e88a3a', { a: 0.95 }); line(sleeve, { w: 1, closed: true });
      const hand = smooth([[196, 196], [206, 182], [230, 176], [256, 180], [268, 196], [262, 216], [240, 224], [212, 220]], true, 4);
      P.base(hand, SK, 0.5); P.wash(hand, SKD, { a: 0.3, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(196, 0, 268, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(hand, { w: 1, closed: true });
      for (let k = 0; k < 4; k++) { const fx = 198 + k * 16, f = smooth([[fx, 198], [fx - 2, 186], [fx + 6, 180], [fx + 14, 186], [fx + 12, 200]], true, 3); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line([[fx + 2, 184], [fx + 8, 183]], { w: 0.6, a: 0.5 }); }
      const thumb = smooth([[224, 200], [214, 180], [206, 158], [214, 150], [226, 160], [234, 186]], true, 3); P.base(thumb, SK, 0.5); P.wash(thumb, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(thumb, { w: 1, closed: true }); line([[212, 154], [218, 153]], { w: 0.7, a: 0.6 }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 계산기 화면의 빛이 숨 쉰다 (켜진 채로)
      { fg.globalAlpha = 0.06 + 0.04 * Math.sin(t * 1.7); fg.fillStyle = '#e8f8c8'; fg.fillRect(120, 100, 104, 40); fg.globalAlpha = 1; }
      // 스탠드 빛이 떨린다
      { const a = 0.04 + 0.03 * Math.sin(t * 2.1); fg.globalAlpha = a; fg.fillStyle = '#ffe8b0'; fg.beginPath(); fg.ellipse(190, 60, 160, 70, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 폰의 새 알림이 올라온다 (외신 속보)
      { const u = (t % 6) / 6; if (u < 0.5) { fg.globalAlpha = 0.9 * Math.min(1, u * 8) * (1 - Math.max(0, u - 0.4) * 10); fg.fillStyle = '#ffffff'; fg.fillRect(244, 18, 60, 10); fg.fillStyle = '#2a2436'; fg.font = NOTO(700, 4.5); fg.textAlign = 'left'; fg.fillText('속보 · 상장 심사 중', 247, 25); fg.globalAlpha = 1; } }
      // 커피 김
      fg.strokeStyle = 'rgba(255,255,255,0.6)'; fg.lineWidth = 1.1;
      for (let i = 0; i < 2; i++) { const u = ((t * 0.3 + i * 0.5) % 1); fg.globalAlpha = 0.5 * (1 - u); fg.beginPath(); for (let k = 0; k <= 6; k++) { const yy = 44 - u * 26 - k * 3, xx = 44 + i * 8 + Math.sin((yy + t * 14) / 6 + i) * 3; if (k === 0) fg.moveTo(xx, yy); else fg.lineTo(xx, yy); } fg.stroke(); }
      fg.globalAlpha = 1;
      // 손이 계산기를 들었다 놓았다 (서랍에 넣을까 말까): 계산기 아래 그림자 폭이 변한다
      { const d = Math.max(0, Math.sin(t * 0.8)) * 3; fg.globalAlpha = 0.18; fg.fillStyle = '#0a0604'; fg.fillRect(122 + d, 218, 100, 3 + d); fg.globalAlpha = 1; }
      // 메모지의 "?!"가 깜빡
      if (Math.floor(t * 1.6) & 1) { fg.globalAlpha = 0.6; fg.fillStyle = '#ffffff'; fg.fillRect(196, 44, 20, 14); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.calc100x = { w: 358, h: 240, setup: calc100x };
})(typeof globalThis !== 'undefined' ? globalThis : this);
