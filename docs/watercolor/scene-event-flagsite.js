// 이벤트 한 컷: 배터리 공급 협상 (전용 그림, battery-supply). 수채화 펜 담채판, 358×240.
//   flagSite: 큰나라의 붉은 흙 공장 부지. 바람에 펄럭이는 깃발 하나(회사 이름 자리는 흐린 띠)가 화면 왼쪽을 크게 차지하고,
//   멀리 완성차 공장의 거대한 상자 건물과 굴뚝, 가운데 불도저와 빨간 리본을 단 측량 말뚝, 오른쪽 앞에서 안전모 쓴 사람이 그 깃발을 폰으로 찍는다.
//   "깃발 사진이 돈다" — 소문·계약·불발 세 단계에 같은 사진.
// 읽혀야 하는 것: ① 황무지에 꽂힌 깃발 ② 멀리 공장 ③ 그 깃발을 찍는 폰. 네 귀퉁이에 카메라 초점 틀.
// 구도 (ART_RULES.md "큰 사건"·"멀리서 그릴 때"): 주인공은 깃발(화면 높이 3분의 2), 사람은 작게, 앞·중간·뒤 세 겹. 가장 밝은 곳은 깃발 천.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#3a2a2e';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function flagSite(canvases, dpr) {
    const W = 358, H = 240, seed = 781;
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

    // ── 큰 하늘 (파랑 → 뿌연 지평선) 과 붉은 흙 ──
    const HZ = 118;
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.75, amp: 3, seg: 9, blooms: 2, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4a86c8'); g.addColorStop(0.4, '#9ac4e4'); g.addColorStop(0.49, '#d8dcd8'); g.addColorStop(0.5, '#c87a4a'); g.addColorStop(0.75, '#b8683a'); g.addColorStop(1, '#8a4a28'); return g; } });
    // 구름: 종이색 덩이 둘
    P.cloud([[70, 40, 16], [92, 32, 20], [116, 38, 15], [136, 44, 10]], { inkC: '#8aa0c0' });
    P.cloud([[250, 30, 11], [268, 24, 15], [286, 30, 10]], { inkC: '#8aa0c0' });
    // 멀리: 완성차 공장 (거대한 상자 건물, 굴뚝, 급수탑). 이름 자리는 빈 판
    { const y = HZ;
      fill(R(150, y - 26, 150, 26), '#c8c4c0', { a: 0.9 }); line(R(150, y - 26, 150, 26), { w: 0.8, a: 0.7 });
      fill(R(300, y - 20, 40, 20), '#b8b4b0', { a: 0.9 }); line(R(300, y - 20, 40, 20), { w: 0.8, a: 0.7 });
      for (let x = 156; x < 296; x += 12) line([[x, y - 26], [x, y]], { w: 0.5, a: 0.3, c: '#6a6a7a' });
      P.base(R(192, y - 20, 60, 8), '#eef0f4', 0.2); line(R(192, y - 20, 60, 8), { w: 0.6, closed: true, a: 0.6 }); P.wash(R(198, y - 18, 48, 4), '#9a9aa8', { a: 0.4, amp: 0.3, edge: 0 });
      for (const x of [170, 182]) { fill(R(x - 2, y - 52, 5, 26), '#9a9aa4', { a: 0.9 }); line(R(x - 2, y - 52, 5, 26), { w: 0.6, closed: true, a: 0.6 }); }
      fill(El(318, y - 42, 9, 6, 14), '#a8a8b0', { a: 0.9 }); line([[318, y - 36], [318, y - 20]], { w: 1, a: 0.6 });   // 급수탑
      P.wash(R(140, y - 60, 220, 62), '#d8dcd8', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 먼지 아지랑이로 멀어 보이게
    }
    // 중간: 흙더미, 불도저, 측량 말뚝들
    const mound = smooth([[4, HZ + 14], [60, HZ + 2], [120, HZ + 10], [200, HZ + 4], [280, HZ + 12], [354, HZ + 6], [354, HZ + 40], [4, HZ + 40]], true, 4);
    fill(mound, '#b86a3a', { a: 0.9, gran: 0.12 });
    { const bx = 230, by = HZ + 18;   // 불도저 (노랑)
      fill([[bx - 22, by], [bx - 22, by - 14], [bx - 8, by - 14], [bx - 6, by - 24], [bx + 8, by - 24], [bx + 10, by - 14], [bx + 20, by - 14], [bx + 20, by]], '#e8b020', { a: 0.95 }); line([[bx - 22, by], [bx - 22, by - 14], [bx - 8, by - 14], [bx - 6, by - 24], [bx + 8, by - 24], [bx + 10, by - 14], [bx + 20, by - 14], [bx + 20, by]], { w: 0.8 });
      fill(R(bx - 26, by - 4, 50, 8), '#3a3a44', { a: 0.95 }); for (let x = bx - 24; x < bx + 22; x += 6) line([[x, by - 4], [x, by + 4]], { w: 0.6, c: '#8a8a94', gap: 0 });
      fill([[bx + 20, by - 10], [bx + 36, by - 14], [bx + 38, by + 2], [bx + 22, by + 2]], '#c89020', { a: 0.95 }); line([[bx + 20, by - 10], [bx + 36, by - 14], [bx + 38, by + 2], [bx + 22, by + 2]], { w: 0.8, closed: true });
      P.base(R(bx - 4, by - 22, 10, 7), '#bcd8f0', 0.2); }
    for (const [x, y] of [[120, HZ + 30], [170, HZ + 26], [300, HZ + 34], [330, HZ + 28], [90, HZ + 44]]) { line([[x, y], [x, y - 14]], { w: 1.4, c: '#e8e0c8', gap: 0 }); fill([[x, y - 14], [x + 8, y - 12], [x, y - 9]], '#d83030', { a: 0.95 }); }   // 측량 말뚝 + 빨간 리본
    // 앞 땅: 바퀴 자국과 돌
    P.wash(R(4, HZ + 40, 350, 100), '#a85a30', { a: 0.3, amp: 1, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, HZ + 40, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#6a3418'); return g; } });
    for (let k = 0; k < 2; k++) line(smooth([[200 + k * 14, HZ + 44], [250 + k * 18, HZ + 80], [330 + k * 24, H]], false, 4), { w: 2.4, c: '#7a3a1a', a: 0.35, gap: 0.1 });
    for (let k = 0; k < 14; k++) { const x = 10 + (k * 71) % 340, y = HZ + 50 + (k * 37) % 80; P.dab(x, y, 2 + (k % 3), 1.4, '#6a3418', 0.5); }
    for (let k = 0; k < 5; k++) P.dab(30 + k * 70, HZ + 60 + (k % 2) * 30, 10, 2, '#5a8a3a', 0.45);   // 마른 풀

    // ── 왼쪽: 깃발 (주인공). 깃대는 화면 높이, 천은 오른쪽으로 펄럭인다 ──
    const FX = 60, FT = 14;
    P.wash(El(FX + 10, HZ + 56, 40, 5, 20), '#5a2a14', { a: 0.35, amp: 1.5, edge: 0 });   // 깃대 그림자
    line([[FX, H - 4], [FX, FT]], { w: 3, c: '#4a4a54', gap: 0 }); line([[FX - 1.2, H - 4], [FX - 1.2, FT]], { w: 0.8, c: '#c8c8d0', gap: 0, a: 0.7 });
    fill(El(FX, FT - 2, 4, 4, 10), '#e8c040', { a: 0.95 });
    fill(R(FX - 6, HZ + 50, 12, 6), '#6a6a74', { a: 0.95 }); line(R(FX - 6, HZ + 50, 12, 6), { w: 0.8, closed: true });   // 받침
    const flag = smooth([[FX + 1, FT + 6], [FX + 40, FT + 14], [FX + 80, FT + 2], [FX + 126, FT + 16], [FX + 120, FT + 50], [FX + 128, FT + 80], [FX + 82, FT + 70], [FX + 40, FT + 84], [FX + 1, FT + 76]], true, 4);
    P.wash(flag.map(([x, y]) => [x + 4, y + 8]), '#5a2a14', { a: 0.2, amp: 2, edge: 0 });
    P.base(flag, '#fbfaf4', 0.6); P.wash(flag, '#eef0f4', { a: 0.35, amp: 1.2, edge: 0.3, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(FX, 0, FX + 128, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#c8ccd8'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.8, '#d0d4de'); g.addColorStop(1, '#f4f6fa'); return g; } }); line(flag, { w: 1.1, closed: true });
    // 천 위의 파란 띠 두 줄과 흐린 이름 띠 (회사 이름 자리)
    fill(smooth([[FX + 2, FT + 10], [FX + 40, FT + 18], [FX + 80, FT + 6], [FX + 124, FT + 20], [FX + 123, FT + 30], [FX + 80, FT + 16], [FX + 40, FT + 28], [FX + 2, FT + 20]], true, 3), '#2a5ad8', { a: 0.9 });
    fill(smooth([[FX + 2, FT + 66], [FX + 40, FT + 74], [FX + 82, FT + 60], [FX + 126, FT + 70], [FX + 126, FT + 78], [FX + 82, FT + 68], [FX + 40, FT + 82], [FX + 2, FT + 74]], true, 3), '#2a5ad8', { a: 0.9 });
    P.wash(smooth([[FX + 20, FT + 36], [FX + 48, FT + 42], [FX + 80, FT + 30], [FX + 108, FT + 40], [FX + 108, FT + 52], [FX + 80, FT + 42], [FX + 48, FT + 54], [FX + 20, FT + 48]], true, 3), '#7a7a8a', { a: 0.5, amp: 0.8, edge: 0 });
    line(smooth([[FX + 40, FT + 14], [FX + 42, FT + 84]], false, 3), { w: 0.7, a: 0.35 }); line(smooth([[FX + 80, FT + 2], [FX + 82, FT + 70]], false, 3), { w: 0.7, a: 0.35 });   // 주름

    // ── 오른쪽 앞: 안전모 쓴 사람이 깃발을 찍는다 (뒷모습, 두 손의 폰) ──
    { const cx = 300, cy = 150;
      const body = smooth([[cx - 26, H + 6], [cx - 26, 186], [cx - 20, 166], [cx - 8, 158], [cx + 8, 158], [cx + 20, 166], [cx + 26, 186], [cx + 26, H + 6]], false, 4);
      fill(body, '#3a4060', { a: 0.97 }); line(body, { w: 1.1 });
      for (const y of [184, 192]) line([[cx - 22, y], [cx + 22, y]], { w: 1.4, c: '#e8e860', gap: 0, a: 0.8 });
      const head = El(cx, cy - 4, 12, 13, 18); P.base(head, '#e8bc9a', 0.4); P.wash(head, '#c89070', { a: 0.4, amp: 0.6 }); line(head, { w: 0.9, closed: true });
      const helm = smooth([[cx - 14, cy - 6], [cx - 13, cy - 16], [cx - 6, cy - 22], [cx + 6, cy - 22], [cx + 13, cy - 16], [cx + 14, cy - 6]], true, 3); fill(helm, '#f0d030', { a: 0.95 }); line(helm, { w: 0.9, closed: true }); line([[cx - 16, cy - 6], [cx + 16, cy - 6]], { w: 1.2 });
      // 두 팔이 앞으로(왼쪽 위로) 뻗어 폰을 든다
      const arms = smooth([[cx - 20, 170], [cx - 36, 150], [cx - 48, 140], [cx - 40, 132], [cx - 26, 144], [cx - 8, 160]], true, 3); fill(arms, '#3a4060', { a: 0.97 }); line(arms, { w: 1, closed: true });
      const ph = R(cx - 60, 122, 24, 14); fill(ph, '#1c1a26', { a: 0.97 }); line(ph, { w: 1, closed: true });
      P.base(R(cx - 58, 124, 20, 10), '#9ad0ff', 0.2);
      // 폰 화면 속 작은 깃발 (찍고 있는 것)
      line([[cx - 54, 126], [cx - 54, 133]], { w: 0.8, c: '#4a4a54', gap: 0 }); fill([[cx - 54, 126], [cx - 44, 128], [cx - 54, 131]], '#ffffff', { a: 0.95 });
      const hand = smooth([[cx - 40, 136], [cx - 46, 128], [cx - 40, 122], [cx - 32, 126], [cx - 32, 138]], true, 3); P.base(hand, '#e8bc9a', 0.4); P.wash(hand, '#c89070', { a: 0.4, amp: 0.5 }); line(hand, { w: 0.9, closed: true });
    }
    // 카메라 초점 틀 (네 귀퉁이)
    for (const [x, y, sx, sy] of [[14, 14, 1, 1], [344, 14, -1, 1], [14, 226, 1, -1], [344, 226, -1, -1]]) { line([[x, y + sy * 14], [x, y], [x + sx * 14, y]], { w: 1.6, c: '#ffffff', gap: 0, a: 0.9, wob: 0.1 }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 깃발이 펄럭인다: 천 위를 지나는 밝은 물결과 그늘 물결
      for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k * 0.33) % 1); const x = FX + 6 + u * 116; fg.globalAlpha = 0.16 * (1 - Math.abs(u - 0.5)); fg.fillStyle = k & 1 ? '#5a6a9a' : '#ffffff'; fg.beginPath(); fg.moveTo(x, FT + 8 + Math.sin(u * 6) * 4); fg.lineTo(x + 10, FT + 10 + Math.sin(u * 6) * 4); fg.lineTo(x + 8, FT + 82); fg.lineTo(x - 2, FT + 80); fg.fill(); }
      fg.globalAlpha = 1;
      // 깃발 끝이 흔들린다 (흰 조각이 끝선 밖으로)
      { const d = Math.sin(t * 5) * 3; fg.globalAlpha = 0.9; fg.fillStyle = '#f4f6fa'; fg.beginPath(); fg.moveTo(FX + 126, FT + 24); fg.lineTo(FX + 130 + d, FT + 44); fg.lineTo(FX + 126, FT + 66); fg.fill(); fg.globalAlpha = 1; }
      // 흙먼지가 오른쪽으로 날린다
      for (let i = 0; i < 12; i++) { const u = (t * 0.2 + i * 0.083) % 1; fg.globalAlpha = 0.3 * Math.sin(u * 3.14); fg.fillStyle = '#e8c090'; fg.fillRect(4 + u * 350, HZ + 20 + (i * 29) % 100 + Math.sin(t * 2 + i) * 3, 5, 1.2); }
      fg.globalAlpha = 1;
      // 굴뚝 연기
      for (const x of [170, 182]) for (let k = 0; k < 4; k++) { const u = ((t * 0.18 + k * 0.25 + x * 0.01) % 1); fg.globalAlpha = 0.35 * (1 - u); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x + u * 14, HZ - 54 - u * 16, 2 + u * 4, 0, 6.28); fg.fill(); }
      fg.globalAlpha = 1;
      // 폰의 셔터: 5초마다 화면이 하얗게 깜빡 + 초점 틀이 조여든다
      { const u = (t % 5) / 5; if (u < 0.04) { fg.globalAlpha = 0.6 * (1 - u / 0.04); fg.fillStyle = '#ffffff'; fg.fillRect(240, 122, 24, 14); fg.globalAlpha = 1; }
        const s = u < 0.2 ? 1 - u * 1.5 : 0.7 + Math.min(0.3, (u - 0.2) * 1.2); fg.globalAlpha = 0.5; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1; fg.strokeRect(FX + 60 - 40 * s, FT + 44 - 30 * s, 80 * s, 60 * s); fg.globalAlpha = 1; }
      // 불도저 경광등
      if (Math.floor(t * 2) & 1) { fg.globalAlpha = 0.8; fg.fillStyle = '#ffb020'; fg.beginPath(); fg.arc(230 + 1, HZ + 18 - 26, 2, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 측량 리본이 떨린다
      for (const [x, y] of [[120, HZ + 30], [170, HZ + 26], [300, HZ + 34], [330, HZ + 28], [90, HZ + 44]]) { const d = Math.sin(t * 6 + x) * 1.5; fg.globalAlpha = 0.9; fg.fillStyle = '#d83030'; fg.beginPath(); fg.moveTo(x + 6, y - 13); fg.lineTo(x + 11 + d, y - 12); fg.lineTo(x + 6, y - 10); fg.fill(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.flagSite = { w: 358, h: 240, setup: flagSite };
})(typeof globalThis !== 'undefined' ? globalThis : this);
