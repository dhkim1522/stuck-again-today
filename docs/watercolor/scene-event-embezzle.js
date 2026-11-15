// 이벤트 한 컷: 경영진 횡령 (전용 그림, 두 단계). 수채화 펜 담채판, 358×240.
//   seizedBoxes 발표: 아침, 사옥 로비. "압수"라 적힌 상자를 든 수사관들이 줄지어 나오고, 회전문 밖에서 기자들의 플래시가 터진다. 안내 데스크 직원은 입을 가렸다.
//   garageCars  추가 횡령: 회장님 집 지하 주차장. 덮개를 씌운 고급차 세 대. 수사관이 손전등을 들고 덮개 하나를 들추자 반짝이는 보닛이 드러난다.
// 읽혀야 하는 것: ① 줄지어 나가는 압수 상자 ② 덮개 아래 드러나는 차와 "세 대".
// 구도 (ART_RULES.md "큰 사건"): 사람은 뒷모습과 자세로. 가장 밝은 곳은 회전문 밖(플래시) / 손전등이 비춘 보닛.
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
  const blobPts = () => smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);

  // 상자를 든 사람 (뒷모습·옆모습): x는 발 가운데, y는 발, s는 크기 비율, dir은 걷는 방향(1 오른쪽)
  function carrier(P, line, fill, x, y, s, dir, step) {
    const h = 96 * s;
    // 다리
    for (const k of [-1, 1]) line([[x + k * 5 * s + step * k * 3 * s, y - h * 0.46], [x + k * 7 * s + step * k * 6 * s, y]], { c: '#1a1a2c', w: 6 * s, gap: 0, a: 1 });
    // 몸통 (남색 점퍼)
    const body = smooth([[x - 16 * s, y - h * 0.44], [x - 15 * s, y - h * 0.8], [x - 8 * s, y - h * 0.88], [x + 8 * s, y - h * 0.88], [x + 15 * s, y - h * 0.8], [x + 16 * s, y - h * 0.44]], true, 4);
    fill(body, '#1e2a58', { a: 0.95 }); line(body, { w: 0.9, closed: true });
    P.base(R(x - 12 * s, y - h * 0.74, 24 * s, 5 * s), '#f2c230', 0.2);   // 등의 노란 글씨 띠
    P.text('수사', x, y - h * 0.69, NOTO(700, 5 * s), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    // 머리 (모자)
    P.base(El(x, y - h * 0.95, 8 * s, 9 * s, 14), '#f2c4a0', 0.3); P.ink(El(x, y - h * 0.95, 8 * s, 9 * s, 14), { w: 0.8, closed: true });
    P.base(smooth([[x - 9 * s, y - h * 0.96], [x - 8 * s, y - h * 1.04], [x, y - h * 1.07], [x + 8 * s, y - h * 1.04], [x + 9 * s, y - h * 0.96]], false, 4).concat([[x + 10 * s * dir, y - h * 0.95]]), '#1e2a58', 0.3);
    // 상자 (앞으로 안고 있다): 갈색, "압수" 딱지
    const bx = x + dir * 10 * s, by = y - h * 0.62, bw = 30 * s, bh = 22 * s;
    P.wash(R(bx - bw / 2 + 3, by + 3, bw, bh), '#0a0a18', { a: 0.3, amp: 1, edge: 0 });
    fill(R(bx - bw / 2, by, bw, bh), '#c8a060', { a: 0.95 }); P.wash(R(bx - bw / 2, by, bw, bh * 0.3), '#a07840', { a: 0.4, amp: 0.4 }); P.inkRect(bx - bw / 2, by, bw, bh, { w: 0.9 });
    line([[bx - bw / 2, by + bh * 0.3], [bx + bw / 2, by + bh * 0.3]], { w: 0.7 });
    P.base(R(bx - 8 * s, by + bh * 0.45, 16 * s, 8 * s), '#f4f2ee', 0.2); P.text('압수', bx, by + bh * 0.45 + 6.5 * s, NOTO(700, 6 * s), '#c8242c', { mode: 'source-over', a: 0.98, align: 'center' });
    // 팔 (상자를 받친다)
    line([[x - 14 * s, y - h * 0.78], [bx - bw / 2 + 2 * s, by + bh - 2 * s]], { c: '#1e2a58', w: 6 * s, gap: 0, a: 1 }); line([[x + 14 * s, y - h * 0.78], [bx + bw / 2 - 2 * s, by + bh - 2 * s]], { c: '#1e2a58', w: 6 * s, gap: 0, a: 1 });
    P.base(El(bx - bw / 2 + 2 * s, by + bh, 4 * s, 3 * s, 10), '#f2c4a0', 0.2); P.base(El(bx + bw / 2 - 2 * s, by + bh, 4 * s, 3 * s, 10), '#f2c4a0', 0.2);
  }

  // ── 발표: 압수 상자 행렬 ──
  function seizedBoxes(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 511);
    // 로비: 회색 대리석. 오른쪽 회전문 밖은 희고 눈부시다
    P.wash(blobPts(), null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 358, 0); g.addColorStop(0, '#5a5e78'); g.addColorStop(0.6, '#8a8ea8'); g.addColorStop(1, '#d8dce8'); return g; } });
    // 바닥: 대리석 줄눈과 반사
    const floor = smooth([[4, 150], [120, 148], [240, 150], [354, 148], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.wash(floor, '#6a6e88', { a: 0.5, amp: 1.2, gran: 0.06 }); line([[6, 150], [352, 150]], { w: 0.8, a: 0.7 });
    for (let k = 1; k < 5; k++) line([[6, 150 + k * 18], [352, 150 + k * 18 - 2]], { c: '#4a4e68', w: 0.6, a: 0.5, gap: 0.1 });
    // 뒷벽: 회사 이름 (금속 글자), 엘리베이터 문 둘
    P.base(R(40, 30, 150, 22), '#3a3e58', 0.3); for (let k = 0; k < 4; k++) P.base(R(60 + k * 28, 36, 20, 11), '#4e5270', 0.2);   // 회사 이름 자리는 빈 판 (글자 자리만 어렴풋이)
    for (const x of [30, 110]) { fill(R(x, 70, 50, 80), '#8a8ea8', { a: 0.9 }); P.inkRect(x, 70, 50, 80, { w: 0.9 }); line([[x + 25, 70], [x + 25, 150]], { w: 0.7 }); }
    // 안내 데스크 (왼쪽 앞): 직원이 입을 가린다
    fill(R(4, 128, 70, 40), '#4a4e68', { a: 0.95 }); P.inkRect(4, 128, 70, 40, { w: 0.9 }); P.base(R(4, 128, 70, 3), '#d8c890', 0.2);
    P.base(El(40, 112, 9, 10, 14), '#fadcc2', 0.3); P.ink(El(40, 112, 9, 10, 14), { w: 0.9, closed: true }); P.base(smooth([[31, 110], [32, 100], [40, 96], [48, 100], [49, 110], [44, 104], [36, 104]], true, 3), '#2a2230', 0.3);
    P.base(smooth([[30, 128], [34, 118], [46, 118], [50, 128]], true, 2), '#f4f2ee', 0.3); P.base(El(42, 118, 5, 4, 10), '#f6d2b0', 0.2); line([[36, 120], [48, 116]], { w: 0.6 });   // 입 가린 손
    line([[35, 108], [38, 108]], { w: 1 }); line([[42, 108], [45, 108]], { w: 1 });
    // 회전문 (오른쪽): 유리와 금속 틀, 밖은 플래시
    P.wash(El(300, 100, 70, 110, 24), '#ffffff', { a: 0.55, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.ink([[250, 20], [250, 150]], { c: '#2a2a44', w: 3, gap: 0 }); P.ink([[350, 20], [350, 150]], { c: '#2a2a44', w: 3, gap: 0 }); P.ink([[250, 20], [350, 20]], { c: '#2a2a44', w: 3, gap: 0 });
    P.ink([[300, 20], [300, 150]], { c: '#2a2a44', w: 1.4, gap: 0 }); P.ink(smooth([[262, 150], [300, 128], [338, 150]], false, 4), { c: '#2a2a44', w: 1.2, gap: 0 });
    // 밖의 기자 실루엣 (유리 너머)
    for (const [x, h] of [[266, 40], [284, 46], [314, 44], [332, 38]]) { P.wash(smooth([[x - 7, 150], [x - 6, 150 - h], [x, 150 - h - 8], [x + 6, 150 - h], [x + 7, 150]], true, 3), '#8a8ea8', { a: 0.6, amp: 1, edge: 0.1 }); P.base(R(x - 4, 150 - h - 4, 8, 5), '#2a2a44', 0.3); }
    // 수사관 행렬: 앞쪽 크게, 뒤로 갈수록 작게. 회전문 쪽으로 걷는다
    carrier(P, line, fill, 100, 160, 0.72, 1, 0.3);
    carrier(P, line, fill, 150, 188, 0.92, 1, -0.3);
    carrier(P, line, fill, 212, 230, 1.2, 1, 0.4);
    // 바닥에 떨어진 서류 한 장
    P.base([[60, 206], [84, 203], [86, 216], [62, 219]], '#f4f2ee', 0.3); line([[60, 206], [84, 203], [86, 216], [62, 219], [60, 206]], { w: 0.6 }); for (let k = 0; k < 3; k++) line([[64, 208 + k * 3], [80, 207 + k * 3]], { w: 0.4, a: 0.5 });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 밖의 플래시: 제각각 번쩍인다
      for (let k = 0; k < 4; k++) { const x = [266, 284, 314, 332][k], y = 150 - [40, 46, 44, 38][k] - 2; const on = ((t * 7 + k * 1.9) % 3) < 0.25; if (!on) continue; fg.globalAlpha = 0.9; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(x + 4, y, 6, 0, 7); fg.fill(); fg.globalAlpha = 0.35; fg.beginPath(); fg.arc(x + 4, y, 22, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 회전문이 돈다 (가운데 날개 하나의 그림자가 스친다)
      const a = (t * 0.9) % Math.PI; fg.strokeStyle = 'rgba(42,42,68,0.7)'; fg.lineWidth = 1.4; fg.beginPath(); fg.moveTo(300 - Math.cos(a) * 46, 40); fg.lineTo(300 + Math.cos(a) * 46, 148); fg.stroke();
      // 엘리베이터 층 표시: 내려오는 숫자 (더 들고 내려온다)
      fg.textAlign = 'center'; fg.font = NOTO(700, 7); fg.fillStyle = '#ff7a5a'; fg.fillText(String(Math.max(1, 12 - Math.floor((t * 1.1) % 13))), 55, 66); fg.fillText(String(Math.max(1, 9 - Math.floor((t * 0.9 + 3) % 10))), 135, 66);
      // 데스크 직원의 떨리는 어깨
      fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(30, 118 + Math.sin(t * 9) * 0.6, 20, 1.5); fg.globalAlpha = 1;
    };
  }

  // ── 추가 횡령: 주차장의 차 세 대 ──
  function garageCars(canvases, dpr) {
    const { W, H, P, fill, line, fg } = common(canvases, dpr, 521);
    // 지하 주차장: 초록빛 형광등, 콘크리트
    P.wash(blobPts(), null, { a: 0.94, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#1e2a30'); g.addColorStop(0.5, '#3a4a4c'); g.addColorStop(1, '#141c20'); return g; } });
    fill(R(90, 10, 180, 5), '#eef6f0', { a: 0.9 }); P.wash(El(180, 30, 150, 24, 24), '#c8ffe0', { a: 0.25, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 형광등
    // 기둥 둘과 주차 칸 번호
    for (const x of [16, 320]) { fill(R(x, 20, 22, 150), '#4a5a5c', { a: 0.95 }); P.inkRect(x, 20, 22, 150, { w: 0.9 }); P.base(R(x, 120, 22, 14), '#f2c230', 0.2); P.base(R(x, 134, 22, 6), '#1a1a2c', 0.2); }
    P.text('B3', 27, 131, NOTO(700, 8), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' }); P.text('회장', 331, 131, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    // 바닥: 주차선 셋
    const floor = smooth([[4, 170], [120, 169], [240, 171], [354, 169], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.wash(floor, '#202a2c', { a: 0.55, amp: 1.2, gran: 0.08 }); line([[6, 170], [352, 170]], { w: 0.8, a: 0.6 });
    for (const x of [60, 150, 240, 330]) line([[x, 170], [x - 14, 232]], { c: '#e8e4c8', w: 1.6, gap: 0, a: 0.7 });
    // 덮개 쓴 차 세 대 (뒤의 둘은 덮개 그대로, 앞의 하나는 덮개가 들춰져 보닛이 보인다)
    function covered(x, y, w, h, c) {
      const body = smooth([[x, y + h], [x + 2, y + h * 0.5], [x + w * 0.2, y + h * 0.1], [x + w * 0.5, y], [x + w * 0.8, y + h * 0.1], [x + w - 2, y + h * 0.5], [x + w, y + h]], false, 6);
      P.wash(body.concat([[x + w + 6, y + h + 6], [x - 4, y + h + 6]]), '#0a0a18', { a: 0.4, amp: 1, edge: 0 });
      fill(body.concat([[x + w, y + h], [x, y + h]]), c, { a: 0.95, blooms: 1 }); line(body, { w: 1 });
      for (const u of [0.3, 0.55, 0.78]) line(smooth([[x + w * u, y + h * 0.12], [x + w * u - 4, y + h * 0.6], [x + w * u + 2, y + h]], false, 4), { w: 0.6, a: 0.5 });   // 덮개 주름
      P.base(El(x + w * 0.2, y + h + 2, 9, 4, 12), '#101018', 0.3); P.base(El(x + w * 0.8, y + h + 2, 9, 4, 12), '#101018', 0.3);   // 바퀴 밑
    }
    covered(206, 96, 110, 60, '#9aa4a8'); covered(96, 86, 100, 58, '#a8b0b4');
    // 앞의 차: 덮개가 반쯤 벗겨져 반짝이는 검은 보닛과 전조등이 드러난다
    const cx = 110, cy = 150, cw = 190, ch = 70;
    const car = smooth([[cx, cy + ch], [cx + 4, cy + ch * 0.45], [cx + cw * 0.18, cy + ch * 0.1], [cx + cw * 0.5, cy], [cx + cw * 0.82, cy + ch * 0.1], [cx + cw - 4, cy + ch * 0.45], [cx + cw, cy + ch]], false, 6);
    P.wash(car.concat([[cx + cw + 8, cy + ch + 8], [cx - 6, cy + ch + 8]]), '#0a0a18', { a: 0.5, amp: 1, edge: 0 });
    fill(car.concat([[cx + cw, cy + ch], [cx, cy + ch]]), '#141420', { a: 0.97 }); line(car, { w: 1.1 });
    P.wash(smooth([[cx + 20, cy + ch * 0.5], [cx + cw * 0.5, cy + 8], [cx + cw - 20, cy + ch * 0.5], [cx + cw * 0.5, cy + ch * 0.4]], true, 4), '#aee8ff', { a: 0.4, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 보닛의 반사
    for (const x of [cx + 30, cx + cw - 30]) { P.base(El(x, cy + ch * 0.62, 16, 7, 16), '#fff6c8', 0.3); P.ink(El(x, cy + ch * 0.62, 16, 7, 16), { w: 0.8, closed: true }); }   // 전조등
    P.base(R(cx + cw / 2 - 24, cy + ch * 0.72, 48, 12), '#1a1a2c', 0.2); P.inkRect(cx + cw / 2 - 24, cy + ch * 0.72, 48, 12, { c: '#8a8ea8', w: 0.8 }); P.base(El(cx + cw / 2, cy + ch * 0.5, 6, 6, 12), '#d8c890', 0.2);   // 그릴과 엠블럼
    // 벗겨진 덮개: 차 오른쪽 위로 들려 올라간다
    const cover = smooth([[cx + cw * 0.55, cy - 2], [cx + cw * 0.75, cy - 26], [cx + cw + 10, cy - 40], [cx + cw + 30, cy - 10], [cx + cw + 14, cy + 30], [cx + cw - 4, cy + ch * 0.45], [cx + cw * 0.82, cy + ch * 0.1]], true, 5);
    fill(cover, '#b8c0c4', { a: 0.95, blooms: 1 }); line(cover, { w: 1, closed: true });
    // 수사관: 덮개 끝을 쥐고 손전등을 비춘다 (오른쪽, 뒷모습)
    const mx = 318, my = 232;
    line([[mx - 6, my - 50], [mx - 8, my]], { c: '#1a1a2c', w: 7, gap: 0, a: 1 }); line([[mx + 6, my - 50], [mx + 10, my]], { c: '#1a1a2c', w: 7, gap: 0, a: 1 });
    const mb = smooth([[mx - 18, my - 48], [mx - 17, my - 92], [mx - 8, my - 100], [mx + 8, my - 100], [mx + 17, my - 92], [mx + 18, my - 48]], true, 4);
    fill(mb, '#1e2a58', { a: 0.95 }); line(mb, { w: 0.9, closed: true }); P.base(R(mx - 13, my - 82, 26, 6), '#f2c230', 0.2); P.text('수사', mx, my - 77, NOTO(700, 5.5), '#1a1a2c', { mode: 'source-over', a: 0.95, align: 'center' });
    P.base(El(mx, my - 108, 9, 10, 14), '#f2c4a0', 0.3); P.ink(El(mx, my - 108, 9, 10, 14), { w: 0.8, closed: true }); P.base(smooth([[mx - 10, my - 109], [mx - 8, my - 118], [mx, my - 121], [mx + 8, my - 118], [mx + 10, my - 109], [mx - 2, my - 108]], true, 3), '#1e2a58', 0.3);
    line([[mx - 16, my - 88], [cx + cw + 24, cy - 14]], { c: '#1e2a58', w: 6, gap: 0, a: 1 }); P.base(El(cx + cw + 24, cy - 14, 5, 4, 10), '#f2c4a0', 0.2);   // 덮개 쥔 팔
    line([[mx + 16, my - 86], [mx + 30, my - 110]], { c: '#1e2a58', w: 6, gap: 0, a: 1 }); P.base(El(mx + 30, my - 110, 5, 4, 10), '#f2c4a0', 0.2);   // 손전등 든 팔
    P.base(R(mx + 20, my - 120, 16, 7), '#2a2a3c', 0.3); P.ink(R(mx + 20, my - 120, 16, 7), { w: 0.7, closed: true });
    // 쪽지: "3대" 세는 수첩 (왼쪽 아래 바닥 위 손? 대신 기둥에 붙인 압수 딱지)
    P.base([[20, 60, 0], [38, 60], [38, 82], [20, 82]].map((p) => [p[0], p[1]]), '#f4f2ee', 0.3); P.text('압수', 29, 74, NOTO(700, 6), '#c8242c', { mode: 'source-over', a: 0.98, align: 'center' });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 손전등 빛: 보닛 위를 천천히 훑는다
      const u = Math.sin(t * 0.8), lx = cx + cw * 0.5 + u * 50, ly = cy + 22 + Math.cos(t * 0.8) * 8;
      const g = fg.createRadialGradient(lx, ly, 4, lx, ly, 46); g.addColorStop(0, 'rgba(255,250,220,0.75)'); g.addColorStop(0.5, 'rgba(255,250,220,0.25)'); g.addColorStop(1, 'rgba(255,250,220,0)');
      fg.fillStyle = g; fg.beginPath(); fg.ellipse(lx, ly, 56, 30, 0, 0, 7); fg.fill();
      fg.strokeStyle = 'rgba(255,250,220,0.18)'; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(mx + 20, my - 117); fg.lineTo(lx - 30, ly - 10); fg.moveTo(mx + 20, my - 114); fg.lineTo(lx - 20, ly + 20); fg.stroke();
      // 형광등이 가끔 깜빡인다
      if ((t % 5) > 4.7 && Math.floor(t * 20) & 1) { fg.globalAlpha = 0.3; fg.fillStyle = '#081014'; fg.fillRect(0, 0, W, H); fg.globalAlpha = 1; }
      // 벗겨진 덮개 끝이 펄럭인다, 세는 글자 "3대"
      fg.globalAlpha = 0.6; fg.fillStyle = '#b8c0c4'; fg.beginPath(); fg.ellipse(cx + cw + 22 + Math.sin(t * 3) * 2, cy - 16, 7, 4, 0.4, 0, 7); fg.fill(); fg.globalAlpha = 1;
      fg.textAlign = 'center'; fg.font = NOTO(900, 14); fg.fillStyle = '#ffd860'; fg.shadowColor = '#000'; fg.shadowBlur = 4;
      const n = Math.min(3, 1 + Math.floor((t % 6) / 1.6)); fg.fillText(n + '대째', 60, 206); fg.shadowBlur = 0;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.seizedBoxes = { w: 358, h: 240, setup: seizedBoxes };
  root.WCScenes.garageCars = { w: 358, h: 240, setup: garageCars };
})(typeof globalThis !== 'undefined' ? globalThis : this);
