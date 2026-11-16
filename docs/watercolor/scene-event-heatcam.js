// 이벤트 한 컷: AI 메모리 공급 협상 (전용 그림, memory-supply). 수채화 펜 담채판, 358×240.
//   heatCam: 큰나라 시험실. 큰 모니터의 열화상 화면에 메모리 모듈이 빨갛게 달아올랐고 "MAX 87.3°C". 품질 시험 마지막 단계.
//   왼쪽 앞에 출장 간 임원 둘의 뒷모습(양복, 손수건)과 ICN 꼬리표 단 캐리어, 오른쪽에 흰 가운의 시험관이 화면을 가리킨다.
// 읽혀야 하는 것: ① 열화상 속 빨간 메모리 모듈과 87.3°C ② 양복 뒷모습 둘과 캐리어(돌아오지 못한 출장) ③ 시험관의 펜 끝.
// 구도 (ART_RULES.md "틀 안의 틀"): 모니터가 화면 폭의 3분의 2, 가장 밝은 곳은 모듈의 흰 열점. 소문(시험 중)·계약·탈락("열이 너무 난다") 세 단계에 같은 그림. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function heatCam(canvases, dpr) {
    const W = 358, H = 240, seed = 961;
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

    // ── 어두운 시험실: 푸른 어둠, 아래는 책상 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.88, amp: 3, seg: 9, blooms: 0, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e2238'); g.addColorStop(0.7, '#2a3048'); g.addColorStop(0.72, '#5a5e6a'); g.addColorStop(1, '#3a3e4a'); return g; } });
    // 뒷벽의 선반과 장비 불빛 (대비 낮게)
    for (let k = 0; k < 5; k++) { P.wash(R(14 + k * 20, 30, 12, 60), '#3a4060', { a: 0.5, amp: 0.8, edge: 0.2 }); for (let j = 0; j < 4; j++) P.wash(El(20 + k * 20, 40 + j * 13, 1.2, 1.2, 6), j % 2 ? '#5ad080' : '#f0c030', { a: 0.8, mode: 'screen', amp: 0.1, edge: 0, gran: 0 }); }
    line([[4, 172], [354, 170]], { w: 0.9, a: 0.5, c: '#1a1a26' });   // 책상 모서리

    // ── 큰 모니터 (틀 안의 틀): 열화상 화면 ──
    const MX = 118, MY = 14, MW = 226, MH = 150;
    fill(R(MX - 6, MY - 6, MW + 12, MH + 12), '#14141c', { a: 0.97 }); line(R(MX - 6, MY - 6, MW + 12, MH + 12), { w: 1.2, closed: true });
    fill([[MX + MW / 2 - 14, MY + MH + 6], [MX + MW / 2 + 14, MY + MH + 6], [MX + MW / 2 + 24, MY + MH + 16], [MX + MW / 2 - 24, MY + MH + 16]], '#1a1a22', { a: 0.95 });   // 받침
    P.base(R(MX, MY, MW, MH), '#18104a', 0.2);
    P.wash(R(MX, MY, MW, MH), '#2a1a80', { a: 0.6, amp: 0.6, edge: 0, gran: 0.1, grad: (t) => { const g = t.createRadialGradient(MX + MW * 0.5, MY + MH * 0.5, 10, MX + MW * 0.5, MY + MH * 0.5, 150); g.addColorStop(0, '#5a2a9a'); g.addColorStop(0.5, '#2a1a80'); g.addColorStop(1, '#100a3a'); return g; } });
    // 열화상 속 시험 보드: 어두운 보라 판 위 가로로 긴 메모리 모듈, 칩 여덟. 바깥 → 안으로 파랑 → 초록 → 노랑 → 빨강 → 흰색
    const BX = MX + 30, BY = MY + 62, BW = 150, BH = 34;
    P.wash(R(BX - 16, BY - 22, BW + 32, BH + 44), '#1a6ab8', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.wash(El(BX + BW / 2, BY + BH / 2, BW * 0.7, BH * 1.5, 28), '#2ab070', { a: 0.55, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.wash(El(BX + BW / 2, BY + BH / 2, BW * 0.56, BH * 1.0, 28), '#f0d030', { a: 0.7, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.wash(El(BX + BW / 2, BY + BH / 2, BW * 0.42, BH * 0.7, 28), '#f06020', { a: 0.75, mode: 'screen', amp: 1.2, edge: 0, gran: 0 });
    for (let k = 0; k < 8; k++) { const cx = BX + 10 + k * 18.5, hot = k === 3 || k === 4 ? 1 : k === 2 || k === 5 ? 0.7 : 0.4; P.base(R(cx, BY + 8, 14, 18), hot === 1 ? '#fff4d0' : hot > 0.5 ? '#ffb040' : '#f06030', 0.2); if (hot === 1) P.wash(El(cx + 7, BY + 17, 12, 14, 16), '#ffffff', { a: 0.7, mode: 'screen', amp: 1, edge: 0, gran: 0 }); line(R(cx, BY + 8, 14, 18), { w: 0.6, closed: true, a: 0.5, c: '#5a2a10' }); }
    line(R(BX, BY, BW, BH), { w: 0.8, closed: true, a: 0.6, c: '#ffd8a0' }); for (let k = 0; k < 30; k++) line([[BX + 4 + k * 5, BY + BH], [BX + 4 + k * 5, BY + BH + 5]], { w: 0.6, a: 0.5, c: '#ffd8a0', gap: 0 });   // 모듈 테두리와 금색 단자
    // 십자선과 온도 (숫자는 frame), 눈금 막대, 글
    const HX = BX + 72, HY = BY + 17;
    line([[HX - 14, HY], [HX - 5, HY]], { w: 0.9, c: '#ffffff', gap: 0 }); line([[HX + 5, HY], [HX + 14, HY]], { w: 0.9, c: '#ffffff', gap: 0 }); line([[HX, HY - 14], [HX, HY - 5]], { w: 0.9, c: '#ffffff', gap: 0 }); line([[HX, HY + 5], [HX, HY + 14]], { w: 0.9, c: '#ffffff', gap: 0 });
    P.text('MAX', MX + 8, MY + 14, NOTO(700, 6), '#ffd060', { mode: 'source-over', a: 0.95 });
    P.text('허용 85.0 °C', MX + 8, MY + 46, NOTO(500, 5.5), '#c8c8e0', { mode: 'source-over', a: 0.9 });
    P.text('시험 #7 · 48:12:33', MX + 8, MY + MH - 8, NOTO(500, 5.5), '#c8c8e0', { mode: 'source-over', a: 0.9 });
    P.text('● REC', MX + MW - 8, MY + 12, NOTO(700, 6), '#ff5a5a', { mode: 'source-over', a: 1, align: 'right' });
    { const lx = MX + MW - 18, ly = MY + 24, lh = 100; for (let k = 0; k < 20; k++) P.base(R(lx, ly + k * 5, 8, 5), ['#ffffff', '#ffe060', '#ffa030', '#f06020', '#c82a3a', '#8a2a9a', '#4a2ab8', '#2a4ad8', '#1a6ad0', '#1a3a90'][Math.floor(k / 2)], 0.05); line(R(lx, ly, 8, lh), { w: 0.6, closed: true, a: 0.6, c: '#ffffff' }); P.text('90', lx - 2, ly + 4, NOTO(500, 4.5), '#ffffff', { mode: 'source-over', a: 0.9, align: 'right' }); P.text('20', lx - 2, ly + lh, NOTO(500, 4.5), '#ffffff', { mode: 'source-over', a: 0.9, align: 'right' }); }
    P.wash([[MX + 80, MY], [MX + 100, MY], [MX + 40, MY + MH], [MX + 20, MY + MH]], '#ffffff', { a: 0.08, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });   // 화면 유리의 비낀 빛

    // ── 책상 위: 진짜 시험 보드(초록 기판)와 작은 선풍기, 선 ──
    { const tx = 196, ty = 196; fill([[tx - 50, ty + 8], [tx - 40, ty - 6], [tx + 50, ty - 6], [tx + 60, ty + 8]], '#2a6a3a', { a: 0.95 }); line([[tx - 50, ty + 8], [tx - 40, ty - 6], [tx + 50, ty - 6], [tx + 60, ty + 8]], { w: 0.8 });
      fill(R(tx - 30, ty - 8, 60, 7), '#1a1a22', { a: 0.95 }); for (let k = 0; k < 8; k++) P.base(R(tx - 27 + k * 7.4, ty - 6.5, 5, 4), '#3a3a44', 0.1);   // 모듈
      for (let k = 0; k < 3; k++) line(smooth([[tx + 60, ty + 2 + k * 2], [tx + 90, ty + 6 + k * 4], [tx + 120, ty + 2 + k * 3]], false, 3), { w: 1, c: ['#c8242c', '#2a2a3a', '#f0c030'][k], gap: 0 });   // 선
      fill(El(tx - 70, ty - 6, 11, 11, 16), '#3a3a44', { a: 0.95 }); line(El(tx - 70, ty - 6, 11, 11, 16), { w: 0.8, closed: true }); fill(R(tx - 73, ty + 5, 6, 6), '#3a3a44', { a: 0.95 }); }   // 선풍기 (날개는 frame)

    // ── 왼쪽 앞: 양복 뒷모습 둘 (머리 36칸), 한 사람은 손수건으로 목을 닦는다. 옆에 캐리어 ──
    function suitBack(x, by, s, col, hanky) {
      const body = smooth([[x - 24 * s, H + 4], [x - 26 * s, by - 10 * s], [x - 20 * s, by - 34 * s], [x - 8 * s, by - 42 * s], [x + 8 * s, by - 42 * s], [x + 20 * s, by - 34 * s], [x + 26 * s, by - 10 * s], [x + 24 * s, H + 4]], false, 4);
      fill(body, col, { a: 0.95 }); line(body, { w: 1 });
      line([[x, by - 40 * s], [x + 2 * s, H]], { w: 0.7, a: 0.4, c: '#0a0a14' });   // 등솔기
      P.base(R(x - 10 * s, by - 46 * s, 20 * s, 8 * s), '#fbfaf6', 0.3); line(R(x - 10 * s, by - 46 * s, 20 * s, 8 * s), { w: 0.7, closed: true, a: 0.6 });   // 셔츠 깃
      const neck = smooth([[x - 6 * s, by - 44 * s], [x - 6 * s, by - 52 * s], [x + 6 * s, by - 52 * s], [x + 6 * s, by - 44 * s]], true, 2); P.base(neck, '#e8b898', 0.4); P.wash(neck, '#c89070', { a: 0.4, amp: 0.4 });
      const head = El(x, by - 64 * s, 13 * s, 14 * s, 20); P.base(head, '#2a2230', 0.5); P.wash(head, '#1a1420', { a: 0.6, amp: 0.6, edge: 0.3 }); line(head, { w: 1, closed: true });
      P.wash(smooth([[x - 9 * s, by - 52 * s], [x - 11 * s, by - 58 * s], [x, by - 56 * s], [x + 11 * s, by - 58 * s], [x + 9 * s, by - 52 * s]], true, 2), '#e8b898', { a: 0.7, amp: 0.3, edge: 0.2 });   // 목덜미
      if (hanky) { const arm = smooth([[x + 22 * s, by - 20 * s], [x + 30 * s, by - 36 * s], [x + 20 * s, by - 50 * s], [x + 12 * s, by - 48 * s], [x + 20 * s, by - 36 * s], [x + 14 * s, by - 20 * s]], true, 3); fill(arm, col, { a: 0.95 }); line(arm, { w: 0.9, closed: true });
        const hk = smooth([[x + 10 * s, by - 56 * s], [x + 20 * s, by - 60 * s], [x + 24 * s, by - 50 * s], [x + 14 * s, by - 46 * s]], true, 2); P.base(hk, '#fbfaf6', 0.3); P.wash(hk, '#e8e8f0', { a: 0.4, amp: 0.4 }); line(hk, { w: 0.8, closed: true }); }
    }
    suitBack(40, 232, 1.0, '#2a2e44', true);
    suitBack(100, 236, 0.86, '#3a3a46', false);
    { const cx = 92, cy = 232; const bag = smooth([[cx - 16, cy], [cx - 16, cy - 40], [cx - 12, cy - 44], [cx + 12, cy - 44], [cx + 16, cy - 40], [cx + 16, cy]], true, 2); fill(bag, '#a8b0bc', { a: 0.95 }); line(bag, { w: 1, closed: true });
      for (let k = 0; k < 4; k++) line([[cx - 14, cy - 36 + k * 9], [cx + 14, cy - 36 + k * 9]], { w: 0.6, a: 0.4 });
      line([[cx - 6, cy - 44], [cx - 6, cy - 66], [cx + 6, cy - 66], [cx + 6, cy - 44]], { w: 1.2, c: '#5a5e6a', gap: 0 });
      P.base(R(cx + 4, cy - 30, 14, 9), '#fbfaf6', 0.2); line(R(cx + 4, cy - 30, 14, 9), { w: 0.6, closed: true }); P.text('ICN', cx + 11, cy - 23.5, NOTO(700, 5), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); P.base(R(cx + 6, cy - 22.5, 10, 1.5), '#9a9aa8', 0.05);   // 꼬리표 (출발지만, 회사 자리는 흐린 줄)
    }

    // ── 오른쪽: 흰 가운의 시험관, 펜으로 화면의 열점을 가리킨다 (옆모습) ──
    { const x = 322, by = H + 4;
      const body = smooth([[x - 22, by], [x - 24, 160], [x - 18, 134], [x - 6, 126], [x + 10, 128], [x + 20, 140], [x + 22, by]], false, 4); fill(body, '#f2f1ec', { a: 0.95 }); line(body, { w: 1 });
      line([[x - 4, 130], [x - 8, by]], { w: 0.7, a: 0.4 });
      const head = El(x - 2, 112, 13, 14, 20); P.base(head, '#f0c8a8', 0.5); P.wash(head, '#d8a888', { a: 0.4, amp: 0.6, edge: 0.3 }); line(head, { w: 1, closed: true });
      P.wash(smooth([[x - 15, 110], [x - 14, 100], [x - 4, 95], [x + 10, 98], [x + 12, 110], [x + 6, 104], [x - 6, 104]], true, 3), '#4a3a30', { a: 0.9, amp: 0.4, edge: 0.2 });
      line(El(x - 9, 113, 4, 3.5, 10), { w: 0.8, closed: true }); line([[x - 13, 112], [x - 15, 110]], { w: 0.7 });   // 안경
      fill(El(x - 10, 114, 1, 1, 6), INK, { a: 1 });
      const arm = smooth([[x - 16, 140], [x - 40, 120], [x - 60, 100], [x - 58, 94], [x - 36, 112], [x - 12, 132]], true, 3); fill(arm, '#f2f1ec', { a: 0.95 }); line(arm, { w: 0.9, closed: true });
      const hd = smooth([[x - 60, 102], [x - 70, 94], [x - 74, 86], [x - 68, 84], [x - 60, 92], [x - 56, 96]], true, 3); P.base(hd, '#f0c8a8', 0.4); P.wash(hd, '#d8a888', { a: 0.35, amp: 0.5, edge: 0.3 }); line(hd, { w: 0.9, closed: true });
      line([[x - 72, 86], [x - 96, 72]], { w: 1.6, c: '#1a1a26', gap: 0 }); line([[x - 96, 72], [x - 100, 70]], { w: 1, c: '#c8242c', gap: 0 });   // 펜과 펜 끝
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 온도 숫자가 흔들린다 (87.3 언저리)
      { const v = 87.3 + Math.sin(t * 2.1) * 0.3 + Math.sin(t * 7.3) * 0.15; fg.font = NOTO(700, 15); fg.fillStyle = v > 87.4 ? '#ff6a4a' : '#ffd060'; fg.textAlign = 'left'; fg.fillText(v.toFixed(1) + ' °C', MX + 30, MY + 30); }
      // 열점이 숨 쉰다
      { const a = 0.25 + 0.2 * Math.sin(t * 2.6); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(HX, HY, 22, 16, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 열화상의 노이즈 (화면 안 점들)
      fg.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const x = MX + ((i * 53 + Math.floor(t * 12) * 17) % MW), y = MY + ((i * 37 + Math.floor(t * 12) * 29) % MH); fg.globalAlpha = 0.08 + 0.1 * ((i * 7) % 3); fg.fillRect(x, y, 2, 1); }
      fg.globalAlpha = 1;
      // 주사선 하나가 내려간다
      { const y = MY + ((t * 40) % MH); fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; fg.fillRect(MX, y, MW, 2); fg.globalAlpha = 1; }
      // REC 점 깜빡
      if (Math.floor(t * 1.5) & 1) { fg.fillStyle = '#ff5a5a'; fg.beginPath(); fg.arc(MX + MW - 34, MY + 10, 2.2, 0, 6.28); fg.fill(); }
      // 책상 선풍기 날개
      { fg.save(); fg.translate(126, 190); fg.rotate(t * 20); fg.strokeStyle = '#9aa0b0'; fg.lineWidth = 2; fg.lineCap = 'round'; for (let k = 0; k < 3; k++) { fg.rotate(2.094); fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(8, 0); fg.stroke(); } fg.restore(); }
      // 손수건을 쥔 팔이 목을 닦는다
      { const d = Math.sin(t * 3) * 2; fg.globalAlpha = 0.22; fg.fillStyle = '#ffffff'; fg.fillRect(54, 176 + d, 10, 3); fg.globalAlpha = 1; }
      // 펜 끝이 열점을 톡톡
      { const d = ((t % 1.6) < 0.2) ? 3 : 0; fg.strokeStyle = '#c8242c'; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(226 + d, 72 - d * 0.6); fg.lineTo(222 + d, 70 - d * 0.6); fg.stroke(); }
      // 화면 빛이 두 뒷통수와 가운에 어린다
      { const a = 0.06 + 0.04 * Math.sin(t * 2.6); fg.globalAlpha = a; fg.fillStyle = '#ff9a60'; fg.fillRect(14, 150, 110, 90); fg.fillRect(296, 96, 60, 144); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.heatCam = { w: 358, h: 240, setup: heatCam };
})(typeof globalThis !== 'undefined' ? globalThis : this);
