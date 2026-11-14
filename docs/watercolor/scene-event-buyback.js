// 이벤트 한 컷: 자사주 소각 (전용 그림). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 저녁 사옥 마당, 드럼통 속 불길에 "주권" 종이가 타들어 가고 양복 소매의 손이 한 장을 더 던져 넣는다. 뒤 창문 안에서 직원 둘이 내다본다("우리 성과급은?").
// 구도 (ART_RULES.md "물건 사건"): 드럼통과 불을 화면 가운데 아래에 크게. 가장 밝은 곳은 불. 손과 종이는 오른쪽 위에서 들어온다. 뒤는 어두운 벽과 불빛에 물든 창 둘.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a1c24';

  function burnDrum(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 451);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 452);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const dx = 150, dy = 128;                                  // 드럼통 윗면의 가운데

    // ── 저녁 마당: 불에서 멀수록 짙은 남색. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(dx, dy - 20, 30, dx, dy - 20, 280); g.addColorStop(0, '#9a5a3c'); g.addColorStop(0.45, '#4a2c44'); g.addColorStop(1, '#141230'); return g; } });
    // 사옥 벽: 벽돌 결과 창 둘
    for (let y = 20; y < 150; y += 11) for (let x = (y / 11 & 1) ? 10 : 22; x < 350; x += 24) { if (P.r() < 0.4) P.inkRect(x, y, 22, 9, { c: '#3a2434', w: 0.5, a: 0.5, wob: 0.3 }); }
    fill(R(6, 150, 346, 5), '#5a4050', { a: 0.8 }); line([[6, 155], [352, 155]], { w: 0.9 });
    function win(x, y) {
      P.base(R(x, y, 56, 46), '#f8e8b0', 0.5); P.wash(R(x, y, 56, 46), '#e8b868', { a: 0.4, amp: 0.5 });
      // 내다보는 직원 둘: 창턱에 턱을 괸 두 얼굴
      for (const [fx, c] of [[x + 18, '#2a2230'], [x + 40, '#5a3a2a']]) {
        const f = El(fx, y + 30, 8, 9, 16); P.base(f, '#f6d2b0', 0.3); P.ink(f, { w: 0.8, closed: true });
        const h = smooth([[fx - 8, y + 30], [fx - 7, y + 22], [fx, y + 19], [fx + 7, y + 22], [fx + 8, y + 30], [fx + 3, y + 26], [fx - 3, y + 26]], true, 3); P.base(h, c, 0.3); P.ink(h, { w: 0.6, closed: true });
        P.dab(fx - 3, y + 31, 1, 1.3, INK, 1); P.dab(fx + 3, y + 31, 1, 1.3, INK, 1); line([[fx - 2, y + 36], [fx + 2, y + 36]], { w: 0.8 });
        P.base(El(fx - 5, y + 42, 3.5, 2.5, 10), '#f6d2b0', 0.2); P.base(El(fx + 5, y + 42, 3.5, 2.5, 10), '#f6d2b0', 0.2);                            // 괸 손
      }
      P.inkRect(x, y, 56, 46, { w: 1.2 }); line([[x + 28, y], [x + 28, y + 46]], { w: 0.8 }); line([[x, y + 23], [x + 56, y + 23]], { w: 0.8 });
      fill(R(x - 3, y + 46, 62, 4), '#8a7080', { a: 0.8 });
    }
    win(44, 62);
    P.base(R(250, 62, 56, 46), '#2a1c34', 0.5); P.inkRect(250, 62, 56, 46, { w: 1.2 }); line([[278, 62], [278, 108]], { w: 0.8 }); line([[250, 85], [306, 85]], { w: 0.8 }); fill(R(247, 108, 62, 4), '#8a7080', { a: 0.8 });   // 불 꺼진 창
    // 말풍선: 창 안에서
    const bub = smooth([[38, 42], [118, 42], [118, 60], [84, 60], [78, 67], [76, 60], [38, 60]], true, 2);
    P.base(bub, '#fbf8f1', 0.4); P.ink(bub, { w: 0.8, closed: true }); P.text('우리 성과급은?', 78, 55, '700 8px "Noto Sans KR", sans-serif', INK, { a: 0.95, align: 'center' });
    // 바닥: 불빛이 어린다
    const floor = smooth([[4, 156], [120, 155], [240, 157], [354, 155], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.wash(floor, '#1c1430', { a: 0.5, amp: 1.2, gran: 0.06 });
    P.wash(El(dx, 216, 110, 18, 24), '#ff9a4a', { a: 0.25, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    // 박수 치는 주주들 (왼쪽, 작게, 실루엣)
    for (const [x, y, r] of [[36, 176, 9], [62, 182, 10], [330, 180, 10]]) {
      const sh = smooth([[x - r * 2, 244], [x - r * 1.8, y + r * 2], [x - r, y + r * 1.2], [x + r, y + r * 1.2], [x + r * 1.8, y + r * 2], [x + r * 2, 244]], false, 5);
      P.base(sh, '#1a1428', 0.6); P.base(El(x, y, r, r * 1.15, 16), '#120e1c', 0.5);
      P.ink(smooth([[x - r, y], [x - r * 0.7, y - r * 0.9], [x, y - r * 1.15], [x + r * 0.7, y - r * 0.9], [x + r, y]], false, 5), { c: '#ffb070', w: 1, gap: 0.05, a: 0.8 });
      P.ink(smooth([[x - r * 1.6, y + r * 2.4], [x - r * 0.4, y + r * 1.4]], false, 3), { c: '#1a1428', w: 5, gap: 0, a: 1 }); P.ink(smooth([[x + r * 1.6, y + r * 2.4], [x + r * 0.4, y + r * 1.4]], false, 3), { c: '#1a1428', w: 5, gap: 0, a: 1 });
      P.base(El(x, y + r * 1.4, 4, 4, 10), '#e8b894', 0.3);
    }

    // ── 드럼통 ──
    const body = [[dx - 54, dy], [dx + 54, dy], [dx + 50, 238], [dx - 50, 238]];
    P.base(body, '#4a5068', 0.6); P.wash(body, '#2a2c48', { a: 0.6, amp: 1, gran: 0.1 });
    P.wash([[dx - 20, dy], [dx + 24, dy], [dx + 20, 238], [dx - 16, 238]], '#ff9a4a', { a: 0.35, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });   // 불빛을 받은 앞면
    P.wash([[dx + 24, dy], [dx + 54, dy], [dx + 50, 238], [dx + 20, 238]], '#141230', { a: 0.5, amp: 1 });                                      // 그늘
    for (const y of [dy + 30, dy + 72]) { fill([[dx - 53, y], [dx + 53, y], [dx + 53, y + 6], [dx - 53, y + 6]], '#5a6080', { a: 0.9 }); line([[dx - 53, y], [dx + 53, y]], { w: 0.8 }); line([[dx - 53, y + 6], [dx + 53, y + 6]], { w: 0.8 }); }
    line([[dx - 54, dy], [dx - 50, 238]], { w: 1.1 }); line([[dx + 54, dy], [dx + 50, 238]], { w: 1.1 });
    // 녹 자국과 글자
    for (const [x, y] of [[dx - 40, dy + 50], [dx + 30, dy + 90], [dx - 10, dy + 100]]) P.wash(El(x, y, 7, 10, 12), '#8a4a2a', { a: 0.5, amp: 1.5, blooms: 1 });
    P.text('소각', dx, dy + 60, '700 13px "Noto Sans KR", sans-serif', '#f6e8c0', { mode: 'source-over', a: 0.55, align: 'center' });
    // 윗면 (테두리만, 안은 불). 안에 타다 만 종이 뭉치
    P.base(El(dx, dy, 54, 14, 30), '#1c0e10', 0.5);
    P.ctx.save(); P.ctx.beginPath(); P.ctx.ellipse(dx, dy, 52, 13, 0, 0, 7); P.ctx.clip();
    for (const [px, py, w, h, r] of [[dx - 24, dy + 4, 26, 12, -0.3], [dx + 2, dy + 6, 24, 11, 0.4], [dx - 10, dy - 2, 20, 10, 0.1]]) {
      const pts = R(-w / 2, -h / 2, w, h).map(([x, y]) => [px + x * Math.cos(r) - y * Math.sin(r), py + x * Math.sin(r) + y * Math.cos(r)]);
      P.base(pts, '#f0e4c4', 0.5); P.wash(pts, '#3a1c14', { a: 0.55, amp: 2, blooms: 2, gran: 0.1 }); P.ink(pts, { c: '#1c0e10', w: 0.8, closed: true, a: 0.8 });
    }
    P.ctx.restore();
    P.ink(El(dx, dy, 54, 14, 30), { w: 1.2, closed: true });
    // 타다 만 종이 조각 (통 가장자리에 걸림)
    const scrap = smooth([[dx - 46, dy - 4], [dx - 30, dy - 10], [dx - 22, dy - 2], [dx - 34, dy + 4]], true, 3);
    P.base(scrap, '#e8d8b8', 0.4); P.wash(scrap, '#5a3020', { a: 0.5, amp: 1, blooms: 1 }); P.ink(scrap, { w: 0.6, closed: true });

    // ── 던져 넣는 손: 오른쪽 위에서, 양복 소매와 주권 한 장 ──
    const sleeve = smooth([[362, 20], [330, 30], [290, 52], [258, 76], [250, 92], [262, 104], [290, 86], [330, 60], [364, 48]], true, 5);
    P.base(sleeve, '#2a2c48', 0.7); P.wash(sleeve, '#15162e', { a: 0.4, amp: 0.8 }); P.ink(sleeve, { w: 1, closed: true });
    P.base(smooth([[266, 74], [258, 76], [250, 92], [262, 104], [270, 98]], true, 3), '#f6f6fa', 0.4); line(smooth([[266, 74], [258, 76], [250, 92], [262, 104]], false, 4), { w: 0.8 });   // 셔츠 소맷단
    const hand = smooth([[256, 92], [242, 96], [226, 106], [222, 118], [232, 124], [248, 118], [260, 108]], true, 4);
    P.base(hand, '#f6d2b0', 0.4); P.wash(smooth([[232, 124], [248, 118], [260, 108], [252, 106], [238, 114]], true, 3), '#d89a78', { a: 0.35, amp: 0.4 }); P.ink(hand, { w: 1, closed: true });
    P.base(El(252, 112, 3.5, 3.5, 10), '#f6d2b0', 0.2);
    // 주권 증서: 손끝에서 통으로 떨어지는 중
    const cert = [[196, 104], [240, 96], [246, 126], [202, 134]];
    P.wash([[200, 108], [244, 100], [250, 130], [206, 138]], '#0e0810', { a: 0.35, amp: 1, edge: 0.1 });
    P.base(cert, '#f4ecd0', 0.5); P.ink(cert.concat([cert[0]]), { w: 1 }); P.ink([[200, 108], [236, 101], [241, 122], [206, 129], [200, 108]], { c: '#8a6a3a', w: 0.6, a: 0.8 });
    const g = P.ctx; g.save(); g.translate(203, 117); g.rotate(-0.17); g.fillStyle = '#4a2a6c'; g.globalAlpha = 0.95; g.font = '700 9px "Noto Sans KR", sans-serif'; g.fillText('주권', 1, 0);
    g.font = '500 5px "Noto Sans KR", sans-serif'; g.fillStyle = INK; g.fillText('보통주 1주', 1, 8); g.restore();
    P.base(El(234, 120, 4, 4, 12), '#d8403c', 0.3);

    // ── 움직이는 것: 불길, 불티, 타는 종이 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 45);
    const vn = root.WC.vn1, rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    function tongue(x0, y0, h, w, ph, c, a) {
      fg.fillStyle = c; fg.globalAlpha = a; fg.beginPath(); fg.moveTo(x0 - w, y0);
      const tipx = x0 + (vn(ph) - 0.5) * w * 1.4, tipy = y0 - h * (0.8 + 0.4 * vn(ph * 1.7 + 3));
      fg.bezierCurveTo(x0 - w * 1.1, y0 - h * 0.45, tipx - w * 0.5, tipy + h * 0.3, tipx, tipy);
      fg.bezierCurveTo(tipx + w * 0.5, tipy + h * 0.3, x0 + w * 1.1, y0 - h * 0.45, x0 + w, y0); fg.closePath(); fg.fill();
    }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 불빛이 벽과 사람에게 일렁인다
      const flick = 0.75 + 0.25 * vn(t * 7);
      fg.globalAlpha = 0.1 * flick; const gl = fg.createRadialGradient(dx, dy - 10, 10, dx, dy - 10, 200); gl.addColorStop(0, '#ffb060'); gl.addColorStop(1, 'rgba(255,176,96,0)'); fg.fillStyle = gl; fg.fillRect(0, 0, W, H);
      // 불길: 뒤 넓은 것부터 앞 밝은 것까지
      fg.save(); fg.globalCompositeOperation = 'lighter';
      tongue(dx + 6, dy + 2, 78 * flick, 34, t * 2.1, '#c83a1c', 0.55);
      tongue(dx - 18, dy + 2, 60 * flick, 24, t * 2.6 + 9, '#f06a1c', 0.6);
      tongue(dx + 22, dy + 2, 54 * flick, 20, t * 2.3 + 4, '#f06a1c', 0.6);
      tongue(dx - 2, dy + 2, 44 * flick, 18, t * 3.1 + 7, '#ffb030', 0.75);
      tongue(dx + 12, dy + 2, 30 * flick, 11, t * 3.7 + 2, '#fff0a0', 0.85);
      fg.restore(); fg.globalAlpha = 1;
      // 불티
      for (let k = 0; k < 22; k++) {
        const u = (t * (0.25 + rnd(k) * 0.3) + rnd(k + 9)) % 1, x = dx - 30 + rnd(k + 20) * 60 + Math.sin(u * 9 + k) * 10, y = dy - 10 - u * 120;
        fg.globalAlpha = (1 - u) * 0.9; fg.fillStyle = k % 3 ? '#ffd060' : '#ff7a3a'; fg.beginPath(); fg.arc(x, y, 1 + (1 - u) * 1.2, 0, 7); fg.fill();
      }
      fg.globalAlpha = 1;
      // 연기
      for (let k = 0; k < 5; k++) { const u = (t * 0.12 + k / 5) % 1; fg.globalAlpha = (1 - u) * 0.18; fg.fillStyle = '#d8d0e0'; fg.beginPath(); fg.arc(dx + Math.sin(u * 5 + k * 2) * 18 + 10, dy - 60 - u * 70, 8 + u * 22, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 통 속의 종이가 불빛에 벌겋게 달아오른다
      fg.save(); fg.beginPath(); fg.ellipse(dx, dy, 52, 13, 0, 0, 7); fg.clip();
      fg.globalAlpha = 0.25 + 0.2 * flick; fg.fillStyle = '#ff7a30'; fg.fillRect(dx - 54, dy - 14, 108, 28);
      fg.restore(); fg.globalAlpha = 1;
      // 창 안의 눈이 깜빡인다
      if ((t % 3.1) > 2.95) { fg.fillStyle = '#f6d2b0'; fg.fillRect(56, 90, 12, 5); fg.fillRect(78, 90, 12, 5); fg.strokeStyle = INK; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(58, 93); fg.lineTo(66, 93); fg.moveTo(80, 93); fg.lineTo(88, 93); fg.stroke(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.burnDrum = { w: 358, h: 240, setup: burnDrum };
})(typeof globalThis !== 'undefined' ? globalThis : this);
