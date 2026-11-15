// 이벤트 한 컷: 공장 화재의 재가동 (전용 그림, 후속 단계). 수채화 펜 담채판, 358×240.
//   factoryResume: 맑은 아침, 불 났던 그 공장(scene-event-fire.js와 같은 자리). 무너졌던 지붕 자리에 새 은빛 판이 덧대어졌고, 굴뚝에서 다시 흰 김이 오른다.
//   정문에 "재가동" 현수막, 안전모를 쓴 직원들이 손뼉을 친다. 그을음은 아직 벽에 남아 있다.
// 읽혀야 하는 것: ① 새 지붕과 다시 오르는 김 ② "재가동" 현수막과 손뼉.
// 구도 (ART_RULES.md "큰 사건"): 공장이 화면의 절반, 사람은 작게 여럿. 가장 밝은 곳은 새 지붕 판.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2c2a3a';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function factoryResume(canvases, dpr) {
    const W = 358, H = 240;
    const back = new Painter(canvases.back, W, H, dpr, 551);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, 552);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    // ── 아침 하늘: 맑고 희다 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 2, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 6, 0, 236); g.addColorStop(0, '#6a9ad8'); g.addColorStop(0.5, '#bcd6ee'); g.addColorStop(1, '#e8e0d0'); return g; } });
    P.cloud([[70, 40, 16], [92, 32, 20], [116, 38, 15], [50, 46, 11]], {}); P.cloud([[300, 60, 12], [318, 54, 15], [334, 62, 10]], {});
    // ── 공장 (불 났던 그 공장) ──
    const fac = [[24, 170], [24, 112], [52, 96], [52, 112], [80, 96], [80, 112], [108, 96], [108, 112], [136, 96], [136, 112], [300, 112], [300, 170]];
    fill(fac, '#8a8ea4', { a: 0.95 }); P.wash([[24, 140], [300, 140], [300, 170], [24, 170]], '#5a5e78', { a: 0.4, amp: 0.8, gran: 0.05 }); P.ink(fac.concat([fac[0]]), { c: INK, w: 1.1 });
    // 그을음: 오른쪽 벽 위와 창 둘레에 남았다
    P.wash(smooth([[180, 112], [296, 112], [296, 134], [250, 128], [210, 136], [182, 126]], true, 4), '#2a2434', { a: 0.45, amp: 2, edge: 0.2, gran: 0.1, blooms: 1 });
    // 굴뚝
    fill(R(306, 60, 14, 110), '#8a8ea4', { a: 0.95 }); P.inkRect(306, 60, 14, 110, { w: 0.9 }); P.base(R(306, 70, 14, 5), '#c8443c', 0.3); P.base(R(306, 84, 14, 5), '#c8443c', 0.3);
    P.wash(R(306, 60, 14, 30), '#2a2434', { a: 0.35, amp: 1, gran: 0.1 });
    // 창: 왼쪽은 멀쩡, 오른쪽은 새 유리 (더 밝다)
    for (let x = 34; x < 160; x += 28) { P.base(R(x, 126, 16, 12), '#dce8f4', 0.3); P.inkRect(x, 126, 16, 12, { w: 0.6 }); }
    for (let x = 178; x < 290; x += 28) { P.base(R(x, 124, 18, 14), '#f6fbff', 0.3); P.wash(R(x, 124, 18, 7), '#9ac8e8', { a: 0.4, amp: 0.4 }); P.inkRect(x, 124, 18, 14, { w: 0.7 }); }
    fill(R(120, 142, 30, 28), '#5a5e78', { a: 0.95 }); P.inkRect(120, 142, 30, 28, { w: 0.8 }); for (let y = 147; y < 170; y += 5) line([[121, y], [149, y]], { w: 0.5, a: 0.5 });
    P.text('달빛산업', 30, 122, NOTO(700, 9), '#2a2a44', { mode: 'source-over', a: 0.85 });
    // 새 지붕 판: 무너졌던 자리에 덧댄 은빛 골판. 가장 밝다
    const roof = [[192, 112], [214, 100], [236, 106], [258, 98], [282, 112]];
    P.wash(El(238, 104, 60, 18, 20), '#ffffff', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.base(roof.concat([[282, 114], [192, 114]]), '#e8f0f8', 0.4); P.wash(roof.concat([[282, 114], [192, 114]]), '#a8c0d8', { a: 0.3, amp: 0.4 });
    for (let x = 196; x < 280; x += 6) line([[x, 112], [x + 2, 101 + Math.abs(Math.sin(x / 14)) * 6]], { c: '#8aa0b8', w: 0.6, gap: 0, a: 0.7 });
    P.ink(roof, { c: INK, w: 1 });
    // 지붕 위 작업자 하나 (마지막 나사를 조인다)
    P.base(El(226, 94, 4, 4.5, 10), '#f2c4a0', 0.3); P.base(smooth([[221, 94], [222, 88], [226, 86], [230, 88], [231, 94]], false, 3).concat([[226, 95]]), '#f2c230', 0.3); fill(smooth([[220, 100], [221, 112], [231, 112], [232, 100]], true, 2), '#3a6aa8', { a: 0.95 }); P.ink([[232, 102], [240, 98]], { c: '#f2c4a0', w: 2, gap: 0 });
    // ── 마당 ──
    const ground = smooth([[4, 170], [120, 169], [240, 171], [354, 169], [350, 229], [220, 235], [100, 232], [10, 234]], true, 5);
    P.wash(ground, '#a8a098', { a: 0.6, amp: 1.5, gran: 0.08 }); line([[6, 170], [352, 170]], { w: 0.8 });
    P.wash(El(120, 200, 40, 6, 16), '#5a5e78', { a: 0.25, amp: 1, edge: 0.1 });   // 물 뿌렸던 자국
    // 정문 기둥 둘과 현수막 "재가동"
    for (const x of [60, 290]) { fill(R(x, 150, 8, 60), '#5a5e78', { a: 0.95 }); P.inkRect(x, 150, 8, 60, { w: 0.8 }); }
    const ban = smooth([[68, 156], [180, 150], [290, 156], [290, 180], [180, 186], [68, 180]], true, 3);
    P.wash(ban.map(([x, y]) => [x + 2, y + 3]), '#2a2434', { a: 0.3, amp: 1, edge: 0 });
    fill(ban, '#d8282c', { a: 0.95, blooms: 1 }); line(ban, { w: 1, closed: true });
    P.text('재가동', 180, 175, NOTO(900, 17), '#fff6e0', { mode: 'source-over', a: 1, align: 'center' });
    P.text('일주일 만에 돌아왔습니다', 180, 184.5, NOTO(500, 6), '#fff6e0', { mode: 'source-over', a: 0.9, align: 'center' });
    // 직원들: 안전모, 손뼉 (앞쪽, 뒷모습과 옆모습)
    function worker(x, y, s, c) {
      const h = 54 * s;
      line([[x - 4 * s, y - h * 0.45], [x - 5 * s, y]], { c: '#3a3a4c', w: 5 * s, gap: 0, a: 1 }); line([[x + 4 * s, y - h * 0.45], [x + 5 * s, y]], { c: '#3a3a4c', w: 5 * s, gap: 0, a: 1 });
      const b = smooth([[x - 12 * s, y - h * 0.44], [x - 11 * s, y - h * 0.8], [x - 6 * s, y - h * 0.88], [x + 6 * s, y - h * 0.88], [x + 11 * s, y - h * 0.8], [x + 12 * s, y - h * 0.44]], true, 4);
      fill(b, c, { a: 0.95 }); line(b, { w: 0.8, closed: true });
      P.base(R(x - 10 * s, y - h * 0.7, 20 * s, 3 * s), '#f6e060', 0.2);
      P.base(El(x, y - h * 0.95, 6 * s, 6.5 * s, 12), '#f2c4a0', 0.3); P.ink(El(x, y - h * 0.95, 6 * s, 6.5 * s, 12), { w: 0.7, closed: true });
      const hat = smooth([[x - 7 * s, y - h * 0.96], [x - 6 * s, y - h * 1.06], [x, y - h * 1.1], [x + 6 * s, y - h * 1.06], [x + 7 * s, y - h * 0.96]], false, 4);
      P.base(hat.concat([[x, y - h * 0.94]]), '#f2c230', 0.3); line(hat, { w: 0.7 });
      return [x, y - h * 0.62, s];
    }
    const hands = [worker(110, 232, 1.1, '#3a6aa8'), worker(150, 224, 0.95, '#3a6aa8'), worker(236, 228, 1.05, '#5a7a9a'), worker(272, 222, 0.9, '#3a6aa8')];
    // 바닥의 소방 테이프 (걷어서 둘둘 말아 둔 것)
    P.ink(smooth([[300, 214], [314, 208], [326, 216], [318, 224], [304, 222]], true, 4), { c: '#f2c230', w: 3, gap: 0, a: 0.9, closed: true }); P.ink(smooth([[300, 214], [314, 208], [326, 216], [318, 224], [304, 222]], true, 4), { c: INK, w: 0.6, closed: true, a: 0.6 });

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 55);
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 굴뚝의 흰 김: 다시 오른다
      for (let i = 0; i < 7; i++) { const u = (t * 0.22 + i / 7) % 1; fg.globalAlpha = 0.55 * (1 - u); fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(313 + Math.sin(u * 5 + i) * 8 - u * 26, 58 - u * 48, 5 + u * 14, 4 + u * 10, 0, 0, 7); fg.fill(); }
      fg.globalAlpha = 1;
      // 손뼉: 두 손이 모였다 벌어진다
      hands.forEach(([x, y, s], i) => { const k = Math.abs(Math.sin(t * 7 + i * 1.3)); fg.fillStyle = '#f2c4a0'; fg.strokeStyle = INK; fg.lineWidth = 0.6; for (const d of [-1, 1]) { fg.beginPath(); fg.ellipse(x + d * (2 + k * 7) * s, y - 2 * s, 3.5 * s, 2.6 * s, d * 0.5, 0, 7); fg.fill(); fg.stroke(); } if (k < 0.15) { fg.strokeStyle = '#fff6e0'; fg.lineWidth = 1; for (const a of [-0.9, 0, 0.9]) { fg.beginPath(); fg.moveTo(x, y - 6 * s); fg.lineTo(x + Math.sin(a) * 7 * s, y - 6 * s - Math.cos(a) * 7 * s); fg.stroke(); } } });
      // 지붕 작업자의 드릴 불꽃, 공장 안 불빛이 켜진다 (창이 차례로 밝아짐)
      if (Math.floor(t * 9) % 3 === 0) { fg.fillStyle = '#fff2a8'; fg.beginPath(); fg.arc(240, 98, 1.8, 0, 7); fg.fill(); }
      const lit = Math.floor((t % 8) / 2) + 1; fg.globalAlpha = 0.5; fg.fillStyle = '#fff2a8';
      for (let k = 0; k < Math.min(4, lit); k++) fg.fillRect(179 + k * 28, 131, 16, 6); fg.globalAlpha = 1;
      // 현수막이 바람에 살짝 흔들린다 (아래 가장자리의 밝은 선)
      fg.globalAlpha = 0.35; fg.strokeStyle = '#fff6e0'; fg.lineWidth = 1.2; fg.beginPath(); for (let x = 70; x <= 288; x += 4) { const y = 181 + Math.sin(x / 18 + t * 3) * 1.4 - Math.abs(x - 180) / 60; x === 70 ? fg.moveTo(x, y) : fg.lineTo(x, y); } fg.stroke(); fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.factoryResume = { w: 358, h: 240, setup: factoryResume };
})(typeof globalThis !== 'undefined' ? globalThis : this);
