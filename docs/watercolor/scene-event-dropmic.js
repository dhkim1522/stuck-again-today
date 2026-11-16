// 이벤트 한 컷: 컴백 무대 립싱크 논란 (단계 그림, comeback의 lip 단계). 수채화 펜 담채판, 358×240.
//   droppedMic: 무대 바닥에 떨어진 마이크. 조명 한 줄기가 마이크에 꽂혔고, 왼쪽 위에서 반짝이 옷의 손이 굳은 채 내려온다.
//   그런데 오른쪽 스피커에서는 음표가 계속 흘러나오고, 무대 앞 객석의 폰들은 빨간 녹화 점을 켠 채 이쪽을 찍는다.
//   "마이크를 떨어뜨렸는데 노래가 계속 나왔다."
// 읽혀야 하는 것: ① 바닥의 마이크(가장 밝은 곳, 화면 3분의 1) ② 스피커에서 계속 나오는 음표 ③ 찍고 있는 폰들의 ● REC.
// 구도 (ART_RULES.md "물건 사건"): 물건을 크게, 사람은 손과 신발만. 그룹·방송사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;
  const rot = (pts, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };

  function droppedMic(canvases, dpr) {
    const W = 358, H = 240, seed = 1901;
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

    // ── 바탕: 무대 — 위는 보랏빛 어둠(뒤 무대), 가운데는 검은 광택 바닥, 아래는 객석의 어둠 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1646'); g.addColorStop(0.3, '#3c2060'); g.addColorStop(0.32, '#1a1626'); g.addColorStop(0.74, '#201a30'); g.addColorStop(0.76, '#0e0c18'); g.addColorStop(1, '#0a0812'); return g; } });
    const STAGE = 76, EDGE = 180;
    // 뒤 무대의 색 조명 줄기 셋(분홍·파랑)과 색종이
    [[40, '#ff7ab0'], [200, '#7ab0ff'], [320, '#ff7ab0']].forEach(([x, c]) => P.wash([[x - 6, 4], [x + 6, 4], [x + 50, STAGE], [x - 30, STAGE]], c, { a: 0.22, mode: 'screen', amp: 2, edge: 0, gran: 0 }));
    for (let i = 0; i < 14; i++) { const x = 10 + (i * 53) % 340, y = 10 + (i * 29) % 60; P.wash(rot(R(x, y, 4, 2.4), x, y, i), ['#ffd060', '#7ab0ff', '#ff7ab0', '#ffffff'][i % 4], { a: 0.9, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 }); }
    // 무대 가장자리와 바닥의 반사
    line([[4, STAGE], [354, STAGE]], { w: 0.8, a: 0.4, c: '#6a4a8a' });
    fill(R(4, EDGE, 350, 8), '#3a3448', { a: 0.9 }); line([[4, EDGE], [354, EDGE]], { w: 1 }); line([[4, EDGE + 8], [354, EDGE + 8]], { w: 0.7, a: 0.5 });
    for (let x = 20; x < 354; x += 28) P.wash(El(x, EDGE + 4, 3, 1.6, 8), '#ffe0a0', { a: 0.8, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 });   // 무대 끝 발광 등

    // ── 가장 밝은 곳: 마이크에 꽂힌 조명 원 ──
    const MX = 168, MY = 136;
    P.wash(El(MX, MY + 8, 98, 34, 30), '#fff4d0', { a: 0.5, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.wash(El(MX, MY + 8, 70, 22, 26), '#ffffff', { a: 0.35, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.wash([[MX - 30, 4], [MX + 30, 4], [MX + 96, MY + 8], [MX - 96, MY + 8]], '#fff4d0', { a: 0.14, mode: 'screen', amp: 3, edge: 0, gran: 0 });   // 빛줄기

    // ── 마이크: 비스듬히 누운 무선 마이크 (손잡이 왼쪽 위, 머리 오른쪽 아래). 반사광이 긴 바닥 ──
    { const a = 0.42, cx = MX, cy = MY;
      const body = rot(smooth([[cx - 78, cy - 7], [cx + 10, cy - 9], [cx + 14, cy - 6], [cx + 14, cy + 6], [cx + 10, cy + 9], [cx - 78, cy + 7], [cx - 82, cy]], true, 3), cx, cy, a);
      P.wash(body.map(([x, y]) => [x + 3, y + 6]), '#0a0812', { a: 0.5, amp: 1, edge: 0 });   // 그림자
      fill(body, '#2a2a36', { a: 0.97 }); line(body, { w: 1, closed: true });
      P.wash(rot([[cx - 76, cy - 5], [cx + 8, cy - 7], [cx + 8, cy - 3], [cx - 76, cy - 1]], cx, cy, a), '#ffffff', { a: 0.35, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });   // 금속 빛
      line(rot([[cx - 50, cy - 8], [cx - 50, cy + 8]], cx, cy, a), { w: 0.6, a: 0.5, c: '#8a8a9a' }); line(rot([[cx - 20, cy - 8], [cx - 20, cy + 8]], cx, cy, a), { w: 0.6, a: 0.5, c: '#8a8a9a' });
      fill(rot(R(cx - 44, cy - 2, 10, 4), cx, cy, a), '#c8303c', { a: 0.95 });   // 전원 스위치(켜짐)
      // 머리: 둥근 그물망 (은색), 격자
      const head = El(cx + 30, cy + 10, 24, 23, 28); P.wash(head.map(([x, y]) => [x + 3, y + 6]), '#0a0812', { a: 0.5, amp: 1, edge: 0 });
      P.base(head, '#d8d8e0', 0.6); P.wash(head, '#8a8a9a', { a: 0.5, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(cx + 22, cy + 2, 4, cx + 30, cy + 10, 26); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#5a5a6a'); return g; } }); line(head, { w: 1, closed: true });
      for (let k = -3; k <= 3; k++) { line(El(cx + 30, cy + 10, 24, 23, 28).filter((_, i) => true).slice(0, 0).concat(rot([[cx + 30 + k * 6.5, cy - 12], [cx + 30 + k * 6.5, cy + 32]], cx + 30, cy + 10, 0.2)), { w: 0.5, a: 0.5, c: '#4a4a5a' }); line(rot([[cx + 6, cy + 10 + k * 6.5], [cx + 54, cy + 10 + k * 6.5]], cx + 30, cy + 10, 0.2), { w: 0.5, a: 0.5, c: '#4a4a5a' }); }
      P.wash(El(cx + 20, cy, 8, 6, 12), '#ffffff', { a: 0.6, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });   // 하이라이트
      // 그물망이 찌그러진 자국과 튄 작은 부품
      line(smooth([[cx + 44, cy + 26], [cx + 50, cy + 20], [cx + 52, cy + 12]], false, 3), { w: 1.2, c: '#3a3a4a', gap: 0 });
      P.wash(El(cx + 70, cy + 34, 3, 2, 8), '#8a8a9a', { a: 0.9, amp: 0.2, edge: 0 }); line(El(cx + 70, cy + 34, 3, 2, 8), { w: 0.5, closed: true });
      // 바닥에 비친 마이크 (아래로 뒤집힌 흐린 상)
      P.wash(rot(smooth([[cx - 78, cy + 24], [cx + 10, cy + 26], [cx + 14, cy + 34], [cx - 78, cy + 38]], true, 3), cx, cy + 30, -a), '#8a8a9a', { a: 0.18, amp: 1.5, edge: 0 });
    }
    // 충격 표시: 마이크 머리 둘레의 짧은 선들 "탁!"
    [[-1.2, 34], [-0.6, 36], [0.1, 34]].forEach(([an, r]) => line([[MX + 30 + Math.cos(an) * r, MY + 10 + Math.sin(an) * r], [MX + 30 + Math.cos(an) * (r + 9), MY + 10 + Math.sin(an) * (r + 9)]], { w: 1.2, c: '#fff4d0', gap: 0, a: 0.9 }));

    // ── 왼쪽 위: 굳은 손과 반짝이 소매, 무대 신발 — 사람은 이만큼만 ──
    { const SK = '#f6d6bc', SKD = '#dca888';
      const sleeve = smooth([[-4, 40], [40, 56], [78, 84], [70, 100], [30, 76], [-6, 64]], true, 3); fill(sleeve, '#d8b0f0', { a: 0.95 }); line(sleeve, { w: 1, closed: true });
      for (let i = 0; i < 26; i++) { const u = P.r(), v = P.r(); const x = -2 + u * 76, y = 44 + u * 40 + (v - 0.5) * 22; if (y < 40 + u * 44 - 4 || y > 62 + u * 40) continue; P.wash(El(x, y, 1.1, 1.1, 6), i % 2 ? '#ffffff' : '#ffd0ff', { a: 0.9, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 }); }   // 반짝이
      const palm = smooth([[76, 84], [92, 92], [104, 106], [98, 118], [82, 116], [68, 100]], true, 3); P.base(palm, SK, 0.4); P.wash(palm, SKD, { a: 0.3, amp: 0.6, edge: 0.3 }); line(palm, { w: 1, closed: true });
      [[92, 92, 112, 94], [100, 100, 122, 108], [102, 110, 120, 122], [96, 117, 108, 130]].forEach(([x0, y0, x1, y1]) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 3, ny = dx / L * 3; const f = smooth([[x0 + nx, y0 + ny], [x1 + nx * 0.8, y1 + ny * 0.8], [x1 - nx * 0.8, y1 - ny * 0.8], [x0 - nx, y0 - ny]], true, 2); P.base(f, SK, 0.3); P.wash(f, SKD, { a: 0.25, amp: 0.3, edge: 0.3 }); line(f, { w: 0.8, closed: true }); });
      // 왼쪽 아래: 반짝이 부츠 앞코 하나
      const boot = smooth([[-4, 160], [30, 150], [58, 158], [62, 174], [40, 180], [-4, 178]], true, 3); fill(boot, '#e8e0f8', { a: 0.95 }); line(boot, { w: 1, closed: true }); for (let i = 0; i < 12; i++) P.wash(El(2 + i * 5, 162 + (i % 3) * 5, 1, 1, 6), '#ffffff', { a: 0.9, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 });
    }

    // ── 오른쪽: 무대 스피커(모니터)에서 음표가 계속 나온다 ──
    { const x = 276, y = 112; const sp = [[x, y + 20], [x + 60, y], [x + 68, y + 48], [x + 8, y + 66]]; fill(sp, '#1a1a28', { a: 0.97 }); line(sp, { w: 1, closed: true });
      P.wash(El(x + 36, y + 34, 16, 15, 18), '#3a3a4a', { a: 0.9, amp: 0.4, edge: 0.3 }); line(El(x + 36, y + 34, 16, 15, 18), { w: 0.8, closed: true, c: '#6a6a7a' }); line(El(x + 36, y + 34, 6, 5.5, 12), { w: 0.7, closed: true, c: '#6a6a7a' });
      P.wash(El(x + 12, y + 18, 2, 2, 8), '#40e080', { a: 0.95, amp: 0.1, edge: 0 });   // 켜짐 불
    }
    // 노래 자막(방송 화면처럼 아래 띠): 가사가 계속 흐른다 — 입은 없는데
    { P.base(R(60, EDGE - 24, 180, 14), '#000000', 0.1); P.text('♪ 너와 나의 밤은 끝나지 않아 ♪', 150, EDGE - 14, NOTO(700, 8), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' }); }

    // ── 객석: 무대 끝 아래로 든 폰들(화면은 이쪽을 찍는 중, 빨간 점) ──
    const PHONES = [[30, 212, -0.1], [78, 226, 0.08], [126, 206, -0.05], [186, 220, 0.12], [240, 208, -0.08], [300, 224, 0.06], [340, 210, -0.1]];
    PHONES.forEach(([x, y, a]) => { const ph = rot(R(x - 9, y - 18, 18, 32), x, y, a); fill(ph, '#1e1a28', { a: 0.97 }); line(ph, { w: 0.8, closed: true }); P.base(rot(R(x - 7, y - 16, 14, 26), x, y, a), '#f0e4e0', 0.1); P.wash(rot(R(x - 7, y - 16, 14, 26), x, y, a), '#ffb090', { a: 0.4, mode: 'screen', amp: 0.2, edge: 0, gran: 0 }); P.wash(rot(R(x - 5, y - 8, 10, 6), x, y, a), '#2a2a36', { a: 0.7, amp: 0.2, edge: 0 }); });
    // 폰을 든 손과 머리 실루엣
    PHONES.forEach(([x, y]) => { P.base(El(x, y + 26, 11, 9, 14), '#120e1c', 0.4); P.base(El(x + 18, y + 40, 16, 14, 16), '#120e1c', 0.6); });
    // 객석의 말풍선 "?" 둘
    [[150, 198], [262, 196]].forEach(([x, y]) => { fill(El(x, y, 8, 7, 12), '#fbfaf6', { a: 0.97 }); line(El(x, y, 8, 7, 12), { w: 0.7, closed: true }); P.text('?', x, y + 3, GAEGU(700, 11), INK, { mode: 'source-over', a: 0.95, align: 'center' }); });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 스피커에서 나오는 음표 (셋이 돌아가며 떠오른다)
      for (let i = 0; i < 4; i++) { const u = ((t * 0.5 + i * 0.25) % 1); fg.globalAlpha = (1 - u) * 0.95; fg.fillStyle = i % 2 ? '#ffd060' : '#ffffff'; fg.font = `700 ${12 + u * 8}px Gaegu, sans-serif`; fg.textAlign = 'center'; fg.fillText(['♪', '♫', '♩', '♪'][i], 312 - u * 70 + Math.sin(t * 2 + i) * 6, 118 - u * 70); }
      fg.globalAlpha = 1;
      // 스피커 그물이 떨린다
      { const d = Math.sin(t * 24) * 1.2; fg.globalAlpha = 0.25; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1; fg.beginPath(); fg.ellipse(312, 146, 16 + d, 15 + d, 0, 0, 6.28); fg.stroke(); fg.globalAlpha = 1; }
      // 조명이 숨 쉰다
      { const a = 0.08 + 0.06 * Math.sin(t * 1.3); fg.globalAlpha = a; fg.fillStyle = '#fff4d0'; fg.beginPath(); fg.ellipse(MX, MY + 8, 100, 36, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 마이크가 아직 조금 구른다 (머리 쪽의 흔들리는 하이라이트)
      { const d = Math.sin(t * 5) * Math.max(0, 1 - t * 0.15) * 2; fg.globalAlpha = 0.35; fg.fillStyle = '#ffffff'; fg.fillRect(MX + 12 + d, MY - 4, 10, 2); fg.globalAlpha = 1; }
      // 폰들의 빨간 녹화 점
      PHONES.forEach(([x, y, a], i) => { if (Math.floor(t * 1.5 + i * 0.3) % 2 === 0) { fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(x - 4 + Math.sin(a) * 4, y - 13, 1.4, 0, 6.28); fg.fill(); } });
      // 객석 플래시 하나
      { const u = (t * 0.6) % 1; if (u < 0.08) { const [x, y] = PHONES[Math.floor(t * 0.6) % PHONES.length]; fg.globalAlpha = 0.7 - u * 8; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x, y - 20, 14, 0, 6.28); fg.fill(); fg.globalAlpha = 1; } }
      // 자막 띠의 가사가 흐른다 (진행 밑줄)
      { const w = ((t * 30) % 180); fg.globalAlpha = 0.8; fg.fillStyle = '#ffd060'; fg.fillRect(60, EDGE - 10, w, 1.5); fg.globalAlpha = 1; }
      // 색종이가 천천히 떨어진다
      for (let i = 0; i < 6; i++) { const u = (t * 0.12 + i * 0.17) % 1; fg.globalAlpha = 0.9; fg.fillStyle = ['#ffd060', '#7ab0ff', '#ff7ab0'][i % 3]; fg.save(); fg.translate(20 + i * 56 + Math.sin(t + i) * 8, 4 + u * 70); fg.rotate(t * 2 + i); fg.fillRect(-2, -1.2, 4, 2.4); fg.restore(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.droppedMic = { w: 358, h: 240, setup: droppedMic };
})(typeof globalThis !== 'undefined' ? globalThis : this);
