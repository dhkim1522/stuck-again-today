// 이벤트 한 컷: 신인 걸그룹 (전용 그림, idol-debut). 수채화 펜 담채판, 358×240.
//   practiceVideo: 화면 가득 재생 중인 연습실 영상. 회색 벽의 연습실에서 같은 옷을 입은 다섯이 한 팔을 들어 같은 동작을 하고,
//   아래 재생 칸에 "조회수 10,000,000회"가 계속 오른다. "연습실 거울 앞에서 찍은 영상 하나가 해외에서 터졌다."
// 읽혀야 하는 것: ① 영상 속 다섯 사람의 같은 동작 ② 조회수 천만 ③ 연습실(바, 물병, 화이트보드 D-30).
// 구도 (ART_RULES.md "사람 사건" + "틀 안의 틀"): 영상 화면이 틀, 가운데 사람이 가장 밝다. 그룹·채널 이름 자리는 흐린 띠.
//   소문(천만 뷰)·대박·실망 세 단계에 같은 그림(영상 자체는 바뀌지 않으니).
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function practiceVideo(canvases, dpr) {
    const W = 358, H = 240, seed = 1401;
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

    // ── 영상 칸: 위 186칸. 연습실 — 회색 벽, 발레 바, 나무 바닥 ──
    const VX = 6, VY = 4, VW = 346, VH = 182;
    const vid = smooth([[VX, VY + 4], [VX + 60, VY + 1], [VX + 200, VY + 3], [VX + VW, VY + 2], [VX + VW + 1, VY + VH - 2], [VX + 200, VY + VH + 1], [VX + 40, VY + VH - 1], [VX - 1, VY + VH - 3]], true, 6);
    P.wash(vid, null, { a: 0.8, amp: 2, seg: 8, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, VY, 0, VY + VH); g.addColorStop(0, '#c9c6cc'); g.addColorStop(0.62, '#b4b0b8'); g.addColorStop(0.64, '#c8a06c'); g.addColorStop(1, '#a07848'); return g; } });
    const FLOOR = VY + VH * 0.63;
    line([[VX, FLOOR], [VX + VW, FLOOR]], { w: 0.8, a: 0.6 });
    for (let k = 0; k < 7; k++) line([[VX, FLOOR + 10 + k * 9], [VX + VW, FLOOR + 9 + k * 9]], { c: '#6a4a28', w: 0.6, a: 0.25, gap: 0.3, wob: 1 });   // 마룻결
    // 발레 바 (벽에 붙은 가로 봉)
    line([[VX + 10, VY + 70], [VX + VW - 10, VY + 70]], { w: 2.2, c: '#8a6a48', gap: 0 }); [40, 170, 300].forEach((x) => { line([[VX + x, VY + 70], [VX + x, VY + 84]], { w: 1.6, c: '#5a5a66', gap: 0 }); });
    // 화이트보드 "데뷔 D-30"과 스피커, 물병·가방
    fill(R(VX + 16, VY + 14, 60, 42), '#f6f6f2', { a: 0.95 }); line(R(VX + 16, VY + 14, 60, 42), { w: 1, closed: true });
    P.text('데뷔 D-30', VX + 46, VY + 30, NOTO(700, 8), '#c8303c', { mode: 'source-over', a: 0.95, align: 'center' });
    for (let k = 0; k < 3; k++) line([[VX + 22, VY + 38 + k * 6], [VX + 50 + k * 6, VY + 38 + k * 6]], { w: 0.7, a: 0.5, c: '#2a4a9a', wob: 0.8 });
    fill(R(VX + VW - 52, VY + 28, 24, 36), '#2a2a34', { a: 0.95 }); line(R(VX + VW - 52, VY + 28, 24, 36), { w: 0.9, closed: true }); line(El(VX + VW - 40, VY + 50, 7, 7, 14), { w: 0.8, closed: true, c: '#8a8a9a' }); line(El(VX + VW - 40, VY + 36, 3.5, 3.5, 10), { w: 0.7, closed: true, c: '#8a8a9a' });   // 스피커
    [[VX + 300, FLOOR + 2], [VX + 310, FLOOR + 4], [VX + 320, FLOOR + 1]].forEach(([x, y]) => { fill(R(x, y - 14, 6, 14), '#cfe6f6', { a: 0.8 }); line(R(x, y - 14, 6, 14), { w: 0.6, closed: true }); P.wash(R(x, y - 14, 6, 3), '#4a8ac0', { a: 0.8, amp: 0.2, edge: 0 }); });   // 물병
    { const bg = smooth([[VX + 18, FLOOR + 6], [VX + 24, FLOOR - 16], [VX + 48, FLOOR - 18], [VX + 54, FLOOR + 6]], true, 3); fill(bg, '#4a4a7a', { a: 0.9 }); line(bg, { w: 0.8, closed: true }); }   // 가방
    // 모서리 "● REC"와 화질 글씨 대신 영상 틀의 어두운 가장자리
    P.wash(vid, '#1a1626', { a: 0.5, amp: 2, edge: 0, gran: 0, grad: (t) => { const g = t.createRadialGradient(VX + VW / 2, FLOOR - 40, 60, VX + VW / 2, FLOOR - 40, 240); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,40,0.6)'); return g; } });

    // ── 다섯 사람: 같은 옷(검정 크롭 티·회색 트레이닝 바지), 머리색만 다르고 한 팔을 같은 쪽으로 든 동작 ──
    const SK = '#f6d6bc', SKD = '#dca888';
    const HAIR = ['#2a2230', '#6a3a2a', '#c89a5a', '#4a3a5a', '#8a3a4a'];
    function dancer(x, fy, s, hair, k) {
      const hr = 12 * s, hy = fy - 92 * s;
      // 그림자
      P.wash(El(x, fy + 2, 18 * s, 4 * s, 14), '#5a4030', { a: 0.35, amp: 0.6, edge: 0.1 });
      // 다리: 한 다리는 곧게, 한 다리는 옆으로 뻗어 발끝 (동작)
      const legL = smooth([[x - 9 * s, fy - 44 * s], [x - 14 * s, fy - 20 * s], [x - 16 * s, fy], [x - 6 * s, fy], [x - 4 * s, fy - 22 * s], [x - 2 * s, fy - 44 * s]], true, 3);
      const legR = smooth([[x + 2 * s, fy - 44 * s], [x + 12 * s, fy - 26 * s], [x + 30 * s, fy - 8 * s], [x + 26 * s, fy - 2 * s], [x + 8 * s, fy - 16 * s], [x + 9 * s, fy - 44 * s]], true, 3);
      fill(legL, '#8a8a96', { a: 0.95 }); line(legL, { w: 0.9, closed: true }); fill(legR, '#8a8a96', { a: 0.95 }); line(legR, { w: 0.9, closed: true });
      fill(R(x - 15 * s, fy - 4 * s, 10 * s, 5 * s), '#fbfaf6', { a: 0.9 }); line(R(x - 15 * s, fy - 4 * s, 10 * s, 5 * s), { w: 0.7, closed: true });   // 운동화
      const shoe = smooth([[x + 24 * s, fy - 10 * s], [x + 34 * s, fy - 4 * s], [x + 30 * s, fy + 1 * s], [x + 22 * s, fy - 4 * s]], true, 2); fill(shoe, '#fbfaf6', { a: 0.9 }); line(shoe, { w: 0.7, closed: true });
      // 허리(맨살)와 크롭 티
      fill(R(x - 8 * s, fy - 56 * s, 16 * s, 13 * s), SK, { a: 0.8 });
      const top = smooth([[x - 12 * s, fy - 78 * s], [x + 12 * s, fy - 78 * s], [x + 11 * s, fy - 56 * s], [x - 11 * s, fy - 56 * s]], true, 2); fill(top, '#24222e', { a: 0.95 }); line(top, { w: 0.9, closed: true });
      // 팔: 왼팔(화면 오른쪽)은 높이 들어 손끝을 펴고, 오른팔은 허리에
      const up = smooth([[x + 8 * s, fy - 76 * s], [x + 18 * s, fy - 96 * s], [x + 26 * s, fy - 118 * s], [x + 32 * s, fy - 116 * s], [x + 24 * s, fy - 92 * s], [x + 14 * s, fy - 72 * s]], true, 3);
      P.base(up, SK, 0.4); P.wash(up, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(up, { w: 0.9, closed: true });
      const hand = smooth([[x + 26 * s, fy - 118 * s], [x + 24 * s, fy - 126 * s], [x + 30 * s, fy - 130 * s], [x + 35 * s, fy - 124 * s], [x + 33 * s, fy - 116 * s]], true, 2); P.base(hand, SK, 0.3); line(hand, { w: 0.8, closed: true });
      [[x + 26 * s, fy - 127 * s, x + 24 * s, fy - 134 * s], [x + 30 * s, fy - 129 * s, x + 30 * s, fy - 137 * s], [x + 34 * s, fy - 126 * s, x + 37 * s, fy - 133 * s]].forEach(([a, b, c, d]) => line([[a, b], [c, d]], { w: 1.4 * s + 0.4, gap: 0, c: SK, a: 1 }));
      [[x + 26 * s, fy - 127 * s, x + 24 * s, fy - 134 * s], [x + 30 * s, fy - 129 * s, x + 30 * s, fy - 137 * s], [x + 34 * s, fy - 126 * s, x + 37 * s, fy - 133 * s]].forEach(([a, b, c, d]) => line([[a, b], [c, d]], { w: 0.5, a: 0.5 }));
      const dn = smooth([[x - 10 * s, fy - 76 * s], [x - 20 * s, fy - 66 * s], [x - 16 * s, fy - 52 * s], [x - 9 * s, fy - 54 * s], [x - 13 * s, fy - 64 * s], [x - 6 * s, fy - 72 * s]], true, 3);
      P.base(dn, SK, 0.4); P.wash(dn, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(dn, { w: 0.9, closed: true });
      // 목과 머리
      fill(R(x - 3.5 * s, hy + 9 * s, 7 * s, 8 * s), SK, { a: 0.8 });
      const face = El(x, hy, hr, hr * 1.1, 18); P.base(face, SK, 0.4); P.wash(face, SKD, { a: 0.2, amp: 0.4, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(x - hr, hy, x + hr, hy); g.addColorStop(0, '#d8a080'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); return g; } }); line(face, { w: 0.9, closed: true });
      // 머리: 앞머리 + (k에 따라) 긴 머리·포니테일·단발
      const bang = smooth([[x - hr - 1, hy - 2 * s], [x - hr, hy - hr * 0.8], [x, hy - hr * 1.35], [x + hr, hy - hr * 0.8], [x + hr + 1, hy - 2 * s], [x + hr * 0.5, hy - hr * 0.5], [x - hr * 0.4, hy - hr * 0.45]], true, 3);
      P.base(bang, hair, 0.3); line(bang, { w: 0.8, closed: true, a: 0.8 });
      if (k === 0 || k === 3) { const lh = smooth([[x - hr - 1, hy - 2 * s], [x - hr - 3, hy + 14 * s], [x - hr + 2, hy + 24 * s], [x - hr + 4, hy + 6 * s]], true, 2); P.base(lh, hair, 0.3); line(lh, { w: 0.7, closed: true, a: 0.7 }); const rh = smooth([[x + hr + 1, hy - 2 * s], [x + hr + 3, hy + 14 * s], [x + hr - 2, hy + 24 * s], [x + hr - 4, hy + 6 * s]], true, 2); P.base(rh, hair, 0.3); line(rh, { w: 0.7, closed: true, a: 0.7 }); }
      if (k === 1 || k === 4) { const pt = smooth([[x + hr * 0.6, hy - hr * 1.1], [x + hr * 1.3, hy - hr * 1.5], [x + hr * 2.2, hy - hr * 0.3], [x + hr * 1.6, hy + hr * 0.6], [x + hr * 1.1, hy - hr * 0.4]], true, 3); P.base(pt, hair, 0.3); line(pt, { w: 0.7, closed: true, a: 0.7 }); }
      // 눈·입: 눈은 점 둘, 입은 벌린 작은 타원(노래 중)
      P.wash(El(x - 4 * s, hy + 1 * s, 1.1 * s, 1.3 * s, 6), INK, { a: 0.9, amp: 0.1, edge: 0 }); P.wash(El(x + 4 * s, hy + 1 * s, 1.1 * s, 1.3 * s, 6), INK, { a: 0.9, amp: 0.1, edge: 0 });
      P.wash(El(x, hy + 6.5 * s, 1.8 * s, 2.2 * s, 8), '#b8485a', { a: 0.85, amp: 0.1, edge: 0 });
      P.wash(El(x - 6 * s, hy + 4.5 * s, 2.2 * s, 1.3 * s, 8), '#f09090', { a: 0.4, amp: 0.1, edge: 0 }); P.wash(El(x + 6 * s, hy + 4.5 * s, 2.2 * s, 1.3 * s, 8), '#f09090', { a: 0.4, amp: 0.1, edge: 0 });
      // 땀 한 방울
      P.wash(El(x + hr + 2, hy - 2, 1 * s, 1.6 * s, 6), '#8ac8f0', { a: 0.8, amp: 0.1, edge: 0 });
    }
    // 뒷줄 둘(작게) → 앞줄 셋(가운데가 가장 크다)
    dancer(VX + 92, FLOOR + 10, 0.74, HAIR[3], 3); dancer(VX + 250, FLOOR + 10, 0.74, HAIR[4], 4);
    dancer(VX + 50, FLOOR + 34, 0.86, HAIR[1], 1); dancer(VX + 294, FLOOR + 34, 0.86, HAIR[0], 0);
    P.wash(El(VX + VW / 2, FLOOR - 20, 54, 96, 24), '#fff4e0', { a: 0.22, mode: 'screen', amp: 3, edge: 0, gran: 0 });   // 가운데가 가장 밝다
    dancer(VX + VW / 2, FLOOR + 56, 1.0, HAIR[2], 2);

    // ── 재생 칸: 빨간 진행 막대, 제목, 조회수(frame), 채널 띠, 단추들 ──
    const UY = VY + VH;
    line([[VX, UY + 1], [VX + VW, UY + 1]], { w: 2.2, c: '#d8d4d0', gap: 0 }); line([[VX, UY + 1], [VX + 128, UY + 1]], { w: 2.2, c: '#e8302c', gap: 0 });
    P.base(R(VX, UY + 4, VW, H - UY - 4), '#ffffff', 0.2);
    P.text('[연습실] 데뷔 전 안무 연습 영상 (full ver.)', VX + 6, UY + 15, NOTO(700, 8.5), INK, { mode: 'source-over', a: 0.95 });
    P.text('#연습실 #데뷔 #직캠', VX + VW - 6, UY + 15, NOTO(500, 6), '#4a6ad0', { mode: 'source-over', a: 0.9, align: 'right' });
    P.text('조회수', VX + 6, UY + 29, NOTO(500, 7), '#5a5a6a', { mode: 'source-over', a: 0.9 });
    P.text('회  ·  1일 전', VX + 116, UY + 29, NOTO(500, 7), '#5a5a6a', { mode: 'source-over', a: 0.9 });
    // 채널: 둥근 얼굴 자리와 이름 띠, 구독 단추
    P.base(El(VX + 14, UY + 44, 7, 7, 14), '#d8c8e8', 0.2); line(El(VX + 14, UY + 44, 7, 7, 14), { w: 0.6, closed: true, a: 0.5 });
    P.wash(R(VX + 26, UY + 40, 48, 6), '#9a9aa8', { a: 0.45, amp: 0.3, edge: 0 });   // 채널 이름 자리
    P.text('구독자 12만명', VX + 26, UY + 52, NOTO(500, 5.5), '#8a8a9a', { mode: 'source-over', a: 0.9 });
    P.base(smooth([[VX + 84, UY + 38], [VX + 112, UY + 38], [VX + 114, UY + 41], [VX + 114, UY + 48], [VX + 112, UY + 51], [VX + 84, UY + 51], [VX + 82, UY + 48], [VX + 82, UY + 41]], true, 2), '#1e1a28', 0.2); P.text('구독', VX + 98, UY + 48, NOTO(700, 7), '#ffffff', { mode: 'source-over', a: 0.95, align: 'center' });
    // 좋아요·공유 알약
    [['♥ 523K', VX + 150, 44], ['공유', VX + 200, 30], ['저장', VX + 236, 30]].forEach(([s, x, w]) => { P.base(smooth([[x, UY + 38], [x + w, UY + 38], [x + w + 3, UY + 44.5], [x + w, UY + 51], [x, UY + 51], [x - 3, UY + 44.5]], true, 3), '#eeeef2', 0.2); P.text(s, x + w / 2, UY + 48, NOTO(700, 6.5), INK, { mode: 'source-over', a: 0.95, align: 'center' }); });
    // 댓글 한 줄 (영어 — 해외에서 터졌다)
    P.text('"who are they??"  ·  "center girl is CRAZY"  ·  "from Brazil!!"', VX + VW - 6, UY + 36, NOTO(500, 5.5), '#8a8a9a', { mode: 'source-over', a: 0.9, align: 'right' });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 조회수가 오른다 (천만부터)
      { const n = 10000000 + Math.floor(t * 137); fg.fillStyle = '#1e1a28'; fg.font = '700 9px "Noto Sans KR", sans-serif'; fg.textAlign = 'left'; fg.fillText(n.toLocaleString('en-US'), VX + 30, UY + 29.5); }
      // 진행 막대의 점이 움직인다
      { const x = VX + 128 + (t * 2.4) % 60; fg.fillStyle = '#e8302c'; fg.beginPath(); fg.arc(x, UY + 1, 2.6, 0, 6.28); fg.fill(); fg.globalAlpha = 0.6; fg.fillRect(VX + 128, UY, x - VX - 128, 2); fg.globalAlpha = 1; }
      // 떠오르는 하트 (좋아요)
      for (let i = 0; i < 3; i++) { const u = ((t * 0.45 + i * 0.33) % 1); fg.globalAlpha = (1 - u) * 0.8; fg.fillStyle = '#e8506a'; const x = VX + 172 + i * 6 + Math.sin(t * 2 + i) * 3, y = UY + 36 - u * 40; fg.beginPath(); fg.arc(x - 1.4, y, 1.6, 0, 6.28); fg.arc(x + 1.4, y, 1.6, 0, 6.28); fg.fill(); fg.beginPath(); fg.moveTo(x - 3, y + 0.6); fg.lineTo(x, y + 4); fg.lineTo(x + 3, y + 0.6); fg.fill(); }
      fg.globalAlpha = 1;
      // 영상: 가운데 사람의 손끝이 흔들린다 (동작 중), 모두 같은 박자
      { const d = Math.sin(t * 6.2) * 2; fg.globalAlpha = 0.3; fg.fillStyle = '#ffffff'; [[VX + VW / 2 + 30, FLOOR + 56 - 130, 1], [VX + 50 + 26, FLOOR + 34 - 112, 0.86], [VX + 294 + 26, FLOOR + 34 - 112, 0.86]].forEach(([x, y]) => fg.fillRect(x - 4 + d, y - 1, 8, 2)); fg.globalAlpha = 1; }
      // 형광등 깜빡임과 영상 노이즈
      { const a = 0.04 + 0.03 * Math.max(0, Math.sin(t * 5.3) * Math.sin(t * 0.7)); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(VX, VY, VW, 60); fg.globalAlpha = 1; }
      { fg.globalAlpha = 0.08; fg.fillStyle = '#ffffff'; const y = VY + ((t * 30) % VH); fg.fillRect(VX, y, VW, 1.5); fg.globalAlpha = 1; }
      // 땀방울 반짝
      { const a = 0.5 + 0.5 * Math.sin(t * 4); fg.globalAlpha = a * 0.6; fg.fillStyle = '#ffffff'; fg.fillRect(VX + VW / 2 + 13, FLOOR + 56 - 94, 1.5, 1.5); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.practiceVideo = { w: 358, h: 240, setup: practiceVideo };
})(typeof globalThis !== 'undefined' ? globalThis : this);
