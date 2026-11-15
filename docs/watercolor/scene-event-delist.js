// 이벤트 한 컷: 상장폐지 위기 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   shutterNotice 발표: 밤, 셔터가 내려진 회사 정문. 셔터에 붙은 "거래 정지 안내" 공고문에 가로등 빛이 떨어진다. 간판은 불이 꺼져 글자가 안 읽힌다. 주인공이 뒷모습으로 서서 폰을 본다.
//   shutterOpen 후속(기사회생): 같은 정문의 아침. 셔터가 반쯤 올라가 안의 불빛이 새어 나오고, 공고문은 반쯤 뜯겼다. 살아남은 주주 둘이 서로 어깨를 두드리고 주인공은 가슴을 쓸어내린다.
// 읽혀야 하는 것: ① 셔터 위의 공고문 ② 꺼진(켜진) 간판과 셔터 ③ 주인공의 처진(펴진) 어깨.
// 그림 속 글자: 회사 이름 자리는 비워 둔다(간판은 빈 판, 공고문의 회사 이름 줄은 흐린 줄). 2026-11-15 규칙.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22223a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function common(canvases, dpr, seed) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    return { W, H, P, fill, line, fg };
  }

  // 사람 (뒷모습 또는 반옆모습): x 발 가운데, y 발끝, h 키. hood 주황이면 주인공
  function person(P, line, x, y, h, o) {
    o = o || {};
    const hw = h * 0.22, hr = h * 0.085, sh = o.slump || 0;   // 어깨 처짐
    const coat = smooth([[x - hw, y - h * 0.46 + sh], [x - hw * 0.9, y - h * 0.72 + sh], [x - hw * 0.4, y - h * 0.8 + sh * 0.5], [x + hw * 0.4, y - h * 0.8 + sh * 0.5], [x + hw * 0.9, y - h * 0.72 + sh], [x + hw, y - h * 0.46 + sh], [x + hw * 0.8, y - h * 0.34], [x - hw * 0.8, y - h * 0.34]], true, 4);
    P.base(coat, o.coat || '#ee8430', 0.6); P.wash(coat, o.coatSh || '#b85a1c', { a: 0.35, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(x - hw, 0, x + hw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, o.coatSh || '#b85a1c'); return g; } }); line(coat, { w: 1, closed: true });
    for (const s of [-1, 1]) { const leg = R(x + s * hw * 0.45 - hw * 0.3, y - h * 0.36, hw * 0.6, h * 0.34); P.base(leg, o.pants || '#2f3a66', 0.5); line(leg, { w: 0.9, closed: true }); P.base(R(x + s * hw * 0.45 - hw * 0.36, y - h * 0.03, hw * 0.72, h * 0.035), '#1c1a34', 0.3); }
    const head = El(x, y - h * 0.88 + sh * 0.6, hr, hr * 1.1, 18);
    P.base(head, o.skin || '#f2c4a0', 0.5); P.wash(head, '#d89a78', { a: 0.25, amp: 0.4 }); line(head, { w: 1, closed: true });
    const hair = smooth([[x - hr, y - h * 0.9 + sh * 0.6], [x - hr * 0.9, y - h * 0.98 + sh * 0.6], [x, y - h * 1.0 + sh * 0.6], [x + hr * 0.9, y - h * 0.98 + sh * 0.6], [x + hr, y - h * 0.9 + sh * 0.6], [x + hr * 0.8, y - h * 0.84 + sh * 0.6], [x - hr * 0.8, y - h * 0.84 + sh * 0.6]], true, 3);
    P.base(hair, o.hair || '#2a2440', 0.4); line(hair, { w: 0.9, closed: true });
    if (o.headphones) { P.ink(smooth([[x - hr - 2, y - h * 0.88 + sh * 0.6], [x - hr * 0.8, y - h * 0.99 + sh * 0.6], [x, y - h * 1.03 + sh * 0.6], [x + hr * 0.8, y - h * 0.99 + sh * 0.6], [x + hr + 2, y - h * 0.88 + sh * 0.6]], false, 5), { c: '#d83a40', w: 3.2, gap: 0, a: 1, wob: 0.3 }); for (const s of [-1, 1]) P.base(El(x + s * (hr + 1.5), y - h * 0.87 + sh * 0.6, 3.2, 4.2, 12), '#b8323c', 0.3); }
  }

  // 정문: night면 밤(가로등 빛, 셔터 내려감, 공고문 온전), 아니면 아침(셔터 반쯤 올라감, 공고문 뜯김)
  function storefront(canvases, dpr, night) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, night ? 511 : 521);
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    // 하늘·벽 바탕: 밤은 남색, 아침은 살구빛
    P.wash(blob, null, { a: night ? 0.9 : 0.6, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); if (night) { g.addColorStop(0, '#141838'); g.addColorStop(0.6, '#2a2a52'); g.addColorStop(1, '#1a1a30'); } else { g.addColorStop(0, '#f6d6b0'); g.addColorStop(0.5, '#e8d2c8'); g.addColorStop(1, '#c8c0c8'); } return g; } });
    // 건물 벽 (화강암 판): 양옆 기둥과 간판 띠
    const wall = night ? '#3a3a5e' : '#d8d0c8', wallSh = night ? '#22223c' : '#a8a0a8';
    fill(R(30, 8, 298, 196), wall, { a: 0.7 });
    for (let y = 40; y < 200; y += 32) line([[30, y], [328, y]], { c: wallSh, w: 0.7, gap: 0.1, a: 0.6 });
    // 간판: 빈 판 (이름 자리를 비웠다). 밤에는 불이 꺼져 글자 자리만 어둡게, 아침에는 떼어 낸 자국
    const sx = 72, sy = 14, sw = 214, sh = 34;
    fill(R(sx, sy, sw, sh), night ? '#1c1c34' : '#4a3a6a', { a: 0.9 });
    for (let k = 0; k < 4; k++) { const gx = sx + 30 + k * 44; P.wash(R(gx, sy + 8, 26, 18), night ? '#111126' : '#f4ecdc', { a: night ? 0.7 : 0.35, amp: 0.5, gran: 0.1 }); }
    P.inkRect(sx, sy, sw, sh, { c: INK, w: 1 });
    // 셔터: 밤은 바닥까지, 아침은 반쯤 올라갔다
    const shx = 70, shw = 218, shTop = 56, shBot = night ? 202 : 128;
    const shutter = night ? '#5a5e7a' : '#9aa0b4';
    fill(R(shx, shTop, shw, shBot - shTop), shutter, { a: 0.8 });
    for (let y = shTop + 8; y < shBot - 2; y += 9) { line([[shx + 2, y], [shx + shw - 2, y]], { c: night ? '#2e3050' : '#5a5e7a', w: 1.2, gap: 0.05, a: 0.8 }); line([[shx + 2, y + 3], [shx + shw - 2, y + 3]], { c: night ? '#7a7e9a' : '#d4d8e4', w: 0.7, gap: 0.1, a: 0.6 }); }
    P.inkRect(shx, shTop, shw, shBot - shTop, { c: INK, w: 1 });
    if (!night) { // 셔터 아래로 보이는 로비: 불 켜진 유리문
      fill(R(shx, shBot, shw, 202 - shBot), '#f6e6c0', { a: 0.8 });
      P.wash(R(shx, shBot, shw, 202 - shBot), '#ffd27a', { a: 0.45, mode: 'screen', amp: 1, edge: 0, gran: 0 });
      line([[shx + shw / 2, shBot], [shx + shw / 2, 202]], { w: 1.4, gap: 0 }); line([[shx + 70, shBot], [shx + 70, 202]], { w: 0.9, gap: 0 }); line([[shx + shw - 70, shBot], [shx + shw - 70, 202]], { w: 0.9, gap: 0 });
      P.wash(R(shx + 20, shBot + 4, shw - 40, 60), '#ffffff', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      P.ink([[shx + 6, shBot + 1], [shx + shw - 6, shBot + 1]], { c: '#2e3050', w: 2.4, gap: 0, a: 0.8 });   // 셔터 아랫단
    }
    // 가로등 빛 (밤): 공고문 자리에 떨어지는 둥근 빛
    if (night) { P.wash(El(179, 120, 110, 95, 30), '#ffd27a', { a: 0.28, mode: 'screen', amp: 4, edge: 0, gran: 0 }); P.wash(El(179, 118, 62, 56, 24), '#ffe6a0', { a: 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 }); }
    // 공고문: 밤은 온전히, 아침은 윗부분만 남고 반쯤 뜯겼다
    const nx = 142, ny = 84, nw = 74, nh = 86;
    if (night) {
      P.base(R(nx, ny, nw, nh), '#fbf7ea', 0.5); P.inkRect(nx, ny, nw, nh, { c: '#8a8aa8', w: 0.8, a: 0.8 });
      for (const [tx, ty] of [[nx + 4, ny + 4], [nx + nw - 4, ny + 4], [nx + 4, ny + nh - 4], [nx + nw - 4, ny + nh - 4]]) P.base(R(tx - 5, ty - 2, 10, 4), '#d8d0a8', 0.2);   // 테이프
      P.text('거래 정지 안내', nx + nw / 2, ny + 18, NOTO(900, 9.5), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
      P.text('감사의견: 거절', nx + nw / 2, ny + 34, NOTO(700, 8), '#c8242c', { mode: 'source-over', a: 0.95, align: 'center' });
      for (let k = 0; k < 5; k++) line([[nx + 8, ny + 46 + k * 7], [nx + nw - 8 - (k === 4 ? 24 : 0), ny + 46 + k * 7]], { c: '#8a8aa8', w: 1.4, gap: 0.08, a: 0.7 });   // 흐린 본문 (회사 이름 줄도 흐리다)
      P.base(El(nx + nw - 16, ny + nh - 12, 7, 7, 14), '#e04855', 0.2); P.inkCircle(nx + nw - 16, ny + nh - 12, 7, { c: '#8a1818', w: 0.7 });   // 직인
    } else {
      const torn = smooth([[nx, ny], [nx + nw, ny], [nx + nw, ny + 30], [nx + nw - 14, ny + 38], [nx + nw - 30, ny + 28], [nx + nw - 44, ny + 42], [nx + nw - 58, ny + 30], [nx, ny + 36]], true, 2);
      P.base(torn, '#fbf7ea', 0.5); P.ink(torn, { c: '#8a8aa8', w: 0.8, a: 0.8, closed: true });
      P.text('거래 정지 안내', nx + nw / 2, ny + 18, NOTO(900, 9.5), '#8a8aa8', { mode: 'source-over', a: 0.8, align: 'center' });
      // 바닥에 떨어진 아랫조각과 새 쪽지 "거래 재개"
      const piece = smooth([[150, 192], [196, 188], [202, 200], [160, 204]], true, 2); P.base(piece, '#f4f0e0', 0.5); P.ink(piece, { c: '#8a8aa8', w: 0.7, closed: true, a: 0.7 });
      P.base(R(nx + 8, ny + 46, nw - 16, 26), '#fff6d0', 0.4); P.inkRect(nx + 8, ny + 46, nw - 16, 26, { c: '#b8a040', w: 0.8, a: 0.8 });
      P.text('거래 재개', nx + nw / 2, ny + 63, NOTO(900, 9), '#1f7a5a', { mode: 'source-over', a: 0.98, align: 'center' });
    }
    // 보도
    fill(R(0, 202, W, 38), night ? '#24243e' : '#b8b0b4', { a: 0.75 });
    line([[0, 203], [W, 203]], { c: night ? '#0e0e22' : '#6a6478', w: 1.2, gap: 0 });
    if (night) { P.wash(El(179, 214, 90, 14, 24), '#ffd27a', { a: 0.14, mode: 'screen', amp: 3, edge: 0, gran: 0 }); }
    // 사람들
    if (night) {
      // 주인공: 뒷모습, 어깨가 처졌다. 폰의 빛이 손 근처에
      person(P, line, 262, 232, 118, { slump: 5, headphones: true });
      P.wash(El(246, 170, 14, 10, 16), '#9ad0ff', { a: 0.35, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
      P.base(R(240, 164, 12, 18), '#1a1a2c', 0.3);   // 손에 든 폰 (뒷면)
    } else {
      // 살아남은 주주 둘이 어깨를 두드린다, 주인공은 가슴을 쓸어내린다
      person(P, line, 96, 232, 104, { coat: '#6a7a9a', coatSh: '#3a4a6a', pants: '#3a3a4a', hair: '#4a4a5a' });
      person(P, line, 130, 232, 110, { coat: '#9a6a5a', coatSh: '#6a4038', pants: '#2a2a3a', hair: '#1c1a2c' });
      // 회색 옷 사람의 팔이 갈색 옷 사람의 어깨를 감싼다
      const arm = smooth([[108, 166], [122, 156], [140, 150]], false, 5);
      P.ink(arm, { c: '#6a7a9a', w: 9, gap: 0, a: 1, wob: 0.2 }); line(smooth([[108, 170], [122, 160], [140, 154]], false, 5), { w: 0.8, a: 0.7 }); line(smooth([[110, 162], [124, 152], [140, 146]], false, 5), { w: 0.8, a: 0.7 });
      P.base(El(143, 150, 5, 4, 12), '#f2c4a0', 0.3); P.inkCircle(143, 150, 5, { w: 0.8 });
      person(P, line, 262, 232, 118, { slump: -2, headphones: true });
    }
    const Wd = W;
    return function frame(t) {
      fg.clearRect(0, 0, Wd, H);
      if (night) {
        // 가로등이 가끔 떨린다, 폰 불빛이 숨 쉰다, 간판의 한 글자 자리가 죽어 가는 형광등처럼 깜빡인다
        const fl = Math.sin(t * 7) > 0.93 ? 0.12 : 0;
        if (fl) { fg.globalAlpha = fl; fg.fillStyle = '#ffe6a0'; fg.beginPath(); fg.ellipse(179, 120, 110, 95, 0, 0, 7); fg.fill(); fg.globalAlpha = 1; }
        fg.globalAlpha = 0.18 + 0.1 * Math.sin(t * 2.2); fg.fillStyle = '#9ad0ff'; fg.beginPath(); fg.ellipse(246, 170, 16, 12, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
        const gx = sx + 30 + 2 * 44, buzz = (t % 5.5) > 4.9 && (Math.floor(t * 18) & 1);
        if (buzz) { fg.globalAlpha = 0.35; fg.fillStyle = '#c8d0ff'; fg.fillRect(gx, sy + 8, 26, 18); fg.globalAlpha = 1; }
      } else {
        // 아침: 셔터가 덜컹거리며 조금씩 더 올라가려 한다, 로비 불빛이 따뜻하게 일렁인다
        const jolt = (t % 4) < 0.15 ? 1 : 0;
        if (jolt) { fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(shx, shBot - 3, shw, 3); fg.globalAlpha = 1; }
        fg.globalAlpha = 0.1 + 0.06 * Math.sin(t * 1.7); fg.fillStyle = '#ffd27a'; fg.fillRect(shx, shBot, shw, 202 - shBot); fg.globalAlpha = 1;
        // 주인공의 어깨가 숨을 크게 쉬며 오르내린다 (어깨 위 가는 빛)
        fg.globalAlpha = 0.18 + 0.12 * Math.sin(t * 1.4); fg.fillStyle = '#fff6d8'; fg.fillRect(236, 134 + Math.sin(t * 1.4) * 2, 52, 3); fg.globalAlpha = 1;
      }
    };
  }

  // ── 소문 단계: 마감일이 지난 달력 (deadlineCalendar, 2026-11-15) ──
  // 읽혀야 하는 것: ① 벽걸이 달력의 빨간 동그라미 "제출 마감" ② 그 뒤로 날마다 그어 온 X와, 오늘 칸에 X를 긋는 손 ③ 귀퉁이의 "아직 소식 없음" 쪽지.
  // 저녁 스탠드 불빛 아래. 회사 이름은 어디에도 없다.
  function deadlineCalendar(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 531);
    const RED = '#d8282c';
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    // 벽: 저녁의 푸른 그늘, 왼쪽 위에서 스탠드의 따뜻한 빛
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(60, 30, 10, 60, 30, 380); g.addColorStop(0, '#f2dcb0'); g.addColorStop(0.45, '#b8a8a8'); g.addColorStop(1, '#4a4a6a'); return g; } });
    // 달력 판: 흰 종이, 위에 걸이와 집게
    const cx0 = 92, cy0 = 16, cw = 212, chh = 206;
    P.wash(R(cx0 + 5, cy0 + 6, cw, chh), '#1c1e34', { a: 0.3, amp: 1.5, edge: 0.2 });   // 벽에 진 그림자
    P.base(R(cx0, cy0, cw, chh), '#fbf9f2', 0.8); P.inkRect(cx0, cy0, cw, chh, { c: '#8a8aa8', w: 0.9, a: 0.9 });
    P.base(R(cx0, cy0, cw, 9), '#2a2a44', 0.4);   // 위쪽 검은 철 띠
    for (let k = 0; k < 7; k++) { const hx = cx0 + 14 + k * 31; P.base(El(hx, cy0 + 4.5, 2.2, 2.2, 8), '#f4f0e0', 0.2); }   // 구멍
    line(smooth([[cx0 + cw / 2 - 12, cy0], [cx0 + cw / 2, cy0 - 12], [cx0 + cw / 2 + 12, cy0]], false, 4), { c: '#5a5a70', w: 1.4, gap: 0 });   // 걸이 끈
    // 머리: 큰 "3"과 "월", 오른쪽에 조그만 그림(연한 분홍 꽃가지)
    P.text('3', cx0 + 14, cy0 + 50, NOTO(900, 34), '#1a1a2c', { mode: 'source-over', a: 0.95 });
    P.text('월', cx0 + 38, cy0 + 48, NOTO(700, 12), '#1a1a2c', { mode: 'source-over', a: 0.95 });
    P.text('MARCH', cx0 + 38, cy0 + 34, NOTO(500, 6.5), '#8a8aa8', { mode: 'source-over', a: 0.9 });
    line(smooth([[cx0 + 150, cy0 + 48], [cx0 + 170, cy0 + 32], [cx0 + 198, cy0 + 24]], false, 5), { c: '#7a6a5a', w: 1.1, gap: 0.05 });
    for (const [bx, by] of [[cx0 + 158, cy0 + 40], [cx0 + 168, cy0 + 31], [cx0 + 180, cy0 + 29], [cx0 + 190, cy0 + 24], [cx0 + 174, cy0 + 38]]) P.dab(bx, by, 3.4, 3, '#f4a8c0', 0.6);
    line([[cx0 + 10, cy0 + 56], [cx0 + cw - 10, cy0 + 56]], { c: '#1a1a2c', w: 1, gap: 0 });
    // 요일 줄과 날짜 칸 (3월 1일이 일요일인 달)
    const gx = cx0 + 10, gy = cy0 + 60, colW = (cw - 20) / 7, rowH = 27;
    ['일', '월', '화', '수', '목', '금', '토'].forEach((d, i) => P.text(d, gx + colW * i + colW / 2, gy + 7, NOTO(700, 6.5), i === 0 ? RED : i === 6 ? '#2f5fb8' : '#4a4a66', { mode: 'source-over', a: 0.95, align: 'center' }));
    const cellXY = (day) => { const idx = day - 1, c = idx % 7, r = Math.floor(idx / 7); return [gx + colW * c, gy + 11 + rowH * r, c]; };
    for (let r = 0; r <= 5; r++) line([[gx, gy + 11 + rowH * r], [gx + colW * 7, gy + 11 + rowH * r]], { c: '#c8c8d8', w: 0.6, gap: 0.05, a: 0.8 });
    for (let day = 1; day <= 31; day++) { const [x, y, c] = cellXY(day); P.text(String(day), x + 3, y + 9, NOTO(day === 13 ? 700 : 500, 7.5), c === 0 ? RED : c === 6 ? '#2f5fb8' : '#2a2a3c', { mode: 'source-over', a: 0.95 }); }
    // 마감일 13일: 빨간 펜으로 두 번 두른 동그라미와 "제출 마감" 메모
    const [dx13, dy13] = cellXY(13);
    P.ink(El(dx13 + colW / 2, dy13 + rowH / 2, colW * 0.46, rowH * 0.44, 22), { c: RED, w: 1.5, closed: true, wob: 0.7, gap: 0, a: 0.9 });
    P.ink(El(dx13 + colW / 2 + 1, dy13 + rowH / 2 - 0.5, colW * 0.42, rowH * 0.4, 22), { c: RED, w: 1.1, closed: true, wob: 0.8, gap: 0.05, a: 0.8 });
    P.text('제출', dx13 + colW / 2 + 3, dy13 + 16.5, NOTO(700, 5), RED, { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('마감', dx13 + colW / 2 + 3, dy13 + 22.5, NOTO(700, 5), RED, { mode: 'source-over', a: 0.95, align: 'center' });
    // 지나간 날 14·15·16에는 X. 오늘 17일의 X는 frame이 긋는다
    const xmark = (g, day, p) => { // p 0..1: 첫 획 → 둘째 획
      const [x, y] = cellXY(day), m = 5;
      const a = [[x + m, y + m], [x + colW - m, y + rowH - m]], b = [[x + colW - m, y + m], [x + m, y + rowH - m]];
      const seg = (s, q) => { if (q <= 0) return; const x1 = s[0][0] + (s[1][0] - s[0][0]) * Math.min(1, q), y1 = s[0][1] + (s[1][1] - s[0][1]) * Math.min(1, q); g.beginPath(); g.moveTo(s[0][0], s[0][1]); g.lineTo(x1, y1); g.stroke(); };
      g.strokeStyle = RED; g.lineWidth = 1.7; g.globalAlpha = 0.9; g.lineCap = 'round';
      seg(a, p * 2); seg(b, p * 2 - 1); g.globalAlpha = 1;
    };
    for (const day of [14, 15, 16]) { const [x, y] = cellXY(day), m = 5; line([[x + m, y + m], [x + colW - m, y + rowH - m]], { c: RED, w: 1.7, gap: 0, wob: 0.6 }); line([[x + colW - m, y + m], [x + m, y + rowH - m]], { c: RED, w: 1.7, gap: 0, wob: 0.6 }); }
    // 달력 옆 벽의 쪽지: 노란 포스트잇 "아직 소식 없음…" (손에 가리지 않게 왼쪽 벽에)
    const nx = 22, ny = 150;
    P.wash(R(nx + 2, ny + 3, 54, 32), '#1c1e34', { a: 0.25, amp: 1, edge: 0.2 });
    P.base([[nx, ny], [nx + 54, ny - 2], [nx + 55, ny + 30], [nx + 2, ny + 33]], '#fff0a0', 0.6); P.ink([[nx, ny], [nx + 54, ny - 2], [nx + 55, ny + 30], [nx + 2, ny + 33]], { c: '#b8a040', w: 0.7, closed: true, a: 0.8 });
    P.text('아직 소식', nx + 27, ny + 13, '700 8px Gaegu, cursive', '#4a3a2a', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('없음…', nx + 27, ny + 25, '700 8px Gaegu, cursive', '#4a3a2a', { mode: 'source-over', a: 0.95, align: 'center' });
    // 오늘 칸(17일)에 X를 긋는 주인공의 손과 빨간 펜 (오른쪽 아래에서 들어온다)
    const [tx, ty] = cellXY(17); const tipX = tx + colW - 5, tipY = ty + rowH - 5;   // 둘째 획이 끝나는 자리 = 펜 끝
    const hx = 258, hy = 206;   // 주먹 가운데
    const ang = Math.atan2(hy - tipY, hx - tipX), ux = Math.cos(ang), uy = Math.sin(ang), nxp = -uy, nyp = ux;
    const penPts = (l0, l1, hw) => [[tipX + ux * l0 + nxp * hw, tipY + uy * l0 + nyp * hw], [tipX + ux * l1 + nxp * hw, tipY + uy * l1 + nyp * hw], [tipX + ux * l1 - nxp * hw, tipY + uy * l1 - nyp * hw], [tipX + ux * l0 - nxp * hw, tipY + uy * l0 - nyp * hw]];
    // 소매(주황 겉옷)는 맨 뒤 → 펜의 뒷부분 → 주먹 → 펜의 앞부분(손가락 사이로 나온 쪽)
    const sleeve = smooth([[hx + 10, hy + 26], [hx + 60, hy - 4], [hx + 96, hy + 10], [hx + 100, hy + 40], [hx + 20, hy + 40]], true, 4);
    P.base(sleeve, '#ee8430', 0.6); P.wash(sleeve, '#b85a1c', { a: 0.35, amp: 0.6 }); line(sleeve, { w: 1, closed: true });
    line(smooth([[hx + 22, hy + 14], [hx + 28, hy + 28], [hx + 30, hy + 40]], false, 4), { c: '#8a4a18', w: 1.2, gap: 0.1, a: 0.6 });   // 소매 끝 주름
    const pen = (l0, l1) => { P.base(penPts(l0, l1, 3.6), RED, 0.5); P.wash(penPts(l0, l1, 3.6), '#8a1818', { a: 0.4, amp: 0.4, grad: (t) => { const g = t.createLinearGradient(tipX + nxp * 4, tipY + nyp * 4, tipX - nxp * 4, tipY - nyp * 4); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#6a1010'); return g; } }); line(penPts(l0, l1, 3.6), { w: 0.9, closed: true }); };
    pen(80, 122); P.base(penPts(110, 122, 4.4), '#1a1a2c', 0.3);   // 주먹 뒤로 나온 펜 끝과 뚜껑
    const fist = smooth([[hx - 22, hy - 4], [hx - 10, hy - 18], [hx + 14, hy - 20], [hx + 30, hy - 6], [hx + 30, hy + 18], [hx + 12, hy + 30], [hx - 12, hy + 26], [hx - 24, hy + 12]], true, 4);
    P.base(fist, '#f2c4a0', 0.7); P.wash(fist, '#d89a78', { a: 0.3, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(hx - 24, hy - 20, hx + 30, hy + 30); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c8886a'); return g; } }); line(fist, { w: 1, closed: true });
    for (let k = 0; k < 3; k++) { const fy = hy - 8 + k * 11; line(smooth([[hx - 22, fy + 2], [hx - 12, fy - 3], [hx + 2, fy]], false, 4), { w: 0.9, gap: 0.1, a: 0.8 }); line(smooth([[hx + 2, fy], [hx + 14, fy - 2], [hx + 28, fy + 2]], false, 4), { w: 0.7, gap: 0.15, a: 0.5 }); }   // 접힌 손가락 마디 넷
    const thumb = smooth([[hx - 14, hy - 10], [hx - 26, hy - 22], [hx - 20, hy - 34], [hx - 6, hy - 32], [hx, hy - 18]], true, 4);
    P.base(thumb, '#f2c4a0', 0.6); line(thumb, { w: 1, closed: true });
    P.base(penPts(0, 14, 1.3), '#2a2a44', 0.3);   // 펜촉
    pen(14, 72);   // 손가락 사이로 나온 펜 앞부분
    // 스탠드 빛이 달력 왼쪽 위에 가장 세게
    P.wash(El(cx0 + 40, cy0 + 40, 120, 110, 30), '#ffe6a0', { a: 0.22, mode: 'screen', amp: 4, edge: 0, gran: 0 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 오늘 칸의 X가 그어진다 (처음 2초), 그 뒤로는 그대로. 7초마다 손이 살짝 떨리듯 빛이 지나간다
      const p = Math.min(1, t / 1.8);
      xmark(fg, 17, p);
      // 스탠드 불빛이 숨 쉬듯 일렁이고, 포스트잇 귀퉁이가 들린다
      fg.globalAlpha = 0.05 + 0.04 * Math.sin(t * 1.1); fg.fillStyle = '#ffe6a0'; fg.beginPath(); fg.ellipse(cx0 + 40, cy0 + 40, 130, 120, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      const lift = Math.max(0, Math.sin(t * 0.9)) * 3;
      if (lift > 0.3) { fg.fillStyle = '#fff6c0'; fg.beginPath(); fg.moveTo(nx + 55, ny + 30); fg.lineTo(nx + 55 - 8 - lift, ny + 30 - lift * 0.6); fg.lineTo(nx + 55, ny + 30 - 8 - lift); fg.closePath(); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.deadlineCalendar = { w: 358, h: 240, setup: deadlineCalendar };
  root.WCScenes.shutterNotice = { w: 358, h: 240, setup: (c, d) => storefront(c, d, true) };
  root.WCScenes.shutterOpen = { w: 358, h: 240, setup: (c, d) => storefront(c, d, false) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
