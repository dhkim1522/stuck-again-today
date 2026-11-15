// 이벤트 한 컷: 만두 이물질 (전용 그림, contamination). 수채화 펜 담채판, 358×240.
//   dumplingPhoto: 점심시간 식탁. 오른손에 든 폰에 하루 종일 돌고 있는 사진(반으로 가른 만두 단면, 속에서 나온 것은 모자이크)이 떠 있고,
//   왼쪽 찜기의 만두는 손도 대지 않았다. 젓가락은 받침에 가지런히. "오늘 점심 메뉴가 바뀐다."
// 읽혀야 하는 것: ① 폰 속 사진(만두 단면과 모자이크) ② 손 안 댄 만두와 내려놓은 젓가락 ③ 공유 수가 치솟는 숫자.
// 구도 (ART_RULES.md "물건 사건", "틀 안의 틀"): 1인칭 식탁, 폰이 화면 높이의 3분의 2. 회사 이름·제품 이름은 흐린 띠. 해명 단계(공장 문제 아님)도 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function dumplingPhoto(canvases, dpr) {
    const W = 358, H = 240, seed = 721;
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

    // ── 식당 안: 뒤는 뿌연 낮 빛, 테이블은 따뜻한 나무 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dfe3dc'); g.addColorStop(0.42, '#cfd3cc'); g.addColorStop(0.46, '#b8884e'); g.addColorStop(1, '#7e5430'); return g; } });
    // 뒷벽: 창의 뿌연 빛과 메뉴판, 뒤 테이블의 다른 손님(폰을 본다, 실루엣)
    P.wash(R(206, 14, 140, 82), '#f6f1dc', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    line(R(206, 14, 140, 82), { w: 1, closed: true, a: 0.45, c: '#6a6a7a' }); line([[276, 14], [276, 96]], { w: 0.8, a: 0.4, c: '#6a6a7a' });
    P.base(R(16, 24, 74, 40), '#fbfaf2', 0.3); line(R(16, 24, 74, 40), { w: 0.7, closed: true, a: 0.6 });
    [['찐만두', '6,000'], ['군만두', '6,500'], ['만둣국', '8,000']].forEach(([n, p], i) => { P.text(n, 20, 36 + i * 11, NOTO(700, 6.5), '#3a3a4a', { mode: 'source-over', a: 0.7 }); P.text(p, 86, 36 + i * 11, NOTO(500, 6.5), '#3a3a4a', { mode: 'source-over', a: 0.6, align: 'right' }); });
    { // 뒤 손님: 고개 숙여 폰을 본다 (얼굴 없음)
      const bx = 130, by = 60;
      const body = smooth([[bx - 28, 104], [bx - 26, 76], [bx - 14, 66], [bx + 14, 66], [bx + 26, 76], [bx + 28, 104]], false, 4);
      fill(body, '#8a90a8', { a: 0.55 }); line(body, { w: 0.8, a: 0.5 });
      const head = El(bx, by - 4, 13, 14, 20); P.wash(head, '#b8a090', { a: 0.5, amp: 0.8 }); P.wash(El(bx - 1, by - 10, 13, 9, 16), '#4a3a3a', { a: 0.6, amp: 0.8 });
      P.base(R(bx - 7, 84, 14, 9), '#dfe6f4', 0.3); P.wash(El(bx, 80, 16, 10, 16), '#cfe0ff', { a: 0.35, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    }
    // 테이블 윗면: 나뭇결
    const TY = 106;
    for (let k = 0; k < 7; k++) line([[4, TY + 12 + k * 18 + (k % 2) * 4], [354, TY + 16 + k * 18]], { c: '#5a3a22', w: 0.8, a: 0.22, gap: 0.3, wob: 1.2 });
    P.wash(R(4, TY - 2, 350, 6), '#6a4628', { a: 0.4, amp: 1, edge: 0.2 });

    // ── 왼쪽: 대나무 찜기의 만두 여섯 (손도 안 댐), 김, 간장 종지, 받침 위 젓가락 ──
    const SX = 78, SY = 162;
    P.wash(El(SX + 8, SY + 30, 64, 10, 24), '#3a2414', { a: 0.2, amp: 1.5, edge: 0 });   // 찜기 그림자
    const rim = El(SX, SY + 12, 60, 20, 30); fill(rim, '#c8a060', { a: 0.9 }); line(rim, { w: 1, closed: true });
    fill(R(SX - 60, SY + 12, 120, 16), '#b8884a', { a: 0.9 }); line([[SX - 60, SY + 12], [SX - 60, SY + 28]], { w: 1 }); line([[SX + 60, SY + 12], [SX + 60, SY + 28]], { w: 1 });
    const inner = El(SX, SY + 6, 54, 16, 30); fill(inner, '#e8d8a8', { a: 0.9 }); line(inner, { w: 0.9, closed: true, a: 0.7 });
    for (let k = -2; k <= 2; k++) line([[SX + k * 20 - 8, SY - 6], [SX + k * 20 + 8, SY + 18]], { c: '#8a6a3a', w: 0.7, a: 0.45 });   // 채반 살
    const DUMP = [[-30, 4], [-10, 0], [10, 0], [30, 4], [-20, 12], [0, 10], [20, 12]];
    for (const [dx, dy] of DUMP) {
      const d = smooth([[SX + dx - 12, SY + dy + 4], [SX + dx - 10, SY + dy - 4], [SX + dx - 3, SY + dy - 9], [SX + dx + 4, SY + dy - 9], [SX + dx + 11, SY + dy - 4], [SX + dx + 12, SY + dy + 4], [SX + dx, SY + dy + 7]], true, 4);
      P.base(d, '#fdf9ee', 0.5); P.wash(d, '#f0e0bc', { a: 0.55, amp: 0.6, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(SX + dx - 12, SY + dy - 9, SX + dx + 12, SY + dy + 7); g.addColorStop(0, '#fff6e0'); g.addColorStop(0.5, '#efd9ae'); g.addColorStop(1, '#c49a62'); return g; } }); line(d, { w: 0.9, closed: true });
      line(smooth([[SX + dx - 7, SY + dy - 5], [SX + dx - 2, SY + dy - 8], [SX + dx + 3, SY + dy - 5], [SX + dx + 8, SY + dy - 7]], false, 3), { w: 0.7, a: 0.7 });   // 주름
    }
    { // 간장 종지와 받침 위의 젓가락 (가지런히 = 안 먹었다)
      const jx = 158, jy = 176; const dish = El(jx, jy, 13, 7, 20); fill(dish, '#f0ece0', { a: 0.9 }); line(dish, { w: 0.9, closed: true }); fill(El(jx, jy, 9, 4, 16), '#3a2418', { a: 0.95 });
      const rx = 170, ry = 196; fill(R(rx - 6, ry - 2, 12, 5), '#d8c8a8', { a: 0.9 }); line(R(rx - 6, ry - 2, 12, 5), { w: 0.8, closed: true });
      for (const o of [0, 4]) { fill([[rx - 60, ry - 5 + o], [rx + 44, ry - 7 + o], [rx + 44, ry - 5 + o], [rx - 60, ry - 2 + o]], '#b8b8c4', { a: 0.9 }); line([[rx - 60, ry - 5 + o], [rx + 44, ry - 7 + o]], { w: 0.8 }); line([[rx - 60, ry - 2 + o], [rx + 44, ry - 5 + o]], { w: 0.8 }); }
    }

    // ── 오른쪽: 폰을 든 오른손 (1인칭). 폰은 화면 높이의 3분의 2 ──
    const px = 214, py = 42, pw = 108, ph = 190;
    const PH = [[px - 3, py + 10], [px + 7, py - 2], [px + pw - 7, py - 2], [px + pw + 3, py + 10], [px + pw + 3, py + ph - 10], [px + pw - 7, py + ph + 2], [px + 7, py + ph + 2], [px - 3, py + ph - 10]];
    P.wash(smooth(PH.map(([x, y]) => [x + 5, y + 7]), true, 3), '#2a1a10', { a: 0.35, amp: 1.5, edge: 0 });
    fill(smooth(PH, true, 3), '#1c1a26', { a: 0.97 }); line(smooth(PH, true, 3), { w: 1.2, closed: true });
    const sx = px + 5, sy = py + 6, sw = pw - 10, sh = ph - 12;
    P.base(R(sx, sy, sw, sh), '#fbfbfd', 0.3);
    // 상태바, 뉴스 앱 머리
    P.text('12:41', sx + 5, sy + 8, NOTO(700, 6), '#2a2436', { mode: 'source-over', a: 0.9 }); P.base(R(sx + sw - 16, sy + 3, 11, 5), '#2a2436', 0.1);
    P.base(R(sx, sy + 12, sw, 10), '#f2f2f6', 0.2); P.text('뉴스', sx + 5, sy + 20, NOTO(700, 6.5), '#2a2436', { mode: 'source-over', a: 0.9 }); P.base(R(sx + 26, sy + 15, 36, 4), '#c8c8d4', 0.2);
    // 사진: 반으로 가른 만두 단면. 속은 갈색, 가운데 파란 것 위에 모자이크
    const ix = sx + 4, iy = sy + 26, iw = sw - 8, ih = 66;
    P.base(R(ix, iy, iw, ih), '#e8dcc4', 0.3); P.wash(R(ix, iy, iw, ih), '#cdbfa0', { a: 0.5, amp: 0.8, gran: 0.08 });
    P.wash(R(ix, iy + ih - 18, iw, 18), '#8a6a44', { a: 0.5, amp: 0.8, edge: 0 });   // 접시 그림자 쪽
    const half = smooth([[ix + 10, iy + 40], [ix + 14, iy + 20], [ix + 30, iy + 10], [ix + 56, iy + 10], [ix + 74, iy + 20], [ix + 80, iy + 40], [ix + 46, iy + 48]], true, 4);
    P.base(half, '#fdf8ee', 0.4); P.wash(half, '#e8dcc4', { a: 0.4, amp: 0.6, edge: 0.3 }); line(half, { w: 0.9, closed: true });
    const meat = smooth([[ix + 18, iy + 38], [ix + 22, iy + 24], [ix + 36, iy + 17], [ix + 56, iy + 17], [ix + 68, iy + 26], [ix + 70, iy + 38], [ix + 46, iy + 44]], true, 4);
    fill(meat, '#8a5a38', { a: 0.95 }); line(meat, { w: 0.8, closed: true, a: 0.6 });
    for (let k = 0; k < 9; k++) { const a = P.rand(0, 6.28), r = P.rand(4, 16); P.dab(ix + 44 + Math.cos(a) * r, iy + 31 + Math.sin(a) * r * 0.6, 2, 1.5, k % 3 ? '#3a7a3a' : '#e8c89a', 0.7); }
    { // 이물질: 파란 것. 그 위에 모자이크 격자 (무엇인지 모르게)
      const mx = ix + 36, my = iy + 24, mw = 20, mh = 14;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) P.base(R(mx + c * 4, my + r * 3.5, 4, 3.5), ['#3a5ab8', '#6a80c8', '#2a3a8a', '#9aa8d8', '#4a66b8', '#8a7ab0'][(r * 5 + c * 3) % 6], 0.1);
      line(R(mx - 1, my - 1, mw + 2, mh + 2), { w: 1.4, closed: true, c: '#d8282c', gap: 0, a: 0.9 });
    }
    // 제목: 흐린 띠 둘 (회사 이름 자리) + 읽히는 낱말 하나
    P.base(R(sx + 4, iy + ih + 6, sw - 8, 7), '#9a9aa8', 0.2); P.wash(R(sx + 4, iy + ih + 6, sw - 8, 7), '#7a7a8a', { a: 0.35, amp: 0.6, edge: 0 });
    P.text('냉동만두 이물질', sx + 4, iy + ih + 24, NOTO(700, 8.5), '#1a1a2c', { mode: 'source-over', a: 1 });
    P.base(R(sx + 4, iy + ih + 28, 50, 5), '#b8b8c4', 0.2);
    // 공유 수 (frame이 숫자를 올린다), 댓글 한 줄
    const CY = iy + ih + 46;
    P.text('공유', sx + 4, CY, NOTO(500, 6.5), '#5a5a6a', { mode: 'source-over', a: 0.9 });
    line([[sx + 2, CY + 6], [sx + sw - 2, CY + 6]], { w: 0.6, a: 0.35, c: '#9a9aa8' });
    P.text('오늘 점심은 딴 거', sx + 4, CY + 18, GAEGU(700, 9), '#2a2436', { mode: 'source-over', a: 0.95 });
    P.text('냉동실 거 다 버림', sx + 4, CY + 30, GAEGU(700, 9), '#2a2436', { mode: 'source-over', a: 0.9 });
    // 유리의 비낀 빛
    P.wash([[sx + 60, sy], [sx + 72, sy], [sx + 20, sy + sh], [sx + 8, sy + sh]], '#ffffff', { a: 0.1, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
    // 오른손: 엄지가 화면 가장자리에, 손가락 넷이 폰 뒤에서 왼쪽 옆으로 보인다
    const SK = '#f2c6a2', SKD = '#d49878';
    const palm = smooth([[px + pw - 10, py + ph - 16], [px + pw + 2, py + ph - 30], [px + pw + 30, py + ph - 40], [px + pw + 40, py + ph - 10], [px + pw + 36, H + 4], [px + pw - 20, H + 4], [px + pw - 26, py + ph - 2]], true, 4);
    P.base(palm, SK, 0.5); P.wash(palm, SKD, { a: 0.3, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(px + pw, py + ph - 30, px + pw + 40, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(palm, { w: 1, closed: true });
    const thumb = smooth([[px + pw - 6, py + ph - 20], [px + pw - 18, py + ph - 48], [px + pw - 22, py + ph - 64], [px + pw - 14, py + ph - 70], [px + pw - 4, py + ph - 56], [px + pw + 2, py + ph - 30]], true, 4);
    P.base(thumb, SK, 0.5); P.wash(thumb, SKD, { a: 0.25, amp: 0.6, edge: 0.3 }); line(thumb, { w: 1, closed: true }); line(smooth([[px + pw - 12, py + ph - 66], [px + pw - 8, py + ph - 64]], false, 2), { w: 0.7, a: 0.6 });   // 손톱
    for (let k = 0; k < 4; k++) { // 왼쪽 옆으로 보이는 손가락 끝
      const fy = py + 70 + k * 26, f = smooth([[px + 2, fy], [px - 10, fy - 2], [px - 14, fy + 7], [px - 8, fy + 15], [px + 2, fy + 14]], true, 3);
      P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line([[px - 11, fy + 3], [px - 9, fy + 9]], { w: 0.6, a: 0.5 });
    }
    // 소매 (주황 후드)
    const cuff = smooth([[px + pw - 24, H + 2], [px + pw - 16, py + ph + 6], [px + pw + 40, py + ph - 6], [px + pw + 48, H + 2]], true, 3);
    fill(cuff, '#e88a3a', { a: 0.95 }); line(cuff, { w: 1, closed: true });

    const steamAt = [[SX - 26, SY - 10], [SX + 4, SY - 12], [SX + 30, SY - 8]];
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 김: 식어 간다 (아무도 안 먹는다)
      fg.strokeStyle = 'rgba(255,255,255,0.7)'; fg.lineWidth = 1.3; fg.lineCap = 'round';
      steamAt.forEach(([x0, y0], i) => { const u = ((t * 0.35 + i * 0.3) % 1); fg.globalAlpha = 0.55 * (1 - u); fg.beginPath(); for (let k = 0; k <= 7; k++) { const yy = y0 - u * 34 - k * 3, xx = x0 + Math.sin((yy + t * 16) / 7 + i) * 3.5; if (k === 0) fg.moveTo(xx, yy); else fg.lineTo(xx, yy); } fg.stroke(); });
      fg.globalAlpha = 1;
      // 공유 수가 올라간다
      { const n = 128412 + Math.floor(t * 137); fg.font = NOTO(700, 7.5); fg.fillStyle = '#d8282c'; fg.textAlign = 'left'; fg.fillText(n.toLocaleString('ko-KR'), sx + 22, CY); }
      // 사진 테두리 깜빡 (빨간 네모)
      if (Math.floor(t * 1.4) & 1) { fg.globalAlpha = 0.5; fg.strokeStyle = '#ff5a5a'; fg.lineWidth = 1.5; fg.strokeRect(ix + 35, iy + 23, 22, 16); fg.globalAlpha = 1; }
      // 새 댓글이 올라오는 표시 (점 셋)
      { const k = Math.floor(t * 3) % 4; fg.fillStyle = '#9a9aa8'; for (let i = 0; i < 3; i++) { fg.globalAlpha = i < k ? 0.9 : 0.25; fg.beginPath(); fg.arc(sx + 8 + i * 5, CY + 40, 1.4, 0, 6.28); fg.fill(); } fg.globalAlpha = 1; }
      // 엄지가 가끔 화면을 쓸어올린다
      { const d = Math.max(0, Math.sin(t * 1.1)) * 3; fg.globalAlpha = 0.16; fg.fillStyle = '#ffffff'; fg.fillRect(px + pw - 20, py + ph - 70 - d, 14, 3); fg.globalAlpha = 1; }
      // 뒤 손님 폰 빛이 숨 쉰다
      { const a = 0.12 + 0.08 * Math.sin(t * 2.2); fg.globalAlpha = a; fg.fillStyle = '#cfe0ff'; fg.beginPath(); fg.ellipse(130, 78, 18, 12, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 창빛의 먼지
      for (let i = 0; i < 6; i++) { const u = (t * 0.05 + i * 0.17) % 1; fg.globalAlpha = 0.25 + 0.25 * Math.sin(t + i); fg.fillStyle = '#ffffff'; fg.fillRect(220 + i * 20 + Math.sin(t * 0.7 + i) * 4, 20 + u * 70, 1.2, 1.2); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.dumplingPhoto = { w: 358, h: 240, setup: dumplingPhoto };
})(typeof globalThis !== 'undefined' ? globalThis : this);
