// 이벤트 한 컷: 인수합병설의 부인 (전용 그림, 해명 단계). 수채화 펜 담채판, 358×240.
//   taxAudit: 7층 회의실. 유리벽 너머로, "세무조사" 조끼를 입은 사람들이 서류 상자를 책상에 쌓고 있다. 한 달째 드나들던 회계사들은 세무 조사였다.
//   유리벽 바깥(앞)에서 직원 둘이 커피를 든 채 들여다본다. 문 옆 팻말 "7층 회의실 · 사용 중".
// 읽혀야 하는 것: ① "세무조사" 조끼와 상자 더미 ② 유리 너머로 훔쳐보는 직원들의 뒷모습 (소문의 단톡방과 이어진다).
// 구도 (ART_RULES.md "틀 안의 틀"): 유리벽이 틀. 안은 밝은 형광등, 앞의 직원들은 어두운 실루엣에 가깝다.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22223a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function taxAudit(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 561);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 562);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    // ── 복도: 어둑한 회색. 가운데 유리벽 너머 회의실은 환하다 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#4a4e64'); g.addColorStop(0.5, '#6a6e88'); g.addColorStop(1, '#2e3044'); return g; } });
    // 유리벽 틀
    const gx = 40, gy = 20, gw = 278, gh = 150;
    P.wash(El(179, 95, 150, 80, 24), '#ffffff', { a: 0.42, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.base(R(gx, gy, gw, gh), '#eef0f4', 0.3);
    // 회의실 안: 흰 벽, 형광등, 긴 책상, 화이트보드
    fill(R(gx + 40, gy + 6, 120, 4), '#ffffff', { a: 0.9 }); fill(R(gx + 180, gy + 6, 80, 4), '#ffffff', { a: 0.9 });
    P.base(R(gx + 18, gy + 26, 90, 50), '#fbfbfe', 0.2); P.inkRect(gx + 18, gy + 26, 90, 50, { c: '#8a8ea8', w: 0.8 });
    for (let k = 0; k < 4; k++) line([[gx + 24, gy + 36 + k * 10], [gx + 24 + 40 + (k % 2) * 30, gy + 36 + k * 10]], { c: '#3f6fd8', w: 1, gap: 0.1, a: 0.6 });   // 화이트보드의 셈
    P.text('2019~2024', gx + 28, gy + 74, NOTO(700, 6), '#c8242c', { mode: 'source-over', a: 0.9 });
    // 긴 책상
    fill(R(gx + 20, gy + 96, gw - 40, 10), '#a8906a', { a: 0.95 }); P.wash(R(gx + 20, gy + 106, gw - 40, 30), '#6a5a40', { a: 0.5, amp: 0.6 }); P.inkRect(gx + 20, gy + 96, gw - 40, 10, { w: 0.8 });
    // 상자 더미: 책상 위 열 개 남짓, 바닥에도. 옆면에 "세무조사 자료"
    function box(x, y, w, h, label) {
      P.wash(R(x + 2, y + 2, w, h), '#1c1e34', { a: 0.2, amp: 0.5, edge: 0 });
      fill(R(x, y, w, h), '#d8b880', { a: 0.95 }); P.wash(R(x, y, w, h * 0.28), '#b89860', { a: 0.4, amp: 0.4 }); P.inkRect(x, y, w, h, { w: 0.8 });
      line([[x, y + h * 0.28], [x + w, y + h * 0.28]], { w: 0.6 });
      if (label) { P.base(R(x + 3, y + h * 0.45, w - 6, h * 0.36), '#f4f2ee', 0.2); P.text(label, x + w / 2, y + h * 0.45 + h * 0.3, NOTO(700, Math.min(6, w / 7)), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' }); }
    }
    for (let k = 0; k < 4; k++) box(gx + 30 + k * 34, gy + 74, 30, 22, k % 2 ? '세무조사' : '자료');
    for (let k = 0; k < 3; k++) box(gx + 48 + k * 34, gy + 54, 30, 20, k === 1 ? '세무조사' : '');
    box(gx + 66, gy + 36, 30, 18, '');
    box(gx + 196, gy + 118, 36, 26, '세무조사'); box(gx + 236, gy + 122, 34, 24, '자료');
    // 조끼 입은 사람 둘: 하나는 상자를 책상에 내려놓고, 하나는 서류를 넘긴다
    function agent(x, y, s, pose) {
      const h = 80 * s;
      line([[x - 5 * s, y - h * 0.45], [x - 6 * s, y]], { c: '#2a2a3c', w: 5 * s, gap: 0, a: 1 }); line([[x + 5 * s, y - h * 0.45], [x + 6 * s, y]], { c: '#2a2a3c', w: 5 * s, gap: 0, a: 1 });
      const b = smooth([[x - 14 * s, y - h * 0.44], [x - 13 * s, y - h * 0.8], [x - 7 * s, y - h * 0.88], [x + 7 * s, y - h * 0.88], [x + 13 * s, y - h * 0.8], [x + 14 * s, y - h * 0.44]], true, 4);
      fill(b, '#f4f2ee', { a: 0.95 }); line(b, { w: 0.8, closed: true });
      const vest = smooth([[x - 12 * s, y - h * 0.46], [x - 11 * s, y - h * 0.78], [x - 6 * s, y - h * 0.84], [x + 6 * s, y - h * 0.84], [x + 11 * s, y - h * 0.78], [x + 12 * s, y - h * 0.46]], true, 3);
      fill(vest, '#1e2a58', { a: 0.95 }); P.base(R(x - 10 * s, y - h * 0.7, 20 * s, 6 * s), '#f2c230', 0.2); P.text('세무조사', x, y - h * 0.7 + 5 * s, NOTO(700, 4.6 * s), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
      P.base(El(x, y - h * 0.95, 7 * s, 8 * s, 14), '#f2c4a0', 0.3); P.ink(El(x, y - h * 0.95, 7 * s, 8 * s, 14), { w: 0.8, closed: true });
      P.base(smooth([[x - 8 * s, y - h * 0.97], [x - 7 * s, y - h * 1.05], [x, y - h * 1.08], [x + 7 * s, y - h * 1.05], [x + 8 * s, y - h * 0.97], [x, y - h * 0.96]], true, 3), '#2a2230', 0.3);
      if (pose === 'box') { const bx = x + 16 * s, by = y - h * 0.62; line([[x - 12 * s, y - h * 0.76], [bx - 4 * s, by + 14 * s]], { c: '#f4f2ee', w: 5 * s, gap: 0, a: 1 }); line([[x + 12 * s, y - h * 0.76], [bx + 24 * s, by + 14 * s]], { c: '#f4f2ee', w: 5 * s, gap: 0, a: 1 }); box(bx - 6 * s, by - 2 * s, 32 * s, 20 * s, '세무조사'); }
      else { line([[x - 12 * s, y - h * 0.76], [x - 16 * s, y - h * 0.5]], { c: '#f4f2ee', w: 5 * s, gap: 0, a: 1 }); line([[x + 12 * s, y - h * 0.76], [x + 18 * s, y - h * 0.56]], { c: '#f4f2ee', w: 5 * s, gap: 0, a: 1 }); P.base([[x - 18 * s, y - h * 0.58], [x + 20 * s, y - h * 0.6], [x + 22 * s, y - h * 0.4], [x - 16 * s, y - h * 0.38]], '#fbfbfe', 0.3); P.ink([[x - 18 * s, y - h * 0.58], [x + 20 * s, y - h * 0.6], [x + 22 * s, y - h * 0.4], [x - 16 * s, y - h * 0.38], [x - 18 * s, y - h * 0.58]], { w: 0.6 }); for (let k = 0; k < 3; k++) line([[x - 12 * s, y - h * (0.54 - k * 0.05)], [x + 14 * s, y - h * (0.55 - k * 0.05)]], { w: 0.4, a: 0.5 }); }
    }
    agent(gx + 196, gy + 118, 1.0, 'paper'); agent(gx + 118, gy + 134, 1.15, 'box');
    // 유리: 반사와 틀, 문과 팻말
    P.wash([[gx + 20, gy], [gx + 50, gy], [gx - 10, gy + gh], [gx - 40, gy + gh]], '#ffffff', { a: 0.14, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.wash([[gx + 200, gy], [gx + 216, gy], [gx + 156, gy + gh], [gx + 140, gy + gh]], '#ffffff', { a: 0.1, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    P.ink(R(gx, gy, gw, gh), { c: '#2a2a3c', w: 3, closed: true, gap: 0 }); line([[gx + gw * 0.5, gy], [gx + gw * 0.5, gy + gh]], { c: '#2a2a3c', w: 2, gap: 0 });
    P.base(R(gx + gw + 4, gy + 30, 30, 22), '#e8e4d8', 0.3); P.inkRect(gx + gw + 4, gy + 30, 30, 22, { w: 0.8 }); P.text('7층', gx + gw + 19, gy + 40, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' }); P.text('회의실', gx + gw + 19, gy + 49, NOTO(500, 5.5), '#1a1a2c', { mode: 'source-over', a: 0.9, align: 'center' });
    P.base(R(gx + gw + 4, gy + 56, 30, 10), '#d8282c', 0.2); P.text('사용 중', gx + gw + 19, gy + 63.5, NOTO(700, 5.5), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    // ── 앞: 훔쳐보는 직원 둘 (어두운 뒷모습, 커피 들고) ──
    function peeker(x, s, coat, hair) {
      const body = smooth([[x - 46 * s, 244], [x - 44 * s, 196], [x - 32 * s, 168], [x - 12 * s, 158], [x + 12 * s, 158], [x + 32 * s, 168], [x + 44 * s, 196], [x + 46 * s, 244]], false, 6);
      P.base(body, coat, 0.6); P.wash(body, '#0e0e1a', { a: 0.3, amp: 1, gran: 0.05 }); line(body, { w: 1 });
      const head = smooth([[x - 22 * s, 140], [x - 20 * s, 120], [x - 8 * s, 110], [x + 8 * s, 110], [x + 20 * s, 120], [x + 22 * s, 140], [x + 14 * s, 160], [x - 14 * s, 160]], true, 4);
      P.base(head, hair, 0.5); P.wash(head, '#0e0e1a', { a: 0.3, amp: 0.6 }); line(head, { w: 1, closed: true });
      P.base(El(x - 22 * s, 142, 4 * s, 6 * s, 10), '#e8c4a0', 0.3); P.base(El(x + 22 * s, 142, 4 * s, 6 * s, 10), '#e8c4a0', 0.3);   // 귀
      // 커피 컵 (어깨 옆)
      P.base(R(x + 34 * s, 178, 14 * s, 18 * s), '#f4f2ee', 0.3); P.inkRect(x + 34 * s, 178, 14 * s, 18 * s, { w: 0.8 }); P.base(R(x + 33 * s, 176, 16 * s, 4 * s), '#5a3a2a', 0.2);
      return [x + 41 * s, 176];
    }
    const cups = [peeker(96, 1.0, '#2a2c48', '#1c1a2c'), peeker(262, 0.92, '#4a3a58', '#3a2a2c')];
    // 주인공의 빨간 헤드폰 (왼쪽 직원 = 주인공, 목에 걸었다)
    P.ink(smooth([[96 - 26, 164], [96 - 14, 176], [96, 180], [96 + 14, 176], [96 + 26, 164]], false, 6), { c: '#d8403c', w: 5, gap: 0, a: 1, wob: 0.3 });
    for (const dx of [-26, 26]) { const cup = El(96 + dx, 162, 7, 9, 14); P.base(cup, '#d8403c', 0.3); P.ink(cup, { w: 0.8, closed: true }); }
    // 말풍선: 작게, 소곤소곤
    const bb = smooth([[150, 190], [238, 186], [240, 214], [166, 218], [158, 228], [156, 216], [150, 214]], true, 3);
    P.base(bb, '#ffffff', 0.4); line(bb, { w: 0.9, closed: true });
    P.text('회계사가 아니었어…', 195, 198, NOTO(700, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });
    P.text('우리 안 팔리는 거야?', 195, 210, NOTO(700, 7.5), '#1a1a2c', { mode: 'source-over', a: 0.98, align: 'center' });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 57);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 커피 김
      fg.strokeStyle = 'rgba(255,255,255,0.6)'; fg.lineWidth = 1; fg.beginPath();
      cups.forEach(([x, y], i) => { fg.moveTo(x, y); for (let yy = y; yy > y - 18; yy -= 3) fg.lineTo(x + Math.sin((yy + t * 30) / 5 + i) * 2, yy); });
      fg.stroke();
      // 형광등이 가끔 떨린다
      if ((t % 7) > 6.75 && Math.floor(t * 24) & 1) { fg.globalAlpha = 0.18; fg.fillStyle = '#2e3044'; fg.fillRect(gx, gy, gw, gh); fg.globalAlpha = 1; }
      // 서류 넘기는 손: 종이가 팔랑
      const u = (t % 1.6) / 1.6; fg.globalAlpha = 0.9; fg.fillStyle = '#fbfbfe'; fg.beginPath(); fg.moveTo(gx + 184, gy + 72); fg.lineTo(gx + 206, gy + 70 - u * 12); fg.lineTo(gx + 208, gy + 84 - u * 10); fg.lineTo(gx + 186, gy + 86); fg.closePath(); fg.fill(); fg.globalAlpha = 1;
      // 상자를 세는 글자가 하나씩 는다 (팻말 아래)
      fg.textAlign = 'center'; fg.font = NOTO(700, 5.5); fg.fillStyle = '#f2c230'; fg.fillText('상자', gx + gw + 19, gy + 80); fg.fillText((31 + Math.floor((t % 12) / 3)) + '개째', gx + gw + 19, gy + 88);
      // 직원 머리가 살짝 기운다 (들여다보느라)
      fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; fg.fillRect(74, 112 + Math.sin(t * 1.4) * 1.5, 44, 2); fg.fillRect(242, 114 + Math.sin(t * 1.4 + 1) * 1.5, 40, 2); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.taxAudit = { w: 358, h: 240, setup: taxAudit };
})(typeof globalThis !== 'undefined' ? globalThis : this);
