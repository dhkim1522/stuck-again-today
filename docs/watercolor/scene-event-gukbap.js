// 이벤트 한 컷: 거래 대금 폭발 (전용 그림, trading-frenzy). 수채화 펜 담채판, 358×240.
//   gukbapTalk: 점심시간 국밥집. 식당 안에서 들리는 말의 절반이 종목 이름이다. 맞은편의 대리가 국밥을 먹다 상한가를 맞아
//   숟가락을 든 채 폰을 이쪽으로 돌려 보여 준다. 뒤 테이블 사람들도 폰을 보며 "그거 샀어?" "지금이라도?". 벽의 TV는 빨간 시세판.
// 읽혀야 하는 것: ① 입을 딱 벌린 대리와 그가 내민 폰의 "상한가" ② 김이 오르는 국밥 뚝배기 ③ 여기저기 뜬 말풍선이 전부 주식 얘기.
// 구도 (ART_RULES.md "사람 사건"): 대리를 허리 위로 크게(머리 50칸), 주인공은 왼쪽 앞 뒷모습(주황 후드, 목에 건 빨간 헤드폰). 틀은 둘 사이의 식탁.
// 그림 속 글자: 종목·회사 이름 없음. 폰에는 "상한가"와 +30.0%만. 사람 이름도 없다(이벤트 글의 {person} 대리는 글에만).
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function gukbapTalk(canvases, dpr) {
    const W = 358, H = 240, seed = 641;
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
    // ── 식당 안: 누런 벽, 아래는 식탁. 가장자리는 종이 ──
    const blob = smooth([[8, 10], [100, 5], [220, 9], [340, 5], [353, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 2, gran: 0.14, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e6d6b4'); g.addColorStop(0.55, '#d8c4a0'); g.addColorStop(0.62, '#9a6a3c'); g.addColorStop(1, '#6a4424'); return g; } });
    // 벽: 메뉴판 (왼쪽 위), 벽걸이 TV (오른쪽 위, 빨간 시세판), 가운데 "현금 환영" 종이
    P.base(R(10, 12, 96, 52), '#fbfaf4', 0.4); line(R(10, 12, 96, 52), { w: 0.9, closed: true });
    [['국밥', '9,000'], ['순대국', '9,000'], ['내장탕', '10,000'], ['공기밥', '1,000']].forEach(([n, p], i) => { P.text(n, 16, 24 + i * 11, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 0.92 }); P.text(p, 100, 24 + i * 11, NOTO(500, 7), '#1a1a2c', { mode: 'source-over', a: 0.85, align: 'right' }); });
    P.base(R(284, 12, 64, 42), '#1a1a26', 0.3); P.base(R(287, 15, 58, 36), '#2a0e14', 0.2); line(R(284, 12, 64, 42), { w: 1, closed: true });
    const tvRows = [];
    for (let k = 0; k < 5; k++) { const y = 21 + k * 6.6; tvRows.push(y); P.base(R(290, y - 3, 14 + (k * 7) % 12, 3), '#ff5a5a', 0.1); P.base(R(318, y - 3, 10 + (k * 5) % 9, 3), k === 3 ? '#62a2ff' : '#ff5a5a', 0.1); }
    P.wash(El(316, 33, 36, 24, 18), '#ff6a5a', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    P.base(R(132, 20, 40, 14), '#fff4c0', 0.3); line(R(132, 20, 40, 14), { w: 0.7, closed: true, a: 0.8 }); P.text('현금 환영', 152, 30, NOTO(700, 6.5), '#c8242c', { mode: 'source-over', a: 0.9, align: 'center' });
    // 뒤 테이블: 작은 두 사람이 폰을 들여다본다 (머리 18칸)
    P.wash(R(112, 112, 96, 10), '#8a5a30', { a: 0.6, amp: 0.8 }); line([[112, 112], [208, 112]], { w: 0.8 });
    function small(x, y, coat, hair, flip) {
      const body = smooth([[x - 16, y + 30], [x - 15, y + 12], [x - 8, y + 4], [x + 8, y + 4], [x + 15, y + 12], [x + 16, y + 30]], false, 4);
      fill(body, coat, { a: 0.9 }); line(body, { w: 0.8 });
      P.base(El(x, y - 6, 9, 10, 14), '#f4c8a4', 0.3); line(El(x, y - 6, 9, 10, 14), { w: 0.8, closed: true });
      P.base(smooth([[x - 10, y - 8], [x - 9, y - 14], [x, y - 17], [x + 9, y - 14], [x + 10, y - 8], [x, y - 11]], true, 2), hair, 0.3);
      P.ink([[x - 4 + (flip ? 1 : 0), y - 4]], { w: 1.4, gap: 0 }); P.ink([[x - 4, y - 4], [x - 3, y - 4]], { w: 1.4, gap: 0 }); P.ink([[x + 3, y - 4], [x + 4, y - 4]], { w: 1.4, gap: 0 });
      P.ink([[x - 2, y + 1], [x + 2, y + 1]], { w: 0.8, gap: 0 });
      const px = x + (flip ? -18 : 12), py = y + 8;
      P.base(R(px, py, 8, 12), '#10121e', 0.2); P.base(R(px + 1, py + 1, 6, 10), '#ff8a7a', 0.1); P.wash(El(px + 4, py + 6, 10, 9, 12), '#ff9a8a', { a: 0.3, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
      line([[x + (flip ? -12 : 12), y + 14], [px + 4, py + 10]], { c: coat, w: 4, gap: 0, a: 1 });
    }
    small(134, 92, '#4a5a8c', '#2a2230', false); small(184, 90, '#8a6a5a', '#4a3028', true);
    // ── 식탁: 나무 상판. 앞쪽은 그늘 ──
    const TY = 150;
    fill(R(0, TY, W, 14), '#c49058', { a: 0.9 }); line([[0, TY], [W, TY]], { w: 1 });
    P.wash(R(0, TY + 14, W, H - TY - 14), '#7a4e2a', { a: 0.5, amp: 1, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, TY, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#3a2010'); return g; } });
    for (let k = 0; k < 6; k++) line([[0, TY + 20 + k * 16 + (k % 2) * 5], [W, TY + 22 + k * 16]], { c: '#5a3818', w: 0.6, gap: 0.3, a: 0.5 });   // 나뭇결
    // 뚝배기: 검은 돌그릇, 안은 뽀얀 국물과 파. (x, y)는 그릇 입 가운데
    function pot(x, y, rx, ry) {
      P.wash(El(x + 3, y + ry * 1.3, rx * 1.05, ry * 0.6, 20), '#2a1808', { a: 0.35, amp: 1, edge: 0 });
      const body = smooth([[x - rx, y], [x - rx * 0.9, y + ry * 2.1], [x - rx * 0.6, y + ry * 2.5], [x + rx * 0.6, y + ry * 2.5], [x + rx * 0.9, y + ry * 2.1], [x + rx, y]], false, 4);
      fill(body, '#2a2428', { a: 0.96 }); line(body, { w: 1 });
      P.wash(smooth([[x - rx * 0.8, y + ry * 0.4], [x - rx * 0.6, y + ry * 1.8], [x - rx * 0.3, y + ry * 2.2]], false, 3), '#6a6070', { a: 0.4, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });
      fill(El(x, y, rx, ry, 24), '#3a3238', { a: 0.95 }); line(El(x, y, rx, ry, 24), { w: 1, closed: true });
      fill(El(x, y, rx * 0.84, ry * 0.8, 22), '#f0dcc0', { a: 0.95 }); P.wash(El(x - rx * 0.1, y + ry * 0.1, rx * 0.6, ry * 0.5, 16), '#f8f2e4', { a: 0.5, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, q = 0.3 + (k % 3) * 0.2; P.dab(x + Math.cos(a) * rx * 0.6 * q, y + Math.sin(a) * ry * 0.6 * q, 3, 2, k % 2 ? '#4a8a3c' : '#8ab850', 0.8); }
      P.dab(x + rx * 0.25, y - ry * 0.2, 4, 3, '#d8482c', 0.5);   // 고춧가루 한 점
      return [x, y];
    }
    // 깍두기 접시와 수저
    function dish(x, y) { fill(El(x, y, 16, 7, 18), '#fbfaf4', { a: 0.95 }); line(El(x, y, 16, 7, 18), { w: 0.8, closed: true }); for (let k = 0; k < 6; k++) { const cx = x - 9 + (k % 3) * 8 + (k > 2 ? 3 : 0), cy = y - 3 + (k > 2 ? 4 : 0); P.base(R(cx - 3, cy - 3, 6, 5), '#d8483c', 0.3); P.ink(R(cx - 3, cy - 3, 6, 5), { w: 0.5, closed: true, a: 0.7 }); } }
    // 대리의 뚝배기 (식탁 뒤쪽, 작게), 내 뚝배기 (앞, 크게), 깍두기, 물컵
    const potB = pot(238, 168, 30, 11);
    dish(176, 188);
    P.base(R(300, 176, 14, 20), '#c8ccd4', 0.3); P.wash(R(300, 176, 14, 20), '#8a9aa8', { a: 0.3, amp: 0.5 }); line(R(300, 176, 14, 20), { w: 0.8, closed: true });
    const potA = pot(122, 206, 46, 18);
    P.ink([[70, 232], [168, 214]], { c: '#9aa0b0', w: 2.2, gap: 0, a: 1 }); P.ink([[72, 236], [170, 218]], { c: '#9aa0b0', w: 2.2, gap: 0, a: 1 });   // 젓가락
    // ── 대리: 맞은편, 허리 위. 왼손의 폰을 이쪽으로 돌렸고 오른손 숟가락은 허공에 멈췄다 ──
    const dx = 238, dy = 86;
    const torso = smooth([[dx - 62, TY + 2], [dx - 56, 150], [dx - 44, 128], [dx - 18, 116], [dx + 18, 116], [dx + 44, 128], [dx + 58, 150], [dx + 62, TY + 2]], false, 5);
    fill(torso, '#f6f4f0', { a: 0.95 }); P.wash(torso, '#b8bcd0', { a: 0.35, amp: 1, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(dx - 60, 0, dx + 60, 0); g.addColorStop(0, '#8a90b0'); g.addColorStop(0.4, 'rgba(0,0,0,0)'); g.addColorStop(1, '#a0a4c0'); return g; } }); line(torso, { w: 1 });
    line(smooth([[dx - 12, 118], [dx - 6, 134], [dx, 140], [dx + 6, 134], [dx + 12, 118]], false, 4), { w: 0.9 });   // 열린 깃
    const tie = smooth([[dx - 4, 134], [dx + 6, 132], [dx + 12, 160], [dx + 4, TY + 2], [dx - 6, 160]], true, 2); fill(tie, '#2a3a6a', { a: 0.95 }); line(tie, { w: 0.8, closed: true });
    line([[dx - 20, 122], [dx - 24, TY]], { c: '#1e3a8a', w: 2.2, gap: 0, a: 1 }); line([[dx + 20, 122], [dx + 16, TY]], { c: '#1e3a8a', w: 2.2, gap: 0, a: 1 });   // 사원증 줄
    P.base(El(dx, 122, 9, 11, 12), '#f2c4a0', 0.3); P.wash(El(dx, 126, 9, 7, 12), '#d8a07e', { a: 0.4, amp: 0.4 });   // 목
    const head = El(dx, dy, 25, 28, 26);
    P.base(head, '#f6cfae', 0.6); P.wash(El(dx - 10, dy + 6, 14, 20, 16), '#e0a888', { a: 0.3, amp: 1, edge: 0.2 }); line(head, { w: 1.1, closed: true });
    P.base(El(dx - 25, dy + 4, 4, 6, 10), '#f6cfae', 0.3); line(El(dx - 25, dy + 4, 4, 6, 10), { w: 0.8, closed: true }); P.base(El(dx + 25, dy + 4, 4, 6, 10), '#f6cfae', 0.3); line(El(dx + 25, dy + 4, 4, 6, 10), { w: 0.8, closed: true });   // 귀
    const hair = smooth([[dx - 27, dy - 2], [dx - 26, dy - 18], [dx - 14, dy - 30], [dx + 10, dy - 31], [dx + 27, dy - 18], [dx + 28, dy - 4], [dx + 20, dy - 12], [dx + 4, dy - 16], [dx - 12, dy - 12], [dx - 20, dy - 6]], true, 3);
    P.base(hair, '#2a2430', 0.5); P.wash(hair, '#0e0c14', { a: 0.35, amp: 0.6 }); line(hair, { w: 1, closed: true });
    // 표정: 치켜뜬 눈썹, 동그래진 눈, 딱 벌린 입, 볼의 홍조와 식은땀
    for (const s of [-1, 1]) {
      line(smooth([[dx + s * 14, dy - 12], [dx + s * 8, dy - 15], [dx + s * 3, dy - 12]], false, 4), { w: 1.6, gap: 0 });
      P.base(El(dx + s * 9, dy - 2, 5, 5.5, 12), '#ffffff', 0.2); line(El(dx + s * 9, dy - 2, 5, 5.5, 12), { w: 0.9, closed: true });
      P.ink(El(dx + s * 9 - 0.5, dy - 1, 2.4, 2.8, 10), { w: 2.4, closed: true, gap: 0 });
      P.wash(El(dx + s * 14, dy + 8, 6, 3.5, 10), '#f08a7a', { a: 0.45, amp: 0.6, edge: 0 });
    }
    const mouth = El(dx + 2, dy + 15, 6, 8, 14); P.base(mouth, '#4a1c20', 0.3); line(mouth, { w: 1, closed: true }); P.wash(El(dx + 2, dy + 19, 4, 3, 10), '#d8483c', { a: 0.6, amp: 0.3, edge: 0 });
    P.base(El(dx + 22, dy - 14, 2.4, 4, 8), '#9ad0f8', 0.2); line(El(dx + 22, dy - 14, 2.4, 4, 8), { w: 0.7, closed: true, a: 0.8 });
    // 오른팔(화면 왼쪽): 숟가락을 든 채 멈췄다. 숟가락에 밥이 얹혀 있다
    const armR = smooth([[dx - 44, 132], [dx - 60, 118], [dx - 72, 96], [dx - 64, 92], [dx - 50, 112], [dx - 36, 128]], true, 3);
    fill(armR, '#f6f4f0', { a: 0.95 }); line(armR, { w: 0.9, closed: true });
    const handR = El(dx - 70, 90, 8, 9, 14); P.base(handR, '#f2c4a0', 0.4); line(handR, { w: 0.9, closed: true });
    line([[dx - 74, 86], [dx - 86, 62]], { c: '#9aa0b0', w: 2.4, gap: 0, a: 1 }); fill(El(dx - 88, 56, 7, 5, 12), '#c8ccd4', { a: 0.95 }); line(El(dx - 88, 56, 7, 5, 12), { w: 0.8, closed: true });
    P.base(El(dx - 88, 53, 5, 3.5, 10), '#fbfaf4', 0.3); line(El(dx - 88, 53, 5, 3.5, 10), { w: 0.6, closed: true, a: 0.8 });   // 숟가락 위 밥
    const spoonTip = [dx - 88, 56];
    // 왼팔(화면 오른쪽): 폰을 이쪽으로 내밀었다. 화면은 상한가
    const armL = smooth([[dx + 46, 134], [dx + 70, 128], [dx + 78, 136], [dx + 60, 150], [dx + 40, 150]], true, 3);
    fill(armL, '#f6f4f0', { a: 0.95 }); line(armL, { w: 0.9, closed: true });
    const phx = dx + 54, phy = 98, phw = 36, phh = 56;
    P.wash(El(phx + phw / 2, phy + phh / 2, 46, 52, 20), '#ff8a7a', { a: 0.28, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.base(smooth([[phx, phy + 3], [phx + 3, phy], [phx + phw - 3, phy], [phx + phw, phy + 3], [phx + phw, phy + phh - 3], [phx + phw - 3, phy + phh], [phx + 3, phy + phh], [phx, phy + phh - 3]], true, 2), '#10121e', 0.4);
    P.base(R(phx + 3, phy + 3, phw - 6, phh - 6), '#2a1018', 0.3);
    P.base(R(phx + 6, phy + 8, phw - 12, 9), '#e8403c', 0.2); P.text('상한가', phx + phw / 2, phy + 15, NOTO(900, 6.5), '#fff6ea', { mode: 'source-over', a: 1, align: 'center' });
    P.text('+30.0%', phx + phw / 2, phy + 30, NOTO(900, 8.5), '#ff6b6b', { mode: 'source-over', a: 1, align: 'center' });
    line(smooth([[phx + 6, phy + 48], [phx + 12, phy + 44], [phx + 18, phy + 40], [phx + 22, phy + 36], [phx + 30, phy + 36]], false, 4), { c: '#ff6b6b', w: 1.4, gap: 0, a: 1 });
    const handL = smooth([[phx + 2, phy + phh - 6], [phx + 12, phy + phh - 2], [phx + 20, phy + phh + 10], [phx + 6, phy + phh + 14], [phx - 6, phy + phh + 2]], true, 3);
    P.base(handL, '#f2c4a0', 0.4); P.wash(handL, '#ff9a8a', { a: 0.25, mode: 'screen', amp: 0.4, edge: 0, gran: 0 }); line(handL, { w: 0.9, closed: true });
    // 대리의 말풍선: 크게, 글자는 손글씨
    const bb = smooth([[256, 36], [346, 30], [350, 70], [300, 76], [286, 90], [284, 74], [258, 72]], true, 3);
    P.base(bb, '#ffffff', 0.4); line(bb, { w: 1.1, closed: true });
    P.text('상한가', 294, 60, GAEGU(700, 17), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });   // "!!"는 frame이 흔든다
    // 뒤 테이블 말풍선 둘 (작게)
    function bubble(pts, text, x, y, size) { const b = smooth(pts, true, 3); P.base(b, '#ffffff', 0.4); line(b, { w: 0.9, closed: true }); P.text(text, x, y, GAEGU(700, size), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' }); }
    bubble([[108, 52], [160, 50], [162, 70], [138, 72], [130, 80], [128, 72], [110, 70]], '그거 샀어?', 135, 65, 10);
    bubble([[166, 44], [226, 42], [228, 64], [200, 66], [192, 58], [168, 62]], '지금이라도?', 197, 58, 10);
    // ── 주인공: 왼쪽 앞 뒷모습 (주황 후드, 목에 건 빨간 헤드폰). 머리는 숙여 폰을 본다 ──
    const cx = 54;
    const back2 = smooth([[cx - 70, 244], [cx - 64, 196], [cx - 44, 172], [cx - 16, 162], [cx + 16, 162], [cx + 44, 172], [cx + 60, 196], [cx + 64, 244]], true, 5);
    P.base(back2, '#ee8430', 0.6); P.wash(back2, '#b85a1c', { a: 0.45, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(cx - 70, 0, cx + 64, 0); g.addColorStop(0, '#9a4a14'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c86a2a'); return g; } }); line(back2, { w: 1.1, closed: true });
    const hood = smooth([[cx - 34, 178], [cx - 14, 164], [cx + 14, 164], [cx + 34, 178], [cx + 22, 186], [cx, 182], [cx - 22, 186]], true, 4);
    P.base(hood, '#d8701e', 0.5); P.wash(hood, '#9a4a14', { a: 0.4, amp: 0.6 }); line(hood, { w: 1, closed: true });
    const headH = El(cx, 140, 26, 28, 22);
    P.base(headH, '#2a2230', 0.6); P.wash(headH, '#15101c', { a: 0.4, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(cx - 26, 0, cx + 26, 0); g.addColorStop(0, '#0a0810'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; } }); line(headH, { w: 1.1, closed: true });
    P.base(El(cx + 24, 146, 5, 7, 10), '#f2c4a0', 0.3); line(El(cx + 24, 146, 5, 7, 10), { w: 0.8, closed: true });   // 귀
    P.ink(smooth([[cx - 30, 164], [cx - 16, 176], [cx, 180], [cx + 16, 176], [cx + 30, 164]], false, 6), { c: '#d8403c', w: 5, gap: 0, a: 1, wob: 0.3 });
    for (const sdx of [-30, 30]) { const cup = El(cx + sdx, 162, 7, 9, 14); P.base(cup, '#d8403c', 0.3); P.wash(cup, '#8a2a28', { a: 0.4, amp: 0.4 }); P.ink(cup, { w: 0.9, closed: true }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 김: 두 뚝배기에서 오른다
      fg.strokeStyle = 'rgba(255,255,255,0.7)'; fg.lineWidth = 1.4; fg.lineCap = 'round';
      for (const [[x, y], n, hgt] of [[potA, 5, 44], [potB, 3, 30]]) for (let i = 0; i < n; i++) {
        const u = ((t * 0.35 + i * 0.23) % 1), ox = x - 14 + i * 7;
        fg.globalAlpha = 0.65 * (1 - u); fg.beginPath();
        for (let k = 0; k <= 8; k++) { const yy = y - 4 - u * hgt - k * 3; const xx = ox + Math.sin((yy + t * 24) / 7 + i) * 3.5; if (k === 0) fg.moveTo(xx, yy); else fg.lineTo(xx, yy); }
        fg.stroke();
      }
      fg.globalAlpha = 1;
      // 숟가락 위 밥알이 하나 떨어진다
      { const u = (t % 2.2) / 2.2; if (u < 0.6) { fg.fillStyle = '#fbfaf4'; fg.globalAlpha = 0.9; fg.beginPath(); fg.ellipse(spoonTip[0] + 4, spoonTip[1] + 4 + u * u * 160, 1.6, 1.2, 0, 0, 7); fg.fill(); fg.globalAlpha = 1; } }
      // 폰 화면이 번쩍이고 "!!"가 흔들린다
      if (Math.floor(t * 3) % 3 === 0) { fg.globalAlpha = 0.35; fg.fillStyle = '#ff6b6b'; fg.fillRect(phx + 3, phy + 3, phw - 6, phh - 6); fg.globalAlpha = 1; }
      fg.save(); fg.translate(330 + Math.sin(t * 14) * 0.8, 60 - Math.abs(Math.sin(t * 7)) * 2); fg.font = GAEGU(700, 17); fg.fillStyle = '#c8242c'; fg.textAlign = 'center'; fg.fillText('!!', 0, 0); fg.restore();
      // TV의 숫자가 깜빡인다
      tvRows.forEach((y, k) => { const b = Math.sin(t * (2 + k * 0.6) + k); if (b > 0.3) { fg.globalAlpha = 0.5; fg.fillStyle = k === 3 ? '#62a2ff' : '#ff5a5a'; fg.fillRect(290, y - 3, 14 + (k * 7) % 12, 3); fg.fillRect(318, y - 3, 10 + (k * 5) % 9, 3); fg.globalAlpha = 1; } });
      // 뒤 테이블 둘의 폰도 번갈아 번쩍
      for (let i = 0; i < 2; i++) if (Math.floor(t * 2 + i) % 4 === 0) { fg.globalAlpha = 0.3; fg.fillStyle = '#ff8a7a'; fg.fillRect(i ? 167 : 147, 101, 6, 10); fg.globalAlpha = 1; }
      // 주인공의 머리가 살짝 기운다 (대리 쪽으로)
      fg.globalAlpha = 0.1; fg.fillStyle = '#ffffff'; fg.fillRect(cx - 20, 118 + Math.sin(t * 1.2) * 1.5, 40, 2); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.gukbapTalk = { w: 358, h: 240, setup: gukbapTalk };
})(typeof globalThis !== 'undefined' ? globalThis : this);
