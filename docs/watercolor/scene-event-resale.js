// 이벤트 한 컷: 구름바 대란 (전용 그림, snack-craze). 수채화 펜 담채판, 358×240.
//   resaleBar: 편의점 과자 선반 앞에서 든 폰. 중고 장터 앱에 "구름바 1개 (미개봉) 4,500원"이 올라와 있고 관심이 늘어난다.
//   선반의 구름바 자리는 비었고 손글씨 쪽지 "구름바 품절 ㅠㅠ 입고 미정". "중고 앱에서 정가의 세 배에 거래된다."
// 읽혀야 하는 것: ① 폰 속 중고 거래 글의 4,500원(정가 1,500의 세 배) ② 선반의 빈자리와 품절 쪽지 ③ 구름 그림의 과자 봉지.
// 구도 (ART_RULES.md "물건 사건"): 폰이 화면 높이 전부(틀 안의 틀), 가장 밝은 곳은 폰 화면. 왼쪽 뒤는 과자 선반. 앱·회사 이름 없음(앱 머리글은 "장터").
//   발표·열풍 식음 두 단계에 같은 그림.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const GAEGU = (w, s) => `${w} ${s}px Gaegu, "Noto Sans KR", sans-serif`;
  const rr = (x, y, w, h, r) => smooth([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], true, 3);

  function resaleBar(canvases, dpr) {
    const W = 358, H = 240, seed = 1301;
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

    // ── 바탕: 편의점 안의 흰 빛, 선반은 조금 어둡게 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, '#d8d4dc', { a: 0.6, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3 });

    // ── 과자 선반: 세 단, 칸마다 색색의 봉지. 둘째 단 가운데 칸만 비었다 ──
    const TIERS = [64, 132, 200];
    fill(R(4, 8, 350, 196), '#cfc8c0', { a: 0.75 }); line(R(4, 8, 350, 196), { w: 1, closed: true });
    const BAGS = ['#e85a5a', '#f6c030', '#5aa0e0', '#8ac060', '#f08a40', '#c070c0', '#40b0a0', '#f0607a', '#f6d048', '#6a7ad0'];
    function bag(x, y, w, h, c, i) {
      const b = smooth([[x + 2, y], [x + w - 2, y], [x + w, y + 4], [x + w - 1, y + h - 4], [x + w - 3, y + h], [x + 3, y + h], [x, y + h - 4], [x + 1, y + 4]], true, 2);
      P.wash(b.map(([a, d]) => [a + 2, d + 2]), '#2a2436', { a: 0.2, amp: 0.6, edge: 0 });
      fill(b, c, { a: 0.9 }); line(b, { w: 0.8, closed: true });
      line([[x + 1, y + 3], [x + w - 1, y + 3]], { w: 0.5, a: 0.5 }); line([[x + 2, y + h - 3], [x + w - 2, y + h - 3]], { w: 0.5, a: 0.5 });   // 봉지 윗·아랫단
      P.wash(R(x + 5, y + h * 0.32, w - 10, 6), '#ffffff', { a: 0.45, mode: 'source-over', amp: 0.3, edge: 0, gran: 0 });   // 상표 자리(빈 띠)
      P.wash(El(x + w / 2, y + h * 0.66, w * 0.28, h * 0.14, 10), i % 2 ? '#fff4c8' : '#ffffff', { a: 0.6, mode: 'source-over', amp: 0.3, edge: 0, gran: 0 });   // 과자 그림 자리
      P.wash([[x + 3, y + 2], [x + 8, y + 2], [x + 6, y + h - 2], [x + 3, y + h - 2]], '#ffffff', { a: 0.3, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });   // 비닐 빛
    }
    TIERS.forEach((ty, k) => {
      for (let i = 0; i < 9; i++) {
        const x = 10 + i * 36, w = 30, h = 46, y = ty - h;
        if (k === 1 && (i === 2 || i === 3)) continue;   // 빈자리
        if (x + w > 200 && k < 2) continue;   // 폰 뒤는 그리지 않는다 (폰이 가린다)
        bag(x, y, w, h, BAGS[(i + k * 3) % BAGS.length], i + k);
      }
      fill([[2, ty], [356, ty], [356, ty + 5], [2, ty + 5]], '#a89c8e', { a: 0.9 }); line([[2, ty], [356, ty]], { w: 1 }); line([[2, ty + 5], [356, ty + 5]], { w: 0.6, a: 0.6 });
      fill(R(2, ty + 5, 354, 8), '#eeeae2', { a: 0.9 }); line([[2, ty + 13], [356, ty + 13]], { w: 0.8 });
      for (let i = 0; i < 6; i++) { const x = 14 + i * 36; P.base(R(x, ty + 6, 22, 6), '#fbfaf6', 0.2); line([[x + 2, ty + 9], [x + 12, ty + 9]], { w: 0.5, a: 0.5 }); P.text(i === 2 && k === 1 ? '1,500' : '', x + 2, ty + 11, NOTO(700, 5), INK, { a: 0.9 }); }
      P.wash(R(2, ty - 6, 354, 6), '#8a8690', { a: 0.2, amp: 0.4, edge: 0 });
    });
    // 빈자리: 뒤판이 보이고, 손글씨 쪽지가 붙었다
    { const x = 82, y = TIERS[1] - 46, w = 66, h = 46;
      P.wash(R(x, y, w, h), '#b8b0a8', { a: 0.45, amp: 0.5, edge: 0.2 });
      const note = [[x + 8, y + 6], [x + 60, y + 4], [x + 61, y + 40], [x + 7, y + 42]];
      P.wash(note.map(([a, d]) => [a + 2, d + 2]), '#2a2436', { a: 0.2, amp: 0.6, edge: 0 });
      fill(note, '#fff6c0', { a: 0.95 }); line(note, { w: 0.8, closed: true });
      P.wash([[x + 28, y + 2], [x + 42, y + 1], [x + 43, y + 8], [x + 29, y + 9]], '#ffffff', { a: 0.5, mode: 'source-over', amp: 0.3, edge: 0, gran: 0 });   // 테이프
      P.text('구름바', x + 34, y + 18, GAEGU(700, 11), '#1e1a28', { mode: 'source-over', a: 0.95, align: 'center' });
      P.text('품절 ㅠㅠ', x + 34, y + 29, GAEGU(700, 10), '#c8303c', { mode: 'source-over', a: 0.95, align: 'center' });
      P.text('입고 미정', x + 34, y + 38, GAEGU(700, 8), '#3a3444', { mode: 'source-over', a: 0.9, align: 'center' });
    }
    // 바닥
    P.wash(R(4, 204, 350, 32), '#9aa09a', { a: 0.5, amp: 1, edge: 0.2 }); line([[4, 204], [354, 204]], { w: 0.8, a: 0.6 });

    // ── 폰: 화면 높이 전부. 뒤에서 받친 손가락 → 폰 → 엄지 ──
    const PX = 198, PY = 6, PW = 122, PH = 250;
    const SK = '#f2c6a2', SKD = '#d49878';
    // 받친 손: 왼쪽 가장자리로 손가락 끝 셋이 나온다
    [[PX - 2, 128], [PX - 3, 152], [PX - 2, 176]].forEach(([x, y]) => { const f = smooth([[x + 10, y - 9], [x - 4, y - 8], [x - 8, y], [x - 4, y + 8], [x + 10, y + 9]], true, 2); P.base(f, SK, 0.4); P.wash(f, SKD, { a: 0.3, amp: 0.5, edge: 0.3 }); line(f, { w: 0.9, closed: true }); line([[x - 6, y - 2], [x - 6, y + 2]], { w: 0.6, a: 0.6 }); });
    // 폰 몸체
    P.wash(rr(PX + 3, PY + 4, PW, PH, 14), '#2a2436', { a: 0.3, amp: 1, edge: 0 });
    fill(rr(PX, PY, PW, PH, 14), '#1e1a28', { a: 0.97 }); line(rr(PX, PY, PW, PH, 14), { w: 1.1, closed: true });
    const SXX = PX + 5, SY = PY + 6, SW2 = PW - 10, SH = PH - 12;
    P.base(rr(SXX, SY, SW2, SH, 10), '#ffffff', 0.2);
    // 앱 머리글: 뒤로 화살표, "장터", 검색 돋보기
    P.base(R(SXX, SY + 8, SW2, 20), '#f8f8f6', 0.1); line([[SXX, SY + 28], [SXX + SW2, SY + 28]], { w: 0.5, a: 0.4, c: '#9a9aa8' });
    line([[SXX + 12, SY + 18], [SXX + 7, SY + 18]], { w: 1.2, gap: 0 }); line([[SXX + 10, SY + 15], [SXX + 7, SY + 18], [SXX + 10, SY + 21]], { w: 1.2, gap: 0 });
    P.text('장터', SXX + SW2 / 2, SY + 22, NOTO(700, 9), INK, { mode: 'source-over', a: 0.95, align: 'center' });
    line(El(SXX + SW2 - 12, SY + 17, 3.2, 3.2, 10), { w: 1, closed: true, gap: 0 }); line([[SXX + SW2 - 9.6, SY + 19.4], [SXX + SW2 - 6, SY + 23]], { w: 1.2, gap: 0 });
    // 사진: 하늘색 봉지의 구름바
    { const x = SXX + 4, y = SY + 33, w = SW2 - 8, h = 62;
      P.wash(R(x, y, w, h), '#e8e4dc', { a: 0.6, amp: 0.4, edge: 0.1 });
      P.wash(R(x, y, w, h), '#f0ece4', { a: 0.6, amp: 0.4, edge: 0, grad: (t) => { const g = t.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#f4f2ee'); g.addColorStop(1, '#d8d2c8'); return g; } });
      const bx = x + 16, by = y + 10, bw = w - 32, bh = 40;
      const bg = smooth([[bx + 2, by], [bx + bw - 2, by], [bx + bw, by + 3], [bx + bw - 1, by + bh - 3], [bx + bw - 3, by + bh], [bx + 3, by + bh], [bx, by + bh - 3], [bx + 1, by + 3]], true, 2);
      P.wash(bg.map(([a, d]) => [a + 2, d + 3]), '#2a2436', { a: 0.22, amp: 0.5, edge: 0 });
      fill(bg, '#8ac8f0', { a: 0.95 }); line(bg, { w: 0.8, closed: true });
      line([[bx + 1, by + 3], [bx + bw - 1, by + 3]], { w: 0.5, a: 0.5 }); line([[bx + 2, by + bh - 3], [bx + bw - 2, by + bh - 3]], { w: 0.5, a: 0.5 });
      // 구름 그림과 이름
      [[bx + bw / 2 - 9, by + 24, 6], [bx + bw / 2, by + 20, 8], [bx + bw / 2 + 9, by + 24, 6]].forEach(([cx, cy, r]) => P.base(El(cx, cy, r, r * 0.9, 14), '#ffffff', 0.3));
      P.base(R(bx + bw / 2 - 15, by + 24, 30, 6), '#ffffff', 0.2); line(smooth([[bx + bw / 2 - 16, by + 29], [bx + bw / 2 - 12, by + 22], [bx + bw / 2 - 6, by + 18], [bx + bw / 2 + 2, by + 14], [bx + bw / 2 + 10, by + 18], [bx + bw / 2 + 16, by + 24], [bx + bw / 2 + 16, by + 29]], false, 3), { w: 0.7, a: 0.8, c: '#4a8ac0' });
      P.text('구름바', bx + bw / 2, by + 12, NOTO(700, 8), '#2a4a7a', { mode: 'source-over', a: 0.95, align: 'center' });
      P.text('부드러운 구름 맛', bx + bw / 2, by + 37, NOTO(500, 4.5), '#2a4a7a', { mode: 'source-over', a: 0.9, align: 'center' });
      P.wash([[bx + 3, by + 2], [bx + 9, by + 2], [bx + 7, by + bh - 2], [bx + 3, by + bh - 2]], '#ffffff', { a: 0.4, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
      // 사진 수 1/3
      P.base(R(x + w - 18, y + h - 10, 14, 7), '#2a2436', 0.1); P.text('1/3', x + w - 11, y + h - 4.5, NOTO(500, 5), '#ffffff', { mode: 'source-over', a: 0.9, align: 'center' });
    }
    // 글: 제목, 값, 설명, 숫자
    const TY = SY + 104;
    P.text('구름바 1개 (미개봉)', SXX + 6, TY, NOTO(700, 8), INK, { mode: 'source-over', a: 0.95 });
    P.text('과자 · 끌올 1분 전', SXX + 6, TY + 10, NOTO(500, 5.5), '#8a8a9a', { mode: 'source-over', a: 0.9 });
    P.text('4,500원', SXX + 6, TY + 28, NOTO(700, 15), '#1e1a28', { mode: 'source-over', a: 1 });
    P.text('정가 1,500', SXX + SW2 - 6, TY + 27, NOTO(500, 5.5), '#9a9aa8', { mode: 'source-over', a: 0.9, align: 'right' });
    line([[SXX + SW2 - 36, TY + 25], [SXX + SW2 - 6, TY + 25]], { w: 0.6, a: 0.5, c: '#9a9aa8', gap: 0 });
    ['편의점 세 군데 돌아서 겨우 한 개', '구했어요. 네고 X, 직거래만.', '(저도 먹고 싶지만 월세가…)'].forEach((s, i) => P.text(s, SXX + 6, TY + 42 + i * 9, NOTO(500, 5.5), '#3a3a4a', { mode: 'source-over', a: 0.9 }));
    // 관심·채팅 (frame에서 숫자가 오른다 → 자리만 비워 둠)
    line([[SXX + 4, TY + 72], [SXX + SW2 - 4, TY + 72]], { w: 0.5, a: 0.4, c: '#9a9aa8' });
    // 단추 "채팅하기"
    fill(rr(SXX + 8, TY + 92, SW2 - 16, 18, 5), '#f07a30', { a: 0.95 }); P.text('채팅하기', SXX + SW2 / 2, TY + 104, NOTO(700, 8), '#ffffff', { mode: 'source-over', a: 0.97, align: 'center' });
    // 엄지: 오른쪽 아래에서 화면 위로
    { const th = smooth([[PX + PW + 10, 236], [PX + PW - 4, 214], [PX + PW - 18, 200], [PX + PW - 24, 206], [PX + PW - 20, 222], [PX + PW - 6, 244], [PX + PW + 12, 250]], true, 3);
      P.base(th, SK, 0.4); P.wash(th, SKD, { a: 0.3, amp: 0.6, edge: 0.3 }); line(th, { w: 1, closed: true });
      line([[PX + PW - 20, 208], [PX + PW - 14, 204]], { w: 0.6, a: 0.5 }); }
    // 소매: 오른쪽 아래 귀퉁이의 주황 후드
    { const cuff = smooth([[PX + PW - 2, 250], [PX + PW + 14, 222], [W + 6, 212], [W + 6, H + 6], [PX + PW - 10, H + 6]], true, 3); fill(cuff, '#e88a3a', { a: 0.95 }); line(cuff, { w: 1, closed: true }); line([[PX + PW + 4, 236], [PX + PW + 30, 222]], { w: 0.8, a: 0.5, c: '#93431c' }); }

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 관심·채팅 수가 오른다
      { const like = 141 + Math.floor(t * 1.3), chat = 23 + Math.floor(t * 0.4);
        fg.fillStyle = '#6a6a7a'; fg.font = '500 6px "Noto Sans KR", sans-serif'; fg.textAlign = 'left';
        fg.fillText('♥ 관심 ' + like, SXX + 6, TY + 82); fg.fillText('채팅 ' + chat, SXX + 52, TY + 82); fg.fillText('조회 2,0' + String(18 + Math.floor(t * 7) % 80).padStart(2, '0'), SXX + 78, TY + 82); }
      // 새 채팅 알림 점
      if (Math.sin(t * 2.1) > 0.3) { fg.fillStyle = '#e8403c'; fg.beginPath(); fg.arc(SXX + SW2 - 8, SY + 36, 2.4, 0, 6.28); fg.fill(); }
      // 폰 빛이 손과 소매에 어린다
      { const a = 0.07 + 0.04 * Math.sin(t * 1.4); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(PX + PW / 2, 120, 90, 130, 0, 0, 6.28); fg.fill(); fg.globalAlpha = 1; }
      // 엄지가 톡톡 (단추 위의 빛)
      { const d = Math.sin(t * 2.6) * 1.4; fg.globalAlpha = 0.25; fg.fillStyle = '#ffffff'; fg.fillRect(PX + PW - 22, 204 + d, 10, 2); fg.globalAlpha = 1; }
      // 쪽지 귀퉁이가 팔랑인다
      { const d = Math.sin(t * 1.9) * 1.5; fg.globalAlpha = 0.3; fg.fillStyle = '#ffffff'; fg.fillRect(90, TIERS[1] - 8 + d, 14, 2); fg.globalAlpha = 1; }
      // 형광등
      { const a = 0.04 + 0.04 * Math.max(0, Math.sin(t * 6.1) * Math.sin(t * 0.9)); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.fillRect(4, 8, 194, 60); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.resaleBar = { w: 358, h: 240, setup: resaleBar };
})(typeof globalThis !== 'undefined' ? globalThis : this);
