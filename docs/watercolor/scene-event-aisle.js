// 이벤트 한 컷: 해외 라면·김밥 품절 (전용 그림, kfood-boom). 수채화 펜 담채판, 358×240.
//   emptyAisle: 외국 마트의 "KOREAN FOOD" 진열대가 텅 비었다. 가격표만 남은 선반, 라면 한 봉지, 골판지 쪽지 "SOLD OUT!".
//   오른쪽 앞에서 붉은 곱슬머리 손님이 뒤통수를 긁는다. "외국 마트 진열대가 비었다."
// 읽혀야 하는 것: ① 텅 빈 선반(화면 4분의 3) ② 매달린 간판 KOREAN FOOD ③ 골판지 쪽지와 마지막 라면 한 봉지.
// 구도 (ART_RULES.md "멀리서 그릴 때"): 주인공은 사람이 아니라 빈 선반. 가장 밝은 곳은 쪽지와 라면. 회사·상표 이름 없음(봉지의 글자 자리는 흐린 띠).
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function emptyAisle(canvases, dpr) {
    const W = 358, H = 240, seed = 1201;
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

    // ── 바탕: 위는 천장의 흰 형광등 빛, 아래는 연두빛 도는 마트 바닥 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.75, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#eef0f4'); g.addColorStop(0.78, '#dcdad6'); g.addColorStop(0.8, '#b8c4b0'); g.addColorStop(1, '#8e9c88'); return g; } });
    for (let k = 0; k < 5; k++) line([[4, 198 + k * 9], [354, 196 + k * 9]], { c: '#5a6a58', w: 0.6, a: 0.25, gap: 0.3, wob: 1 });   // 바닥 타일 줄

    // ── 진열대: 뒤판(구멍 뚫린 회색 판)과 선반 넷, 선반마다 가격표 레일 ──
    const SX = 18, SW = 322, TOP = 30, TIERS = [78, 122, 166, 200];
    fill(R(SX, TOP, SW, 174), '#d6d2ca', { a: 0.8 }); line(R(SX, TOP, SW, 174), { w: 1.1, closed: true });
    for (let y = TOP + 8; y < 196; y += 8) for (let x = SX + 8; x < SX + SW; x += 8) P.wash(El(x, y, 0.9, 0.9, 6), '#9a968e', { a: 0.5, amp: 0.1, edge: 0, gran: 0 });   // 구멍
    // 빈자리의 흔적: 물건이 있던 자리가 조금 더 밝고(먼지가 안 쌓임) 윤곽선이 점선으로 남았다
    const GHOST = [[34, 40, 44, 34], [84, 44, 40, 30], [130, 38, 48, 36], [186, 42, 36, 32], [284, 40, 42, 34], [36, 88, 46, 30], [92, 90, 44, 28], [230, 86, 46, 32], [282, 90, 44, 28], [38, 132, 40, 30], [88, 130, 44, 32], [142, 134, 46, 28], [200, 130, 40, 32], [250, 132, 44, 30], [300, 134, 34, 28]];
    GHOST.forEach(([x, y, w, h]) => { P.wash(R(x, y, w, h), '#ffffff', { a: 0.42, mode: 'source-over', amp: 0.5, edge: 0, gran: 0 }); line(R(x, y, w, h), { w: 0.6, closed: true, a: 0.35, gap: 0.45, c: '#6a6678' }); });
    // 선반 판과 레일
    TIERS.forEach((y) => {
      fill([[SX - 2, y], [SX + SW + 2, y], [SX + SW + 2, y + 5], [SX - 2, y + 5]], '#b4ac9e', { a: 0.9 }); line([[SX - 2, y], [SX + SW + 2, y]], { w: 1 }); line([[SX - 2, y + 5], [SX + SW + 2, y + 5]], { w: 0.7, a: 0.6 });
      fill(R(SX - 2, y + 5, SW + 4, 9), '#eeeae2', { a: 0.9 }); line([[SX - 2, y + 14], [SX + SW + 2, y + 14]], { w: 0.8 });
      P.wash(R(SX, y - 6, SW, 6), '#8a8690', { a: 0.22, amp: 0.4, edge: 0 });   // 선반 밑 그늘
    });
    // 가격표: 레일마다 흰 딱지, 몇 개는 값이 읽힌다 (달러 — 외국 마트)
    const TAGS = [[66, 0, '$5.99'], [112, 0, ''], [156, 0, '$3.49'], [206, 0, ''], [262, 0, '$5.99'], [312, 0, ''], [42, 1, ''], [104, 1, '$2.29'], [244, 1, ''], [300, 1, '$5.99'], [70, 2, '$4.79'], [112, 2, ''], [156, 2, ''], [214, 2, '$3.49'], [268, 2, ''], [318, 2, '']];
    TAGS.forEach(([x, k, s]) => { const y = TIERS[k] + 6; P.base(R(x, y, 28, 7), '#fbfaf6', 0.2); line(R(x, y, 28, 7), { w: 0.5, closed: true, a: 0.6 }); if (s) P.text(s, x + 2, y + 6, NOTO(700, 6), INK, { a: 0.9 }); else { line([[x + 2, y + 3], [x + 14, y + 3]], { w: 0.6, a: 0.5 }); line([[x + 17, y + 3], [x + 26, y + 3]], { w: 0.6, a: 0.4, c: '#c8303c' }); } });
    // 레일의 작은 분류표: 위 칸 RAMEN, 아래 칸 KIMBAP
    { P.base(R(SX + 6, TIERS[0] + 6, 30, 7), '#2e5c9c', 0.1); P.text('RAMEN', SX + 21, TIERS[0] + 11.5, NOTO(700, 5.5), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' });
      P.base(R(SX + 6, TIERS[2] + 6, 34, 7), '#2e5c9c', 0.1); P.text('KIMBAP', SX + 23, TIERS[2] + 11.5, NOTO(700, 5.5), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' }); }
    // 셋째 레일의 노란 딱지 "LIMIT 2"
    { const x = 150, y = TIERS[1] + 4; fill(R(x, y, 34, 11), '#f6d048', { a: 0.95 }); line(R(x, y, 34, 11), { w: 0.7, closed: true }); P.text('LIMIT 2', x + 17, y + 8.5, NOTO(700, 7), INK, { a: 0.95, align: 'center' }); }

    // ── 천장에서 매달린 간판 "KOREAN FOOD" (줄 둘) ──
    { const bx = 112, by = 8, bw = 136, bh = 26;
      line([[bx + 20, 0], [bx + 20, by]], { w: 0.8 }); line([[bx + bw - 20, 0], [bx + bw - 20, by]], { w: 0.8 });
      P.wash(R(bx + 3, by + 3, bw, bh), '#2a2436', { a: 0.25, amp: 1, edge: 0 });
      fill(R(bx, by, bw, bh), '#2e5c9c', { a: 0.95 }); line(R(bx, by, bw, bh), { w: 1, closed: true });
      P.text('KOREAN FOOD', bx + bw / 2, by + 15, NOTO(700, 11), '#ffffff', { mode: 'source-over', a: 0.97, align: 'center' });
      P.text('한국 식품  ·  Aisle 7', bx + bw / 2, by + 23.5, NOTO(500, 6), '#dce8ff', { mode: 'source-over', a: 0.9, align: 'center' });
    }

    // ── 가장 밝은 곳: 둘째 선반의 골판지 쪽지와 마지막 라면 한 봉지 ──
    // 골판지 쪽지: 뒤판에 기대 세웠다 (조금 기울어짐)
    { const pts = [[192, 86], [300, 82], [303, 118], [194, 121]];
      P.wash(pts.map(([x, y]) => [x + 2, y + 3]), '#2a2436', { a: 0.22, amp: 1, edge: 0 });
      fill(pts, '#d8ad72', { a: 0.95 }); line(pts, { w: 1, closed: true });
      for (let k = 0; k < 5; k++) line([[196, 90 + k * 7], [298, 87 + k * 7]], { w: 0.5, a: 0.18, c: '#8a5a2a', wob: 0.8 });   // 골판지 결
      P.ctx.save(); P.ctx.translate(247, 100); P.ctx.rotate(-0.03);
      P.text('SOLD OUT!', 0, 4, GAEGU(700, 15), '#1e1a28', { mode: 'source-over', a: 0.95, align: 'center' });
      P.text('sorry :(  next delivery FRI', 0, 15, GAEGU(700, 8), '#3a3444', { mode: 'source-over', a: 0.9, align: 'center' });
      P.ctx.restore();
      // 쪽지를 붙인 테이프 조각 둘
      [[196, 84], [296, 80]].forEach(([x, y]) => P.wash([[x - 6, y - 2], [x + 8, y - 4], [x + 9, y + 3], [x - 5, y + 5]], '#fff8d8', { a: 0.55, mode: 'source-over', amp: 0.3, edge: 0, gran: 0 }));
    }
    // 마지막 라면 한 봉지: 옆으로 누워 있다 (빨간 봉지, 노란 띠, 상표 자리는 흐린 띠)
    { const px = 112, py = 100, w = 54, h = 20;
      const bag = smooth([[px, py + 2], [px + 4, py], [px + w - 4, py - 1], [px + w, py + 3], [px + w + 1, py + h - 3], [px + w - 4, py + h + 1], [px + 4, py + h], [px - 1, py + h - 3]], true, 3);
      P.wash(bag.map(([x, y]) => [x + 2, y + 3]), '#2a2436', { a: 0.22, amp: 0.6, edge: 0 });
      fill(bag, '#d8383c', { a: 0.95 }); line(bag, { w: 0.9, closed: true });
      P.base(R(px + 4, py + 5, w - 8, 9), '#f6d048', 0.3); line(R(px + 4, py + 5, w - 8, 9), { w: 0.5, closed: true, a: 0.5 });
      P.wash(R(px + 7, py + 7.5, 20, 4), '#8a7a60', { a: 0.45, amp: 0.3, edge: 0 });   // 상표 자리
      P.base(El(px + w - 13, py + 10, 7, 6, 14), '#fbf5e6', 0.3); line(El(px + w - 13, py + 10, 7, 6, 14), { w: 0.6, closed: true });   // 그릇 속 면 그림
      for (let k = 0; k < 3; k++) line(smooth([[px + w - 18 + k * 3, py + 7], [px + w - 17 + k * 3, py + 10], [px + w - 19 + k * 3, py + 13]], false, 2), { w: 0.6, a: 0.8, c: '#d08a30', gap: 0 });
      P.text('RAMEN', px + 7, py + 18.5, NOTO(700, 5), '#fff8e0', { mode: 'source-over', a: 0.9 });
      for (let k = 0; k < 3; k++) line([[px + 3 + k * 2, py + 1], [px + 3 + k * 2, py + h - 1]], { w: 0.4, a: 0.4, c: '#ffffff' });   // 봉지 주름(빛)
      P.wash([[px + 6, py + 1], [px + 30, py], [px + 24, py + 5], [px + 8, py + 5]], '#ffffff', { a: 0.35, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
    }
    // 선반 위 부스러기와 종잇조각
    [[60, 70], [250, 158], [120, 160], [300, 114]].forEach(([x, y]) => { P.wash(El(x, y, 2.2, 1.2, 8), '#b8ac98', { a: 0.6, amp: 0.2, edge: 0 }); line([[x - 3, y + 1], [x + 3, y]], { w: 0.4, a: 0.4 }); });

    // ── 오른쪽 앞: 뒤통수를 긁는 손님 (붉은 곱슬머리, 올리브색 점퍼, 장바구니) ──
    { const cx = 292, HY = 150;   // 머리 중심
      const SK = '#f4cfb0', SKD = '#d8a080';
      // 몸통
      const body = smooth([[cx - 46, H + 6], [cx - 44, 196], [cx - 36, 184], [cx - 18, 178], [cx + 14, 178], [cx + 34, 186], [cx + 44, 200], [cx + 48, H + 6]], true, 4);
      fill(body, '#5f7a4a', { a: 0.95 }); P.wash(smooth([[cx + 10, 178], [cx + 34, 186], [cx + 44, 200], [cx + 48, H + 6], [cx + 22, H + 6], [cx + 18, 200]], true, 3), '#2e4228', { a: 0.4, amp: 0.8, edge: 0.2 }); line(body, { w: 1.1, closed: true });
      line([[cx - 2, 182], [cx - 2, H]], { w: 0.6, a: 0.4, c: '#2e4228' });   // 등솔기
      // 목
      fill([[cx - 7, 170], [cx + 7, 170], [cx + 8, 182], [cx - 8, 182]], SK, { a: 0.7 });
      // 머리(뒤통수): 붉은 곱슬머리 덩이
      const head = El(cx, HY, 19, 21, 22); P.base(head, '#c05a30', 0.6);
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, r = 16 + (i % 3) * 2.6; P.dab(cx + Math.cos(a) * r, HY + Math.sin(a) * r * 1.08, 5.5, 5, i % 2 ? '#a8461f' : '#d8703c', 0.75); }
      for (let i = 0; i < 10; i++) P.dab(cx - 8 + (i % 5) * 4.2, HY - 8 + Math.floor(i / 5) * 9, 4.6, 4, '#d8703c', 0.6);
      P.ink(El(cx, HY, 19.5, 21.5, 24), { c: INK, w: 0.9, closed: true, wob: 1.6, gap: 0.08 });
      // 왼팔(화면 오른쪽): 올려서 뒤통수를 긁는다 — 팔뚝이 어깨에서 머리 옆으로 올라간다
      const arm = smooth([[cx + 26, 190], [cx + 42, 180], [cx + 50, 160], [cx + 46, 142], [cx + 32, 132], [cx + 22, 140], [cx + 34, 150], [cx + 36, 172], [cx + 18, 188]], true, 3);
      fill(arm, '#5f7a4a', { a: 0.95 }); line(arm, { w: 1, closed: true });
      line([[cx + 24, 140], [cx + 34, 150]], { w: 0.8, a: 0.6, c: '#2e4228' });   // 소매 끝
      // 손: 손바닥이 머리 오른쪽 위를 덮고, 손가락 넷이 정수리 쪽 곱슬머리 속으로 벌어진다 (머리보다 나중에 그려 위에 있다)
      const px = cx + 14, py = HY - 8;
      const palm = smooth([[px + 10, py + 10], [px + 12, py - 2], [px + 6, py - 8], [px - 4, py - 8], [px - 10, py - 2], [px - 8, py + 8], [px, py + 12]], true, 3);
      P.base(palm, SK, 0.4); P.wash(palm, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(palm, { w: 0.9, closed: true });
      [[px - 8, py - 4, cx - 6, HY - 20], [px - 4, py - 7, cx - 1, HY - 26], [px + 3, py - 8, cx + 7, HY - 28], [px + 9, py - 5, cx + 15, HY - 25]].forEach(([x0, y0, x1, y1]) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 2.6, ny = dx / L * 2.6; const f = smooth([[x0 + nx, y0 + ny], [x1 + nx * 0.8, y1 + ny * 0.8], [x1 - nx * 0.8, y1 - ny * 0.8], [x0 - nx, y0 - ny]], true, 2); P.base(f, SK, 0.3); P.wash(f, SKD, { a: 0.25, amp: 0.3, edge: 0.3 }); line(f, { w: 0.8, closed: true }); });
      // 오른팔(화면 왼쪽): 내려서 장바구니를 든다
      const arm2 = smooth([[cx - 36, 186], [cx - 46, 200], [cx - 52, 224], [cx - 44, 226], [cx - 36, 206], [cx - 28, 194]], true, 3);
      fill(arm2, '#5f7a4a', { a: 0.95 }); line(arm2, { w: 1, closed: true });
      P.base(El(cx - 48, 228, 5, 5.5, 12), SK, 0.4); line(El(cx - 48, 228, 5, 5.5, 12), { w: 0.8, closed: true });
      // 장바구니: 빨간 바구니에 우유 한 팩만
      const bask = [[cx - 84, 212], [cx - 40, 214], [cx - 44, 240], [cx - 82, 240]];
      line([[cx - 76, 214], [cx - 70, 228]], { w: 1.4, c: '#8a2a2a' }); line([[cx - 48, 215], [cx - 50, 229]], { w: 1.4, c: '#8a2a2a' });
      fill(R(cx - 86, 204, 20, 18), '#eef2f8', { a: 0.9 }); line(R(cx - 86, 204, 20, 18), { w: 0.7, closed: true }); P.wash(R(cx - 84, 208, 16, 4), '#5a8ad0', { a: 0.6, amp: 0.3, edge: 0 });   // 우유
      fill(bask, '#c8403c', { a: 0.95 }); line(bask, { w: 1, closed: true });
      for (let k = 1; k < 6; k++) line([[cx - 84 + k * 7, 216], [cx - 82 + k * 6.5, 238]], { w: 0.5, a: 0.4, c: '#ffffff' });
      line([[cx - 84, 220], [cx - 44, 221]], { w: 0.5, a: 0.4, c: '#ffffff' });
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 형광등 깜빡임: 선반 윗부분에 흰 띠
      { const a = 0.05 + 0.05 * Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 1.1)); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(SX, TOP, SW, 44); fg.globalAlpha = 1; }
      // 쪽지와 라면이 가장 밝다 (숨 쉬는 빛)
      { const a = 0.07 + 0.06 * Math.sin(t * 1.6); fg.globalAlpha = a; fg.fillStyle = '#fff6d8'; fg.beginPath(); fg.ellipse(210, 104, 110, 30, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 머리 위 물음표가 까딱인다
      { const d = Math.sin(t * 2.2) * 2; fg.globalAlpha = 0.85; fg.fillStyle = INK; fg.font = '700 14px Gaegu, "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.fillText('?', 328, 126 + d); fg.globalAlpha = 1; }
      // 긁는 손: 손끝이 좌우로 움직인다 (머리칼 위의 흰 떨림)
      { const d = Math.sin(t * 9) * 1.6; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(302 + d, 128, 10, 2); fg.globalAlpha = 1; }
      // 가격표 하나가 팔랑인다
      { const d = Math.sin(t * 3.1) * 1.2; fg.globalAlpha = 0.3; fg.fillStyle = '#ffffff'; fg.fillRect(206, TIERS[0] + 6 + d, 28, 2); fg.globalAlpha = 1; }
      // 먼지
      for (let i = 0; i < 6; i++) { const u = (t * 0.05 + i * 0.17) % 1; fg.globalAlpha = 0.2 + 0.2 * Math.sin(t + i); fg.fillStyle = '#ffffff'; fg.fillRect(40 + i * 52 + Math.sin(t * 0.5 + i) * 4, 30 + u * 160, 1.3, 1.3); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.emptyAisle = { w: 358, h: 240, setup: emptyAisle };
})(typeof globalThis !== 'undefined' ? globalThis : this);
