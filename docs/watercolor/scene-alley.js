// 수채화 장면: 아침 출근길 골목의 동네 슈퍼 (08:12). 390×844.
// 층: 하늘(back) → 흐르는 구름과 새(clouds, 매 장면) → 건물·사람(front) → 움직이는 작은 것들(fx, 매 장면) → 종이 결(paper)
(function (root) {
  'use strict';
  const { Painter } = root.WC;
  const R = Painter.rect, E = Painter.ellipse;

  const W = 390, H = 844;
  const INK = '#4e3a42', RED_INK = '#c25b3f', SOFT_INK = '#8a7684';

  function paintBack(P) {
    const g = P.ctx;
    g.fillStyle = P.paperColor; g.fillRect(0, 0, W, H);
    P.wash(R(-10, -10, W + 20, 560), null, {
      a: 0.85, layers: 2, amp: 3, edge: 0, gran: 0.4, blooms: 6,
      grad: (t) => { const l = t.createLinearGradient(0, 0, 0, 520); l.addColorStop(0, '#4fa3d6'); l.addColorStop(0.45, '#7fc0e2'); l.addColorStop(1, '#d8edf0'); return l; },
    });
    for (let i = 0; i < 5; i++) { // 붓이 지나간 결
      const y = P.rand(10, 220), x = P.rand(-40, 300);
      P.wash([[x, y], [x + P.rand(80, 160), y - 8], [x + P.rand(90, 170), y + 6], [x + 10, y + 12]], '#4fa3d6', { a: 0.12, edge: 0.3, gran: 0.3 });
    }
  }

  function makeCloud(circles, seed, w, h, dpr) {
    const c = document.createElement('canvas');
    const P = new Painter(c, w, h, dpr, seed);
    const bottom = Math.max(...circles.map((q) => q[1])) + 8;
    P.cloud(circles, { bottom: bottom });
    P.fadeOut(bottom - 30, bottom + 1); // 아래쪽은 하늘로 스며들게
    return c;
  }

  function paintFront(P) {
    // ── 슈퍼 뒤의 나무 ──
    P.foliage(212, 330, 52, 42, { n: 46 });
    P.foliage(272, 300, 62, 50, { n: 60 });
    P.foliage(338, 296, 58, 50, { n: 56 });
    P.foliage(384, 334, 36, 52, { n: 34 });

    // ── 슈퍼 건물 ──
    P.base(R(166, 346, 230, 352));
    P.wash(R(166, 346, 230, 98), '#f2e2c4', { a: 0.5, blooms: 2 });
    P.foliage(386, 436, 16, 56, { n: 18, opaque: false });            // 오른쪽으로 흘러내린 넝쿨
    P.foliage(176, 360, 22, 18, { n: 14, opaque: false });
    // 지붕 위 실외기
    P.base(R(318, 318, 48, 34));
    P.wash(R(318, 318, 48, 34), '#e2dfe6', { a: 0.5 });
    P.wash(R(318, 340, 48, 12), '#b9b4cf', { a: 0.35, edge: 0.2 });
    P.inkRect(318, 318, 48, 34, { c: INK, w: 0.9 });
    P.inkCircle(334, 335, 11, { c: INK, w: 0.8 });
    for (let k = 0; k < 4; k++) P.ink([[334, 335], [334 + Math.cos(k * 1.57 + 0.4) * 9, 335 + Math.sin(k * 1.57 + 0.4) * 9]], { c: SOFT_INK, w: 0.7 });
    for (let y = 324; y < 348; y += 4) P.ink([[350, y], [362, y]], { c: SOFT_INK, w: 0.6 });

    // 간판
    P.base(R(182, 372, 204, 58));
    P.wash(R(182, 372, 204, 58), '#f7f1e3', { a: 0.4, edge: 0.3 });
    P.wash(R(192, 384, 30, 30), '#3a6fc6', { a: 0.85 });
    P.text('24', 207, 405, '700 15px "Noto Sans KR", sans-serif', '#ffffff', { mode: 'source-over', align: 'center', a: 1 });
    P.text('행운슈퍼', 300, 412, '700 38px Gaegu, cursive', '#d23b34', { align: 'center' });
    P.text('야채 · 과일 · 생활잡화', 300, 426, '700 13px Gaegu, cursive', '#2f8a5a', { align: 'center' });
    P.inkRect(182, 372, 204, 58, { c: INK, w: 1.1 });

    // 차양 (파랑·흰 줄무늬, 아래가 물결)
    P.base([[160, 440], [402, 440], [406, 492], [156, 492]]);
    for (let i = 0; i < 12; i++) {
      if (i % 2) continue;
      const x = 160 + i * 20.3;
      P.wash([[x, 440], [x + 20.3, 440], [x + 20.6, 488], [x - 0.4, 488]], '#3a6fc6', { a: 0.82, layers: 2, edge: 0.6, gran: 0.25 });
    }
    for (let i = 0; i < 12; i++) { // 물결 끝단
      const x = 156 + i * 20.8;
      P.wash(E(x + 10.4, 489, 10.4, 7, 16).filter((q) => q[1] >= 488), i % 2 ? '#d9e4f2' : '#3a6fc6', { a: i % 2 ? 0.4 : 0.85, edge: 0.4 });
      P.ink(E(x + 10.4, 489, 10.4, 7, 16).filter((q) => q[1] >= 488.5), { c: INK, w: 0.8, seg: 3 });
    }
    P.wash([[160, 466], [402, 466], [406, 492], [156, 492]], '#6b66a8', { a: 0.18, edge: 0, gran: 0.2 });
    P.ink([[160, 440], [402, 440]], { c: INK, w: 1.1 });
    P.ink([[160, 440], [156, 490]], { c: INK, w: 1 }); P.ink([[402, 440], [406, 490]], { c: INK, w: 1 });
    // 차양 아래 그늘과 가게 앞면
    P.wash(R(166, 494, 230, 204), '#efe0c6', { a: 0.45, blooms: 2 });
    P.wash(R(166, 494, 230, 16), '#8d86b8', { a: 0.45, edge: 0.2 });

    // 음료 냉장고 (왼쪽)
    P.wash(R(174, 510, 58, 182), '#d8473a', { a: 0.82, edge: 0.6 });
    P.base(R(180, 524, 46, 138));
    P.wash(R(180, 524, 46, 138), '#a9cbd8', { a: 0.45, blooms: 1 });
    const bottles = ['#e8574a', '#f2c14e', '#5fae6b', '#5a8fd6', '#f08fb0', '#9b7fd0'];
    for (let r = 0; r < 5; r++) {
      const y = 528 + r * 27;
      for (let k = 0; k < 7; k++) {
        const bh = 14 + Math.floor(P.rand(0, 5));
        P.dab(184 + k * 6, y + 20 - bh / 2, 2.2, bh / 2, bottles[(r * 3 + k) % bottles.length], 0.75);
        P.dab(184 + k * 6, y + 20 - bh + 1, 1, 1.4, '#ffffff', 0.9);
      }
      P.ink([[180, y + 22], [226, y + 22]], { c: SOFT_INK, w: 0.7 });
    }
    P.inkRect(180, 524, 46, 138, { c: INK, w: 0.8 });
    P.text('시원한 음료', 203, 520, '700 10px Gaegu, cursive', '#ffffff', { mode: 'source-over', align: 'center', a: 0.95 });
    for (let x = 180; x < 228; x += 4) P.ink([[x, 668], [x, 686]], { c: '#7a2a2a', w: 0.6 });
    P.inkRect(174, 510, 58, 182, { c: INK, w: 1.1 });

    // 가게 안 (가운데, 따뜻한 불빛)
    P.wash(R(238, 510, 78, 182), '#f2a65a', { a: 0.6, blooms: 3 });
    P.wash(R(238, 600, 78, 92), '#e0853f', { a: 0.3, edge: 0.2 });
    for (let s = 0; s < 3; s++) {
      const y = 538 + s * 26;
      P.ink([[242, y], [312, y]], { c: '#8a4a2a', w: 0.8 });
      for (let k = 0; k < 9; k++) P.dab(246 + k * 7.5, y - 6, 2.6, 5, ['#e8574a', '#f6d68c', '#ffffff', '#5a8fd6', '#5fae6b'][(s + k) % 5], 0.6);
    }
    for (const m of [['라면', 252], ['커피', 278], ['김밥', 302]]) { // 메뉴 쪽지
      P.base(R(m[1] - 10, 514, 20, 12));
      P.text(m[0], m[1], 524, '700 10px Gaegu, cursive', '#7a3a2a', { align: 'center' });
    }
    P.wash(R(242, 638, 70, 54), '#b97848', { a: 0.6, edge: 0.5 });             // 계산대
    P.ink([[242, 638], [312, 638]], { c: INK, w: 1 });
    P.inkRect(238, 510, 78, 182, { c: INK, w: 1.1 });

    // 오른쪽 창과 포스터, 등
    P.wash(R(322, 510, 68, 96), '#86aebd', { a: 0.45 });
    P.wash(R(328, 518, 24, 32), '#5fae6b', { a: 0.6 });
    P.ink([[332, 528], [348, 528]], { c: '#ffffff', w: 1.2, a: 1 }); P.ink([[332, 534], [344, 534]], { c: '#ffffff', w: 1.2, a: 1 });
    P.wash(R(358, 522, 26, 20), '#f2c14e', { a: 0.6 });
    P.ink([[362, 530], [380, 530]], { c: '#b85c3c', w: 1 });
    P.inkRect(322, 510, 68, 96, { c: INK, w: 1 });
    P.ink([[311, 506], [311, 600]], { c: SOFT_INK, w: 0.6 });
    ['#e8574a', '#f2c14e', '#5fae6b', '#f08fb0', '#5a8fd6'].forEach((c, i) => {
      P.wash(E(311, 518 + i * 17, 8.5, 8, 18), c, { a: 0.75, edge: 0.6, gran: 0.2 });
      P.ink(E(311, 518 + i * 17, 8.5, 8, 18), { c: INK, w: 0.7, closed: true });
    });
    // 아이스크림 냉동고
    P.base(R(322, 622, 68, 70));
    P.wash(R(322, 622, 68, 70), '#dfe9f2', { a: 0.4 });
    P.wash(R(320, 620, 72, 13), '#4f86d6', { a: 0.75 });
    for (let k = 0; k < 4; k++) P.dab(332 + k * 15, 655, 5, 7, ['#f08fb0', '#f2c14e', '#86c05e', '#c99a76'][k], 0.6);
    P.inkRect(322, 622, 68, 70, { c: INK, w: 1 });

    // 빨간 플라스틱 의자와 고양이
    P.wash(E(270, 654, 16, 5, 18), '#e0453c', { a: 0.85 });
    for (const lx of [258, 266, 274, 282]) P.ink([[lx, 657], [lx + (lx < 270 ? -2 : 2), 692]], { c: '#c0352e', w: 1.6, a: 0.9 });
    P.wash(E(272, 642, 19, 10, 24), '#f0a35e', { a: 0.8, edge: 0.5 });          // 웅크린 몸
    P.wash(E(256, 638, 9, 8, 18), '#f0a35e', { a: 0.85 });                      // 머리
    P.wash([[250, 633], [252, 624], [256, 631]], '#f0a35e', { a: 0.85, amp: 0.3 });
    P.wash([[257, 631], [262, 624], [263, 633]], '#f0a35e', { a: 0.85, amp: 0.3 });
    for (let k = 0; k < 4; k++) P.ink([[266 + k * 5, 634], [268 + k * 5, 640]], { c: '#c96a2a', w: 1.2 });
    P.ink([[251, 639], [254, 639]], { c: INK, w: 0.9 }); P.ink([[258, 639], [261, 639]], { c: INK, w: 0.9 });
    P.ink(E(272, 642, 19, 10, 24), { c: INK, w: 0.9, closed: true });
    P.ink(E(256, 638, 9, 8, 18).filter((q) => q[1] > 632), { c: INK, w: 0.9 });

    // 가게 바닥선
    P.ink([[166, 692], [396, 692]], { c: INK, w: 1.1 });

    // ── 왼쪽 흰 벽 건물 ──
    P.base([[-6, 168], [124, 156], [152, 168], [152, 700], [-6, 700]]);
    P.wash(R(-6, 170, 130, 530), '#ece5da', { a: 0.3, blooms: 4, gran: 0.15 });
    P.wash([[124, 160], [152, 170], [152, 700], [124, 700]], '#b4b2db', { a: 0.5, blooms: 2 });   // 그늘진 옆면
    P.wash(R(-6, 560, 130, 140), null, {                                                          // 아래쪽 분홍 번짐
      a: 0.6, edge: 0, blooms: 3,
      grad: (t) => { const l = t.createLinearGradient(0, 700, 0, 560); l.addColorStop(0, '#ef8f78'); l.addColorStop(1, 'rgba(239,143,120,0)'); return l; },
    });
    // 기와 처마
    P.wash([[-8, 152], [128, 142], [158, 162], [152, 172], [-8, 174]], '#c9674a', { a: 0.85, edge: 0.6 });
    for (let x = -4; x < 150; x += 7) P.ink(E(x + 3.5, 158 + (x > 120 ? (x - 120) * 0.4 : -x * 0.06), 3.5, 3, 10).filter((q) => q[1] > 156 - x * 0.06), { c: '#8a3a28', w: 0.7 });
    P.ink([[-8, 174], [152, 172]], { c: INK, w: 1.1 });
    P.ink([[124, 158], [124, 700]], { c: INK, w: 1 }); P.ink([[152, 170], [152, 700]], { c: INK, w: 1 });
    // 창과 발코니
    P.wash(R(30, 222, 40, 56), '#6f8fbf', { a: 0.6 });
    P.wash(R(30, 222, 12, 56), '#a5623f', { a: 0.8 }); P.wash(R(58, 222, 12, 56), '#a5623f', { a: 0.8 });
    P.inkRect(30, 222, 40, 56, { c: INK, w: 1 });
    P.wash(R(22, 280, 56, 5), '#9c9aae', { a: 0.6 });
    for (let x = 24; x < 78; x += 5) P.ink([[x, 286], [x, 306]], { c: INK, w: 0.7 });
    P.ink([[22, 286], [78, 286]], { c: INK, w: 0.9 }); P.ink([[22, 306], [78, 306]], { c: INK, w: 0.9 });
    P.wash(R(56, 296, 12, 10), '#c9674a', { a: 0.8 });
    for (let k = 0; k < 7; k++) P.dab(P.rand(50, 74), P.rand(282, 296), 3, 3, k % 3 ? '#86c05e' : '#e8574a', 0.7);
    // 실외기와 배관
    P.base(R(14, 344, 42, 28));
    P.wash(R(14, 344, 42, 28), '#e2dfe6', { a: 0.5 });
    P.inkRect(14, 344, 42, 28, { c: INK, w: 0.9 });
    P.inkCircle(28, 358, 9, { c: INK, w: 0.7 });
    P.ink([[56, 350], [70, 350], [70, 700]], { c: SOFT_INK, w: 1.2 });
    // 아래 창
    P.wash(R(78, 404, 30, 40), '#7d99c4', { a: 0.6 });
    P.inkRect(78, 404, 30, 40, { c: INK, w: 0.9 });
    P.ink([[93, 404], [93, 444]], { c: INK, w: 0.7 });
    // 금 간 자국
    P.ink([[10, 470], [16, 478], [13, 486], [20, 495]], { c: SOFT_INK, w: 0.6 });
    P.ink([[96, 520], [102, 526], [99, 534]], { c: SOFT_INK, w: 0.6 });

    // ── 전봇대, 표지판, 신호등 ──
    P.wash(R(137, 108, 9, 614), '#b9b4c6', { a: 0.8, edge: 0.4 });
    P.wash(R(137, 108, 3, 614), '#e6e2ee', { a: 0.4, mode: 'source-over', edge: 0 });
    P.ink([[137, 108], [137, 722]], { c: INK, w: 1 }); P.ink([[146, 108], [146, 722]], { c: INK, w: 1 });
    P.wash(R(108, 124, 66, 5), '#9c9aae', { a: 0.85 });
    P.inkRect(108, 124, 66, 5, { c: INK, w: 0.9 });
    for (const x of [114, 126, 158, 170]) { P.wash(R(x - 2, 118, 4, 6), '#ffffff', { a: 0.9, mode: 'source-over', edge: 0 }); P.inkRect(x - 2, 118, 4, 6, { c: INK, w: 0.6 }); }
    // 전깃줄
    const wire = (x0, y0, x1, y1, sag) => {
      const p = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; p.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag]); }
      P.ink(p, { c: '#4a4250', w: 0.7, wob: 0.15, gap: 0 });
    };
    wire(114, 118, -20, 170, 14); wire(126, 118, -20, 196, 18);
    wire(158, 118, 410, 196, 20); wire(170, 118, 410, 168, 14);
    // 속도 표지판과 화살표
    P.base(E(120, 420, 15, 15, 28));
    P.wash(E(120, 420, 15, 15, 28), '#d8473a', { a: 0.85, edge: 0.5 });
    P.base(E(120, 420, 10.5, 10.5, 24));
    P.text('30', 120, 425.5, '700 13px "Noto Sans KR", sans-serif', '#2c2633', { align: 'center' });
    P.ink(E(120, 420, 15, 15, 28), { c: INK, w: 0.9, closed: true });
    P.wash(R(104, 440, 32, 16), '#3a6fc6', { a: 0.85 });
    P.ctx.save(); P.ctx.fillStyle = '#ffffff';
    P.path(P.ctx, [[108, 448], [116, 443], [116, 446], [131, 446], [131, 450], [116, 450], [116, 453]]); P.ctx.fill(); P.ctx.restore();
    P.inkRect(104, 440, 32, 16, { c: INK, w: 0.9 });
    P.ink([[136, 428], [146, 428]], { c: INK, w: 1.2 }); P.ink([[136, 448], [146, 448]], { c: INK, w: 1.2 });
    // 신호등 몸체 (켜진 불은 fx에서)
    P.wash(R(150, 452, 22, 56), '#4a4652', { a: 0.85, edge: 0.4 });
    for (let k = 0; k < 3; k++) P.wash(E(161, 464 + k * 16, 6, 6, 16), '#2c2633', { a: 0.6, edge: 0 });
    P.inkRect(150, 452, 22, 56, { c: INK, w: 1 });
    P.ink([[146, 470], [150, 470]], { c: INK, w: 1.4 });
    // 전단 붙은 게시판
    P.wash(R(150, 556, 28, 40), '#f2d48a', { a: 0.75, edge: 0.5 });
    for (let k = 0; k < 5; k++) P.ink([[154, 564 + k * 6], [154 + P.rand(10, 20), 564 + k * 6]], { c: '#b85c3c', w: 0.7, wob: 0.6 });
    P.inkRect(150, 556, 28, 40, { c: INK, w: 0.9 });

    // ── 바닥 ──
    P.wash([[-10, 694], [400, 694], [400, 806], [-10, 806]], '#d7d2de', { a: 0.45, amp: 4, blooms: 3 });
    P.wash([[166, 694], [400, 694], [400, 722], [186, 718]], '#9aa3d6', { a: 0.4, edge: 0.3 });   // 차양 그림자
    P.wash([[137, 722], [146, 722], [52, 806], [36, 806]], '#9aa3d6', { a: 0.32, edge: 0.2 });   // 전봇대 그림자
    for (let k = 0; k < 22; k++) { // 보도블록 흔적
      const x = P.rand(-5, 390), y = P.rand(700, 800);
      P.ink([[x, y], [x + P.rand(6, 14), y + P.rand(-1, 1)]], { c: '#a79fb0', w: 0.5, a: 0.7 });
    }

    // ── 주인공 (뒷모습, 커피를 든 출근길) ──
    P.wash([[68, 722], [128, 722], [100, 744], [52, 742]], '#9aa3d6', { a: 0.4, edge: 0.2 });   // 그림자
    P.wash(R(88, 664, 11, 54), '#3f4f86', { a: 0.85 }); P.wash(R(102, 664, 11, 54), '#3f4f86', { a: 0.85 });
    P.wash(R(88, 664, 4, 54), '#6a7ab0', { a: 0.3, mode: 'source-over', edge: 0 });
    P.wash(E(93, 720, 8, 4, 14), '#3b3346', { a: 0.9 }); P.wash(E(108, 720, 8, 4, 14), '#3b3346', { a: 0.9 });
    P.ink([[88, 664], [88, 718]], { c: INK, w: 0.9 }); P.ink([[99, 668], [100, 718]], { c: INK, w: 0.7 }); P.ink([[113, 664], [113, 718]], { c: INK, w: 0.9 });
    const coat = [[80, 600], [120, 600], [127, 674], [74, 674]];
    P.base(coat);
    P.wash(coat, '#f0a03c', { a: 0.85, blooms: 1 });
    P.wash([[80, 600], [92, 600], [86, 674], [74, 674]], '#d27f2a', { a: 0.45, edge: 0.2 });         // 그늘진 왼쪽
    P.wash(R(74, 664, 53, 10), '#d27f2a', { a: 0.4 });
    P.ink(coat, { c: INK, w: 1.1, closed: true });
    P.wash([[76, 606], [66, 650], [74, 652], [82, 614]], '#e8952f', { a: 0.85 });                    // 왼팔
    P.ink([[76, 606], [66, 650], [74, 652]], { c: INK, w: 0.9 });
    P.wash([[120, 606], [132, 636], [126, 640], [118, 616]], '#f0a03c', { a: 0.85 });                // 오른팔
    P.ink([[120, 606], [132, 636], [126, 640]], { c: INK, w: 0.9 });
    // 가방
    P.base(R(86, 612, 28, 36));
    P.wash(R(86, 612, 28, 36), '#3e8f9a', { a: 0.8, edge: 0.6 });
    P.wash(R(90, 630, 20, 12), '#2b6f7a', { a: 0.5 });
    P.inkRect(86, 612, 28, 36, { c: INK, w: 1 }); P.inkRect(90, 630, 20, 12, { c: INK, w: 0.7 });
    P.ink([[90, 612], [86, 600]], { c: '#2b6f7a', w: 2 }); P.ink([[110, 612], [114, 600]], { c: '#2b6f7a', w: 2 });
    // 커피
    P.base(R(126, 626, 10, 16));
    P.wash(R(126, 632, 10, 6), '#a5623f', { a: 0.8, edge: 0.2 });
    P.wash(R(125, 624, 12, 3), '#ffffff', { a: 1, mode: 'source-over', edge: 0 });
    P.inkRect(126, 626, 10, 16, { c: INK, w: 0.8 });
    P.wash(E(131, 640, 4, 3, 12), '#f3c6a5', { a: 0.9 });
    // 머리, 헤드폰
    P.wash(R(96, 594, 9, 8), '#f3c6a5', { a: 0.85 });
    P.wash(E(100, 582, 15, 15, 30), '#2c2633', { a: 0.9, edge: 0.3, blooms: 1 });
    P.wash(E(94, 576, 6, 5, 16), '#6a6080', { a: 0.4, mode: 'source-over', edge: 0 });
    P.ink(E(100, 582, 15, 15, 30), { c: INK, w: 1, closed: true });
    const band = []; for (let a = Math.PI * 1.05; a <= Math.PI * 1.95; a += 0.08) band.push([100 + Math.cos(a) * 17, 584 + Math.sin(a) * 17]);
    P.ink(band, { c: '#e8e2dc', w: 2.2, gap: 0, a: 1 }); P.ink(band, { c: INK, w: 0.6, gap: 0 });
    P.wash(E(84, 586, 5, 8, 16), '#e04855', { a: 0.9 }); P.wash(E(116, 586, 5, 8, 16), '#e04855', { a: 0.9 });
    P.ink(E(84, 586, 5, 8, 16), { c: INK, w: 0.8, closed: true }); P.ink(E(116, 586, 5, 8, 16), { c: INK, w: 0.8, closed: true });

    P.fadeOut(780, 844);
  }

  // 매 장면 그리는 것: 구름과 새 (하늘과 건물 사이)
  function drawClouds(g, t, sprites) {
    g.clearRect(0, 0, W, H);
    const span = W + 320;
    sprites.forEach((s) => {
      const x = ((s.x + t * s.v) % span + span) % span - 280;
      g.drawImage(s.c, x, s.y, s.w, s.h);
    });
    g.save();
    g.strokeStyle = '#4a4250'; g.lineWidth = 1; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = ((t * (9 + i * 3) + i * 140) % (W + 80)) - 40, by = 92 + i * 22 + Math.sin(t * 0.7 + i) * 4;
      const f = Math.floor(t * 4 + i) % 2 ? 3 : 1;
      g.beginPath(); g.moveTo(bx - 4, by - f); g.quadraticCurveTo(bx - 2, by - 1, bx, by); g.quadraticCurveTo(bx + 2, by - 1, bx + 4, by - f); g.stroke();
    }
    g.restore();
  }

  // 매 장면 그리는 것: 신호등 불, 커피 김, 고양이 꼬리, 떨어지는 잎
  function drawFx(g, t) {
    g.clearRect(0, 0, W, H);
    // 신호등: 빨강 5초 → 초록 4초 → 노랑 1초
    const c = t % 10, k = c < 5 ? 0 : c < 9 ? 2 : 1;
    const col = ['#ff5a4e', '#ffc94a', '#5fd38a'][k], cy = 464 + k * 16;
    const rg = g.createRadialGradient(161, cy, 1, 161, cy, 13);
    rg.addColorStop(0, col); rg.addColorStop(0.4, col + 'aa'); rg.addColorStop(1, col + '00');
    g.fillStyle = rg; g.beginPath(); g.arc(161, cy, 13, 0, 7); g.fill();
    g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(160, cy - 1, 2, 0, 7); g.fill();
    // 커피 김
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.35 + i / 3) % 1;
      g.globalAlpha = (1 - u) * 0.6;
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(131 + Math.sin(u * 6 + i * 2) * 3, 620 - u * 28, 2.5 + u * 4, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    // 고양이 꼬리
    const a = Math.sin(t * 1.4) * 0.5;
    g.lineCap = 'round';
    const tail = (w, c2) => {
      g.strokeStyle = c2; g.lineWidth = w;
      g.beginPath(); g.moveTo(289, 646);
      g.quadraticCurveTo(300 + Math.cos(a) * 4, 640, 298 + Math.cos(a + 1.2) * 10, 628 + Math.sin(a) * 6);
      g.stroke();
    };
    tail(5, '#4e3a42'); tail(3.4, '#f0a35e');
    // 떨어지는 잎
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.07 + i * 0.33) % 1);
      const x = 210 + i * 62 + Math.sin(u * 14 + i) * 14, y = 320 + u * 420;
      g.save(); g.translate(x, y); g.rotate(Math.sin(u * 12 + i) * 1.2);
      g.fillStyle = i === 1 ? '#e8b84a' : '#86c05e';
      g.beginPath(); g.ellipse(0, 0, 4, 2, 0, 0, 7); g.fill();
      g.strokeStyle = '#4e3a42'; g.lineWidth = 0.6; g.stroke();
      g.restore();
    }
  }

  function setup(canvases, dpr) {
    const back = new Painter(canvases.back, W, H, dpr, 11);
    paintBack(back);
    const front = new Painter(canvases.front, W, H, dpr, 23);
    paintFront(front);
    root.WC.paperTexture(canvases.paper, W, H, dpr, 5);
    const sprites = [
      { c: makeCloud([[40, 96, 30], [80, 70, 38], [124, 54, 46], [172, 62, 40], [210, 82, 32], [236, 100, 20], [104, 100, 30], [162, 100, 34]], 31, 270, 136, dpr), x: 420, y: 112, w: 270, h: 136, v: 2.2 },
      { c: makeCloud([[30, 60, 20], [56, 44, 26], [88, 48, 22], [110, 62, 16]], 41, 140, 84, dpr), x: 470, y: 26, w: 140, h: 84, v: 3.4 },
      { c: makeCloud([[30, 66, 22], [62, 50, 30], [100, 56, 26], [126, 70, 16]], 51, 160, 92, dpr), x: 640, y: 236, w: 160, h: 92, v: 1.6 },
    ];
    const cg = canvases.clouds.getContext('2d'), fg = canvases.fx.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    return function frame(t) { drawClouds(cg, t, sprites); drawFx(fg, t); };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.alley = { w: W, h: H, setup };
})(typeof globalThis !== 'undefined' ? globalThis : this);
