// 이벤트 한 컷: 큰손 매수설의 결말 둘 (전용 그림). 수채화 펜 담채판, 358×240.
//   filingScreen 공시: 밤, 모니터에 뜬 "주식등의 대량보유상황보고서". 돋보기를 든 손이 보유 비율 5.02%와 보고자 이름을 들여다본다. 진짜였다.
//   frontDesk    부인: 회사 안내 데스크. 수화기를 든 직원이 어깨를 으쓱한다. "그런 투자자… 모르는데요?" 책상에는 문의 쪽지가 수북하다.
// 읽혀야 하는 것: ① 공시 문서의 5.02%와 돋보기 ② 어깨를 으쓱한 직원과 울리는 전화.
// 구도: 공시는 "물건 사건"(문서를 크게, 돋보기 든 손), 부인은 "사람 사건"(직원 허리 위, 머리 40칸 넘게).
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22223a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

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
  const blobPts = () => smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);

  // ── 공시: 모니터와 돋보기 ──
  function filingScreen(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 531);
    P.wash(blobPts(), null, { a: 0.93, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(180, 110, 60, 180, 110, 260); g.addColorStop(0, '#3a3a60'); g.addColorStop(1, '#14142c'); return g; } });
    // 모니터 (화면이 그림의 3분의 2)
    const mx = 30, my = 14, mw = 298, mh = 190;
    P.wash(El(179, 110, 190, 120, 30), '#cfe0ff', { a: 0.26, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(mx - 6, my - 6, mw + 12, mh + 12), '#1c1e34', 0.5); P.base(R(mx + mw / 2 - 20, my + mh + 6, 40, 18), '#1c1e34', 0.4); P.base(R(mx + mw / 2 - 50, my + mh + 22, 100, 6), '#1c1e34', 0.4);
    P.base(R(mx, my, mw, mh), '#f4f6fa', 0.3);
    // 공시 사이트 머리
    P.base(R(mx, my, mw, 18), '#1c3a7a', 0.2); P.text('달빛 전자공시', mx + 8, my + 12.5, NOTO(700, 8.5), '#ffffff', { mode: 'source-over', a: 0.98 });
    P.text('공시 제출: 오늘 16:02', mx + mw - 8, my + 12.5, NOTO(500, 7), '#cfe0ff', { mode: 'source-over', a: 0.95, align: 'right' });
    // 문서
    const dx = mx + 16, dy = my + 28, dw = mw - 32, dh = mh - 40;
    P.wash(R(dx + 3, dy + 3, dw, dh), '#1c1e34', { a: 0.2, amp: 0.5, edge: 0 }); P.base(R(dx, dy, dw, dh), '#ffffff', 0.3); P.inkRect(dx, dy, dw, dh, { c: '#9a9ab4', w: 0.7 });
    P.text('주식등의 대량보유상황보고서', dx + dw / 2, dy + 20, NOTO(700, 12), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
    P.text('(일반서식)', dx + dw / 2, dy + 32, NOTO(500, 7), '#6a6a88', { mode: 'source-over', a: 0.9, align: 'center' });
    line([[dx + 12, dy + 40], [dx + dw - 12, dy + 40]], { c: '#9a9ab4', w: 0.8, gap: 0 });
    // 회사 이름과 보고자 이름 자리는 흐린 띠로 비워 둔다 (2026-11-15 규칙: 그림 속 고정 이름 없음)
    const rows = [['발행회사', ''], ['보고자', '(개인)'], ['보고 사유', '신규 보고 (5% 이상 보유)'], ['보유 비율', '5.02%'], ['보유 목적', '단순 투자… 라고 함']];
    rows.forEach(([k, v], i) => { const y = dy + 56 + i * 19; P.base(R(dx + 12, y - 10, 62, 15), '#eef0f6', 0.2); P.text(k, dx + 18, y, NOTO(700, 7.5), '#3c4868', { mode: 'source-over', a: 0.95 }); if (i < 2) P.base(R(dx + 84, y - 7.5, i ? 26 : 44, 8), '#c4c8d8', 0.3); if (i !== 3 && v) P.text(v, dx + 84 + (i === 1 ? 30 : 0), y, NOTO(500, 8), '#1a1a2c', { mode: 'source-over', a: 0.98 }); /* 보유 비율은 돋보기 안에서만 (겹쳐 보이지 않게) */ line([[dx + 12, y + 5], [dx + dw - 12, y + 5]], { c: '#d8dae4', w: 0.6, gap: 0 }); });
    P.base(R(dx + dw - 40, dy + 6, 30, 11), '#d8282c', 0.2); P.text('NEW', dx + dw - 25, dy + 14.5, NOTO(700, 7), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.inkRect(mx, my, mw, mh, { c: '#05061a', w: 1 });
    // 돋보기를 든 손 (오른쪽 아래에서): 렌즈가 5.02% 위에 있다
    const lx = dx + 118, ly = dy + 110, lr = 28;
    P.wash(El(lx, ly, lr, lr, 24), '#ffffff', { a: 0.35, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    P.text('5.02%', lx, ly + 7, NOTO(900, 18), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });   // 렌즈 안에서 커진 글자
    P.ink(El(lx, ly, lr, lr, 30), { c: '#2a2a3c', w: 4, closed: true, gap: 0, a: 1 }); P.ink(El(lx, ly, lr - 3, lr - 3, 30), { c: '#d8a830', w: 1, closed: true, gap: 0, a: 0.8 });
    P.wash(smooth([[lx - 18, ly - 16], [lx - 6, ly - 22], [lx - 14, ly - 8]], true, 3), '#ffffff', { a: 0.5, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    const hd = [lx + lr * 0.7, ly + lr * 0.7];
    P.ink([[hd[0], hd[1]], [hd[0] + 26, hd[1] + 26]], { c: '#2a2a3c', w: 7, gap: 0, a: 1 }); P.ink([[hd[0] + 22, hd[1] + 22], [hd[0] + 50, hd[1] + 50]], { c: '#5a3a2a', w: 10, gap: 0, a: 1 });
    const gx = hd[0] + 40, gy = hd[1] + 36;
    P.ink(smooth([[gx + 20, gy + 50], [gx + 50, gy + 80], [gx + 90, gy + 120]], false, 4), { c: '#ee8430', w: 44, gap: 0, a: 1, wob: 0.2 });   // 주황 소매
    const palm = smooth([[gx - 6, gy + 6], [gx + 16, gy - 4], [gx + 36, gy + 8], [gx + 44, gy + 34], [gx + 30, gy + 56], [gx + 4, gy + 54], [gx - 10, gy + 30]], true, 4);
    P.base(palm, '#f6d2b0', 0.4); P.wash(smooth([[gx + 36, gy + 8], [gx + 44, gy + 34], [gx + 30, gy + 56], [gx + 28, gy + 30]], true, 3), '#d89a78', { a: 0.35, amp: 0.4 }); line(palm, { w: 1, closed: true });
    for (let k = 0; k < 4; k++) { const f = smooth([[gx - 4 + k * 9, gy + 6], [gx - 12 + k * 9, gy - 6], [gx - 4 + k * 9, gy - 14], [gx + 6 + k * 9, gy - 4]], true, 3); P.base(f, '#f2c8a4', 0.3); P.ink(f, { w: 0.8, closed: true }); }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 조회수가 치솟는다, 커서 깜빡임
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = NOTO(500, 7); fg.fillStyle = '#6a6a88';
      fg.fillText('조회 ' + won(48210 + Math.floor((t % 40) * 173)), dx + dw - 12, dy + dh - 8);
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#1a1a2c'; fg.fillRect(dx + 14, dy + dh - 16, 1.2, 9); }
      // 돋보기 안 글자가 숨 쉬듯 커진다 (흰 빛)
      fg.globalAlpha = 0.15 + 0.1 * Math.sin(t * 2.5); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(lx, ly, lr - 3, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 화면 빛 숨
      fg.globalAlpha = 0.03 + 0.03 * Math.sin(t * 1.3); fg.fillStyle = '#cfe0ff'; fg.fillRect(mx, my, mw, mh); fg.globalAlpha = 1;
    };
  }

  // ── 부인: 안내 데스크 ──
  function frontDesk(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 541);
    // 밝은 로비: 크림색 벽, 회사 간판
    P.wash(blobPts(), null, { a: 0.88, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#e8e2d4'); g.addColorStop(1, '#b8b0a4'); return g; } });
    P.base(R(14, 18, 130, 26), '#2a2a44', 0.3); for (let k = 0; k < 4; k++) P.base(R(36 + k * 24, 25, 16, 12), '#3c3c5c', 0.2);   // 간판은 왼쪽 (머리에 가리지 않게). 이름 자리는 빈 판 (글자 자리만 어둡게)
    P.text('안내', 79, 56, NOTO(500, 8), '#6a6a78', { mode: 'source-over', a: 0.8, align: 'center' });
    // 데스크 (앞쪽, 흰 상판)
    fill(R(4, 176, 350, 60), '#f4f0e6', { a: 0.95 }); P.wash(R(4, 186, 350, 50), '#c8c0b0', { a: 0.4, amp: 0.8 }); line([[6, 176], [352, 176]], { w: 1 });
    // ── 직원: 허리 위, 수화기를 귀에 대고 어깨를 으쓱 ──
    const cx = 180;
    const body = smooth([[cx - 70, 180], [cx - 66, 150], [cx - 50, 128], [cx - 26, 118], [cx + 26, 118], [cx + 50, 128], [cx + 66, 150], [cx + 70, 180]], false, 6);
    P.base(body, '#3a4a78', 0.6); P.wash(smooth([[cx + 20, 118], [cx + 50, 128], [cx + 66, 150], [cx + 70, 180], [cx + 34, 180], [cx + 36, 150]], true, 4), '#243058', { a: 0.45, amp: 1, gran: 0.05 }); line(body, { w: 1.1 });
    P.base(smooth([[cx - 14, 118], [cx + 14, 118], [cx + 8, 160], [cx - 8, 160]], true, 3), '#ffffff', 0.3); line(smooth([[cx - 12, 118], [cx - 4, 150], [cx, 160], [cx + 4, 150], [cx + 12, 118]], false, 5), { w: 0.7, a: 0.6 });   // 셔츠 깃
    P.base(R(cx + 30, 136, 22, 9), '#f4f0e6', 0.2); P.ink(R(cx + 30, 136, 22, 9), { w: 0.6, closed: true }); line([[cx + 33, 141], [cx + 49, 141]], { w: 0.6, a: 0.6 });   // 명찰
    fill(smooth([[cx - 12, 96], [cx + 12, 96], [cx + 14, 122], [cx - 14, 122]], true, 3), '#f2c4a0', { a: 0.6 });   // 목
    const face = smooth([[cx - 26, 62], [cx - 18, 46], [cx, 40], [cx + 18, 46], [cx + 26, 62], [cx + 26, 86], [cx + 18, 104], [cx, 112], [cx - 18, 104], [cx - 26, 86]], true, 5);
    P.base(face, '#fadcc2', 0.5); P.wash(face, '#f4b894', { a: 0.18, amp: 0.5 }); P.wash(smooth([[cx + 26, 62], [cx + 26, 86], [cx + 18, 104], [cx, 112], [cx + 6, 96], [cx + 14, 70]], true, 4), '#d89a78', { a: 0.25, amp: 0.5 }); line(face, { w: 1, closed: true });
    // 묶은 머리
    const hair = smooth([[cx - 28, 72], [cx - 30, 52], [cx - 20, 34], [cx, 28], [cx + 20, 34], [cx + 30, 52], [cx + 28, 72], [cx + 22, 56], [cx + 8, 50], [cx - 8, 52], [cx - 22, 58]], true, 4);
    P.base(hair, '#3a2a2c', 0.6); P.wash(hair, '#1c1418', { a: 0.35, amp: 0.6 }); line(hair, { w: 1, closed: true });
    P.base(El(cx + 30, 44, 9, 11, 14), '#3a2a2c', 0.4); P.ink(El(cx + 30, 44, 9, 11, 14), { w: 0.8, closed: true });   // 뒤로 묶은 머리
    // 난처한 표정: 처진 눈썹, 옆으로 흐른 눈, 삐죽한 입, 땀
    for (const dx of [-10, 10]) { line([[cx + dx - 6, 70], [cx + dx + 6, 72 - (dx < 0 ? -2 : 2)]], { w: 1.2 }); P.dab(cx + dx + 2, 78, 2.2, 2.6, INK, 1); }
    line(smooth([[cx - 6, 98], [cx + 2, 96], [cx + 8, 99]], false, 4), { c: '#8a3a3a', w: 1.2, gap: 0 }); P.dab(cx - 16, 88, 3.5, 2.2, '#f28f80', 0.4); P.dab(cx + 16, 88, 3.5, 2.2, '#f28f80', 0.4);
    // 수화기 (왼쪽 귀에), 전화선은 책상 위 전화기로
    const ph = smooth([[cx - 44, 56], [cx - 36, 48], [cx - 28, 56], [cx - 32, 70], [cx - 36, 90], [cx - 30, 104], [cx - 40, 108], [cx - 48, 94], [cx - 46, 70]], true, 4);
    P.base(ph, '#2a2a3c', 0.4); line(ph, { w: 1, closed: true });
    line(smooth([[cx - 44, 108], [cx - 70, 130], [cx - 90, 150], [cx - 100, 178]], false, 8), { c: '#2a2a3c', w: 1.4, gap: 0, wob: 1.5 });
    // 어깨를 으쓱한 두 손 (손바닥 위로)
    for (const s of [-1, 1]) { const hx = cx + s * 78, hy = 150; P.ink(smooth([[cx + s * 56, 140], [cx + s * 70, 150], [hx, 150]], false, 4), { c: '#3a4a78', w: 14, gap: 0, a: 1 }); const hand = smooth([[hx - 6 * s, 142], [hx + 10 * s, 136], [hx + 20 * s, 144], [hx + 16 * s, 158], [hx - 2 * s, 160]], true, 4); P.base(hand, '#f6d2b0', 0.4); line(hand, { w: 1, closed: true }); for (let k = 0; k < 3; k++) line([[hx + (4 + k * 5) * s, 136], [hx + (6 + k * 5) * s, 128]], { c: '#f6d2b0', w: 3, gap: 0, a: 1 }); }
    if (true) { const hx = cx - 78; P.ink(smooth([[cx - 56, 140], [cx - 60, 110], [cx - 46, 90]], false, 4), { c: '#3a4a78', w: 14, gap: 0, a: 1 }); void hx; }   // 왼팔은 수화기 쪽으로
    P.base(El(cx - 42, 88, 8, 9, 12), '#f6d2b0', 0.3); P.ink(El(cx - 42, 88, 8, 9, 12), { w: 0.8, closed: true });   // 수화기 쥔 손
    // 말풍선
    const bb = smooth([[cx + 40, 60], [cx + 150, 56], [cx + 154, 96], [cx + 70, 100], [cx + 56, 112], [cx + 54, 100], [cx + 40, 98]], true, 3);
    P.base(bb, '#ffffff', 0.4); line(bb, { w: 1, closed: true });
    P.text('그런 투자자…', cx + 97, 76, NOTO(700, 9), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' }); P.text('모르는데요?', cx + 97, 91, NOTO(700, 9), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
    // 책상 위: 전화기(불 켜진 줄 버튼), 문의 쪽지 더미, "문의 전화 213건" 쪽지
    fill(R(30, 160, 60, 22), '#2a2a3c', { a: 0.95 }); P.inkRect(30, 160, 60, 22, { w: 0.9 }); for (let k = 0; k < 5; k++) P.base(R(36 + k * 10, 164, 6, 4), '#4a4a5c', 0.2);
    for (let k = 0; k < 6; k++) { const x = 250 + (k % 3) * 8, y = 162 - Math.floor(k / 3) * 8; P.base([[x, y], [x + 36, y - 2], [x + 38, y + 20], [x + 2, y + 22]], ['#fff4a0', '#ffd4d4', '#d4f0ff'][k % 3], 0.3); line([[x, y], [x + 36, y - 2], [x + 38, y + 20], [x + 2, y + 22], [x, y]], { w: 0.6 }); }
    P.text('문의 213건', 276, 160, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 전화기 줄 버튼이 차례로 깜빡인다 (전화가 계속 온다)
      for (let k = 0; k < 5; k++) { const on = Math.floor(t * 4 + k) % 3 === 0; fg.fillStyle = on ? '#ff5a4a' : '#4a4a5c'; fg.fillRect(36 + k * 10, 164, 6, 4); }
      // 울림 선
      const u = (t % 1) ; fg.strokeStyle = 'rgba(42,42,60,' + (0.8 - u * 0.8) + ')'; fg.lineWidth = 1.2; fg.beginPath(); fg.arc(60, 158, 8 + u * 14, Math.PI * 1.1, Math.PI * 1.9); fg.stroke();
      // 땀 한 방울
      const v = (t * 0.5) % 1; fg.globalAlpha = v < 0.8 ? 0.9 : (1 - v) * 4.5; fg.fillStyle = '#cfe8ff'; fg.beginPath(); fg.ellipse(cx + 22, 60 + v * 20, 1.6, 2.6, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      // 말풍선이 살짝 뜬다
      fg.globalAlpha = 0.5; fg.fillStyle = '#ffffff'; fg.fillRect(cx + 44, 58 + Math.sin(t * 2) * 1.2, 100, 2); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.filingScreen = { w: 358, h: 240, setup: filingScreen };
  root.WCScenes.frontDesk = { w: 358, h: 240, setup: frontDesk };
})(typeof globalThis !== 'undefined' ? globalThis : this);
