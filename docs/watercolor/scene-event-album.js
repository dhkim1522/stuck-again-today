// 이벤트 한 컷: 간판 그룹 컴백 (전용 그림, comeback). 수채화 펜 담채판, 358×240.
//   albumStack: 방바닥에 뜯어 놓은 같은 앨범 열 장. "앨범 한 장에 포토카드 한 장. 팬들은 열 장씩 산다."
//   흩어진 포토카드 틈에서 주황 소매의 손이 방금 뽑은 한 장을 들어 올렸다. 왼쪽 위에서 늘어진 영수증 "앨범 ×10 / 250,000".
// 읽혀야 하는 것: ① 똑같은 앨범 열 장 ② 손에 든 포토카드 한 장(가장 밝은 곳) ③ 영수증의 ×10.
// 구도 (ART_RULES.md "물건 사건"): 바닥을 위에서 본 컷, 앨범 더미가 화면의 3분의 2, 손과 카드는 오른쪽 아래 크게. 그룹·회사 이름은 흐린 띠, 멤버 얼굴은 실루엣.
//   선주문(소문)·차트 1위·립싱크 세 단계에 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;
  // 점 묶음을 (cx, cy) 둘레로 돌린다 (칠·선은 돌린 점으로, 글자는 ctx를 돌려서)
  const rot = (pts, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };

  function albumStack(canvases, dpr) {
    const W = 358, H = 240, seed = 911;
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

    // ── 방바닥을 위에서: 위쪽 한 뼘은 침대 이불 자락, 나머지는 마룻바닥과 연보라 러그 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.8, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e9e3ea'); g.addColorStop(0.16, '#dcd2dc'); g.addColorStop(0.19, '#c8a878'); g.addColorStop(1, '#9c7448'); return g; } });
    for (let k = 0; k < 6; k++) line([[4, 54 + k * 32 + (k % 2) * 6], [354, 58 + k * 32]], { c: '#5a3a22', w: 0.8, a: 0.2, gap: 0.3, wob: 1.4 });   // 마룻결
    line([[4, 44], [354, 40]], { c: '#8a7890', w: 0.9, a: 0.4, wob: 1.2 });   // 이불 자락 끝
    const rug = smooth([[30, 70], [200, 60], [330, 74], [340, 200], [220, 232], [40, 226], [18, 160]], true, 6);
    P.wash(rug, '#b9a6d4', { a: 0.45, amp: 2, edge: 0.35, gran: 0.15 }); line(rug, { w: 0.8, closed: true, a: 0.4, c: '#6a5a84', gap: 0.1 });

    // ── 앨범 열 장: 같은 표지(연분홍 → 연보라), 제목 자리 흐린 띠, 실루엣 다섯. 몇 장은 뚜껑이 열려 안의 포토북이 보인다 ──
    const AW = 58, AH = 58;
    function album(x, y, a, open) {
      const box = rot(R(x, y, AW, AH), x + AW / 2, y + AH / 2, a);
      P.wash(rot(R(x + 4, y + 5, AW, AH), x + AW / 2, y + AH / 2, a), '#3a2414', { a: 0.28, amp: 1.5, edge: 0 });   // 그림자
      if (open) {   // 뚜껑이 젖혀진 상자: 안은 흰 포토북과 빈 카드 자리
        fill(box, '#f6f2ee', { a: 0.9 }); line(box, { w: 0.9, closed: true });
        const slot = rot(R(x + 10, y + 14, 18, 26), x + AW / 2, y + AH / 2, a); P.wash(slot, '#c8c0d0', { a: 0.5, amp: 0.5, edge: 0.3 }); line(slot, { w: 0.6, closed: true, a: 0.5, gap: 0.2 });
        for (let k = 0; k < 4; k++) line(rot([[x + 32, y + 16 + k * 10], [x + 50, y + 16 + k * 10]], x + AW / 2, y + AH / 2, a), { w: 0.6, a: 0.35, c: '#8a8a9a' });
        const lid = rot(R(x + AW - 6, y - 2, AW, AH), x + AW / 2, y + AH / 2, a - 0.3); fill(lid, '#f0c8d8', { a: 0.95, grad: null }); line(lid, { w: 0.9, closed: true });
        return;
      }
      fill(box, '#f0c8d8', { a: 0.95 });
      P.wash(box, '#b8a0e0', { a: 0.5, amp: 0.6, edge: 0.2, grad: (t) => { const g = t.createLinearGradient(x, y, x + AW, y + AH); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#9a84d4'); return g; } });
      line(box, { w: 0.9, closed: true });
      // 멤버 다섯: 머리 동그라미와 어깨 (실루엣), 가운데 둘이 조금 앞
      for (let k = 0; k < 5; k++) { const mx = x + 11 + k * 9, my = y + 28 + (k === 2 ? -2 : k === 1 || k === 3 ? 0 : 3); const head = rot(El(mx, my, 3.6, 4.2, 12), x + AW / 2, y + AH / 2, a); P.wash(head, '#4a3a4a', { a: 0.75, amp: 0.3, edge: 0.2 }); P.wash(rot(smooth([[mx - 6, my + 16], [mx - 5, my + 6], [mx, my + 4], [mx + 5, my + 6], [mx + 6, my + 16]], true, 2), x + AW / 2, y + AH / 2, a), k % 2 ? '#e8e0f0' : '#2a2a3a', { a: 0.7, amp: 0.3, edge: 0.2 }); }
      // 제목 자리: 흐린 띠, 아래 작은 띠 (버전 이름)
      P.wash(rot(R(x + 10, y + 8, 38, 6), x + AW / 2, y + AH / 2, a), '#7a7a8a', { a: 0.45, amp: 0.4, edge: 0 });
      P.wash(rot(R(x + 18, y + 48, 22, 3), x + AW / 2, y + AH / 2, a), '#8a8a9a', { a: 0.35, amp: 0.3, edge: 0 });
      // 뜯은 비닐 자국: 귀퉁이의 투명 조각
      P.wash(rot([[x + AW - 2, y - 3], [x + AW + 6, y + 6], [x + AW + 2, y + 14], [x + AW - 4, y + 4]], x + AW / 2, y + AH / 2, a), '#ffffff', { a: 0.5, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
      line(rot([[x + AW - 2, y - 3], [x + AW + 6, y + 6], [x + AW + 2, y + 14]], x + AW / 2, y + AH / 2, a), { w: 0.6, a: 0.5 });
    }
    // 뒤에서 앞으로 (위쪽이 멀다): 윗줄 넷, 가운데 셋, 아랫줄 셋
    const ALB = [[34, 26, -0.18, 0], [102, 20, 0.08, 0], [172, 24, -0.06, 1], [246, 18, 0.14, 0], [52, 84, 0.1, 0], [128, 80, -0.12, 0], [214, 86, 0.05, 0], [16, 150, -0.08, 1], [96, 146, 0.16, 0], [174, 154, -0.04, 0]];
    ALB.forEach(([x, y, a, o]) => album(x, y, a, o));

    // ── 흩어진 포토카드 여덟: 머리색만 다른 작은 얼굴 ──
    const HAIR = ['#2a2230', '#6a3a2a', '#c89a5a', '#4a4a6a', '#8a3a4a', '#2a2230', '#5a3a7a', '#3a2a2a'];
    function card(x, y, a, hair, big) {
      const w = big ? 26 : 17, h = big ? 38 : 25, cx = x + w / 2, cy = y + h / 2;
      const c = rot(smooth([[x, y + 2], [x + 2, y], [x + w - 2, y], [x + w, y + 2], [x + w, y + h - 2], [x + w - 2, y + h], [x + 2, y + h], [x, y + h - 2]], true, 2), cx, cy, a);
      P.wash(rot(R(x + 2, y + 3, w, h), cx, cy, a), '#3a2414', { a: 0.25, amp: 1, edge: 0 });
      P.base(c, '#fbfaf6', 0.3); P.wash(c, '#f8e8f0', { a: 0.35, amp: 0.4, edge: 0.25 }); line(c, { w: 0.8, closed: true });
      const hy = y + h * 0.42, hr = big ? 7 : 4.6;
      const face = rot(El(cx, hy, hr, hr * 1.1, 14), cx, cy, a); P.base(face, '#f6d2b4', 0.3); P.wash(face, '#e8b898', { a: 0.3, amp: 0.3, edge: 0.3 }); line(face, { w: 0.7, closed: true, a: 0.8 });
      P.wash(rot(smooth([[cx - hr - 1, hy], [cx - hr, hy - hr * 0.8], [cx, hy - hr * 1.45], [cx + hr, hy - hr * 0.8], [cx + hr + 1, hy], [cx + hr * 0.6, hy - hr * 0.45], [cx - hr * 0.6, hy - hr * 0.45]], true, 2), cx, cy, a), hair, { a: 0.9, amp: 0.3, edge: 0.2 });
      if (big) { line(rot(smooth([[cx - 4, hy], [cx - 2.5, hy - 1.5], [cx - 1, hy]], false, 2), cx, cy, a), { w: 0.9, gap: 0 }); line(rot(smooth([[cx + 1, hy], [cx + 2.5, hy - 1.5], [cx + 4, hy]], false, 2), cx, cy, a), { w: 0.9, gap: 0 }); line(rot(smooth([[cx - 2, hy + 4], [cx, hy + 5.5], [cx + 2, hy + 4]], false, 2), cx, cy, a), { w: 0.8, gap: 0, c: '#b84a5a' }); P.wash(rot(El(cx - 5, hy + 3, 1.6, 1, 8), cx, cy, a), '#f09090', { a: 0.5, amp: 0.2, edge: 0 }); P.wash(rot(El(cx + 5, hy + 3, 1.6, 1, 8), cx, cy, a), '#f09090', { a: 0.5, amp: 0.2, edge: 0 }); }
      else { P.wash(rot(El(cx - 1.6, hy + 0.5, 0.6, 0.6, 6), cx, cy, a), INK, { a: 0.9, amp: 0.1, edge: 0 }); P.wash(rot(El(cx + 1.6, hy + 0.5, 0.6, 0.6, 6), cx, cy, a), INK, { a: 0.9, amp: 0.1, edge: 0 }); }
      P.wash(rot(R(x + 3, y + h - (big ? 8 : 6), w - 6, big ? 4 : 3), cx, cy, a), '#9a9aa8', { a: 0.4, amp: 0.3, edge: 0 });   // 이름 자리 흐린 띠
      // 하트 스티커 하나
      const hx = x + w - (big ? 7 : 4), hy2 = y + (big ? 7 : 5); P.wash(rot(smooth([[hx, hy2 + 2.6], [hx - 2.6, hy2], [hx - 1.3, hy2 - 1.8], [hx, hy2 - 0.6], [hx + 1.3, hy2 - 1.8], [hx + 2.6, hy2]], true, 2), cx, cy, a), '#e85a7a', { a: 0.9, amp: 0.2, edge: 0 });
    }
    [[86, 60, 0.4], [150, 128, -0.5], [232, 70, 0.9], [300, 96, -0.2], [66, 204, 0.3], [246, 190, -0.7], [310, 168, 0.5], [136, 214, 0.8]].forEach(([x, y, a], i) => card(x, y, a, HAIR[i], false));
    // 같은 얼굴이 또 나왔다: 바닥의 카드 둘은 똑같은 금발 (중복)
    card(286, 40, -0.1, HAIR[2], false); card(200, 196, 0.2, HAIR[2], false);

    // ── 영수증: 왼쪽 위에서 늘어진 흰 띠 ──
    { const rx = 268, ry = 2, rw = 54;
      const rc = smooth([[rx, ry], [rx + rw, ry], [rx + rw + 3, ry + 40], [rx + rw - 2, ry + 76], [rx + rw + 1, ry + 112], [rx + rw - 3, ry + 136], [rx + 2, ry + 140], [rx - 2, ry + 110], [rx + 2, ry + 74], [rx - 1, ry + 38]], true, 4);
      P.wash(rot(rc, rx, ry, 0).map(([x, y]) => [x + 3, y + 4]), '#3a2414', { a: 0.28, amp: 1.2, edge: 0 });
      P.base(rc, '#fdfcf8', 0.3); P.wash(rc, '#f0ece4', { a: 0.3, amp: 0.5, edge: 0.3, gran: 0.05 }); line(rc, { w: 0.8, closed: true, a: 0.8 });
      P.text('영 수 증', rx + rw / 2, ry + 14, NOTO(700, 6.5), '#2a2436', { mode: 'source-over', a: 0.9, align: 'center' });
      line([[rx + 4, ry + 19], [rx + rw - 4, ry + 19]], { w: 0.6, a: 0.5, gap: 0.3 });
      P.base(R(rx + 5, ry + 24, 26, 5), '#b8b8c4', 0.1);   // 가게 이름 자리
      [['앨범 (한정반)', ''], ['25,000 × 10', ''], ['포토카드 랜덤', ''], ['교환 · 환불 불가', '']].forEach(([s], i) => P.text(s, rx + 5, ry + 44 + i * 13, NOTO(500, 6), '#3a3a4a', { mode: 'source-over', a: 0.85 }));
      line([[rx + 4, ry + 100], [rx + rw - 4, ry + 100]], { w: 0.6, a: 0.5, gap: 0.3 });
      P.text('합계', rx + 5, ry + 114, NOTO(700, 7), '#2a2436', { mode: 'source-over', a: 0.95 }); P.text('250,000', rx + rw - 4, ry + 114, NOTO(700, 8), '#c8242c', { mode: 'source-over', a: 1, align: 'right' });
      P.text('"또 걔네"', rx + rw / 2, ry + 130, GAEGU(700, 8), '#6a5a84', { mode: 'source-over', a: 0.9, align: 'center' });
    }

    // ── 오른쪽 아래: 주황 소매의 손이 방금 뽑은 카드 한 장을 들어 올렸다 (가장 밝은 곳) ──
    const CX = 292, CY = 150;
    P.wash(El(CX + 10, CY + 22, 48, 44, 24), '#fff4e0', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    { const SK = '#f2c6a2', SKD = '#d49878';
      const fing = (pts, nail) => { const f = smooth(pts, true, 3); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); if (nail) line(smooth(nail, false, 2), { w: 0.7, a: 0.6 }); };
      // 카드 뒤를 받친 손가락 셋이 카드 오른쪽 옆으로 길게 올라온다 (검지가 가장 높고 약지는 접힘). 카드보다 먼저 그려 뒤에 있다
      fing([[CX + 24, CY + 44], [CX + 24, CY + 2], [CX + 29, CY - 4], [CX + 35, CY + 2], [CX + 36, CY + 44]], [[CX + 27, CY - 1], [CX + 32, CY - 1]]);
      fing([[CX + 35, CY + 46], [CX + 35, CY + 8], [CX + 40, CY + 2], [CX + 46, CY + 8], [CX + 47, CY + 46]], [[CX + 38, CY + 5], [CX + 43, CY + 5]]);
      fing([[CX + 46, CY + 48], [CX + 46, CY + 20], [CX + 51, CY + 15], [CX + 56, CY + 20], [CX + 57, CY + 48]], [[CX + 49, CY + 18], [CX + 54, CY + 18]]);
      for (const [fx, fy] of [[CX + 25, CY + 14], [CX + 36, CY + 20], [CX + 47, CY + 30]]) line([[fx + 1, fy], [fx + 9, fy]], { w: 0.6, a: 0.45 });   // 마디 주름
      card(CX - 2, CY - 6, -0.16, HAIR[2], true);   // 또 같은 금발
      // 엄지: 카드 앞면 아래를 비스듬히 누른다
      fing([[CX - 4, CY + 44], [CX - 2, CY + 30], [CX + 6, CY + 22], [CX + 14, CY + 24], [CX + 18, CY + 34], [CX + 12, CY + 46]], [[CX + 8, CY + 25], [CX + 13, CY + 27]]);
      const palm = smooth([[CX - 4, CY + 44], [CX + 12, CY + 46], [CX + 24, CY + 44], [CX + 57, CY + 48], [CX + 62, CY + 64], [CX + 56, CY + 82], [CX + 18, CY + 80], [CX + 2, CY + 62]], true, 4); P.base(palm, SK, 0.5); P.wash(palm, SKD, { a: 0.3, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(CX, CY + 44, CX + 60, CY + 82); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c08060'); return g; } }); line(palm, { w: 1, closed: true });
      line(smooth([[CX + 10, CY + 54], [CX + 30, CY + 60], [CX + 48, CY + 58]], false, 3), { w: 0.6, a: 0.4 });   // 손금
      const cuff = smooth([[CX + 14, CY + 80], [CX + 58, CY + 78], [CX + 72, CY + 96], [W + 4, CY + 90], [W + 4, H + 4], [CX + 20, H + 4]], true, 3); fill(cuff, '#e88a3a', { a: 0.95 }); line(cuff, { w: 1, closed: true });
      line([[CX + 22, CY + 86], [CX + 62, CY + 84]], { w: 0.8, a: 0.5, c: '#93431c' });   // 소맷단
    }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 든 카드 주위가 반짝 (별 셋)
      for (let i = 0; i < 3; i++) { const u = ((t * 0.8 + i * 0.33) % 1), a = Math.sin(u * 3.14); fg.globalAlpha = a * 0.9; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1.2; const x = CX - 14 + i * 24 + (i === 1 ? 32 : 0), y = CY - 16 + (i % 2) * 10; fg.beginPath(); fg.moveTo(x - 4, y); fg.lineTo(x + 4, y); fg.moveTo(x, y - 4); fg.lineTo(x, y + 4); fg.stroke(); }
      // 카드에서 올라오는 작은 하트 (뽑은 기쁨… 또 같은 멤버지만)
      for (let i = 0; i < 2; i++) { const u = ((t * 0.5 + i * 0.5) % 1); fg.globalAlpha = (1 - u) * 0.8; fg.fillStyle = '#e85a7a'; const x = CX + 10 + i * 8 + Math.sin(t * 2 + i) * 3, y = CY - 6 - u * 26; fg.beginPath(); fg.arc(x - 1.4, y, 1.6, 0, 6.28); fg.arc(x + 1.4, y, 1.6, 0, 6.28); fg.fill(); fg.beginPath(); fg.moveTo(x - 3, y + 0.6); fg.lineTo(x, y + 4); fg.lineTo(x + 3, y + 0.6); fg.fill(); }
      fg.globalAlpha = 1;
      // 영수증 끝이 살랑인다
      { const d = Math.sin(t * 1.6) * 2; fg.globalAlpha = 0.18; fg.fillStyle = '#ffffff'; fg.fillRect(270, 126 + d, 48, 3); fg.globalAlpha = 1; }
      // 손이 조금 흔들린다 (카드 윗면의 빛)
      { const d = Math.sin(t * 2.3) * 1.5; fg.globalAlpha = 0.22; fg.fillStyle = '#ffffff'; fg.fillRect(CX + 2 + d, CY - 2, 18, 2); fg.globalAlpha = 1; }
      // 창빛의 먼지
      for (let i = 0; i < 7; i++) { const u = (t * 0.04 + i * 0.14) % 1; fg.globalAlpha = 0.25 + 0.25 * Math.sin(t + i); fg.fillStyle = '#ffffff'; fg.fillRect(30 + i * 46 + Math.sin(t * 0.6 + i) * 5, 10 + u * 200, 1.3, 1.3); }
      fg.globalAlpha = 1;
      // 열린 상자의 빈 카드 자리가 숨 쉰다 (여기도 비었다)
      { const a = 0.08 + 0.08 * Math.sin(t * 1.3); fg.globalAlpha = a; fg.fillStyle = '#9a84d4'; fg.fillRect(182, 38, 18, 26); fg.fillRect(26, 164, 18, 26); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.albumStack = { w: 358, h: 240, setup: albumStack };
})(typeof globalThis !== 'undefined' ? globalThis : this);
