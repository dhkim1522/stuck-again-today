// 이벤트 한 컷: 관제 마비 (전용 그림, air-incident). 수채화 펜 담채판, 358×240.
//   terminalNight: 새벽 3시의 공항 대합실. 안내판은 줄마다 빨간 "결항", 창밖은 불 꺼진 비행기.
//   앞의 긴 의자에 주인공(주황 후드, 빨간 헤드폰)이 빨간 여행 가방을 베고 담요를 덮고 누웠고, 뒤 의자에도 사람들이 쓰러져 잔다.
//   "여행객들이 공항에서 밤을 새웠다."
// 읽혀야 하는 것: ① 누워 자는 주인공과 베개가 된 가방(화면 아래 절반) ② 줄줄이 "결항" ③ 03:10 시계와 어두운 창.
// 구도 (ART_RULES.md "사람 사건"): 주인공을 가까이, 머리 ~40칸. 가장 밝은 곳은 안내판의 결항 글자와 주인공 얼굴에 떨어진 그 빛. 항공사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function terminalNight(canvases, dpr) {
    const W = 358, H = 240, seed = 1701;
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

    // ── 바탕: 위는 밤의 큰 유리창(짙은 남색), 아래는 어둑한 대합실 바닥 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#141a3c'); g.addColorStop(0.4, '#2a3260'); g.addColorStop(0.42, '#4a4a60'); g.addColorStop(0.6, '#3a3a50'); g.addColorStop(1, '#2a2838'); return g; } });
    // 창 기둥과 창틀
    [60, 180, 300].forEach((x) => fill(R(x - 3, 4, 6, 98), '#3a3c50', { a: 0.9 }));
    line([[4, 100], [354, 100]], { w: 1, a: 0.6 });
    // 창밖: 불 꺼진 비행기 한 대(실루엣), 활주로 등 몇 개, 관제탑의 꺼진 불
    { const px = 150, py = 70; const body = smooth([[px, py], [px + 40, py - 8], [px + 120, py - 9], [px + 150, py - 4], [px + 144, py + 6], [px + 40, py + 8]], true, 4); P.base(body, '#1c2248', 0.6); line(body, { w: 0.8, closed: true, c: '#4a5288', a: 0.8 });
      const tail = smooth([[px + 124, py - 8], [px + 136, py - 34], [px + 150, py - 34], [px + 146, py - 6]], true, 2); P.base(tail, '#1c2248', 0.5); line(tail, { w: 0.8, closed: true, c: '#4a5288', a: 0.8 });
      P.base([[px + 60, py + 4], [px + 96, py + 4], [px + 104, py + 14], [px + 70, py + 14]], '#1c2248', 0.5); for (let k = 0; k < 10; k++) P.wash(El(px + 48 + k * 9, py - 2, 1.4, 1.2, 6), '#2a3260', { a: 0.9, amp: 0.1, edge: 0 }); }   // 창도 꺼졌다
    for (let k = 0; k < 7; k++) P.wash(El(20 + k * 52, 94, 1.2, 1.2, 6), '#5a78c8', { a: 0.9, amp: 0.1, edge: 0 });   // 유도등
    { const tx = 318, ty = 40; fill(R(tx - 3, ty, 6, 60), '#2a3060', { a: 0.9 }); fill(El(tx, ty, 11, 7, 14), '#2a3060', { a: 0.9 }); line(El(tx, ty, 11, 7, 14), { w: 0.7, closed: true, c: '#4a5288' }); }   // 관제탑(불 꺼짐)

    // ── 안내판: 왼쪽 위, 줄마다 결항 ──
    { const bx = 16, by = 12, bw = 126, bh = 70;
      fill(R(bx, by, bw, bh), '#0e1230', { a: 0.97 }); line(R(bx, by, bw, bh), { w: 1, closed: true });
      P.text('출발', bx + 6, by + 11, NOTO(700, 7), '#f6f0d8', { mode: 'source-over', a: 0.95 }); P.text('03:10', bx + bw - 6, by + 11, NOTO(700, 7), '#f6f0d8', { mode: 'source-over', a: 0.95, align: 'right' });
      line([[bx + 4, by + 14], [bx + bw - 4, by + 14]], { w: 0.5, a: 0.5, c: '#6a7ab8' });
      [['00:40', '남쪽섬'], ['01:15', '큰나라'], ['02:05', '달빛섬'], ['02:50', '먼나라'], ['06:30', '휴양지']].forEach(([tm, to], i) => { const y = by + 25 + i * 10.6; P.text(tm, bx + 6, y, NOTO(500, 6.5), '#c8d0f0', { mode: 'source-over', a: 0.9 }); P.text(to, bx + 34, y, NOTO(500, 6.5), '#f6f0d8', { mode: 'source-over', a: 0.9 }); P.text('결항', bx + bw - 6, y, NOTO(700, 7), '#ff6a5a', { mode: 'source-over', a: 0.98, align: 'right' }); });
      P.wash(El(bx + bw / 2, by + bh / 2, bw * 0.8, bh * 0.9, 24), '#ff9a8a', { a: 0.1, mode: 'screen', amp: 3, edge: 0, gran: 0 });   // 판의 빛이 번진다
    }
    // 종이 안내문: 기둥에 붙은 "관제 시스템 장애 / 복구 시각 미정"
    { const x = 236, y = 16; fill(R(x, y, 56, 30), '#fbfaf6', { a: 0.95 }); line(R(x, y, 56, 30), { w: 0.7, closed: true }); P.text('관제 시스템 장애', x + 28, y + 11, NOTO(700, 5.5), INK, { mode: 'source-over', a: 0.95, align: 'center' }); P.text('복구 시각 : 미정', x + 28, y + 20, NOTO(500, 5.5), '#c8303c', { mode: 'source-over', a: 0.95, align: 'center' }); P.text('죄송합니다', x + 28, y + 27, NOTO(500, 4.5), '#5a5a6a', { mode: 'source-over', a: 0.9, align: 'center' }); }

    // ── 뒤의 의자 줄: 쓰러져 자는 사람들(작게), 가방 위의 아이 ──
    const SK = '#f2c6a2', SKD = '#d49878';
    const BY = 128;   // 뒷줄 의자 앉는 면
    fill(R(4, BY - 22, 350, 22), '#3c4a7a', { a: 0.9 }); line([[4, BY - 22], [354, BY - 22]], { w: 0.9 }); line([[4, BY], [354, BY]], { w: 0.8, a: 0.6 });   // 등받이
    for (let x = 34; x < 354; x += 40) line([[x, BY - 22], [x, BY]], { w: 0.5, a: 0.4 });
    // 사람 1: 등받이에 머리를 젖히고 입을 벌린 아저씨 (왼쪽)
    { const x = 54; const body = smooth([[x - 16, BY], [x - 14, BY - 16], [x, BY - 20], [x + 14, BY - 16], [x + 16, BY]], true, 3); fill(body, '#6a5a7a', { a: 0.95 }); line(body, { w: 0.8, closed: true });
      P.base(El(x, BY - 32, 11, 12, 16), SK, 0.4); line(El(x, BY - 32, 11, 12, 16), { w: 0.8, closed: true }); P.base(smooth([[x - 11, BY - 34], [x - 8, BY - 43], [x + 8, BY - 43], [x + 11, BY - 34], [x, BY - 38]], true, 2), '#3a3a4a', 0.3);
      P.wash(El(x, BY - 26, 2.6, 3.4, 8), '#5a2a3a', { a: 0.9, amp: 0.1, edge: 0 }); line([[x - 6, BY - 33], [x - 2, BY - 33]], { w: 0.8, gap: 0 }); line([[x + 2, BY - 33], [x + 6, BY - 33]], { w: 0.8, gap: 0 }); }
    // 사람 2: 옆 사람 어깨에 기대 자는 사람 둘 (가운데 뒤)
    { const x = 150; [[-14, '#8a4a5a', '#2a2230'], [12, '#4a7a8a', '#6a3a2a']].forEach(([dx, col, hair], i) => { const cx = x + dx; const body = smooth([[cx - 14, BY], [cx - 12, BY - 14], [cx, BY - 18], [cx + 12, BY - 14], [cx + 14, BY]], true, 3); fill(body, col, { a: 0.95 }); line(body, { w: 0.8, closed: true }); const hy = BY - 28, tilt = i ? -5 : 5; P.base(El(cx + tilt, hy, 10, 11, 16), SK, 0.4); line(El(cx + tilt, hy, 10, 11, 16), { w: 0.8, closed: true }); P.base(smooth([[cx + tilt - 10, hy - 2], [cx + tilt - 7, hy - 11], [cx + tilt + 7, hy - 11], [cx + tilt + 10, hy - 2], [cx + tilt, hy - 6]], true, 2), hair, 0.3); line([[cx + tilt - 5, hy + 1], [cx + tilt - 2, hy + 1]], { w: 0.8, gap: 0 }); line([[cx + tilt + 2, hy + 1], [cx + tilt + 5, hy + 1]], { w: 0.8, gap: 0 }); }); }
    // 사람 3: 가방 위에 엎드려 자는 아이와 그 옆 엄마의 담요 (오른쪽)
    { const x = 286; fill(R(x - 26, BY - 16, 34, 20), '#2a7a8a', { a: 0.95 }); line(R(x - 26, BY - 16, 34, 20), { w: 0.8, closed: true }); line([[x - 26, BY - 6], [x + 8, BY - 6]], { w: 0.5, a: 0.4 });   // 파란 가방(옆으로 눕힘)
      const kid = smooth([[x - 22, BY - 16], [x - 18, BY - 26], [x - 4, BY - 28], [x + 4, BY - 20], [x + 2, BY - 16]], true, 3); fill(kid, '#f0c040', { a: 0.95 }); line(kid, { w: 0.8, closed: true });
      P.base(El(x - 6, BY - 30, 8, 8, 14), SK, 0.4); line(El(x - 6, BY - 30, 8, 8, 14), { w: 0.8, closed: true }); P.base(smooth([[x - 14, BY - 31], [x - 12, BY - 38], [x, BY - 38], [x + 2, BY - 31], [x - 6, BY - 34]], true, 2), '#4a2a1a', 0.3);
      const mom = smooth([[x + 10, BY], [x + 12, BY - 18], [x + 24, BY - 24], [x + 40, BY - 18], [x + 44, BY]], true, 3); fill(mom, '#a0b0d0', { a: 0.95 }); line(mom, { w: 0.8, closed: true }); for (let k = 0; k < 3; k++) line([[x + 14 + k * 8, BY - 6], [x + 20 + k * 8, BY - 20]], { w: 0.5, a: 0.4 });   // 담요 주름
      P.base(El(x + 26, BY - 30, 9, 10, 14), SK, 0.4); line(El(x + 26, BY - 30, 9, 10, 14), { w: 0.8, closed: true }); P.base(smooth([[x + 17, BY - 30], [x + 20, BY - 40], [x + 32, BY - 40], [x + 35, BY - 30], [x + 36, BY - 20], [x + 30, BY - 26]], true, 3), '#6a3a2a', 0.3); line([[x + 22, BY - 29], [x + 25, BY - 29]], { w: 0.8, gap: 0 }); line([[x + 28, BY - 29], [x + 31, BY - 29]], { w: 0.8, gap: 0 }); }
    // 바닥: 콘센트 기둥의 충전선, 종이컵
    P.wash(R(4, BY, 350, 40), '#2a2838', { a: 0.4, amp: 1, edge: 0 });
    line(smooth([[330, BY + 2], [318, BY + 12], [300, BY + 16], [286, BY + 26]], false, 3), { w: 1, c: '#f6f6f6', a: 0.8, gap: 0 });

    // ── 앞의 긴 의자와 주인공: 빨간 가방을 베고 누웠다. 머리는 왼쪽, 몸은 오른쪽으로 ──
    const FY = 196;   // 앞 의자 앉는 면
    fill(R(4, FY, 350, 10), '#3c4a7a', { a: 0.95 }); line([[4, FY], [354, FY]], { w: 1 }); line([[4, FY + 10], [354, FY + 10]], { w: 0.8, a: 0.6 });
    [[60, FY + 10], [180, FY + 10], [300, FY + 10]].forEach(([x, y]) => { fill(R(x - 4, y, 8, 30), '#2a3050', { a: 0.95 }); line(R(x - 4, y, 8, 30), { w: 0.8, closed: true }); });
    // 가방: 빨간 여행 가방을 옆으로 눕혀 베개로
    { const x = 36, y = FY - 30; fill(R(x, y, 70, 32), '#c8403c', { a: 0.95 }); line(R(x, y, 70, 32), { w: 1, closed: true }); for (let k = 1; k < 5; k++) line([[x + k * 14, y + 1], [x + k * 14, y + 31]], { w: 0.5, a: 0.4, c: '#ffffff' }); fill(R(x + 26, y - 5, 18, 6), '#8a2a2a', { a: 0.95 }); line(R(x + 26, y - 5, 18, 6), { w: 0.7, closed: true });
      fill(R(x + 54, y + 6, 10, 14), '#fbfaf6', { a: 0.95 }); line(R(x + 54, y + 6, 10, 14), { w: 0.6, closed: true }); P.text('ICN', x + 59, y + 15, NOTO(700, 4.5), INK, { a: 0.9, align: 'center' }); }   // 꼬리표
    // 몸: 담요를 덮고 무릎을 구부렸다 (오른쪽으로 길게)
    { const bl = smooth([[104, FY - 34], [150, FY - 40], [210, FY - 34], [262, FY - 46], [300, FY - 36], [312, FY - 14], [304, FY], [110, FY], [100, FY - 16]], true, 4);
      fill(bl, '#2e4a8a', { a: 0.95 }); P.wash(smooth([[200, FY - 36], [262, FY - 46], [300, FY - 36], [312, FY - 14], [304, FY], [206, FY]], true, 3), '#1c3060', { a: 0.4, amp: 0.8, edge: 0.2 }); line(bl, { w: 1.1, closed: true });
      [[[126, FY - 30], [140, FY - 8]], [[176, FY - 34], [186, FY - 6]], [[244, FY - 38], [236, FY - 6]]].forEach((l) => line(smooth(l, false, 3), { w: 0.6, a: 0.45, c: '#8aa0d8', wob: 1 }));   // 담요 주름
      P.text('기내용', 210, FY - 14, NOTO(500, 5), '#8aa0d8', { mode: 'source-over', a: 0.6 });   // 담요 귀퉁이 글자
      // 발: 담요 끝에 운동화 한 짝이 삐죽
      const shoe = smooth([[300, FY - 10], [316, FY - 14], [328, FY - 8], [324, FY], [302, FY]], true, 3); fill(shoe, '#fbfaf6', { a: 0.95 }); line(shoe, { w: 0.8, closed: true }); line([[306, FY - 4], [322, FY - 6]], { w: 0.6, a: 0.5 }); }
    // 어깨와 후드: 주황 겉옷이 담요 위로 나온다
    { const sh = smooth([[98, FY - 20], [96, FY - 44], [112, FY - 56], [144, FY - 54], [160, FY - 40], [150, FY - 26], [112, FY - 24]], true, 4); fill(sh, '#e88a3a', { a: 0.95 }); line(sh, { w: 1, closed: true }); line([[112, FY - 50], [142, FY - 50]], { w: 0.7, a: 0.5, c: '#93431c' }); }
    // 머리: 가방 위에 옆으로 누운 얼굴(오른쪽 위를 본다, 눈 감음), 짧은 검은 머리, 빨간 헤드폰
    { const hx = 76, hy = FY - 54, hr = 20;
      const hair = smooth([[hx - hr - 2, hy + 4], [hx - hr, hy - hr * 0.7], [hx - 6, hy - hr - 3], [hx + 10, hy - hr - 1], [hx + hr, hy - hr * 0.5], [hx + hr - 4, hy + 2], [hx + 8, hy - 6], [hx - 8, hy - 2]], true, 4);
      const face = smooth([[hx - hr + 2, hy + 2], [hx - hr + 4, hy + 12], [hx - 4, hy + hr + 2], [hx + 12, hy + hr - 2], [hx + hr, hy + 6], [hx + hr - 2, hy - 6], [hx + 6, hy - 8], [hx - 10, hy - 4]], true, 4);
      P.base(face, '#f6d2b4', 0.4); P.wash(face, '#e8b898', { a: 0.3, amp: 0.5, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(hx - hr, hy, hx + hr, hy); g.addColorStop(0, '#d49878'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); return g; } }); line(face, { w: 1, closed: true });
      fill(hair, '#1e1a2c', { a: 0.97 }); line(hair, { w: 1, closed: true });
      // 감은 눈 둘(누워서 옆으로), 입은 조금 벌어짐, 볼 홍조
      line(smooth([[hx - 2, hy + 4], [hx + 2, hy + 7], [hx + 6, hy + 5]], false, 3), { w: 1, gap: 0 }); line(smooth([[hx + 6, hy + 14], [hx + 10, hy + 16], [hx + 14, hy + 13]], false, 3), { w: 1, gap: 0 });
      P.wash(El(hx - 8, hy + 14, 2.2, 3, 8), '#8a3a4a', { a: 0.85, amp: 0.1, edge: 0 }); P.wash(El(hx - 3, hy + 11, 3.2, 1.8, 8), '#f09090', { a: 0.4, amp: 0.1, edge: 0 });
      // 빨간 헤드폰: 머리띠가 정수리에서 귀로, 귀마개 하나가 위쪽 귀에
      line(smooth([[hx - hr + 2, hy - 2], [hx - 10, hy - hr - 4], [hx + 10, hy - hr - 4], [hx + hr + 2, hy - 2]], false, 4), { w: 3.2, c: '#d8343c', gap: 0, a: 0.95 });
      fill(El(hx + hr - 2, hy, 6, 8, 12), '#d8343c', { a: 0.97 }); line(El(hx + hr - 2, hy, 6, 8, 12), { w: 0.8, closed: true }); P.wash(El(hx + hr - 1, hy, 3, 4.5, 10), '#8a1a2a', { a: 0.6, amp: 0.2, edge: 0 });
      // 침 한 줄 (자조)
      line(smooth([[hx - 9, hy + 16], [hx - 12, hy + 22], [hx - 12, hy + 27]], false, 3), { w: 0.8, c: '#8ac8f0', a: 0.8, gap: 0 });
    }
    // 바닥의 폰: 충전 중, 알림 "항공편이 결항되었습니다"
    { const x = 150, y = FY + 18; fill(R(x, y, 30, 16), '#1e1a28', { a: 0.97 }); line(R(x, y, 30, 16), { w: 0.8, closed: true }); P.base(R(x + 2, y + 2, 26, 12), '#2a3a5a', 0.1); P.wash(R(x + 2, y + 2, 26, 12), '#6aa0ff', { a: 0.5, mode: 'screen', amp: 0.2, edge: 0, gran: 0 }); P.text('결항 안내 (3)', x + 15, y + 10, NOTO(700, 4.5), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' }); line(smooth([[x + 30, y + 8], [x + 60, y + 10], [x + 100, y + 4], [x + 140, y + 8]], false, 3), { w: 0.8, c: '#f6f6f6', a: 0.7, gap: 0 }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 안내판 "결항" 다섯 줄이 번갈아 깜빡인다
      for (let i = 0; i < 5; i++) { if (Math.sin(t * 2.4 + i * 1.3) > 0.4) { fg.globalAlpha = 0.2; fg.fillStyle = '#ff6a5a'; fg.fillRect(16 + 126 - 24, 12 + 18 + i * 10.6, 20, 9); } }
      fg.globalAlpha = 1;
      // 판의 빛이 주인공 얼굴에 어린다
      { const a = 0.08 + 0.05 * Math.sin(t * 1.2); fg.globalAlpha = a; fg.fillStyle = '#ffb0a0'; fg.beginPath(); fg.ellipse(80, 148, 40, 30, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 숨: 가슴(담요)이 천천히 오르내린다 + 코 고는 "z"
      { const d = Math.sin(t * 1.1) * 1.2; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.fillRect(120, FY - 38 + d, 60, 3); fg.globalAlpha = 1; }
      for (let i = 0; i < 2; i++) { const u = ((t * 0.4 + i * 0.5) % 1); fg.globalAlpha = (1 - u) * 0.9; fg.fillStyle = '#c8d8ff'; fg.font = `700 ${8 + u * 6}px Gaegu, sans-serif`; fg.textAlign = 'left'; fg.fillText('z', 60 - u * 14, FY - 70 - u * 24); }
      fg.globalAlpha = 1;
      // 비행기 꼬리의 빨간 점(충돌 방지등)만 깜빡인다
      if (Math.floor(t * 1.4) % 2 === 0) { fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(292, 36, 1.8, 0, 6.28); fg.fill(); fg.globalAlpha = 0.3; fg.beginPath(); fg.arc(292, 36, 5, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 폰 화면이 켜졌다 꺼졌다 (알림)
      if (Math.sin(t * 0.9) > 0.5) { fg.globalAlpha = 0.25; fg.fillStyle = '#9ac0ff'; fg.fillRect(152, FY + 20, 26, 12); fg.globalAlpha = 1; }
      // 뒷줄의 머리가 꾸벅 (가운데 둘)
      { const d = Math.max(0, Math.sin(t * 0.7)) * 2; fg.globalAlpha = 0.22; fg.fillStyle = '#ffffff'; fg.fillRect(132, BY - 40 + d, 14, 2); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.terminalNight = { w: 358, h: 240, setup: terminalNight };
})(typeof globalThis !== 'undefined' ? globalThis : this);
