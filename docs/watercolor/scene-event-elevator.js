// 이벤트 한 컷: 내려가는 엘리베이터 (대선 테마주의 해명 단계. "올라간 계단을 엘리베이터로 내려온다"). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 엘리베이터 안의 주인공(주황 겉옷, 빨간 헤드폰)이 폰을 내려다본다. 머리 위 층 표시는 쉬지 않고 내려가고, 폰의 선은 파랗게 떨어진다.
// 구도 (ART_RULES.md "사람 사건"): 주인공을 허리 위로 크게, 가운데. 가장 밝은 곳은 폰 불빛을 받은 얼굴. 뒤는 차가운 쇠 벽과 층 표시.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2838';

  function elevatorDown(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 431);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 432);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const cx = 179;

    // ── 엘리베이터 안: 쇠 벽. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.12, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#7a8498'); g.addColorStop(0.45, '#a8b0c0'); g.addColorStop(1, '#5a6278'); return g; } });
    // 벽의 이음새와 손잡이 봉
    for (const x of [60, 300]) line([[x, 10], [x, 232]], { c: '#4a5268', w: 1, a: 0.6 });
    line([[8, 24], [350, 24]], { c: '#4a5268', w: 1, a: 0.6 });
    fill(R(8, 150, 342, 7), '#c8ccd8', { a: 0.6 }); line([[8, 150], [350, 150]], { w: 0.9 }); line([[8, 157], [350, 157]], { w: 0.7 });
    for (const x of [40, 320]) { fill(R(x - 3, 157, 6, 10), '#8a90a4', { a: 0.7 }); }
    // 쇠 벽의 흐릿한 비침 (주인공의 그림자)
    P.wash(smooth([[cx - 60, 230], [cx - 56, 120], [cx - 30, 70], [cx + 30, 70], [cx + 56, 120], [cx + 60, 230]], true, 5), '#3a4058', { a: 0.3, amp: 3, blooms: 2, gran: 0.1 });
    // 층 표시판 (숫자는 frame에서)
    P.wash(El(cx, 40, 50, 24, 20), '#ff8a6a', { a: 0.18, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.base(R(cx - 36, 28, 72, 26), '#0e1020', 0.5); P.inkRect(cx - 36, 28, 72, 26, { c: '#05061a', w: 1.2 });
    P.ink([[cx - 35, 29], [cx + 35, 29]], { c: '#8a8ea8', w: 0.8, gap: 0 });
    // 버튼판 (오른쪽): 불 켜진 버튼 하나 (1층)
    P.base(R(318, 100, 24, 60), '#c0c6d4', 0.4); P.inkRect(318, 100, 24, 60, { w: 0.8 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const bx = 324 + c * 12, by = 108 + r * 13; P.base(El(bx, by, 4, 4, 12), r === 3 && c === 0 ? '#ffd060' : '#eef0f6', 0.2); P.ink(El(bx, by, 4, 4, 12), { w: 0.5, closed: true, a: 0.8 }); }
    P.text('열림', 330, 158, '500 5px "Noto Sans KR", sans-serif', INK, { a: 0.7, align: 'center' });

    // ── 폰 불빛 ──
    P.wash(El(cx, 150, 90, 100, 30), '#b8d8ff', { a: 0.3, mode: 'screen', amp: 3, edge: 0, gran: 0 });

    // ── 주인공: 어깨가 처진 채 폰을 본다 ──
    const body = smooth([[cx - 74, 244], [cx - 72, 200], [cx - 62, 168], [cx - 40, 150], [cx - 14, 142], [cx + 14, 142], [cx + 40, 150], [cx + 62, 168], [cx + 72, 200], [cx + 74, 244]], false, 6);
    P.base(body, '#ee8430', 0.6); P.wash(smooth([[cx + 20, 142], [cx + 40, 150], [cx + 62, 168], [cx + 72, 200], [cx + 74, 244], [cx + 30, 244], [cx + 34, 190]], true, 4), '#c05a1c', { a: 0.45, amp: 1, gran: 0.05 });
    P.wash(smooth([[cx - 40, 150], [cx - 14, 142], [cx + 14, 142], [cx + 10, 166], [cx - 10, 166]], true, 4), '#ffd0a0', { a: 0.35, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 폰 빛을 받은 가슴
    line(body, { w: 1.1 });
    // 후드 끈과 지퍼
    line([[cx, 160], [cx, 236]], { w: 0.8, a: 0.7 }); for (const dx of [-10, 10]) { line(smooth([[cx + dx, 150], [cx + dx * 1.3, 180], [cx + dx * 1.1, 204]], false, 5), { c: '#f6f0e0', w: 1.6, gap: 0, a: 0.95 }); P.dab(cx + dx * 1.1, 206, 1.8, 1.8, '#f6f0e0', 1); }
    // 목에 건 빨간 헤드폰
    const band = smooth([[cx - 30, 152], [cx - 20, 164], [cx, 170], [cx + 20, 164], [cx + 30, 152]], false, 6);
    P.ink(band, { c: '#d8403c', w: 5, gap: 0, a: 1, wob: 0.3 }); P.ink(band, { c: INK, w: 0.6, a: 0.6 });
    for (const dx of [-30, 30]) { const cup = El(cx + dx, 150, 8, 10, 16); P.base(cup, '#d8403c', 0.3); P.wash(cup, '#8a2a28', { a: 0.4, amp: 0.4 }); P.ink(cup, { w: 0.9, closed: true }); P.base(El(cx + dx, 150, 4, 5.5, 12), '#2a2230', 0.2); }
    // 목
    fill(smooth([[cx - 14, 120], [cx + 14, 120], [cx + 16, 148], [cx - 16, 148]], true, 3), '#f2c4a0', { a: 0.6 });
    // 얼굴: 살짝 숙여 폰을 본다 (정면)
    const face = smooth([[cx - 28, 86], [cx - 20, 72], [cx, 66], [cx + 20, 72], [cx + 28, 86], [cx + 28, 110], [cx + 20, 130], [cx, 138], [cx - 20, 130], [cx - 28, 110]], true, 5);
    P.base(face, '#fadcc2', 0.5); P.wash(face, '#f4b894', { a: 0.18, amp: 0.5 });
    P.wash(smooth([[cx - 28, 100], [cx - 24, 128], [cx - 12, 138], [cx + 12, 138], [cx + 24, 128], [cx + 28, 100], [cx + 12, 122], [cx - 12, 122]], true, 4), '#c8e0ff', { a: 0.4, mode: 'screen', amp: 0.8, edge: 0, gran: 0 });   // 아래에서 올라온 폰 빛
    P.wash(smooth([[cx - 28, 86], [cx - 20, 72], [cx, 66], [cx + 20, 72], [cx + 28, 86], [cx + 20, 92], [cx - 20, 92]], true, 4), '#d89a78', { a: 0.25, amp: 0.5 });                                            // 이마 쪽 그늘
    line(face, { w: 1, closed: true });
    // 머리: 짧은 검은 머리
    // 귀
    for (const dx of [-29, 29]) { P.base(El(cx + dx, 100, 4, 6, 12), '#f2c4a0', 0.3); P.ink(El(cx + dx, 100, 4, 6, 12), { w: 0.7, closed: true }); }
    // 머리: 짧은 검은 머리, 앞머리가 이마를 덮는다
    const hair = smooth([[cx - 31, 98], [cx - 32, 74], [cx - 22, 56], [cx, 49], [cx + 22, 56], [cx + 32, 74], [cx + 31, 98], [cx + 27, 82], [cx + 18, 78], [cx + 8, 83], [cx - 2, 78], [cx - 12, 83], [cx - 22, 79], [cx - 27, 84]], true, 4);
    P.base(hair, '#2a2230', 0.6); P.wash(hair, '#15101c', { a: 0.4, amp: 0.6 }); P.ink(hair, { w: 1, closed: true });
    P.ink(smooth([[cx - 14, 60], [cx - 2, 56], [cx + 12, 60]], false, 4), { c: '#5a4a60', w: 1.4, gap: 0, a: 0.8 });
    // 내리깐 눈(윗눈꺼풀 선 아래 눈동자가 반쯤), 걱정스러운 눈썹, 꾹 다문 입 (눈 깜빡임은 frame에서)
    for (const dx of [-12, 12]) {
      line([[cx + dx - 6, 96], [cx + dx + 6, 96]], { w: 1.3, a: 0.95 });
      P.dab(cx + dx + (dx < 0 ? 1 : -1), 98.5, 2.6, 2, INK, 1);
      line([[cx + dx - 7 * Math.sign(dx), 88], [cx + dx + 6 * Math.sign(dx), 85]], { w: 1.1, a: 0.8 });
    }
    line(smooth([[cx - 7, 127], [cx, 125], [cx + 7, 127]], false, 4), { c: '#8a3a3a', w: 1.3, gap: 0 });
    P.dab(cx - 18, 112, 4, 2.4, '#f28f80', 0.4); P.dab(cx + 18, 112, 4, 2.4, '#f28f80', 0.4);

    // ── 폰과 두 손 ──
    const px = cx, py = 190;
    const phone = smooth([[px - 36, py - 24], [px + 36, py - 24], [px + 40, py - 20], [px + 40, py + 54], [px - 40, py + 54], [px - 40, py - 20]], true, 2);
    P.base(phone, '#1c1e34', 0.5);
    const sx = px - 33, sy = py - 20, sw = 66, sh = 80;
    P.base(R(sx, sy, sw, sh), '#eef4ff', 0.3);
    P.text('달빛고무', sx + 5, sy + 12, '700 8px "Noto Sans KR", sans-serif', INK, { a: 0.95 });
    P.text('-29.8%', sx + 5, sy + 26, '700 12px "Noto Sans KR", sans-serif', '#2f5fb8', { a: 0.98 });
    P.text('하한가', sx + 44, sy + 12, '700 7px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.98 });
    P.base(R(sx + 41, sy + 5, 22, 9), '#2f5fb8', 0.2); P.text('하한가', sx + 52, sy + 12, '700 7px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });
    P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 0.8 }); P.ink(phone, { c: '#05061a', w: 1.4, closed: true });
    for (const s of [-1, 1]) {
      // 폰 옆을 감싼 손: 뒤로 돌아간 손가락 셋과 앞의 엄지
      for (let k = 0; k < 3; k++) { const fy = py + 14 + k * 13; const f = smooth([[px + s * 38, fy - 5], [px + s * 50, fy - 5], [px + s * 54, fy], [px + s * 50, fy + 5], [px + s * 38, fy + 5]], true, 3); P.base(f, '#f2c8a4', 0.3); P.wash(f, '#d89a78', { a: 0.3, amp: 0.3 }); P.ink(f, { w: 0.8, closed: true }); }
      const palm = smooth([[px + s * 40, py + 48], [px + s * 58, py + 44], [px + s * 66, py + 70], [px + s * 54, py + 100], [px + s * 24, py + 100], [px + s * 30, py + 60]], true, 4);
      P.base(palm, '#f6d2b0', 0.4); P.wash(smooth([[px + s * 58, py + 60], [px + s * 54, py + 100], [px + s * 36, py + 100], [px + s * 44, py + 66]], true, 3), '#d89a78', { a: 0.35, amp: 0.4 }); P.ink(palm, { w: 1, closed: true });
      const thumb = smooth([[px + s * 36, py + 52], [px + s * 34, py + 36], [px + s * 24, py + 30], [px + s * 16, py + 36], [px + s * 24, py + 50], [px + s * 30, py + 58]], true, 4);
      P.base(thumb, '#f8d8b8', 0.3); P.ink(thumb, { w: 0.9, closed: true });
    }

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 43);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 층 표시: 29층에서 쉬지 않고 내려가 1층에 닿으면 다시
      const floor = Math.max(1, 29 - Math.floor((t * 2.2) % 31));
      fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.font = '700 17px "Noto Sans KR", sans-serif';
      fg.fillStyle = '#ff7a5a'; fg.shadowColor = '#ff5a3a'; fg.shadowBlur = 6; fg.fillText(String(floor), cx + 10, 42);
      if (floor > 1 && Math.floor(t * 4) & 1) { fg.beginPath(); fg.moveTo(cx - 22, 36); fg.lineTo(cx - 10, 36); fg.lineTo(cx - 16, 48); fg.closePath(); fg.fill(); }
      fg.shadowBlur = 0;
      // 폰의 선이 계단처럼 떨어진다
      fg.strokeStyle = '#2f5fb8'; fg.lineWidth = 1.6; fg.lineJoin = 'round'; fg.beginPath();
      const steps = 8, prog = (t * 0.5) % 1;
      for (let k = 0; k <= steps; k++) { const u = k / steps, x = sx + 5 + u * 56, y = sy + 36 + Math.min(u, prog + 0.12) * 34 + (k % 2) * 2; if (k === 0) fg.moveTo(x, y); else { fg.lineTo(x, y); } }
      fg.stroke();
      fg.fillStyle = '#2f5fb8'; fg.beginPath(); fg.arc(sx + 5 + 56, sy + 36 + Math.min(1, prog + 0.12) * 34, 2, 0, 7); fg.fill();
      // 눈을 깜빡인다
      if ((t % 4.2) > 4.05) { fg.fillStyle = '#fadcc2'; fg.fillRect(cx - 20, 94, 16, 8); fg.fillRect(cx + 4, 94, 16, 8); fg.strokeStyle = INK; fg.lineWidth = 1.3; fg.beginPath(); fg.moveTo(cx - 18, 97); fg.lineTo(cx - 6, 97); fg.moveTo(cx + 6, 97); fg.lineTo(cx + 18, 97); fg.stroke(); }
      // 식은땀
      const u = (t * 0.4) % 1;
      fg.globalAlpha = u < 0.8 ? 0.9 : (1 - u) * 4.5; fg.fillStyle = '#cfe8ff'; fg.beginPath(); fg.ellipse(cx + 24, 84 + u * 24, 1.6, 2.6, 0, 0, 7); fg.fill();
      fg.globalAlpha = 1;
      // 내려가는 느낌: 벽의 밝은 띠가 위로 흐른다
      fg.globalAlpha = 0.08; fg.fillStyle = '#ffffff'; const by = 232 - ((t * 60) % 226); fg.fillRect(8, by, 342, 10); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.elevatorDown = { w: 358, h: 240, setup: elevatorDown };
})(typeof globalThis !== 'undefined' ? globalThis : this);
