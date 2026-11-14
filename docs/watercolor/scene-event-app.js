// 이벤트 한 컷: 손안의 화면 (새 서비스·AI 사건의 대표 그림). 수채화 펜 담채판, 358×240.
// 새 AI 공개, 새 서비스 사전 예약, 해외 기업과 제휴처럼 "모두가 이 앱을 쓴다"는 사건에 두루 쓴다.
// 읽혀야 하는 것: 손에 든 폰에서 말하는 도우미가 대답하고 쓰는 사람 수가 치솟는다. 뒤의 지하철 사람들도 모두 폰을 본다.
// 구도 (ART_RULES.md "물건 사건"): 폰과 손을 가운데에 크게. 가장 밝은 곳은 폰 화면. 뒤는 폰 불빛에 얼굴이 물든 승객들.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#22263e';

  function appScreen(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 271);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 272);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const PX = 179;   // 폰의 가운데

    // ── 지하철 안: 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.9, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 10, 0, 236); g.addColorStop(0, '#5a6a94'); g.addColorStop(0.5, '#7a86a8'); g.addColorStop(1, '#3a4270'); return g; } });
    // 창: 밤의 도시가 흐른다
    for (const x of [18, 252]) { P.base(R(x, 26, 88, 50), '#161a40', 0.6); P.inkRect(x, 26, 88, 50, { w: 1 }); for (let k = 0; k < 9; k++) P.dab(x + 8 + ((k * 23) % 74), 36 + ((k * 13) % 32), 1.2, 1.2, k % 3 ? '#fcd58e' : '#8ac8ff', 0.9); }
    line([[8, 20], [350, 19]], { w: 1.2 });
    for (const x of [60, 120, 238, 298]) { line([[x, 20], [x, 34]], { w: 0.9 }); P.ink(El(x, 39, 4, 5, 12), { c: INK, w: 1.2, closed: true }); }      // 손잡이
    // 긴 의자
    fill(R(6, 122, 346, 30), '#3f8a8a', { a: 0.8 }); line([[6, 122], [352, 122]], { w: 0.9 }); line([[6, 152], [352, 152]], { w: 0.8 });

    // ── 뒤의 승객들: 모두 폰을 본다 ──
    function rider(x, coat, hair) {
      const b = smooth([[x - 22, 152], [x - 21, 112], [x - 13, 100], [x, 97], [x + 13, 100], [x + 21, 112], [x + 22, 152]], false, 5);
      fill(b, coat, { a: 0.85 }); line(b, { w: 0.9 });
      const f = El(x, 84, 10, 12, 20);
      P.base(f, '#e8d0d0', 0.3); P.wash(f, '#8ab4f0', { a: 0.35, amp: 0.4 }); P.ink(f, { w: 0.8, closed: true });                 // 폰 불빛에 파랗게 물든 얼굴
      const h = smooth([[x - 11, 84], [x - 9, 74], [x, 70], [x + 9, 74], [x + 11, 84], [x + 6, 78], [x - 6, 78]], true, 4);
      P.base(h, hair, 0.3); P.ink(h, { w: 0.7, closed: true });
      line([[x - 5, 87], [x - 2, 88]], { w: 0.9 }); line([[x + 2, 88], [x + 5, 87]], { w: 0.9 });                                 // 내리깐 눈
      P.base(R(x - 5, 108, 10, 15), '#dfeaff', 0.3); P.inkRect(x - 5, 108, 10, 15, { w: 0.7 });
      P.base(El(x - 7, 121, 4, 3.5, 10), '#f0c8a8', 0.2); P.base(El(x + 7, 121, 4, 3.5, 10), '#f0c8a8', 0.2);
      P.wash(El(x, 106, 20, 22, 18), '#a8d0ff', { a: 0.22, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    }
    rider(46, '#8a5a7a', '#2a2030'); rider(104, '#5a6a4a', '#5a3a2a'); rider(262, '#4a5a8a', '#1c1a2c'); rider(320, '#a8683a', '#3a2a30');

    // ── 폰에서 번지는 빛 ──
    P.wash(El(PX, 116, 96, 110, 30), '#c8e4ff', { a: 0.36, mode: 'screen', amp: 3, edge: 0, gran: 0 });

    // ── 폰을 쥔 손: 뒤로 감은 손가락 ──
    for (const y of [128, 146, 164]) { const fgr = smooth([[PX + 44, y - 7], [PX + 58, y - 6], [PX + 62, y], [PX + 58, y + 7], [PX + 44, y + 7]], true, 4); P.base(fgr, '#f2c8a4', 0.3); P.wash(fgr, '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(fgr, { w: 0.9, closed: true }); }

    // ── 폰 ──
    const phone = smooth([[PX - 46, 22], [PX + 46, 22], [PX + 50, 26], [PX + 50, 206], [PX + 46, 210], [PX - 46, 210], [PX - 50, 206], [PX - 50, 26]], true, 3);
    P.base(phone, '#1c1e34', 0.5);
    const sx = PX - 44, sy = 30, sw = 88, sh = 172;
    P.base(R(sx, sy, sw, sh), '#f6f8ff', 0.4);
    P.base(R(sx, sy, sw, 20), '#18a48c', 0.3); P.text('달빛 도우미', sx + 22, sy + 14, '700 10px "Noto Sans KR", sans-serif', '#fffbe6', { mode: 'source-over', a: 0.98 });
    P.base(El(sx + 11, sy + 10, 5.5, 5.5, 14), '#ffe070', 0.2); P.base(El(sx + 13.4, sy + 8.4, 5, 5, 14), '#18a48c', 0.2);
    // 내가 보낸 말
    const b1 = smooth([[sx + 24, sy + 28], [sx + 84, sy + 28], [sx + 84, sy + 46], [sx + 24, sy + 46]], true, 3);
    P.base(b1, '#3f6fd8', 0.4); P.text('내일 뭐 오를까?', sx + 81, sy + 41, '700 8.5px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', a: 0.98, align: 'right' });
    // 도우미의 얼굴과 대답
    P.base(El(sx + 13, sy + 64, 9, 9, 18), '#fff2c0', 0.3); P.inkCircle(sx + 13, sy + 64, 9, { w: 0.9 });
    P.dab(sx + 10, sy + 62.5, 1.1, 1.5, INK, 1); P.dab(sx + 16, sy + 62.5, 1.1, 1.5, INK, 1); P.ink(smooth([[sx + 9.6, sy + 67], [sx + 13, sy + 69.4], [sx + 16.4, sy + 67]], false, 4), { c: INK, w: 0.9, gap: 0 });
    line([[sx + 13, sy + 55], [sx + 13, sy + 51]], { w: 0.9 }); P.dab(sx + 13, sy + 50, 1.6, 1.6, '#ff6b5e', 1);
    const b2 = smooth([[sx + 26, sy + 54], [sx + 84, sy + 54], [sx + 84, sy + 96], [sx + 26, sy + 96]], true, 3);
    P.base(b2, '#e6ecf8', 0.4); P.ink(b2, { c: '#aab4d0', w: 0.7, closed: true });
    P.text('그걸 알면 제가', sx + 30, sy + 68, '700 8.5px "Noto Sans KR", sans-serif', INK, { a: 0.95 });
    P.text('여기 있겠어요?', sx + 30, sy + 80, '700 8.5px "Noto Sans KR", sans-serif', INK, { a: 0.95 });
    // 쓰는 사람 수 (숫자는 frame에서 오른다)
    P.base(R(sx + 6, sy + 106, sw - 12, 38), '#101430', 0.4); P.inkRect(sx + 6, sy + 106, sw - 12, 38, { w: 0.8 });
    P.text('지금 쓰는 사람', sx + 11, sy + 118, '700 8px "Noto Sans KR", sans-serif', '#aab4e0', { mode: 'source-over', a: 0.95 });
    // 입력 칸
    P.base(smooth([[sx + 6, sy + 152], [sx + 66, sy + 152], [sx + 66, sy + 166], [sx + 6, sy + 166]], true, 3), '#e6ecf8', 0.3);
    P.base(El(sx + 76, sy + 159, 7, 7, 14), '#18a48c', 0.2); P.ink([[sx + 73, sy + 159], [sx + 79, sy + 159]], { c: '#ffffff', w: 1.2, gap: 0 }); P.ink([[sx + 76.5, sy + 156.4], [sx + 79, sy + 159], [sx + 76.5, sy + 161.6]], { c: '#ffffff', w: 1.2, gap: 0 });
    P.wash([[sx + 10, sy], [sx + 22, sy], [sx - 4, sy + sh], [sx - 16, sy + sh]], '#ffffff', { a: 0.18, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });   // 유리의 반짝임
    P.ink(phone, { c: '#05061a', w: 1.5, closed: true }); P.inkRect(sx, sy, sw, sh, { c: '#05061a', w: 0.8 });

    // ── 폰 앞의 엄지와 손바닥, 소매 ──
    const palm = smooth([[PX - 50, 150], [PX - 62, 158], [PX - 66, 184], [PX - 54, 214], [PX - 24, 236], [PX + 44, 236], [PX + 52, 212], [PX + 50, 206], [PX - 50, 206]], true, 4);
    P.base(palm, '#f6d2b0', 0.4); P.wash(smooth([[PX - 62, 170], [PX - 54, 214], [PX - 24, 236], [PX + 10, 236], [PX - 30, 214], [PX - 50, 190]], true, 4), '#d89a78', { a: 0.4, amp: 0.5 }); P.ink(palm, { w: 1, closed: true });
    const thumb = smooth([[PX - 56, 172], [PX - 60, 156], [PX - 50, 142], [PX - 30, 136], [PX - 18, 142], [PX - 22, 152], [PX - 38, 156], [PX - 44, 176]], true, 5);
    P.base(thumb, '#f8d8b8', 0.3); P.wash(smooth([[PX - 56, 172], [PX - 44, 176], [PX - 38, 156], [PX - 46, 160]], true, 3), '#d89a78', { a: 0.3, amp: 0.4 }); P.ink(thumb, { w: 1, closed: true });
    P.base(smooth([[PX - 30, 138], [PX - 20, 142], [PX - 23, 149], [PX - 32, 146]], true, 3), '#fdeee0', 0.2); P.ink(smooth([[PX - 30, 138], [PX - 20, 142], [PX - 23, 149], [PX - 32, 146]], true, 3), { w: 0.6, closed: true, a: 0.7 });
    const cuff = [[PX - 30, 232], [PX + 50, 230], [PX + 56, 244], [PX - 34, 244]];
    P.base(cuff, '#ee8430', 0.6); line(cuff.concat([cuff[0]]), { w: 1 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 13);
    const won = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 쓰는 사람 수가 쉬지 않고 오른다
      const n = 1203441 + Math.floor((t % 20) * 3187);
      fg.textAlign = 'right'; fg.textBaseline = 'alphabetic'; fg.font = '700 15px "Noto Sans KR", sans-serif';
      fg.fillStyle = '#6af0b8'; fg.shadowColor = '#3ad898'; fg.shadowBlur = 5; fg.fillText(won(n), sx + sw - 11, sy + 138);
      fg.shadowBlur = 0;
      if (Math.floor(t * 2.2) & 1) { fg.fillStyle = '#ff6b5e'; fg.beginPath(); fg.moveTo(sx + 12, sy + 137); fg.lineTo(sx + 16, sy + 130); fg.lineTo(sx + 20, sy + 137); fg.closePath(); fg.fill(); }
      // 입력 칸의 깜빡이는 줄
      if (Math.floor(t * 1.8) & 1) { fg.fillStyle = INK; fg.fillRect(sx + 12, sy + 155, 1.2, 8); }
      // 화면에서 떠오르는 하트
      for (let k = 0; k < 5; k++) {
        const u = (t * 0.28 + k * 0.2) % 1, x = sx + sw + 16 + Math.sin(u * 7 + k * 2) * 7, y = sy + 96 - u * 80, s = 2.4 + (k % 3);
        fg.globalAlpha = Math.sin(u * Math.PI) * 0.9; fg.fillStyle = k & 1 ? '#ff6b8a' : '#ffb04a';
        fg.beginPath(); fg.moveTo(x, y + s); fg.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.3); fg.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s); fg.fill();
      }
      fg.globalAlpha = 1;
      // 도우미가 눈을 깜빡인다
      if ((t % 3.6) > 3.45) { fg.fillStyle = '#fff2c0'; fg.fillRect(sx + 8, sy + 60, 10, 4); fg.strokeStyle = INK; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(sx + 9, sy + 62.6); fg.lineTo(sx + 11.4, sy + 62.6); fg.moveTo(sx + 15, sy + 62.6); fg.lineTo(sx + 17.4, sy + 62.6); fg.stroke(); }
      // 뒤 승객들의 폰이 번갈아 밝아진다
      [46, 104, 262, 320].forEach((x, i) => { fg.globalAlpha = 0.25 + 0.25 * Math.sin(t * 1.3 + i * 1.7); fg.fillStyle = '#ffffff'; fg.fillRect(x - 4, 109, 8, 13); });
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.appScreen = { w: 358, h: 240, setup: appScreen };
})(typeof globalThis !== 'undefined' ? globalThis : this);
