// 이벤트 한 컷: 리튬값 반 토막 (전용 그림, lithium-crash). 수채화 펜 담채판, 358×240.
//   lithiumStock: 어둑한 창고. 팔리지 않은 흰 톤백 포대("탄산리튬")가 천장까지 쌓였고, 지게차는 키를 뽑은 채 멈춰 섰다.
//   오른쪽 앞 포대에 걸터앉은 작업자(안전모는 무릎에)가 폰의 떨어지는 시세(-52%)를 본다. 반쯤 내린 셔터 틈으로 잿빛 낮과 서 있는 덤프트럭.
// 읽혀야 하는 것: ① 쌓인 흰 포대 ② 폰의 -52%와 주저앉은 선 ③ 멈춘 지게차·반쯤 내린 셔터.
// 구도 (ART_RULES.md "물건 사건"): 포대 더미가 왼쪽 3분의 2, 작업자는 허리 위로 크게(머리 36칸). 가장 밝은 곳은 셔터 틈의 낮빛과 폰. 바닥 단계도 같은 그림. 회사 이름 자리는 흐린 띠.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function lithiumStock(canvases, dpr) {
    const W = 358, H = 240, seed = 771;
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

    // ── 창고 안: 푸른 그늘, 바닥은 회색 시멘트 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2e3448'); g.addColorStop(0.6, '#4a5068'); g.addColorStop(0.64, '#6a6c74'); g.addColorStop(1, '#3e3e48'); return g; } });
    const FY = 154;
    // 천장 철골
    for (const x of [60, 150, 240, 330]) { line([[x, 4], [x - 10, 36]], { w: 1.2, c: '#1a1c2a', a: 0.6 }); line([[x, 4], [x + 10, 36]], { w: 1.2, c: '#1a1c2a', a: 0.6 }); }
    line([[4, 36], [354, 36]], { w: 1.6, c: '#1a1c2a', a: 0.6 }); line([[4, 40], [354, 40]], { w: 0.8, c: '#1a1c2a', a: 0.4 });
    // 꺼진 전등 셋
    for (const x of [100, 200, 300]) { line([[x, 40], [x, 50]], { w: 0.8, c: '#1a1c2a' }); fill(El(x, 54, 9, 4, 14), '#4a4a54', { a: 0.9 }); }
    // 바닥 (시멘트, 노란 선)
    for (let k = 0; k < 6; k++) line([[4, FY + 10 + k * 15], [354, FY + 12 + k * 15]], { c: '#2a2a34', w: 0.6, a: 0.2, gap: 0.3, wob: 0.6 });
    line([[150, FY + 2], [40, H]], { w: 2, c: '#c8a030', a: 0.55, gap: 0.1 }); line([[300, FY + 2], [330, H]], { w: 2, c: '#c8a030', a: 0.55, gap: 0.1 });

    // ── 뒤 오른쪽: 반쯤 내린 셔터, 틈으로 잿빛 낮과 덤프트럭 ──
    { const sx = 232, sw = 112, sy = 44, sh = FY - 44;
      P.base(R(sx, sy + sh * 0.55, sw, sh * 0.45), '#c8ccd0', 0.3); P.wash(R(sx, sy + sh * 0.55, sw, sh * 0.45), '#b8c0c8', { a: 0.4, amp: 0.8, gran: 0.08 });   // 틈 = 바깥
      P.wash(R(sx - 10, sy + sh * 0.5, sw + 20, sh * 0.55), '#e8ecf0', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      { const tx = sx + 56, ty = FY - 4;   // 덤프트럭 실루엣 (짐칸 비어 있음)
        fill([[tx - 40, ty], [tx - 40, ty - 22], [tx + 10, ty - 24], [tx + 12, ty - 8], [tx + 14, ty - 20], [tx + 34, ty - 20], [tx + 36, ty]], '#4a4e5a', { a: 0.9 }); line([[tx - 40, ty], [tx - 40, ty - 22], [tx + 10, ty - 24], [tx + 12, ty - 8], [tx + 14, ty - 20], [tx + 34, ty - 20], [tx + 36, ty]], { w: 0.8 });
        for (const x of [tx - 28, tx - 10, tx + 26]) { fill(El(x, ty, 6, 6, 12), '#1e1e26', { a: 0.95 }); }
        P.base(R(tx + 18, ty - 17, 10, 7), '#9ab0c0', 0.2); }
      fill(R(sx, sy, sw, sh * 0.55), '#5a6070', { a: 0.95 }); for (let y = sy + 6; y < sy + sh * 0.55; y += 7) line([[sx, y], [sx + sw, y]], { w: 0.8, a: 0.5, c: '#2a2e3a', gap: 0.05 });   // 셔터 살
      line(R(sx, sy, sw, sh), { w: 1.2, closed: true, c: '#1a1c2a' }); fill(R(sx, sy + sh * 0.55 - 2, sw, 4), '#2a2e3a', { a: 0.95 });
      P.base(R(sx + 10, sy + 10, 44, 16), '#f0e8d0', 0.2); line(R(sx + 10, sy + 10, 44, 16), { w: 0.8, closed: true }); P.text('출하 대기', sx + 32, sy + 21, NOTO(700, 6.5), '#8a2a2a', { mode: 'source-over', a: 1, align: 'center' }); }

    // ── 왼쪽: 톤백 포대 더미 (앞으로 올수록 크다), 상표 자리는 흐린 띠 ──
    function sack(x, y, w, h, tone) {
      const s = smooth([[x, y + h], [x - 2, y + h * 0.5], [x + 2, y + 4], [x + w * 0.25, y], [x + w * 0.75, y], [x + w - 2, y + 4], [x + w + 2, y + h * 0.5], [x + w, y + h]], true, 3);
      P.base(s, '#f4f2ea', 0.6); P.wash(s, tone || '#d8d8dc', { a: 0.4, amp: 1, edge: 0.4, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#fbfaf4'); g.addColorStop(0.55, tone || '#d8d8dc'); g.addColorStop(1, '#9a9cac'); return g; } }); line(s, { w: 1, closed: true });
      line(smooth([[x + 4, y + h * 0.3], [x + w * 0.5, y + h * 0.26], [x + w - 4, y + h * 0.32]], false, 3), { w: 0.6, a: 0.45 });   // 봉제선
      if (w > 40) { P.base(R(x + w * 0.2, y + h * 0.42, w * 0.6, h * 0.16), '#ffffff', 0.2); P.wash(R(x + w * 0.24, y + h * 0.45, w * 0.52, h * 0.1), '#7a7a8a', { a: 0.45, amp: 0.4, edge: 0 }); P.text('탄산리튬', x + w / 2, y + h * 0.76, NOTO(700, Math.min(9, w * 0.14)), '#2a3a7a', { mode: 'source-over', a: 1, align: 'center' }); P.text('1,000kg', x + w / 2, y + h * 0.9, NOTO(500, Math.min(6, w * 0.09)), '#3a3a4a', { mode: 'source-over', a: 0.8, align: 'center' }); }
      for (const dx of [x + 4, x + w - 4]) line([[dx, y + 2], [dx - (dx < x + w / 2 ? 3 : -3), y - 8]], { w: 1.2, c: '#5a5a6a' });   // 고리
    }
    // 뒷줄(작고 어둡게) → 앞줄
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) sack(16 + i * 48 + r * 10, 56 + r * 34 - i * 2, 44, 32, '#b8bcc8');
    for (let i = 0; i < 3; i++) sack(6 + i * 70, 118 - (i === 1 ? 10 : 0), 66, 46, '#d0d2dc');
    for (let i = 0; i < 2; i++) sack(10 + i * 86, 160, 84, 60, '#e0e0e6');
    P.wash(R(4, FY + 30, 220, 40), '#1a1c2a', { a: 0.2, amp: 1, edge: 0 });   // 더미 발치 그늘

    // ── 가운데 뒤: 멈춘 지게차 (키 뽑힘, 포크 내림) ──
    { const kx = 214, ky = FY - 2;
      fill([[kx - 26, ky], [kx - 26, ky - 30], [kx - 6, ky - 30], [kx, ky - 16], [kx + 10, ky - 16], [kx + 12, ky]], '#e0a020', { a: 0.95 }); line([[kx - 26, ky], [kx - 26, ky - 30], [kx - 6, ky - 30], [kx, ky - 16], [kx + 10, ky - 16], [kx + 12, ky]], { w: 0.9 });
      line([[kx - 24, ky - 30], [kx - 24, ky - 54]], { w: 1.4 }); line([[kx - 4, ky - 30], [kx - 4, ky - 54]], { w: 1.4 }); line([[kx - 24, ky - 54], [kx - 4, ky - 54]], { w: 1.4 });   // 머리 위 보호대
      line([[kx + 14, ky - 60], [kx + 14, ky]], { w: 2.2, c: '#3a3a44', gap: 0 }); line([[kx + 18, ky - 60], [kx + 18, ky]], { w: 1.4, c: '#3a3a44', gap: 0 }); fill(R(kx + 14, ky - 4, 34, 3), '#3a3a44', { a: 0.95 });   // 마스트와 포크
      for (const x of [kx - 18, kx + 6]) { fill(El(x, ky, 7, 7, 12), '#1e1e26', { a: 0.95 }); fill(El(x, ky, 3, 3, 8), '#6a6a74', { a: 0.9 }); }
      fill(El(kx - 14, ky - 34, 6, 3, 10), '#1e1e26', { a: 0.95 });   // 의자 (비어 있음)
      P.base(R(kx - 36, ky - 44, 20, 10), '#f0e8d0', 0.2); line(R(kx - 36, ky - 44, 20, 10), { w: 0.7, closed: true }); P.text('휴업', kx - 26, ky - 36.5, NOTO(700, 6), '#8a2a2a', { mode: 'source-over', a: 1, align: 'center' }); }

    // ── 오른쪽 앞: 포대에 걸터앉은 작업자 (허리 위, 옆모습 4분의 3), 폰은 왼손 ──
    const cx = 286, cy = 112;
    { const seat = sack(226, 178, 96, 62, '#e4e4ea');
      const body = smooth([[cx - 40, 206], [cx - 40, 160], [cx - 30, 138], [cx - 12, 130], [cx + 14, 132], [cx + 30, 146], [cx + 36, 176], [cx + 36, 206]], false, 4);
      fill(body, '#4a6a9a', { a: 0.97 }); line(body, { w: 1.1 });
      P.wash(smooth([[cx - 38, 206], [cx - 38, 164], [cx - 28, 140], [cx - 12, 132], [cx - 10, 206]], true, 3), '#2a3a6a', { a: 0.35, amp: 0.8, edge: 0.2, gran: 0.04 });
      for (const y of [150, 160]) line([[cx - 36, y], [cx + 32, y + 2]], { w: 1.6, c: '#e8e860', gap: 0, a: 0.8 });   // 형광 띠
      P.base(R(cx - 14, 132, 30, 10), '#e8e8ec', 0.3);   // 셔츠 깃
      const neck = smooth([[cx - 8, 134], [cx - 7, 120], [cx + 9, 120], [cx + 10, 134]], true, 3); P.base(neck, '#e8bc9a', 0.4); P.wash(neck, '#c89070', { a: 0.4, amp: 0.5 });
      const face = smooth([[cx - 18, 92], [cx - 6, 84], [cx + 10, 86], [cx + 18, 100], [cx + 16, 118], [cx + 6, 128], [cx - 10, 126], [cx - 18, 112]], true, 4);
      P.base(face, '#f0c8a6', 0.5); P.wash(face, '#d8a080', { a: 0.4, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(cx - 18, 0, cx + 18, 0); g.addColorStop(0, '#f8d8b8'); g.addColorStop(1, '#c88868'); return g; } }); line(face, { w: 1, closed: true });
      const hair = smooth([[cx - 20, 100], [cx - 20, 86], [cx - 8, 76], [cx + 10, 78], [cx + 20, 92], [cx + 18, 100], [cx + 6, 92], [cx - 8, 92]], true, 4); fill(hair, '#2a2228', { a: 0.97 }); line(hair, { w: 1, closed: true });
      // 표정: 폰을 내려다본다 (눈은 반쯤, 입은 일자)
      line([[cx - 12, 104], [cx - 5, 103]], { w: 1.2, gap: 0 }); line([[cx + 4, 103], [cx + 11, 104]], { w: 1.2, gap: 0 });
      fill(El(cx - 8, 108, 1.8, 1.4, 8), '#1a1a22', { a: 1 }); fill(El(cx + 8, 108, 1.8, 1.4, 8), '#1a1a22', { a: 1 });
      line([[cx - 3, 120], [cx + 5, 120]], { w: 1, gap: 0 });
      P.wash(El(cx - 12, 114, 3, 2, 8), '#f09090', { a: 0.4, amp: 0.3, edge: 0 });
      // 무릎 위 안전모 (오른쪽 아래)
      const helm = smooth([[cx + 8, 212], [cx + 10, 196], [cx + 20, 186], [cx + 36, 186], [cx + 46, 196], [cx + 48, 212]], true, 3); fill(helm, '#f0d030', { a: 0.95 }); line(helm, { w: 1, closed: true }); fill(R(cx + 2, 210, 52, 4), '#e0b820', { a: 0.95 }); line(R(cx + 2, 210, 52, 4), { w: 0.8, closed: true }); line(smooth([[cx + 16, 192], [cx + 28, 188], [cx + 40, 192]], false, 2), { w: 0.6, a: 0.5 });
      // 왼팔과 폰 (몸 앞, 화면이 보이게 비스듬히)
      const arm = smooth([[cx - 40, 178], [cx - 56, 166], [cx - 66, 150], [cx - 60, 142], [cx - 46, 150], [cx - 30, 160], [cx - 24, 176]], true, 3); fill(arm, '#4a6a9a', { a: 0.97 }); line(arm, { w: 1, closed: true });
      const px = cx - 92, py = 134, pw = 42, ph = 66;
      const ph0 = [[px - 1, py + 4], [px + 3, py - 1], [px + pw - 3, py - 1], [px + pw + 1, py + 4], [px + pw + 1, py + ph - 4], [px + pw - 3, py + ph + 1], [px + 3, py + ph + 1], [px - 1, py + ph - 4]];
      P.wash(smooth(ph0.map(([x, y]) => [x + 3, y + 4]), true, 2), '#1a1a26', { a: 0.35, amp: 1, edge: 0 });
      fill(smooth(ph0, true, 2), '#1c1a26', { a: 0.97 }); line(smooth(ph0, true, 2), { w: 1.1, closed: true });
      const sx = px + 3, sy = py + 4, sw = pw - 6, sh = ph - 8;
      P.base(R(sx, sy, sw, sh), '#f6f8fc', 0.2);
      P.text('탄산리튬', sx + 3, sy + 9, NOTO(700, 5.5), '#2a2436', { mode: 'source-over', a: 0.95 });
      P.text('kg당', sx + 3, sy + 16, NOTO(500, 4.5), '#6a6a7a', { mode: 'source-over', a: 0.9 });
      P.text('-52%', sx + sw - 2, sy + 17, NOTO(700, 8), '#2a5ad8', { mode: 'source-over', a: 1, align: 'right' });
      // 주저앉은 선
      const ch = [[sx + 2, sy + 24], [sx + 8, sy + 22], [sx + 14, sy + 28], [sx + 20, sy + 34], [sx + 26, sy + 44], [sx + 30, sy + 48], [sx + sw - 2, sy + 52]];
      P.wash(ch.concat([[sx + sw - 2, sy + sh - 2], [sx + 2, sy + sh - 2]]), '#cfe0ff', { a: 0.5, amp: 0.3, edge: 0, gran: 0 });
      line(smooth(ch, false, 3), { w: 1.2, c: '#2a5ad8', gap: 0, wob: 0.2 });
      P.wash(R(sx, sy + sh - 6, sw, 6), '#e8ecf4', { a: 0.6, amp: 0.3, edge: 0 });
      // 폰을 쥔 손 (아래 모서리)
      const hand = smooth([[px + 4, py + ph - 10], [px - 8, py + ph - 14], [px - 12, py + ph - 2], [px - 4, py + ph + 10], [px + 14, py + ph + 10], [px + 22, py + ph]], true, 3);
      P.base(hand, '#e8bc9a', 0.4); P.wash(hand, '#c89070', { a: 0.4, amp: 0.5 }); line(hand, { w: 0.9, closed: true });
      for (let k = 0; k < 3; k++) line([[px - 8, py + ph - 10 + k * 5], [px, py + ph - 9 + k * 5]], { w: 0.6, a: 0.5 });
      // 발치 종이컵 커피 (식었다)
      fill([[cx - 118, 226], [cx - 108, 226], [cx - 106, 212], [cx - 120, 212]], '#f4f0e8', { a: 0.9 }); line([[cx - 118, 226], [cx - 108, 226], [cx - 106, 212], [cx - 120, 212]], { w: 0.8, closed: true });
    }
    // 셔터 틈의 낮빛이 바닥에 떨어진다
    P.wash([[232, FY], [344, FY], [354, H], [200, H]], '#e8ecf0', { a: 0.14, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 폰 화면의 선 끝이 조금 더 떨어진다 (깜빡)
      { const px = 194, py = 134; const k = Math.floor(t * 2) & 1; fg.globalAlpha = k ? 0.9 : 0.3; fg.fillStyle = '#2a5ad8'; fg.beginPath(); fg.arc(px + 37, py + 56 + (k ? 1 : 0), 1.6, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 셔터 틈으로 먼지 날림
      for (let i = 0; i < 8; i++) { const u = (t * 0.06 + i * 0.13) % 1; fg.globalAlpha = 0.25 + 0.2 * Math.sin(t * 1.1 + i); fg.fillStyle = '#ffffff'; fg.fillRect(236 + (i * 13) % 100 + Math.sin(t * 0.6 + i) * 3, 104 + u * 46, 1.3, 1.3); }
      fg.globalAlpha = 1;
      // 꺼진 전등 하나가 가끔 깜빡인다 (전기 아낀다)
      if ((t % 9) > 8.8 && Math.floor(t * 20) & 1) { fg.globalAlpha = 0.14; fg.fillStyle = '#fff0c0'; fg.beginPath(); fg.ellipse(200, 60, 40, 14, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 작업자의 한숨: 어깨 위 빛이 내려앉는다 + 입김처럼 작은 호
      { const d = Math.sin(t * 1.2) * 1.4; fg.globalAlpha = 0.1; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(cx, 140 + d, 28, 5, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      { const u = (t % 5) / 5; if (u < 0.4) { fg.globalAlpha = 0.5 * (1 - u / 0.4); fg.strokeStyle = '#ffffff'; fg.lineWidth = 0.8; fg.beginPath(); fg.arc(cx - 22 - u * 12, 122 - u * 6, 3 + u * 4, 0.2, 2.6); fg.stroke(); fg.globalAlpha = 1; } }
      // 지게차 경광등은 꺼진 채 가끔 반사만
      { const a = 0.15 + 0.1 * Math.sin(t * 0.7); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(190, 96, 20, 2); fg.globalAlpha = 1; }
      // 폰 화면의 빛이 얼굴에 어린다
      { const a = 0.08 + 0.04 * Math.sin(t * 2.3); fg.globalAlpha = a; fg.fillStyle = '#cfe0ff'; fg.beginPath(); fg.ellipse(cx - 6, 114, 16, 14, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 밖의 덤프트럭 위로 빗방울 몇
      fg.strokeStyle = 'rgba(230,236,250,0.5)'; fg.lineWidth = 0.7;
      for (let i = 0; i < 10; i++) { const u = ((t * 0.9 + i * 0.31) % 1); const x = 236 + (i * 37) % 100, y = 100 + u * 50; fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x - 0.5, y + 5); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.lithiumStock = { w: 358, h: 240, setup: lithiumStock };
})(typeof globalThis !== 'undefined' ? globalThis : this);
