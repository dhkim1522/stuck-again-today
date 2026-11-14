// 이벤트 한 컷: 신약 임상 (물건 사건). 수채화 펜 담채판, 358×240.
// 읽혀야 하는 것: 이 작은 약병 하나에 회사의 운명이 달렸다. 연구원이 약병을 빛에 비춰 들여다본다.
// 구도 (ART_RULES.md "물건 사건"): 약병을 화면 가운데에 크게(높이의 절반), 그것을 든 장갑 낀 손. 가장 밝은 곳은 약병.
//   앞: 흐릿한 시험관 꽂이 / 가운데: 약병과 손 / 뒤: 보안경을 쓴 연구원의 얼굴, 선반, 오르는 그래프가 뜬 모니터.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2e3a52';

  function drugVial(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 211);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 212);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const radial = (cx, cy, r0, r1, inner, outer) => (t) => { const g = t.createRadialGradient(cx, cy, r0, cx, cy, r1); g.addColorStop(0, inner); g.addColorStop(1, outer); return g; };
    const VX = 176;   // 약병의 가운데

    // ── 실험실: 약병에서 멀수록 짙어지는 청록. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.93, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: radial(VX, 104, 36, 236, 'rgba(206,238,226,0.25)', '#26587c') });

    // 뒤 선반과 병들 (흐릿하게)
    line([[14, 62], [140, 60]], { w: 1.2, a: 0.55 });
    for (const [x, w, h, c] of [[22, 12, 26, '#3f7f96'], [40, 9, 18, '#5a9aa0'], [56, 16, 30, '#35688c'], [80, 10, 22, '#4a8a9a'], [98, 14, 16, '#3f7f96'], [118, 9, 28, '#35688c']]) {
      P.wash(R(x, 61 - h, w, h), c, { a: 0.5, amp: 1, seg: 5 }); P.wash(R(x + w * 0.3, 55 - h, w * 0.4, 6), c, { a: 0.5, amp: 0.6 });
    }
    // 모니터: 오르는 그래프는 frame에서
    fill(R(22, 92, 82, 56), '#1c2c50', { a: 0.92 }); P.base(R(27, 97, 72, 46), '#0e1a36', 0.4); P.inkRect(22, 92, 82, 56, { w: 1 });
    for (let k = 1; k < 4; k++) P.ink([[28, 97 + k * 11.5], [98, 97 + k * 11.5]], { c: '#2c4470', w: 0.5, gap: 0, a: 0.9 });
    fill(R(56, 148, 14, 12), '#4a5c84', { a: 0.85 }); fill(R(44, 160, 38, 5), '#4a5c84', { a: 0.85 }); P.inkRect(44, 160, 38, 5, { w: 0.7 });

    // 실험대
    const bench = smooth([[4, 204], [120, 203], [240, 205], [354, 203], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.base(bench, null, 1); P.wash(bench, '#c4d4dc', { a: 0.7, amp: 1.2, gran: 0.1 }); P.wash(R(4, 204, 350, 6), '#6a8aa0', { a: 0.45, amp: 0.8 });
    line([[6, 204], [352, 204]], { w: 0.8 });

    // ── 연구원: 오른쪽에 크게, 화면 밖으로 잘린다 ──
    const coat = smooth([[246, 244], [250, 196], [266, 172], [296, 160], [330, 160], [362, 172], [364, 244]], true, 5);
    P.base(coat, '#f4f6f8', 0.8); P.wash(coat, '#9ab4d0', { a: 0.4, amp: 1 }); P.wash([[310, 162], [362, 172], [364, 244], [322, 244]], '#5a7aa8', { a: 0.4, amp: 0.8 });
    line(coat.slice(3, 30), { w: 1 });
    fill([[296, 148], [326, 148], [330, 168], [294, 168]], '#e8b894', { a: 0.6 });                                          // 목
    const face = smooth([[280, 62], [300, 50], [326, 52], [344, 66], [348, 96], [342, 126], [326, 146], [306, 150], [288, 138], [278, 112], [276, 84]], true, 5);
    P.base(face, '#fadcc4', 0.4); P.wash(face, '#f2b894', { a: 0.22, amp: 0.5 });
    P.wash(smooth([[330, 60], [346, 70], [348, 100], [340, 128], [326, 144], [334, 110], [334, 80]], true, 4), '#d89878', { a: 0.4, amp: 0.5 });
    line(face.concat([face[0]]), { w: 0.9 });
    // 위생모
    const capH = smooth([[270, 74], [274, 46], [296, 30], [326, 30], [348, 44], [354, 72], [336, 62], [308, 58], [286, 64]], true, 5);
    P.base(capH, '#bfe0ea', 0.5); P.wash(capH, '#6aa6c4', { a: 0.5, amp: 0.8, blooms: 1 }); line(capH.concat([capH[0]]), { w: 0.9 });
    for (const l of [[[288, 40], [292, 60]], [[306, 33], [308, 56]], [[326, 33], [324, 58]], [[342, 42], [338, 62]]]) line(l, { w: 0.5, a: 0.5 });
    // 마스크
    const mask = smooth([[278, 108], [300, 102], [326, 104], [344, 112], [342, 128], [326, 146], [306, 150], [288, 138]], true, 4);
    P.base(mask, '#f8fafb', 0.4); P.wash(smooth([[300, 130], [326, 134], [342, 124], [326, 146], [306, 150], [290, 138]], true, 4), '#a8c4dc', { a: 0.45, amp: 0.5 });
    line(mask.concat([mask[0]]), { w: 0.9 }); line([[284, 118], [340, 120]], { w: 0.5, a: 0.5 }); line([[288, 128], [336, 131]], { w: 0.5, a: 0.5 });
    line([[344, 112], [352, 100]], { w: 0.6 }); line([[342, 128], [352, 122]], { w: 0.6 });
    // 보안경: 약병의 청록빛이 비친다 (눈은 frame에서)
    const gog = smooth([[272, 74], [296, 70], [324, 72], [346, 78], [346, 98], [322, 102], [296, 100], [274, 98]], true, 4);
    P.wash(gog, '#c8fff0', { a: 0.3, mode: 'screen', amp: 0.5, edge: 0.2, gran: 0 });
    P.ink(gog.concat([gog[0]]), { c: INK, w: 1.5, gap: 0 });
    P.ink([[278, 78], [290, 76]], { c: '#ffffff', w: 1.6, gap: 0, a: 0.9 }); P.ink([[346, 86], [356, 84]], { c: INK, w: 1.6, gap: 0 });

    // ── 약병에서 번지는 빛 ──
    P.wash(El(VX, 106, 74, 84, 30), '#c8ffe6', { a: 0.4, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    P.wash(El(VX, 106, 40, 56, 26), '#f0fff4', { a: 0.4, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    // ── 손: 병 뒤로 감은 손가락 ──
    const GL = '#5f8fe0', GD = '#34559e';
    for (const [y, len] of [[112, 16], [127, 18], [142, 16]]) {
      const fgr = smooth([[VX + 6, y - 6], [VX - 20 - len * 0.2, y - 6], [VX - 26 - len * 0.2, y], [VX - 20 - len * 0.2, y + 7], [VX + 6, y + 7]], true, 4);
      P.base(fgr, '#7aa6ec', 0.3); P.wash(fgr, GL, { a: 0.6, amp: 0.4 }); P.wash([[VX - 30, y + 2], [VX + 6, y + 2], [VX + 6, y + 7], [VX - 26, y + 7]], GD, { a: 0.4, amp: 0.4 });
      line(fgr.slice(4, 22), { w: 0.9 });
    }

    // ── 약병 ──
    const body = smooth([[VX - 19, 66], [VX - 19, 148], [VX - 16, 160], [VX - 8, 165], [VX + 8, 165], [VX + 16, 160], [VX + 19, 148], [VX + 19, 66]], false, 4).concat([[VX + 12, 58], [VX + 12, 48], [VX - 12, 48], [VX - 12, 58]]);
    P.base(body, '#f4fffa', 0.4);
    const liquid = smooth([[VX - 18, 82], [VX - 18, 148], [VX - 15, 159], [VX - 8, 163.5], [VX + 8, 163.5], [VX + 15, 159], [VX + 18, 148], [VX + 18, 82]], false, 4);
    P.wash(liquid, null, { a: 0.9, amp: 0.4, edge: 0.3, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, 82, 0, 164); g.addColorStop(0, '#9af0c8'); g.addColorStop(0.5, '#3fc8a4'); g.addColorStop(1, '#168a84'); return g; } });
    P.wash(R(VX + 7, 82, 11, 76), '#0f6a70', { a: 0.35, amp: 0.4 });
    P.ink([[VX - 18, 82], [VX + 18, 82]], { c: '#e8fff4', w: 1.4, gap: 0, a: 0.95 });
    // 이름표
    const label = R(VX - 19, 108, 38, 30);
    P.base(label, '#fffdf4', 0.3); P.wash(R(VX + 8, 108, 11, 30), '#c8d4dc', { a: 0.4, amp: 0.3 }); P.inkRect(VX - 19, 108, 38, 30, { w: 0.7 });
    P.wash(R(VX - 19, 108, 38, 7), '#e8604c', { a: 0.85, amp: 0.3 });
    P.text('3상', VX, 128, '700 13px "Noto Sans KR", sans-serif', '#22304c', { align: 'center', a: 0.95 });
    line([[VX - 13, 132], [VX + 12, 132]], { w: 0.5, a: 0.6 }); line([[VX - 13, 135], [VX + 4, 135]], { w: 0.5, a: 0.6 });
    // 유리의 반짝임, 윤곽
    P.ink([[VX - 14, 68], [VX - 14, 102]], { c: '#ffffff', w: 2.2, gap: 0, a: 0.9 }); P.ink([[VX - 14, 142], [VX - 13, 154]], { c: '#ffffff', w: 1.8, gap: 0, a: 0.8 });
    line(body.concat([body[0]]), { w: 1.1 });
    // 마개
    fill(R(VX - 15, 36, 30, 13), '#c8ccd8', { a: 0.6 }); P.wash(R(VX - 15, 36, 30, 5), '#f08a34', { a: 0.9, amp: 0.3 }); P.wash(R(VX + 6, 36, 9, 13), '#5a6484', { a: 0.4, amp: 0.3 });
    P.inkRect(VX - 15, 36, 30, 13, { w: 1 }); for (let x = VX - 10; x < VX + 14; x += 5) line([[x, 42], [x, 48]], { w: 0.5, a: 0.6 });

    // ── 손: 병 앞의 엄지와 손등, 소매 ──
    const palm = smooth([[VX + 14, 108], [VX + 30, 102], [VX + 48, 110], [VX + 58, 130], [VX + 60, 156], [VX + 46, 168], [VX + 26, 166], [VX + 16, 152]], true, 5);
    P.base(palm, '#7aa6ec', 0.4); P.wash(palm, GL, { a: 0.6, amp: 0.5 }); P.wash(smooth([[VX + 44, 114], [VX + 58, 130], [VX + 60, 156], [VX + 46, 168], [VX + 46, 140]], true, 4), GD, { a: 0.45, amp: 0.5 });
    line(palm.concat([palm[0]]), { w: 0.9 });
    const thumb = smooth([[VX + 24, 150], [VX + 8, 140], [VX - 4, 134], [VX - 8, 141], [VX, 150], [VX + 16, 162], [VX + 28, 164]], true, 4);
    P.base(thumb, '#86b0f0', 0.3); P.wash(thumb, GL, { a: 0.5, amp: 0.4 }); line(thumb.concat([thumb[0]]), { w: 0.9 });
    P.ink([[VX - 3, 138], [VX + 4, 143]], { c: '#d8e8ff', w: 1.2, gap: 0, a: 0.9 });
    const sleeve = [[VX + 44, 172], [VX + 62, 150], [262, 170], [262, 214], [246, 222]];
    P.base(sleeve, '#f4f6f8', 0.6); P.wash([[VX + 50, 176], [262, 196], [262, 214], [246, 222]], '#9ab4d0', { a: 0.45, amp: 0.6 }); line(sleeve.concat([sleeve[0]]), { w: 0.9 });
    line([[VX + 47, 168], [VX + 62, 152]], { c: '#34559e', w: 2, gap: 0 });                                                 // 장갑 끝단

    // ── 앞의 시험관 꽂이 (흐릿하게, 화면 아래 왼쪽을 가린다) ──
    for (const [i, c] of [[0, '#f48aa4'], [1, '#f6d060'], [2, '#6aa6f0'], [3, '#f6a058']]) {
      const x = 20 + i * 24, tube = smooth([[x, 158], [x, 210], [x + 5, 216], [x + 10, 210], [x + 10, 158]], false, 4);
      P.base(tube, '#eef8f8', 0.4); P.wash(smooth([[x + 0.5, 180 + i * 4], [x + 0.5, 210], [x + 5, 215], [x + 9.5, 210], [x + 9.5, 180 + i * 4]], false, 4), c, { a: 0.8, amp: 0.3 });
      line(tube, { w: 0.8 }); P.ink([[x + 2.5, 162], [x + 2.5, 176]], { c: '#ffffff', w: 1.2, gap: 0, a: 0.8 });
    }
    fill(R(10, 198, 112, 9), '#b88a5c', { a: 0.85 }); P.inkRect(10, 198, 112, 9, { w: 0.9 }); fill(R(10, 222, 112, 8), '#96683f', { a: 0.9 }); P.inkRect(10, 222, 112, 8, { w: 0.9 });
    line([[14, 207], [14, 222]]); line([[118, 207], [118, 222]]);

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 7);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.lineCap = 'round'; fg.lineJoin = 'round';
      // 모니터: 선이 오른쪽 위로 자라난다
      const u = (t % 7) / 7, n = Math.min(1, u * 1.4);
      fg.strokeStyle = '#5af0b8'; fg.lineWidth = 1.5; fg.shadowColor = '#5af0b8'; fg.shadowBlur = 4;
      fg.beginPath();
      const gy = (k) => 138 - k * 34 - Math.sin(k * 19) * 3 - (k > 0.6 ? (k - 0.6) * 18 : 0);
      for (let k = 0; k <= n; k += 0.04) { const x = 30 + k * 64; if (k === 0) fg.moveTo(x, gy(k)); else fg.lineTo(x, gy(k)); }
      fg.stroke(); fg.shadowBlur = 0;
      if (Math.floor(t * 3) & 1) { fg.fillStyle = '#eafff6'; fg.beginPath(); fg.arc(30 + n * 64, gy(n), 1.8, 0, 7); fg.fill(); }
      // 약 속에서 오르는 공기 방울
      for (let k = 0; k < 6; k++) {
        const b = (t * (0.22 + k * 0.03) + k * 0.37) % 1, x = VX - 12 + ((k * 7) % 22) + Math.sin(b * 9 + k) * 1.5, y = 160 - b * 74;
        fg.globalAlpha = 0.85 * (1 - b * 0.5); fg.strokeStyle = '#f0fff8'; fg.lineWidth = 0.9;
        fg.beginPath(); fg.arc(x, y, 1.2 + (k % 3) * 0.6, 0, 7); fg.stroke();
      }
      fg.globalAlpha = 1;
      // 약병의 반짝임
      for (const [x, y, ph] of [[VX - 30, 60, 0], [VX + 30, 82, 2.1], [VX - 36, 120, 4.2]]) {
        const s = Math.max(0, Math.sin(t * 2.2 + ph)), r = 2 + s * 5;
        fg.globalAlpha = s; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.3;
        fg.beginPath(); fg.moveTo(x - r, y); fg.lineTo(x + r, y); fg.moveTo(x, y - r); fg.lineTo(x, y + r); fg.stroke();
      }
      fg.globalAlpha = 1;
      // 연구원의 눈: 약병을 본다. 가끔 깜빡인다
      const blink = (t % 4.3) > 4.12;
      fg.strokeStyle = INK; fg.fillStyle = INK; fg.lineWidth = 1.4;
      for (const ex of [292, 326]) {
        if (blink) { fg.beginPath(); fg.moveTo(ex - 4, 88); fg.lineTo(ex + 4, 88); fg.stroke(); }
        else { fg.beginPath(); fg.arc(ex - 2, 88, 2.8, 0, 7); fg.fill(); fg.fillStyle = '#9af0d0'; fg.beginPath(); fg.arc(ex - 3, 87, 0.9, 0, 7); fg.fill(); fg.fillStyle = INK; }
        fg.lineWidth = 1; fg.beginPath(); fg.moveTo(ex - 7, 80); fg.lineTo(ex + 4, 79); fg.stroke(); fg.lineWidth = 1.4;
      }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.drugVial = { w: 358, h: 240, setup: drugVial };
})(typeof globalThis !== 'undefined' ? globalThis : this);
