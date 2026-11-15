// 이벤트 한 컷: 글로벌 증시 폭락 (전용 그림, global-crash). 수채화 펜 담채판, 358×240.
//   quietSubway: 폭락 다음 날 아침 출근길 전철 안. 맞은편 자리에 앉은 사람들이 하나같이 폰을 내려다보고, 폰은 전부 파랗다. 아무도 말이 없다.
//   왼쪽 앞에 손잡이를 잡고 선 주인공(주황 겉옷, 빨간 헤드폰)의 폰도 파랗다. 창밖은 터널의 어둠과 스쳐 가는 불빛.
// 읽혀야 하는 것: ① 줄지어 앉은 사람들의 파란 폰 불빛과 파랗게 물든 턱 ② 주인공 폰의 떨어지는 선 ③ 아무도 입을 열지 않은 조용함.
// 구도 (ART_RULES.md "큰 사건"): 주인공 덩어리는 "파란 불빛의 줄"(앉은 사람 여섯). 가장 밝은 곳은 그 폰들. 사람은 얼굴 대신 숙인 자세로.
// 그림 속 글자: 종목·회사 이름 없음. 폰에는 숫자(-8.7%)와 선만. 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1e2236';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function quietSubway(canvases, dpr) {
    const W = 358, H = 240, seed = 601;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // 객차 안: 차가운 회색. 위는 천장, 가운데 창, 아래 좌석과 바닥. 가장자리는 칠하지 않은 종이
    const blob = smooth([[8, 12], [100, 6], [220, 10], [340, 6], [352, 14], [354, 120], [350, 230], [220, 236], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.86, amp: 3, seg: 9, blooms: 1, gran: 0.1, edge: 0.3, grad: (t) => { const g = t.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9aa2b0'); g.addColorStop(0.2, '#b8bec8'); g.addColorStop(0.55, '#8c94a4'); g.addColorStop(0.8, '#5a6274'); g.addColorStop(1, '#3a4052'); return g; } });
    // 창 셋: 터널의 어둠 (불빛은 frame이 스치게 한다)
    const WY = 46, WH = 62;
    for (const [x, w] of [[96, 78], [184, 78], [272, 78]]) {
      P.base(R(x - 3, WY - 3, w + 6, WH + 6), '#c8ccd4', 0.4); line(R(x - 3, WY - 3, w + 6, WH + 6), { w: 0.9, closed: true, a: 0.8 });
      P.base(R(x, WY, w, WH), '#0c0e1c', 0.3); P.wash(R(x, WY, w, WH), '#1a1c30', { a: 0.5, amp: 0.6, gran: 0.04, grad: (t) => { const g = t.createLinearGradient(0, WY, 0, WY + WH); g.addColorStop(0, '#06070f'); g.addColorStop(1, '#242840'); return g; } });
      P.wash(smooth([[x + 4, WY + 6], [x + 30, WY + 4], [x + 8, WY + WH - 8]], true, 2), '#c8d0e0', { a: 0.12, mode: 'screen', amp: 1, edge: 0, gran: 0 });   // 유리에 비친 실내
    }
    // 창 아래 벽과 좌석 등받이 (긴 의자), 좌석 칸막이 봉
    P.wash(R(60, WY + WH + 3, 300, 18), '#a8aeba', { a: 0.4, amp: 0.8, gran: 0.08 });
    const SB = WY + WH + 20;   // 등받이 윗선
    P.base(R(60, SB, 300, 54), '#4a5a84', 0.5); P.wash(R(60, SB, 300, 54), '#2e3a62', { a: 0.5, amp: 1, gran: 0.08 }); line([[60, SB], [358, SB]], { w: 1 });
    // 앉은 사람 여섯: 모두 고개를 숙여 폰을 본다. 옷 색만 다르고 자세는 같다. 폰은 파랗고 턱·가슴이 파랗게 물든다
    const people = [[96, '#3a3a48'], [140, '#6a5a52'], [184, '#2a3a5a'], [228, '#8a8a96'], [272, '#4a4a58'], [316, '#5a4a3a']];
    const phones = [];
    people.forEach(([px, coat], i) => {
      const py = SB + 52, hw = 20, hy = SB - 2;   // py 엉덩이 줄, hy 머리 중심
      // 몸통(허리 위, 어깨가 앞으로 말렸다)과 무릎
      const body = smooth([[px - hw, py], [px - hw - 2, SB + 22], [px - hw * 0.7, SB + 6], [px - 6, SB + 2], [px + 6, SB + 2], [px + hw * 0.7, SB + 6], [px + hw + 2, SB + 22], [px + hw, py]], true, 4);
      P.base(body, coat, 0.6); P.wash(body, '#1a1e30', { a: 0.4, amp: 0.8, gran: 0.05, grad: (t) => { const g = t.createLinearGradient(0, SB, 0, py); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#0e1020'); return g; } }); line(body, { w: 1, closed: true });
      const knee = smooth([[px - hw - 4, py + 10], [px - hw, py - 6], [px + hw, py - 6], [px + hw + 4, py + 10], [px + hw + 6, 240], [px - hw - 6, 240]], true, 3);
      P.base(knee, i % 2 ? '#2a2e40' : '#3a3444', 0.5); line(knee, { w: 0.9, closed: true, a: 0.8 });
      // 머리: 숙여서 정수리가 보인다. 머리카락이 얼굴 대부분을 덮고 턱만 보인다
      P.base(El(px, hy + 10, 12, 9, 16), '#f2c4a0', 0.4);   // 턱과 목
      P.wash(El(px, hy + 12, 12, 7, 14), '#9ac8ff', { a: 0.55, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });   // 폰 빛을 받은 턱
      const hair = smooth([[px - 15, hy + 4], [px - 15, hy - 8], [px - 8, hy - 15], [px + 8, hy - 15], [px + 15, hy - 8], [px + 15, hy + 4], [px + 10, hy + 7], [px - 10, hy + 7]], true, 3);
      const hc = ['#1e1a22', '#3a2a24', '#15121c', '#4a4040', '#1e1a22', '#2a1e1a'][i];
      P.base(hair, hc, 0.5); P.wash(hair, '#0a0810', { a: 0.3, amp: 0.5 }); line(hair, { w: 1, closed: true });
      if (i === 3) { P.base(El(px, hy - 12, 16, 6, 14), '#d8d0c0', 0.3); line(El(px, hy - 12, 16, 6, 14), { w: 0.8, closed: true, a: 0.7 }); }   // 한 사람은 흰 모자
      // 폰: 무릎 위에서 두 손으로. 화면은 파랗다
      const fx0 = px - 9, fy0 = SB + 24;
      P.base(R(fx0 - 1, fy0 - 1, 20, 14), '#10121e', 0.3); P.base(R(fx0, fy0, 18, 12), '#3f78e0', 0.2); P.wash(R(fx0, fy0, 18, 12), '#8ac0ff', { a: 0.5, mode: 'screen', amp: 0.4, edge: 0, gran: 0 });
      P.wash(El(px, fy0 + 2, 26, 22, 18), '#7ab0ff', { a: 0.3, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });   // 가슴·손에 번진 파란 빛
      for (const s of [-1, 1]) { const hand = El(px + s * 11, fy0 + 9, 5, 4, 10); P.base(hand, '#f2c4a0', 0.3); P.wash(hand, '#9ac8ff', { a: 0.3, mode: 'screen', amp: 0.4, edge: 0, gran: 0 }); line(hand, { w: 0.7, closed: true, a: 0.7 }); }
      phones.push([fx0, fy0]);
    });
    for (const x of [118, 206, 294]) { P.base(R(x - 2, SB - 2, 4, 50), '#c8ccd4', 0.3); line(R(x - 2, SB - 2, 4, 50), { w: 0.7, closed: true, a: 0.7 }); }   // 칸막이 봉
    // 바닥
    P.wash(R(60, 236, 300, 6), '#2a2e3c', { a: 0.5, amp: 0.6 });
    // 천장: 손잡이 봉 (손잡이는 frame이 흔든다), 광고판 자리는 빈 흰 판
    line([[60, 22], [358, 22]], { c: '#8a8e9a', w: 3, gap: 0, a: 0.9 }); line([[60, 22], [358, 22]], { c: '#e8eaf0', w: 1, gap: 0, a: 0.7 });
    P.base(R(130, 4, 100, 12), '#e8e8e4', 0.3); line(R(130, 4, 100, 12), { w: 0.6, closed: true, a: 0.6 });
    // ── 주인공: 왼쪽 앞, 뒤에서 4분의 3. 오른손은 손잡이, 왼손의 폰을 내려다본다 ──
    const cx = 44;
    const back2 = smooth([[cx - 54, 244], [cx - 50, 150], [cx - 40, 112], [cx - 18, 96], [cx + 10, 94], [cx + 34, 108], [cx + 42, 140], [cx + 46, 244]], true, 5);
    P.base(back2, '#ee8430', 0.6); P.wash(back2, '#b85a1c', { a: 0.45, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(cx - 54, 0, cx + 46, 0); g.addColorStop(0, '#9a4a14'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, '#c86a2a'); return g; } }); line(back2, { w: 1.1, closed: true });
    line(smooth([[cx - 10, 100], [cx - 4, 160], [cx - 2, 244]], false, 5), { w: 0.8, a: 0.6 });   // 등솔기
    // 후드 (뒤로 넘긴 모자)
    const hood = smooth([[cx - 28, 110], [cx - 10, 98], [cx + 16, 98], [cx + 34, 112], [cx + 22, 120], [cx, 116], [cx - 20, 120]], true, 4);
    P.base(hood, '#d8701e', 0.5); P.wash(hood, '#9a4a14', { a: 0.4, amp: 0.6 }); line(hood, { w: 1, closed: true });
    // 손잡이를 잡은 오른팔: 위로 뻗어 화면 위로 나간다
    const arm = smooth([[cx + 22, 112], [cx + 30, 70], [cx + 36, 30], [cx + 50, 30], [cx + 46, 72], [cx + 40, 114]], true, 4);
    P.base(arm, '#ee8430', 0.6); P.wash(arm, '#b85a1c', { a: 0.4, amp: 0.8 }); line(arm, { w: 1, closed: true });
    const grip = El(cx + 43, 26, 7, 8, 12); P.base(grip, '#f2c4a0', 0.3); P.wash(grip, '#d89a78', { a: 0.3, amp: 0.4 }); line(grip, { w: 0.9, closed: true });
    // 머리: 짧은 검은 머리(뒤통수와 귀), 고개를 숙였다. 빨간 헤드폰
    const head = El(cx + 2, 76, 24, 26, 20);
    P.base(head, '#2a2230', 0.6); P.wash(head, '#15101c', { a: 0.4, amp: 0.8, grad: (t) => { const g = t.createLinearGradient(cx - 22, 0, cx + 26, 0); g.addColorStop(0, '#0a0810'); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; } }); line(head, { w: 1.1, closed: true });
    P.base(smooth([[cx + 18, 80], [cx + 26, 84], [cx + 28, 96], [cx + 20, 100], [cx + 14, 92]], true, 3), '#f2c4a0', 0.3); line(smooth([[cx + 18, 80], [cx + 26, 84], [cx + 28, 96], [cx + 20, 100], [cx + 14, 92]], true, 3), { w: 0.9, closed: true });   // 볼과 턱 끝
    P.wash(El(cx + 22, 94, 10, 8, 12), '#9ac8ff', { a: 0.45, mode: 'screen', amp: 0.5, edge: 0, gran: 0 });   // 폰 빛을 받은 턱
    const band = smooth([[cx - 20, 64], [cx - 10, 52], [cx + 4, 48], [cx + 18, 52], [cx + 26, 62]], false, 6);
    P.ink(band, { c: '#d8403c', w: 5, gap: 0, a: 1, wob: 0.3 }); P.ink(band, { c: INK, w: 0.6, a: 0.6 });
    for (const [dx, dy] of [[-22, 76], [26, 74]]) { const cup = El(cx + dx, dy, 8, 10, 16); P.base(cup, '#d8403c', 0.3); P.wash(cup, '#8a2a28', { a: 0.4, amp: 0.4 }); P.ink(cup, { w: 0.9, closed: true }); }
    // 왼손의 폰: 오른쪽 아래, 화면이 보인다. 파란 바탕에 떨어지는 선과 -8.7%
    const phx = cx + 44, phy = 150, phw = 40, phh = 60;
    P.wash(El(phx + phw / 2, phy + phh / 2, 56, 60, 20), '#7ab0ff', { a: 0.3, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    P.base(smooth([[phx, phy + 4], [phx + 4, phy], [phx + phw - 4, phy], [phx + phw, phy + 4], [phx + phw, phy + phh - 4], [phx + phw - 4, phy + phh], [phx + 4, phy + phh], [phx, phy + phh - 4]], true, 2), '#10121e', 0.4);
    P.base(R(phx + 3, phy + 3, phw - 6, phh - 6), '#14264a', 0.3);
    P.wash(R(phx + 3, phy + 3, phw - 6, phh - 6), '#2a52a0', { a: 0.5, mode: 'screen', amp: 0.3, edge: 0, gran: 0 });
    P.text('-8.7%', phx + phw / 2, phy + 17, NOTO(900, 9), '#62a2ff', { mode: 'source-over', a: 1, align: 'center' });
    line(smooth([[phx + 6, phy + 24], [phx + 12, phy + 28], [phx + 18, phy + 26], [phx + 24, phy + 38], [phx + 30, phy + 44], [phx + 34, phy + 52]], false, 4), { c: '#62a2ff', w: 1.4, gap: 0, a: 1 });
    for (let k = 0; k < 4; k++) line([[phx + 6, phy + 24 + k * 9], [phx + phw - 6, phy + 24 + k * 9]], { c: '#3a5a90', w: 0.5, gap: 0.2, a: 0.6 });
    // 폰을 쥔 왼손 (엄지는 화면 가장자리)
    const lh = smooth([[phx - 8, phy + 30], [phx - 2, phy + 20], [phx + 6, phy + 24], [phx + 8, phy + 60], [phx - 4, phy + 70], [phx - 12, phy + 56]], true, 4);
    P.base(lh, '#f2c4a0', 0.5); P.wash(lh, '#d89a78', { a: 0.3, amp: 0.6 }); P.wash(lh, '#9ac8ff', { a: 0.3, mode: 'screen', amp: 0.4, edge: 0, gran: 0 }); line(lh, { w: 1, closed: true });
    const thumb = smooth([[phx + 4, phy + 44], [phx + 10, phy + 36], [phx + 16, phy + 40], [phx + 12, phy + 52], [phx + 4, phy + 56]], true, 3);
    P.base(thumb, '#f2c4a0', 0.4); P.wash(thumb, '#9ac8ff', { a: 0.3, mode: 'screen', amp: 0.4, edge: 0, gran: 0 }); line(thumb, { w: 0.9, closed: true });
    // 주황 소매 (폰 쪽 팔)
    const sl = smooth([[cx + 46, 244], [cx + 44, 200], [phx - 6, phy + 56], [phx + 10, phy + 74], [cx + 70, 244]], true, 4);
    P.base(sl, '#ee8430', 0.6); P.wash(sl, '#b85a1c', { a: 0.4, amp: 0.8 }); line(sl, { w: 1, closed: true });
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 터널 불빛이 창을 스친다, 손잡이들이 같은 박자로 흔들린다, 앉은 사람들의 폰이 깜빡인다, 주인공 폰의 선이 더 내려간다
      fg.save(); fg.beginPath(); for (const [x, w] of [[96, 78], [184, 78], [272, 78]]) fg.rect(x, WY, w, WH); fg.clip();
      for (let i = 0; i < 4; i++) { const u = ((t * 0.55 + i * 0.25) % 1), x = 380 - u * 320; fg.globalAlpha = 0.5; fg.fillStyle = '#e8ecb0'; fg.fillRect(x, WY + 10, 18, 3); fg.globalAlpha = 0.14; fg.fillRect(x - 30, WY + 8, 78, 7); }
      fg.globalAlpha = 1; fg.restore();
      const sw = Math.sin(t * 1.7) * 3;
      for (const x of [150, 206, 262, 318]) { fg.strokeStyle = '#d8dade'; fg.lineWidth = 1.6; fg.beginPath(); fg.moveTo(x, 24); fg.lineTo(x + sw, 48); fg.stroke(); fg.strokeStyle = '#2a2e3c'; fg.lineWidth = 2.2; fg.beginPath(); fg.ellipse(x + sw, 54, 6, 7, 0, 0, 7); fg.stroke(); }
      // 주인공이 잡은 손잡이 끈 (손 위로)
      fg.strokeStyle = '#d8dade'; fg.lineWidth = 1.8; fg.beginPath(); fg.moveTo(cx + 43 + sw * 0.4, 0); fg.lineTo(cx + 43 + sw * 0.2, 20); fg.stroke();
      phones.forEach(([x, y], i) => { const b = 0.5 + 0.5 * Math.sin(t * (1.3 + i * 0.37) + i); fg.globalAlpha = 0.12 + 0.2 * b; fg.fillStyle = '#9ac8ff'; fg.fillRect(x, y, 18, 12); });
      fg.globalAlpha = 1;
      const k = (t % 6) / 6; fg.strokeStyle = '#62a2ff'; fg.lineWidth = 1.4; fg.beginPath(); fg.moveTo(phx + 34, phy + 52); fg.lineTo(phx + 34 + Math.min(1, k * 3) * -0, phy + 52 + k * 4); fg.stroke();
      if ((t % 6) > 5.5) { fg.globalAlpha = 0.4; fg.fillStyle = '#62a2ff'; fg.fillRect(phx + 3, phy + 3, phw - 6, phh - 6); fg.globalAlpha = 1; }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.quietSubway = { w: 358, h: 240, setup: quietSubway };
})(typeof globalThis !== 'undefined' ? globalThis : this);
