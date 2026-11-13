// 이벤트 한 컷: 아이돌 열애설 (소문). 수채화 펜 담채판, 358×240.
// 도트판(docs/pixel/scene-event-rumor-window.js)과 같은 사건, 같은 구도: 밤 골목에서 카페 창 너머로 본 두 사람과 몰래 찍는 사람.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#43323c';

  function smooth(pts, closed, k) { // 점들을 부드러운 곡선으로 잇는다
    k = k || 6;
    const n = pts.length, out = [], at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  function radial(cx, cy, r0, r1, inner, outer) {
    return (t) => { const g = t.createRadialGradient(cx, cy, r0, cx, cy, r1); g.addColorStop(0, inner); g.addColorStop(1, outer); return g; };
  }

  function rumorWin(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 191);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 192);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));

    // ── 벽: 가장자리는 칠하지 않은 종이로 남긴다 ──
    const blob = smooth([[8, 16], [90, 5], [200, 9], [300, 4], [351, 12], [354, 120], [350, 230], [220, 236], [100, 233], [10, 235], [4, 120]], true, 8);
    P.wash(blob, '#c7928a', { a: 0.55, amp: 3, seg: 9, blooms: 3 });
    for (let y = 8, k = 0; y < 214; y += 9, k++) for (let x = (k & 1) ? 2 : 12; x < 350; x += 20) {
      if (x > 6 && x < 268 && y > 2 && y < 216 && !(x > 258 || y > 204)) continue; // 창과 차양 뒤는 건너뛴다
      const q = P.r();
      if (q < 0.5) P.inkRect(x, y, 18, 7, { c: '#8a5c5e', w: 0.55, a: 0.55, wob: 0.4 });
      if (q < 0.14) P.wash(R(x, y, 18, 7), '#b0685e', { a: 0.4, amp: 0.6 });
    }
    // 길
    P.wash(R(4, 216, 350, 20), '#b9b2cc', { a: 0.5, amp: 1.5 });
    line([[6, 216], [352, 216]], { w: 0.8 });
    for (let x = 20; x < 350; x += 30) line([[x, 217], [x - 3, 236]], { w: 0.5, a: 0.5 });
    // 홈통, 전단
    fill(R(272, 4, 7, 212), '#9496b6', { a: 0.75 });
    line([[272, 4], [272, 216]]); line([[279, 4], [279, 216]]); line([[270, 84], [281, 84]], { w: 1.4 }); line([[270, 170], [281, 170]], { w: 1.4 });
    fill(R(292, 92, 24, 30), '#e8e0d0', { a: 0.5 }); P.inkRect(292, 92, 24, 30, { w: 0.7 });
    line([[296, 99], [312, 99]], { c: '#b86a70', w: 1.2 }); line([[296, 105], [308, 105]], { w: 0.5 }); line([[296, 110], [312, 110]], { w: 0.5 }); line([[296, 115], [306, 115]], { w: 0.5 });
    // 돌출 간판
    line([[279, 44], [301, 44], [301, 50]], { w: 1.2 });
    fill(El(301, 69, 19, 19, 30), '#5a3438', { a: 0.9 }); P.base(El(301, 69, 15, 15, 26), '#f2e6cc', 0.5); P.wash(El(301, 69, 12.5, 12.5, 24), '#6a4040', { a: 0.85, amp: 0.5 });
    P.ink(El(301, 69, 19, 19, 30), { c: INK, w: 0.9, closed: true });
    P.base([[293, 66], [307, 66], [305, 76], [295, 76]], '#f6ecd6', 0.4); P.ink(smooth([[307, 68], [311, 69], [310, 73], [306, 73]], false), { c: '#f6ecd6', w: 1.3, gap: 0, a: 1 });
    P.ink([[297, 62], [296, 59]], { c: '#f6ecd6', w: 1, gap: 0, a: 1 }); P.ink([[302, 62], [303, 59]], { c: '#f6ecd6', w: 1, gap: 0, a: 1 });

    // ── 차양 ──
    P.base(R(10, 10, 258, 30), null, 1);
    for (let k = 0; k < 14; k++) {
      const x0 = 12 + k * 18.2, x1 = x0 + 18.2, red = !(k & 1);
      const q = [[x0 + 2 - k * 0.2, 12], [x1 + 2 - k * 0.2, 12], [x1, 32], [x0, 32]];
      if (red) P.wash(q, '#cc443c', { a: 0.85, amp: 0.8, seg: 5 }); else P.wash([[x0, 24], [x1, 24], [x1, 32], [x0, 32]], '#cfc6de', { a: 0.4, amp: 0.8 });
      const sc = smooth([[x0, 32], [x0 + 4, 39], [x0 + 9, 41], [x0 + 14, 39], [x1, 32]], false, 4);
      P.base(sc.concat([[x1, 32], [x0, 32]]), null, 0.4);
      if (red) P.wash(sc, '#b4383a', { a: 0.85, amp: 0.5 }); else P.wash(sc, '#cfc6de', { a: 0.45, amp: 0.5 });
      line(sc, { w: 0.8 }); line([[x0 + 2 - k * 0.2, 12], [x0, 32]], { w: 0.6, a: 0.7 });
    }
    line([[12, 12], [268, 12]], { w: 1.1 }); line([[12, 32], [267, 32]], { w: 0.7 }); line([[268, 12], [267, 32]], { w: 0.8 });
    // 화단
    fill(R(16, 184, 248, 6), '#d2c6cc', { a: 0.6 }); P.inkRect(16, 184, 248, 6, { w: 0.8 });
    fill(R(26, 196, 228, 18), '#a85c38', { a: 0.85, blooms: 1 }); P.inkRect(26, 196, 228, 18, { w: 0.9 });
    for (let x = 54; x < 250; x += 28) line([[x, 197], [x, 213]], { w: 0.5, a: 0.6 });

    // ── 밤: 창에서 멀수록 짙어지는 남색 ──
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 5, gran: 0.06, edge: 0.3, grad: radial(140, 124, 78, 262, 'rgba(84,72,140,0.16)', 'rgba(30,32,88,0.97)') });

    // ── 창 안 ──
    const win = R(28, 48, 224, 128);
    P.base(win, null, 0.5);
    P.wash(win, null, { a: 0.88, amp: 0.8, edge: 0.2, blooms: 3, gran: 0.2, grad: radial(140, 74, 10, 178, 'rgba(255,238,168,0.22)', '#e2832e') });
    P.wash(R(28, 136, 224, 40), '#b66a34', { a: 0.5, amp: 0.8 });
    line([[28, 136], [252, 136]], { w: 0.6, a: 0.7 }); for (let x = 40; x < 252; x += 18) line([[x, 137], [x, 154]], { w: 0.45, a: 0.5 });
    // 선반과 병
    fill(R(32, 96, 34, 4), '#8a4e34'); P.inkRect(32, 96, 34, 4, { w: 0.6 });
    [['#3f8a68', 14], ['#f2efe4', 8], ['#c84848', 12], ['#e8b860', 9]].forEach(([c, h], i) => { fill(R(35 + i * 8, 96 - h, 6, h), c, { a: 0.8 }); P.inkRect(35 + i * 8, 96 - h, 6, h, { w: 0.5 }); });
    // 액자, 칠판
    fill(R(116, 54, 18, 22), '#f4ead4', { a: 0.3 }); P.wash(R(119, 64, 12, 8), '#6aa0a8', { a: 0.6, amp: 0.5 }); P.dab(126, 60, 2.5, 2.5, '#f08a50', 0.8); P.inkRect(116, 54, 18, 22, { w: 0.9 });
    fill(R(200, 60, 44, 36), '#24463e', { a: 0.92 }); P.inkRect(200, 60, 44, 36, { c: '#5a3a30', w: 1.8 });
    [[[206, 68], [212, 68]], [[218, 68], [238, 68]], [[218, 75], [234, 75]], [[206, 83], [238, 83]], [[206, 90], [228, 90]]].forEach((l) => P.ink(l, { c: '#dcead8', w: 1, a: 0.85, gap: 0.05 }));
    // 등
    line([[140, 48], [140, 60]]);
    P.base(El(141, 76, 15, 5, 16), '#fffbe6', 0.5);
    fill([[126, 73], [132, 60], [150, 60], [156, 73]], '#4c2f3c', { a: 0.92 }); line([[126, 73], [132, 60], [150, 60], [156, 73], [126, 73]]);
    // 유리의 글자
    P.text('커피', 34, 68, '700 17px Gaegu, "Noto Sans KR", sans-serif', '#fff8e0', { mode: 'source-over', a: 0.95 });
    P.ink([[34, 72], [62, 72]], { c: '#fff8e0', w: 1.2, gap: 0, a: 0.95 });

    // ── 남자 (모자, 마스크, 남색 후드) ──
    const bodyM = [[56, 178], [57, 140], [62, 122], [74, 110], [92, 108], [112, 116], [124, 130], [128, 150], [130, 178]];
    fill(bodyM, '#3f4f96', { a: 0.88, blooms: 1 });
    P.wash([[56, 178], [57, 140], [62, 122], [74, 110], [84, 110], [80, 178]], '#283064', { a: 0.5, amp: 0.8 });       // 등 쪽 그늘
    const hood = smooth([[64, 114], [72, 100], [86, 98], [94, 108], [90, 120], [74, 124]], true, 4);
    fill(hood, '#34407e', { a: 0.9 }); line(hood.concat([hood[0]]));
    line(bodyM, { w: 1 });
    line([[98, 114], [100, 136]], { c: '#e8e4dc', w: 1.2, gap: 0 }); line([[104, 116], [105, 132]], { c: '#e8e4dc', w: 1.2, gap: 0 });
    fill([[90, 100], [104, 104], [104, 116], [90, 114]], '#eab892', { a: 0.6 });                                          // 목
    const faceM = smooth([[84, 74], [100, 70], [116, 74], [120, 84], [122, 94], [118, 106], [108, 114], [96, 112], [86, 104], [82, 90]], true, 5);
    P.base(faceM, '#f9d8bc', 0.4); P.wash(faceM, '#f2b48c', { a: 0.25, amp: 0.5 });
    P.wash([[84, 76], [92, 76], [92, 104], [86, 104], [82, 90]], '#d8946c', { a: 0.4, amp: 0.5 });                        // 뒤통수 쪽 그늘
    line(faceM.concat([faceM[0]]), { w: 0.9 });
    fill([[79, 78], [90, 76], [90, 97], [84, 101], [78, 91]], '#1f1a2c', { a: 0.95 });                                    // 뒷머리
    P.base(El(91, 93, 3, 4.5, 12), '#f2c4a2', 0.3); P.ink(El(91, 93, 3, 4.5, 12), { w: 0.7, closed: true });
    const mask = [[100, 92], [122, 88], [127, 97], [122, 108], [110, 114], [100, 106]];
    P.base(mask, '#fbf9f2', 0.5); P.wash([[100, 100], [124, 100], [122, 108], [110, 114], [100, 106]], '#c9cbdc', { a: 0.35, amp: 0.5 });
    line(mask.concat([mask[0]]), { w: 0.9 }); line([[103, 98], [123, 95]], { w: 0.5, a: 0.6 }); line([[103, 104], [121, 102]], { w: 0.5, a: 0.6 });
    line([[100, 93], [92, 90]], { w: 0.6 }); line([[100, 105], [92, 96]], { w: 0.6 });
    const cap = smooth([[77, 81], [79, 67], [91, 58], [108, 58], [118, 66], [121, 79]], false, 5).concat([[100, 81]]);
    fill(cap, '#2c356c', { a: 0.92 }); P.wash([[82, 70], [92, 60], [104, 60], [96, 70]], '#6a78b8', { a: 0.35, amp: 0.6, mode: 'source-over' });
    line(cap.concat([cap[0]]), { w: 1 });
    const brim = [[106, 76], [136, 78], [139, 82], [110, 84]];
    fill(brim, '#1d2450', { a: 0.95 }); line(brim.concat([brim[0]]), { w: 0.9 });

    // ── 여자 (긴 머리, 분홍 겉옷) ──
    const hairW = smooth([[180, 64], [190, 56], [206, 56], [218, 64], [224, 82], [224, 112], [228, 150], [210, 154], [205, 122], [198, 100], [192, 84]], true, 5);
    fill(hairW, '#8e4c3a', { a: 0.9, blooms: 1 });
    const bodyW = [[166, 178], [168, 138], [178, 122], [196, 116], [214, 120], [228, 134], [232, 178]];
    fill(bodyW, '#f08c9e', { a: 0.82, blooms: 1 });
    P.wash([[214, 120], [228, 134], [232, 178], [214, 178], [210, 140]], '#c8607c', { a: 0.45, amp: 0.8 });
    line(bodyW, { w: 1 });
    P.base([[184, 118], [197, 118], [190, 136]], '#fbf6ec', 0.4); line([[184, 118], [190, 136], [197, 118]], { w: 0.8 });
    line([[190, 136], [190, 176]], { w: 0.6, a: 0.7 }); [144, 154, 164].forEach((y) => P.dab(188, y, 1.4, 1.4, '#fff3d6', 0.9));
    fill(smooth([[183, 100], [196, 102], [198, 120], [185, 119]], true, 3), '#f2c4a0', { a: 0.45 });                                        // 목
    const faceW = smooth([[179, 66], [190, 64], [198, 76], [198, 94], [190, 104], [180, 106], [172, 100], [170, 94], [165, 87], [171, 80], [173, 72]], true, 5);
    P.base(faceW, '#fadcc2', 0.4); P.wash(faceW, '#f4b894', { a: 0.2, amp: 0.5 });
    P.wash(smooth([[176, 100], [184, 104], [192, 102], [196, 94], [190, 100], [182, 102]], true, 4), '#dc9a78', { a: 0.35, amp: 0.4 });
    line(faceW.concat([faceW[0]]), { w: 0.9 });
    const bangs = smooth([[174, 71], [183, 59], [199, 54], [214, 60], [223, 78], [222, 102], [209, 106], [203, 88], [195, 75], [183, 72]], true, 5);
    fill(bangs, '#7c3f32', { a: 0.92 }); line(bangs.concat([bangs[0]]), { w: 0.8 });
    line(hairW.slice(4, 40), { w: 0.9 });
    [[[208, 70], [214, 96], [214, 140]], [[216, 78], [220, 110], [222, 146]], [[204, 96], [208, 124], [210, 148]]].forEach((l) => P.ink(smooth(l, false, 5), { c: '#5a2e30', w: 0.7, a: 0.8 }));
    P.ink(smooth([[202, 62], [212, 72], [216, 92]], false, 5), { c: '#d99a66', w: 1.6, a: 0.7, gap: 0 });
    P.dab(181, 93, 4.5, 2.6, '#f28f80', 0.6);
    P.dab(196, 74, 2.2, 1.6, '#f6d050', 0.95);

    // ── 탁자와 그 위 ──
    fill(R(28, 154, 224, 9), '#c98048', { a: 0.85 }); fill(R(28, 163, 224, 13), '#7c4434', { a: 0.9 });
    line([[28, 154], [252, 154]], { w: 0.9 }); line([[28, 163], [252, 163]], { w: 0.7 });
    const armM = smooth([[100, 144], [112, 137], [124, 144], [130, 156], [124, 163], [104, 163]], true, 4);
    fill(armM, '#3f4f96', { a: 0.9 }); line(armM.concat([armM[0]]), { w: 0.9 });
    P.base(El(132, 157, 5, 4.5, 12), '#f6cba6', 0.3); P.ink(El(132, 157, 5, 4.5, 12), { w: 0.7, closed: true });
    P.base(R(138, 148, 13, 14), '#fbf9f2', 0.4); P.wash(R(146, 149, 5, 13), '#c9cbdc', { a: 0.35, amp: 0.4 }); P.inkRect(138, 148, 13, 14, { w: 0.9 });
    P.ink(smooth([[151, 151], [156, 153], [155, 158], [151, 159]], false, 4), { w: 0.9 });
    fill(R(158, 142, 6, 12), '#9ad0d8', { a: 0.7 }); P.inkRect(158, 142, 6, 12, { w: 0.6 }); line([[161, 142], [161, 130]], { c: '#3a7a48', w: 0.9 });
    P.dab(161, 127, 3.2, 3.2, '#f6688a', 0.85); P.dab(161, 127, 1.1, 1.1, '#ffe070', 1); P.dab(164, 135, 2, 1.2, '#58a058', 0.8);
    const armW = smooth([[190, 144], [180, 141], [173, 152], [173, 163], [180, 166], [192, 164]], true, 4);
    fill(armW, '#f08c9e', { a: 0.88 }); line(armW.concat([armW[0]]), { w: 0.9 });
    P.base(El(171, 160, 4.5, 4.5, 12), '#f8d2b0', 0.3); P.ink(El(171, 160, 4.5, 4.5, 12), { w: 0.7, closed: true });
    P.base(R(160, 144, 10, 22), '#eef6f6', 0.4); P.wash(R(160, 152, 10, 14), '#b9763f', { a: 0.8, amp: 0.5 }); P.inkRect(160, 144, 10, 22, { w: 0.8 });
    line([[164, 146], [169, 132]], { c: '#d8404c', w: 1.4, gap: 0 });

    // ── 창틀, 유리의 반짝임 ──
    [[28, 48], [200, 48]].forEach(([x, y], i) => P.wash([[x + 30, y], [x + 38, y], [x + 8 - i * 4, y + 128], [x - i * 4, y + 128]], '#ffffff', { a: 0.16, mode: 'source-over', amp: 0.6, edge: 0, gran: 0 }));
    for (const q of [R(21, 41, 238, 7), R(21, 176, 238, 7), R(21, 41, 7, 142), R(252, 41, 7, 142)]) fill(q, '#74463a', { a: 0.92 });
    P.inkRect(21, 41, 238, 142, { w: 1.3 }); P.inkRect(28, 48, 224, 128, { w: 1 });
    P.wash(R(22, 34, 236, 9), '#2c2a66', { a: 0.5, amp: 1 });                                                             // 차양 그늘

    // ── 화단의 풀과 꽃 ──
    for (let i = 0; i < 7; i++) P.foliage(42 + i * 33, 189 - (i % 2) * 2, 19, 9, { greens: ['#bcd47c', '#72ae5c', '#2f7a52', '#1e5648'], n: 16, inkC: '#35543f', opaque: true });
    for (let i = 0; i < 20; i++) {
      const x = 30 + P.r() * 220, y = 181 + P.r() * 12, c = ['#ff7a8a', '#ffd860', '#fbf9f2'][i % 3];
      P.base(El(x, y, 2, 2, 8), c, 0.3);
    }

    // ── 줄 전구 ──
    const wireY = (x) => 12 + (x - 268) * 0.13 + 16 * ((x - 268) / 90) * (1 - (x - 268) / 90);
    const wr = []; for (let x = 268; x <= 358; x += 6) wr.push([x, wireY(x)]);
    P.ink(wr, { c: '#15142c', w: 0.9, gap: 0 });
    const bulbs = []; for (let x = 280; x < 356; x += 15) bulbs.push([x, wireY(x) + 3]);
    bulbs.forEach(([x, y]) => { P.base(El(x, y, 2.6, 3.2, 10), '#fff6c8', 0.3); P.ink(El(x, y, 2.6, 3.2, 10), { c: '#8a6a30', w: 0.5, closed: true }); });

    // ── 몰래 찍는 사람 ──
    const sil = smooth([[250, 244], [262, 210], [288, 196], [296, 168], [312, 146], [336, 142], [354, 156], [360, 190], [362, 244]], true, 6);
    P.base(sil, '#15163a', 0.8); P.wash(sil, '#0c0d26', { a: 0.6, amp: 1, blooms: 1 });
    P.ink(smooth([[262, 210], [288, 196], [296, 168], [312, 146], [330, 142]], false, 6), { c: '#e6a062', w: 1.5, gap: 0.03, a: 0.95 });
    const armS = [[276, 244], [266, 196], [262, 170], [279, 165], [294, 202], [304, 244]];
    P.base(armS, '#1d1f48', 0.6); P.ink([[266, 196], [262, 170], [279, 165]], { c: '#a8744e', w: 1, a: 0.9 });
    // 카메라
    P.base(R(236, 132, 48, 34), '#2a2d4c', 0.5); P.base(R(252, 124, 18, 9), '#2a2d4c', 0.4); P.inkRect(236, 132, 48, 34, { c: '#0c0d20', w: 1.1 });
    P.ink([[237, 133], [283, 133]], { c: '#7c80a8', w: 1, gap: 0 });
    P.base(R(238, 122, 12, 10), '#e4e6f0', 0.4); P.inkRect(238, 122, 12, 10, { c: '#0c0d20', w: 0.8 });
    P.base(R(240, 136, 30, 24), '#fbf8f1', 0.3);
    P.wash(R(240, 136, 30, 24), '#f0a84c', { a: 0.7, amp: 0.4, edge: 0.2 }); P.wash(R(240, 152, 30, 8), '#a8603a', { a: 0.6, amp: 0.4 });
    P.dab(248, 149, 3.2, 5, '#34428a', 0.95); P.dab(248, 143, 2.2, 2.2, '#f6f4ee', 1); P.dab(262, 149, 3.2, 5, '#e86a86', 0.95); P.dab(262, 142, 2.6, 2.6, '#7c3f32', 0.95);
    P.inkRect(240, 136, 30, 24, { c: '#0c0d20', w: 1 });
    P.base(R(277, 143, 9, 19), '#2c2438', 0.5); line([[277, 149], [286, 149]], { c: '#0c0d20', w: 0.6 }); line([[277, 155], [286, 155]], { c: '#0c0d20', w: 0.6 });
    P.base(R(231, 156, 10, 12), '#2c2438', 0.5);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 5);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
      const pop = (s) => (tf < s ? 0 : tf < s + 0.09 ? 1 : tf < s + 0.4 ? ((s + 0.4 - tf) / 0.31) * 0.45 : 0);
      const f = Math.max(pop(0), pop(0.62)), startled = tf < 1.7;
      fg.lineCap = 'round'; fg.strokeStyle = INK; fg.fillStyle = INK; fg.lineWidth = 1.5;
      // 눈과 입
      if (startled) {
        fg.beginPath(); fg.arc(113, 85, 2.4, 0, 7); fg.fill();
        fg.beginPath(); fg.arc(177, 84, 2.6, 0, 7); fg.fill();
        fg.fillStyle = '#b02f45'; fg.beginPath(); fg.ellipse(170, 97, 2.2, 3, 0, 0, 7); fg.fill();
        fg.lineWidth = 1; fg.beginPath(); fg.moveTo(108, 79); fg.lineTo(117, 78); fg.moveTo(173, 77); fg.lineTo(181, 78); fg.stroke();
      } else {
        fg.beginPath(); fg.moveTo(109, 86); fg.lineTo(116, 85); fg.stroke();
        fg.beginPath(); fg.arc(177, 86, 3.4, Math.PI * 1.15, Math.PI * 1.9); fg.stroke();
        fg.strokeStyle = '#c8404e'; fg.lineWidth = 1.3; fg.beginPath(); fg.arc(171, 94, 3.2, Math.PI * 0.2, Math.PI * 0.8); fg.stroke();
      }
      // 김
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.32 + k / 3) % 1;
        fg.globalAlpha = (1 - u) * 0.7; fg.fillStyle = '#ffffff';
        fg.beginPath(); fg.arc(145 + Math.sin(u * 6 + k) * 2.5, 144 - u * 22, 1.6 + u * 2.2, 0, 7); fg.fill();
      }
      // 줄 전구
      bulbs.forEach(([x, y], i) => {
        const on = Math.sin(t * 1.7 + i * 2.1) > -0.5;
        const g = fg.createRadialGradient(x, y, 0.5, x, y, on ? 11 : 6);
        g.addColorStop(0, 'rgba(255,236,150,' + (on ? 0.85 : 0.3) + ')'); g.addColorStop(1, 'rgba(255,236,150,0)');
        fg.globalAlpha = 1; fg.fillStyle = g; fg.fillRect(x - 12, y - 12, 24, 24);
      });
      fg.globalAlpha = 1;
      if (Math.floor(t * 2) & 1) { fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(244, 140, 1.5, 0, 7); fg.fill(); }
      // 플래시
      if (f > 0) {
        const g = fg.createRadialGradient(244, 126, 2, 244, 126, 50 + f * 240);
        g.addColorStop(0, 'rgba(255,255,244,' + f + ')'); g.addColorStop(1, 'rgba(255,255,244,0)');
        fg.fillStyle = g; fg.fillRect(0, 0, W, H);
        fg.fillStyle = '#ffffff'; fg.beginPath(); fg.arc(244, 126, 5 + f * 9, 0, 7); fg.fill();
        fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.6; const r = 10 + f * 22;
        fg.beginPath(); fg.moveTo(244 - r, 126); fg.lineTo(244 + r, 126); fg.moveTo(244, 126 - r); fg.lineTo(244, 126 + r); fg.stroke();
      }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.rumorWin = { w: 358, h: 240, setup: rumorWin };
})(typeof globalThis !== 'undefined' ? globalThis : this);
