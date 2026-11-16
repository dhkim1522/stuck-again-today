// 이벤트 한 컷: 반도체 창고 가득 (전용 그림, chip-glut). 수채화 펜 담채판, 358×240.
//   chipWarehouse: 증권가 보고서에 붙은 창고 사진. 메모리 상자가 천장의 형광등까지 쌓였고, 바닥의 작은 작업자가 올려다본다.
//   사진 위에 빨간 펜 동그라미 "천장까지!!", 오른쪽 아래 주황 날짜 도장 '25 03 14(작년 것인지 올해 것인지). "창고 사진까지 붙은 보고서가 돈다."
// 읽혀야 하는 것: ① 천장까지 닿은 상자 더미(화면 거의 전부) ② 빨간 펜 "천장까지" ③ 사진의 날짜 도장(해명 단계: 작년 사진).
// 구도 (ART_RULES.md "멀리서 그릴 때"): 주인공은 상자 더미, 사람은 작게 하나. 가장 밝은 곳은 꼭대기의 형광등. 회사 이름은 상자에 없음(흐린 띠).
//   소문·확인·해명 세 단계에 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function chipWarehouse(canvases, dpr) {
    const W = 358, H = 240, seed = 1601;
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

    // ── 보고서 종이: 가장자리는 종이, 사진은 흰 테를 두른 틀 안 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, '#ece6da', { a: 0.5, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3 });
    const FX = 14, FY = 8, FW = 330, FH = 200;
    P.wash(R(FX + 3, FY + 4, FW, FH), '#2a2436', { a: 0.25, amp: 1.2, edge: 0 });
    P.base(R(FX - 3, FY - 3, FW + 6, FH + 6), '#fbfaf6', 0.3); line(R(FX - 3, FY - 3, FW + 6, FH + 6), { w: 0.8, closed: true, a: 0.6 });
    // 사진 안: 창고 — 위는 어두운 천장, 아래는 회색 바닥
    P.wash(R(FX, FY, FW, FH), null, { a: 0.92, amp: 0.6, edge: 0.1, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, FY, 0, FY + FH); g.addColorStop(0, '#2a2838'); g.addColorStop(0.12, '#4a4858'); g.addColorStop(0.2, '#8a8690'); g.addColorStop(0.86, '#a8a4a8'); g.addColorStop(0.88, '#7a7880'); g.addColorStop(1, '#5a5860'); return g; } });
    // 천장 형광등 둘 (가장 밝은 곳)과 철골
    line([[FX, FY + 24], [FX + FW, FY + 24]], { w: 1.2, c: '#1a1824', gap: 0 }); for (let x = FX + 20; x < FX + FW; x += 40) line([[x, FY + 24], [x + 20, FY + 10]], { w: 0.8, c: '#1a1824', a: 0.7, gap: 0 });
    [[FX + 70, FY + 18], [FX + 230, FY + 18]].forEach(([x, y]) => { P.wash(El(x + 36, y, 60, 14, 20), '#fff8d8', { a: 0.6, mode: 'screen', amp: 2, edge: 0, gran: 0 }); P.base(R(x, y - 2, 72, 4), '#fffbe8', 0.3); line(R(x, y - 2, 72, 4), { w: 0.6, closed: true, a: 0.6 }); });

    // ── 상자 더미: 세 기둥(왼쪽·가운데·오른쪽), 가운데는 조금 뒤(작게). 바닥의 파란 팔레트 위에 일곱 층 ──
    const FLOOR = FY + FH * 0.87;
    function box(x, y, w, h, k) {
      const b = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      fill(b, k % 3 === 1 ? '#c8a070' : '#bd9666', { a: 0.95 }); line(b, { w: 0.8, closed: true });
      P.wash(R(x, y, w, h * 0.12), '#8a6a44', { a: 0.4, amp: 0.3, edge: 0 });   // 윗면 그늘(위 상자의 그림자)
      line([[x + w * 0.5, y], [x + w * 0.5, y + h]], { w: 0.5, a: 0.35, c: '#6a4a2a' });   // 테이프
      // 글자: 흐린 띠(회사) + 작은 글 "DRAM" / "모듈" + 화살표
      P.wash(R(x + w * 0.12, y + h * 0.3, w * 0.34, h * 0.14), '#5a4a3a', { a: 0.4, amp: 0.2, edge: 0 });
      if (h > 16) P.text(k % 2 ? 'DRAM' : 'MODULE', x + w * 0.12, y + h * 0.72, NOTO(700, Math.min(6, h * 0.26)), '#3a2a1a', { a: 0.85 });
      if (w > 30) { line([[x + w * 0.78, y + h * 0.7], [x + w * 0.78, y + h * 0.3]], { w: 0.7, a: 0.7, c: '#3a2a1a', gap: 0 }); line([[x + w * 0.72, y + h * 0.42], [x + w * 0.78, y + h * 0.3], [x + w * 0.84, y + h * 0.42]], { w: 0.7, a: 0.7, c: '#3a2a1a', gap: 0 }); }
    }
    function stack(x0, w, cols, rows, scale, top) {
      const bh = 24 * scale, bw = w / cols;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const y = FLOOR - 8 * scale - (r + 1) * bh; if (y < top) continue; box(x0 + c * bw + (r % 2 ? bw * 0.1 : 0) * 0, y, bw, bh, r + c); }
      // 팔레트
      fill(R(x0 - 2, FLOOR - 8 * scale, w + 4, 8 * scale), '#4a6ab0', { a: 0.9 }); line(R(x0 - 2, FLOOR - 8 * scale, w + 4, 8 * scale), { w: 0.8, closed: true }); for (let k = 1; k < 4; k++) line([[x0 - 2 + k * (w + 4) / 4, FLOOR - 8 * scale], [x0 - 2 + k * (w + 4) / 4, FLOOR]], { w: 0.5, a: 0.5 });
    }
    // 뒤의 기둥(작게, 조금 어둡게)
    stack(FX + 118, 96, 2, 9, 0.72, FY + 30);
    P.wash(R(FX + 110, FY + 26, 112, FLOOR - FY - 26), '#2a2838', { a: 0.35, amp: 0.5, edge: 0 });
    // 앞의 기둥 둘
    stack(FX + 8, 104, 2, 7, 1, FY + 28); stack(FX + FW - 112, 104, 2, 7, 1, FY + 28);
    // 더 많은 상자: 왼쪽·오른쪽 가장자리 밖으로 이어지는 기둥 (반만 보임)
    for (let r = 0; r < 7; r++) { const y = FLOOR - 8 - (r + 1) * 24; box(FX - 30, y, 36, 24, r); box(FX + FW - 6, y, 36, 24, r + 1); }
    P.base(R(0, FY - 3, FX - 3, FH + 6), '#fbfaf6', 0.2); P.base(R(FX + FW + 3, FY - 3, W, FH + 6), '#fbfaf6', 0.2);   // 사진 테 밖은 종이
    // 꼭대기의 상자 하나가 형광등에 닿을 듯 기울어 있다
    { const x = FX + 60, y = FY + 25; P.ctx.save(); P.ctx.translate(x + 26, y + 12); P.ctx.rotate(-0.12); P.ctx.translate(-(x + 26), -(y + 12)); box(x, y, 52, 22, 2); P.ctx.restore(); }
    // 바닥의 작업자: 안전모, 점검판, 올려다보는 얼굴 (머리 ~14칸 — 멀리서)
    { const x = FX + 160, y = FLOOR;
      P.wash(El(x, y + 2, 9, 2.5, 10), '#3a3840', { a: 0.4, amp: 0.3, edge: 0 });
      fill(R(x - 4, y - 16, 3.4, 16), '#3a3e5a', { a: 0.95 }); fill(R(x + 0.6, y - 16, 3.4, 16), '#3a3e5a', { a: 0.95 });
      const body = smooth([[x - 7, y - 16], [x - 7, y - 36], [x - 3, y - 40], [x + 3, y - 40], [x + 7, y - 36], [x + 7, y - 16]], true, 3); fill(body, '#e07a30', { a: 0.95 }); line(body, { w: 0.7, closed: true });
      line([[x - 5, y - 24], [x + 5, y - 24]], { w: 0.8, a: 0.7, c: '#f6f0c8', gap: 0 }); line([[x - 5, y - 20], [x + 5, y - 20]], { w: 0.8, a: 0.7, c: '#f6f0c8', gap: 0 });   // 반사 띠
      P.base(El(x, y - 46, 5.5, 6, 12), '#fadcc4', 0.3); line(El(x, y - 46, 5.5, 6, 12), { w: 0.6, closed: true });
      const hat = smooth([[x - 7, y - 48], [x - 6, y - 54], [x, y - 57], [x + 6, y - 54], [x + 7, y - 48]], true, 2); fill(hat, '#f6d048', { a: 0.95 }); line(hat, { w: 0.6, closed: true });
      P.wash(El(x - 1.5, y - 45, 0.7, 0.7, 6), INK, { a: 0.9, amp: 0.1, edge: 0 }); P.wash(El(x + 2, y - 45, 0.7, 0.7, 6), INK, { a: 0.9, amp: 0.1, edge: 0 }); P.wash(El(x + 0.3, y - 41.5, 1, 1.2, 6), INK, { a: 0.8, amp: 0.1, edge: 0 });   // 입을 벌리고 올려다본다
      fill(R(x + 7, y - 34, 8, 11), '#f6f2e6', { a: 0.95 }); line(R(x + 7, y - 34, 8, 11), { w: 0.6, closed: true }); for (let k = 0; k < 3; k++) line([[x + 8.5, y - 31 + k * 3], [x + 13.5, y - 31 + k * 3]], { w: 0.4, a: 0.5 });   // 점검판
    }
    // 사진 속 바닥 선과 노란 통로 표시
    line([[FX, FLOOR], [FX + FW, FLOOR]], { w: 0.8, a: 0.5 }); line([[FX + 112, FY + FH], [FX + 130, FLOOR]], { w: 1.4, c: '#e8c030', a: 0.7, gap: 0 }); line([[FX + 226, FY + FH], [FX + 210, FLOOR]], { w: 1.4, c: '#e8c030', a: 0.7, gap: 0 });

    // ── 사진 위의 표시: 빨간 펜 동그라미와 "천장까지!!", 주황 날짜 도장 ──
    { const cx = FX + 110, cy = FY + 46; line(El(cx, cy, 86, 24, 28), { w: 1.6, closed: true, c: '#e0302c', a: 0.85, wob: 1.4, gap: 0.03 });
      P.text('천장까지!!', FX + 218, FY + 54, GAEGU(700, 15), '#e0302c', { mode: 'source-over', a: 0.9 });
      line(smooth([[FX + 214, FY + 50], [FX + 204, FY + 48], [FX + 198, FY + 46]], false, 3), { w: 1.4, c: '#e0302c', a: 0.85, gap: 0 }); }
    { const s = "'25 03 14"; P.ctx.save(); P.ctx.font = '700 11px "Courier New", monospace'; P.ctx.textAlign = 'right'; P.ctx.globalCompositeOperation = 'source-over'; P.ctx.shadowColor = 'rgba(255,140,40,0.9)'; P.ctx.shadowBlur = 4; P.ctx.fillStyle = '#ffa030'; P.ctx.globalAlpha = 0.95; P.ctx.fillText(s, FX + FW - 10, FY + FH - 8); P.ctx.restore(); }
    // 사진 아래 설명 줄 (보고서 글)
    P.text('[사진 1] 모 반도체 회사 물류 창고 내부 — 출처 : 익명 제보 (촬영일 미확인)', FX, FY + FH + 14, NOTO(500, 6.5), '#4a4a5a', { mode: 'source-over', a: 0.9 });
    P.text('p. 7', FX + FW, FY + FH + 26, NOTO(500, 6), '#8a8a9a', { mode: 'source-over', a: 0.9, align: 'right' });
    P.text('재고 점검 보고서  ·  대외 비공개', FX, FY + FH + 26, NOTO(700, 6), '#8a8a9a', { mode: 'source-over', a: 0.9 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 형광등 깜빡임
      [[FX + 106, FY + 18], [FX + 266, FY + 18]].forEach(([x, y], i) => { const a = 0.25 + 0.25 * Math.max(0, Math.sin(t * (5.1 + i) + i) * Math.sin(t * 0.8)); fg.globalAlpha = a; fg.fillStyle = '#fff8d8'; fg.beginPath(); fg.ellipse(x, y, 56, 10, 0, 0, 6.28); fg.fill(); });
      fg.globalAlpha = 1;
      // 날짜 도장이 희미하게 깜빡인다 (옛 캠코더처럼)
      if (Math.sin(t * 2.2) > 0.85) { fg.globalAlpha = 0.5; fg.fillStyle = '#ffa030'; fg.fillRect(FX + FW - 64, FY + FH - 16, 56, 10); fg.globalAlpha = 1; }
      // 빨간 펜이 한 번 더 덧그려진다
      { const u = (t * 0.25) % 1; if (u < 0.5) { fg.strokeStyle = '#e0302c'; fg.lineWidth = 1.2; fg.globalAlpha = 0.6; fg.beginPath(); fg.ellipse(FX + 110, FY + 46, 88, 26, 0, -1.6, -1.6 + u * 2 * 6.28); fg.stroke(); fg.globalAlpha = 1; } }
      // 작업자의 머리가 조금 더 젖혀진다 (안전모 위 빛)
      { const d = Math.sin(t * 1.4) * 1; fg.globalAlpha = 0.3; fg.fillStyle = '#ffffff'; fg.fillRect(FX + 155, FLOOR - 56 + d, 8, 1.5); fg.globalAlpha = 1; }
      // 먼지
      for (let i = 0; i < 7; i++) { const u = (t * 0.04 + i * 0.14) % 1; fg.globalAlpha = 0.2 + 0.2 * Math.sin(t + i); fg.fillStyle = '#ffffff'; fg.fillRect(FX + 20 + i * 46 + Math.sin(t * 0.5 + i) * 4, FY + 26 + u * 150, 1.3, 1.3); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.chipWarehouse = { w: 358, h: 240, setup: chipWarehouse };
})(typeof globalThis !== 'undefined' ? globalThis : this);
