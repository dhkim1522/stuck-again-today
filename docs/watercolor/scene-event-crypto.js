// 이벤트 한 컷: 비트코인 1억 5천 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   coinCar 발표: 맑은 낮, 길가에 번쩍이는 노란 새 차. 코인 하는 친구가 차 키를 흔들며 폰을 내민다(₿ 1억 5천만 원). 주인공은 옆에서 어깨가 처진 채 제 폰을 본다.
//   coinSale 후속(급락): 비 오는 밤, 같은 자리의 같은 차. 유리에 "급매" 종이가 붙었고 차 안은 어둡다. 주인공이 전화를 걸지만 받지 않는다. 폰에는 ₿ -20%.
// 읽혀야 하는 것: ① 노란 차와 차 키 ② ₿ 숫자 ③ 급매 종이와 꺼진 차.
// 그림 속 글자: 사람·회사 이름 없음. 폰에는 ₿ 기호와 숫자만. 2026-11-15 규칙.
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

  // 사람: x 발 가운데, y 발끝, h 키. face: 'grin' 활짝 웃음 / 'down' 고개 숙임. 주인공은 주황 겉옷에 빨간 헤드폰
  function person(P, line, x, y, h, o) {
    o = o || {};
    const hw = h * 0.21, hr = h * 0.085, sh = o.slump || 0, hy = y - h * 0.88 + sh * 0.6;
    const coat = smooth([[x - hw, y - h * 0.46 + sh], [x - hw * 0.9, y - h * 0.72 + sh], [x - hw * 0.4, y - h * 0.8 + sh * 0.5], [x + hw * 0.4, y - h * 0.8 + sh * 0.5], [x + hw * 0.9, y - h * 0.72 + sh], [x + hw, y - h * 0.46 + sh], [x + hw * 0.8, y - h * 0.34], [x - hw * 0.8, y - h * 0.34]], true, 4);
    P.base(coat, o.coat || '#ee8430', 0.6); P.wash(coat, o.coatSh || '#b85a1c', { a: 0.35, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(x - hw, 0, x + hw, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, o.coatSh || '#b85a1c'); return g; } }); line(coat, { w: 1, closed: true });
    for (const s of [-1, 1]) { const leg = R(x + s * hw * 0.45 - hw * 0.3, y - h * 0.36, hw * 0.6, h * 0.34); P.base(leg, o.pants || '#2f3a66', 0.5); line(leg, { w: 0.9, closed: true }); P.base(R(x + s * hw * 0.45 - hw * 0.36, y - h * 0.03, hw * 0.72, h * 0.035), '#1c1a34', 0.3); }
    const head = El(x, hy, hr, hr * 1.1, 18);
    P.base(head, o.skin || '#f2c4a0', 0.5); P.wash(head, '#d89a78', { a: 0.22, amp: 0.4 }); line(head, { w: 1, closed: true });
    const hair = smooth([[x - hr, hy - hr * 0.2], [x - hr * 0.9, hy - hr * 0.9], [x, hy - hr * 1.2], [x + hr * 0.9, hy - hr * 0.9], [x + hr, hy - hr * 0.2], [x + hr * 0.8, hy - hr * 0.55], [x, hy - hr * 0.7], [x - hr * 0.8, hy - hr * 0.55]], true, 3);
    P.base(hair, o.hair || '#2a2440', 0.4); line(hair, { w: 0.9, closed: true });
    if (o.face === 'grin') { // 선글라스와 활짝 벌린 입
      for (const s of [-1, 1]) { P.base(El(x + s * hr * 0.45, hy - hr * 0.15, hr * 0.42, hr * 0.3, 12), '#1a1a2c', 0.2); } line([[x - hr * 0.9, hy - hr * 0.2], [x + hr * 0.9, hy - hr * 0.2]], { w: 1.2, gap: 0 });
      const m = smooth([[x - hr * 0.5, hy + hr * 0.35], [x + hr * 0.5, hy + hr * 0.35], [x, hy + hr * 0.8]], true, 3); P.base(m, '#8a2a3a', 0.3); P.base([[x - hr * 0.4, hy + hr * 0.37], [x + hr * 0.4, hy + hr * 0.37], [x + hr * 0.3, hy + hr * 0.5], [x - hr * 0.3, hy + hr * 0.5]], '#ffffff', 0.2); line(m, { w: 0.8, closed: true });
    } else if (o.face === 'down') { // 내리깐 눈과 일자 입
      for (const s of [-1, 1]) line([[x + s * hr * 0.55 - 2, hy + hr * 0.05], [x + s * hr * 0.55 + 2, hy + hr * 0.05]], { w: 1.1, gap: 0 });
      line([[x - hr * 0.3, hy + hr * 0.55], [x + hr * 0.3, hy + hr * 0.55]], { w: 1, gap: 0 });
    }
    if (o.headphones) { P.ink(smooth([[x - hr - 2, hy], [x - hr * 0.8, hy - hr * 1.1], [x, hy - hr * 1.5], [x + hr * 0.8, hy - hr * 1.1], [x + hr + 2, hy]], false, 5), { c: '#d83a40', w: 3.2, gap: 0, a: 1, wob: 0.3 }); for (const s of [-1, 1]) P.base(El(x + s * (hr + 1.5), hy + 1, 3.2, 4.2, 12), '#b8323c', 0.3); }
    return { hy, hr, hw };
  }
  // 노란 스포츠카 옆모습: x0 왼쪽 끝, y 바닥, w 길이. night면 어둡고 유리에 급매 종이
  function car(P, line, x0, y, w, night) {
    const h = w * 0.3, body = night ? '#8a7a20' : '#f6c22e', bodyHi = night ? '#a89a40' : '#ffe27a', bodySh = night ? '#5a4c10' : '#c08a14';
    const shape = smooth([[x0, y - h * 0.3], [x0 + w * 0.04, y - h * 0.55], [x0 + w * 0.22, y - h * 0.62], [x0 + w * 0.34, y - h], [x0 + w * 0.66, y - h], [x0 + w * 0.8, y - h * 0.62], [x0 + w * 0.97, y - h * 0.55], [x0 + w, y - h * 0.3], [x0 + w, y - h * 0.08], [x0, y - h * 0.08]], true, 4);
    P.wash(El(x0 + w / 2, y + 4, w * 0.52, 7, 24), '#1a1a30', { a: night ? 0.5 : 0.3, amp: 2, edge: 0, gran: 0.1 });   // 땅 그림자
    P.base(shape, body, 0.6); P.wash(shape, bodySh, { a: 0.35, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, bodySh); return g; } });
    if (!night) P.wash(smooth([[x0 + w * 0.08, y - h * 0.5], [x0 + w * 0.9, y - h * 0.5], [x0 + w * 0.88, y - h * 0.42], [x0 + w * 0.1, y - h * 0.42]], true, 2), bodyHi, { a: 0.7, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    line(shape, { w: 1.1, closed: true });
    // 유리 (앞·뒤), 문 선, 손잡이
    const glass = smooth([[x0 + w * 0.36, y - h * 0.95], [x0 + w * 0.64, y - h * 0.95], [x0 + w * 0.76, y - h * 0.62], [x0 + w * 0.26, y - h * 0.62]], true, 2);
    P.base(glass, night ? '#1c2038' : '#5a7ab0', 0.4); if (!night) P.wash(smooth([[x0 + w * 0.38, y - h * 0.93], [x0 + w * 0.5, y - h * 0.93], [x0 + w * 0.42, y - h * 0.64], [x0 + w * 0.3, y - h * 0.64]], true, 2), '#dfe9ff', { a: 0.6, mode: 'screen', amp: 0.5, edge: 0, gran: 0 }); line(glass, { w: 1, closed: true });
    line([[x0 + w * 0.5, y - h * 0.95], [x0 + w * 0.5, y - h * 0.12]], { w: 0.9, gap: 0 }); line([[x0 + w * 0.5, y - h * 0.5], [x0 + w * 0.56, y - h * 0.5]], { w: 1.6, gap: 0 });
    // 바퀴
    for (const u of [0.2, 0.8]) { const wx = x0 + w * u; P.base(El(wx, y - h * 0.1, h * 0.26, h * 0.26, 20), '#1c1a2c', 0.4); P.base(El(wx, y - h * 0.1, h * 0.14, h * 0.14, 14), night ? '#5a5a70' : '#c8ccd8', 0.3); P.inkCircle(wx, y - h * 0.1, h * 0.26, { w: 1 }); }
    // 전조등·후미등
    P.base(El(x0 + w * 0.985, y - h * 0.42, w * 0.02, h * 0.08, 10), night ? '#4a3a30' : '#fff4d0', 0.2); P.base(El(x0 + w * 0.015, y - h * 0.42, w * 0.02, h * 0.08, 10), night ? '#6a2020' : '#e04040', 0.2);
    return { h, glass };
  }

  // ── 발표: 친구의 새 차 ──
  function coinCar(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 531);
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.55, amp: 3, seg: 9, blooms: 2, gran: 0.15, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a9ad8'); g.addColorStop(0.55, '#bcd8f0'); g.addColorStop(0.6, '#d8d0c8'); g.addColorStop(1, '#a8a0a8'); return g; } });
    // 멀리 아파트와 가로수
    for (const [x, w, h] of [[20, 50, 70], [84, 40, 56], [250, 56, 80], [318, 36, 60]]) { fill(R(x, 136 - h, w, h), '#c8c8da', { a: 0.5 }); for (let yy = 136 - h + 8; yy < 130; yy += 9) for (let xx = x + 5; xx < x + w - 5; xx += 9) P.dab(xx, yy, 2.4, 3, '#6a7aa0', 0.45); }
    for (const x of [160, 205]) { line([[x, 136], [x, 98]], { c: '#5a4038', w: 2.4, gap: 0 }); P.foliage(x, 86, 22, 18, { n: 18, inkC: null }); }
    fill(R(0, 136, W, 104), '#9a98a8', { a: 0.6 }); line([[0, 137], [W, 137]], { c: '#6a6478', w: 1, gap: 0 });
    for (let x = 10; x < W; x += 44) line([[x, 206], [x + 22, 206]], { c: '#f4f0e0', w: 2.6, gap: 0, a: 0.8 });   // 차선
    // 번쩍이는 노란 차
    const { h } = car(P, line, 40, 196, 236, false);
    for (const [x, y, k] of [[86, 132, 7], [238, 128, 9], [150, 182, 5]]) { line([[x - k, y], [x + k, y]], { c: '#ffffff', w: 1.4, gap: 0 }); line([[x, y - k], [x, y + k]], { c: '#ffffff', w: 1.4, gap: 0 }); }   // 반짝임
    // 친구: 차 앞에 서서 차 키를 치켜들고 폰을 내민다
    const f = person(P, line, 118, 232, 122, { coat: '#e8e4ec', coatSh: '#a8a4b8', pants: '#2a2a3a', hair: '#3a2a2a', face: 'grin' });
    // 왼팔: 차 키를 들어 올렸다
    P.ink(smooth([[96, 160], [80, 140], [74, 118]], false, 5), { c: '#e8e4ec', w: 11, gap: 0, a: 1, wob: 0.2 }); line(smooth([[100, 164], [84, 142], [78, 120]], false, 5), { w: 0.8, a: 0.7 }); line(smooth([[92, 158], [76, 138], [70, 118]], false, 5), { w: 0.8, a: 0.7 });
    P.base(El(74, 114, 6, 5, 12), '#f2c4a0', 0.3); P.inkCircle(74, 114, 6, { w: 0.8 });
    P.base(R(70, 92, 8, 16), '#2a2a3a', 0.3); P.base(El(74, 90, 6, 6, 12), '#c8ccd8', 0.3); P.inkCircle(74, 90, 6, { w: 0.9 }); P.base(El(74, 90, 2, 2, 8), '#f6c22e', 0.1); line([[74, 108], [74, 112]], { w: 1.2, gap: 0 });   // 차 키 (고리와 리모컨)
    // 오른팔: 폰을 주인공 쪽으로 내민다
    P.ink(smooth([[140, 162], [160, 150], [178, 146]], false, 5), { c: '#e8e4ec', w: 11, gap: 0, a: 1, wob: 0.2 }); line(smooth([[140, 166], [160, 154], [178, 150]], false, 5), { w: 0.8, a: 0.7 }); line(smooth([[142, 158], [160, 146], [176, 142]], false, 5), { w: 0.8, a: 0.7 });
    P.base(El(182, 146, 6, 5, 12), '#f2c4a0', 0.3); P.inkCircle(182, 146, 6, { w: 0.8 });
    const px = 172, py = 112, pw = 34, ph = 58;
    P.base(R(px - 2, py - 2, pw + 4, ph + 4), '#0a0a18', 0.4); P.base(R(px, py, pw, ph), '#151228', 0.3);
    P.text('₿', px + pw / 2, py + 16, NOTO(900, 13), '#f6c22e', { mode: 'source-over', a: 1, align: 'center' });
    P.text('1억 5천', px + pw / 2, py + 30, NOTO(900, 8.5), '#ff6b6b', { mode: 'source-over', a: 1, align: 'center' });
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([px + 4 + u * (pw - 8), py + ph - 6 - Math.pow(u, 1.6) * 18 - (i % 3 === 1 ? 2 : 0)]); }
    P.ink(pts, { c: '#ff6b6b', w: 1.6, gap: 0, a: 1, wob: 0.2 });
    P.wash(El(px + pw / 2, py + ph / 2, 30, 44, 20), '#ffd27a', { a: 0.18, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    // 주인공: 오른쪽, 어깨가 처진 채 제 폰을 내려다본다
    person(P, line, 296, 236, 118, { slump: 5, headphones: true, face: 'down' });
    P.ink(smooth([[276, 170], [270, 182], [278, 190]], false, 4), { c: '#ee8430', w: 10, gap: 0, a: 1 }); line(smooth([[272, 170], [266, 184], [276, 194]], false, 4), { w: 0.8, a: 0.7 });
    P.base(R(272, 186, 14, 20), '#1a1a2c', 0.3); P.base(R(274, 188, 10, 14), '#1e2a4a', 0.2); line([[276, 192], [282, 200]], { c: '#62a2ff', w: 1.2, gap: 0 });   // 제 폰은 파랗다
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 차 키가 흔들린다 (반짝), 폰의 ₿가 숨 쉰다, 차 몸체 하이라이트가 흐른다
      const sw = Math.sin(t * 5);
      fg.globalAlpha = 0.6 + 0.4 * Math.max(0, sw); fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.4; fg.beginPath(); fg.moveTo(68 + sw * 2, 86); fg.lineTo(80 + sw * 2, 86); fg.moveTo(74 + sw * 2, 80); fg.lineTo(74 + sw * 2, 92); fg.stroke(); fg.globalAlpha = 1;
      fg.globalAlpha = 0.12 + 0.1 * Math.sin(t * 3); fg.fillStyle = '#ffd27a'; fg.beginPath(); fg.ellipse(px + pw / 2, py + ph / 2, 34, 48, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      const gx = 60 + ((t * 60) % 240);
      fg.globalAlpha = 0.5; const g = fg.createLinearGradient(gx - 20, 0, gx + 20, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); fg.fillStyle = g; fg.fillRect(gx - 20, 196 - h * 0.5, 40, h * 0.08); fg.globalAlpha = 1;
      void fill;
    };
  }

  // ── 후속: 급매 ──
  function coinSale(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 541);
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1028'); g.addColorStop(0.55, '#1e2044'); g.addColorStop(0.6, '#1a1a30'); g.addColorStop(1, '#101020'); return g; } });
    for (const [x, w, h] of [[20, 50, 70], [84, 40, 56], [250, 56, 80], [318, 36, 60]]) { fill(R(x, 136 - h, w, h), '#1c1c3a', { a: 0.7 }); for (let yy = 136 - h + 8; yy < 130; yy += 9) for (let xx = x + 5; xx < x + w - 5; xx += 9) if ((xx + yy) % 3 === 0) P.base(El(xx, yy, 2, 2.4, 8), '#f0c468', 0.2); }
    for (const x of [160, 205]) { line([[x, 136], [x, 98]], { c: '#1a1420', w: 2.4, gap: 0 }); P.foliage(x, 86, 22, 18, { n: 14, inkC: null, greens: ['#2a3a4a', '#1e2e3e', '#141e2e', '#0e1620'] }); }
    fill(R(0, 136, W, 104), '#20203a', { a: 0.75 }); line([[0, 137], [W, 137]], { c: '#0a0a1a', w: 1, gap: 0 });
    // 가로등 하나와 젖은 길의 반사
    P.wash(El(300, 60, 40, 30, 20), '#ffe6a0', { a: 0.35, mode: 'screen', amp: 3, edge: 0, gran: 0 }); P.base(R(318, 62, 3, 76), '#0a0a1a', 0.3); P.base(El(312, 58, 10, 4, 12), '#fff6d8', 0.2);
    P.wash(smooth([[292, 140], [334, 140], [350, 236], [280, 236]], true, 2), '#ffe6a0', { a: 0.16, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    for (let x = 10; x < W; x += 44) line([[x, 206], [x + 22, 206]], { c: '#9a98a8', w: 2.6, gap: 0, a: 0.6 });
    const { h } = car(P, line, 40, 196, 236, true);
    P.wash(smooth([[60, 196 - h * 0.5], [260, 196 - h * 0.5], [258, 196 - h * 0.42], [62, 196 - h * 0.42]], true, 2), '#8aa0d0', { a: 0.3, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });   // 젖은 차에 비친 가로등
    // 유리에 붙인 급매 종이
    const nx = 118, ny = 112, nw = 44, nh = 28;
    P.base(R(nx, ny, nw, nh), '#f4ecd8', 0.5); P.inkRect(nx, ny, nw, nh, { c: '#8a8aa8', w: 0.8 });
    P.text('급매', nx + nw / 2, ny + 15, NOTO(900, 11), '#c8242c', { mode: 'source-over', a: 0.98, align: 'center' });
    line([[nx + 6, ny + 22], [nx + nw - 6, ny + 22]], { c: '#8a8aa8', w: 1.3, gap: 0.08, a: 0.7 });   // 전화번호 줄은 흐리게
    P.base(R(nx + nw / 2 - 5, ny - 2, 10, 4), '#d8d0a8', 0.2);
    // 주인공: 폰을 귀에 대고 있다. 폰 불빛이 얼굴에 파랗게
    person(P, line, 300, 236, 120, { slump: 2, headphones: true, face: 'down', coat: '#c0682c', coatSh: '#7a3a12' });
    P.ink(smooth([[282, 172], [278, 156], [288, 134]], false, 5), { c: '#c0682c', w: 10, gap: 0, a: 1 }); line(smooth([[278, 172], [274, 156], [284, 134]], false, 5), { w: 0.8, a: 0.7 });
    P.base(R(286, 118, 10, 18), '#1a1a2c', 0.3); P.wash(El(292, 128, 14, 12, 14), '#9ad0ff', { a: 0.28, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    // 말풍선: 신호음 점 셋 (받지 않는다)
    const bub = smooth([[306, 92], [338, 92], [340, 110], [312, 110], [304, 118], [306, 110]], true, 2); P.base(bub, '#fbf7ea', 0.4); P.ink(bub, { w: 0.9, closed: true, a: 0.8 });
    // 길에 떨어진 ₿ -20% 폰 알림 (주인공 발밑 물웅덩이에 비친 폰 화면 대신, 화면 왼쪽 위 작은 폰 알림 카드)
    P.base(R(16, 18, 74, 30), '#151228', 0.4); P.inkRect(16, 18, 74, 30, { c: '#05061a', w: 0.9 });
    P.text('₿', 24, 38, NOTO(900, 12), '#f6c22e', { mode: 'source-over', a: 1 }); P.text('-20%', 84, 38, NOTO(900, 11), '#62a2ff', { mode: 'source-over', a: 1, align: 'right' });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 비: 가는 빗줄기, 길의 물결, 말풍선의 점 셋이 차례로, 가로등 빛의 떨림
      fg.strokeStyle = 'rgba(200,214,255,0.45)'; fg.lineWidth = 0.8; fg.beginPath();
      for (let i = 0; i < 90; i++) { const x = ((i * 53 + t * 40) % 380) - 10, y = ((i * 97 + t * 240 + i * 13) % 260) - 10; fg.moveTo(x, y); fg.lineTo(x - 2, y + 9); } fg.stroke();
      for (let i = 0; i < 6; i++) { const u = ((t * 0.6 + i / 6) % 1), x = 60 + (i * 61) % 240, y = 212 + (i * 7) % 20; fg.globalAlpha = 0.35 * (1 - u); fg.strokeStyle = '#c8d6ff'; fg.lineWidth = 0.8; fg.beginPath(); fg.ellipse(x, y, 3 + u * 10, 1 + u * 3, 0, 0, 7); fg.stroke(); }
      fg.globalAlpha = 1;
      const k = Math.floor(t * 2) % 4;
      for (let i = 0; i < 3; i++) { fg.globalAlpha = i < k ? 0.9 : 0.25; fg.fillStyle = '#5a5a80'; fg.beginPath(); fg.arc(314 + i * 9, 101, 2.2, 0, 7); fg.fill(); }
      fg.globalAlpha = 0.1 + 0.08 * Math.sin(t * 9); fg.fillStyle = '#ffe6a0'; fg.beginPath(); fg.ellipse(300, 60, 44, 34, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.coinCar = { w: 358, h: 240, setup: coinCar };
  root.WCScenes.coinSale = { w: 358, h: 240, setup: coinSale };
})(typeof globalThis !== 'undefined' ? globalThis : this);
