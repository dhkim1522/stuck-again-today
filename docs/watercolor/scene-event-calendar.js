// 이벤트 한 컷: 몰디브 직항 노선 (전용 그림, new-route). 수채화 펜 담채판, 358×240.
//   vacationCalendar: 회색 사무실 벽의 7월 달력에 색색의 포스트잇 "휴가!!" "연차" "나도"가 늘어났다. 야자수 낙서까지.
//   오른쪽 아래 주황 소매의 손에 든 폰에는 항공권 앱: ICN → MLE 직항, "매진 · 10분 만에 완판", 빈자리 알림 대기 1,204명.
// 읽혀야 하는 것: ① 달력에 붙은 휴가 포스트잇 여럿 ② 폰의 "매진" ③ 회색 사무실.
// 구도 (ART_RULES.md "틀 안의 틀"): 달력이 화면 왼쪽 3분의 2, 폰이 오른쪽. 가장 밝은 곳은 포스트잇. 항공사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;
  const rot = (pts, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };

  function vacationCalendar(canvases, dpr) {
    const W = 358, H = 240, seed = 931;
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

    // ── 회색 사무실: 파티션 벽, 왼쪽 가장자리의 모니터 뒷면, 아래 책상 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 0, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#c9ccd2'); g.addColorStop(0.82, '#b4b8c0'); g.addColorStop(0.85, '#7a7e86'); g.addColorStop(1, '#5e626a'); return g; } });
    for (let k = 0; k < 9; k++) line([[4, 24 + k * 22], [354, 24 + k * 22]], { c: '#8a8e98', w: 0.6, a: 0.22, gap: 0.3, wob: 0.8 });   // 파티션 천의 결
    fill(R(2, 30, 20, 150), '#3a3c46', { a: 0.9 }); line(R(2, 30, 20, 150), { w: 0.9, closed: true });   // 모니터 뒷면
    fill(R(4, 182, 44, 12), '#8a8e98', { a: 0.6 }); line([[4, 194], [48, 194]], { w: 0.8, a: 0.5 });     // 모니터 받침
    line([[4, 200], [354, 198]], { w: 0.8, a: 0.4, c: '#3a3c46' });                                           // 책상 모서리

    // ── 벽 달력: 위 사진(파란 바다)과 7월 칸 ──
    const CX0 = 40, CY0 = 8, CW = 176, CH = 192;
    P.wash(R(CX0 + 4, CY0 + 6, CW, CH), '#2a2a3a', { a: 0.3, amp: 1.5, edge: 0 });
    P.base(R(CX0, CY0, CW, CH), '#fbfaf5', 0.4); line(R(CX0, CY0, CW, CH), { w: 1, closed: true });
    // 스프링 고리
    for (let k = 0; k < 9; k++) { const x = CX0 + 12 + k * 19; line(El(x, CY0, 2.2, 3, 10), { w: 0.8, closed: true, c: '#5a5a6a' }); }
    // 사진: 바다 (달력 위 4분의 1)
    const PX0 = CX0 + 6, PY0 = CY0 + 6, PW = CW - 12, PH = 44;
    P.base(R(PX0, PY0, PW, PH), '#bfe3ee', 0.2);
    P.wash(R(PX0, PY0, PW, PH), '#4aa8c8', { a: 0.7, amp: 0.6, edge: 0.2, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(0, PY0, 0, PY0 + PH); g.addColorStop(0, '#9ad8f0'); g.addColorStop(0.45, '#cdeef4'); g.addColorStop(0.5, '#1f9cc0'); g.addColorStop(1, '#0e6a98'); return g; } });
    P.wash(El(PX0 + 30, PY0 + 34, 26, 6, 16), '#f6e8c0', { a: 0.8, amp: 0.6, edge: 0.2 });   // 모래톱
    { const tx = PX0 + 34, ty = PY0 + 30; line([[tx, ty], [tx + 4, ty - 16]], { w: 1.2, c: '#5a3a1a', gap: 0 }); for (let k = 0; k < 5; k++) { const a = -1.6 + k * 0.55; line(smooth([[tx + 4, ty - 16], [tx + 4 + Math.cos(a) * 9, ty - 16 + Math.sin(a) * 6], [tx + 4 + Math.cos(a) * 13, ty - 12 + Math.sin(a) * 9]], false, 2), { w: 1, c: '#2a7a4a', gap: 0 }); } }   // 야자수
    for (let k = 0; k < 4; k++) { const hx = PX0 + 90 + k * 18, hy = PY0 + 24; fill(smooth([[hx - 5, hy + 2], [hx - 5, hy - 2], [hx, hy - 6], [hx + 5, hy - 2], [hx + 5, hy + 2]], true, 2), '#c8a060', { a: 0.9 }); line([[hx, hy + 2], [hx, hy + 8]], { w: 1, c: '#5a3a1a', gap: 0 }); }   // 수상 방갈로
    P.text('7월', CX0 + 8, PY0 + PH + 14, NOTO(700, 11), '#2a2436', { mode: 'source-over', a: 0.95 });
    P.text('JULY', CX0 + 32, PY0 + PH + 14, NOTO(500, 6), '#7a7a8a', { mode: 'source-over', a: 0.8 });
    // 칸: 7×5
    const GX = CX0 + 6, GY = PY0 + PH + 20, GWc = PW / 7, GHc = (CH - (GY - CY0) - 6) / 5;
    const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
    DAYS.forEach((d, i) => P.text(d, GX + i * GWc + GWc / 2, GY - 2, NOTO(700, 5), i === 0 ? '#c8242c' : i === 6 ? '#2a5ac8' : '#5a5a6a', { mode: 'source-over', a: 0.9, align: 'center' }));
    for (let r = 0; r <= 5; r++) line([[GX, GY + r * GHc], [GX + PW, GY + r * GHc]], { w: 0.5, a: 0.45, c: '#8a8a9a', gap: 0.1 });
    for (let c = 0; c <= 7; c++) line([[GX + c * GWc, GY], [GX + c * GWc, GY + 5 * GHc]], { w: 0.5, a: 0.45, c: '#8a8a9a', gap: 0.1 });
    for (let d = 1; d <= 31; d++) { const i = d + 1, r = Math.floor(i / 7), c = i % 7; P.text(String(d), GX + c * GWc + 2.5, GY + r * GHc + 7, NOTO(500, 5), c === 0 ? '#c8242c' : c === 6 ? '#2a5ac8' : '#3a3a4a', { mode: 'source-over', a: 0.85 }); }
    // 빨간 펜 동그라미와 선: 휴가 기간 표시 셋
    const circ = (d) => { const i = d + 1, r = Math.floor(i / 7), c = i % 7; return [GX + c * GWc + GWc / 2, GY + r * GHc + GHc / 2]; };
    for (const [a, b] of [[14, 18], [21, 25], [28, 31]]) { const p = circ(a), q = circ(b); line(El(p[0], p[1], GWc * 0.45, GHc * 0.42, 16), { w: 1.1, closed: true, c: '#d8343c', gap: 0.08, wob: 0.7 }); line([[p[0] + 6, p[1] + 2], [q[0] + 6, q[1] + 2]], { w: 1.1, c: '#d8343c', gap: 0.05, wob: 0.8 }); line(smooth([[q[0] + 2, q[1] - 2], [q[0] + 6, q[1] + 2], [q[0] + 2, q[1] + 6]], false, 2), { w: 1.1, c: '#d8343c', gap: 0 }); }

    // ── 포스트잇 여섯 (색색, 조금씩 기울어짐): 휴가 글과 야자수 낙서 ──
    function note(x, y, a, col, lines, palm) {
      const w = 40, h = 34, cx = x + w / 2, cy = y + h / 2;
      P.wash(rot(R(x + 2, y + 3, w, h), cx, cy, a), '#2a2a3a', { a: 0.3, amp: 1, edge: 0 });
      const sq = rot(R(x, y, w, h), cx, cy, a); P.base(sq, col, 0.4); P.wash(sq, col, { a: 0.35, amp: 0.5, edge: 0.3, gran: 0.05 });
      P.wash(rot(R(x, y, w, 6), cx, cy, a), '#ffffff', { a: 0.25, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });   // 풀 띠
      line(sq, { w: 0.6, closed: true, a: 0.5 });
      P.ctx.save(); P.ctx.translate(cx, cy); P.ctx.rotate(a); P.ctx.translate(-cx, -cy);
      lines.forEach((s, i) => P.text(s, cx, y + 15 + i * 11, GAEGU(700, i === 0 ? 10 : 8), '#2a2436', { mode: 'source-over', a: 0.95, align: 'center' }));
      if (palm) { const tx = x + w - 9, ty = y + h - 4; P.ink([[tx, ty], [tx + 2, ty - 9]], { c: '#4a3a2a', w: 1, gap: 0 }); for (let k = 0; k < 4; k++) { const an = -2.3 + k * 0.6; P.ink([[tx + 2, ty - 9], [tx + 2 + Math.cos(an) * 6, ty - 9 + Math.sin(an) * 4]], { c: '#2a7a4a', w: 1, gap: 0 }); } }
      P.ctx.restore();
    }
    note(CX0 + 112, GY - 4, 0.08, '#fff07a', ['휴가!!', '7/14~18'], true);
    note(CX0 + 10, GY + 42, -0.1, '#ffb4c8', ['연차 5일', '사유: 바다'], false);
    note(CX0 + 128, GY + 56, 0.14, '#b4f0c8', ['나도 감', '옆자리?'], true);
    note(CX0 + 66, GY + 86, -0.06, '#b8d8ff', ['부장님도', '몰디브…'], false);
    note(CX0 - 12, CY0 + 8, 0.2, '#ffd27a', ['표 샀음', '10분 컷'], true);
    note(CX0 + CW - 30, CY0 + 60, -0.16, '#e8c8ff', ['대기 중', 'ㅠㅠ'], false);

    // ── 오른쪽 아래: 폰을 든 오른손, 항공권 앱 ──
    const px = 246, py = 64, pw = 92, ph = 164;
    const PHb = [[px - 3, py + 10], [px + 7, py - 2], [px + pw - 7, py - 2], [px + pw + 3, py + 10], [px + pw + 3, py + ph - 10], [px + pw - 7, py + ph + 2], [px + 7, py + ph + 2], [px - 3, py + ph - 10]];
    P.wash(smooth(PHb.map(([x, y]) => [x + 5, y + 7]), true, 3), '#1a1a26', { a: 0.4, amp: 1.5, edge: 0 });
    fill(smooth(PHb, true, 3), '#1c1a26', { a: 0.97 }); line(smooth(PHb, true, 3), { w: 1.2, closed: true });
    const sx = px + 5, sy = py + 6, sw = pw - 10, sh = ph - 12;
    P.base(R(sx, sy, sw, sh), '#f7f8fc', 0.3);
    P.text('09:12', sx + 4, sy + 8, NOTO(700, 5.5), '#2a2436', { mode: 'source-over', a: 0.9 }); P.base(R(sx + sw - 14, sy + 3, 10, 4), '#2a2436', 0.1);
    P.base(R(sx, sy + 12, sw, 12), '#1f5ab8', 0.2); P.text('항공권', sx + 4, sy + 21, NOTO(700, 6.5), '#ffffff', { mode: 'source-over', a: 1 });
    P.text('ICN', sx + 4, sy + 42, NOTO(700, 12), '#1a1a2c', { mode: 'source-over', a: 1 }); P.text('MLE', sx + sw - 4, sy + 42, NOTO(700, 12), '#1a1a2c', { mode: 'source-over', a: 1, align: 'right' });
    line([[sx + 30, sy + 38], [sx + sw - 30, sy + 38]], { w: 0.8, a: 0.6, c: '#5a5a6a', gap: 0 });
    { const ax = sx + sw / 2, ay = sy + 38; fill(smooth([[ax - 5, ay + 2], [ax - 5, ay - 2], [ax + 1, ay - 2], [ax + 4, ay - 5], [ax + 6, ay - 4], [ax + 4, ay], [ax + 6, ay + 4], [ax + 4, ay + 5], [ax + 1, ay + 2]], true, 2), '#1f5ab8', { a: 0.95 }); }   // 작은 비행기
    P.text('직항 · 첫 비행', sx + sw / 2, sy + 52, NOTO(500, 5.5), '#5a5a6a', { mode: 'source-over', a: 0.9, align: 'center' });
    P.base(R(sx + 4, sy + 60, sw - 8, 30), '#fde8ea', 0.2); line(R(sx + 4, sy + 60, sw - 8, 30), { w: 0.8, closed: true, c: '#c8242c', a: 0.8 });
    P.text('매 진', sx + sw / 2, sy + 78, NOTO(700, 15), '#c8242c', { mode: 'source-over', a: 1, align: 'center' });
    P.text('10분 만에 완판', sx + sw / 2, sy + 87, NOTO(500, 5.5), '#c8242c', { mode: 'source-over', a: 0.95, align: 'center' });
    for (let k = 0; k < 3; k++) { P.base(R(sx + 4, sy + 98 + k * 11, sw - 8, 8), '#eceef4', 0.15); P.base(R(sx + 8, sy + 100 + k * 11, 30 - k * 6, 3), '#b8bcc8', 0.1); P.text('매진', sx + sw - 8, sy + 105 + k * 11, NOTO(500, 5), '#9a9aa8', { mode: 'source-over', a: 0.9, align: 'right' }); }   // 다음 날들도 매진
    P.base(R(sx + 4, sy + sh - 22, sw - 8, 16), '#1f5ab8', 0.2); P.text('빈자리 알림 받기', sx + sw / 2, sy + sh - 13, NOTO(700, 6), '#ffffff', { mode: 'source-over', a: 1, align: 'center' });
    P.text('대기', sx + 6, sy + sh - 2, NOTO(500, 5), '#5a5a6a', { mode: 'source-over', a: 0.9 });   // 숫자는 frame
    P.wash([[sx + 50, sy], [sx + 62, sy], [sx + 16, sy + sh], [sx + 4, sy + sh]], '#ffffff', { a: 0.1, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
    { const SK = '#f2c6a2', SKD = '#d49878';
      const palm = smooth([[px + pw - 10, py + ph - 16], [px + pw + 2, py + ph - 30], [px + pw + 24, py + ph - 40], [px + pw + 26, py + ph - 10], [px + pw + 22, H + 4], [px + pw - 20, H + 4], [px + pw - 26, py + ph - 2]], true, 4);
      P.base(palm, SK, 0.5); P.wash(palm, SKD, { a: 0.3, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(px + pw, py + ph - 30, px + pw + 26, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(palm, { w: 1, closed: true });
      const thumb = smooth([[px + pw - 6, py + ph - 20], [px + pw - 18, py + ph - 46], [px + pw - 22, py + ph - 62], [px + pw - 14, py + ph - 68], [px + pw - 4, py + ph - 54], [px + pw + 2, py + ph - 30]], true, 4);
      P.base(thumb, SK, 0.5); P.wash(thumb, SKD, { a: 0.25, amp: 0.6, edge: 0.3 }); line(thumb, { w: 1, closed: true }); line(smooth([[px + pw - 12, py + ph - 64], [px + pw - 8, py + ph - 62]], false, 2), { w: 0.7, a: 0.6 });
      for (let k = 0; k < 4; k++) { const fy = py + 60 + k * 24, f = smooth([[px + 2, fy], [px - 9, fy - 2], [px - 13, fy + 6], [px - 8, fy + 14], [px + 2, fy + 13]], true, 3); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line([[px - 10, fy + 3], [px - 8, fy + 8]], { w: 0.6, a: 0.5 }); }
      const cuff = smooth([[px + pw - 24, H + 2], [px + pw - 16, py + ph + 6], [px + pw + 28, py + ph - 4], [px + pw + 40, H + 2]], true, 3); fill(cuff, '#e88a3a', { a: 0.95 }); line(cuff, { w: 1, closed: true });
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 대기 번호가 올라간다
      { const n = 1204 + Math.floor(t * 7); fg.font = NOTO(700, 7); fg.fillStyle = '#c8242c'; fg.textAlign = 'left'; fg.fillText(n.toLocaleString('ko-KR') + '명', sx + 20, sy + sh - 2); }
      // "매진"이 번쩍 (옅게)
      if (Math.floor(t * 1.6) & 1) { fg.globalAlpha = 0.22; fg.fillStyle = '#ffffff'; fg.fillRect(sx + 4, sy + 60, sw - 8, 30); fg.globalAlpha = 1; }
      // 포스트잇 귀퉁이가 에어컨 바람에 들썩
      [[CX0 + 150, GY + 26], [CX0 + 48, GY + 72], [CX0 + 166, GY + 86]].forEach(([x, y], i) => { const d = Math.max(0, Math.sin(t * 2.2 + i * 1.3)) * 3; fg.globalAlpha = 0.35; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x + 6, y - d - 1); fg.lineTo(x + 6, y + 4); fg.fill(); fg.globalAlpha = 1; });
      // 형광등 떨림 (벽 윗부분)
      if (((t + 3) % 9) < 0.14) { fg.globalAlpha = 0.12; fg.fillStyle = '#ffffff'; fg.fillRect(0, 0, W, H); fg.globalAlpha = 1; }
      // 엄지가 화면을 톡톡 (새로고침)
      { const d = ((t % 2.6) < 0.2) ? 2 : 0; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.fillRect(px + pw - 20, py + ph - 66 + d, 12, 3); fg.globalAlpha = 1; }
      // 달력 사진의 바다가 반짝
      for (let i = 0; i < 5; i++) { fg.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2.5 + i * 1.7); fg.fillStyle = '#ffffff'; fg.fillRect(PX0 + 70 + i * 18 + Math.sin(t + i) * 3, PY0 + 30 + (i % 2) * 5, 4, 1); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.vacationCalendar = { w: 358, h: 240, setup: vacationCalendar };
})(typeof globalThis !== 'undefined' ? globalThis : this);
