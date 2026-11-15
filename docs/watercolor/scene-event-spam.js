// 이벤트 한 컷: 고객 정보 유출 (전용 그림, data-leak). 수채화 펜 담채판, 358×240.
//   spamFlood: 새벽, 머리맡 협탁 위에 놓인 폰이 멈추지 않고 울린다. 잠금 화면에 모르는 번호의 문자가 쌓인다(대출 광고, 레플리카, 시키지 않은 인증번호, 택배 주소 확인 링크).
//   오른쪽에서 들어온 손가락이 폰을 집을까 말까 멈춰 있다. 충전선은 꽂힌 채.
// 읽혀야 하는 것: ① 어둠 속에서 혼자 환한 폰과 쌓이는 문자 ② "02:13"과 시키지 않은 "인증번호" ③ 멈칫한 손.
// 그림 속 글자: 회사 이름 없음. 보낸 쪽은 모르는 번호와 "Web발신"뿐. 2026-11-15 규칙.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e2036';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function spamFlood(canvases, dpr) {
    const W = 358, H = 240, seed = 581;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);

    // ── 어두운 방: 협탁 윗면(나무)을 위에서 비스듬히 본다. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 1, gran: 0.06, edge: 0.3, grad: (t) => { const g = t.createRadialGradient(150, 120, 20, 150, 120, 260); g.addColorStop(0, '#2a2740'); g.addColorStop(0.5, '#171528'); g.addColorStop(1, '#0a0a16'); return g; } });
    // 협탁 윗면: 짙은 나무. 왼쪽 위 모서리 너머는 바닥(더 어둡다)
    const top = smooth([[4, 60], [250, 24], [354, 40], [354, 236], [4, 236]], true, 4);
    P.wash(top, '#4a3426', { a: 0.55, amp: 2, gran: 0.1, blooms: 1 });
    for (let k = 0; k < 7; k++) line([[10, 80 + k * 24], [350, 52 + k * 26 + (k % 2) * 5]], { c: '#2a1a12', w: 0.6, gap: 0.3, a: 0.4, wob: 1.4 });   // 나뭇결
    line(smooth([[4, 60], [250, 24], [354, 40]], false, 4), { c: '#6a4a36', w: 1, a: 0.6 });
    // 왼쪽 위: 꺼진 스탠드의 발치와 물컵
    P.base(El(62, 60, 26, 9, 20), '#2a2438', 0.5); line(El(62, 60, 26, 9, 20), { c: '#0c0c18', w: 0.9, closed: true, a: 0.7 });
    P.base(R(58, 20, 8, 40), '#2a2438', 0.4); line(R(58, 20, 8, 40), { c: '#0c0c18', w: 0.8, closed: true, a: 0.6 });
    const cup = smooth([[300, 70], [334, 70], [330, 112], [304, 112]], true, 2);
    P.base(cup, '#2e3450', 0.4); P.wash(cup, '#1a1e34', { a: 0.4, amp: 0.6 }); line(cup, { c: '#5a6080', w: 0.9, closed: true, a: 0.7 });
    P.base(El(317, 70, 17, 5, 16), '#3a4260', 0.3); line(El(317, 70, 17, 5, 16), { c: '#7a84a8', w: 0.8, closed: true, a: 0.7 });
    P.base(smooth([[304, 90], [330, 90], [330, 112], [304, 112]], true, 2), '#4a6a98', 0.3);   // 물
    // 알람 시계 (왼쪽 아래): 빨간 숫자 02:13 (frame이 깜빡이는 점을 그린다)
    P.base(R(14, 150, 58, 30), '#141424', 0.5); line(R(14, 150, 58, 30), { c: '#05050e', w: 1, closed: true });
    P.text('02:13', 43, 171, '700 14px "Courier New", monospace', '#ff5a4a', { mode: 'source-over', a: 0.95, align: 'center' });
    P.wash(El(43, 165, 34, 16, 16), '#ff5a4a', { a: 0.12, mode: 'screen', amp: 2, edge: 0, gran: 0 });

    // ── 폰: 협탁 위에 비스듬히 누워 있다 (-9°). 화면이 방에서 가장 밝다 ──
    const PCX = 196, PCY = 128, ANG = -9 * Math.PI / 180;
    const rot = (f) => { for (const g of [P.ctx, P.t]) { g.save(); g.translate(PCX, PCY); g.rotate(ANG); g.translate(-PCX, -PCY); } f(); for (const g of [P.ctx, P.t]) g.restore(); };
    const pw = 112, ph = 226, px = PCX - pw / 2, py = PCY - ph / 2, sx = px + 6, sy = py + 7, sw = pw - 12, sh = ph - 14;
    // 화면 빛: 협탁과 벽에 번진다 (회전 전, 넓게)
    P.wash(El(PCX, PCY, 134, 168, 30), null, { a: 0.55, mode: 'screen', amp: 2, edge: 0, gran: 0, grad: (t) => { const g = t.createRadialGradient(PCX, PCY, 30, PCX, PCY, 160); g.addColorStop(0, 'rgba(200,218,255,0.95)'); g.addColorStop(0.45, 'rgba(190,210,255,0.35)'); g.addColorStop(1, 'rgba(190,210,255,0)'); return g; } });
    let cardsY = [];
    rot(() => {
      // 충전선: 폰 아래로 나가 협탁 가장자리로
      line(smooth([[PCX, py + ph], [PCX + 6, py + ph + 24], [PCX - 10, py + ph + 60]], false, 5), { c: '#e8e8f0', w: 2.2, gap: 0, a: 0.9, wob: 0.4 });
      P.wash(smooth([[px - 4, py + 12], [px + pw + 10, py + 8], [px + pw + 14, py + ph + 6], [px - 2, py + ph + 10]], true, 3), '#06060f', { a: 0.5, amp: 2, edge: 0.3 });   // 그림자
      P.base(smooth([[px, py + 10], [px + 10, py], [px + pw - 10, py], [px + pw, py + 10], [px + pw, py + ph - 10], [px + pw - 10, py + ph], [px + 10, py + ph], [px, py + ph - 10]], true, 3), '#1c1e34', 0.5);
      P.base(R(sx, sy, sw, sh), '#0e1a3a', 0.3);
      P.wash(R(sx, sy, sw, sh), null, { a: 0.9, amp: 0.4, edge: 0, gran: 0, mode: 'source-over', grad: (t) => { const g = t.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#223a7a'); g.addColorStop(0.5, '#1a2c5c'); g.addColorStop(1, '#101a3a'); return g; } });
      // 잠금 화면: 시각, 날짜
      P.text('02:13', PCX, sy + 30, NOTO(300, 22), '#ffffff', { mode: 'source-over', a: 0.98, align: 'center' });
      P.text('4월 3일 금요일', PCX, sy + 41, NOTO(500, 6.5), '#c8d4f0', { mode: 'source-over', a: 0.95, align: 'center' });
      // 알림 머리: 수는 frame이 쓴다
      P.text('알림', sx + 8, sy + 56, NOTO(700, 6.5), '#dce4f8', { mode: 'source-over', a: 0.95 });
      // 쌓인 문자 카드: 보낸 쪽은 모르는 번호, 글은 광고·인증번호·택배 링크. 아래로 갈수록 겹쳐 잘린다
      const cards = [
        ['010-5839-○○○○', '[Web발신] (광고) 고객님께만 드리는 특별 한도 3,000만 원'],
        ['1588-○○○○', '[인증번호] 482913  타인에게 알려주지 마세요'],
        ['+82 70-4○○○-', '(광고) 명품 S급 레플리카 90% 할인 ☆ 오늘만'],
        ['010-2○○○-7○○○', '택배 주소 불일치. 아래 링크에서 다시 확인 http://…'],
        ['+1 (209) ○○○', '안녕하세요 대리님, 맞으시죠? 잠깐 통화 가능할까요'],
        ['015○-○○○○', '(광고) 회원님 무료 코인 100개 지급! 지금 받기'],
        ['010-9○○○-', '[Web발신] 신용점수 조회 1회 무료 → 지금 확인'],
      ];
      let y = sy + 61;
      cards.forEach((c, i) => {
        const h = 24;
        P.base(R(sx + 4, y, sw - 8, h), i === 0 ? '#ffffff' : '#eef1f8', 0.3);
        P.base(El(sx + 12, y + 8, 4.5, 4.5, 12), '#34c759', 0.2); P.text('문자', sx + 20, y + 10.5, NOTO(700, 5), '#4a4a66', { mode: 'source-over', a: 0.9 });
        P.text(c[0], sx + sw - 10, y + 10.5, NOTO(500, 5), '#8a8aa8', { mode: 'source-over', a: 0.9, align: 'right' });
        P.ctx.save(); P.ctx.beginPath(); P.ctx.rect(sx + 6, y + 12, sw - 12, 11); P.ctx.clip();
        P.text(c[1], sx + 8, y + 20, NOTO(c[1].indexOf('인증번호') >= 0 ? 700 : 500, 5.5), c[1].indexOf('인증번호') >= 0 ? '#c0282c' : '#1e2036', { mode: 'source-over', a: 0.95 });
        P.ctx.restore();
        cardsY.push(y);
        y += h + 3;
      });
      // 아래 가장자리: 더 쌓인 카드가 겹쳐 보인다 ("+ 56개")
      P.base(R(sx + 7, y, sw - 14, 6), '#c8d0e4', 0.2); P.base(R(sx + 10, y + 4, sw - 20, 5), '#a8b2cc', 0.2);
    });

    // ── 멈칫한 손: 오른쪽 가장자리에서 폰 쪽으로 손가락 둘이 들어와 있다 ──
    const SKIN = '#f2c4a0', SKIN2 = '#d89a78';
    const hand = smooth([[358, 150], [330, 148], [296, 158], [270, 176], [268, 188], [290, 196], [330, 192], [358, 196]], true, 4);
    P.base(hand, SKIN, 0.6); P.wash(hand, SKIN2, { a: 0.35, amp: 0.6, grad: (t) => { const g = t.createLinearGradient(270, 0, 358, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, SKIN2); return g; } }); line(hand, { w: 1, closed: true });
    const f2 = smooth([[358, 196], [330, 194], [300, 200], [284, 212], [286, 222], [310, 224], [340, 218], [358, 220]], true, 4);
    P.base(f2, SKIN, 0.6); P.wash(f2, SKIN2, { a: 0.4, amp: 0.6 }); line(f2, { w: 1, closed: true });
    for (const [x, y] of [[274, 182], [290, 216]]) { P.base(El(x, y, 4.5, 3.2, 10), '#f6d8c8', 0.2); line(El(x, y, 4.5, 3.2, 10), { w: 0.6, closed: true, a: 0.6 }); }   // 손톱
    line(smooth([[306, 160], [312, 170], [308, 186]], false, 4), { w: 0.7, gap: 0.2, a: 0.5 }); line(smooth([[318, 200], [324, 210], [320, 220]], false, 4), { w: 0.7, gap: 0.2, a: 0.5 });   // 마디 주름
    P.wash(El(286, 186, 22, 30, 16), '#c8dcff', { a: 0.25, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 화면 빛이 닿은 손끝
    // 벽에 기댄 폰 빛의 테두리(가장자리 어둠을 한 번 더 눌러 폰이 가장 밝게)
    P.wash(smooth([[4, 12], [354, 8], [354, 60], [4, 70]], true, 4), '#06060f', { a: 0.4, amp: 3, edge: 0 });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 진동: 폰 둘레의 짧은 선이 떨리고, 화면 빛이 숨 쉬듯, 알림 수가 는다, 새 카드가 위에서 미끄러져 들어온다
      const tt = t + 0.5, buzz = (tt % 1.3) < 0.45, k = Math.floor(t * 30) & 1;   // 4초 멈춤 그림(갤러리)에서는 카드가 미끄러지는 중이 아니게 반 박자 민다
      if (buzz) {
        fg.save(); fg.translate(PCX, PCY); fg.rotate(ANG); fg.translate(-PCX, -PCY);
        fg.strokeStyle = '#dce8ff'; fg.lineWidth = 1.2; fg.globalAlpha = 0.8;
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const yy = py + 40 + i * 60 + k * 3, xx = s < 0 ? px - 6 - i * 0.5 : px + pw + 6; fg.beginPath(); fg.moveTo(xx + s * (2 + k), yy - 8); fg.lineTo(xx + s * (5 + k), yy); fg.lineTo(xx + s * (2 + k), yy + 8); fg.stroke(); }
        fg.restore();
      }
      const b = 0.5 + 0.5 * Math.sin(t * 2.2);
      fg.globalAlpha = 0.05 + 0.07 * b; fg.fillStyle = '#bcd4ff'; fg.beginPath(); fg.ellipse(PCX, PCY, 130, 160, 0, 0, 7); fg.fill(); fg.globalAlpha = 1;
      fg.save(); fg.translate(PCX, PCY); fg.rotate(ANG); fg.translate(-PCX, -PCY);
      fg.font = '700 6.5px "Noto Sans KR", sans-serif'; fg.fillStyle = '#dce4f8'; fg.textAlign = 'left'; fg.textBaseline = 'alphabetic';
      fg.fillText(String(63 + Math.floor(tt / 1.3)) + '개', sx + 24, sy + 56);
      // 새 카드: 1.3초마다 위에서 내려와 첫 카드 자리에 멈춘다 (이미 그려진 카드 위를 덮는다)
      const u = (tt % 1.3) / 1.3;
      if (u < 0.28) {
        const e = 1 - Math.pow(1 - u / 0.28, 3), y0 = cardsY[0] - 30 + 30 * e;
        fg.save(); fg.beginPath(); fg.rect(sx, sy + 58, sw, 32); fg.clip();
        fg.fillStyle = '#ffffff'; fg.globalAlpha = 0.5 + 0.5 * e; fg.beginPath(); fg.roundRect(sx + 4, y0, sw - 8, 24, 2); fg.fill();
        fg.globalAlpha = 1; fg.fillStyle = '#34c759'; fg.beginPath(); fg.arc(sx + 12, y0 + 8, 4.5, 0, 7); fg.fill();
        fg.fillStyle = '#4a4a66'; fg.font = '700 5px "Noto Sans KR", sans-serif'; fg.fillText('문자', sx + 20, y0 + 10.5);
        fg.textAlign = 'right'; fg.fillStyle = '#8a8aa8'; fg.font = '500 5px "Noto Sans KR", sans-serif'; fg.fillText(['010-3○○○-', '+82 2-○○○-', '070-8○○○-'][Math.floor(tt / 1.3) % 3], sx + sw - 10, y0 + 10.5);
        fg.textAlign = 'left'; fg.fillStyle = '#1e2036'; fg.font = '500 5.5px "Noto Sans KR", sans-serif'; fg.fillText(['[Web발신] (광고) 고객님 한도 승인!', '(광고) 지금 가입하면 쿠폰 100%', '본인 확인 필요. 아래 링크 클릭 →'][Math.floor(tt / 1.3) % 3], sx + 8, y0 + 20);
        fg.restore();
      }
      fg.restore();
      // 알람 시계의 콜론이 깜빡인다
      if (Math.floor(t) & 1) { fg.fillStyle = '#141424'; fg.fillRect(40, 158, 6, 16); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.spamFlood = { w: 358, h: 240, setup: spamFlood };
})(typeof globalThis !== 'undefined' ? globalThis : this);
