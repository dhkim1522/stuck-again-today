// 이벤트 한 컷: 횡령 "일부 오해" 해명 기자회견 (전용 그림, embezzle의 clear 단계). 수채화 펜 담채판, 358×240.
//   halfBelieved: 사과 기자회견이 아니라 해명 자리. 대표는 고개를 숙이지 않고 연단에 서서 손바닥을 펴 보이고, 큰 화면에는 "해명 자료"와
//   거의 다 파란 원그래프("오해 92%"). 앞줄 기자들은 왼쪽 둘이 받아 적고, 가운데는 폰을 치켜들었고, 오른쪽 둘은 고개를 갸웃하거나 팔짱을 꼈다 — "믿는 사람은 반쯤".
// 읽혀야 하는 것: ① 화면의 "해명 자료"와 원그래프 ② 손바닥을 편 대표(눈은 옆을 본다) ③ 반은 적고 반은 팔짱 낀 기자석.
// 구도 (ART_RULES.md "사람 사건"): 대표는 허리 위로 크게(머리 40칸), 화면은 틀 안의 틀. 가장 밝은 곳은 화면. 회사 이름 자리는 흐린 띠.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function halfBelieved(canvases, dpr) {
    const W = 358, H = 240, seed = 811;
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

    // ── 회견장: 푸른 회색 벽, 어두운 바닥. 가장자리는 종이 ──
    const blob = smooth([[8, 12], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7e8aae'); g.addColorStop(0.68, '#b4b8c8'); g.addColorStop(0.7, '#56526a'); g.addColorStop(1, '#2e2a3e'); return g; } });
    const FY = 168;
    line([[6, FY], [352, FY]], { w: 0.7, a: 0.4 });
    // 벽의 이름 띠(흐림)와 "기자회견"
    P.wash(R(232, 14, 104, 12), '#6e748e', { a: 0.5, amp: 0.6, edge: 0 }); P.wash(R(250, 17, 60, 6), '#4a4e68', { a: 0.4, amp: 0.4, edge: 0 });
    P.text('해명 기자회견', 284, 38, NOTO(700, 8), '#2a2a44', { mode: 'source-over', a: 0.7, align: 'center' });

    // ── 큰 화면: 해명 자료 ──
    const sx = 28, sy = 18, sw = 178, sh = 106;
    P.wash(R(sx - 8, sy - 8, sw + 16, sh + 16), '#ffffff', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.base(R(sx, sy, sw, sh), '#f8fafd', 0.4); P.wash(R(sx, sy, sw, sh), '#e6ecf8', { a: 0.3, amp: 0.5, gran: 0.04, edge: 0.2 }); line(R(sx, sy, sw, sh), { w: 1.3, closed: true });
    P.text('해명 자료', sx + 10, sy + 19, NOTO(700, 12), '#1c2a5a', { mode: 'source-over', a: 1 });
    line([[sx + 8, sy + 25], [sx + sw - 8, sy + 25]], { w: 0.8, c: '#1c2a5a', a: 0.6, gap: 0 });
    P.text('· 사라진 회삿돈 → 회계 처리 착오', sx + 10, sy + 44, NOTO(500, 7.5), '#2a2a3a', { mode: 'source-over', a: 0.95 });
    P.text('· 주차장의 차 3대 → 업무용', sx + 10, sy + 58, NOTO(500, 7.5), '#2a2a3a', { mode: 'source-over', a: 0.95 });
    P.text('· 횡령 아님', sx + 10, sy + 74, NOTO(700, 8), '#c8303c', { mode: 'source-over', a: 1 });
    P.text('(일부 오해)', sx + 54, sy + 74, NOTO(500, 7), '#c8303c', { mode: 'source-over', a: 0.9 });
    P.text('※ 자세한 것은 추후', sx + 10, sy + 94, NOTO(400, 5.5), '#6a6a7a', { mode: 'source-over', a: 0.9 });
    // 원그래프: 거의 다 "오해"
    const pcx = sx + 142, pcy = sy + 66, pr = 24;
    fill(El(pcx, pcy, pr, pr, 30), '#3f78c8', { a: 0.9 });
    const wedge = [[pcx, pcy]]; for (let a = -Math.PI / 2; a <= -Math.PI / 2 + 0.5; a += 0.05) wedge.push([pcx + Math.cos(a) * pr, pcy + Math.sin(a) * pr]);
    fill(wedge, '#d8443c', { a: 0.95 }); line(El(pcx, pcy, pr, pr, 30), { w: 0.9, closed: true });
    P.text('오해', pcx - 4, pcy + 4, NOTO(700, 8), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.text('92%', pcx - 4, pcy + 13, NOTO(700, 7), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.text('착오 8%', pcx + 14, pcy - 28, NOTO(500, 6), '#c8303c', { mode: 'source-over', a: 1 });
    // 화면 빛이 바닥과 연단에 떨어진다
    P.wash([[sx, sy + sh], [sx + sw, sy + sh], [sx + sw + 50, 236], [sx - 20, 236]], '#dfe8ff', { a: 0.16, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    // ── 대표: 연단에 서서 손바닥을 펴 보인다 ──
    const cx = 268;
    // 몸(남색 양복, 허리 위)
    const suit = smooth([[cx - 42, 156], [cx - 40, 120], [cx - 26, 102], [cx - 9, 96], [cx + 9, 96], [cx + 26, 102], [cx + 40, 120], [cx + 42, 156]], false, 5);
    fill(suit, '#2c3058', { a: 0.95 }); P.wash(smooth([[cx + 10, 100], [cx + 26, 102], [cx + 40, 120], [cx + 42, 156], [cx + 14, 156]], true, 3), '#181a3a', { a: 0.4, amp: 0.6, edge: 0.2, gran: 0.04 }); line(suit, { w: 1.1 });
    P.base([[cx - 10, 98], [cx + 10, 98], [cx, 122]], '#f6f6fa', 0.3); line([[cx - 10, 98], [cx, 122], [cx + 10, 98]], { w: 0.7 });
    P.base([[cx - 3, 100], [cx + 3, 100], [cx + 2, 128], [cx - 2, 128]], '#9a2a3a', 0.2);
    // 목과 머리
    const neck = R(cx - 7, 84, 14, 16); P.base(neck, '#e8bc9a', 0.4); P.wash(neck, '#c89070', { a: 0.4, amp: 0.5, edge: 0 });
    const face = smooth([[cx - 17, 62], [cx - 8, 54], [cx + 8, 54], [cx + 17, 62], [cx + 17, 80], [cx + 8, 92], [cx - 8, 92], [cx - 17, 80]], true, 4);
    P.base(face, '#f2cca8', 0.5); P.wash(face, '#d8a080', { a: 0.35, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(cx - 17, 0, cx + 17, 0); g.addColorStop(0, '#fbe0c4'); g.addColorStop(1, '#cc8c6c'); return g; } }); line(face, { w: 1, closed: true });
    const hair = smooth([[cx - 18, 70], [cx - 18, 58], [cx - 10, 50], [cx + 10, 50], [cx + 19, 58], [cx + 19, 66], [cx + 10, 60], [cx - 6, 60], [cx - 14, 66]], true, 4); fill(hair, '#3a3038', { a: 0.97 }); line(hair, { w: 1, closed: true });
    P.wash(El(cx - 2, 52, 10, 3, 10), '#8a8090', { a: 0.5, amp: 0.3, edge: 0 });   // 흰머리 한 줄
    // 표정: 눈은 옆(화면 반대쪽)을 본다, 눈썹은 짝짝이, 입은 애써 웃음
    for (const [ex, k] of [[cx - 7, 0], [cx + 7, 1]]) { P.base(El(ex, 72, 4, 2.6, 10), '#ffffff', 0.2); fill(El(ex + 2.2, 72.3, 1.7, 1.7, 8), '#1a1a22', { a: 1 }); line(smooth([[ex - 5, 65 - k * 2], [ex, 63 - k * 3], [ex + 5, 65 - k]], false, 2), { w: 1.2, gap: 0 }); }
    line(smooth([[cx - 6, 84], [cx - 1, 86], [cx + 6, 83]], false, 3), { w: 1, gap: 0 });
    P.wash(El(cx - 12, 80, 3.5, 2.2, 8), '#f09090', { a: 0.4, amp: 0.3, edge: 0 }); P.wash(El(cx + 12, 80, 3.5, 2.2, 8), '#f09090', { a: 0.4, amp: 0.3, edge: 0 });
    // 오른팔: 화면 쪽으로 뻗어 손바닥을 편다 ("진정하시고")
    const AY = 34;   // 손은 화면(원그래프) 아래로
    P.ink(smooth([[cx - 36, 122], [cx - 58, 134 + AY * 0.4], [cx - 74, 112 + AY]], false, 6), { c: '#2c3058', w: 11, gap: 0, a: 1 });
    P.ink(smooth([[cx - 36, 122], [cx - 58, 134 + AY * 0.4], [cx - 74, 112 + AY]], false, 6), { c: INK, w: 0.8, gap: 0.1, a: 0.5 });
    P.base(R(cx - 84, 104 + AY, 14, 10), '#f6f6fa', 0.3);   // 소맷부리
    const palm = smooth([[cx - 96, 106 + AY], [cx - 92, 90 + AY], [cx - 80, 86 + AY], [cx - 70, 92 + AY], [cx - 70, 108 + AY], [cx - 80, 114 + AY], [cx - 92, 112 + AY]], true, 3);
    P.base(palm, '#f2cca8', 0.4); P.wash(palm, '#d8a080', { a: 0.3, amp: 0.5 }); line(palm, { w: 0.9, closed: true });
    for (const [fx, fy, tx, ty] of [[cx - 94, 92, cx - 100, 76], [cx - 87, 88, cx - 90, 70], [cx - 80, 87, cx - 80, 69], [cx - 73, 90, cx - 70, 74], [cx - 70, 104, cx - 60, 100]]) { P.ink([[fx, fy + AY], [tx, ty + AY]], { c: '#f2cca8', w: 5.5, gap: 0, a: 1 }); P.ink([[fx, fy + AY], [tx, ty + AY]], { c: INK, w: 0.7, gap: 0.1, a: 0.6 }); P.base(El(tx, ty + AY, 2.6, 2.6, 8), '#f2cca8', 0.2); }
    line([[cx - 86, 98 + AY], [cx - 82, 104 + AY]], { w: 0.5, a: 0.5 }); line([[cx - 80, 97 + AY], [cx - 76, 102 + AY]], { w: 0.5, a: 0.5 });   // 손금
    // 연단
    const pod = [[cx - 46, 150], [cx + 46, 150], [cx + 54, 238], [cx - 54, 238]];
    fill(pod, '#5a4a48', { a: 0.95 }); P.wash([[cx + 8, 150], [cx + 46, 150], [cx + 54, 238], [cx + 14, 238]], '#2e2426', { a: 0.4, amp: 0.8, edge: 0.2, gran: 0.04 }); line(pod, { w: 1.1, closed: true });
    P.base(R(cx - 50, 146, 100, 6), '#8a7a74', 0.3); line(R(cx - 50, 146, 100, 6), { w: 0.9, closed: true });
    // 왼손은 연단 모서리를 꽉 쥐었다
    const grip = smooth([[cx + 22, 146], [cx + 24, 136], [cx + 40, 134], [cx + 46, 142], [cx + 44, 150], [cx + 24, 150]], true, 3); P.base(grip, '#f2cca8', 0.4); P.wash(grip, '#d8a080', { a: 0.35, amp: 0.4 }); line(grip, { w: 0.9, closed: true });
    for (let k = 0; k < 3; k++) line([[cx + 28 + k * 5, 137], [cx + 29 + k * 5, 146]], { w: 0.5, a: 0.5 });
    P.base(R(cx + 10, 132, 14, 8), '#f6f6fa', 0.3);
    // 이름표 "대표이사"와 마이크 둘
    P.base([[cx - 30, 160], [cx + 30, 160], [cx + 31, 176], [cx - 31, 176]], '#fbf8ea', 0.3); line([[cx - 30, 160], [cx + 30, 160], [cx + 31, 176], [cx - 31, 176]], { w: 0.9, closed: true });
    P.text('대표이사', cx, 171, NOTO(700, 8), INK, { a: 0.95, align: 'center' });
    for (const [mx, c] of [[cx - 26, '#d8443c'], [cx - 14, '#3f78c8']]) { P.ink([[mx + 4, 148], [mx, 120]], { c: '#3a3c58', w: 2.2, gap: 0 }); const hd = El(mx, 116, 4, 5.6, 12); P.base(hd, '#55587a', 0.3); line(hd, { w: 0.7, closed: true }); P.base(R(mx - 4, 122, 8, 7), c, 0.3); line(R(mx - 4, 122, 8, 7), { w: 0.6, closed: true }); }

    // ── 앞줄 기자들의 뒷모습: 왼쪽 둘은 받아 적고, 가운데는 폰, 오른쪽 둘은 갸웃·팔짱 ──
    function reporter(x, y, r, kind) {
      const sh = smooth([[x - r * 2.3, 246], [x - r * 2, y + r * 2], [x - r * 1.05, y + r * 1.2], [x + r * 1.05, y + r * 1.2], [x + r * 2, y + r * 2], [x + r * 2.3, 246]], false, 5);
      P.base(sh, kind === 'cross' ? '#1c1c38' : '#161632', 0.7);
      if (kind === 'cross') { // 팔꿈치가 양옆으로 나와 있다
        P.base(smooth([[x - r * 2.1, y + r * 2.6], [x - r * 2.9, y + r * 2.2], [x - r * 2.2, y + r * 3.4]], true, 3), '#1c1c38', 0.5); P.base(smooth([[x + r * 2.1, y + r * 2.6], [x + r * 2.9, y + r * 2.2], [x + r * 2.2, y + r * 3.4]], true, 3), '#1c1c38', 0.5);
        P.ink([[x - r * 2.6, y + r * 3.1], [x + r * 2.6, y + r * 2.9]], { c: '#34345a', w: 1, gap: 0.05, a: 0.6 });
      }
      const tilt = kind === 'tilt' ? 0.25 : 0;
      const hd = El(x + tilt * r * 0.8, y, r, r * 1.15, 20).map(([px, py]) => { const dx = px - x, dy = py - y; return [x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; });
      P.base(hd, '#101026', 0.5);
      P.ink(smooth([[x - r, y], [x - r * 0.7, y - r * 0.9], [x, y - r * 1.15], [x + r * 0.7, y - r * 0.9], [x + r, y]], false, 5).map(([px, py]) => { const dx = px - x, dy = py - y; return [x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; }), { c: '#8a9ae0', w: 1, gap: 0.05, a: 0.7 });
      if (kind === 'write') { // 옆으로 올라온 손과 펜, 수첩 귀퉁이
        P.ink([[x + r * 1.5, y + r * 2.4], [x + r * 1.9, y + r * 0.9]], { c: '#161632', w: r * 0.7, gap: 0, a: 1 });
        P.base(El(x + r * 1.9, y + r * 0.8, r * 0.42, r * 0.5, 10), '#e8bc9a', 0.3); P.ink([[x + r * 1.6, y + r * 0.9], [x + r * 2.4, y + r * 0.1]], { c: '#f2c230', w: 1.6, gap: 0, a: 1 });
        P.base([[x + r * 1.1, y + r * 1.4], [x + r * 2.2, y + r * 1.3], [x + r * 2.3, y + r * 1.9], [x + r * 1.2, y + r * 2]], '#fbf8ea', 0.3); line([[x + r * 1.1, y + r * 1.4], [x + r * 2.2, y + r * 1.3], [x + r * 2.3, y + r * 1.9], [x + r * 1.2, y + r * 2]], { w: 0.6, closed: true, a: 0.6 });
      }
      if (kind === 'phone') { // 폰을 치켜든 팔
        P.ink([[x + r * 1.2, y + r * 2.2], [x + r * 1.6, y - r * 1.4]], { c: '#161632', w: r * 0.75, gap: 0, a: 1 });
        P.base(El(x + r * 1.6, y - r * 1.5, r * 0.45, r * 0.55, 10), '#e8bc9a', 0.3);
        P.base(R(x + r * 1.1, y - r * 3.4, r, r * 1.9), '#1a1826', 0.3); line(R(x + r * 1.1, y - r * 3.4, r, r * 1.9), { w: 0.8, closed: true });
        P.base(R(x + r * 1.2, y - r * 3.2, r * 0.8, r * 1.5), '#dfe8ff', 0.2);
        P.base(R(x + r * 1.45, y - r * 2.6, r * 0.3, r * 0.5), '#2c3058', 0.1);   // 화면 속 대표
      }
    }
    reporter(38, 212, 15, 'write'); reporter(106, 222, 17, 'write'); reporter(178, 216, 14, 'phone'); reporter(250, 226, 17, 'tilt'); reporter(322, 212, 15, 'cross');
    // 갸웃한 사람 머리 위의 물음표, 팔짱 낀 사람 위의 "…"
    P.text('?', 262, 190, NOTO(700, 16), '#f6f6fa', { mode: 'source-over', a: 0.9, align: 'center' });
    P.text('…', 322, 186, NOTO(700, 14), '#f6f6fa', { mode: 'source-over', a: 0.8, align: 'center' });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 화면 위를 헤매는 빨간 레이저 포인터 점
      { const lx = sx + 40 + Math.sin(t * 0.9) * 50 + Math.sin(t * 2.3) * 6, ly = sy + 40 + Math.cos(t * 0.7) * 24 + Math.sin(t * 3.1) * 3; fg.globalAlpha = 0.35; fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(lx, ly, 3.5, 0, 6.28); fg.fill(); fg.globalAlpha = 1; fg.beginPath(); fg.arc(lx, ly, 1.3, 0, 6.28); fg.fill(); }
      // 관자놀이의 식은땀
      { const u = (t * 0.4) % 1; fg.globalAlpha = u < 0.8 ? 0.9 : (1 - u) * 4.5; fg.fillStyle = '#cfe8ff'; fg.beginPath(); fg.ellipse(cx + 16, 64 + u * 22, 1.6, 2.6, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 펴 보인 손바닥이 살짝 흔들린다 ("진정하시고")
      { const d = Math.sin(t * 2.2) * 1.2; fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(cx - 82, 130 + d, 15, 18, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 갸웃한 기자의 물음표가 까딱, 폰의 녹화 점
      { const d = Math.sin(t * 1.6) * 2; fg.globalAlpha = 0.6; fg.fillStyle = '#f6f6fa'; fg.font = NOTO(700, 16); fg.textAlign = 'center'; fg.fillText('?', 262 + d, 190); fg.globalAlpha = 1; }
      if (Math.floor(t * 1.4) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(178 + 14 * 1.15 + 3, 216 - 14 * 3.1, 1.3, 0, 6.28); fg.fill(); }
      // 마이크 불빛, 화면의 미세한 떨림(밝기)
      for (const [mx, k] of [[cx - 26, 0], [cx - 14, 1]]) if (Math.floor(t * 1.5 + k * 0.5) & 1) { fg.fillStyle = '#ff4a40'; fg.beginPath(); fg.arc(mx + 3, 128, 0.9, 0, 6.28); fg.fill(); }
      { const a = 0.04 + 0.03 * Math.sin(t * 7.3); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(sx, sy, sw, sh); fg.globalAlpha = 1; }
      // 받아 적는 펜이 움직인다
      for (const [x, r, k] of [[38, 15, 0], [106, 17, 1]]) { const d = Math.sin(t * 5 + k) * 1.5; fg.strokeStyle = '#f2c230'; fg.lineWidth = 1.6; fg.beginPath(); fg.moveTo(x + r * 1.6, 212 + (k ? 10 : 0) + r * 0.9 + d); fg.lineTo(x + r * 2.4, 212 + (k ? 10 : 0) + r * 0.1 + d); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.halfBelieved = { w: 358, h: 240, setup: halfBelieved };
})(typeof globalThis !== 'undefined' ? globalThis : this);
