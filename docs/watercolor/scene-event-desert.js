// 이벤트 한 컷: 원유 할인 계약 (전용 그림, crude-deal). 수채화 펜 담채판, 358×240.
//   desertSign: 노을 진 사막의 유전. 드럼통을 책상 삼아 "원유 공급 계약 / 10년"에 서명하는 양복 차림의 한국 회사원(땀을 뻘뻘)과,
//   마주 선 흰 옷의 산유국 사람(얼굴은 두건 그늘). 지평선에 펌프잭(석유 펌프) 실루엣과 커다란 해.
// 읽혀야 하는 것: ① 드럼통 위의 계약서 "원유 공급 계약 / 10년 / 할인" ② 서명하는 손과 땀 ③ 사막과 펌프잭.
// 구도 (ART_RULES.md "사람 사건"): 두 사람 허리 위, 머리 36~40칸. 가장 밝은 곳은 계약서 종이와 해. 회사·나라 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#3a2a2e';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function desertSign(canvases, dpr) {
    const W = 358, H = 240, seed = 751;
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

    // ── 하늘: 노을 (위는 보라, 지평선은 주황) → 모래 ──
    const HZ = 128;
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 2, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a4a8a'); g.addColorStop(0.28, '#c86a6a'); g.addColorStop(0.5, '#f0a05a'); g.addColorStop(0.54, '#d8a060'); g.addColorStop(0.75, '#c88a4a'); g.addColorStop(1, '#9a6030'); return g; } });
    // 해: 지평선에 반쯤 걸린 큰 해
    P.wash(El(292, HZ - 2, 44, 44, 36), '#ffe6a0', { a: 0.5, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(El(292, HZ - 2, 28, 28, 32), '#ffdc8a', 1); P.wash(El(292, HZ - 2, 28, 28, 32), '#ffb860', { a: 0.5, amp: 1, edge: 0.2, gran: 0.1 });
    for (let k = 0; k < 4; k++) P.wash([[200, 50 + k * 16], [354, 46 + k * 16], [354, 50 + k * 16], [200, 56 + k * 16]], '#f8c080', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 얇은 구름 띠
    // 먼 모래 언덕과 펌프잭 실루엣
    const dune = smooth([[4, HZ + 2], [60, HZ - 6], [130, HZ + 4], [200, HZ - 3], [280, HZ + 3], [354, HZ - 2], [354, HZ + 30], [4, HZ + 30]], true, 4);
    fill(dune, '#b87a3c', { a: 0.9, gran: 0.1 });
    function jack(x, y, s, up) {   // 펌프잭: 받침 삼각 + 시소 팔 + 머리
      const c = '#3a2420';
      fill([[x - 10 * s, y], [x + 10 * s, y], [x, y - 26 * s]], c, { a: 0.95 }); line([[x - 10 * s, y], [x, y - 26 * s], [x + 10 * s, y]], { w: 0.8, c });
      const a = up ? -0.18 : 0.14, L = 30 * s; const ax = x - Math.cos(a) * L, ay = y - 26 * s - Math.sin(a) * L, bx = x + Math.cos(a) * L * 0.8, by = y - 26 * s + Math.sin(a) * L * 0.8;
      line([[ax, ay], [bx, by]], { w: 2.2 * s, c, gap: 0 }); fill(smooth([[ax - 6 * s, ay - 6 * s], [ax + 2 * s, ay - 8 * s], [ax + 4 * s, ay + 4 * s], [ax - 6 * s, ay + 6 * s]], true, 2), c, { a: 0.95 });
      line([[bx, by], [bx + 4 * s, y - 4 * s]], { w: 1.4 * s, c, gap: 0 }); fill(El(bx + 4 * s, y - 2 * s, 7 * s, 5 * s, 12), c, { a: 0.95 });
      line([[ax, ay], [ax - 1 * s, y]], { w: 0.9 * s, c, gap: 0 });
    }
    jack(40, HZ + 1, 1, true); jack(96, HZ - 2, 0.8, false); jack(156, HZ + 2, 0.6, true);
    // 멀리 유조 탱크와 불꽃탑(플레어)
    fill(El(214, HZ - 1, 12, 5, 16), '#5a3a30', { a: 0.9 }); fill(R(202, HZ - 11, 24, 10), '#6a4a3a', { a: 0.9 }); line(R(202, HZ - 11, 24, 10), { w: 0.7, closed: true });
    line([[236, HZ], [236, HZ - 30]], { w: 1.2, c: '#3a2420' }); P.wash(El(236, HZ - 36, 5, 8, 12), '#ffb040', { a: 0.8, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    // 낙타 한 마리 (아주 작게)
    { const x = 330, y = HZ - 2; fill(smooth([[x - 8, y], [x - 7, y - 7], [x - 2, y - 10], [x + 4, y - 9], [x + 8, y - 5], [x + 9, y]], true, 2), '#3a2420', { a: 0.95 }); line([[x + 7, y - 7], [x + 10, y - 13], [x + 12, y - 11]], { w: 1.2, c: '#3a2420', gap: 0 }); for (const dx of [-6, -2, 3, 7]) line([[x + dx, y], [x + dx, y + 5]], { w: 1, c: '#3a2420', gap: 0 }); }
    // 모래 결
    for (let k = 0; k < 12; k++) { const y = HZ + 36 + k * 9 + k * k * 0.4; line(smooth([[4, y], [90 + k * 5, y - 4], [200, y + 2], [354, y - 3]], false, 4), { c: '#7a4a24', w: 0.7, a: 0.28, gap: 0.3, wob: 1 }); }
    P.wash(R(4, HZ + 30, 350, 110), '#8a5430', { a: 0.3, amp: 1, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, HZ + 30, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#6a3a1a'); return g; } });

    // ── 드럼통 책상 (가운데 아래) ──
    const DX = 180, DY = 170;
    P.wash(El(DX + 20, DY + 50, 70, 10, 24), '#3a1c10', { a: 0.35, amp: 1.5, edge: 0 });   // 그림자 (해가 오른쪽 뒤)
    fill(R(DX - 44, DY, 88, 70), '#9a3a30', { a: 0.95, grad: (t) => { const g = t.createLinearGradient(DX - 44, 0, DX + 44, 0); g.addColorStop(0, '#5a1e18'); g.addColorStop(0.5, '#b8463a'); g.addColorStop(1, '#7a2a22'); return g; } });
    line([[DX - 44, DY], [DX - 44, H]], { w: 1 }); line([[DX + 44, DY], [DX + 44, H]], { w: 1 });
    for (const y of [DY + 22, DY + 46]) { line([[DX - 44, y], [DX + 44, y]], { w: 1.4 }); line([[DX - 44, y + 2], [DX + 44, y + 2]], { w: 0.6, a: 0.5 }); }
    const top = El(DX, DY, 44, 12, 30); fill(top, '#c8584a', { a: 0.95 }); line(top, { w: 1, closed: true });
    line(El(DX, DY, 36, 9, 26), { w: 0.7, closed: true, a: 0.5 });
    P.text('OIL', DX + 2, DY + 40, NOTO(700, 10), '#f4e0b0', { mode: 'source-over', a: 0.75, align: 'center' });
    // 계약서 (드럼통 위, 그림에서 가장 밝다)
    const paper = [[DX - 44, DY - 10], [DX + 42, DY - 18], [DX + 50, DY + 10], [DX - 36, DY + 18]];
    P.wash(paper.map(([x, y]) => [x + 2, y + 3]), '#3a1c10', { a: 0.3, amp: 1, edge: 0 });
    P.base(paper, '#fffdf4', 0.6); P.wash(paper, '#f8f0dc', { a: 0.2, amp: 0.6, gran: 0.1 }); line(paper, { w: 1, closed: true });
    P.ctx.save(); P.ctx.translate(DX + 3, DY); P.ctx.rotate(-0.09);
    P.text('원유 공급 계약', 0, -5, NOTO(700, 8.5), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('10년', -16, 8, NOTO(700, 9.5), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('할인', 16, 8, NOTO(700, 9.5), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    line([[-34, 13], [34, 13]], { w: 0.5, a: 0.4 }); line([[-30, -14], [30, -14]], { w: 0.5, a: 0.4 });
    P.ctx.restore();

    // ── 왼쪽: 흰 옷의 산유국 사람 (4분의 3 뒷모습, 얼굴은 두건 그늘) ──
    { const cx = 92, cy = 86;
      const robe = smooth([[cx - 48, H + 6], [cx - 46, 150], [cx - 38, 118], [cx - 20, 106], [cx + 4, 104], [cx + 26, 110], [cx + 38, 128], [cx + 42, 160], [cx + 44, H + 6]], false, 4);
      fill(robe, '#f4f0e6', { a: 0.95 }); line(robe, { w: 1.1 });
      P.wash(smooth([[cx - 44, 130], [cx - 30, 112], [cx - 10, 106], [cx - 14, H], [cx - 46, H]], true, 3), '#c8b8a8', { a: 0.4, amp: 0.8, edge: 0.2, gran: 0.06 });   // 해를 등진 쪽 그늘
      for (let k = 0; k < 4; k++) line(smooth([[cx - 30 + k * 16, 118], [cx - 32 + k * 16, 170], [cx - 30 + k * 16, H]], false, 3), { w: 0.6, a: 0.35 });   // 옷 주름
      // 두건: 흰 천이 머리를 덮고 어깨로 흘러내림, 검은 띠
      const gh = smooth([[cx - 26, 120], [cx - 26, 84], [cx - 16, 62], [cx + 2, 56], [cx + 20, 62], [cx + 28, 84], [cx + 30, 120], [cx + 10, 112], [cx - 8, 114]], true, 4);
      fill(gh, '#fbf9f2', { a: 0.95 }); line(gh, { w: 1, closed: true });
      P.wash(smooth([[cx - 24, 84], [cx - 10, 66], [cx + 10, 66], [cx - 2, 118], [cx - 22, 118]], true, 3), '#d8ccc0', { a: 0.4, amp: 0.8, edge: 0.2, gran: 0.06 });
      // 얼굴: 두건 틈으로 보이는 4분의 3 옆얼굴 (눈은 그늘, 턱수염)
      const face = smooth([[cx - 4, 74], [cx + 10, 72], [cx + 20, 82], [cx + 20, 98], [cx + 12, 108], [cx - 2, 108], [cx - 8, 96], [cx - 8, 82]], true, 4);
      P.base(face, '#b8805a', 0.4); P.wash(face, '#8a5a3a', { a: 0.45, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(cx - 8, 0, cx + 20, 0); g.addColorStop(0, '#6a4028'); g.addColorStop(1, '#c08a62'); return g; } }); line(face, { w: 0.9, closed: true });
      P.wash(smooth([[cx - 6, 80], [cx + 18, 78], [cx + 16, 70], [cx - 6, 72]], true, 2), '#3a2a2e', { a: 0.5, amp: 0.6, edge: 0 });   // 두건 그늘이 눈을 덮는다
      fill(smooth([[cx - 4, 98], [cx + 12, 98], [cx + 16, 104], [cx + 10, 112], [cx - 2, 112], [cx - 8, 104]], true, 3), '#2a2024', { a: 0.9 });   // 턱수염
      line(smooth([[cx + 16, 86], [cx + 20, 92], [cx + 16, 94]], false, 2), { w: 0.8, a: 0.8 });   // 코
      fill(El(cx + 2, 70, 26, 5, 20), '#1a1a22', { a: 0.95 }); fill(El(cx + 2, 76, 26, 4, 20), '#1a1a22', { a: 0.95 });   // 검은 띠 두 줄
      // 두 손은 배 앞에 모았다 (서명을 기다린다)
      const sl = smooth([[cx - 10, 150], [cx + 4, 146], [cx + 30, 150], [cx + 34, 176], [cx + 10, 184], [cx - 12, 176]], true, 3); fill(sl, '#f4f0e6', { a: 0.95 }); line(sl, { w: 0.9, closed: true });
      const hand = smooth([[cx - 2, 164], [cx + 10, 158], [cx + 26, 162], [cx + 28, 174], [cx + 14, 180], [cx - 2, 176]], true, 3);
      P.base(hand, '#b8805a', 0.4); P.wash(hand, '#8a5a3a', { a: 0.4, amp: 0.5 }); line(hand, { w: 0.9, closed: true });
      line([[cx + 4, 166], [cx + 20, 164]], { w: 0.7, a: 0.6 }); line([[cx + 4, 171], [cx + 20, 169]], { w: 0.7, a: 0.6 });
    }

    // ── 오른쪽: 양복 차림의 회사원 (4분의 3 앞모습, 땀을 흘리며 서명) ──
    { const cx = 266, cy = 84;
      const suit = smooth([[cx - 44, H + 6], [cx - 42, 160], [cx - 36, 126], [cx - 22, 112], [cx - 4, 108], [cx + 20, 112], [cx + 36, 128], [cx + 44, 164], [cx + 46, H + 6]], false, 4);
      fill(suit, '#2a3050', { a: 0.97 }); line(suit, { w: 1.1 });
      P.wash(smooth([[cx + 10, 112], [cx + 36, 128], [cx + 44, H], [cx + 4, H]], true, 3), '#ffb060', { a: 0.22, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 해를 받는 쪽
      const shirt = smooth([[cx - 14, 112], [cx - 2, 108], [cx + 10, 112], [cx + 6, 150], [cx - 2, 160], [cx - 10, 150]], true, 3); P.base(shirt, '#f8f6f0', 0.4); P.wash(shirt, '#e0dcd4', { a: 0.3, amp: 0.5 }); line(shirt, { w: 0.8, closed: true, a: 0.7 });
      const tie = smooth([[cx - 4, 114], [cx + 2, 114], [cx + 5, 140], [cx + 1, 156], [cx - 4, 140]], true, 3); fill(tie, '#b8303a', { a: 0.95 }); line(tie, { w: 0.7, closed: true });
      line([[cx - 16, 112], [cx - 4, 116], [cx + 10, 112]], { w: 0.8 });
      const neck = smooth([[cx - 9, 112], [cx - 8, 100], [cx + 8, 100], [cx + 9, 112]], true, 3); P.base(neck, '#f0c8a8', 0.4); P.wash(neck, '#d49878', { a: 0.4, amp: 0.5 });
      const face = smooth([[cx - 18, 70], [cx - 6, 60], [cx + 10, 60], [cx + 20, 72], [cx + 20, 92], [cx + 12, 104], [cx - 6, 106], [cx - 18, 94]], true, 4);
      P.base(face, '#f4caa6', 0.5); P.wash(face, '#e0a888', { a: 0.4, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(cx - 18, 0, cx + 20, 0); g.addColorStop(0, '#d49878'); g.addColorStop(1, '#f8d8b8'); return g; } }); line(face, { w: 1, closed: true });
      const hair = smooth([[cx - 20, 78], [cx - 20, 64], [cx - 10, 54], [cx + 8, 52], [cx + 22, 60], [cx + 22, 74], [cx + 10, 66], [cx - 4, 68], [cx - 14, 76]], true, 4);
      fill(hair, '#1e1a22', { a: 0.97 }); line(hair, { w: 1, closed: true }); P.wash(El(cx + 8, 60, 8, 4, 12), '#5a5a6a', { a: 0.5, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
      // 표정: 찡그린 눈썹, 눈은 아래(계약서), 꾹 다문 입, 볼 홍조
      line([[cx - 12, 78], [cx - 4, 80]], { w: 1.2, gap: 0 }); line([[cx + 6, 80], [cx + 14, 78]], { w: 1.2, gap: 0 });
      fill(El(cx - 8, 86, 2, 1.6, 8), '#1a1a22', { a: 1 }); fill(El(cx + 10, 86, 2, 1.6, 8), '#1a1a22', { a: 1 });
      P.wash(El(cx - 12, 94, 4, 2.5, 10), '#f08080', { a: 0.5, amp: 0.3, edge: 0 }); P.wash(El(cx + 14, 94, 4, 2.5, 10), '#f08080', { a: 0.5, amp: 0.3, edge: 0 });
      line(smooth([[cx - 4, 98], [cx + 2, 99], [cx + 8, 97]], false, 2), { w: 1, gap: 0 });
      // 땀방울 (고정 둘, 더는 frame)
      for (const [sx, sy] of [[cx + 20, 76], [cx - 18, 84]]) { P.base(El(sx, sy, 2.2, 3, 10), '#dff2ff', 0.2); line(El(sx, sy, 2.2, 3, 10), { w: 0.6, closed: true, c: '#5a8ab8', a: 0.8 }); }
      // 왼팔(가까운 쪽)이 드럼통 위로 내려와 펜을 쥔다
      const arm = smooth([[cx - 36, 134], [cx - 44, 158], [cx - 54, 180], [cx - 62, 192], [cx - 50, 198], [cx - 38, 186], [cx - 26, 164], [cx - 24, 146]], true, 4);
      fill(arm, '#2a3050', { a: 0.97 }); line(arm, { w: 1, closed: true });
      P.wash(smooth([[cx - 60, 184], [cx - 50, 180], [cx - 46, 190], [cx - 56, 196]], true, 2), '#f8f6f0', { a: 0.9, amp: 0.3, edge: 0.3 });   // 소맷단
      const hand = smooth([[cx - 60, 186], [cx - 72, 180], [cx - 84, 184], [cx - 84, 196], [cx - 70, 202], [cx - 56, 198]], true, 3);
      P.base(hand, '#f4caa6', 0.4); P.wash(hand, '#d49878', { a: 0.4, amp: 0.5 }); line(hand, { w: 0.9, closed: true });
      line([[cx - 80, 188], [cx - 70, 190]], { w: 0.6, a: 0.6 }); line([[cx - 80, 193], [cx - 70, 195]], { w: 0.6, a: 0.6 });
      line([[cx - 80, 184], [cx - 92, 172]], { w: 2, c: '#1a1a22', gap: 0 }); line([[cx - 92, 172], [cx - 96, 168]], { w: 1, c: '#c8a040', gap: 0 });   // 펜 (끝이 계약서 아래쪽에 닿는다)
      line(smooth([[cx - 98, 166], [cx - 104, 170], [cx - 100, 174]], false, 2), { w: 0.8, c: '#1a1a2c', gap: 0, a: 0.8 });   // 서명 시작
      // 오른손: 손수건으로 이마를 닦는다
      const hk = smooth([[cx + 26, 66], [cx + 40, 60], [cx + 50, 72], [cx + 44, 86], [cx + 30, 84]], true, 3); P.base(hk, '#fbfaf2', 0.4); P.wash(hk, '#dfe8f0', { a: 0.3, amp: 0.6 }); line(hk, { w: 0.9, closed: true });
      const h2 = smooth([[cx + 34, 80], [cx + 48, 78], [cx + 56, 90], [cx + 50, 104], [cx + 36, 102], [cx + 30, 90]], true, 3); P.base(h2, '#f4caa6', 0.4); P.wash(h2, '#d49878', { a: 0.4, amp: 0.5 }); line(h2, { w: 0.9, closed: true });
      const a2 = smooth([[cx + 36, 100], [cx + 54, 100], [cx + 52, 130], [cx + 38, 134]], true, 3); fill(a2, '#2a3050', { a: 0.97 }); line(a2, { w: 1, closed: true });
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 해무리가 숨 쉰다
      { fg.globalAlpha = 0.1 + 0.06 * Math.sin(t * 0.8); fg.fillStyle = '#ffe6a0'; fg.beginPath(); fg.arc(292, HZ - 2, 60, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 펌프잭 머리가 천천히 끄덕인다 (흰 종이 위에 어두운 점으로 머리 위치를 덧그림)
      fg.fillStyle = '#3a2420';
      [[40, HZ + 1, 1, 0], [96, HZ - 2, 0.8, 2], [156, HZ + 2, 0.6, 4]].forEach(([x, y, s, ph]) => { const d = Math.sin(t * 0.9 + ph) * 4 * s; fg.globalAlpha = 0.5; fg.beginPath(); fg.ellipse(x - 26 * s, y - 32 * s + d, 5 * s, 4 * s, 0, 0, 6.28); fg.fill(); });
      fg.globalAlpha = 1;
      // 플레어 불꽃
      { const h = 8 + Math.sin(t * 7) * 2 + Math.sin(t * 11) * 1.5; fg.globalAlpha = 0.8; fg.fillStyle = '#ffc040'; fg.beginPath(); fg.ellipse(236, HZ - 34 - h / 2, 4, h, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 아지랑이: 지평선 위 가는 띠가 흔들린다
      for (let i = 0; i < 5; i++) { fg.globalAlpha = 0.08; fg.fillStyle = '#ffffff'; fg.fillRect(4 + Math.sin(t * 2 + i) * 3, HZ - 14 + i * 3, 350, 1.2); }
      fg.globalAlpha = 1;
      // 땀이 흘러내린다 (4초마다 한 방울)
      { const u = (t % 4) / 4; fg.globalAlpha = 0.9 * (1 - u * 0.5); fg.fillStyle = '#dff2ff'; fg.strokeStyle = '#5a8ab8'; fg.lineWidth = 0.6; fg.beginPath(); fg.ellipse(266 + 18, 70 + u * 26, 2, 2.8, 0, 0, 6.28); fg.fill(); fg.stroke(); fg.globalAlpha = 1; }
      // 펜 끝이 떨린다 (서명 중)
      { const d = Math.sin(t * 9) * 0.8; fg.globalAlpha = 0.6; fg.strokeStyle = '#1a1a2c'; fg.lineWidth = 0.8; fg.beginPath(); fg.moveTo(166, 174 + d); fg.lineTo(172 + Math.sin(t * 3) * 3, 173 + d); fg.stroke(); fg.globalAlpha = 1; }
      // 바람에 날리는 모래 알갱이
      for (let i = 0; i < 10; i++) { const u = (t * 0.25 + i * 0.1) % 1; fg.globalAlpha = 0.35; fg.fillStyle = '#f0d0a0'; fg.fillRect(4 + u * 350, 150 + (i * 23) % 80 + Math.sin(t * 2 + i) * 2, 2.5, 1); }
      fg.globalAlpha = 1;
      // 흰 옷자락이 바람에 살랑인다
      { const d = Math.sin(t * 1.6) * 2; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.fillRect(44 + d, 200, 10, 36); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.desertSign = { w: 358, h: 240, setup: desertSign };
})(typeof globalThis !== 'undefined' ? globalThis : this);
