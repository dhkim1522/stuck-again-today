// 이벤트 한 컷: 오디션 투표 조작 의혹 (전용 그림, audition-rigging). 수채화 펜 담채판, 358×240.
//   voteBoard: 거실 TV의 오디션 최종 순위 발표 화면. 무대 위 다섯 실루엣에 조명이 꽂히고, 순위판의 득표수가 줄줄이 적혔다(이름 자리는 흐린 띠).
//   앞의 폰에는 "득표수 전부 7의 배수인 거 눈치챈 사람?" 글과 ÷7 계산 — 모두 나누어떨어진다.
// 읽혀야 하는 것: ① TV 순위판의 득표수 ② 폰의 ÷7 = 정수 ③ 무대 위 실루엣과 조명.
// 구도 (ART_RULES.md "틀 안의 틀"): TV가 화면 위쪽 3분의 2, 폰이 오른쪽 아래. 가장 밝은 곳은 순위판 숫자. 소문·시인·해명 세 단계에 같은 그림. 방송사·그룹 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function voteBoard(canvases, dpr) {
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

    // ── 불 끈 거실: TV 빛만 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e1a2e'); g.addColorStop(0.7, '#2a2438'); g.addColorStop(1, '#3a2e30'); return g; } });
    // TV (벽걸이)
    const TX = 22, TY = 14, TW = 314, TH = 170;
    P.wash(R(TX - 20, TY - 10, TW + 40, TH + 30), '#8a6ad8', { a: 0.18, mode: 'screen', amp: 3, edge: 0, gran: 0 });   // TV 빛이 벽에
    fill(R(TX - 4, TY - 4, TW + 8, TH + 8), '#141220', { a: 0.97 }); line(R(TX - 4, TY - 4, TW + 8, TH + 8), { w: 1.2, closed: true, c: '#0a0a12' });
    // 화면: 어두운 무대, 보라·분홍 조명
    P.base(R(TX, TY, TW, TH), '#1a1030', 0.2);
    P.wash(R(TX, TY, TW, TH), '#2a1a50', { a: 0.6, amp: 0.5, gran: 0.03, grad: (t) => { const g = t.createLinearGradient(0, TY, 0, TY + TH); g.addColorStop(0, '#120a28'); g.addColorStop(0.7, '#3a2060'); g.addColorStop(1, '#1a1030'); return g; } });
    // 객석 응원봉 (아래쪽 점)
    for (let k = 0; k < 60; k++) P.base(R(TX + 6 + (k * 37) % (TW - 12), TY + TH - 22 + (k * 13) % 18, 1.6, 1.6), ['#ff7ab8', '#7ab8ff', '#ffd27a'][k % 3], 0.05);
    // 무대 바닥
    fill([[TX + 40, TY + TH - 26], [TX + TW - 40, TY + TH - 26], [TX + TW - 10, TY + TH - 10], [TX + 10, TY + TH - 10]], '#3a2a6a', { a: 0.9 });
    // 조명 다섯 줄기와 실루엣 다섯 (가운데가 1위, 더 크다)
    const SP = [[TX + 157, 1.15], [TX + 100, 1], [TX + 214, 1], [TX + 50, 0.9], [TX + 264, 0.9]];
    SP.forEach(([x, s], i) => { P.wash([[x - 4, TY], [x + 4, TY], [x + 26 * s, TY + TH - 26], [x - 26 * s, TY + TH - 26]], ['#ffe0a0', '#ff9ad0', '#9ad0ff', '#c8a0ff', '#a0ffd8'][i], { a: 0.22, mode: 'screen', amp: 1, edge: 0, gran: 0 }); });
    SP.forEach(([x, s]) => { const by = TY + TH - 26; const body = smooth([[x - 10 * s, by], [x - 10 * s, by - 30 * s], [x - 5 * s, by - 40 * s], [x + 5 * s, by - 40 * s], [x + 10 * s, by - 30 * s], [x + 10 * s, by]], false, 3); fill(body, '#0c0818', { a: 0.97 }); fill(El(x, by - 48 * s, 7 * s, 8 * s, 14), '#0c0818', { a: 0.97 }); P.wash(El(x, by - 48 * s, 8 * s, 9 * s, 14), '#ffffff', { a: 0.15, mode: 'screen', amp: 0.5, edge: 0, gran: 0 }); });
    // 색종이
    for (let k = 0; k < 40; k++) P.dab(TX + 10 + (k * 53) % (TW - 20), TY + 10 + (k * 29) % 100, 1.8, 1, ['#ffd27a', '#ff7ab8', '#7ab8ff', '#ffffff'][k % 4], 0.8);
    // 순위판 (오른쪽 위): 반투명 판에 5줄
    const BX = TX + 170, BY = TY + 14, BW = 132, BH = 92;
    P.base(R(BX, BY, BW, BH), '#0e0a1e', 0.3); P.wash(R(BX, BY, BW, BH), '#1a1434', { a: 0.5, amp: 0.4, gran: 0.02 }); line(R(BX, BY, BW, BH), { w: 0.8, closed: true, c: '#a090d8', a: 0.7 });
    P.text('최종 순위', BX + 6, BY + 11, NOTO(700, 7), '#ffd27a', { mode: 'source-over', a: 1 }); P.text('문자 투표', BX + BW - 6, BY + 11, NOTO(500, 5.5), '#c8c0e0', { mode: 'source-over', a: 0.9, align: 'right' });
    line([[BX + 4, BY + 15], [BX + BW - 4, BY + 15]], { w: 0.6, c: '#a090d8', a: 0.6 });
    const VOTES = ['175,490', '161,042', '148,015', '133,336', '120,071'];
    VOTES.forEach((v, i) => { const y = BY + 28 + i * 15; P.text((i + 1) + '위', BX + 6, y, NOTO(700, 7), i === 0 ? '#ffd27a' : '#ffffff', { mode: 'source-over', a: 1 }); P.base(R(BX + 26, y - 6, 34, 5), '#8a80a8', 0.1); P.wash(R(BX + 27, y - 5, 32, 3), '#5a5078', { a: 0.5, amp: 0.3, edge: 0 }); P.text(v, BX + BW - 6, y, NOTO(700, 8), '#ffffff', { mode: 'source-over', a: 1, align: 'right' }); });
    // 자막 띠
    fill(R(TX, TY + TH - 10, TW, 10), '#e82a6a', { a: 0.95 }); P.text('LIVE  최종 발표', TX + 6, TY + TH - 2.5, NOTO(700, 6.5), '#ffffff', { mode: 'source-over', a: 1 });
    P.wash([[TX + 60, TY], [TX + 90, TY], [TX + 20, TY + TH], [TX, TY + TH]], '#ffffff', { a: 0.06, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });   // 화면 반사
    // TV 아래 장식장 선
    fill(R(TX - 10, TY + TH + 8, TW + 20, 5), '#4a3a30', { a: 0.9 }); line([[TX - 10, TY + TH + 8], [TX + TW + 10, TY + TH + 8]], { w: 0.9 });

    // ── 오른쪽 아래: 주인공의 폰 (오른손), 커뮤니티 글과 ÷7 계산 ──
    const px = 232, py = 118, pw = 100, ph = 150;
    const PH = [[px - 3, py + 10], [px + 7, py - 2], [px + pw - 7, py - 2], [px + pw + 3, py + 10], [px + pw + 3, py + ph], [px - 3, py + ph]];
    P.wash(smooth(PH.map(([x, y]) => [x + 5, y + 6]), true, 3), '#0a0612', { a: 0.5, amp: 1.5, edge: 0 });
    fill(smooth(PH, true, 3), '#1c1a26', { a: 0.97 }); line(smooth(PH, true, 3), { w: 1.2, closed: true });
    const sx = px + 5, sy = py + 6, sw = pw - 10, sh = ph - 6;
    P.base(R(sx, sy, sw, sh), '#fbfbfd', 0.3);
    P.wash(R(sx - 10, sy - 10, sw + 20, 60), '#ffffff', { a: 0.1, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.text('21:58', sx + 4, sy + 8, NOTO(700, 5.5), '#2a2436', { mode: 'source-over', a: 0.9 });
    P.base(R(sx, sy + 12, sw, 9), '#f2f2f6', 0.2); P.text('자유게시판', sx + 4, sy + 19, NOTO(700, 6), '#2a2436', { mode: 'source-over', a: 0.9 });
    P.text('득표수 전부 7의 배수인 거', sx + 4, sy + 32, NOTO(700, 6.2), '#1a1a2c', { mode: 'source-over', a: 1 });
    P.text('눈치챈 사람?', sx + 4, sy + 41, NOTO(700, 6.2), '#1a1a2c', { mode: 'source-over', a: 1 });
    line([[sx + 2, sy + 46], [sx + sw - 2, sy + 46]], { w: 0.5, a: 0.3, c: '#9a9aa8' });
    const DIV = [['175,490 ÷ 7', '= 25,070'], ['161,042 ÷ 7', '= 23,006'], ['148,015 ÷ 7', '= 21,145'], ['133,336 ÷ 7', '= 19,048'], ['120,071 ÷ 7', '= 17,153']];
    DIV.forEach(([a, b], i) => { const y = sy + 57 + i * 11; P.text(a, sx + 4, y, NOTO(500, 5.8), '#3a3a4a', { mode: 'source-over', a: 0.95 }); P.text(b, sx + sw - 4, y, NOTO(700, 5.8), '#c8242c', { mode: 'source-over', a: 1, align: 'right' }); });
    P.base(R(sx + 2, sy + 114, sw - 4, 12), '#fff0f0', 0.1); line(R(sx + 2, sy + 114, sw - 4, 12), { w: 0.7, closed: true, c: '#c8242c', a: 0.6 });
    P.text('우연일 확률 0.006%', sx + sw / 2, sy + 122.5, NOTO(700, 6), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('댓글 3,201', sx + 4, sy + 136, NOTO(500, 5.2), '#6a6a7a', { mode: 'source-over', a: 0.9 });
    P.text('ㄷㄷ 수학과 특채 가자', sx + 4, sy + 144, GAEGU(700, 7.5), '#2a2436', { mode: 'source-over', a: 0.95 });
    // 폰을 쥔 손 (아래 왼쪽 모서리): 엄지와 옆으로 보이는 손가락
    { const SK = '#e8bc9a', SKD = '#c89070';
      const palm = smooth([[px - 6, py + ph - 40], [px - 26, py + ph - 30], [px - 34, H + 4], [px + 20, H + 4], [px + 20, py + ph - 10]], true, 3);
      P.base(palm, SK, 0.5); P.wash(palm, SKD, { a: 0.3, amp: 0.8 }); line(palm, { w: 1, closed: true });
      const thumb = smooth([[px + 4, py + ph - 36], [px - 2, py + ph - 60], [px + 2, py + ph - 74], [px + 12, py + ph - 72], [px + 16, py + ph - 56], [px + 16, py + ph - 36]], true, 3);
      P.base(thumb, SK, 0.5); P.wash(thumb, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(thumb, { w: 1, closed: true }); line([[px + 4, py + ph - 72], [px + 10, py + ph - 73]], { w: 0.7, a: 0.6 });
      for (let k = 0; k < 3; k++) { const fy = py + 40 + k * 24, f = smooth([[px + pw - 2, fy], [px + pw + 8, fy - 2], [px + pw + 12, fy + 7], [px + pw + 6, fy + 14], [px + pw - 2, fy + 13]], true, 3); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); } }
    // 소파 팔걸이와 리모컨 (왼쪽 아래)
    fill(smooth([[4, 206], [60, 198], [140, 202], [200, 210], [200, H + 4], [4, H + 4]], true, 4), '#5a4a48', { a: 0.9 }); line(smooth([[4, 206], [60, 198], [140, 202], [200, 210]], false, 4), { w: 0.9 });
    fill(R(60, 212, 48, 12), '#2a2a34', { a: 0.95 }); line(R(60, 212, 48, 12), { w: 0.8, closed: true }); for (let k = 0; k < 6; k++) fill(El(66 + k * 7, 218, 1.6, 1.6, 8), k === 0 ? '#e83a3a' : '#8a8a94', { a: 0.95 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 조명 줄기가 흔들리고 색이 돈다
      SP.forEach(([x, s], i) => { const d = Math.sin(t * 1.3 + i) * 6; fg.globalAlpha = 0.1 + 0.06 * Math.sin(t * 2 + i); fg.fillStyle = ['#ffe0a0', '#ff9ad0', '#9ad0ff', '#c8a0ff', '#a0ffd8'][i]; fg.beginPath(); fg.moveTo(x - 3, TY); fg.lineTo(x + 3, TY); fg.lineTo(x + 26 * s + d, TY + TH - 26); fg.lineTo(x - 26 * s + d, TY + TH - 26); fg.fill(); });
      fg.globalAlpha = 1;
      // 1위 실루엣 머리 위 왕관 반짝
      { const k = Math.floor(t * 3) % 3; fg.globalAlpha = 0.9; fg.fillStyle = '#ffe080'; fg.fillRect(TX + 150 + k * 5, TY + TH - 26 - 62, 2, 2); fg.globalAlpha = 1; }
      // 색종이가 떨어진다
      fg.globalAlpha = 0.9;
      for (let i = 0; i < 18; i++) { const u = ((t * 0.12 + i * 0.055) % 1); const x = TX + 8 + (i * 61) % (TW - 16) + Math.sin(t * 1.5 + i) * 5, y = TY + u * (TH - 12); fg.fillStyle = ['#ffd27a', '#ff7ab8', '#7ab8ff', '#ffffff'][i % 4]; fg.fillRect(x, y, 2.4, 1.4); }
      fg.globalAlpha = 1;
      // 응원봉 물결
      for (let k = 0; k < 20; k++) { const a = 0.4 + 0.5 * Math.sin(t * 2 + k * 0.6); fg.globalAlpha = Math.max(0, a); fg.fillStyle = ['#ff7ab8', '#7ab8ff', '#ffd27a'][k % 3]; fg.fillRect(TX + 10 + k * 15, TY + TH - 18 + Math.sin(t * 2 + k * 0.6) * 2, 1.8, 1.8); }
      fg.globalAlpha = 1;
      // 순위판의 득표수 마지막 자리가 돌아간다 (집계 중인 척) — 1위만
      { const n = 175490 + (Math.floor(t * 7) % 3) * 7; fg.globalAlpha = 0.95; fg.fillStyle = '#1a1434'; fg.fillRect(BX + BW - 44, BY + 20, 40, 10); fg.fillStyle = '#ffffff'; fg.font = NOTO(700, 8); fg.textAlign = 'right'; fg.fillText(n.toLocaleString('ko-KR'), BX + BW - 6, BY + 28); fg.globalAlpha = 1; }
      // 폰 글의 "= " 결과가 하나씩 빨갛게 강조 (내려가며)
      { const i = Math.floor(t * 1.5) % 5; fg.globalAlpha = 0.18; fg.fillStyle = '#ff4a4a'; fg.fillRect(sx + 2, sy + 50 + i * 11, sw - 4, 10); fg.globalAlpha = 1; }
      // 엄지가 스크롤
      { const d = Math.sin(t * 1.2) * 4; fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; fg.fillRect(px + 2, py + ph - 70 + d, 14, 4); fg.globalAlpha = 1; }
      // LIVE 점
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(TX + 3, TY + TH - 5, 1.6, 0, 6.28); fg.fill(); }
      // TV 빛이 방에 어른거린다
      { fg.globalAlpha = 0.04 + 0.03 * Math.sin(t * 3.1); fg.fillStyle = '#c8a0ff'; fg.fillRect(0, TY + TH, W, H - TY - TH); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.voteBoard = { w: 358, h: 240, setup: voteBoard };
})(typeof globalThis !== 'undefined' ? globalThis : this);
