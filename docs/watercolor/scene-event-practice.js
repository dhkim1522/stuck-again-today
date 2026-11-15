// 이벤트 한 컷: 재계약 불투명 (전용 그림, contract-renewal). 수채화 펜 담채판, 358×240.
//   emptyPractice: 밤, 불 꺼진 기획사 연습실. 거울 앞 바닥에 물병 다섯이 이름표를 단 채 줄지어 있고 의자 하나에 무대 재킷이 걸려 있다.
//   오른쪽 앞에 "재계약" 서류철을 낀 매니저의 뒷모습. 왼쪽 화이트보드의 "우리는 가족"은 뒷글자가 반쯤 지워졌다.
// 읽혀야 하는 것: ① 아무도 없는 연습실(물병 다섯, 걸린 재킷) ② "재계약" 서류철을 낀 뒷모습 ③ 반쯤 지워진 "우리는 가족".
// 구도 (ART_RULES.md "사람 사건"): 뒷모습을 허리 위로 크게(머리 40칸), 거울이 "틀 안의 틀". 가장 밝은 곳은 거울에 비친 창의 도시 불빛과 비상구 초록빛.
//   소문(언팔로우)·재계약·탈퇴 세 단계에 같은 그림. 그룹·회사 이름 없음(물병 이름표는 흐린 띠).
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#262236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function emptyPractice(canvases, dpr) {
    const W = 358, H = 240, seed = 741;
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

    // ── 어두운 방: 벽은 푸른 회색, 바닥은 식은 나무색 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.85, amp: 3, seg: 9, blooms: 1, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a3e58'); g.addColorStop(0.68, '#4a4c66'); g.addColorStop(0.72, '#5a4a40'); g.addColorStop(1, '#3a2c26'); return g; } });
    const FY = 168;   // 바닥 윗선
    // 바닥 널빤지 (원근: 앞으로 올수록 넓다)
    for (let k = 0; k < 9; k++) { const y = FY + 4 + k * k * 1.1 + k * 3; line([[4, y], [354, y + 1]], { c: '#2a1c16', w: 0.7, a: 0.3, gap: 0.2, wob: 0.8 }); }
    for (let x = 20; x < 354; x += 46) line([[x, FY], [x - 18, H]], { c: '#2a1c16', w: 0.6, a: 0.2, gap: 0.3 });
    P.wash(R(4, FY, 350, 70), '#1a1410', { a: 0.25, amp: 1, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, FY, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#1a1410'); return g; } });

    // ── 거울 벽 (뒤): 거울에는 카메라 뒤의 창과 도시 불빛, 복도 문의 따뜻한 빛이 비친다 ──
    const MX = 26, MY = 22, MW = 282, MH = FY - 22 - MY;
    line(R(MX - 3, MY - 3, MW + 6, MH + 6), { w: 1.2, closed: true, c: '#181626' });
    P.base(R(MX, MY, MW, MH), '#2e3450', 0.4);
    P.wash(R(MX, MY, MW, MH), '#263050', { a: 0.6, amp: 0.8, gran: 0.04, grad: (t) => { const g = t.createLinearGradient(MX, MY, MX + MW, MY + MH); g.addColorStop(0, '#1e2440'); g.addColorStop(0.5, '#2c3658'); g.addColorStop(1, '#1a2038'); return g; } });
    { // 비친 창: 밤 도시
      const wx = 60, wy = 38, ww = 110, wh = 62;
      P.base(R(wx, wy, ww, wh), '#141a36', 0.3); P.wash(R(wx, wy, ww, wh), '#1c2650', { a: 0.6, amp: 0.6, gran: 0.03, grad: (t) => { const g = t.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#101430'); g.addColorStop(1, '#3a3a6a'); return g; } });
      const sk = [[wx + 4, wy + 40, 14, 22], [wx + 20, wy + 30, 10, 32], [wx + 32, wy + 44, 18, 18], [wx + 52, wy + 22, 12, 40], [wx + 66, wy + 36, 16, 26], [wx + 84, wy + 28, 10, 34], [wx + 96, wy + 42, 12, 20]];
      for (const [x, y, w, h] of sk) { P.base(R(x, y, w, h), '#0c1028', 0.2); for (let yy = y + 3; yy < y + h - 2; yy += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (P.r() < 0.5) P.base(R(xx, yy, 2, 2.4), P.r() < 0.3 ? '#ffd890' : '#8ab0ff', 0.05); }
      P.wash(El(wx + 90, wy + 12, 6, 6, 16), '#fff2c8', { a: 0.8, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });   // 달
      line(R(wx, wy, ww, wh), { w: 1, closed: true, c: '#4a4a6a' }); line([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], { w: 0.8, c: '#4a4a6a' });
      P.wash(R(wx - 8, wy - 6, ww + 16, wh + 12), '#6a7ad8', { a: 0.16, mode: 'screen', amp: 2, edge: 0, gran: 0 });   // 창빛이 거울에 번진다
    }
    { // 비친 복도 문: 따뜻한 빛 한 줄 (카메라 뒤 열린 문)
      P.wash(R(214, 36, 22, 108), '#ffd9a0', { a: 0.5, mode: 'screen', amp: 1, edge: 0, gran: 0 }); line(R(214, 36, 22, 108), { w: 0.8, closed: true, c: '#6a5a4a', a: 0.6 });
      P.wash(R(206, 36, 38, 108), '#ffd9a0', { a: 0.16, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    }
    // 비친 바닥선과 거울 속 물병 (거울 속은 흐릿하게)
    line([[MX, MY + MH - 22], [MX + MW, MY + MH - 22]], { w: 0.7, a: 0.45, c: '#6a6a8a' });
    // 발레 바
    fill(R(MX - 6, 108, MW + 12, 4), '#b89a70', { a: 0.9 }); line(R(MX - 6, 108, MW + 12, 4), { w: 0.8, closed: true });
    for (const x of [MX + 20, MX + MW / 2, MX + MW - 20]) { fill(R(x - 2, 112, 4, 16), '#6a6a74', { a: 0.9 }); line(R(x - 2, 112, 4, 16), { w: 0.7, closed: true }); }
    // 거울에 비친 매니저의 그림자 (오른쪽 가장자리, 어둡게)
    P.wash(smooth([[262, 150], [264, 92], [276, 76], [300, 76], [308, 94], [308, 150]], false, 3), '#141426', { a: 0.6, amp: 1, edge: 0.2, gran: 0.04 });
    P.wash(El(288, 64, 12, 13, 16), '#141426', { a: 0.6, amp: 0.6, edge: 0.2 });
    // 거울의 비낀 빛과 먼지 자국
    P.wash([[MX + 60, MY], [MX + 84, MY], [MX + 20, MY + MH], [MX, MY + MH]], '#ffffff', { a: 0.08, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });
    // 비상구 표시 (거울 위 왼쪽): 초록빛
    P.base(R(34, 6, 26, 11), '#1a6a3a', 0.2); P.wash(R(26, 2, 42, 20), '#5aff9a', { a: 0.35, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.text('비상구', 47, 14.5, NOTO(700, 5.5), '#d8ffe8', { mode: 'source-over', a: 0.95, align: 'center' });

    // ── 왼쪽 벽: 화이트보드 "우리는 가족" (뒷글자 반쯤 지움), 벽시계 ──
    { const bx = 4, by = 40, bw = 20, bh = 90;   // 벽이 거의 안 보여 보드는 옆에서 비스듬히
      // 대신 거울 왼쪽 아래 바닥에 세워 둔 이동식 화이트보드로
    }
    { const bx = 10, by = 118, bw = 78, bh = 54;
      fill(R(bx + 4, by + 5, bw, bh), '#2a2436', { a: 0.3 });
      P.base(R(bx, by, bw, bh), '#eef0f2', 0.5); P.wash(R(bx, by, bw, bh), '#d8dce4', { a: 0.3, amp: 0.6, gran: 0.08 }); line(R(bx, by, bw, bh), { w: 1.1, closed: true, c: '#5a5a6a' });
      P.text('우리는', bx + 8, by + 22, GAEGU(700, 13), '#2a3a9a', { mode: 'source-over', a: 1 });
      P.text('가', bx + 14, by + 44, GAEGU(700, 15), '#2a3a9a', { mode: 'source-over', a: 1 });
      // 뒷글자 "족"은 지우개가 지나가 반쯤만 남았다
      P.text('족', bx + 32, by + 44, GAEGU(700, 15), '#2a3a9a', { mode: 'source-over', a: 0.3 });
      P.wash(smooth([[bx + 30, by + 30], [bx + 54, by + 27], [bx + 60, by + 49], [bx + 36, by + 52]], true, 3), '#b8bcd8', { a: 0.3, amp: 1, edge: 0, gran: 0.12 });
      line(smooth([[bx + 34, by + 33], [bx + 50, by + 31]], false, 2), { w: 0.6, a: 0.3, c: '#2a3a9a' }); line(smooth([[bx + 38, by + 48], [bx + 56, by + 46]], false, 2), { w: 0.6, a: 0.3, c: '#2a3a9a' });
      fill(R(bx + bw - 24, by + bh - 6, 18, 6), '#3a4a6a', { a: 0.9 }); line(R(bx + bw - 24, by + bh - 6, 18, 6), { w: 0.7, closed: true });   // 지우개
      // 바퀴 달린 다리
      for (const x of [bx + 10, bx + bw - 10]) { line([[x, by + bh], [x, by + bh + 20]], { w: 1.4, c: '#3a3a4a' }); fill(El(x, by + bh + 22, 3, 3, 10), '#2a2a34', { a: 0.95 }); }
    }

    // ── 바닥: 의자(재킷 걸림), 물병 다섯, 대형 테이프 표시 ──
    for (const [x, y] of [[110, 186], [150, 182], [190, 186], [230, 190], [96, 206]]) { line([[x - 4, y - 3], [x + 4, y + 3]], { w: 1.6, c: '#c8c0a8', a: 0.55, gap: 0 }); line([[x + 4, y - 3], [x - 4, y + 3]], { w: 1.6, c: '#c8c0a8', a: 0.55, gap: 0 }); }   // 동선 테이프 X
    { // 접이식 의자와 무대 재킷
      const cx = 128, cy = 150;
      fill(R(cx - 14, cy + 4, 28, 3), '#3a3a4a', { a: 0.95 }); line(R(cx - 14, cy + 4, 28, 3), { w: 0.7, closed: true });
      for (const [a, b] of [[[cx - 12, cy + 7], [cx - 15, cy + 40]], [[cx + 12, cy + 7], [cx + 15, cy + 40]], [[cx - 10, cy + 7], [cx + 13, cy + 40]], [[cx + 10, cy + 7], [cx - 13, cy + 40]]]) line([a, b], { w: 1.3, c: '#4a4a5a' });
      const jk = smooth([[cx - 16, cy - 26], [cx - 4, cy - 34], [cx + 8, cy - 32], [cx + 18, cy - 22], [cx + 16, cy + 6], [cx + 6, cy + 14], [cx - 12, cy + 12], [cx - 18, cy - 4]], true, 4);
      fill(jk, '#d84a7a', { a: 0.95 }); line(jk, { w: 1, closed: true });
      for (let k = 0; k < 14; k++) P.dab(cx - 12 + P.rand(0, 28), cy - 28 + P.rand(0, 36), 1.2, 1.2, '#fff0c0', 0.9);   // 반짝이
      line(smooth([[cx - 8, cy - 30], [cx - 4, cy - 10], [cx - 2, cy + 8]], false, 3), { w: 0.7, a: 0.6 });
    }
    { // 물병 다섯, 마스킹 테이프 이름표(흐린 띠). 하나는 쓰러짐
      const bots = [[160, 190, 0], [184, 193, 0], [208, 196, 0], [232, 199, 0], [262, 204, 1]];
      bots.forEach(([x, y, down], i) => {
        if (!down) {
          const b = smooth([[x - 6, y], [x - 6, y - 24], [x - 3, y - 30], [x + 3, y - 30], [x + 6, y - 24], [x + 6, y]], true, 3);
          P.base(b, '#dfe8f2', 0.4); P.wash(b, '#b8d0e8', { a: 0.5, amp: 0.5, edge: 0.4, gran: 0.05 }); line(b, { w: 0.9, closed: true });
          fill(R(x - 4, y - 34, 8, 5), '#4a78c8', { a: 0.95 }); line(R(x - 4, y - 34, 8, 5), { w: 0.7, closed: true });
          P.base(R(x - 7, y - 16, 14, 6), '#f4ecd0', 0.3); line(R(x - 7, y - 16, 14, 6), { w: 0.6, closed: true, a: 0.6 }); P.wash(R(x - 5, y - 14.5, 10, 3), '#7a7a8a', { a: 0.45, amp: 0.3, edge: 0 });
          P.wash(R(x - 3, y - 26, 2, 14), '#ffffff', { a: 0.35, mode: 'screen', amp: 0.2, edge: 0, gran: 0 });
        } else {
          const b = smooth([[x - 18, y - 4], [x + 8, y - 8], [x + 14, y - 6], [x + 14, y], [x + 8, y + 2], [x - 18, y + 4]], true, 3);
          P.base(b, '#dfe8f2', 0.4); P.wash(b, '#b8d0e8', { a: 0.5, amp: 0.5, edge: 0.4, gran: 0.05 }); line(b, { w: 0.9, closed: true });
          fill(R(x + 14, y - 6, 5, 7), '#4a78c8', { a: 0.95 }); line(R(x + 14, y - 6, 5, 7), { w: 0.7, closed: true });
          P.base(R(x - 10, y - 5, 12, 7), '#f4ecd0', 0.3); P.wash(R(x - 8, y - 3.5, 8, 3), '#7a7a8a', { a: 0.45, amp: 0.3, edge: 0 });
        }
        P.wash(El(x + 4, y + 3, 12, 3, 14), '#1a1410', { a: 0.3, amp: 0.8, edge: 0 });
      });
    }

    // ── 오른쪽 앞: 매니저의 뒷모습 (허리 위, 머리 40칸), 왼팔에 낀 서류철 "재계약" ──
    const cx = 304, cy = 74;
    const bodyP = smooth([[cx - 54, H + 6], [cx - 52, 150], [cx - 44, 118], [cx - 26, 106], [cx - 6, 104], [cx + 20, 108], [cx + 38, 122], [cx + 48, 156], [cx + 52, H + 6]], false, 4);
    fill(bodyP, '#262a44', { a: 0.97 }); line(bodyP, { w: 1.1 });
    P.wash(smooth([[cx - 46, 120], [cx - 30, 108], [cx - 4, 104], [cx - 2, H], [cx - 50, H]], true, 3), '#1a1c30', { a: 0.35, amp: 0.8, edge: 0.2, gran: 0.04 });   // 등의 그늘 쪽
    line(smooth([[cx - 2, 106], [cx, 150], [cx + 2, H]], false, 3), { w: 0.8, a: 0.5 });   // 등 솔기
    P.wash(R(cx - 20, 104, 44, 8), '#eaeaf2', { a: 0.9, amp: 0.4, edge: 0.3 }); line([[cx - 20, 112], [cx + 24, 112]], { w: 0.8, a: 0.6 });   // 셔츠 깃
    const neck = smooth([[cx - 11, 108], [cx - 10, 94], [cx + 10, 94], [cx + 11, 108]], true, 3); P.base(neck, '#e8bc9a', 0.4); P.wash(neck, '#c89070', { a: 0.5, amp: 0.5 });
    const head = El(cx, cy, 22, 24, 24); P.base(head, '#2a2026', 0.6); P.wash(head, '#1c1820', { a: 0.6, amp: 1, edge: 0.3, gran: 0.04 }); line(head, { w: 1, closed: true });
    P.wash(El(cx - 8, cy - 10, 10, 8, 14), '#4a4050', { a: 0.5, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });   // 머리의 빛
    P.wash(El(cx + 20, cy + 6, 4, 6, 12), '#e8bc9a', { a: 0.7, amp: 0.4 }); line(El(cx + 20, cy + 6, 4, 6, 12), { w: 0.7, closed: true, a: 0.6 });   // 귀
    { // 왼쪽 옆구리에 낀 서류철: 몸 왼쪽 가장자리에서 삐져나온다. 소매는 서류철 위를 지나 손이 아래 모서리를 쥔다
      const fx0 = cx - 118, fy0 = 140;
      const fo = [[fx0, fy0 + 12], [fx0 + 66, fy0], [fx0 + 70, fy0 + 52], [fx0 + 4, fy0 + 64]];
      P.wash(fo.map(([x, y]) => [x + 3, y + 5]), '#1a1410', { a: 0.35, amp: 1, edge: 0 });
      fill(fo, '#e8d8b0', { a: 0.95 }); line(fo, { w: 1, closed: true });
      line([[fx0 + 6, fy0 + 18], [fx0 + 62, fy0 + 8]], { w: 0.6, a: 0.5 });
      const lab = [[fx0 + 12, fy0 + 24], [fx0 + 54, fy0 + 16], [fx0 + 56, fy0 + 32], [fx0 + 14, fy0 + 40]];
      P.base(lab, '#fbfaf2', 0.3); line(lab, { w: 0.7, closed: true, a: 0.7 });
      P.ctx.save(); P.ctx.translate(fx0 + 34, fy0 + 29); P.ctx.rotate(-0.18); P.text('재계약', 0, 3.5, NOTO(700, 9), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' }); P.ctx.restore();
      // 소매: 어깨에서 내려와 서류철의 오른쪽 아래를 누른다
      const arm = smooth([[fx0 + 44, fy0 + 70], [fx0 + 48, fy0 + 40], [fx0 + 60, fy0 + 10], [fx0 + 86, fy0 - 10], [fx0 + 96, fy0 + 30], [fx0 + 84, fy0 + 76]], true, 4);
      fill(arm, '#262a44', { a: 0.97 }); line(arm, { w: 1, closed: true });
      P.wash(R(fx0 + 42, fy0 + 62, 20, 5), '#eaeaf2', { a: 0.9, amp: 0.4, edge: 0.3 });   // 셔츠 소맷단
      const hand = smooth([[fx0 + 46, fy0 + 66], [fx0 + 34, fy0 + 62], [fx0 + 28, fy0 + 70], [fx0 + 32, fy0 + 82], [fx0 + 48, fy0 + 84], [fx0 + 54, fy0 + 74]], true, 3);
      P.base(hand, '#e8bc9a', 0.4); P.wash(hand, '#c89070', { a: 0.4, amp: 0.5 }); line(hand, { w: 0.9, closed: true });
      for (let k = 0; k < 3; k++) line([[fx0 + 32, fy0 + 70 + k * 4], [fx0 + 44, fy0 + 70 + k * 4]], { w: 0.6, a: 0.55 });
    }
    // 복도 빛이 매니저의 오른쪽 어깨와 바닥에 떨어진다 (카메라 뒤 열린 문)
    P.wash(smooth([[cx + 10, 100], [cx + 48, 130], [cx + 54, H], [cx + 20, H]], true, 3), '#ffd9a0', { a: 0.2, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.wash([[200, H], [330, H], [300, 176], [230, 176]], '#ffd9a0', { a: 0.14, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 비상구 초록빛이 숨 쉰다 (가끔 깜빡)
      { const flick = ((t * 7) % 11 < 0.5) ? 0.4 : 1; fg.globalAlpha = (0.16 + 0.06 * Math.sin(t * 1.8)) * flick; fg.fillStyle = '#5aff9a'; fg.beginPath(); fg.ellipse(47, 12, 34, 16, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 거울 속 도시의 창이 하나씩 꺼지고 켜진다
      { fg.fillStyle = '#ffd890'; for (let i = 0; i < 6; i++) { const on = Math.sin(t * 0.6 + i * 1.7) > 0.3; if (on) { fg.globalAlpha = 0.7; fg.fillRect(66 + (i * 17) % 100, 70 + (i * 9) % 26, 2, 2.4); } } fg.globalAlpha = 1; }
      // 비친 창의 달이 은은히 떨린다
      { fg.globalAlpha = 0.08 + 0.05 * Math.sin(t * 1.1); fg.fillStyle = '#fff2c8'; fg.beginPath(); fg.arc(150, 50, 12, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 매니저의 숨: 어깨선 위 빛이 오르내린다
      { const d = Math.sin(t * 1.4) * 1.2; fg.globalAlpha = 0.1; fg.fillStyle = '#ffd9a0'; fg.beginPath(); fg.ellipse(cx + 26, 120 + d, 22, 5, 0.3, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 복도 빛 속 먼지
      for (let i = 0; i < 7; i++) { const u = (t * 0.04 + i * 0.14) % 1; fg.globalAlpha = 0.2 + 0.2 * Math.sin(t * 1.3 + i); fg.fillStyle = '#fff4d8'; fg.fillRect(226 + i * 14 + Math.sin(t * 0.5 + i) * 3, 176 + u * 60, 1.2, 1.2); }
      fg.globalAlpha = 1;
      // 재킷의 반짝이가 하나씩 빛난다
      { const k = Math.floor(t * 2.5) % 5; fg.globalAlpha = 0.9; fg.fillStyle = '#fffbe0'; fg.fillRect(118 + k * 5, 128 + (k * 7) % 20, 1.6, 1.6); fg.globalAlpha = 1; }
      // 쓰러진 물병이 아주 조금 구른다 (에어컨 바람)
      { const r = Math.max(0, Math.sin(t * 0.9)) * 1.5; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(248 + r, 198, 18, 1.2); fg.globalAlpha = 1; }
      // 거울 위쪽 형광등 하나가 죽어 가며 깜빡인다
      if ((t % 5) > 4.7 && Math.floor(t * 30) & 1) { fg.globalAlpha = 0.12; fg.fillStyle = '#e8f0ff'; fg.fillRect(MX, MY, MW, 30); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.emptyPractice = { w: 358, h: 240, setup: emptyPractice };
})(typeof globalThis !== 'undefined' ? globalThis : this);
