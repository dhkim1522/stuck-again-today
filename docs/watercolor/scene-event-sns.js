// 이벤트 한 컷: 새벽 SNS 막말 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   dawnPost    발표: 새벽 4시, 어두운 침실. 비단 잠옷 소매에 금시계를 찬 회장님의 손이 폰을 들고 있고, 화면에는 방금 올린 글 "요즘 직원들은 너무 편하다". 반응 수가 미친 듯 는다.
//   deletedPost 해명: 아침, 폰 화면. 그 자리에는 "삭제된 게시물입니다"만 남았는데, 바로 아래 답글마다 그 글의 캡처가 붙어 돌아다닌다. "캡처는 영원하다."
// 읽혀야 하는 것: ① 새벽의 폰과 글 한 줄 ② 지워진 자리와 그 아래 끝없이 복사되는 캡처.
// 구도 (ART_RULES.md "틀 안의 틀"): 둘 다 폰 화면이 그림의 절반 이상. 가장 밝은 곳은 폰.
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
  // 글 카드: 둥근 얼굴, 이름과 인증 표시, 본문
  function post(P, x, y, w, body, o) {
    o = o || {};
    P.base(R(x, y, w, o.h || 52), o.bg || '#ffffff', 0.3);
    P.base(El(x + 14, y + 14, 9, 9, 16), '#2a2a44', 0.2); P.base(El(x + 14, y + 11, 4, 4, 10), '#f2c4a0', 0.2); P.base(El(x + 14, y + 20, 6, 4, 10), '#f2c4a0', 0.2);
    P.text('○○그룹 회장', x + 28, y + 12, NOTO(700, 8), '#1a1a2c', { mode: 'source-over', a: 0.98 });
    P.base(El(x + 28 + 52, y + 9.5, 4, 4, 10), '#3f8fe8', 0.2); P.text('✓', x + 28 + 52, y + 11.5, NOTO(700, 5), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.base(R(x + 28, y + 16, 44, 6), '#c8cad8', 0.3); P.text('· ' + (o.when || '04:12'), x + 75, y + 21, NOTO(500, 6.5), '#6a6a88', { mode: 'source-over', a: 0.9 });   // 계정 이름 자리는 흐린 띠
    body.forEach((s, i) => P.text(s, x + 10, y + 36 + i * 11, NOTO(o.bold ? 700 : 500, 8.5), '#1a1a2c', { mode: 'source-over', a: 0.98 }));
  }

  // ── 발표: 새벽의 폰 ──
  function dawnPost(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 491);
    // 새벽 침실: 거의 검은 남색. 오른쪽 위에 커튼 틈의 희미한 푸른빛
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.95, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(150, 120, 30, 150, 120, 260); g.addColorStop(0, '#2a2a58'); g.addColorStop(0.6, '#121430'); g.addColorStop(1, '#08081a'); return g; } });
    P.wash([[300, 6], [330, 6], [326, 160], [296, 160]], '#4a6aa8', { a: 0.25, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 커튼 틈
    // 머리맡 시계: 04:12 (숫자는 frame에서), 침대 머리판의 금장 선
    P.base(R(22, 40, 60, 26), '#0a0a16', 0.4); P.inkRect(22, 40, 60, 26, { c: '#2a2a44', w: 0.8 });
    line([[8, 100], [120, 96]], { c: '#8a7030', w: 1.2, gap: 0, a: 0.6 }); line([[8, 108], [120, 104]], { c: '#8a7030', w: 0.7, gap: 0, a: 0.4 });
    // 비단 이불 (보라빛 광택 주름)
    const quilt = smooth([[4, 150], [100, 140], [220, 150], [354, 142], [352, 232], [10, 234]], true, 6);
    P.wash(quilt, '#3a2a5a', { a: 0.6, amp: 2, gran: 0.06, blooms: 1 });
    for (const l of [[[20, 170], [90, 200], [150, 190]], [[200, 160], [240, 200], [300, 196]], [[320, 150], [340, 200]]]) line(smooth(l, false, 6), { c: '#6a4a90', w: 1.6, gap: 0, a: 0.5 });
    // ── 폰에서 번지는 빛 ──
    P.wash(El(150, 120, 110, 100, 30), '#b8d0ff', { a: 0.32, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    // ── 폰 (오른쪽 아래에서 든 손이 받친다) ──
    const px = 150, sy = 30, sw = 112, sh = 150, sx = px - sw / 2;
    const phone = smooth([[sx - 5, sy - 8], [sx + sw + 5, sy - 8], [sx + sw + 8, sy - 4], [sx + sw + 8, sy + sh + 4], [sx + sw + 5, sy + sh + 8], [sx - 5, sy + sh + 8], [sx - 8, sy + sh + 4], [sx - 8, sy - 4]], true, 3);
    P.base(phone, '#1c1e34', 0.5);
    P.base(R(sx, sy, sw, sh), '#eef0f6', 0.3);
    P.base(R(sx, sy, sw, 16), '#ffffff', 0.2); P.text('글쓰기', sx + sw / 2, sy + 11, NOTO(700, 8), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    P.base(R(sx + sw - 30, sy + 3, 26, 10), '#3f8fe8', 0.2); P.text('게시됨', sx + sw - 17, sy + 10.5, NOTO(700, 6), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    post(P, sx + 4, sy + 22, sw - 8, ['요즘 직원들은', '너무 편하다.', '우리 땐 안 그랬다.'], { h: 74, bold: true });
    // 반응 줄 (숫자는 frame에서)
    P.text('♡', sx + 12, sy + 112, NOTO(700, 9), '#d8282c', { mode: 'source-over', a: 0.95 });
    P.text('↻', sx + 50, sy + 112, NOTO(700, 9), '#2a9a6a', { mode: 'source-over', a: 0.95 });
    P.text('💬', sx + 86, sy + 112, NOTO(700, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.95 });
    // 알림이 쌓인다 (아래): 빨간 테두리 알림 둘
    for (let i = 0; i < 2; i++) { const y = sy + 122 + i * 13; P.base(R(sx + 4, y, sw - 8, 11), '#fff0f0', 0.2); P.ink(R(sx + 4, y, sw - 8, 11), { c: '#e04040', w: 0.6, closed: true, a: 0.6 }); P.text(i ? '기자 12명이 글을 인용했습니다' : '노조 계정이 답글을 남겼습니다', sx + 8, y + 8, NOTO(500, 6), '#8a2a2a', { mode: 'source-over', a: 0.95 }); }
    P.wash([[sx + 8, sy], [sx + 18, sy], [sx - 2, sy + sh], [sx - 12, sy + sh]], '#ffffff', { a: 0.18, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.ink(phone, { c: '#05061a', w: 1.5, closed: true }); P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 0.8 });
    // ── 회장님의 손: 비단 잠옷 소매, 금시계, 두툼한 손가락 ──
    const hx = sx + sw + 6, hy = sy + 100;
    P.ink(smooth([[hx + 30, hy + 60], [hx + 90, hy + 100], [hx + 150, hy + 130]], false, 5), { c: '#4a2a5a', w: 54, gap: 0, a: 1, wob: 0.3 });   // 소매
    P.ink(smooth([[hx + 30, hy + 60], [hx + 90, hy + 100], [hx + 150, hy + 130]], false, 5), { c: '#7a4a90', w: 20, gap: 0, a: 0.5 });
    line(smooth([[hx + 46, hy + 34], [hx + 104, hy + 76], [hx + 160, hy + 108]], false, 4), { w: 1 }); line(smooth([[hx + 10, hy + 84], [hx + 72, hy + 124], [hx + 130, hy + 154]], false, 4), { w: 1 });
    // 금시계
    P.ink(smooth([[hx + 28, hy + 38], [hx + 40, hy + 56], [hx + 32, hy + 84]], false, 5), { c: '#d8a830', w: 7, gap: 0, a: 1 }); P.base(El(hx + 40, hy + 58, 8, 9, 14), '#f2d060', 0.3); P.ink(El(hx + 40, hy + 58, 8, 9, 14), { c: '#8a6010', w: 0.9, closed: true }); P.base(El(hx + 40, hy + 58, 5, 6, 12), '#1a1a2c', 0.2);
    // 손: 엄지가 화면 위에, 나머지는 폰 뒤
    const palm = smooth([[hx - 4, hy + 20], [hx + 20, hy + 10], [hx + 36, hy + 28], [hx + 36, hy + 64], [hx + 10, hy + 72], [hx - 8, hy + 56]], true, 4);
    P.base(palm, '#f0c8a8', 0.4); P.wash(smooth([[hx + 20, hy + 10], [hx + 36, hy + 28], [hx + 36, hy + 64], [hx + 22, hy + 60], [hx + 26, hy + 30]], true, 3), '#d09070', { a: 0.4, amp: 0.4 }); line(palm, { w: 1, closed: true });
    const thumb = smooth([[hx - 4, hy + 24], [hx - 24, hy + 8], [hx - 40, hy - 6], [hx - 34, hy - 16], [hx - 20, hy - 10], [hx - 2, hy + 8]], true, 4);
    P.base(thumb, '#f4ccaa', 0.3); line(thumb, { w: 1, closed: true });
    // 금반지
    P.ink([[hx - 14, hy + 2], [hx - 10, hy + 12]], { c: '#d8a830', w: 3.5, gap: 0, a: 1 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 머리맡 시계
      fg.textAlign = 'center'; fg.textBaseline = 'alphabetic'; fg.font = '700 15px "Noto Sans KR", sans-serif'; fg.fillStyle = '#ff5a3a'; fg.shadowColor = '#ff4a2a'; fg.shadowBlur = 6;
      fg.fillText(Math.floor(t / 6) % 2 ? '04:13' : '04:12', 52, 59); fg.shadowBlur = 0;
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#0a0a16'; fg.fillRect(49, 48, 3, 12); }
      // 반응 수가 미친 듯 는다
      fg.textAlign = 'left'; fg.font = NOTO(700, 7); fg.fillStyle = '#1a1a2c';
      const k = (t % 24) * 1;
      fg.fillText(won(1200 + Math.floor(k * 410)), sx + 21, sy + 112); fg.fillText(won(800 + Math.floor(k * 290)), sx + 59, sy + 112); fg.fillText(won(300 + Math.floor(k * 530)), sx + 97, sy + 112);
      // 화면 빛이 숨 쉰다, 알림 점
      fg.globalAlpha = 0.04 + 0.04 * Math.sin(t * 1.7); fg.fillStyle = '#b8d0ff'; fg.beginPath(); fg.ellipse(150, 120, 130, 110, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      if (Math.floor(t * 3) & 1) { fg.fillStyle = '#e04040'; fg.beginPath(); fg.arc(sx + sw - 6, sy + 126, 2.4, 0, 7); fg.fill(); }
    };
  }

  // ── 해명: 지워진 글과 캡처 ──
  function deletedPost(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 501);
    // 아침 사무실 책상: 밝은 회색, 커피
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#c8ccd8'); g.addColorStop(1, '#8a8ea4'); return g; } });
    fill(El(300, 196, 30, 12, 20), '#f6f4ee', { a: 0.9 }); fill(R(272, 160, 56, 36), '#f6f4ee', { a: 0.9 }); P.inkRect(272, 160, 56, 36, { w: 0.9 }); P.base(El(300, 160, 26, 6, 18), '#5a3a2a', 0.3); P.ink(El(300, 160, 28, 8, 18), { w: 0.8, closed: true }); P.ink(smooth([[328, 168], [340, 170], [338, 186], [328, 188]], false, 4), { c: INK, w: 2.4, gap: 0 });   // 머그컵
    // 폰 (가운데 크게, 살짝 기울임 없이)
    const sx = 86, sy = 10, sw = 150, sh = 222;
    P.wash(El(161, 120, 110, 120, 30), '#ffffff', { a: 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(sx - 6, sy - 6, sw + 12, sh + 12), '#1c1e34', 0.5);
    P.base(R(sx, sy, sw, sh), '#f4f6fa', 0.3);
    // 지워진 자리
    P.base(R(sx + 6, sy + 10, sw - 12, 34), '#e4e6ee', 0.3); P.ink(R(sx + 6, sy + 10, sw - 12, 34), { c: '#9a9ab4', w: 0.7, closed: true, a: 0.8, gap: 0.3 });
    P.text('이 게시물은 삭제되었습니다.', sx + sw / 2, sy + 25, NOTO(700, 8), '#6a6a88', { mode: 'source-over', a: 0.95, align: 'center' });
    P.base(R(sx + sw / 2 - 32, sy + 32, 36, 6), '#c8cad8', 0.35); P.text('· 삭제됨', sx + sw / 2 + 7, sy + 37, NOTO(500, 6.5), '#9a9ab4', { mode: 'source-over', a: 0.9 });
    // 사과문 한 줄 (회장 계정)
    P.base(R(sx + 6, sy + 50, sw - 12, 22), '#ffffff', 0.2); P.text('새벽 감성이었습니다. 사과드립니다.', sx + 12, sy + 64, NOTO(500, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.95 });
    // 답글: 저마다 캡처를 들고 있다 (세 장 보이고, 아래로 더)
    const shots = [[sx + 6, sy + 80, '물린개미', '캡처는 영원하다'], [sx + 6, sy + 134, '달빛노조', '지운다고 없던 일이 되나요'], [sx + 6, sy + 188, '잠만보', '저장 완료 ㅎㅎ']];
    shots.forEach(([x, y, n, s], i) => {
      P.base(R(x, y, sw - 12, 50), '#ffffff', 0.2);
      P.base(El(x + 9, y + 9, 5, 5, 10), ['#8ad0ff', '#ff8aa8', '#a0f0b0'][i], 0.2); P.text(n, x + 18, y + 8, NOTO(700, 6.5), '#3c4868', { mode: 'source-over', a: 0.95 }); P.text(s, x + 18, y + 18, NOTO(500, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.98 });
      // 캡처 그림: 작은 글 카드가 살짝 기울어 붙어 있다
      const cx = x + 18, cy = y + 22, cw = sw - 36, ch = 24;
      P.base([[cx, cy], [cx + cw, cy - 1], [cx + cw, cy + ch], [cx, cy + ch + 1]], '#fbfbfe', 0.2); P.ink([[cx, cy], [cx + cw, cy - 1], [cx + cw, cy + ch], [cx, cy + ch + 1], [cx, cy]], { c: '#9a9ab4', w: 0.7 });
      P.base(El(cx + 6, cy + 6, 3, 3, 8), '#2a2a44', 0.2); P.text('○○그룹 회장 ✓', cx + 11, cy + 8, NOTO(700, 5), '#1a1a2c', { mode: 'source-over', a: 0.95 });
      P.text('요즘 직원들은 너무 편하다.', cx + 4, cy + 18, NOTO(700, 6.5), '#1a1a2c', { mode: 'source-over', a: 0.98 });
    });
    P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 1 }); P.inkRect(sx - 6, sy - 6, sw + 12, sh + 12, { c: '#05061a', w: 1.2 });
    // 왼쪽: 폰을 든 주인공의 손 (주황 소매)
    P.ink(smooth([[sx - 40, 250], [sx - 30, 200], [sx - 20, 180]], false, 4), { c: '#ee8430', w: 40, gap: 0, a: 1, wob: 0.2 });
    const palm = smooth([[sx - 30, 170], [sx - 4, 160], [sx + 4, 176], [sx + 4, 212], [sx - 10, 228], [sx - 36, 218]], true, 4);
    P.base(palm, '#f6d2b0', 0.4); line(palm, { w: 1, closed: true });
    for (let k = 0; k < 3; k++) { const fy = 182 + k * 14; const f = smooth([[sx - 2, fy - 5], [sx + 16, fy - 4], [sx + 20, fy + 1], [sx + 16, fy + 6], [sx - 2, fy + 6]], true, 3); P.base(f, '#f2c8a4', 0.3); P.wash(f, '#d89a78', { a: 0.3, amp: 0.3 }); P.ink(f, { w: 0.8, closed: true }); }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 공유 수가 오른다 (사과문 아래 작은 글씨), 답글 수
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = NOTO(700, 6.5); fg.fillStyle = '#2a9a6a';
      fg.fillText('캡처 공유 ' + (12.4 + ((t * 0.9) % 20)).toFixed(1) + '만', sx + sw - 12, sy + 78);
      fg.fillStyle = '#6a6a88'; fg.textAlign = 'left'; fg.fillText('답글 ' + won(38000 + Math.floor((t % 30) * 210)), sx + 10, sy + 78);
      // 새 답글이 아래에서 올라오는 느낌: 캡처 하나가 스르르 떠오른다 (폰 아래쪽에 반투명)
      const u = (t % 3) / 3;
      fg.save(); fg.beginPath(); fg.rect(sx, sy, sw, sh); fg.clip();
      fg.globalAlpha = 0.5 * (1 - u); const yy = sy + sh - 12 - u * 30;
      fg.fillStyle = '#fbfbfe'; fg.fillRect(sx + 24, yy, sw - 36, 24); fg.strokeStyle = '#9a9ab4'; fg.lineWidth = 0.7; fg.strokeRect(sx + 24, yy, sw - 36, 24);
      fg.textAlign = 'left'; fg.font = NOTO(700, 6.5); fg.fillStyle = '#1a1a2c'; fg.fillText('요즘 직원들은 너무 편하다.', sx + 28, yy + 16);
      fg.restore(); fg.globalAlpha = 1;
      // 커피 김
      fg.strokeStyle = 'rgba(255,255,255,0.7)'; fg.lineWidth = 1.2; fg.beginPath();
      for (let k = 0; k < 2; k++) { const x = 292 + k * 14; fg.moveTo(x, 152); for (let y = 152; y > 120; y -= 4) fg.lineTo(x + Math.sin((y + t * 40) / 7 + k) * 3, y); }
      fg.stroke();
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.dawnPost = { w: 358, h: 240, setup: dawnPost };
  root.WCScenes.deletedPost = { w: 358, h: 240, setup: deletedPost };
})(typeof globalThis !== 'undefined' ? globalThis : this);
