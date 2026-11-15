// 이벤트 한 컷: 전기차 배터리 화재 (전용 그림, battery-fire). 수채화 펜 담채판, 358×240.
//   garageSmoke: 아파트 지하 주차장. 충전기에 꽂힌 흰 전기차 밑에서 주황 불빛과 함께 흰 연기가 쏟아져 낮은 천장을 타고 번진다.
//   앞의 기둥에 테이프로 붙인 A4 "전기차 지하 주차 금지". 멀리 출구 경사로로 사람 둘이 뛴다(하나는 소화기). 천장의 빨간 경보등이 돈다.
// 읽혀야 하는 것: ① 차 밑의 불빛과 천장을 덮는 연기 ② 기둥의 종이 ③ 뛰는 작은 사람들.
// 구도 (ART_RULES.md "큰 사건"): 주인공은 연기 나는 차(화면 3분의 1). 가장 밝고 따뜻한 곳은 차 밑 하나, 나머지는 형광등의 차가운 초록빛.
// 그림 속 글자: 회사·차 이름 없음. 충전기의 "EV"와 기둥 번호 "B2"만. 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e2432';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function garageSmoke(canvases, dpr) {
    const W = 358, H = 240, seed = 591;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    const VX = 214, VY = 104;   // 소실점 (출구 경사로 쪽)
    const gz = (z) => VY + 110 / z, gxz = (z, u) => VX + u * 120 / z;
    // 주차장 전체: 형광등의 차가운 초록 회색. 가장자리는 칠하지 않은 종이
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2c3a3c'); g.addColorStop(0.42, '#52646a'); g.addColorStop(0.5, '#3c4a52'); g.addColorStop(1, '#1c242c'); return g; } });
    // 바닥: 소실점으로 모이는 주차선과 기름 얼룩
    const floor = [[0, 240], [W, 240], [VX + 60, VY + 4], [VX - 60, VY + 4]];
    P.wash(floor, '#2a3038', { a: 0.5, amp: 1.5, gran: 0.12, blooms: 2 });
    for (let k = -3; k <= 3; k++) if (k) line([[VX + k * 18, VY + 6], [VX + k * 95, 240]], { c: '#c8c8b0', w: 1.1, gap: 0.15, a: 0.45 });
    line([[VX - 60, VY + 4], [0, 150]], { c: '#0e1218', w: 1, gap: 0, a: 0.7 }); line([[VX + 60, VY + 4], [W, 160]], { c: '#0e1218', w: 1, gap: 0, a: 0.7 });
    // 천장: 낮고 어둡다. 형광등 띠가 소실점으로 모인다
    const ceil = [[0, 0], [W, 0], [VX + 60, VY - 4], [VX - 60, VY - 4]];
    P.base(ceil, '#1a2228', 0.5); P.wash(ceil, '#101820', { a: 0.4, amp: 1, gran: 0.08 });
    line([[VX - 60, VY - 4], [0, 0]], { c: '#05080c', w: 1, gap: 0 }); line([[VX + 60, VY - 4], [W, 0]], { c: '#05080c', w: 1, gap: 0 });
    for (let z = 1.05; z < 9; z *= 1.45) { const y = VY - 96 / z, w = 26 / z; for (const u of [-0.9, 0.9]) { const x = gxz(z, u); P.base(R(x - w, y - 1.5 / z - 1, w * 2, 3 / z + 2), '#dff4e8', 0.2); P.wash(El(x, y, w * 1.6, 8 / z + 3, 16), '#bfe8d0', { a: 0.18, mode: 'screen', amp: 2, edge: 0, gran: 0 }); } }
    // 멀리 줄지어 선 차들 (오른쪽, 뒷모습)과 출구 경사로 (소실점 왼쪽 위의 밝은 네모)
    for (const [z, u] of [[6, 1.1], [4.2, 1.15], [3, 1.2], [8, -1.2], [5.2, -1.25]]) { const w = 60 / z, h = 46 / z, x = gxz(z, u) - w / 2, y = gz(z) - h; P.base(R(x, y, w, h), u > 0 ? '#3c4452' : '#4a4650', 0.4); line(R(x, y, w, h), { w: 0.7, closed: true, a: 0.6 }); P.base(R(x + w * 0.1, y + h * 0.15, w * 0.8, h * 0.4), '#1a2028', 0.3); P.base(R(x + w * 0.08, y + h * 0.7, w * 0.16, h * 0.14), '#ff6a5a', 0.1); P.base(R(x + w * 0.76, y + h * 0.7, w * 0.16, h * 0.14), '#ff6a5a', 0.1); }
    const ramp = R(VX - 56, VY - 38, 30, 42);
    P.base(ramp, '#9ab8a8', 0.5); P.wash(ramp, '#cfe8d8', { a: 0.5, mode: 'screen', amp: 1, edge: 0, gran: 0 }); line(ramp, { w: 0.9, closed: true });
    P.text('출구', VX - 41, VY - 30, NOTO(700, 5), '#1e3a2c', { mode: 'source-over', a: 0.9, align: 'center' });
    // 뛰는 사람 둘 (실루엣): 경사로 쪽으로. 하나는 빨간 소화기를 안았다
    for (const [x, y, h, ex] of [[VX - 70, VY + 22, 30, 1], [VX - 94, VY + 30, 36, 0]]) {
      const body = smooth([[x - h * 0.12, y - h * 0.68], [x + h * 0.14, y - h * 0.72], [x + h * 0.2, y - h * 0.34], [x + h * 0.3, y - h * 0.02], [x + h * 0.14, y - h * 0.02], [x + h * 0.06, y - h * 0.26], [x - h * 0.16, y], [x - h * 0.3, y], [x - h * 0.1, y - h * 0.34]], true, 3);
      P.base(body, '#0e1218', 0.4); P.base(El(x + h * 0.06, y - h * 0.84, h * 0.11, h * 0.12, 12), '#0e1218', 0.2);
      line(smooth([[x + h * 0.1, y - h * 0.6], [x + h * 0.34, y - h * 0.5], [x + h * 0.4, y - h * 0.36]], false, 3), { c: '#0e1218', w: 2.2, gap: 0, a: 0.95 });
      if (ex) { P.base(R(x + h * 0.3, y - h * 0.52, h * 0.14, h * 0.28), '#d8342c', 0.2); line(R(x + h * 0.3, y - h * 0.52, h * 0.14, h * 0.28), { w: 0.6, closed: true }); }
    }
    // 충전기 기둥 (차 앞, 왼쪽): 초록 "EV" 표시와 꽂힌 케이블
    const cx0 = 92, cy0 = 150;
    P.base(R(cx0 - 7, cy0 - 48, 14, 48), '#5a6a74', 0.4); line(R(cx0 - 7, cy0 - 48, 14, 48), { w: 0.9, closed: true });
    P.base(R(cx0 - 5, cy0 - 44, 10, 10), '#2aa86a', 0.2); P.text('EV', cx0, cy0 - 36.5, NOTO(900, 6), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.base(R(cx0 - 4, cy0 - 30, 8, 12), '#1a2028', 0.2);
    // 바닥의 초록 전기차 칸
    P.wash(smooth([[40, 196], [196, 180], [206, 150], [66, 160]], true, 2), '#2aa86a', { a: 0.3, amp: 1, gran: 0.1 });
    // ── 전기차: 흰색, 뒤에서 4분의 3. 트렁크·뒷유리·후미등·바퀴. 밑에서 불빛 ──
    const car = smooth([[78, 170], [80, 128], [92, 110], [130, 102], [178, 108], [196, 126], [200, 170], [196, 178], [84, 178]], true, 4);
    P.wash(El(140, 182, 70, 12, 22), '#06080c', { a: 0.5, amp: 2, edge: 0 });   // 차 밑 그림자
    P.base(car, '#e8ecf0', 0.5); P.wash(car, '#b8c4cc', { a: 0.35, amp: 0.8, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(80, 0, 200, 0); g.addColorStop(0, '#8a98a4'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, '#8a98a4'); return g; } });
    line(car, { w: 1.1, closed: true });
    const glass = smooth([[96, 130], [102, 114], [134, 108], [170, 114], [182, 130]], true, 3);
    P.base(glass, '#2a3442', 0.4); P.wash(glass, '#4a6a84', { a: 0.4, amp: 0.6 }); line(glass, { w: 0.9, closed: true });
    line([[86, 150], [196, 150]], { w: 0.8, a: 0.7 }); line(smooth([[98, 134], [184, 134]], false, 3), { w: 0.7, a: 0.6 });   // 트렁크 선
    for (const x of [92, 176]) { P.base(R(x - 6, 152, 14, 7), '#d82a2c', 0.2); P.wash(El(x + 1, 155, 12, 6, 14), '#ff6a5a', { a: 0.35, mode: 'screen', amp: 1, edge: 0, gran: 0 }); }   // 후미등
    for (const x of [96, 186]) { P.base(El(x, 176, 9, 7, 14), '#1a1e24', 0.3); line(El(x, 176, 9, 7, 14), { w: 0.9, closed: true }); P.base(El(x, 176, 4, 3, 10), '#5a6068', 0.2); }   // 바퀴
    P.base(R(130, 160, 24, 9), '#f4f4ec', 0.2); for (let k = 0; k < 4; k++) line([[134 + k * 5, 162], [134 + k * 5, 167]], { w: 0.9, gap: 0, a: 0.7 });   // 번호판 (글자 없이 막대)
    line(smooth([[cx0 + 2, cy0 - 26], [cx0 + 14, cy0 - 10], [cx0 - 2, cy0 + 4], [86, 160]], false, 5), { c: '#0e1218', w: 2.4, gap: 0, a: 0.95, wob: 0.4 });   // 충전 케이블
    // 차 밑의 불빛 (가장 밝고 따뜻한 곳) — 바닥에 번진다
    P.wash(El(140, 180, 56, 9, 20), '#ff8a3a', { a: 0.75, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.wash(El(140, 181, 30, 5, 16), '#fff0b0', { a: 0.7, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    P.wash(smooth([[70, 184], [210, 184], [250, 240], [30, 240]], true, 2), '#ff8a3a', { a: 0.22, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    // 연기: 차 밑과 바퀴 옆에서 올라 천장을 타고 오른쪽으로 번진다 (밝은 회색, 불빛 쪽은 주황)
    for (const [x, y, rx, ry, c, a] of [[104, 160, 22, 16, '#f0d8c8', 0.5], [186, 164, 20, 14, '#e8e0dc', 0.45], [120, 128, 34, 22, '#e4e2e0', 0.42], [160, 96, 44, 24, '#dcdcdc', 0.4], [200, 60, 60, 26, '#d4d6d8', 0.38], [250, 32, 76, 26, '#ccd0d4', 0.36], [120, 50, 48, 24, '#d8d8da', 0.32], [60, 90, 30, 20, '#dcd8d8', 0.3]]) P.wash(El(x, y, rx, ry, 22), c, { a, mode: 'screen', amp: 4, edge: 0, gran: 0.08, blooms: 1 });
    // ── 앞의 기둥 (오른쪽): 노랑·검정 띠, 기둥 번호 "B2", 테이프로 붙인 A4 ──
    const pill = R(262, 0, 64, 240);
    P.base(pill, '#8a9298', 0.6); P.wash(pill, '#4a5660', { a: 0.5, amp: 1, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(262, 0, 326, 0); g.addColorStop(0, '#5a6670'); g.addColorStop(0.35, 'rgba(0,0,0,0)'); g.addColorStop(1, '#2a343c'); return g; } });
    line([[262, 0], [262, 240]], { w: 1.1 }); line([[326, 0], [326, 240]], { w: 1.1 });
    for (let k = 0; k < 5; k++) { const y = 186 + k * 11; P.base(smooth([[262, y], [326, y - 6], [326, y - 1], [262, y + 5]], true, 1), k % 2 ? '#1a1c20' : '#f0c020', 0.4); }
    P.base(R(276, 40, 36, 16), '#2a6ad0', 0.3); P.text('B2', 294, 52, NOTO(900, 10), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    const paper = smooth([[270, 96], [320, 94], [322, 156], [272, 158]], true, 2);
    P.wash(smooth([[272, 98], [322, 97], [324, 160], [274, 161]], true, 2), '#06080c', { a: 0.3, amp: 1, edge: 0 });
    P.base(paper, '#fbf8f1', 0.5); line(paper, { w: 0.8, closed: true, a: 0.7 });
    for (const [x, y] of [[284, 96], [308, 95], [286, 157], [310, 156]]) { P.base(smooth([[x - 6, y - 3], [x + 6, y - 4], [x + 7, y + 3], [x - 5, y + 4]], true, 1), '#e8dca8', 0.4); }   // 테이프
    P.text('전기차', 296, 116, NOTO(900, 10), '#1e2432', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('지하 주차', 296, 130, NOTO(900, 9), '#1e2432', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('금지', 296, 146, NOTO(900, 12), '#c0282c', { mode: 'source-over', a: 0.98, align: 'center' });
    line(smooth([[278, 150], [314, 150]], false, 3), { c: '#c0282c', w: 1.2, gap: 0, a: 0.9 });
    // 기둥 위쪽의 빨간 경보등 (불은 frame이 켠다)
    P.base(R(254, 8, 10, 8), '#5a1a1c', 0.3); line(R(254, 8, 10, 8), { w: 0.8, closed: true });
    // 차 밑 불빛이 기둥 아래에도 닿는다
    P.wash(smooth([[262, 170], [326, 176], [326, 240], [262, 240]], true, 2), '#ff8a3a', { a: 0.14, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 차 밑의 불빛이 일렁이고, 연기가 천장을 타고 흐르고, 경보등이 돌고, 형광등 하나가 깜빡인다
      const fl = 0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 3.7 + 1);
      fg.globalAlpha = 0.2 + 0.3 * fl; fg.fillStyle = '#ff9a40'; fg.beginPath(); fg.ellipse(140, 181, 58 + 8 * fl, 9 + 3 * fl, 0, 0, 7); fg.fill();
      fg.globalAlpha = 0.25 * fl; fg.fillStyle = '#fff0b0'; fg.beginPath(); fg.ellipse(140, 181, 28, 5, 0, 0, 7); fg.fill();
      for (let i = 0; i < 7; i++) { const u = ((t * 0.16 + i / 7) % 1), x = 110 + u * 160 + Math.sin(u * 6 + i) * 12, y = 150 - u * 130, rx = 12 + u * 50, ry = 8 + u * 20; fg.globalAlpha = 0.18 * (1 - u * 0.7); fg.fillStyle = u < 0.3 ? '#f0d8c8' : '#d8dadc'; fg.beginPath(); fg.ellipse(x, Math.max(y, 24), rx, ry, 0, 0, 7); fg.fill(); }
      const rb = 0.5 + 0.5 * Math.sin(t * 4.5);
      fg.globalAlpha = 0.25 + 0.5 * rb; fg.fillStyle = '#ff3a3a'; fg.fillRect(255, 9, 8, 6);
      fg.globalAlpha = 0.08 + 0.16 * rb; fg.beginPath(); fg.moveTo(259, 12); fg.lineTo(170 - 60 * rb, 0); fg.lineTo(300 - 60 * rb, 0); fg.closePath(); fg.fill();
      if ((t % 2.7) < 0.12 || (t % 2.7) > 0.2 && (t % 2.7) < 0.26) { fg.globalAlpha = 0.5; fg.fillStyle = '#0e1218'; fg.fillRect(gxz(1.05, -0.9) - 26, VY - 96 / 1.05 - 3, 52, 6); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.garageSmoke = { w: 358, h: 240, setup: garageSmoke };
})(typeof globalThis !== 'undefined' ? globalThis : this);
