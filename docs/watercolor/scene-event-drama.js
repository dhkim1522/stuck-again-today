// 이벤트 한 컷: 국산 드라마 세계 1위 (전용 그림, ott-hit). 수채화 펜 담채판, 358×240.
//   dramaTop: 겨울밤 내 방. 모니터(틀 안의 틀)에 영상 앱의 세계 순위 화면: 어두운 세계 지도 위에 드라마 포스터(비 오는 노을, 한 우산 속 두 사람)와
//   커다란 금빛 "1위". 한반도의 점에서 빛의 고리가 퍼지고 대륙마다 분홍 하트가 톡톡 뜬다. 앞에는 뒤통수만 보이는 주인공(빨간 헤드폰, 주황 후드)이
//   귤을 까 들고 보고, 왼쪽 책상 위에는 고양이가 앉아 같이 본다. 오른쪽 귤 그릇과 껍질.
// 읽혀야 하는 것: ① 큰 "1위" ② 세계 지도와 퍼지는 하트 ③ 모니터 불빛을 등진 주인공과 고양이의 실루엣.
// 구도 (ART_RULES.md "틀 안의 틀", 2026-11-16 수채화 기준: 글자는 큰 낱말 하나, 영어 없음): 가장 밝은 곳은 모니터 하나. 포스터 속 제목은 흐린 띠.
// setup(canvases, dpr) → frame(t). canvases = { back, clouds, front, fx, paper }.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#1c1430';
  const NOTO = (w, s) => `${w} ${s}px "Noto Sans KR", sans-serif`;

  function dramaTop(canvases, dpr) {
    const W = 358, H = 240, seed = 271;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const fine = { amp: 0.7, seg: 4 };
    const fill = (pts, c, o) => { P.base(pts, null, 0.6); P.wash(pts, c, Object.assign({ a: 0.85 }, fine, o || {})); };
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const radial = (cx, cy, r0, r1, a, b) => (t) => { const g = t.createRadialGradient(cx, cy, r0, cx, cy, r1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

    // ── 방: 모니터에서 멀수록 짙은 남색. 가장자리는 칠하지 않은 종이 ──
    const blob = smooth([[8, 14], [92, 6], [200, 10], [300, 5], [351, 12], [354, 120], [350, 229], [220, 235], [100, 232], [10, 234], [4, 120]], true, 8);
    P.wash(blob, null, { a: 0.95, amp: 3, seg: 9, gran: 0.06, edge: 0.3, grad: radial(179, 100, 60, 300, '#3a3470', '#141236') });
    // 책상: 모니터 불빛이 닿은 앞쪽만 조금 따뜻하다
    fill([[6, 198], [352, 198], [354, 236], [4, 236]], '#4a3450', { a: 0.9 });
    P.wash([[90, 198], [270, 198], [300, 236], [60, 236]], '#8a6a72', { a: 0.35, mode: 'screen', amp: 1.5, edge: 0, gran: 0 });
    line([[6, 198], [352, 198]], { w: 0.8, a: 0.7 });

    // ── 모니터 ──
    const MX = 38, MY = 14, MW = 282, MH = 172;                                        // 테두리 바깥
    const SX = MX + 7, SY = MY + 7, SW = MW - 14, SH = MH - 20;                         // 화면
    fill(R(MX, MY, MW, MH), '#16122a', { a: 0.96 }); P.inkRect(MX, MY, MW, MH, { w: 1.4 });
    fill(R(MX + MW / 2 - 22, MY + MH, 44, 8), '#201a34', { a: 0.95 }); fill(R(MX + MW / 2 - 40, MY + MH + 8, 80, 5), '#2a2440', { a: 0.95 });
    line([[MX + MW / 2 - 40, MY + MH + 13], [MX + MW / 2 + 40, MY + MH + 13]], { w: 0.8 });
    // 화면 바탕: 영상 앱의 어두운 남색
    P.base(R(SX, SY, SW, SH), '#1c2250', 0.3);
    P.wash(R(SX, SY, SW, SH), null, { a: 0.6, amp: 0.6, edge: 0, gran: 0.05, mode: 'source-over', grad: radial(SX + 200, SY + 60, 10, 220, '#2e3a80', '#161c44') });
    // 세계 지도: 흐린 청회색 대륙 (대략의 모양이면 된다)
    const land = (pts) => { const s = smooth(pts, true, 5); P.base(s, '#34427c', 0.3); P.wash(s, '#4a5a9a', { a: 0.3, amp: 0.5, edge: 0.1, gran: 0.06, mode: 'source-over' }); P.ink(s, { c: '#7a8ad0', w: 0.6, closed: true, a: 0.55, gap: 0.08 }); };
    const ox = SX + 6, oy = SY + 4, k = SW / 262;
    const M = (x, y) => [ox + x * k, oy + y * k];
    land([M(18, 14), M(60, 8), M(92, 12), M(88, 30), M(70, 48), M(56, 62), M(44, 56), M(30, 42), M(16, 30)]);                    // 북미
    land([M(58, 70), M(76, 72), M(84, 88), M(74, 112), M(64, 126), M(58, 108), M(52, 88)]);                                        // 남미
    land([M(118, 14), M(146, 10), M(158, 18), M(150, 32), M(132, 36), M(118, 30)]);                                                // 유럽
    land([M(120, 40), M(150, 40), M(168, 58), M(160, 92), M(144, 112), M(130, 96), M(118, 66)]);                                   // 아프리카
    land([M(160, 10), M(200, 6), M(240, 10), M(256, 24), M(244, 44), M(224, 58), M(204, 66), M(186, 54), M(172, 40), M(158, 28)]);  // 아시아
    land([M(222, 96), M(246, 92), M(254, 108), M(238, 120), M(220, 112)]);                                                         // 호주
    // 한반도 자리의 금빛 점 (고리는 frame이 퍼뜨린다)
    const [KX, KY] = M(238, 36);
    P.base(El(KX, KY, 3, 3, 12), '#ffe08a', 0.2);
    // 아래 순위 줄: 흐린 2·3위 썸네일 (글자 없음)
    for (let i = 0; i < 4; i++) { const x = SX + 86 + i * 50, y = SY + SH - 22; P.base(R(x, y, 40, 16), '#2a3468', 0.3); P.wash(R(x, y, 40, 16), ['#6a4a7a', '#3a6a7a', '#7a6a3a', '#4a5a8a'][i], { a: 0.35, amp: 0.4, edge: 0.1, mode: 'source-over' }); }
    line([[SX + 80, SY + SH - 26], [SX + SW - 20, SY + SH - 26]], { c: '#3a4480', w: 0.7, a: 0.7 });

    // ── 1위 포스터: 비 오는 노을, 한 우산 속 두 사람 ──
    const PX0 = SX + 22, PY0 = SY + 16, PW = 76, PH = 104;
    P.base(R(PX0 - 3, PY0 - 3, PW + 6, PH + 6), '#f4eee4', 0.3);                                                       // 흰 테
    P.base(R(PX0, PY0, PW, PH), '#f2b48a', 0.2);
    P.wash(R(PX0, PY0, PW, PH), null, { a: 0.95, amp: 0.5, edge: 0.1, gran: 0.08, mode: 'source-over', grad: (t) => { const g = t.createLinearGradient(0, PY0, 0, PY0 + PH); g.addColorStop(0, '#5a3a7a'); g.addColorStop(0.45, '#e86a7a'); g.addColorStop(0.75, '#f8b06a'); g.addColorStop(1, '#6a4a5a'); return g; } });
    P.base(El(PX0 + 50, PY0 + 60, 11, 11, 16), '#ffe6a8', 0.3);                                                        // 해
    P.wash(El(PX0 + 50, PY0 + 60, 20, 20, 20), '#ffd890', { a: 0.4, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });
    fill([[PX0, PY0 + 84], [PX0 + PW, PY0 + 84], [PX0 + PW, PY0 + PH], [PX0, PY0 + PH]], '#3a2a48', { a: 0.9 });        // 젖은 길
    P.wash(R(PX0 + 20, PY0 + 86, 36, 14), '#f8c080', { a: 0.3, mode: 'screen', amp: 0.6, edge: 0, gran: 0 });
    // 두 사람의 실루엣과 빨간 우산
    const two = smooth([[PX0 + 24, PY0 + 90], [PX0 + 25, PY0 + 66], [PX0 + 30, PY0 + 60], [PX0 + 38, PY0 + 62], [PX0 + 42, PY0 + 58], [PX0 + 52, PY0 + 62], [PX0 + 54, PY0 + 90]], true, 4);
    P.base(two, '#241a30', 0.4);
    P.base(El(PX0 + 31, PY0 + 53, 5, 5.5, 12), '#241a30', 0.2); P.base(El(PX0 + 46, PY0 + 50, 5.5, 6, 12), '#241a30', 0.2);                 // 머리 둘
    P.ink(smooth([[PX0 + 27, PY0 + 56], [PX0 + 31, PY0 + 48], [PX0 + 36, PY0 + 52]], false, 4), { c: '#ffd0a0', w: 0.8, gap: 0.05, a: 0.8 }); P.ink(smooth([[PX0 + 41, PY0 + 54], [PX0 + 46, PY0 + 45], [PX0 + 51, PY0 + 50]], false, 4), { c: '#ffd0a0', w: 0.8, gap: 0.05, a: 0.8 });
    const umb = smooth([[PX0 + 16, PY0 + 46], [PX0 + 26, PY0 + 30], [PX0 + 40, PY0 + 24], [PX0 + 54, PY0 + 30], [PX0 + 62, PY0 + 46], [PX0 + 52, PY0 + 42], [PX0 + 40, PY0 + 46], [PX0 + 28, PY0 + 42]], true, 4);
    P.base(umb, '#d8343c', 0.4); P.wash(umb, '#8a1c28', { a: 0.4, amp: 0.4, edge: 0.3 }); P.ink(umb, { c: INK, w: 0.7, closed: true, a: 0.8 });
    line([[PX0 + 40, PY0 + 46], [PX0 + 40, PY0 + 70]], { w: 0.8 });
    P.inkRect(PX0, PY0, PW, PH, { c: INK, w: 0.9, a: 0.8 });
    // 제목 자리는 흐린 띠 (이름을 두지 않는다)
    P.base(R(PX0 + 10, PY0 + PH - 16, 56, 8), '#fbf4e8', 0.2); P.wash(R(PX0 + 10, PY0 + PH - 16, 56, 8), '#c8b0b8', { a: 0.5, amp: 0.3, edge: 0 });
    // 작은 금빛 왕관 (포스터 왼쪽 위 모서리)
    const crown = [[PX0 - 8, PY0 - 2], [PX0 - 8, PY0 - 14], [PX0 - 3, PY0 - 8], [PX0 + 2, PY0 - 16], [PX0 + 7, PY0 - 8], [PX0 + 12, PY0 - 14], [PX0 + 12, PY0 - 2]];
    P.base(crown, '#ffd34a', 0.3); P.ink(crown, { c: '#8a5a10', w: 0.8, closed: true });

    // ── 큰 "1위" ──
    const TX = SX + 190, TY = SY + 92;
    P.text('1위', TX + 2, TY + 2, NOTO(700, 58), '#4a2c08', { mode: 'source-over', a: 0.95, align: 'center' });
    P.text('1위', TX, TY, NOTO(700, 58), '#ffd34a', { mode: 'source-over', a: 1, align: 'center' });
    P.text('1위', TX - 1, TY - 1, NOTO(700, 58), '#fff2b0', { mode: 'source-over', a: 0.3, align: 'center' });

    // ── 모니터 불빛이 방으로 번진다 ──
    P.wash([[SX + 20, SY + SH], [SX + SW - 20, SY + SH], [SX + SW + 30, 236], [SX - 30, 236]], '#8a7ab0', { a: 0.22, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    // 대기 불
    P.base(El(MX + MW - 14, MY + MH - 5, 1.6, 1.6, 8), '#ff5a5a', 0.1);

    // ── 귤 그릇 (오른쪽 책상)과 껍질 ──
    fill(El(292, 212, 28, 10, 20), '#9ab8d8', { a: 0.8 }); line(El(292, 212, 28, 10, 20), { w: 0.8, closed: true });
    fill(El(292, 206, 26, 8, 20), '#6a8ab8', { a: 0.6 });
    [[278, 204], [294, 200], [306, 206], [288, 196]].forEach(([x, y]) => { P.base(El(x, y, 8, 7, 14), '#f6a030', 0.3); P.wash(El(x, y, 8, 7, 14), '#d87018', { a: 0.5, amp: 0.4, edge: 0.3 }); P.ink(El(x, y, 8, 7, 14), { c: '#8a4a10', w: 0.6, closed: true, a: 0.8 }); P.dab(x - 1, y - 1, 1.2, 1.2, '#4a6a30', 0.9); });
    const peel = smooth([[246, 216], [256, 210], [266, 216], [262, 226], [250, 226]], true, 4);
    P.base(peel, '#f6a030', 0.4); P.wash(peel, '#f8e0a0', { a: 0.5, amp: 0.4, edge: 0.2, mode: 'source-over' }); P.ink(peel, { c: '#8a4a10', w: 0.6, closed: true, a: 0.7 });

    // ── 고양이: 왼쪽 책상 위에 앉아 화면을 본다 (실루엣, 꼬리는 frame) ──
    const catB = smooth([[68, 200], [66, 176], [72, 158], [84, 150], [98, 154], [106, 168], [108, 200]], true, 5);
    P.base(catB, '#120c22', 0.6); P.wash(catB, '#0c0818', { a: 0.5, amp: 0.8 });
    const catH = smooth([[72, 146], [78, 128], [92, 124], [104, 130], [108, 146], [100, 154], [82, 154]], true, 4);
    P.base(catH, '#120c22', 0.5);
    P.base([[74, 138], [72, 120], [84, 128]], '#120c22', 0.3); P.base([[106, 138], [108, 120], [96, 128]], '#120c22', 0.3);
    P.ink(smooth([[74, 136], [73, 122], [83, 129]], false, 4), { c: '#c8a0d8', w: 1.1, gap: 0.04, a: 0.9 }); P.ink(smooth([[97, 129], [107, 121], [107, 136]], false, 4), { c: '#c8a0d8', w: 1.1, gap: 0.04, a: 0.9 });
    P.ink(smooth([[78, 128], [92, 124], [104, 130]], false, 4), { c: '#c8a0d8', w: 1, gap: 0.04, a: 0.8 });

    // ── 주인공: 뒤통수, 빨간 헤드폰, 주황 후드, 귤을 든 오른손 ──
    const shoulders = smooth([[88, 244], [96, 226], [116, 214], [146, 208], [176, 206], [206, 210], [230, 222], [240, 244]], true, 5);
    P.base(shoulders, '#ee8430', 0.6); P.wash(shoulders, '#c4601e', { a: 0.45, amp: 0.8, blooms: 1 });
    P.wash(smooth([[96, 226], [116, 214], [146, 208], [146, 244], [88, 244]], true, 4), '#93431c', { a: 0.45, amp: 0.8 });   // 등진 쪽 그늘
    P.ink(shoulders.slice(0, 40), { c: INK, w: 1 });
    // 후드 모자 (목 뒤에 접혀 있다)
    const hoodF = smooth([[128, 216], [140, 200], [166, 196], [192, 202], [204, 218], [186, 212], [166, 210], [146, 212]], true, 4);
    P.base(hoodF, '#d9722a', 0.4); P.ink(hoodF, { c: INK, w: 0.8, closed: true, a: 0.8 });
    // 목, 머리
    P.base(R(154, 190, 24, 16), '#e0b090', 0.3);
    const head = smooth([[134, 198], [130, 172], [138, 150], [158, 140], [180, 146], [194, 166], [192, 196], [176, 206], [150, 206]], true, 5);
    P.base(head, '#1c1424', 0.5); P.wash(head, '#120c1c', { a: 0.4, amp: 0.8 });
    // 화면 빛을 받은 머리 윤곽과 머리카락 결
    P.ink(smooth([[134, 190], [132, 168], [142, 150], [160, 141], [180, 147], [192, 166]], false, 5), { c: '#9a8ac8', w: 1.4, gap: 0.03, a: 0.9 });
    for (const l of [[[150, 150], [148, 176], [152, 196]], [[162, 144], [160, 170], [164, 198]], [[176, 150], [178, 178], [176, 200]]]) P.ink(smooth(l, false, 4), { c: '#3a2a48', w: 0.7, a: 0.7 });
    // 헤드폰: 머리 위 띠와 양쪽 귀마개
    P.ink(smooth([[126, 180], [130, 156], [144, 140], [164, 134], [184, 140], [196, 158], [198, 180]], false, 6), { c: '#c8303a', w: 4.2, gap: 0, a: 1, wob: 0.2 });
    P.ink(smooth([[126, 180], [130, 156], [144, 140], [164, 134], [184, 140], [196, 158], [198, 180]], false, 6), { c: '#ff8a90', w: 1.1, gap: 0.05, a: 0.8, wob: 0.2 });
    for (const [x, y] of [[126, 184], [198, 184]]) { P.base(El(x, y, 9, 12, 14), '#c8303a', 0.3); P.wash(El(x, y, 9, 12, 14), '#7a1c24', { a: 0.5, amp: 0.4, edge: 0.3 }); P.ink(El(x, y, 9, 12, 14), { c: INK, w: 0.9, closed: true }); P.base(El(x, y, 4, 6, 10), '#2a1c30', 0.2); }
    // 까다 만 귤 (오른쪽 어깨 옆 책상 위)
    P.base(El(250, 206, 8, 7, 14), '#f6a030', 0.3); P.wash(El(250, 206, 8, 7, 14), '#d87018', { a: 0.45, amp: 0.4, edge: 0.3 }); P.ink(El(250, 206, 8, 7, 14), { c: '#8a4a10', w: 0.7, closed: true, a: 0.8 });
    P.ink(smooth([[255, 200], [262, 196], [266, 204]], false, 4), { c: '#f8d890', w: 2.4, gap: 0, a: 0.95 });
    /* 손 없음
    P.ink(smooth([[222, 226], [228, 206], [226, 190]], false, 4), { c: '#ee8430', w: 11, gap: 0, a: 1, wob: 0.2 });
    P.ink(smooth([[222, 226], [228, 206], [226, 190]], false, 4), { c: INK, w: 0.6, a: 0.5 });
    const hand = smooth([[216, 194], [222, 182], [234, 180], [240, 190], [236, 200], [222, 202]], true, 4);
    P.base(hand, '#e0b090', 0.3); P.wash(hand, '#bf8a6c', { a: 0.4, amp: 0.4, edge: 0.3 }); P.ink(hand, { c: INK, w: 0.8, closed: true });
    P.base(El(228, 178, 8, 7.5, 14), '#f6a030', 0.3); P.wash(El(228, 178, 8, 7.5, 14), '#d87018', { a: 0.45, amp: 0.4, edge: 0.3 }); P.ink(El(228, 178, 8, 7.5, 14), { c: '#8a4a10', w: 0.7, closed: true, a: 0.8 });
    */

    // ── 움직이는 것 ──
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr);
    canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // 하트가 뜨는 자리 (대륙마다)
    const HEARTS = [M(40, 26), M(70, 92), M(136, 20), M(142, 74), M(200, 30), M(238, 106), M(216, 50), M(28, 50), M(176, 46), M(60, 120)];
    const heart = (x, y, s, a) => {
      fg.save(); fg.translate(x, y); fg.scale(s, s); fg.globalAlpha = a; fg.fillStyle = '#ff6b9a';
      fg.beginPath(); fg.moveTo(0, 4); fg.bezierCurveTo(-6, -2, -5, -8, 0, -5); fg.bezierCurveTo(5, -8, 6, -2, 0, 4); fg.fill();
      fg.strokeStyle = '#fff0f4'; fg.lineWidth = 0.6; fg.stroke(); fg.restore();
    };
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      fg.save(); fg.beginPath(); fg.rect(SX, SY, SW, SH); fg.clip();
      // 한반도에서 퍼지는 고리 셋
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.28 + i / 3) % 1;
        fg.globalAlpha = (1 - u) * 0.6; fg.strokeStyle = '#ffe08a'; fg.lineWidth = 1.2;
        fg.beginPath(); fg.arc(KX, KY, 3 + u * 70, 0, 7); fg.stroke();
      }
      fg.globalAlpha = 0.9 + 0.1 * Math.sin(t * 6); fg.fillStyle = '#fff6c8'; fg.beginPath(); fg.arc(KX, KY, 2.2, 0, 7); fg.fill();
      // 대륙마다 하트가 톡 떠서 조금 올라가며 사라진다
      HEARTS.forEach(([x, y], i) => {
        const u = ((t * 0.45 + i * 0.173) % 1);
        if (u > 0.7) return;
        const v = u / 0.7, s = v < 0.15 ? 0.3 + v / 0.15 * 0.9 : 1.2 - v * 0.3;
        heart(x, y - v * 10, s, Math.min(1, (1 - v) * 1.6));
      });
      // 포스터의 빗줄기
      fg.globalAlpha = 0.5; fg.strokeStyle = '#fff4e0'; fg.lineWidth = 0.6;
      for (let i = 0; i < 14; i++) {
        const u = (t * 0.9 + i * 0.37) % 1, x = PX0 + 4 + ((i * 29) % (PW - 8)), y = PY0 + u * (PH - 20);
        fg.beginPath(); fg.moveTo(x, y); fg.lineTo(x - 1.5, y + 7); fg.stroke();
      }
      // "1위" 뒤의 금빛이 숨 쉰다
      const a = 0.12 + 0.1 * Math.sin(t * 2.2), g = fg.createRadialGradient(TX, TY - 22, 4, TX, TY - 22, 70);
      g.addColorStop(0, 'rgba(255,220,120,' + a + ')'); g.addColorStop(1, 'rgba(255,220,120,0)');
      fg.globalAlpha = 1; fg.fillStyle = g; fg.fillRect(TX - 80, TY - 100, 160, 160);
      fg.restore();
      // 고양이 꼬리: 느리게 흔든다
      const sw = Math.sin(t * 1.1) * 10;
      fg.globalAlpha = 1; fg.strokeStyle = '#120c22'; fg.lineWidth = 5; fg.lineCap = 'round';
      fg.beginPath(); fg.moveTo(104, 196); fg.quadraticCurveTo(124 + sw, 190, 122 + sw * 1.4, 166 + Math.abs(sw) * 0.4); fg.stroke();
      fg.strokeStyle = '#9a8ac8'; fg.lineWidth = 1; fg.beginPath(); fg.moveTo(106, 192); fg.quadraticCurveTo(124 + sw, 186, 121 + sw * 1.4, 166 + Math.abs(sw) * 0.4); fg.stroke();
      // 모니터 대기 불
      if (Math.floor(t * 1.5) & 1) { fg.fillStyle = '#ff5a5a'; fg.beginPath(); fg.arc(MX + MW - 14, MY + MH - 5, 1.6, 0, 7); fg.fill(); }
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.dramaTop = { w: 358, h: 240, setup: dramaTop };
})(typeof globalThis !== 'undefined' ? globalThis : this);
