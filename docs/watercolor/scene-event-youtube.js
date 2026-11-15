// 이벤트 한 컷: 유튜버 추천주 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   youtubePick 소문: 밤, 방송 화면. 헤드셋을 쓴 주식 유튜버가 치솟는 차트를 가리키며 소리친다. 자막 "무조건 간다!!", LIVE, 시청자 수가 는다. 아래로 채팅이 쏟아진다.
//   unsubscribe 후속: 같은 채널 화면. "미리 사 두고 팔았다"는 보도 뒤, 구독 취소 창에 손가락이 닿아 있고 구독자 수가 줄줄이 떨어진다. 댓글은 싸늘하다.
// 읽혀야 하는 것: ① 방송 속 유튜버의 과장된 얼굴과 "무조건 간다" ② 구독 취소 버튼을 누르는 손가락과 떨어지는 구독자 수.
// 구도 (ART_RULES.md "틀 안의 틀"): 화면 속 화면. 영상 틀이 화면의 3분의 2, 유튜버 머리는 40칸 넘게. 가장 밝은 곳은 영상.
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
  const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

  // ── 소문: 방송 화면 ──
  function youtubePick(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 471);
    // 밤의 방: 모니터 빛만 남은 보랏빛 어둠. 가장자리는 칠하지 않은 종이
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 100, 60, 179, 100, 260); g.addColorStop(0, '#3a3466'); g.addColorStop(1, '#120f28'); return g; } });
    // 영상 틀 (가장 밝은 곳)
    const vx = 22, vy = 14, vw = 314, vh = 176;
    P.wash(El(179, 100, 200, 120, 30), '#9a8aff', { a: 0.22, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(vx - 4, vy - 4, vw + 8, vh + 8), '#0a0a18', 0.5);
    // 영상 속 배경: 유튜버의 방 (네온 조명, 포스터)
    P.base(R(vx, vy, vw, vh), '#2a1e4a', 0.3);
    P.wash(R(vx, vy, vw, vh), '#4a2a7a', { a: 0.5, amp: 0.5, gran: 0.04, grad: (t) => { const g = t.createLinearGradient(vx, vy, vx + vw, vy + vh); g.addColorStop(0, '#5a2a8a'); g.addColorStop(1, '#1a1440'); return g; } });
    for (const [x, c] of [[vx + 180, '#ff4fb0'], [vx + 300, '#49e0ff']]) { P.wash(R(x, vy + 10, 5, 90), c, { a: 0.9, mode: 'screen', amp: 0.5, edge: 0, gran: 0 }); P.wash(El(x + 2, vy + 55, 22, 60, 20), c, { a: 0.18, mode: 'screen', amp: 2, edge: 0, gran: 0 }); }
    fill(R(vx + 232, vy + 14, 50, 60), '#f2c230', { a: 0.9 }); P.text('가즈아', vx + 257, vy + 48, NOTO(700, 11), '#d8403c', { a: 0.9, align: 'center' });   // 벽의 포스터
    // 왼쪽: 치솟는 차트 판 (영상 안의 화면 공유)
    const cx = vx + 10, cy = vy + 12, cw = 150, ch = 112;
    P.base(R(cx, cy, cw, ch), '#0d0f22', 0.4); P.inkRect(cx, cy, cw, ch, { c: '#05061a', w: 0.8 });
    for (let k = 1; k < 5; k++) line([[cx + 2, cy + k * 22], [cx + cw - 2, cy + k * 22]], { c: '#2a2e50', w: 0.6, gap: 0 });
    const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([cx + 6 + u * (cw - 30), cy + ch - 10 - Math.pow(u, 1.8) * (ch - 24) - (i % 3 === 1 ? 6 : 0)]); }
    P.ink(pts, { c: '#ff5a4a', w: 2.4, gap: 0, a: 1, wob: 0.3 });
    P.wash(pts.concat([[cx + cw - 24, cy + ch - 4], [cx + 6, cy + ch - 4]]), '#ff5a4a', { a: 0.3, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.base(R(cx + 6, cy + 7, 34, 8), '#6a7098', 0.25);   // 종목 이름 자리 (흐린 띠)
    P.base(R(cx + cw - 34, cy + 5, 30, 12), '#d8403c', 0.2); P.text('+29.9%', cx + cw - 19, cy + 14, NOTO(700, 7.5), '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });
    // 큰 빨간 화살표 (유튜버가 그린 것)
    const ar = smooth([[cx + 30, cy + 78], [cx + 96, cy + 36], [cx + 90, cy + 30], [cx + 116, cy + 24], [cx + 108, cy + 50], [cx + 102, cy + 44], [cx + 36, cy + 86]], true, 2);
    P.base(ar, '#ff3a3a', 0.4); P.ink(ar, { c: '#8a1010', w: 0.8, closed: true, a: 0.7 });
    // 오른쪽: 유튜버 (헤드셋, 입을 크게 벌리고 손가락으로 차트를 가리킨다)
    const hx = vx + 232, hy = vy + 112;
    const body = smooth([[hx - 60, vy + vh + 2], [hx - 56, hy + 44], [hx - 36, hy + 26], [hx - 12, hy + 18], [hx + 12, hy + 18], [hx + 36, hy + 26], [hx + 56, hy + 44], [hx + 60, vy + vh + 2]], false, 6);
    P.base(body, '#1c1c2c', 0.6); P.wash(body, '#0e0e1a', { a: 0.4, amp: 1, gran: 0.05 }); line(body, { w: 1 });
    fill(smooth([[hx - 12, hy - 4], [hx + 12, hy - 4], [hx + 14, hy + 22], [hx - 14, hy + 22]], true, 3), '#f2c4a0', { a: 0.6 });   // 목
    const face = smooth([[hx - 30, hy - 48], [hx - 20, hy - 66], [hx, hy - 72], [hx + 20, hy - 66], [hx + 30, hy - 48], [hx + 30, hy - 22], [hx + 20, hy - 2], [hx, hy + 6], [hx - 20, hy - 2], [hx - 30, hy - 22]], true, 5);
    P.base(face, '#fadcc2', 0.5); P.wash(face, '#f4b894', { a: 0.18, amp: 0.5 });
    P.wash(smooth([[hx - 30, hy - 48], [hx - 30, hy - 22], [hx - 20, hy - 2], [hx, hy + 6], [hx - 6, hy - 10], [hx - 14, hy - 40]], true, 4), '#d89a78', { a: 0.28, amp: 0.5 });
    line(face, { w: 1, closed: true });
    // 머리: 노랗게 염색한 뾰족머리
    const hair = smooth([[hx - 33, hy - 44], [hx - 36, hy - 66], [hx - 26, hy - 84], [hx - 12, hy - 94], [hx + 2, hy - 86], [hx + 16, hy - 96], [hx + 26, hy - 82], [hx + 36, hy - 66], [hx + 33, hy - 44], [hx + 28, hy - 56], [hx + 18, hy - 62], [hx + 6, hy - 58], [hx - 8, hy - 64], [hx - 20, hy - 58], [hx - 28, hy - 52]], true, 3);
    P.base(hair, '#f2c230', 0.6); P.wash(hair, '#b8781a', { a: 0.4, amp: 0.6 }); line(hair, { w: 1, closed: true });
    // 헤드셋: 머리띠, 귀마개, 마이크
    P.ink(smooth([[hx - 36, hy - 40], [hx - 30, hy - 78], [hx, hy - 92], [hx + 30, hy - 78], [hx + 36, hy - 40]], false, 6), { c: '#1c1c2c', w: 5, gap: 0, a: 1, wob: 0.3 });
    for (const dx of [-36, 36]) { const cup = El(hx + dx, hy - 36, 10, 13, 16); P.base(cup, '#2a2a3c', 0.3); P.wash(cup, '#0e0e1a', { a: 0.4, amp: 0.4 }); P.ink(cup, { w: 0.9, closed: true }); P.base(El(hx + dx, hy - 36, 4, 6, 12), '#ff4fb0', 0.2); }
    P.ink(smooth([[hx - 40, hy - 26], [hx - 36, hy - 8], [hx - 20, hy + 2]], false, 5), { c: '#1c1c2c', w: 2.2, gap: 0, a: 1 }); P.base(El(hx - 18, hy + 3, 4, 3, 10), '#1c1c2c', 0.3);
    // 얼굴: 치켜뜬 눈, 크게 벌린 입, 땀
    for (const dx of [-12, 12]) { P.base(El(hx + dx, hy - 34, 6, 7, 14), '#ffffff', 0.3); P.ink(El(hx + dx, hy - 34, 6, 7, 14), { w: 0.9, closed: true }); P.dab(hx + dx + (dx < 0 ? -1 : 1), hy - 33, 3, 3.6, INK, 1); line([[hx + dx - 8, hy - 48], [hx + dx + 8, hy - 44 - (dx < 0 ? 0 : 8)]], { w: 1.5 }); }
    const mouth = smooth([[hx - 12, hy - 14], [hx + 12, hy - 14], [hx + 10, hy - 2], [hx, hy + 2], [hx - 10, hy - 2]], true, 3);
    P.base(mouth, '#5a1a2a', 0.4); P.base([[hx - 10, hy - 13], [hx + 10, hy - 13], [hx + 8, hy - 9], [hx - 8, hy - 9]], '#ffffff', 0.2); line(mouth, { w: 1, closed: true });
    P.dab(hx - 22, hy - 18, 4, 2.6, '#f28f80', 0.5); P.dab(hx + 22, hy - 18, 4, 2.6, '#f28f80', 0.5);
    // 가리키는 팔과 손가락 (차트 쪽으로)
    P.ink(smooth([[hx - 44, hy + 36], [hx - 70, hy + 10], [hx - 90, hy - 10]], false, 6), { c: '#1c1c2c', w: 16, gap: 0, a: 1, wob: 0.3 });
    const hand = smooth([[hx - 86, hy - 2], [hx - 100, hy - 10], [hx - 104, hy - 24], [hx - 96, hy - 30], [hx - 84, hy - 22], [hx - 80, hy - 8]], true, 4);
    P.base(hand, '#f6d2b0', 0.4); line(hand, { w: 1, closed: true });
    P.ink(smooth([[hx - 98, hy - 28], [hx - 112, hy - 44], [hx - 124, hy - 56]], false, 5), { c: '#f6d2b0', w: 6, gap: 0, a: 1 }); P.ink(smooth([[hx - 98, hy - 28], [hx - 112, hy - 44], [hx - 124, hy - 56]], false, 5), { c: INK, w: 0.7, a: 0.6 });
    // 자막: "무조건 간다!!" (노란 글자, 빨간 테)
    const sub = (x, y, s, c, edge) => { P.text(s, x + 0.8, y + 0.8, NOTO(900, 20), edge, { mode: 'source-over', a: 1, align: 'center' }); P.text(s, x - 0.8, y - 0.8, NOTO(900, 20), edge, { mode: 'source-over', a: 1, align: 'center' }); P.text(s, x, y, NOTO(900, 20), c, { mode: 'source-over', a: 1, align: 'center' }); };
    sub(hx - 6, vy + 150, '무조건 간다!!', '#ffe030', '#c8242c');   // 유튜버 가슴 앞 (채팅과 겹치지 않게 오른쪽)
    // LIVE 딱지, 시청자, 아래 진행 막대
    P.base(R(vx + 6, vy + vh - 18, 30, 12), '#d8282c', 0.2); P.text('LIVE', vx + 21, vy + vh - 9, NOTO(700, 7.5), '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });
    P.base(R(vx + vw - 78, vy + vh - 18, 72, 12), '#0a0a18', 0.2);
    line([[vx, vy + vh - 2], [vx + vw, vy + vh - 2]], { c: '#5a5a80', w: 1.4, gap: 0 }); line([[vx, vy + vh - 2], [vx + vw * 0.8, vy + vh - 2]], { c: '#ff3a3a', w: 1.6, gap: 0 });
    P.inkRect(vx, vy, vw, vh, { c: '#05061a', w: 1 });
    // 영상 아래: 채널 줄 (제목, 동그란 얼굴, 구독 버튼)
    P.base(R(vx, vy + vh + 12, 40, 9), '#6a6a90', 0.3); P.text('지금 안 사면 평생 후회 (긴급)', vx + 46, vy + vh + 20, NOTO(700, 9.5), '#ece5d6', { mode: 'source-over', a: 0.95 });   // 종목 이름 자리는 흐린 띠
    P.base(El(vx + 10, vy + vh + 36, 8, 8, 14), '#f2c230', 0.2); P.base(R(vx + 24, vy + vh + 33, 34, 7), '#6a6a90', 0.3); P.text('· 구독자 100만명', vx + 62, vy + vh + 39, NOTO(500, 7.5), '#b8b4d0', { mode: 'source-over', a: 0.9 });   // 채널 이름 자리도
    P.base(R(vx + vw - 54, vy + vh + 28, 54, 16), '#ffffff', 0.2); P.text('구독', vx + vw - 27, vy + vh + 39.5, NOTO(700, 8), '#0a0a18', { mode: 'source-over', a: 0.98, align: 'center' });
    // 채팅 글 (움직인다)
    const CHAT = [['물린개미', '풀매수 갑니다'], ['잠만보', 'ㄹㅇ 가는 거죠?'], ['방장', '형만 믿어'], ['개미1', '가즈아아아'], ['익명', '출처는요'], ['불개미', '대출 땡겼다'], ['귀동냥', '지금 들어가도 됨?']];
    const chatColors = ['#ffd860', '#8ad0ff', '#ff8aa8', '#a0f0b0', '#ffb070'];
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 시청자 수
      fg.textAlign = 'left'; fg.textBaseline = 'alphabetic'; fg.font = NOTO(700, 7.5); fg.fillStyle = '#ffffff';
      fg.fillText(won(12034 + Math.floor((t % 40) * 37)) + '명 시청 중', vx + vw - 74, vy + vh - 9);
      // LIVE 점 깜빡임
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(vx + 40, vy + vh - 12, 2.4, 0, 7); fg.fill(); }
      // 채팅: 아래에서 위로 흘러 올라간다 (영상 왼쪽 아래, 차트 밑)
      fg.save(); fg.beginPath(); fg.rect(vx + 4, vy + 114, 160, 40); fg.clip();
      const off = (t * 12) % 100;
      for (let k = 0; k < 6; k++) { const i = (Math.floor(t * 12 / 100) + k) % CHAT.length;
        const row = vy + 164 - k * 12.5 + off * 0.125; if (row < vy + 112 || row > vy + 166) continue;
        fg.globalAlpha = 0.85; fg.fillStyle = 'rgba(10,10,24,0.55)'; fg.fillRect(vx + 6, row - 9, 150, 11);
        fg.font = NOTO(700, 7); fg.fillStyle = chatColors[i % chatColors.length]; fg.fillText(CHAT[i][0], vx + 9, row - 1);
        fg.font = NOTO(500, 7); fg.fillStyle = '#f4f2ff'; fg.fillText(CHAT[i][1], vx + 9 + fg.measureText(CHAT[i][0] + ' ').width + 4, row - 1); }
      fg.restore(); fg.globalAlpha = 1;
      // 자막이 쿵쿵 뛴다 (노란 글자 위에 흰 빛)
      const beat = Math.abs(Math.sin(t * 6)) < 0.2;
      if (beat) { fg.globalAlpha = 0.35; fg.font = NOTO(900, 20); fg.textAlign = 'center'; fg.fillStyle = '#ffffff'; fg.fillText('무조건 간다!!', hx - 6, vy + 150); fg.globalAlpha = 1; fg.textAlign = 'left'; }
      // 차트 끝의 빨간 점이 뛴다, 구독 버튼이 숨 쉰다
      fg.fillStyle = '#ff5a4a'; fg.beginPath(); fg.arc(cx + cw - 24, cy + 14 + Math.sin(t * 5) * 2, 2.6, 0, 7); fg.fill();
      fg.globalAlpha = 0.25 + 0.2 * Math.sin(t * 3); fg.fillStyle = '#ff5a4a'; fg.fillRect(vx + vw - 56, vy + vh + 26, 58, 20); fg.globalAlpha = 1;
    };
  }

  // ── 후속: 구독 취소 ──
  function unsubscribe(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 481);
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 110, 60, 179, 110, 260); g.addColorStop(0, '#2e3050'); g.addColorStop(1, '#101020'); return g; } });
    // 폰 화면 (가로로 누운 화면이 아니라 세로 앱 화면을 가운데 크게)
    const sx = 70, sy = 10, sw = 218, sh = 230;
    P.wash(El(179, 120, 150, 130, 30), '#8aa0ff', { a: 0.16, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(sx - 5, sy - 6, sw + 10, sh + 12), '#0a0a18', 0.5);
    P.base(R(sx, sy, sw, sh), '#15152a', 0.3);
    // 위: 지워진 영상 자리 (어두운 썸네일에 "삭제된 영상")
    P.base(R(sx, sy, sw, 50), '#0a0a16', 0.3);
    P.wash(R(sx, sy, sw, 50), '#2a1e4a', { a: 0.35, amp: 0.5, gran: 0.04 });
    P.text('이 영상은 삭제되었습니다', sx + sw / 2, sy + 36, NOTO(500, 8.5), '#8a8aa8', { mode: 'source-over', a: 0.9, align: 'center' });
    P.ink(El(sx + sw / 2, sy + 18, 7, 7, 14), { c: '#8a8aa8', w: 1, closed: true }); line([[sx + sw / 2 - 5, sy + 13], [sx + sw / 2 + 5, sy + 23]], { c: '#8a8aa8', w: 1, gap: 0 });
    P.base(R(sx + 6, sy + 57, 36, 8), '#6a6a90', 0.3); P.text('지금 안 사면 평생 후회 (긴급)', sx + 46, sy + 64, NOTO(700, 8.5), '#ece5d6', { mode: 'source-over', a: 0.95 });
    P.text('조회수 412만회 · 3일 전', sx + 6, sy + 76, NOTO(500, 7), '#8a8aa8', { mode: 'source-over', a: 0.9 });
    // 채널 줄: 얼굴, 이름, 구독자 수(움직임), "구독중" 버튼
    const chY = sy + 94;
    P.base(El(sx + 16, chY, 10, 10, 16), '#f2c230', 0.2); P.base(El(sx + 16, chY, 5, 5, 10), '#b8781a', 0.2);
    P.base(R(sx + 32, chY - 9, 40, 8), '#6a6a90', 0.3);   // 채널 이름 자리 (흐린 띠)
    P.base(R(sx + sw - 56, chY - 10, 50, 16), '#2a2a44', 0.2); P.text('구독중 ▾', sx + sw - 31, chY + 1.5, NOTO(700, 7.5), '#c8c8dc', { mode: 'source-over', a: 0.98, align: 'center' });
    // 댓글 (싸늘하다)
    const CM = [['물린개미', '영상 올리기 전에 샀다며', '2.1만'], ['잠만보', '구독 취소하고 갑니다', '1.8만'], ['불개미', '내 대출 돌려줘', '9천'], ['귀동냥', '형만 믿으랬잖아', '7천']];
    CM.forEach(([n, s, k], i) => { const y = sy + 116 + i * 22; P.base(El(sx + 12, y - 1, 5, 5, 10), ['#8ad0ff', '#ff8aa8', '#a0f0b0', '#ffb070'][i], 0.2); P.text(n, sx + 22, y - 2, NOTO(700, 6.5), '#b8b4d0', { mode: 'source-over', a: 0.9 }); P.text(s, sx + 22, y + 8, NOTO(500, 7.5), '#ece5d6', { mode: 'source-over', a: 0.95 }); P.text('👎 ' + k, sx + sw - 8, y + 8, NOTO(500, 6.5), '#8a8aa8', { mode: 'source-over', a: 0.9, align: 'right' }); });
    // 어두운 막 + 구독 취소 창
    P.wash(R(sx, sy, sw, sh), '#000010', { a: 0.5, amp: 0.3, edge: 0, gran: 0 });
    const dx = sx + 18, dy = sy + 146, dw = sw - 36, dh = 66;
    P.wash(R(dx - 6, dy - 2, dw + 12, dh + 14), '#000010', { a: 0.5, amp: 1, edge: 0 });
    P.base(R(dx, dy, dw, dh), '#f4f2f8', 0.4); P.inkRect(dx, dy, dw, dh, { c: '#8a8aa8', w: 0.8, a: 0.7 });
    P.text('이 채널 구독을 취소할까요?', dx + dw / 2, dy + 24, NOTO(700, 9), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
    P.text('취소', dx + dw * 0.3, dy + 50, NOTO(700, 8.5), '#6a6a88', { mode: 'source-over', a: 0.95, align: 'center' });
    P.base(R(dx + dw * 0.56, dy + 38, dw * 0.38, 18), '#d8282c', 0.3);
    P.text('구독 취소', dx + dw * 0.73, dy + 50, NOTO(700, 8.5), '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });
    P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 1 });
    // 오른쪽 아래에서 들어온 주인공의 손가락: "구독 취소"의 오른쪽 끝에 닿아 있다 (글자는 보인다)
    const fx0 = dx + dw * 0.9, fy0 = dy + 52;
    // 팔은 아래에서 곧게 올라온다 (화면 안에 손이 남게)
    const arm = smooth([[fx0 + 14, fy0 + 30], [fx0 + 26, fy0 + 80], [fx0 + 34, fy0 + 140]], false, 5);
    P.ink(arm, { c: '#ee8430', w: 46, gap: 0, a: 1, wob: 0.2 }); P.ink(smooth([[fx0 + 32, fy0 + 40], [fx0 + 44, fy0 + 90], [fx0 + 50, fy0 + 140]], false, 4), { c: '#c05a1c', w: 10, gap: 0, a: 0.6 });
    line(smooth([[fx0 + 36, fy0 + 26], [fx0 + 48, fy0 + 80], [fx0 + 56, fy0 + 140]], false, 4), { w: 1 }); line(smooth([[fx0 - 8, fy0 + 36], [fx0 + 4, fy0 + 86], [fx0 + 12, fy0 + 140]], false, 4), { w: 1 });
    const palm = smooth([[fx0 - 6, fy0 + 10], [fx0 + 14, fy0], [fx0 + 34, fy0 + 10], [fx0 + 38, fy0 + 36], [fx0 + 22, fy0 + 50], [fx0 - 2, fy0 + 46], [fx0 - 12, fy0 + 28]], true, 4);
    P.base(palm, '#f6d2b0', 0.4); P.wash(smooth([[fx0 + 34, fy0 + 10], [fx0 + 38, fy0 + 36], [fx0 + 22, fy0 + 50], [fx0 + 26, fy0 + 28]], true, 3), '#d89a78', { a: 0.35, amp: 0.4 }); line(palm, { w: 1, closed: true });
    for (let k = 0; k < 3; k++) { const f = smooth([[fx0 + 6 + k * 9, fy0 + 12], [fx0 + 2 + k * 9, fy0 + 26], [fx0 + 8 + k * 9, fy0 + 36], [fx0 + 16 + k * 9, fy0 + 26]], true, 3); P.base(f, '#f2c8a4', 0.3); P.ink(f, { w: 0.8, closed: true }); }   // 접은 손가락
    const finger = smooth([[fx0 + 4, fy0 + 10], [fx0 - 2, fy0 - 2], [fx0 - 4, fy0 - 10], [fx0 + 4, fy0 - 14], [fx0 + 12, fy0 - 8], [fx0 + 14, fy0 + 6]], true, 4);
    P.base(finger, '#f8d8b8', 0.3); line(finger, { w: 1, closed: true }); P.base(smooth([[fx0 - 3, fy0 - 11], [fx0 + 5, fy0 - 13], [fx0 + 8, fy0 - 6], [fx0, fy0 - 5]], true, 3), '#fdeee0', 0.2);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 구독자 수가 줄줄이 떨어진다
      const n = Math.max(0, 1000000 - Math.floor((t * 2300) % 180000) - 12000);
      fg.textAlign = 'left'; fg.textBaseline = 'alphabetic'; fg.font = NOTO(500, 7); fg.fillStyle = '#8a8aa8';
      fg.fillText('구독자 ' + won(n) + '명', sx + 32, chY + 8);
      fg.font = NOTO(700, 6.5); fg.fillStyle = '#6aa8ff'; fg.fillText('▼', sx + 32 + fg.measureText('구독자 ' + won(n) + '명 ').width, chY + 8);
      // 손가락이 누를 때 버튼이 번쩍, 누르는 물결
      const tap = (t % 2.4) < 0.3;
      if (tap) { fg.globalAlpha = 0.5; fg.fillStyle = '#ffffff'; fg.fillRect(dx + dw * 0.56, dy + 38, dw * 0.38, 18); fg.globalAlpha = 1; }
      const u = (t % 2.4) / 1.2; if (u < 1) { fg.globalAlpha = 1 - u; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.2; fg.beginPath(); fg.arc(fx0 - 2, fy0 - 8, 6 + u * 16, 0, 7); fg.stroke(); fg.globalAlpha = 1; }
      // 싫어요 숫자가 올라간다 (첫 댓글)
      fg.font = NOTO(500, 6.5); fg.fillStyle = '#8a8aa8'; fg.textAlign = 'right';
      fg.fillStyle = '#15152a'; fg.fillRect(sx + sw - 44, sy + 116, 40, 10); fg.fillStyle = '#8a8aa8';
      fg.fillText('👎 ' + (2.1 + ((t * 0.37) % 2)).toFixed(1) + '만', sx + sw - 8, sy + 124);
      fg.textAlign = 'left';
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.youtubePick = { w: 358, h: 240, setup: youtubePick };
  root.WCScenes.unsubscribe = { w: 358, h: 240, setup: unsubscribe };
})(typeof globalThis !== 'undefined' ? globalThis : this);
