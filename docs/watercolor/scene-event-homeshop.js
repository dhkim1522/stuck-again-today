// 이벤트 한 컷: "마시면 키 큰다" 과장 광고 제재 (전용 그림, health-food-fine). 수채화 펜 담채판, 358×240.
//   heightAd: 홈쇼핑 방송 화면. 키 재는 눈금(200cm까지) 앞에 선 아주 키 큰 모델이 음료병을 치켜들고, 쇼호스트가 옆에서 가리킨다.
//   자막 "마시면 키가 쑥쑥!", 가격·매진 임박 띠. 화면 위로 비스듬히 찍힌 빨간 도장 "과장 광고 / 제재". 맨 아래 작은 글 "※ 모델은 원래 컸습니다".
// 읽혀야 하는 것: ① 눈금 앞의 큰 키 모델과 음료병 ② "마시면 키가 쑥쑥!" ③ 빨간 "제재" 도장.
// 구도 (ART_RULES.md "틀 안의 틀"): TV 화면이 거의 전부, 모델이 화면 높이 가득. 가장 밝은 곳은 모델 뒤 흰 눈금판. 상품·회사·방송사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function heightAd(canvases, dpr) {
    const W = 358, H = 240, seed = 821;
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

    // ── TV 테두리와 밝은 스튜디오 화면 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 0, gran: 0.05, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a1824'); g.addColorStop(1, '#2a2634'); return g; } });
    const TX = 14, TY = 12, TW = 330, TH = 212;
    P.base(R(TX, TY, TW, TH), '#f4eef8', 0.3);
    P.wash(R(TX, TY, TW, TH), '#e8d8f0', { a: 0.5, amp: 0.6, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(TX, 0, TX + TW, 0); g.addColorStop(0, '#d8c0f0'); g.addColorStop(0.5, '#f4eefa'); g.addColorStop(1, '#f8d8e8'); return g; } });
    line(R(TX - 2, TY - 2, TW + 4, TH + 4), { w: 1.6, closed: true, c: '#0a0a12' });
    // 스튜디오 바닥 (반짝이는 분홍)
    fill(R(TX, TY + TH - 54, TW, 54), '#e8b8d0', { a: 0.8 }); P.wash(R(TX, TY + TH - 54, TW, 54), '#ffffff', { a: 0.25, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    for (let k = 0; k < 10; k++) P.dab(TX + 20 + k * 32, TY + TH - 40 + (k % 3) * 10, 3, 1, '#ffffff', 0.5);

    // ── 뒤: 키 재는 눈금판 (흰 판, 가장 밝음) ──
    const GX = 130, GY = TY + 8, GW = 46, GH = TH - 62;
    P.base(R(GX, GY, GW, GH), '#ffffff', 0.4); line(R(GX, GY, GW, GH), { w: 1, closed: true });
    for (let i = 0; i <= 8; i++) { const y = GY + 6 + i * (GH - 12) / 8; const big = i % 2 === 0; line([[GX, y], [GX + (big ? 16 : 8), y]], { w: big ? 1.2 : 0.7, gap: 0 }); if (big) P.text((200 - i * 10) + '', GX + 20, y + 3, NOTO(700, 6.5), '#2a2436', { mode: 'source-over', a: 0.95 }); }
    P.text('cm', GX + GW - 4, GY + GH - 4, NOTO(500, 5), '#6a6a7a', { mode: 'source-over', a: 0.8, align: 'right' });

    // ── 모델: 눈금판 앞에 선 아주 키 큰 사람 (머리가 눈금 190 위). 음료병을 치켜들었다 ──
    { const cx = GX + 20, top = GY + 2, by = TY + TH - 50;
      const legs = smooth([[cx - 14, by], [cx - 12, by - 46], [cx - 10, by - 70], [cx + 10, by - 70], [cx + 12, by - 46], [cx + 14, by]], false, 3); fill(legs, '#3a4a9a', { a: 0.95 }); line(legs, { w: 1 }); line([[cx, by - 66], [cx, by - 6]], { w: 0.7, a: 0.5 });
      for (const dx of [-8, 8]) { fill(El(cx + dx, by + 2, 9, 4, 12), '#f8f8f8', { a: 0.95 }); line(El(cx + dx, by + 2, 9, 4, 12), { w: 0.8, closed: true }); }
      const torso = smooth([[cx - 18, by - 68], [cx - 20, by - 100], [cx - 14, by - 114], [cx, by - 118], [cx + 14, by - 114], [cx + 20, by - 100], [cx + 18, by - 68]], true, 4); fill(torso, '#f8f4e8', { a: 0.95 }); line(torso, { w: 1, closed: true });
      P.text('키', cx - 4, by - 86, NOTO(700, 12), '#3a4a9a', { mode: 'source-over', a: 0.9, align: 'center' });
      const neck = smooth([[cx - 6, by - 114], [cx - 6, by - 124], [cx + 6, by - 124], [cx + 6, by - 114]], true, 2); P.base(neck, '#f4caa6', 0.4); P.wash(neck, '#d49878', { a: 0.4, amp: 0.4 });
      const head = El(cx, by - 138, 13, 15, 20); P.base(head, '#f4caa6', 0.5); P.wash(head, '#e0a888', { a: 0.35, amp: 0.6, edge: 0.3 }); line(head, { w: 1, closed: true });
      const hair = smooth([[cx - 14, by - 138], [cx - 14, by - 148], [cx - 6, by - 156], [cx + 8, by - 156], [cx + 14, by - 148], [cx + 14, by - 140], [cx + 6, by - 146], [cx - 6, by - 145]], true, 3); fill(hair, '#4a3020', { a: 0.95 }); line(hair, { w: 0.9, closed: true });
      // 표정: 활짝 웃음 (눈은 호, 입은 큰 호, 이)
      line(smooth([[cx - 8, by - 138], [cx - 5, by - 141], [cx - 2, by - 138]], false, 2), { w: 1.1, gap: 0 }); line(smooth([[cx + 2, by - 138], [cx + 5, by - 141], [cx + 8, by - 138]], false, 2), { w: 1.1, gap: 0 });
      fill(smooth([[cx - 6, by - 132], [cx, by - 126], [cx + 6, by - 132]], true, 2), '#c84a5a', { a: 0.95 }); P.base([[cx - 5, by - 132], [cx + 5, by - 132], [cx + 4, by - 130], [cx - 4, by - 130]], '#ffffff', 0.1);
      P.wash(El(cx - 10, by - 133, 3, 2, 8), '#f09090', { a: 0.5, amp: 0.3, edge: 0 }); P.wash(El(cx + 10, by - 133, 3, 2, 8), '#f09090', { a: 0.5, amp: 0.3, edge: 0 });
      // 왼팔: 음료병을 앞으로 내밀었다 (가슴 높이, 눈금 옆)
      const arm = smooth([[cx + 14, by - 108], [cx + 30, by - 112], [cx + 42, by - 118], [cx + 46, by - 110], [cx + 36, by - 102], [cx + 20, by - 96]], true, 3); fill(arm, '#f8f4e8', { a: 0.95 }); line(arm, { w: 1, closed: true });
      const bx = cx + 50, bt = by - 150;
      const bottle = smooth([[bx - 7, by - 104], [bx - 7, bt + 14], [bx - 4, bt + 7], [bx - 3, bt], [bx + 3, bt], [bx + 4, bt + 7], [bx + 7, bt + 14], [bx + 7, by - 104]], true, 3);
      P.base(bottle, '#fff4c0', 0.4); P.wash(bottle, '#f0d060', { a: 0.5, amp: 0.4, edge: 0.4, grad: (t) => { const g = t.createLinearGradient(bx - 7, 0, bx + 7, 0); g.addColorStop(0, '#fff8d8'); g.addColorStop(0.5, '#f0c840'); g.addColorStop(1, '#c89020'); return g; } }); line(bottle, { w: 0.9, closed: true });
      fill(R(bx - 4, bt - 3, 8, 4), '#3a8a4a', { a: 0.95 }); P.base(R(bx - 5, bt + 18, 10, 9), '#ffffff', 0.2); P.text('키', bx, bt + 25, NOTO(700, 6.5), '#3a8a4a', { mode: 'source-over', a: 0.95, align: 'center' });
      const hand = El(bx, by - 112, 8, 7, 12); P.base(hand, '#f4caa6', 0.4); P.wash(hand, '#d49878', { a: 0.35, amp: 0.4 }); line(hand, { w: 0.9, closed: true }); for (let k = 0; k < 3; k++) line([[bx - 6, by - 116 + k * 3], [bx + 6, by - 116 + k * 3]], { w: 0.5, a: 0.5 });
      // 오른팔: 허리에
      const arm2 = smooth([[cx - 16, by - 108], [cx - 30, by - 94], [cx - 30, by - 78], [cx - 20, by - 72], [cx - 16, by - 80], [cx - 22, by - 90], [cx - 10, by - 104]], true, 3); fill(arm2, '#f8f4e8', { a: 0.95 }); line(arm2, { w: 1, closed: true });
      // 반짝 효과: 머리와 병 주위 별
      for (const [sx, sy] of [[cx - 30, by - 164], [cx + 24, by - 170], [bx + 14, bt + 4], [cx - 24, by - 120]]) { line([[sx - 4, sy], [sx + 4, sy]], { w: 1, c: '#f0a030', gap: 0 }); line([[sx, sy - 4], [sx, sy + 4]], { w: 1, c: '#f0a030', gap: 0 }); }
    }

    // ── 왼쪽: 쇼호스트 (허리 위, 모델을 가리킨다, 머리 30칸) ──
    { const cx = 64, by = TY + TH - 50;
      const body = smooth([[cx - 30, by + 2], [cx - 30, by - 50], [cx - 22, by - 72], [cx - 8, by - 80], [cx + 8, by - 80], [cx + 22, by - 72], [cx + 30, by - 50], [cx + 30, by + 2]], false, 4); fill(body, '#e85a7a', { a: 0.95 }); line(body, { w: 1 });
      P.base(smooth([[cx - 8, by - 80], [cx, by - 60], [cx + 8, by - 80]], true, 2), '#fbfaf2', 0.2);
      const neck = smooth([[cx - 6, by - 80], [cx - 6, by - 90], [cx + 6, by - 90], [cx + 6, by - 80]], true, 2); P.base(neck, '#f4caa6', 0.4); P.wash(neck, '#d49878', { a: 0.4, amp: 0.4 });
      const head = El(cx, by - 106, 15, 17, 20); P.base(head, '#f4caa6', 0.5); P.wash(head, '#e0a888', { a: 0.35, amp: 0.6, edge: 0.3 }); line(head, { w: 1, closed: true });
      const hair = smooth([[cx - 17, by - 96], [cx - 18, by - 116], [cx - 8, by - 126], [cx + 8, by - 126], [cx + 18, by - 116], [cx + 17, by - 96], [cx + 12, by - 104], [cx + 6, by - 116], [cx - 6, by - 116], [cx - 12, by - 104]], true, 4); fill(hair, '#5a3a2a', { a: 0.95 }); line(hair, { w: 0.9, closed: true });
      fill(El(cx - 6, by - 106, 1.8, 1.8, 8), '#1a1a22', { a: 1 }); fill(El(cx + 6, by - 106, 1.8, 1.8, 8), '#1a1a22', { a: 1 });
      fill(smooth([[cx - 5, by - 98], [cx, by - 93], [cx + 5, by - 98]], true, 2), '#c84a5a', { a: 0.95 }); P.wash(El(cx - 10, by - 100, 3, 2, 8), '#f09090', { a: 0.5, amp: 0.3, edge: 0 }); P.wash(El(cx + 10, by - 100, 3, 2, 8), '#f09090', { a: 0.5, amp: 0.3, edge: 0 });
      // 팔: 모델을 가리킨다 (오른쪽 위로)
      const arm = smooth([[cx + 26, by - 60], [cx + 40, by - 76], [cx + 56, by - 92], [cx + 62, by - 86], [cx + 48, by - 68], [cx + 32, by - 48]], true, 3); fill(arm, '#e85a7a', { a: 0.95 }); line(arm, { w: 1, closed: true });
      const hand = smooth([[cx + 58, by - 96], [cx + 68, by - 104], [cx + 74, by - 100], [cx + 66, by - 88], [cx + 58, by - 86]], true, 3); P.base(hand, '#f4caa6', 0.4); P.wash(hand, '#d49878', { a: 0.35, amp: 0.4 }); line(hand, { w: 0.9, closed: true });
      // 마이크 (핀)
      fill(El(cx - 10, by - 72, 2, 2, 8), '#1a1a22', { a: 0.95 }); }

    // ── 자막과 띠 ──
    { const x = 196, y = TY + 28; P.ctx.save(); P.ctx.translate(x + 60, y + 20); P.ctx.rotate(-0.05); P.ctx.translate(-(x + 60), -(y + 20));
      P.wash(R(x + 3, y + 4, 122, 42), '#2a1a3a', { a: 0.3, amp: 1, edge: 0 }); fill(R(x, y, 122, 42), '#ffe040', { a: 0.95 }); line(R(x, y, 122, 42), { w: 1.2, closed: true });
      P.text('마시면', x + 61, y + 18, GAEGU(700, 15), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); P.text('키가 쑥쑥!', x + 61, y + 36, GAEGU(700, 17), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); P.ctx.restore(); }
    { const x = 196, y = TY + 84; fill(R(x, y, 122, 30), '#ffffff', { a: 0.9 }); line(R(x, y, 122, 30), { w: 0.9, closed: true, c: '#c8242c' });
      P.text('3박스 + 1박스', x + 6, y + 11, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 1 }); P.text('99,000', x + 116, y + 25, NOTO(700, 13), '#c8242c', { mode: 'source-over', a: 1, align: 'right' });      P.text('무이자 6개월', x + 6, y + 24, NOTO(500, 6), '#4a4a5a', { mode: 'source-over', a: 0.9 }); }
    fill(R(TX, TY + TH - 14, TW, 14), '#e82a3a', { a: 0.95 }); P.text('매진 임박  ·  주문 폭주  ·  상담원 연결 중', TX + TW / 2, TY + TH - 4, NOTO(700, 7), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.text('※ 모델은 원래 컸습니다', TX + TW - 6, TY + TH - 18, NOTO(500, 5), '#4a4a5a', { mode: 'source-over', a: 0.8, align: 'right' });
    // 화면 왼쪽 위: 방송 표시 (채널 이름 자리는 흐린 띠)
    P.base(R(TX + 6, TY + 6, 40, 10), '#ffffff', 0.1); P.wash(R(TX + 8, TY + 8, 36, 6), '#9a9aa8', { a: 0.45, amp: 0.3, edge: 0 }); P.text('LIVE', TX + 54, TY + 14, NOTO(700, 6.5), '#e82a3a', { mode: 'source-over', a: 1 });

    // ── 빨간 도장 "과장 광고 / 제재" (화면 위로 비스듬히) ──
    { const cx = 250, cy = 160; P.ctx.save(); P.ctx.translate(cx, cy); P.ctx.rotate(-0.22);
      P.wash(R(-58, -30, 116, 60), '#c8242c', { a: 0.18, amp: 1, edge: 0, gran: 0.2 });
      line(R(-56, -28, 112, 56), { w: 3, closed: true, c: '#c8242c', gap: 0.08, a: 0.85, wob: 0.8 }); line(R(-50, -22, 100, 44), { w: 1, closed: true, c: '#c8242c', gap: 0.1, a: 0.7 });
      P.text('과장 광고', 0, -4, NOTO(700, 15), '#c8242c', { mode: 'multiply', a: 0.9, align: 'center' }); P.text('제 재', 0, 17, NOTO(700, 17), '#c8242c', { mode: 'multiply', a: 0.9, align: 'center' });
      P.ctx.restore(); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 자막이 통통 튄다
      { const d = Math.abs(Math.sin(t * 3)) * 3; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(200, 40 - d, 114, 3); fg.globalAlpha = 1; }
      // 병이 반짝 (별 셋)
      for (let i = 0; i < 3; i++) { const u = ((t * 0.7 + i * 0.33) % 1); const a = Math.sin(u * 3.14); fg.globalAlpha = a; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.2; const x = 196 + i * 8, y = 30 + i * 10; fg.beginPath(); fg.moveTo(x - 4, y); fg.lineTo(x + 4, y); fg.moveTo(x, y - 4); fg.lineTo(x, y + 4); fg.stroke(); }
      fg.globalAlpha = 1;
      // 매진 임박 띠 깜빡
      if (Math.floor(t * 2.5) & 1) { fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(TX, TY + TH - 14, TW, 14); fg.globalAlpha = 1; }
      // 남은 수량이 줄어든다
      { const n = Math.max(0, 128 - Math.floor(t * 3) % 128); fg.globalAlpha = 0.95; fg.fillStyle = '#ffffff'; fg.fillRect(196, 130, 122, 12); fg.fillStyle = '#c8242c'; fg.font = NOTO(700, 7); fg.textAlign = 'left'; fg.fillText('남은 수량 ' + n + '세트', 200, 139); fg.globalAlpha = 1; }
      // 쇼호스트 손가락이 까딱
      { const d = Math.sin(t * 4) * 2; fg.globalAlpha = 0.2; fg.fillStyle = '#ffffff'; fg.fillRect(124, 64 + d, 10, 3); fg.globalAlpha = 1; }
      // 도장이 쿵 (처음 1초 뒤 살짝 커졌다 줄어듦 → 흰 번짐)
      { const u = (t % 6) / 6; if (u < 0.08) { fg.globalAlpha = 0.4 * (1 - u / 0.08); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(250, 160, 70 * (1 + u * 4), 40 * (1 + u * 4), -0.22, 0, 6.28); fg.fill(); fg.globalAlpha = 1; } }
      // 스튜디오 조명 반짝
      for (let i = 0; i < 4; i++) { fg.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + i * 1.5); fg.fillStyle = '#ffffff'; fg.fillRect(TX + 30 + i * 80, TY + TH - 36 + (i % 2) * 8, 6, 1.4); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.heightAd = { w: 358, h: 240, setup: heightAd };
})(typeof globalThis !== 'undefined' ? globalThis : this);
