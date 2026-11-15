// 이벤트 한 컷: 도시가스 요금 인상 (전용 그림, gas-price-up). 수채화 펜 담채판, 358×240.
//   boilerDial: 겨울 저녁의 집 벽. 보일러 조절기(설정 온도 22 → 21)의 ▼ 단추를 주황 후드 소매의 손가락이 누르고 있다.
//   왼쪽 창에는 성에와 입김, 창턱에 "도시가스 요금" 고지서(지난달보다 ▲). 벽의 포스트잇 "외출 모드!!".
// 읽혀야 하는 것: ① 조절기의 온도를 한 칸 내리는 손가락 ② 고지서의 금액과 ▲ ③ 성에 낀 창(춥다).
// 구도 (ART_RULES.md "생활 카드"처럼 주인공(주황 소매)과 그 물건 가까이): 조절기가 화면 높이의 절반, 가장 밝은 곳은 조절기 화면. 회사 이름 없음.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;

  function boilerDial(canvases, dpr) {
    const W = 358, H = 240, seed = 791;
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

    // ── 벽지 (따뜻한 크림색이지만 저녁이라 푸르스름), 창의 찬 빛 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.6, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#b8c0d0'); g.addColorStop(0.5, '#d8d0c0'); g.addColorStop(1, '#b8a890'); return g; } });
    for (let y = 12; y < 230; y += 16) for (let x = 10 + ((y / 16) & 1) * 12; x < 350; x += 24) if (x > 150 || y > 150) P.dab(x, y, 2, 2, '#c8b8a0', 0.3);   // 벽지 무늬
    // ── 왼쪽: 창 (밤, 성에, 아파트 불빛), 창턱에 고지서 ──
    { const wx = 12, wy = 16, ww = 128, wh = 128;
      P.base(R(wx, wy, ww, wh), '#1a2440', 0.4); P.wash(R(wx, wy, ww, wh), '#223058', { a: 0.6, amp: 0.8, gran: 0.04, grad: (t) => { const g = t.createLinearGradient(0, wy, 0, wy + wh); g.addColorStop(0, '#101830'); g.addColorStop(1, '#3a4a78'); return g; } });
      for (let i = 0; i < 4; i++) { const bx = wx + 8 + i * 30, bh = 40 + (i * 17) % 30; P.base(R(bx, wy + wh - bh - 10, 24, bh), '#0c1228', 0.2); for (let yy = wy + wh - bh - 6; yy < wy + wh - 14; yy += 7) for (let xx = bx + 3; xx < bx + 22; xx += 6) if (P.r() < 0.6) P.base(R(xx, yy, 3, 3), P.r() < 0.6 ? '#ffd890' : '#ffb060', 0.05); }   // 맞은편 동의 불 켜진 창 (다들 집에 있다)
      P.wash(El(wx + 100, wy + 26, 7, 7, 16), '#fff6d8', { a: 0.9, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
      // 성에: 유리 아래쪽과 모서리가 뿌옇다
      P.wash(smooth([[wx, wy + wh], [wx, wy + 60], [wx + 30, wy + 90], [wx + 70, wy + 100], [wx + 110, wy + 86], [wx + ww, wy + 70], [wx + ww, wy + wh]], true, 4), '#e8f0ff', { a: 0.45, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      P.wash(smooth([[wx, wy], [wx + 40, wy], [wx + 16, wy + 30], [wx, wy + 44]], true, 3), '#e8f0ff', { a: 0.35, mode: 'screen', amp: 2, edge: 0, gran: 0 });
      for (let k = 0; k < 6; k++) { const x = wx + 10 + k * 20, y = wy + wh - 20 - (k % 3) * 8; line([[x, y], [x + 4, y - 6], [x + 8, y]], { w: 0.6, c: '#ffffff', a: 0.6, gap: 0 }); line([[x + 4, y - 6], [x + 4, y - 11]], { w: 0.6, c: '#ffffff', a: 0.6, gap: 0 }); }   // 서리 결정
      line(R(wx, wy, ww, wh), { w: 1.4, closed: true, c: '#8a8a94' }); line([[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], { w: 1.2, c: '#8a8a94' });
      fill(R(wx - 4, wy + wh, ww + 8, 8), '#d8d0c0', { a: 0.9 }); line(R(wx - 4, wy + wh, ww + 8, 8), { w: 0.9, closed: true });   // 창턱
      // 고지서 (창턱에 기대어)
      const gx = wx + 30, gy = wy + wh - 54;
      P.ctx.save(); P.ctx.translate(gx + 34, gy + 30); P.ctx.rotate(0.05); P.ctx.translate(-(gx + 34), -(gy + 30));
      P.wash(R(gx + 3, gy + 4, 68, 60), '#1a1a2c', { a: 0.3, amp: 1, edge: 0 });
      P.base(R(gx, gy, 68, 60), '#fffdf6', 0.5); line(R(gx, gy, 68, 60), { w: 1, closed: true });
      P.text('도시가스 요금', gx + 34, gy + 11, NOTO(700, 7), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' });
      P.text('고지서', gx + 34, gy + 20, NOTO(500, 6), '#4a4a5a', { mode: 'source-over', a: 0.9, align: 'center' });
      line([[gx + 6, gy + 24], [gx + 62, gy + 24]], { w: 0.6, a: 0.5 });
      P.text('납부 금액', gx + 6, gy + 34, NOTO(500, 5.5), '#4a4a5a', { mode: 'source-over', a: 0.9 });
      P.text('148,300', gx + 62, gy + 46, NOTO(700, 10), '#1a1a2c', { mode: 'source-over', a: 1, align: 'right' });
      P.text('지난달보다', gx + 6, gy + 55, NOTO(500, 5), '#4a4a5a', { mode: 'source-over', a: 0.9 });
      P.text('▲ 19,800', gx + 62, gy + 55.5, NOTO(700, 6.5), '#c8242c', { mode: 'source-over', a: 1, align: 'right' });
      P.ctx.restore();
    }
    // ── 포스트잇 "외출 모드!!" ──
    { const x = 166, y = 24; P.ctx.save(); P.ctx.translate(x + 26, y + 20); P.ctx.rotate(-0.08); P.ctx.translate(-(x + 26), -(y + 20));
      P.wash(R(x + 2, y + 3, 52, 40), '#1a1a2c', { a: 0.25, amp: 1, edge: 0 }); P.base(R(x, y, 52, 40), '#fff6a0', 0.5); P.wash(R(x, y, 52, 40), '#f4e070', { a: 0.3, amp: 0.8, gran: 0.1 });
      P.text('외출 모드', x + 26, y + 18, GAEGU(700, 11), '#1a1a2c', { mode: 'source-over', a: 1, align: 'center' }); P.text('꼭!!', x + 26, y + 33, GAEGU(700, 12), '#c8242c', { mode: 'source-over', a: 1, align: 'center' }); P.ctx.restore(); }

    // ── 오른쪽: 보일러 조절기 (주인공) ──
    const BX = 190, BY = 70, BW = 120, BH = 116;
    P.wash(R(BX + 4, BY + 6, BW, BH), '#1a1a2c', { a: 0.3, amp: 1.5, edge: 0 });
    P.base(R(BX, BY, BW, BH), '#f4f4f2', 0.6); P.wash(R(BX, BY, BW, BH), '#e0e2e4', { a: 0.3, amp: 0.8, gran: 0.08, grad: (t) => { const g = t.createLinearGradient(BX, 0, BX + BW, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c8ccd0'); return g; } }); line(R(BX, BY, BW, BH), { w: 1.2, closed: true });
    line(R(BX + 4, BY + 4, BW - 8, BH - 8), { w: 0.6, closed: true, a: 0.4 });
    // 화면 (LCD): 설정 온도 21.0, 실내 18.5, 난방 꺼짐
    const LX = BX + 12, LY = BY + 12, LW = BW - 24, LH = 56;
    P.base(R(LX, LY, LW, LH), '#c8d8b8', 0.3); P.wash(R(LX, LY, LW, LH), '#b8cca8', { a: 0.4, amp: 0.4, gran: 0.04 }); line(R(LX, LY, LW, LH), { w: 1, closed: true });
    P.wash(R(LX - 4, LY - 4, LW + 8, LH + 8), '#d8f0c0', { a: 0.3, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    P.text('설정', LX + 5, LY + 10, NOTO(700, 6), '#2a3a2a', { mode: 'source-over', a: 0.9 });
    P.text('21.0', LX + LW - 16, LY + 36, NOTO(700, 24), '#1a2a1a', { mode: 'source-over', a: 1, align: 'right' });
    P.text('°', LX + LW - 12, LY + 24, NOTO(700, 12), '#1a2a1a', { mode: 'source-over', a: 1 });
    P.text('실내 18.5°', LX + 5, LY + 50, NOTO(500, 6.5), '#2a3a2a', { mode: 'source-over', a: 0.9 });
    P.text('난방', LX + LW - 5, LY + 50, NOTO(500, 6), '#6a7a6a', { mode: 'source-over', a: 0.7, align: 'right' });
    // 불꽃 표시 (꺼짐: 테두리만)
    line(smooth([[LX + 54, LY + 46], [LX + 50, LY + 40], [LX + 54, LY + 34], [LX + 56, LY + 38], [LX + 58, LY + 34], [LX + 62, LY + 40], [LX + 58, LY + 46]], true, 3), { w: 0.8, closed: true, a: 0.5, c: '#4a6a4a' });
    // 단추: ▲ ▼ (▼가 눌림), 외출, 예약
    const UY = BY + 82;
    fill(El(BX + 30, UY + 8, 10, 10, 16), '#e8e8ec', { a: 0.9 }); line(El(BX + 30, UY + 8, 10, 10, 16), { w: 0.9, closed: true }); fill([[BX + 30, UY + 3], [BX + 35, UY + 11], [BX + 25, UY + 11]], '#3a3a4a', { a: 0.95 });
    fill(El(BX + 58, UY + 8, 10, 10, 16), '#cfd2d8', { a: 0.9 }); line(El(BX + 58, UY + 8, 10, 10, 16), { w: 0.9, closed: true }); fill([[BX + 58, UY + 13], [BX + 63, UY + 5], [BX + 53, UY + 5]], '#3a3a4a', { a: 0.95 });
    for (const [x, s] of [[BX + 84, '외출'], [BX + 104, '예약']]) { fill(R(x - 9, UY, 18, 16), '#e8e8ec', { a: 0.9 }); line(R(x - 9, UY, 18, 16), { w: 0.8, closed: true }); P.text(s, x, UY + 11, NOTO(500, 5.5), '#3a3a4a', { mode: 'source-over', a: 0.9, align: 'center' }); }
    fill(El(BX + 84, UY + 22, 2, 2, 8), '#e05a30', { a: 0.95 });   // 외출 표시등 (아직 안 켜짐)
    // 조절기 옆 벽의 줄 (케이블) 과 아래 전원 콘센트
    line([[BX + 60, BY + BH], [BX + 62, BY + BH + 30]], { w: 1.2, c: '#8a8a94' });
    fill(R(BX + 50, BY + BH + 30, 24, 16), '#f4f4f2', { a: 0.9 }); line(R(BX + 50, BY + BH + 30, 24, 16), { w: 0.8, closed: true }); for (const dx of [-4, 4]) fill(El(BX + 62 + dx, BY + BH + 38, 1.6, 1.6, 8), '#2a2a34', { a: 0.95 });

    // ── 손: 오른쪽 아래에서 들어와 검지가 ▼를 누른다. 주황 후드 소매, 손목에 두꺼운 수면 양말…은 아니고 목도리 끝 ──
    { const SK = '#f2c6a2', SKD = '#d49878';
      const sleeve = smooth([[262, H + 6], [268, 238], [290, 212], [330, 198], [354, 202], [354, H + 6]], true, 4);
      fill(sleeve, '#e88a3a', { a: 0.95 }); line(sleeve, { w: 1, closed: true });
      P.wash(smooth([[266, 242], [286, 216], [296, 222], [280, 248]], true, 2), '#c86a20', { a: 0.4, amp: 0.6, edge: 0.3 });   // 소맷단 (접힘)
      const hand = smooth([[262, 228], [252, 212], [254, 194], [266, 184], [282, 184], [294, 194], [296, 214], [288, 232], [272, 238]], true, 4);
      P.base(hand, SK, 0.5); P.wash(hand, SKD, { a: 0.3, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(252, 0, 296, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(hand, { w: 1, closed: true });
      const finger = smooth([[262, 192], [256, 178], [250, 164], [244, 160 - 58], [242, 158 - 58], [250, 160 - 62], [258, 160 - 58], [266, 184]], true, 3);
      // 검지: 손에서 위로 뻗어 ▼ 단추(BX+58, UY+8 = 248,160)에 닿는다
      const idx = smooth([[260, 192], [254, 182], [248, 170], [246, 162], [250, 156], [256, 160], [262, 172], [270, 188]], true, 3);
      P.base(idx, SK, 0.5); P.wash(idx, SKD, { a: 0.25, amp: 0.5, edge: 0.3 }); line(idx, { w: 1, closed: true });
      line([[248, 160], [253, 159]], { w: 0.7, a: 0.6 });   // 손톱
      for (let k = 0; k < 3; k++) line(smooth([[266 + k * 9, 146], [262 + k * 10, 160]], false, 2), { w: 0.6, a: 0.4 });   // 접힌 손가락 사이
      // 소매 끝의 목도리 끝자락 (추워서 집에서도)
      const sc = smooth([[330, 202], [346, 192], [354, 196], [354, 218], [340, 214]], true, 3); fill(sc, '#b8303a', { a: 0.9 }); line(sc, { w: 0.9, closed: true }); for (const y of [164, 212]) line([[334, y], [352, y - 2]], { w: 0.6, a: 0.5, c: '#f4e0b0' });
    }
    // 바닥 쪽: 전기장판 모서리와 담요 (조절기 아래 벽 끝)
    P.wash(R(150, 212, 200, 28), '#8a5a4a', { a: 0.35, amp: 1, edge: 0 }); for (let x = 156; x < 350; x += 18) line([[x, 214], [x + 8, 238]], { w: 0.6, a: 0.3, c: '#5a3a2a' });

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 손가락이 ▼를 꾹: 단추 그늘이 눌릴 때마다 진해지고, 화면의 숫자가 깜빡 (설정 변경 중)
      { const u = (t % 2.5) / 2.5; const press = u < 0.15; fg.globalAlpha = press ? 0.35 : 0.12; fg.fillStyle = '#1a1a2c'; fg.beginPath(); fg.arc(BX + 58, UY + 8, 9, 0, 6.28); fg.fill(); fg.globalAlpha = 1;
        if (press) { fg.globalAlpha = 0.5; fg.fillStyle = '#b8cca8'; fg.fillRect(LX + LW - 58, LY + 14, 44, 26); fg.globalAlpha = 1; } }
      // 창의 입김: 유리 아래쪽이 뿌옇게 번졌다 걷힌다
      { const a = 0.08 + 0.08 * Math.sin(t * 0.7); fg.globalAlpha = a; fg.fillStyle = '#e8f0ff'; fg.beginPath(); fg.ellipse(76, 120, 50, 20, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 맞은편 동의 창 불이 하나씩 꺼진다
      { fg.fillStyle = '#0c1228'; for (let i = 0; i < 5; i++) if (Math.sin(t * 0.5 + i * 2.1) > 0.6) { fg.globalAlpha = 0.9; fg.fillRect(23 + (i * 31) % 120, 108 + (i * 11) % 24, 3, 3); } fg.globalAlpha = 1; }
      // 눈이 내린다 (창 안쪽으로만)
      fg.fillStyle = '#ffffff';
      for (let i = 0; i < 24; i++) { const u = ((t * 0.08 + i * 0.041) % 1); const x = 16 + (i * 53) % 120 + Math.sin(t * 0.8 + i) * 3, y = 18 + u * 122; fg.globalAlpha = 0.7; fg.fillRect(x, y, 1.6, 1.6); }
      fg.globalAlpha = 1;
      // 외출 표시등이 숨 쉰다 (곧 눌릴 것)
      { const a = 0.3 + 0.3 * Math.sin(t * 3); fg.globalAlpha = a; fg.fillStyle = '#ff7a4a'; fg.beginPath(); fg.arc(BX + 84, UY + 22, 3, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // LCD 빛이 조절기 둘레에 은은히
      { fg.globalAlpha = 0.06 + 0.03 * Math.sin(t * 1.3); fg.fillStyle = '#d8f0c0'; fg.fillRect(LX - 10, LY - 10, LW + 20, LH + 20); fg.globalAlpha = 1; }
      // 고지서의 ▲가 깜빡 (얄밉게)
      if (Math.floor(t * 1.2) & 1) { fg.globalAlpha = 0.9; fg.font = NOTO(700, 6.5); fg.fillStyle = '#ff4a4a'; fg.textAlign = 'right'; fg.fillText('▲', 70, 147); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.boilerDial = { w: 358, h: 240, setup: boilerDial };
})(typeof globalThis !== 'undefined' ? globalThis : this);
