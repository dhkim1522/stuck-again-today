// 이벤트 한 컷: 코인 지갑 해킹 (전용 그림). 수채화 펜 담채판, 358×240.
//   hackerDawn 발표: 새벽 3시, 불 꺼진 방. 모니터 셋 앞에 후드를 뒤집어쓴 뒷모습. 가운데 화면의 "전송 중" 막대가 차오르고 지갑 잔액 ₿가 0으로 빠진다. 구석 시계는 03:03.
// 읽혀야 하는 것: ① 후드 뒷모습의 실루엣 ② 차오르는 막대와 ₿ 0 ③ 03:03.
// 그림 속 글자: 회사·지갑 이름 없음. 주소는 흐린 글자 줄. 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22223a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const MONO = (w, s) => `${w} ${s}px "Consolas", "Menlo", monospace`;

  function hackerDawn(canvases, dpr) {
    const W = 358, H = 240, seed = 551;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // 방: 모니터 빛만 남은 청록빛 어둠
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.94, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(179, 110, 40, 179, 110, 240); g.addColorStop(0, '#1c3a3e'); g.addColorStop(1, '#070a14'); return g; } });
    // 책상
    P.base(R(0, 176, W, 64), '#15161e', 0.6); P.wash(R(0, 176, W, 64), '#1e3236', { a: 0.4, amp: 1, gran: 0.05 }); line([[0, 176], [W, 176]], { c: '#0a0a14', w: 1.2, gap: 0 });
    // 모니터 셋 (가운데 것이 크고 밝다)
    const mon = (x, y, w, h, bright) => { P.base(R(x - 4, y - 4, w + 8, h + 8), '#0a0a12', 0.5); P.base(R(x, y, w, h), '#06151a', 0.3); P.wash(El(x + w / 2, y + h / 2, w * 0.7, h * 0.8, 24), '#3ad0c0', { a: bright, mode: 'screen', amp: 3, edge: 0, gran: 0 }); P.base(R(x + w / 2 - 10, y + h + 4, 20, 8), '#0a0a12', 0.3); P.base(R(x + w / 2 - 22, y + h + 12, 44, 3), '#0a0a12', 0.3); P.inkRect(x - 4, y - 4, w + 8, h + 8, { c: '#030308', w: 1 }); };
    mon(22, 56, 92, 70, 0.14); mon(244, 56, 92, 70, 0.14); mon(118, 34, 122, 104, 0.22);
    // 왼쪽 화면: 터미널 (흐린 글자 줄, 몇 줄은 빨강)
    for (let k = 0; k < 8; k++) line([[28, 66 + k * 7.5], [28 + 30 + ((k * 37) % 44), 66 + k * 7.5]], { c: k === 5 ? '#ff5a4a' : '#4ad0a0', w: 1.5, gap: 0.1, a: 0.75 });
    // 오른쪽 화면: 지갑 잔액 (움직임은 frame)
    P.text('WALLET', 290, 72, MONO(700, 8), '#8ad0c0', { mode: 'source-over', a: 0.9, align: 'center' });
    for (let k = 0; k < 3; k++) line([[252, 108 + k * 6], [252 + 60 - k * 14, 108 + k * 6]], { c: '#4a7a80', w: 1.3, gap: 0.1, a: 0.7 });   // 흐린 지갑 주소
    // 가운데 화면: 전송 (막대는 frame)
    P.text('TRANSFER', 179, 56, MONO(700, 9), '#dff6f0', { mode: 'source-over', a: 0.95, align: 'center' });
    for (let k = 0; k < 2; k++) line([[128, 68 + k * 7], [128 + 80 - k * 20, 68 + k * 7]], { c: '#4a9a90', w: 1.4, gap: 0.1, a: 0.7 });   // 보내는 곳·받는 곳 주소 (흐리게)
    P.base(R(130, 96, 98, 10), '#0a2a30', 0.3); P.inkRect(130, 96, 98, 10, { c: '#3ad0c0', w: 0.8, a: 0.7 });
    // 구석 시계: 03:03 (책상 위 디지털시계)
    P.base(R(300, 150, 42, 18), '#0a0a12', 0.4); P.inkRect(300, 150, 42, 18, { c: '#2a2a3a', w: 0.8 });
    P.text('03:03', 321, 163.5, MONO(700, 11), '#ff5a4a', { mode: 'source-over', a: 1, align: 'center' });
    // 후드 뒷모습: 화면 아래 가운데를 크게 차지한다. 모니터 빛에 어깨선만 청록으로 밝다
    const hood = smooth([[120, 240], [116, 196], [124, 172], [140, 152], [150, 128], [160, 108], [179, 100], [198, 108], [208, 128], [218, 152], [234, 172], [242, 196], [238, 240]], true, 5);
    P.base(hood, '#0b0c16', 0.8); P.wash(hood, '#050610', { a: 0.5, amp: 1, gran: 0.04 });
    P.wash(smooth([[150, 128], [160, 108], [179, 100], [198, 108], [208, 128], [200, 132], [179, 114], [158, 132]], true, 3), '#3ad0c0', { a: 0.35, mode: 'screen', amp: 1.2, edge: 0, gran: 0 });   // 후드 테두리의 빛
    P.wash(smooth([[124, 172], [140, 152], [136, 180], [128, 196]], true, 2), '#3ad0c0', { a: 0.14, mode: 'screen', amp: 1.2, edge: 0, gran: 0 }); P.wash(smooth([[218, 152], [234, 172], [230, 196], [222, 180]], true, 2), '#3ad0c0', { a: 0.14, mode: 'screen', amp: 1.2, edge: 0, gran: 0 });
    line(hood, { c: '#020308', w: 1.2, closed: true });
    // 자판 위의 손 (어둠 속에서 손등만 조금 보인다)
    for (const s of [-1, 1]) { const hx = 179 + s * 52, hy = 184; P.base(El(hx, hy, 11, 6, 14), '#2a2a3a', 0.4); P.wash(El(hx, hy - 2, 9, 3, 12), '#3ad0c0', { a: 0.2, mode: 'screen', amp: 1, edge: 0, gran: 0 }); line(El(hx, hy, 11, 6, 14), { c: '#0a0a14', w: 0.8, closed: true }); }
    P.base(R(100, 188, 158, 8), '#111218', 0.3); line(R(100, 188, 158, 8), { c: '#0a0a14', w: 0.8, closed: true });
    // 책상 위 식은 컵라면과 에너지 음료 캔
    P.base(El(40, 170, 13, 5, 14), '#2a2a3a', 0.3); P.base(R(27, 150, 26, 20), '#3a2a2a', 0.4); line(R(27, 150, 26, 20), { c: '#0a0a14', w: 0.8, closed: true });
    P.base(R(64, 146, 12, 26), '#1a3a3a', 0.4); line(R(64, 146, 12, 26), { c: '#0a0a14', w: 0.8, closed: true }); P.base(El(70, 146, 6, 2, 10), '#5a7a7a', 0.2);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      const cyc = t % 6, u = cyc < 3 ? cyc / 3 : 1;                  // 3초 만에 100%, 3초 멈춤
      // 가운데: 막대와 퍼센트, 아래 "3분 만에" 대신 소요 시간
      fg.fillStyle = '#3ad0c0'; fg.fillRect(131, 97, 96 * u, 8);
      fg.font = MONO(700, 9); fg.textAlign = 'center'; fg.textBaseline = 'alphabetic'; fg.fillStyle = u < 1 ? '#dff6f0' : '#ff5a4a';
      fg.fillText(u < 1 ? Math.floor(u * 100) + '%' : 'DONE', 179, 122);
      fg.font = MONO(500, 7); fg.fillStyle = '#8ad0c0'; fg.fillText('00:0' + Math.min(3, Math.floor(u * 3.99)) + ':' + String(Math.floor((u * 180) % 60)).padStart(2, '0'), 179, 134);
      // 오른쪽: 잔액이 0으로 빠진다
      const left = Math.max(0, 1 - u * 1.05);
      fg.font = MONO(700, 10); fg.fillStyle = left > 0 ? '#dff6f0' : '#ff5a4a'; fg.fillText('₿ ' + (left * 420).toFixed(3), 290, 92);
      fg.fillStyle = '#3ad0c0'; fg.globalAlpha = 0.6; fg.fillRect(252, 98, 76 * left, 3); fg.globalAlpha = 1;
      // 왼쪽 터미널: 커서 깜빡임과 새 줄
      if (Math.floor(t * 3) & 1) { fg.fillStyle = '#4ad0a0'; fg.fillRect(28, 120, 5, 2); }
      // 시계의 콜론이 깜빡인다
      if (Math.floor(t) & 1) { fg.fillStyle = '#0a0a12'; fg.fillRect(318, 154, 6, 11); fg.font = MONO(700, 11); fg.fillStyle = '#ff5a4a'; fg.fillText('03 03', 321, 163.5); }
      // 모니터 빛이 후드 테두리에 일렁인다
      fg.globalAlpha = 0.08 + 0.06 * Math.sin(t * 4); fg.fillStyle = '#3ad0c0'; fg.beginPath(); fg.ellipse(179, 86, 100, 70, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      fg.textAlign = 'left';
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.hackerDawn = { w: 358, h: 240, setup: hackerDawn };
})(typeof globalThis !== 'undefined' ? globalThis : this);
