// 이벤트 한 컷: 남미 소금 호수 리튬 광산 지분 인수설 (전용 그림, lithium-stake). 수채화 펜 담채판, 358×240.
//   saltLakePhoto: 현지 신문에 실린 사진. 눈부신 소금밭과 새파란 하늘, 먼 갈색 산맥과 옥빛 염수 웅덩이 앞에 같은 남색 바람막이를 입은 일곱 사람이 단체 사진을 찍는다.
//   손가락 V, 셀카봉, 아이스박스, 점프하는 사람 — 광산 답사인지 직원 워크숍인지 이 사진만으로는 모른다(소문과 해명 두 단계에 다 쓴다).
//   신문 종이가 틀이 된다: 위에 흐린 띠로 된 제목(회사 이름 없음), 아래에 흐린 설명 줄.
// 읽혀야 하는 것: ① 끝없이 하얀 소금밭과 파란 하늘 ② 남색 바람막이로 줄 선 단체 사진 ③ 이것이 신문 사진이라는 것(종이 테두리와 흐린 글 띠).
// 구도 (ART_RULES.md "큰 사건"): 주인공은 소금밭 풍경(화면 3분의 2), 사람은 작게 여럿, 자세로 읽힌다. 가장 밝은 곳은 소금밭.
// 그림 속 글자: 없음(제목·설명은 흐린 띠). 2026-11-15 규칙.
(function (root) {
  'use strict';
  const { Painter, smooth } = root.WC;
  const R = Painter.rect, El = Painter.ellipse;
  const INK = '#2a3040';

  function saltLakePhoto(canvases, dpr) {
    const W = 358, H = 240, seed = 611;
    const back = new Painter(canvases.back, W, H, dpr, seed);
    back.ctx.fillStyle = back.paperColor; back.ctx.fillRect(0, 0, W, H);
    const P = new Painter(canvases.front, W, H, dpr, seed + 1);
    const line = (pts, o) => P.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    const fg = canvases.fx.getContext('2d'), cg = canvases.clouds.getContext('2d');
    canvases.clouds.width = canvases.fx.width = Math.round(W * dpr); canvases.clouds.height = canvases.fx.height = Math.round(H * dpr);
    cg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.WC.paperTexture(canvases.paper, W, H, dpr, seed + 2);
    // ── 신문 종이: 살짝 누런 종이, 가장자리는 칠하지 않은 종이로 남긴다. 위에 제목 띠, 아래에 설명 줄 ──
    const paper = smooth([[10, 8], [180, 6], [348, 9], [350, 120], [347, 232], [180, 235], [12, 233], [8, 120]], true, 3);
    P.wash(paper, '#e8dfc6', { a: 0.55, amp: 2, gran: 0.1, blooms: 0, edge: 0.4 });
    line([[12, 10], [346, 11]], { c: '#8a8070', w: 0.6, a: 0.5, gap: 0 });
    // 제목: 흐린 띠 둘 (회사 이름 자리를 비운다)
    P.base(R(24, 16, 196, 9), '#5a5a62', 1); P.base(R(228, 17, 98, 7), '#8a8a90', 1);
    for (let k = 0; k < 3; k++) P.base(R(24 + k * 110, 30, 92, 2.4), '#9a968c', 0.5);
    // 아래 설명 줄 (흐린 띠)과 사진 설명 자리
    P.base(R(24, 220, 150, 2.6), '#8a867c', 0.5); P.base(R(180, 220, 60, 2.6), '#aaa69c', 0.5);
    // ── 사진: 안쪽 틀 ──
    const PX0 = 22, PY0 = 38, PW = 314, PH = 176, PX1 = PX0 + PW, PY1 = PY0 + PH;
    const photo = R(PX0, PY0, PW, PH);
    const HZ = PY0 + 74;   // 지평선
    // 하늘: 위는 짙은 파랑, 지평선은 거의 흰빛 (고원의 하늘)
    P.base(photo, '#f4f6f8', 2);
    P.wash(R(PX0, PY0, PW, HZ - PY0 + 4), null, { a: 0.95, amp: 1.5, gran: 0.06, edge: 0.1, grad: (t) => { const g = t.createLinearGradient(0, PY0, 0, HZ); g.addColorStop(0, '#1e4fa8'); g.addColorStop(0.5, '#4a8ad8'); g.addColorStop(0.85, '#a8d0f0'); g.addColorStop(1, '#e4f0fa'); return g; } });
    // 얇은 구름 몇 줄
    for (const [x, y, w] of [[60, PY0 + 22, 70], [190, PY0 + 14, 110], [250, PY0 + 34, 60], [110, PY0 + 44, 50]]) P.wash(El(x + PX0, y, w / 2, 3.5, 18), '#ffffff', { a: 0.5, mode: 'screen', amp: 2, edge: 0, gran: 0 });
    // 먼 산맥: 갈색·보라, 꼭대기에 흰 눈
    const mtn = [[PX0 + 1, HZ + 2], [PX0 + 1, HZ - 12]];
    for (let x = 8; x <= PW - 8; x += 14) mtn.push([PX0 + x, HZ - 6 - 10 * Math.abs(Math.sin(x * 0.045 + 1.2)) - 6 * Math.abs(Math.sin(x * 0.13 + 0.4)) - (x > 150 && x < 230 ? 10 : 0)]);
    mtn.push([PX1 - 1, HZ - 12], [PX1 - 1, HZ + 2], [PX0 + PW / 2, HZ + 2]);
    const mt = smooth(mtn, true, 1);
    P.base(mt, '#8e7a84', 0.5); P.wash(mt, '#6a5470', { a: 0.5, amp: 1, gran: 0.1, grad: (t) => { const g = t.createLinearGradient(0, HZ - 30, 0, HZ + 2); g.addColorStop(0, '#5a4a66'); g.addColorStop(1, '#a898a0'); return g; } });
    for (const [x, w] of [[PX0 + 70, 18], [PX0 + 190, 26], [PX0 + 266, 14]]) { const top = mtn.reduce((m, p) => (Math.abs(p[0] - x) < 10 && p[1] < m ? p[1] : m), HZ); P.base(smooth([[x - w / 2, top + 6], [x, top - 1], [x + w / 2, top + 5], [x + 2, top + 4]], true, 1), '#f6f4f8', 0.4); }
    // 소금밭: 눈부신 흰빛. 지평선 가까이는 하늘빛이 어리고, 앞은 조금 누렇다
    const salt = R(PX0, HZ, PW, PY1 - HZ);
    P.wash(salt, null, { a: 0.5, amp: 1.5, gran: 0.08, edge: 0.1, grad: (t) => { const g = t.createLinearGradient(0, HZ, 0, PY1); g.addColorStop(0, '#d8e6f0'); g.addColorStop(0.3, '#eef2f0'); g.addColorStop(1, '#e6e0cc'); return g; } });
    // 소금 껍질의 육각 무늬: 앞으로 올수록 크게, 펜 선으로
    const r = P.r.bind(P);
    for (let z = 1; z < 8; z *= 1.32) {
      const y = PY1 - 2 - 100 / z, s = 26 / z, rows = y - 100 / (z * 1.32);
      for (let x = PX0 - s + ((z * 7) % s); x < PX1 + s; x += s * 1.8) {
        const hex = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; hex.push([x + Math.cos(a) * s * (0.9 + r() * 0.2), y + Math.sin(a) * s * 0.32 * (0.9 + r() * 0.2)]); }
        if (y > HZ + 6) line(hex, { c: '#b8bcc4', w: Math.max(0.5, 1.2 / z + 0.3), a: 0.35 + 0.1 / z, closed: true, gap: 0.2, wob: 0.6 });
      }
    }
    // 염수 웅덩이 (옥빛, 하늘이 비친다): 가운데 왼쪽, 사람들 뒤
    const pool = smooth([[PX0 + 30, HZ + 30], [PX0 + 120, HZ + 22], [PX0 + 200, HZ + 26], [PX0 + 236, HZ + 36], [PX0 + 190, HZ + 46], [PX0 + 90, HZ + 48], [PX0 + 36, HZ + 42]], true, 4);
    P.base(pool, '#7fd0d4', 0.4); P.wash(pool, '#2aa0b8', { a: 0.5, amp: 1, gran: 0.06, grad: (t) => { const g = t.createLinearGradient(0, HZ + 22, 0, HZ + 48); g.addColorStop(0, '#9ae0e4'); g.addColorStop(1, '#1e8aa8'); return g; } });
    P.wash(smooth([[PX0 + 60, HZ + 30], [PX0 + 150, HZ + 27], [PX0 + 180, HZ + 33], [PX0 + 80, HZ + 36]], true, 3), '#ffffff', { a: 0.45, mode: 'screen', amp: 1, edge: 0, gran: 0 });
    line(pool, { c: '#8aa8b0', w: 0.6, a: 0.45, closed: true, gap: 0.3 });
    // 지프 한 대 (오른쪽 멀리): 흰 차체, 지붕 짐
    { const x = PX0 + 262, y = HZ + 40; P.base(smooth([[x - 16, y], [x - 15, y - 9], [x - 10, y - 15], [x + 8, y - 15], [x + 14, y - 9], [x + 16, y]], true, 2), '#f0ece4', 0.4); line(smooth([[x - 16, y], [x - 15, y - 9], [x - 10, y - 15], [x + 8, y - 15], [x + 14, y - 9], [x + 16, y]], true, 2), { w: 0.8, closed: true }); P.base(R(x - 11, y - 13, 18, 6), '#4a6a84', 0.3); P.base(R(x - 8, y - 19, 14, 4), '#c8a060', 0.3); line(R(x - 8, y - 19, 14, 4), { w: 0.6, closed: true }); for (const wx of [x - 9, x + 9]) { P.base(El(wx, y, 4, 3.4, 10), '#1e2028', 0.3); } }
    // ── 단체 사진: 일곱 사람, 같은 남색 바람막이. 앞줄 넷, 뒷줄 셋. 발밑에 짧은 그림자 (해가 높다) ──
    const JK = '#243c74', JK2 = '#3a5898', SKIN = '#e8b890', HAIR = '#2a2028';
    function person(x, y, h, o) {
      o = o || {};
      const bw = h * 0.3;
      P.wash(El(x, y + 1, h * 0.22, h * 0.05, 10), '#6a7080', { a: 0.4, amp: 0.5, edge: 0 });
      // 다리 (베이지 바지)
      P.base(smooth([[x - bw * 0.55, y - h * 0.42], [x + bw * 0.55, y - h * 0.42], [x + bw * 0.42, y], [x + bw * 0.08, y], [x, y - h * 0.2], [x - bw * 0.08, y], [x - bw * 0.42, y]], true, 1), o.pants || '#c8b48c', 0.3);
      // 바람막이 (남색, 앞섶에 밝은 지퍼 줄)
      const body = smooth([[x - bw * 0.62, y - h * 0.7], [x - bw * 0.3, y - h * 0.76], [x + bw * 0.3, y - h * 0.76], [x + bw * 0.62, y - h * 0.7], [x + bw * 0.6, y - h * 0.4], [x - bw * 0.6, y - h * 0.4]], true, 2);
      P.base(body, JK, 0.4); P.wash(body, JK2, { a: 0.35, amp: 0.5, gran: 0.05 }); line(body, { w: 0.7, closed: true, a: 0.8 });
      line([[x, y - h * 0.74], [x, y - h * 0.46]], { c: '#d8e0ea', w: 0.6, gap: 0, a: 0.6 });
      // 팔: 기본은 내림, V는 한 팔을 올림, 셀카봉은 앞으로 뻗음
      const arm = (ax, ay, bx, by) => line(smooth([[ax, ay], [bx, by]], false, 2), { c: JK, w: Math.max(1.6, h * 0.075), gap: 0, a: 0.95 });
      if (o.v) { arm(x + bw * 0.55, y - h * 0.68, x + bw * 0.9, y - h * 0.9); P.base(El(x + bw * 0.92, y - h * 0.93, h * 0.035, h * 0.035, 8), SKIN, 0.2); line([[x + bw * 0.88, y - h * 0.95], [x + bw * 0.86, y - h * 1.02]], { c: INK, w: 0.7, gap: 0 }); line([[x + bw * 0.96, y - h * 0.95], [x + bw * 1.0, y - h * 1.02]], { c: INK, w: 0.7, gap: 0 }); }
      else arm(x + bw * 0.55, y - h * 0.68, x + bw * 0.7, y - h * 0.44);
      if (o.stick) { arm(x - bw * 0.55, y - h * 0.68, x - bw * 1.1, y - h * 0.82); line([[x - bw * 1.1, y - h * 0.82], [x - bw * 1.9, y - h * 1.12]], { c: '#303038', w: 0.9, gap: 0 }); P.base(R(x - bw * 2.05, y - h * 1.2, h * 0.07, h * 0.12), '#202028', 0.2); }
      else arm(x - bw * 0.55, y - h * 0.68, x - bw * 0.7, y - h * 0.44);
      // 머리: 얼굴은 점 둘, 모자나 머리카락
      const hy = y - h * 0.86;
      P.base(El(x, hy, h * 0.085, h * 0.095, 12), SKIN, 0.3);
      if (o.cap) { P.base(smooth([[x - h * 0.1, hy - h * 0.02], [x - h * 0.08, hy - h * 0.1], [x + h * 0.08, hy - h * 0.1], [x + h * 0.1, hy - h * 0.02], [x + h * 0.16, hy], [x - h * 0.1, hy]], true, 1), o.cap, 0.3); }
      else P.base(smooth([[x - h * 0.09, hy - h * 0.03], [x - h * 0.06, hy - h * 0.11], [x + h * 0.06, hy - h * 0.11], [x + h * 0.09, hy - h * 0.03], [x + h * 0.07, hy + (o.long ? h * 0.08 : 0)], [x - h * 0.07, hy + (o.long ? h * 0.08 : 0)]], true, 1), HAIR, 0.3);
      P.base(El(x - h * 0.03, hy + h * 0.01, 0.7, 0.7, 6), INK, 0.1); P.base(El(x + h * 0.03, hy + h * 0.01, 0.7, 0.7, 6), INK, 0.1);
      if (o.glasses) line([[x - h * 0.07, hy], [x + h * 0.07, hy]], { c: INK, w: 0.6, gap: 0 });
    }
    const GY = HZ + 86;
    // 뒷줄 셋 (조금 작다)
    person(PX0 + 118, GY - 10, 44, { cap: '#f0f0ea' }); person(PX0 + 150, GY - 11, 44, { glasses: true }); person(PX0 + 184, GY - 10, 44, { long: true, v: true });
    // 앞줄 넷: 셀카봉, V, 아이스박스 든 사람, 점프 (점프는 frame이 띄운다 — 바탕에는 그림자만)
    person(PX0 + 96, GY, 50, { stick: true, cap: '#d8342c' }); person(PX0 + 136, GY, 50, { v: true });
    person(PX0 + 172, GY, 50, { long: true, pants: '#8a9ab0' });
    { const x = PX0 + 172, y = GY; P.base(R(x + 6, y - 14, 16, 11), '#3a8ad0', 0.3); line(R(x + 6, y - 14, 16, 11), { w: 0.7, closed: true }); P.base(R(x + 6, y - 14, 16, 3), '#f0f4f8', 0.2); }   // 아이스박스
    P.wash(El(PX0 + 212, GY + 1, 9, 2.4, 10), '#6a7080', { a: 0.35, amp: 0.5, edge: 0 });   // 점프하는 사람의 그림자
    // 사진 틀 선과 모서리의 흰 테 (인화지)
    line(R(PX0 - 1, PY0 - 1, PW + 2, PH + 2), { c: '#6a6660', w: 1.2, closed: true, gap: 0, a: 0.8 });
    // 점프하는 사람은 매 장 그린다 (fx 겹에): 바탕과 같은 그리기
    const jumpP = new Painter(canvases.fx, W, H, dpr, seed + 3);
    const jumpLine = (pts, o) => jumpP.ink(pts, Object.assign({ c: INK, w: 0.9 }, o || {}));
    function jumper(y) {
      const x = PX0 + 212, h = 50, bw = h * 0.3;
      jumpP.base(smooth([[x - bw * 0.55, y - h * 0.42], [x + bw * 0.55, y - h * 0.42], [x + bw * 0.62, y - h * 0.1], [x + bw * 0.2, y - h * 0.06], [x, y - h * 0.24], [x - bw * 0.2, y - h * 0.04], [x - bw * 0.6, y - h * 0.12]], true, 1), '#c8b48c', 0.3);
      const body = smooth([[x - bw * 0.62, y - h * 0.7], [x - bw * 0.3, y - h * 0.76], [x + bw * 0.3, y - h * 0.76], [x + bw * 0.62, y - h * 0.7], [x + bw * 0.6, y - h * 0.4], [x - bw * 0.6, y - h * 0.4]], true, 2);
      jumpP.base(body, JK, 0.4); jumpLine(body, { w: 0.7, closed: true, a: 0.8 });
      for (const s of [-1, 1]) jumpLine(smooth([[x + s * bw * 0.55, y - h * 0.7], [x + s * bw * 1.0, y - h * 1.0]], false, 2), { c: JK, w: 3.6, gap: 0, a: 0.95 });
      const hy = y - h * 0.86;
      jumpP.base(El(x, hy, h * 0.085, h * 0.095, 12), SKIN, 0.3);
      jumpP.base(smooth([[x - h * 0.09, hy - h * 0.03], [x - h * 0.06, hy - h * 0.11], [x + h * 0.06, hy - h * 0.11], [x + h * 0.09, hy - h * 0.03], [x + h * 0.07, hy], [x - h * 0.07, hy]], true, 1), HAIR, 0.3);
      jumpP.base(El(x, hy + h * 0.03, 1.2, 1.6, 6), INK, 0.1);   // 벌린 입
    }
    return function frame(t) {
      fg.clearRect(0, 0, W, H);
      // 점프하는 사람 (1.6초에 한 번 뛴다), 염수 웅덩이의 반짝임, 지평선의 아지랑이, 멀리 지나는 새
      const u = (t % 1.6) / 1.6, jump = Math.max(0, Math.sin(u * Math.PI)) * 14;
      jumper(GY - jump);
      for (let i = 0; i < 9; i++) { const s = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9); if (s < 0.55) continue; fg.globalAlpha = (s - 0.55) * 1.6; fg.fillStyle = '#ffffff'; fg.fillRect(PX0 + 50 + i * 20 + Math.sin(i) * 6, HZ + 28 + (i % 3) * 5, 3, 1.2); }
      for (let i = 0; i < 4; i++) { const y = HZ + 4 + i * 3 + Math.sin(t * 2.3 + i) * 1.2; fg.globalAlpha = 0.16; fg.fillStyle = '#ffffff'; fg.fillRect(PX0 + 2, y, PW - 4, 1.4); }
      { const bx = PX0 + ((t * 9) % (PW + 30)) - 15, by = PY0 + 30 + Math.sin(t * 1.1) * 3, fl = Math.sin(t * 8) > 0 ? -2 : 1; fg.globalAlpha = 0.8; fg.strokeStyle = INK; fg.lineWidth = 0.8; fg.beginPath(); fg.moveTo(bx - 4, by + fl); fg.lineTo(bx, by); fg.lineTo(bx + 4, by + fl); fg.stroke(); }
      fg.globalAlpha = 1;
    };
  }

  root.WCScenes = root.WCScenes || {};
  root.WCScenes.saltLakePhoto = { w: 358, h: 240, setup: saltLakePhoto };
})(typeof globalThis !== 'undefined' ? globalThis : this);
