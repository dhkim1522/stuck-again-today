// 이벤트 한 컷: 물류 로봇 수주 (전용 그림, robot-order. 소문·계약·해명 모두 한 그림). 수채화 펜 담채판, 358×240.
//   robotNight: 새벽 물류센터의 통로. 사람은 없고 납작한 주황 로봇들이 상자를 이고 다닌다. 맨 앞 로봇이 크고, 뒤로 작은 로봇들이 선반 사이로 멀어진다.
//   왼쪽 위 "● REC"와 시각 — 글의 "시범 운행 영상이 돈다"를 그 영상 한 장면으로. 벽시계는 03:40(로봇은 야근 수당이 없다).
// 읽혀야 하는 것: ① 상자를 인 로봇(맨 앞, 크게) ② 사람 없는 새벽 통로 ③ REC 표시(영상이다).
// 구도 (ART_RULES.md "물건 사건"): 한 점 투시의 통로, 로봇이 가까울수록 크다. 가장 밝은 곳은 맨 앞 로봇의 파란 불빛과 상자. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e1c30';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function robotNight(canvases, dpr) {
    const W = 358, H = 240, seed = 821;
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
    const VX = 179, VY = 96;

    // ── 어두운 창고: 통로 끝만 조금 밝다 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.88, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(VX, VY, 10, VX, VY, 260); g.addColorStop(0, '#5a6488'); g.addColorStop(0.5, '#2a2e4a'); g.addColorStop(1, '#16182a'); return g; } });
    // 통로 끝 벽: 비상구 초록빛과 벽시계 03:40
    P.base(R(152, 60, 54, 60), '#3a4060', 0.4); P.wash(R(152, 60, 54, 60), '#2a2e4a', { a: 0.4, amp: 0.6, edge: 0 });
    P.base(R(170, 64, 18, 8), '#2f8a5c', 0.2); P.wash(R(164, 60, 30, 16), '#5af0a0', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    { const kx = 179, ky = 86; P.base(El(kx, ky, 8, 8, 16), '#f4f2ea', 0.3); line(El(kx, ky, 8, 8, 16), { w: 0.8, closed: true }); line([[kx, ky], [kx - 2.2, ky - 5.5]], { w: 0.8, gap: 0 }); line([[kx, ky], [kx + 5.5, ky - 1.5]], { w: 0.6, gap: 0 }); }   // 짧은바늘 3시 40분쯤
    // 바닥: 짙은 회색, 소실점으로 모이는 QR 점 격자
    const floor = [[152, 118], [206, 118], [358, 240], [0, 240]];
    P.base(floor, '#2a2c3c', 0.8); P.wash(floor, null, { a: 0.6, amp: 1.2, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(0, 118, 0, 240); g.addColorStop(0, '#3a3e58'); g.addColorStop(1, '#1a1c2a'); return g; } });
    for (let z = 1; z < 9; z *= 1.22) { const y = VY + 140 / z; for (let u = -1.6; u <= 1.6; u += 0.4) { const x = VX + u * 120 / z; if (y > 236 || y < 118) continue; P.base(R(x - 2.2 / z - 0.6, y - 1, 4.4 / z + 1.2, 1.4), '#5a6080', 0.1); } }
    line([[152, 118], [0, 240]], { w: 0.9, c: '#6a6a80', a: 0.5 }); line([[206, 118], [358, 240]], { w: 0.9, c: '#6a6a80', a: 0.5 });
    // 양쪽 선반: 높은 철제 랙, 선반마다 상자(토트)
    function rack(side) {
      const s = side, x0 = VX + s * 174, x1 = VX + s * 27;
      const quad = [[x0, 4], [x1, 62], [x1, 118], [x0, 240]];
      P.base(quad, '#262840', 0.8); P.wash(quad, '#1c1e34', { a: 0.5, amp: 1, gran: 0.06, edge: 0.2 });
      for (let k = 0; k < 5; k++) { const f = k / 4, ya = 24 + f * 190, yb = 64 + f * 52; line([[x0, ya], [x1, yb]], { w: 1, c: '#6e7290', a: 0.6 });
        for (let m = 0; m < 6; m++) { const u = (m + 0.15) / 6, u2 = (m + 0.85) / 6, xa = x0 + (x1 - x0) * u, xb = x0 + (x1 - x0) * u2, yA = ya + (yb - ya) * u, yB = ya + (yb - ya) * u2, h = (28 - f * 10) * (1 - u * 0.8) + 3; if (k === 4) continue;
          const tone = (m + k) % 3 === 0 ? '#9a8a60' : (m + k) % 3 === 1 ? '#5a6a9a' : '#8a7a8a'; P.base([[xa, yA - h], [xb, yB - h * 0.9], [xb, yB], [xa, yA]], tone, 0.3); P.wash([[xa, yA - h], [xb, yB - h * 0.9], [xb, yB], [xa, yA]], '#1a1c2e', { a: 0.35, amp: 0.4, edge: 0.1 }); } }
      for (let m = 0; m <= 6; m++) { const u = m / 6, x = x0 + (x1 - x0) * u; line([[x, 24 + (64 - 24) * u - (m ? 0 : 20)], [x, 214 + (118 - 214) * u + (m ? 0 : 26)]], { w: m ? 0.7 : 1.4, c: '#7a7e9c', a: 0.5 }); }
    }
    rack(-1); rack(1);
    // 오른쪽 기둥의 안내판: 사람 출입 금지
    P.base(R(312, 120, 38, 20), '#f4f2ea', 0.3); line(R(312, 120, 38, 20), { w: 0.8, closed: true }); P.text('로봇 구역', 331, 129, NOTO(700, 6), '#c8303c', { mode: 'source-over', a: 1, align: 'center' }); P.text('사람 출입 금지', 331, 137, NOTO(500, 5), INK, { mode: 'source-over', a: 0.9, align: 'center' });

    // ── 로봇: 납작한 주황 몸통, 위에 상자(토트). 가까울수록 크다 ──
    const bots = [];
    function robot(x, y, w, lit) {   // (x, y) 바닥 가운데, w 몸통 폭
      const h = w * 0.38, d = w * 0.22;
      P.wash(El(x, y + 2, w * 0.62, h * 0.3, 16), '#08081a', { a: 0.45, amp: 0.6, edge: 0 });
      const body = smooth([[x - w / 2, y - 2], [x - w / 2, y - h], [x - w / 2 + 4, y - h - 3], [x + w / 2 - 4, y - h - 3], [x + w / 2, y - h], [x + w / 2, y - 2]], true, 2);
      fill(body, lit ? '#f08a2a' : '#c86a1c', { a: 0.95 }); P.wash([[x, y - h - 3], [x + w / 2, y - h], [x + w / 2, y - 2], [x, y - 2]], '#8a4010', { a: 0.4, amp: 0.4, edge: 0.1 }); line(body, { w: Math.max(0.6, w / 70), closed: true });
      P.base(R(x - w / 2 + 2, y - h * 0.45, w - 4, h * 0.14), '#1a1a2a', 0.2);   // 파란 띠 자리 (불은 frame)
      for (const wx of [x - w * 0.36, x + w * 0.36]) P.base(R(wx - w * 0.07, y - 5, w * 0.14, 5), '#101018', 0.2);
      // 상자: 골판지 둘 (큰 것 위에 작은 것), 큰 로봇은 테이프와 "취급 주의"
      const bw = w * 0.84, bh = w * 0.5, bx = x - bw / 2, by = y - h - 3 - bh;
      P.base(R(bx, by, bw, bh), '#e4b678', 0.5); P.wash(R(bx, by, bw, bh), '#d09a54', { a: 0.35, amp: 0.5, gran: 0.1 }); P.base([[bx, by], [bx + d, by - d * 0.5], [bx + bw + d, by - d * 0.5], [bx + bw, by]], '#f4d4a0', 0.4); P.base([[bx + bw, by], [bx + bw + d, by - d * 0.5], [bx + bw + d, by + bh - d * 0.5], [bx + bw, by + bh]], '#b8844a', 0.4);
      line(R(bx, by, bw, bh), { w: Math.max(0.6, w / 70), closed: true }); line([[bx, by], [bx + d, by - d * 0.5], [bx + bw + d, by - d * 0.5], [bx + bw, by]], { w: Math.max(0.5, w / 90), closed: true }); line([[bx + bw + d, by - d * 0.5], [bx + bw + d, by + bh - d * 0.5], [bx + bw, by + bh]], { w: Math.max(0.5, w / 90) });
      P.base(R(bx + bw * 0.44, by, bw * 0.12, bh), '#f6eedc', 0.2);
      if (w > 60) { P.base(R(bx + 8, by + bh * 0.4, bw * 0.3, bh * 0.4), '#fffdf4', 0.3); line(R(bx + 8, by + bh * 0.4, bw * 0.3, bh * 0.4), { w: 0.6, closed: true }); for (let k = 0; k < 9; k++) P.ink([[bx + 11 + k * 2, by + bh * 0.5], [bx + 11 + k * 2, by + bh * 0.76]], { c: INK, w: k % 3 ? 0.6 : 1.1, gap: 0, wob: 0 });
        P.text('새벽 배송', bx + bw * 0.74, by + bh * 0.62, NOTO(700, 7), '#1c5a8a', { mode: 'source-over', a: 0.9, align: 'center' }); P.text('취급 주의', bx + bw * 0.74, by + bh * 0.8, NOTO(500, 5), '#c8303c', { mode: 'source-over', a: 0.9, align: 'center' });
        const sw2 = bw * 0.5, sh2 = bh * 0.55, sx2 = bx + bw * 0.25, sy2 = by - sh2 - d * 0.5; P.base(R(sx2, sy2, sw2, sh2), '#e4b678', 0.5); P.wash(R(sx2, sy2, sw2, sh2), '#d09a54', { a: 0.3, amp: 0.5 }); line(R(sx2, sy2, sw2, sh2), { w: 0.9, closed: true }); P.base(R(sx2 + sw2 * 0.44, sy2, sw2 * 0.12, sh2), '#f6eedc', 0.2); }
      bots.push([x, y, w, h]);
    }
    robot(166, 122, 12, false); robot(200, 128, 18, false); robot(150, 140, 28, false); robot(236, 156, 44, false); robot(104, 212, 100, true);
    // 맨 앞 로봇의 파란 불빛이 바닥에 깔린다
    P.wash(El(104, 214, 70, 10, 20), '#5a9aff', { a: 0.35, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });

    // ── 영상 표시: 모서리 틀, ● REC, 시각 ──
    for (const [x, y, sx, sy] of [[10, 10, 1, 1], [348, 10, -1, 1], [10, 230, 1, -1], [348, 230, -1, -1]]) { P.ink([[x, y + sy * 10], [x, y], [x + sx * 10, y]], { c: '#f6f6fa', w: 1.4, gap: 0, wob: 0.2, a: 0.9 }); }
    P.text('REC', 30, 25, NOTO(700, 9), '#f6f6fa', { mode: 'source-over', a: 0.95 });
    P.text('03:42:17', 344, 25, NOTO(500, 8), '#f6f6fa', { mode: 'source-over', a: 0.9, align: 'right' });
    P.text('시범 운행', 344, 229, NOTO(500, 6.5), '#f6f6fa', { mode: 'source-over', a: 0.8, align: 'right' });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // ● REC 깜빡임
      if (Math.floor(t * 1.6) & 1) { fg.fillStyle = '#ff3a3a'; fg.beginPath(); fg.arc(22, 21, 3.2, 0, 6.28); fg.fill(); }
      // 로봇 파란 띠: 숨 쉬듯 밝아졌다 어두워진다, 큰 로봇은 바닥에 빛이 번진다
      bots.forEach(([x, y, w, h], i) => {
        const a = 0.55 + 0.45 * Math.sin(t * 2.4 + i * 1.3);
        fg.globalAlpha = a; fg.fillStyle = '#6ab0ff'; fg.fillRect(x - w / 2 + 2, y - h * 0.45, w - 4, Math.max(1, h * 0.14));
        if (w > 60) { const g = fg.createRadialGradient(x, y + 2, 2, x, y + 2, 60); g.addColorStop(0, 'rgba(106,176,255,' + (0.3 * a) + ')'); g.addColorStop(1, 'rgba(106,176,255,0)'); fg.fillStyle = g; fg.fillRect(x - 70, y - 20, 140, 40); }
        fg.globalAlpha = 1;
      });
      // 맨 앞 로봇의 바코드 스캔선이 상자 라벨 위를 훑는다
      { const u = (t * 0.5) % 1; if (u < 0.6) { fg.globalAlpha = 0.8; fg.strokeStyle = '#ff4a40'; fg.lineWidth = 0.9; fg.beginPath(); fg.moveTo(62, 140 + u / 0.6 * 20); fg.lineTo(90, 140 + u / 0.6 * 20); fg.stroke(); fg.globalAlpha = 1; } }
      // 통로 끝을 가로지르는 아주 작은 로봇
      { const u = ((t * 0.08) % 1), x = 156 + u * 46, y = 116; fg.fillStyle = '#c86a1c'; fg.fillRect(x - 4, y - 3, 8, 3); fg.fillStyle = '#e4b678'; fg.fillRect(x - 3, y - 7, 6, 4); fg.fillStyle = '#6ab0ff'; fg.fillRect(x - 3, y - 2, 6, 1); }
      // 비상구 불빛, 벽시계 초침
      { const a = 0.25 + 0.08 * Math.sin(t * 3); fg.globalAlpha = a; fg.fillStyle = '#5af0a0'; fg.fillRect(168, 62, 22, 12); fg.globalAlpha = 1; }
      { const a = (t % 60) / 60 * 6.283 - 1.57; fg.strokeStyle = '#c8303c'; fg.lineWidth = 0.6; fg.beginPath(); fg.moveTo(179, 86); fg.lineTo(179 + Math.cos(a) * 7, 86 + Math.sin(a) * 7); fg.stroke(); }
      // 떠다니는 먼지 (영상 노이즈 겸)
      for (let i = 0; i < 12; i++) { const u = (t * 0.05 + i * 0.083) % 1, x = (i * 97) % 340 + 8 + Math.sin(t * 0.7 + i) * 3, y = 20 + u * 200; fg.globalAlpha = 0.25 * Math.sin(u * Math.PI); fg.fillStyle = '#ffffff'; fg.fillRect(x, y, 1.2, 1.2); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.robotNight = { w: 358, h: 240, setup: robotNight };
})(typeof globalThis !== 'undefined' ? globalThis : this);
