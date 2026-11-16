// 이벤트 한 컷: 말 잘하는 AI (전용 그림, ai-model). 수채화 펜 담채판, 358×240.
//   cityChat: 밤의 도시. 아파트 창마다 말풍선이 떠올라 하늘의 커다란 구름 모양 AI에게 간다. 구름은 웃고 있지만 아래가 벌겋게 달아올라 김이 난다
//   (칩이 모자란다). 오른쪽 아래 가까운 창에서는 주인공이 폰을 들고 "내일 뭐 오를까?"를 올려 보낸다. "전 세계가 새 AI에 말을 걸고 있다."
// 읽혀야 하는 것: ① 하늘의 큰 구름 얼굴(화면 3분의 1) ② 창마다 올라가는 말풍선 ③ 구름 아래의 붉은 열과 "대기 1,284,113건".
// 구도 (ART_RULES.md "큰 사건"): 도시를 넓게, 사람은 창 속 실루엣. 가장 밝은 곳은 구름. 회사·서비스 이름 없음.
//   공개·거품 경고 두 단계에 같은 그림(구름은 거품이기도 하다).
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a2436';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;
  const rr = (x, y, w, h, r) => smooth([[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]], true, 3);

  function cityChat(canvases, dpr) {
    const W = 358, H = 240, seed = 1801;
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

    // ── 밤하늘: 위는 짙은 남색, 지평선 쪽은 도시 불빛에 보랏빛 ──
    const blob = smooth([[8, 10], [120, 6], [240, 9], [346, 6], [353, 16], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.92, amp: 3, seg: 9, blooms: 2, gran: 0.08, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1234'); g.addColorStop(0.5, '#262a62'); g.addColorStop(0.8, '#4a3a6a'); g.addColorStop(1, '#2a2240'); return g; } });
    for (let i = 0; i < 30; i++) { const x = 8 + (i * 47) % 342, y = 8 + (i * 31) % 90; P.wash(El(x, y, 0.8, 0.8, 6), '#ffffff', { a: 0.5, mode: 'source-over', amp: 0.1, edge: 0, gran: 0 }); }

    // ── 도시: 뒤 건물(어둡고 작게) → 앞 건물(크게). 창은 노랑·파랑 ──
    const WINS = [];
    function building(x, w, top, col, winCol, cols, rows, far) {
      fill(R(x, top, w, H - top), col, { a: 0.95 }); line([[x, H], [x, top], [x + w, top], [x + w, H]], { w: far ? 0.7 : 1 });
      const cw = w / cols, chh = (H - top - 10) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const wx = x + c * cw + cw * 0.22, wy = top + 8 + r * chh + chh * 0.2, ww = cw * 0.56, wh = chh * 0.5;
        const on = ((r * 7 + c * 3 + Math.round(x)) % 5) !== 0;
        if (!on) { P.wash(R(wx, wy, ww, wh), '#141428', { a: 0.5, amp: 0.2, edge: 0 }); continue; }
        const blue = ((r + c + Math.round(x / 10)) % 3) === 0;
        P.base(R(wx, wy, ww, wh), blue ? '#a8c8ff' : winCol, 0.2);
        if (!far) line(R(wx, wy, ww, wh), { w: 0.5, closed: true, a: 0.5 });
        if (!far && wh > 7) WINS.push([wx + ww / 2, wy, blue]);
      }
    }
    // 뒤 건물들(어둠 속)
    [[0, 44, 92], [40, 36, 112], [74, 54, 84], [126, 40, 104], [164, 60, 78], [222, 44, 98], [264, 52, 88], [314, 50, 106]].forEach(([x, w, top]) => building(x, w, top, '#16162e', '#6a6448', 3, 7, true));
    // 앞 건물들
    building(6, 70, 118, '#3a3658', '#ffd880', 3, 6, false);
    building(84, 56, 132, '#2e2c4e', '#ffd880', 2, 5, false);
    building(146, 78, 108, '#3c3a60', '#ffd880', 4, 7, false);
    building(230, 48, 140, '#2e2c4e', '#ffd880', 2, 5, false);
    // 오른쪽 앞: 가까운 창(주인공) — 큰 건물의 한 칸
    building(282, 80, 96, '#3a3658', '#ffd880', 3, 3, false);
    { const x = 296, y = 150, w = 54, h = 62;
      P.base(R(x, y, w, h), '#ffe2a0', 0.3); P.wash(R(x, y, w, h), '#ffd27a', { a: 0.4, amp: 0.4, edge: 0.2, gran: 0.05 }); line(R(x, y, w, h), { w: 1.1, closed: true });
      line([[x + w / 2, y], [x + w / 2, y + h]], { w: 0.7, a: 0.5 });
      // 주인공 뒷모습 실루엣: 짧은 머리, 빨간 헤드폰, 주황 후드 어깨, 든 폰
      const sh = smooth([[x + 6, y + h], [x + 8, y + 40], [x + 18, y + 32], [x + 36, y + 32], [x + 46, y + 40], [x + 48, y + h]], true, 3); fill(sh, '#e88a3a', { a: 0.95 }); line(sh, { w: 0.9, closed: true });
      P.base(El(x + 27, y + 24, 10, 11, 16), '#1e1a2c', 0.3); line(El(x + 27, y + 24, 10, 11, 16), { w: 0.8, closed: true });
      line(smooth([[x + 17, y + 24], [x + 20, y + 14], [x + 34, y + 14], [x + 37, y + 24]], false, 3), { w: 2.4, c: '#d8343c', gap: 0, a: 0.95 }); fill(El(x + 17, y + 25, 3, 4, 8), '#d8343c', { a: 0.97 }); fill(El(x + 37, y + 25, 3, 4, 8), '#d8343c', { a: 0.97 });
      fill(R(x + 40, y + 18, 7, 11), '#1e1a28', { a: 0.97 }); P.base(R(x + 41, y + 19, 5, 9), '#cfe6ff', 0.1);   // 폰
    }

    // ── 말풍선: 창에서 떠오른 작은 흰 풍선들(멈춘 것) — 몇 개는 글이 읽힌다 ──
    const SAID = ['숙제 해줘', '저녁 뭐 먹지', 'Hello?', '주식 언제 팔아', 'こんにちは', '나 좋아하는지 봐줘', '¿Qué hora es?', '보고서 요약해'];
    function bubble(x, y, s, txt) {
      const w = txt ? txt.length * 4.6 + 10 : 12 * s, h = txt ? 11 : 9 * s;
      const b = rr(x - w / 2, y - h, w, h, 3); P.base(b, '#ffffff', 0.3); line(b, { w: 0.6, closed: true, a: 0.7 });
      line([[x - 3, y], [x - 1, y + 3], [x + 1, y]], { w: 0.6, a: 0.7, gap: 0 });
      if (txt) P.text(txt, x, y - 3, NOTO(500, 5.5), INK, { mode: 'source-over', a: 0.95, align: 'center' });
      else for (let k = 0; k < 3; k++) P.wash(El(x - 3 + k * 3, y - h / 2, 0.8, 0.8, 6), INK, { a: 0.8, amp: 0.1, edge: 0 });
    }
    WINS.forEach(([x, y], i) => { if (i % 3 === 0) bubble(x, y - 4 - (i % 5) * 3, 1, i % 6 === 0 ? SAID[(i / 6) % SAID.length | 0] : null); });

    // ── 하늘의 구름 AI: 둥근 덩이 여럿, 두 눈과 웃는 입, 아래는 붉게 달아오름 ──
    const CX = 160, CY = 56;
    P.wash(El(CX, CY + 6, 110, 48, 30), '#8ab0ff', { a: 0.35, mode: 'screen', amp: 3, edge: 0, gran: 0 });
    const puffs = [[CX - 54, CY + 10, 22], [CX - 24, CY - 8, 28], [CX + 14, CY - 14, 30], [CX + 50, CY, 26], [CX + 70, CY + 14, 18], [CX, CY + 16, 30], [CX - 36, CY + 20, 20]];
    puffs.forEach(([x, y, r]) => P.base(El(x, y, r, r * 0.9, 24), '#f4f6ff', 1.2));
    P.wash(smooth([[CX - 80, CY + 26], [CX - 50, CY + 32], [CX, CY + 40], [CX + 50, CY + 32], [CX + 90, CY + 26], [CX + 60, CY + 16], [CX, CY + 20], [CX - 60, CY + 16]], true, 4), '#ff7a50', { a: 0.55, amp: 2, edge: 0.2, gran: 0.1 });   // 아래가 벌겋다
    P.wash(El(CX, CY - 6, 70, 22, 24), '#ffffff', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    puffs.forEach(([x, y, r]) => P.ink(El(x, y, r, r * 0.9, 24).slice(12, 25), { c: '#6a7ac8', w: 0.9, wob: 0.6, gap: 0.1 }));   // 위쪽 윤곽만
    // 얼굴: 눈 둘(반짝), 웃는 입, 땀 한 방울
    P.wash(El(CX - 16, CY + 2, 2.6, 3.4, 10), INK, { a: 0.92, amp: 0.1, edge: 0 }); P.wash(El(CX + 16, CY + 2, 2.6, 3.4, 10), INK, { a: 0.92, amp: 0.1, edge: 0 });
    P.base(El(CX - 15, CY + 0.6, 0.8, 0.9, 6), '#ffffff', 0.1); P.base(El(CX + 17, CY + 0.6, 0.8, 0.9, 6), '#ffffff', 0.1);
    line(smooth([[CX - 10, CY + 10], [CX, CY + 15], [CX + 10, CY + 10]], false, 4), { w: 1.3, gap: 0 });
    P.wash(El(CX - 8, CY + 8, 3.5, 1.8, 8), '#f09090', { a: 0.5, amp: 0.1, edge: 0 }); P.wash(El(CX + 8, CY + 8, 3.5, 1.8, 8), '#f09090', { a: 0.5, amp: 0.1, edge: 0 });
    { const d = smooth([[CX + 30, CY - 14], [CX + 33, CY - 8], [CX + 30, CY - 5], [CX + 27, CY - 8]], true, 2); P.base(d, '#8ac8f0', 0.2); line(d, { w: 0.6, closed: true, c: '#4a8ac0' }); }
    // 구름에 매달린 꼬리표: "답변 중… / 대기 1,284,113건" (숫자는 frame)
    { const x = CX + 46, y = CY + 30; line([[x + 20, y - 8], [x + 22, y]], { w: 0.7, a: 0.7 }); fill(rr(x, y, 62, 20, 3), '#fbfaf6', { a: 0.97 }); line(rr(x, y, 62, 20, 3), { w: 0.8, closed: true }); P.text('답변 중…', x + 5, y + 8, NOTO(700, 6), INK, { mode: 'source-over', a: 0.95 }); P.text('대기', x + 5, y + 16.5, NOTO(500, 5.5), '#5a5a6a', { mode: 'source-over', a: 0.9 }); }
    // 구름 아래 열기(김) 몇 줄은 frame에서

    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 대기 수가 오른다
      { const n = 1284113 + Math.floor(t * 211); fg.fillStyle = '#c8303c'; fg.font = '700 6.5px "Noto Sans KR", sans-serif'; fg.textAlign = 'left'; fg.fillText(n.toLocaleString('en-US') + '건', CX + 46 + 20, CY + 30 + 16.5); }
      // 떠오르는 말풍선: 창에서 구름으로 (여덟 개가 돌아가며)
      for (let i = 0; i < 8; i++) {
        const src = WINS[(i * 7 + 2) % WINS.length]; if (!src) continue;
        const u = ((t * 0.16 + i * 0.125) % 1), x = src[0] + (CX - src[0]) * u * u, y = src[1] - 6 + (CY + 24 - src[1] + 6) * u;
        fg.globalAlpha = u < 0.9 ? 0.9 : (1 - u) * 9; fg.fillStyle = '#ffffff'; fg.strokeStyle = 'rgba(42,36,54,0.6)'; fg.lineWidth = 0.6;
        const w = 10 + (i % 3) * 3, h = 7; fg.beginPath(); fg.roundRect(x - w / 2, y - h, w, h, 2.5); fg.fill(); fg.stroke();
        fg.fillStyle = INK; for (let k = 0; k < 3; k++) { fg.beginPath(); fg.arc(x - 3 + k * 3, y - h / 2, 0.7, 0, 6.28); fg.fill(); }
      }
      // 주인공의 풍선 "내일 뭐 오를까?" — 가까운 창에서 올라간다
      { const u = ((t * 0.13) % 1), x0 = 323, y0 = 160, x = x0 + (CX + 40 - x0) * u * u, y = y0 - (y0 - CY - 28) * u; fg.globalAlpha = u < 0.9 ? 1 : (1 - u) * 10; fg.fillStyle = '#ffffff'; fg.strokeStyle = 'rgba(42,36,54,0.7)'; fg.lineWidth = 0.7; fg.beginPath(); fg.roundRect(x - 30, y - 13, 60, 12, 3); fg.fill(); fg.stroke(); fg.fillStyle = INK; fg.font = '700 7px "Noto Sans KR", sans-serif'; fg.textAlign = 'center'; fg.fillText('내일 뭐 오를까?', x, y - 4); }
      fg.globalAlpha = 1;
      // 구름의 숨(빛)과 아래의 열기 — 김 세 줄
      { const a = 0.08 + 0.06 * Math.sin(t * 1.5); fg.globalAlpha = a; fg.fillStyle = '#ffffff'; fg.beginPath(); fg.ellipse(CX, CY, 96, 40, 0, 0, 6.28); fg.fill(); }
      { const a = 0.12 + 0.1 * Math.sin(t * 2.3); fg.globalAlpha = a; fg.fillStyle = '#ff6a40'; fg.beginPath(); fg.ellipse(CX, CY + 34, 80, 12, 0, 0, 6.28); fg.fill(); }
      for (let k = 0; k < 3; k++) { const u = (t * 0.3 + k / 3) % 1; fg.globalAlpha = (1 - u) * 0.5; fg.strokeStyle = '#ffffff'; fg.lineWidth = 1; fg.beginPath(); const x = CX - 40 + k * 40; fg.moveTo(x, CY + 36 - u * 0); for (let s = 0; s < 5; s++) fg.lineTo(x + Math.sin(s * 1.6 + t * 3 + k) * 3, CY + 36 - s * 3 - u * 8); fg.stroke(); }
      fg.globalAlpha = 1;
      // 창 불빛 깜빡임 (몇 창)
      WINS.forEach(([x, y, blue], i) => { if (i % 4 !== 1) return; const a = 0.1 + 0.1 * Math.sin(t * (1.3 + (i % 5) * 0.4) + i); fg.globalAlpha = a; fg.fillStyle = blue ? '#a8c8ff' : '#ffd880'; fg.fillRect(x - 5, y, 10, 6); });
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.cityChat = { w: 358, h: 240, setup: cityChat };
})(typeof globalThis !== 'undefined' ? globalThis : this);
