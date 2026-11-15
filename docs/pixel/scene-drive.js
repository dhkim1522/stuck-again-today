// 장면: 차 안 출퇴근 (V2-6 갈림길 "차를 살까?"를 고른 사람). 운전석 1인칭 컷. 195×422 도트, 화면에서는 2배.
//   아침(morningSubwayCar 등): 강을 건너는 다리 위, 꽉 막힌 출근길. 왼쪽 철교로 달빛선 전철이 지나간다(지하철 장면과 같은 강).
//   저녁(nightClearCar 등): 빨간불 앞에 선 퇴근길 큰길. 앞은 끝없는 브레이크등, 왼쪽은 마주 오는 전조등, 오른쪽은 버스.
//   날씨: 비(와이퍼와 유리의 빗방울), 눈(흐린 하늘, 내리는 눈, 와이퍼). 겨울: 소매가 흰 패딩, 앞차의 배기 김.
//   물린 날(…Bad): 폰이 파랗고, 오른손이 핸들을 놓고 폰을 콕콕 누른다(새로고침해도 파랗다).
// 읽혀야 하는 것: ① 대시보드 거치대의 폰(내비 대신 증권 앱), ② 앞차 브레이크등과 빨간불(막혀서 서 있다). 손과 핸들은 거든다.
// 구도 (ART_RULES.md "구도"): 1인칭 컷이라 덜어 낸다. 운전대·대시보드·거치대 폰·룸미러·헤드폰이 전부.
//   화면 위 왼쪽(시계)과 위 오른쪽(배속·시험 버튼), 아래 364칸 밑(폰 시트)은 게임 HUD가 덮으므로 중요한 것을 두지 않는다.
// 조명은 쓰지 않는다: 그 자리의 빛에 맞춰 색을 직접 고른다. 밖 → 유리(비·눈·와이퍼) → 차 안 순서로 그린다.
// 이름 규칙 (개발자, handoff/engine.md): 출퇴근 장면 이름 뒤에 Car를 붙이면 차를 산 사람에게 저절로 나온다.
// draw(S, t, o): 폰 화면 값은 게임이 넘겨 주면 쓰고(특별 장면과 같은 칸: o.name 종목 이름 38칸 안, o.price 숫자만 '62850', o.change '+2.4%'),
//   없으면 예시(별빛엔터 +2.4% 62850원 / 물린 날 -6.8% 41200원)를 그린다. 색과 차트 방향은 o.change의 부호를 따른다(없으면 물린 날 여부).
// 겨울(winter, 눈 오는 날 포함): 소매가 흰 패딩, 앞차·택시의 배기 김, 유리 네 귀퉁이의 성에. 맑은 겨울 아침은 하늘이 더 희고 차갑고, 먼 산과 강 건너 지붕에 잔설, 강가에 살얼음.
// 가을(autumn, 2026-11-16, 특별일 ginkgo): 봄 벚나무 자리가 은행나무다. 아침은 강 건너 둑길의 노란 은행나무 줄, 저녁은 보도의 은행나무 넷(가로등 불빛에 아래쪽이 밝음)과
//   찻길 가장자리·보도에 쓸려 모인 은행잎. 앞유리 앞으로 은행잎이 좌우로 크게 팔랑이며 떨어지고(꽃잎보다 느리다) 보닛에 몇 장 앉는다. 비 오는 가을밤은 젖은 잎이 곧게 떨어지고 보닛에 들러붙는다.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng, vnoise } = PX;
  const W = 195, H = 422;
  const VX = 97, VY = 126;      // 소실점
  const DASH = 238;             // 대시보드 윗선. 이 위가 앞유리
  const clamp = K.clamp;

  // ───────── 손과 소매 (scene-special.js와 같은 방식) ─────────
  const OR = '#ee8430', OR_DK = '#c4601e', OR_LN = '#93431c';
  const SKIN_DAY = { b: '#f4c49c', hi: '#fbdcc0', dk: '#dfa27e', ln: '#b9785c', nail: '#fbe6d2' };
  const SKIN_NIGHT = { b: '#d4ac96', hi: '#e8c6ae', dk: '#ac8270', ln: '#75524c', nail: '#eed6ca' };
  const HOOD = { c: [OR, OR_DK, OR_LN], cuff: [OR_LN, OR_DK] };
  const HOOD_N = { c: ['#b8661f', '#8a4818', '#5e2c18'], cuff: ['#5e2c18', '#8a4818'] };
  const PUFF = { c: ['#d8d4d0', '#a6a2b6', '#7a7790'], hi: '#f2efe8', cuff: ['#1f5a44', '#2f7a5c'], rib: '#58a880', quilt: true };
  const PUFF_N = { c: ['#9a97a8', '#6e6c82', '#4a485e'], hi: '#b8b5c4', cuff: ['#173c30', '#215a44'], rib: '#3a7a60', quilt: true };
  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  function finger(S, x0, y0, x1, y1, r, nail, P) {
    capsule(S, x0, y0, x1, y1, r + 1, P.ln); capsule(S, x0, y0, x1, y1, r, P.b);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, up = dx > 0 ? -1 : 1, nx = -dy / len * up, ny = dx / len * up; // 빛 받는 줄은 늘 위쪽
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), P.hi);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, P.dk); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, P.nail); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }
  function sleeve(S, x0, y0, x1, y1, r, w) {
    const c = w.c;
    capsule(S, x0, y0 + 1, x1, y1 + 1, r + 1.5, c[2]); capsule(S, x0, y0, x1, y1, r, c[0]);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    if (w.quilt) {
      for (let d = 7; d < len - 2; d += 13) {
        const mx = x0 + ux * d, my = y0 + uy * d;
        for (let s = -r + 1; s <= r - 1; s++) { const bulge = (1 - (s / r) * (s / r)) * 3, px = mx + nx * s - ux * bulge, py = my + ny * s - uy * bulge; S.px(Math.round(px), Math.round(py), c[1]); S.px(Math.round(px + ux * 1.5), Math.round(py + uy * 1.5), w.hi); }
      }
      capsule(S, x0 + nx * r * 0.62, y0 + ny * r * 0.62, x1 + nx * r * 0.62, y1 + ny * r * 0.62, 1.3, w.hi);
    } else {
      capsule(S, x0 - nx * r * 0.55, y0 - ny * r * 0.55, x1 - nx * r * 0.55, y1 - ny * r * 0.55, 1.6, c[1]);   // 등진 쪽 그늘
      for (let d = 10; d < len - 4; d += 16) { const mx = x0 + ux * d, my = y0 + uy * d; S.line(mx - nx * (r - 3), my - ny * (r - 3), mx + nx * (r - 6) + ux * 3, my + ny * (r - 6) + uy * 3, c[1]); }
    }
  }
  function cuff(S, x, y, r, w, ax, ay) {   // (ax, ay) 팔 방향 단위 벡터
    capsule(S, x, y, x + ax * 7, y + ay * 7, r, w.cuff[0]); capsule(S, x - ax * 1, y - ay * 1, x + ax * 6, y + ay * 6, r - 1.5, w.cuff[1]);
    if (w.rib) { const nx = -ay, ny = ax; for (let k = -3; k <= 3; k++) { const o = k * 4.5; S.line(x + nx * o - ax * 2, y + ny * o - ay * 2, x + nx * o * 0.7 + ax * 6, y + ny * o * 0.7 + ay * 6, w.rib); } }
  }

  // ───────── 차 뒷모습 (앞차·버스·택시) ─────────
  // 몸통 상자 (x, y, w, h)에 뒷유리·후미등·번호판·범퍼·바퀴. w가 작으면 세부를 뺀다.
  function carRear(S, x, y, w, h, c, o) {
    o = o || {};
    const night = o.night, k = w / 76;
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    S.A = 0.35; S.rect(x + 2, y + h, w - 4, Math.max(1, 3 * k), '#08081a'); S.A = 1;          // 땅 그림자
    S.rect(x, y + h - Math.round(8 * k), w, Math.round(8 * k), c.dark);                        // 바퀴 뒤 어둠
    S.box(x, y, w, h - Math.round(5 * k), c.body);
    S.hline(x + 2, y, w - 4, c.hi); S.vline(x, y + 1, h - Math.round(8 * k), c.hi);          // 지붕 선과 밝은 모서리
    if (w >= 20) {
      const gw = w - Math.round(14 * k), gx = x + Math.round(7 * k), gy = y + Math.round(3 * k), gh = Math.round(h * 0.36);
      S.rect(gx, gy, gw, gh, night ? '#141a34' : '#58668a');                                   // 뒷유리
      if (!night) { S.A = 0.5; S.rect(gx + 1, gy + 1, gw - 2, Math.round(gh * 0.3), '#9ab0d0'); S.A = 1; }
      if (w >= 40) { // 유리 안: 왼쪽에 운전자 머리, 오른쪽은 빈 머리 받침
        S.ellipse(gx + gw * 0.3, gy + gh - 2, 4 * k, 5 * k, night ? '#0a0e22' : '#2a2a40'); S.rect(gx + gw * 0.3 - 2 * k, gy + gh - 4 * k, 4 * k, 4 * k, night ? '#0a0e22' : '#2a2a40');
        S.rect(Math.round(gx + gw * 0.62), Math.round(gy + gh - 5 * k), Math.round(7 * k), Math.round(4 * k), night ? '#1a2040' : '#48547a');
        if (night) { S.A = 0.3; S.rect(gx + 2, gy + 2, gw - 4, 2, '#3a4a80'); S.A = 1; }
      }
      // 후미등: 양 끝의 가로 막대. 브레이크를 밟으면 더 밝고 번진다
      const ly = y + Math.round(h * 0.52), lw = Math.round(w * 0.22), lh = Math.max(2, Math.round(h * 0.11));
      const br = o.brake == null ? 1 : o.brake, red = br > 0.5 ? '#ff4a40' : '#c02828', redHi = br > 0.5 ? '#ffb0a0' : '#e05050';
      for (const lx of [x + 2, x + w - 2 - lw]) {
        if (night || br > 0.5) { S.A = night ? 0.22 : 0.12; S.rect(lx - 4, ly - 3, lw + 8, lh + 6, '#ff4a40'); S.A = 1; }
        S.rect(lx, ly, lw, lh, red); S.hline(lx + 1, ly, lw - 2, redHi);
        if (o.signal && ((o.signal === 'L') === (lx === x + 2))) { const on = Math.floor(o.t * 2.4) & 1; S.rect(lx + (lx === x + 2 ? 0 : lw - Math.round(lw * 0.4)), ly, Math.round(lw * 0.4), lh, on ? '#ffb030' : '#7a4a18'); }
        if (w >= 40 && !night) S.rect(lx + Math.round(lw * 0.55), ly, Math.round(lw * 0.2), lh, '#f4f4f8'); // 후진등 자리
      }
      if (w >= 40) { // 번호판
        const pw = Math.round(30 * k), ph = Math.round(9 * k), px0 = x + ((w - pw) >> 1), py0 = ly + lh + Math.round(3 * k);
        S.rect(px0, py0, pw, ph, night ? '#c8c8c0' : '#f4f4ec'); S.frame(px0, py0, pw, ph, night ? '#8a8a86' : '#b8b8b0');
        if (k > 0.8) { S.digits(px0 + 3, py0 + 2, '12', '#1c1c2c'); K.text(S, px0 + 11, py0 + 1, '가', '#1c1c2c', 's'); S.digits(px0 + 18, py0 + 2, '34', '#1c1c2c'); }
      }
      // 범퍼와 바퀴
      S.rect(x + 1, y + h - Math.round(12 * k), w - 2, Math.round(5 * k), c.dark); S.hline(x + 1, y + h - Math.round(12 * k), w - 2, c.body);
      S.rect(x + Math.round(5 * k), y + h - Math.round(6 * k), Math.round(10 * k), Math.round(6 * k), '#101018');
      S.rect(x + w - Math.round(15 * k), y + h - Math.round(6 * k), Math.round(10 * k), Math.round(6 * k), '#101018');
      if (o.snowcap) { S.rect(x + 1, y - 2, w - 2, 3, '#eef0fa'); S.hline(x + 2, y - 3, w - 4, '#ffffff'); }
      if (o.exhaust) { // 배기 김 (겨울)
        for (let i = 0; i < 4; i++) { const u = (o.t * 0.5 + i / 4) % 1, ex = x + Math.round(10 * k) + Math.sin(u * 6 + i) * 3 * k, ey = y + h - u * 18 * k; S.A = 0.35 * (1 - u); S.disc(Math.round(ex), Math.round(ey), (1.5 + u * 3) * k, '#e8ecf6'); }
        S.A = 1;
      }
    } else {
      const ly = y + Math.round(h * 0.5);
      S.rect(x + 1, ly, Math.max(1, Math.round(w * 0.25)), 2, '#ff4a40'); S.rect(x + w - 1 - Math.max(1, Math.round(w * 0.25)), ly, Math.max(1, Math.round(w * 0.25)), 2, '#ff4a40');
    }
  }
  // 버스 뒷모습 (오른쪽 차로를 천천히 앞질러 간다)
  function busRear(S, x, y, w, h, night, t) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const k = w / 70;
    S.A = 0.35; S.rect(x + 2, y + h, w - 4, Math.max(1, 3 * k), '#08081a'); S.A = 1;
    S.box(x, y, w, h, night ? '#1e5a3a' : '#3a9a5c'); S.hline(x + 2, y, w - 4, night ? '#3a8a5a' : '#78c890'); S.vline(x, y + 1, h - 2, night ? '#3a8a5a' : '#78c890');
    if (w >= 14) {
      const gx = x + Math.round(5 * k), gy = y + Math.round(5 * k), gw = w - Math.round(10 * k), gh = Math.round(h * 0.42);
      S.rect(gx, gy, gw, gh, night ? '#f0c878' : '#6a7aa0');                               // 뒷유리 (밤에는 안이 환하다)
      if (w >= 30) { for (let i = 0; i < 3; i++) S.ellipse(gx + gw * (0.22 + i * 0.28), gy + gh - 3 * k, 3.5 * k, 4.5 * k, night ? '#5a4a30' : '#2a2a40'); }
      // 행선 전광판
      const dw = Math.round(w * 0.5), dx = x + ((w - dw) >> 1), dy = y + Math.round(2 * k);
      S.rect(dx, dy, dw, Math.max(2, Math.round(3 * k)), '#101018');
      if (w >= 30) { S.clip(dx + 1, dy, dw - 2, 3); const sx = dx + dw - Math.floor(t * 8) % (dw + 12); S.rect(sx, dy + 1, 10, 1, '#ff9a3c'); S.unclip(); }
      const ly = y + Math.round(h * 0.78), lw = Math.round(w * 0.14);
      for (const lx of [x + 2, x + w - 2 - lw]) { if (night) { S.A = 0.22; S.rect(lx - 3, ly - 3, lw + 6, 8, '#ff4a40'); S.A = 1; } S.rect(lx, ly, lw, 3, '#ff4a40'); S.hline(lx + 1, ly, lw - 2, '#ffb0a0'); }
      S.rect(x + 1, y + h - Math.round(5 * k), w - 2, Math.round(5 * k), '#141424');
      S.rect(x + Math.round(6 * k), y + h - Math.round(4 * k), Math.round(9 * k), Math.round(4 * k), '#08080f'); S.rect(x + w - Math.round(15 * k), y + h - Math.round(4 * k), Math.round(9 * k), Math.round(4 * k), '#08080f');
      if (w >= 44) { S.A = 0.5; S.rect(x + 1, y + h - Math.round(8 * k), w - 2, 1, '#d8d8e0'); S.A = 1; }
    }
  }

  // ───────── 밖: 아침, 강을 건너는 다리 ─────────
  const SKY_M = [[0, '#3f82d2'], [0.45, '#8cbcea'], [0.8, '#f4d6bc'], [1, '#fdeccb']];
  const SKY_MS = [[0, '#7a86a8'], [0.5, '#a8b0c6'], [1, '#c8ccd6']];         // 눈 오는 아침: 흐림
  const SKY_MR = [[0, '#5a647e'], [0.5, '#8890a6'], [1, '#aeb2be']];         // 장마 아침 (2026-11-16): 더 어둡게 흐리고, 낮은 잿빛 구름
  const GREY = ['#a4aab8', '#9096a8', '#7e8498', '#6e748a', '#646a84', '#5c627c'];
  const SKY_MW = [[0, '#4878c0'], [0.42, '#9cc0e4'], [0.78, '#e6dcd8'], [1, '#f8eee2']];   // 맑은 겨울 아침: 더 희고 차갑다, 지평선은 분홍빛 회색
  const WARM = ['#fffaf0', '#fdeedc', '#f6d6c4', '#e0bcc4', '#c0a8c8', '#a498c6'];
  const COLD = ['#ffffff', '#f4f6fa', '#e0e6f0', '#c4cce0', '#a8b0cc', '#949cc0'];
  const SUN = [34, 72];
  // 소실점을 향한 길 위의 점: z = 거리 (1이 바로 앞), u = 옆으로 벗어난 정도 (차로 폭 단위)
  const gy = (z) => VY + 112 / z;
  const gx = (z, u) => VX + (u * 68) / z;
  // 봄 (2026-11-15): 아침은 강 건너 둑길의 벚나무 줄, 저녁은 보도의 벚나무(가로등 불빛에 아래쪽이 밝은 밤벚꽃). 둘 다 꽃잎이 앞유리 앞으로 날리고 보닛에 몇 장 앉는다
  const BLOSSOM_FAR = ['#8a5878', '#b07090', '#cc8aa6', '#e2a6bc', '#f2c4d2', '#fbe0e8'];
  const BLOSSOM_NIGHT = ['#3e2440', '#5e3458', '#7e4a70', '#a0648a', '#bc82a2', '#d49eb6', '#e8bcca'];
  function cherryEvening(B) {
    const trees = [[1.7, -2.1, 71], [2.9, -2.0, 72], [2.3, 2.0, 73], [4.2, 2.0, 74]];
    for (const [z, u, seed] of trees) {
      const x = gx(z, u), y = gy(z), cy = y - 60 / z, r = 26 / z;
      B.rect(Math.round(x) - (z < 2 ? 1 : 0), Math.round(cy), z < 2 ? 3 : 2, Math.round(y - cy), '#1a1424'); B.line(x, cy + r * 0.4, x - r * 0.6, cy - r * 0.2, '#1a1424'); B.line(x, cy + r * 0.4, x + r * 0.5, cy - r * 0.3, '#1a1424');
      const ps = K.makePuffs(seed, [[x, cy, r, 0.9], [x - r * 0.6, cy + r * 0.3, r * 0.5], [x + r * 0.6, cy + r * 0.25, r * 0.5]], 0.2, Math.max(1.2, 1.3 / z * 2), Math.max(1.8, 3.4 / z * 2),
        (px, py, q) => 0.12 + Math.max(0, (py - (cy - r)) / (r * 2)) * 0.5 + (q > 0.8 ? 0.14 : 0) + vnoise(px / 7, py / 6, seed) * 0.2);
      for (const p of ps) K.drawPuff(B, p, BLOSSOM_NIGHT);
    }
  }
  function petals(S, t, night) {
    const c1 = night ? '#e8bcca' : '#fbe0e8', c2 = night ? '#bc82a2' : '#f2bccc';
    for (let i = 0; i < 14; i++) {
      const per = 4.5 + (i % 4) * 0.9, u = ((t + i * 1.7) % per) / per;
      const x = W + 10 - (i * 41) % 170 - u * 120 + Math.sin(u * 9 + i) * 6, y = -6 + (i % 5) * 14 + u * (DASH + 20) + Math.sin(u * 12 + i) * 3;
      const px = Math.round(x), py = Math.round(y); if (px < 0 || px >= W - 1 || py < 0 || py >= DASH) continue;
      const big = i % 3 === 0, c = u > 0.5 ? c1 : c2;
      S.px(px, py, c); if (big || ((i + Math.floor(u * 5)) & 1)) S.px(px + 1, py, c); if (big) S.px(px, py + 1, c2);
    }
  }
  // 가을 (2026-11-16): 은행나무. 색 띠는 걷는 가을 판(scene-night-rain.js, scene-morning-subway.js)과 같다
  const GINKGO_FAR = ['#9a8040', '#b89848', '#d0b050', '#e4c860', '#f0dc80', '#f8eca8'];
  const GINKGO_NIGHT = ['#3a2c1c', '#5a4424', '#7c5c2c', '#9e7a34', '#c09840', '#dcb650', '#f0d070'];
  const GINKGO_WET = ['#2e2414', '#48381c', '#645024', '#82682c', '#a08438', '#b89c48', '#ccb45c'];
  // 저녁 보도의 은행나무 넷 (벚나무와 같은 자리). 은행나무는 위로 길쭉한 꼴이라 덩이를 세로로 쌓고, 가로등·가게 불빛을 받아 아래쪽이 밝다
  function ginkgoEvening(B, wet) {
    const ramp = wet ? GINKGO_WET : GINKGO_NIGHT;
    const trees = [[1.7, -2.1, 81], [2.9, -2.0, 82], [2.3, 2.0, 83], [4.2, 2.0, 84]];
    for (const [z, u, seed] of trees) {
      const x = gx(z, u), y = gy(z), r = 24 / z, cy = y - 70 / z;
      B.rect(Math.round(x) - (z < 2 ? 1 : 0), Math.round(cy + r * 0.6), z < 2 ? 3 : 2, Math.round(y - cy - r * 0.6), '#1a1424');
      B.line(x, cy + r * 0.5, x - r * 0.45, cy - r * 0.5, '#1a1424'); B.line(x, cy + r * 0.5, x + r * 0.4, cy - r * 0.7, '#1a1424');
      const ps = K.makePuffs(seed, [[x, cy, r * 0.8, 1.25], [x, cy - r * 0.55, r * 0.5], [x - r * 0.45, cy + r * 0.35, r * 0.42], [x + r * 0.45, cy + r * 0.3, r * 0.42]], 0.32, Math.max(1.3, 1.5 / z * 2), Math.max(2, 3.4 / z * 2),
        (px, py, q) => 0.1 + Math.max(0, (py - (cy - r)) / (r * 2.2)) * 0.55 + (q > 0.8 ? 0.12 : 0) + vnoise(px / 7, py / 6, seed) * 0.2 - (wet ? 0.1 : 0));
      for (const p of ps) K.drawPuff(B, p, ramp);
    }
    // 쓸려 모인 은행잎: 찻길 가장자리(u ±1.45~1.6)와 가까운 보도(건물 앞까지). 멀수록 점 하나, 가까우면 부채꼴
    const lf = wet ? ['#a08438', '#7c6428'] : ['#e0b848', '#b08c30'];
    for (let i = 0; i < 150; i++) {
      const side = i & 1 ? 1 : -1, z = 0.65 + Math.pow(hash(i * 7 + 3), 1.6) * 8, onWalk = z < (side < 0 ? 1.22 : 1.45) && hash(i * 5 + 1) < 0.6;
      const u = side * (onWalk ? 1.62 + hash(i * 11 + 2) * 1.1 : 1.4 + hash(i * 11 + 2) * 0.22 + (hash(i * 3) < 0.3 ? -0.2 : 0));
      const x = Math.round(gx(z, u)), y = Math.round(gy(z) - (onWalk ? 2 : 0)) + (hash(i * 13) < 0.5 ? 1 : 0);
      if (x < 0 || x >= W || y >= DASH - 30) continue;
      const c = hash(i * 17 + 5) < 0.55 ? lf[0] : lf[1];
      B.px(x, y, c); if (z < 3) B.px(x + 1, y, c); if (z < 1.6) B.px(x, y + 1, lf[1]);
    }
  }
  // 앞유리 앞으로 지는 은행잎: 꽃잎보다 느리고 좌우로 크게 흔들린다(부채꼴 = 가로 두 칸 + 세로 한 칸). 비에는 곧게, 적게
  function leaves(S, t, night, wet) {
    const c1 = wet ? '#c8a838' : night ? '#f0d070' : '#f6d85a', c2 = wet ? '#967a1c' : night ? '#c09840' : '#d8a828';
    const n = wet ? 7 : 12;
    for (let i = 0; i < n; i++) {
      const per = (wet ? 4 : 6.5) + (i % 4) * 1.1, u = ((t + i * 2.3) % per) / per;
      const sway = wet ? 2 : 11 + (i % 3) * 3;
      const x = 10 + (i * 53) % 176 + Math.sin(u * 7 + i) * sway - u * (wet ? 6 : 14), y = -6 + (i % 4) * 10 + u * (DASH + 20) + (wet ? 0 : Math.cos(u * 14 + i) * 2);
      const px = Math.round(x), py = Math.round(y); if (px < 1 || px >= W - 1 || py < 0 || py >= DASH - 1) continue;
      const flat = !wet && (Math.floor(u * 7 + i) & 1);   // 뒤집히며 떨어져 어떤 때는 납작하게 보인다
      if (flat) { S.px(px - 1, py, c2); S.px(px, py, c1); S.px(px + 1, py, c2); }
      else { S.px(px, py, c1); S.px(px + 1, py, c1); S.px(px, py + 1, c2); }
    }
  }
  function viewMorning(B, snow, winter, spring, rain, autumn) {
    const dull = snow || rain;   // 해 없는 아침 (눈·장마)
    B.col.set(K.bandSky(W, H, rain ? SKY_MR : snow ? SKY_MS : winter ? SKY_MW : SKY_M, 16, VY - 8, 1.25));
    B.lit.fill(0); B.L = 0;
    if (!dull) { B.A = 0.2; B.disc(SUN[0], SUN[1], 32, winter ? '#fff8f0' : '#fff0c8'); B.A = 0.35; B.disc(SUN[0], SUN[1], 20, winter ? '#fffaf4' : '#fff4d0'); B.A = 1; B.disc(SUN[0], SUN[1], 10, winter ? '#fffefa' : '#fffbe8'); }
    const r = rng(5);
    // 구름: 겨울 아침은 얇고 흰 구름 둘뿐 (셋째 구름 자리는 비워 둔다)
    if (!snow) for (const [x, y, w, h, n, seed] of [[150, 70, 90, 34, 60, 41], [40, 88, 70, 22, 40, 42], [120, 100, 120, 18, 44, 43]]) { if (winter && seed === 43) continue; K.blitCloud(B, K.makeCloud(seed, w, winter ? Math.round(h * 0.7) : h, n, { puff: 0.1 }), x, y + (rain ? 10 : 0), rain ? GREY : winter ? COLD : WARM); }
    // 먼 산과 강 건너 도시 (해를 등져 가장자리만 밝다). 겨울에는 산마루에 잔설
    for (let x = 0; x < W; x++) { const a = VY - 20 - 10 * vnoise(x / 40, 1.5, 3) - 3 * vnoise(x / 11, 0.7, 4); for (let y = Math.round(a); y < VY - 6; y++) B.px(x, y, dull ? '#9aa2bc' : winter ? (y - a < 3 + 2 * vnoise(x / 6, 2, 9) ? '#f4f6fc' : y - a < 6 ? '#c8d2ea' : '#aebce0') : (y - a < 2 ? '#d2d6ee' : '#bcc6e8')); }
    for (let x = 0; x < W;) {
      const w = 4 + (r() * 9 | 0), h = 4 + (Math.pow(r(), 1.5) * 22 | 0), y = VY - 6 - h, body = dull ? '#8a92b0' : winter ? (r() < 0.4 ? '#8c9ed0' : '#9cacd8') : (r() < 0.4 ? '#8ea4dc' : '#a0b4e4');
      B.rect(x, y, w, h + 6, body); B.hline(x, y, w, dull ? '#b8bed0' : winter ? '#f8f8fc' : '#f8dcc0'); B.vline(x, y, h, dull ? '#a0a8c0' : winter ? '#dce4f4' : '#f0d0c0');
      if (winter && !snow && w >= 6) B.hline(x + 1, y + 1, w - 2, '#eef0f8');                             // 지붕에 남은 눈
      for (let yy = y + 2; yy < VY - 7; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (hash2(xx, yy) < 0.4) B.px(xx, yy, hash2(xx, yy) < (rain ? 0.14 : 0.05) ? '#fff4d0' : '#7c94d0');
      x += w + (r() < 0.3 ? 2 : 0);
    }
    // 강: 다리 양옆. 왼쪽은 해가 길게 비친다. 겨울 강은 더 차고 어둡고, 강가에 살얼음이 떠 있다
    B.rect(0, VY - 6, W, DASH - VY + 6, rain ? '#6a7684' : snow ? '#7a86a4' : winter ? '#6e98cc' : '#7cace0');
    for (let y = VY - 6; y < DASH; y++) for (let x = 0; x < W; x++) { const h1 = hash2(x * 3 + y, y * 7); if (h1 < 0.08) B.px(x, y, rain ? '#7c8896' : snow ? '#8e9ab8' : winter ? '#86aedc' : '#93c0ea'); else if (h1 > 0.97) B.px(x, y, rain ? '#5a6672' : snow ? '#6a7694' : winter ? '#5a84bc' : '#6a9ad4'); }
    if (winter && !snow) for (let y = VY - 6; y < VY + 26; y++) { const zz = 112 / Math.max(2, y - VY + 8), ice = vnoise(y / 3, 0.5, 13); for (let x = 0; x < W; x++) { if (Math.abs(x - VX) < 2.2 * 68 / zz) continue; const v = vnoise(x / (6 + zz * 1.2), y / 2.2, 14); if (v > 0.56 + 0.012 * (y - VY + 6) - ice * 0.06) B.px(x, y, v > 0.7 ? '#eef3fa' : '#c6d8ec'); } }
    if (!dull) for (let y = VY - 4; y < DASH; y++) { const half = 2 + (y - VY) * 0.35; for (let k = 0; k < 3; k++) { const h1 = hash(y * 31 + k * 7); if (h1 < 0.55) B.hline(Math.round(SUN[0] - half + h1 * half * 3), y, 1 + (k & 1), h1 < 0.2 ? '#fffbe8' : winter ? '#fdf3e4' : '#fbe6c0'); } }
    // 왼쪽 철교 (달빛선이 지나간다): 난간 너머, 조금 낮게. 교각이 강에 박혀 있다
    const RB = (z) => gy(z) - 4, RU = -2.6;
    for (let z = 1.1; z < 14; z *= 1.045) { const x = gx(z, RU), x2 = gx(z * 1.045, RU); B.line(x, RB(z) - 12 / z, x2, RB(z * 1.045) - 12 / z, '#4a5478'); B.line(x, RB(z), x2, RB(z * 1.045), '#3a4468'); }
    for (const z of [1.2, 1.55, 2.1, 3, 4.5, 7, 11]) { const x = Math.round(gx(z, RU)), y = Math.round(RB(z)), h = Math.round(40 / z); B.rect(x - Math.round(3 / z) - 1, y, Math.round(6 / z) + 2, h, '#6a7494'); B.vline(x - Math.round(3 / z) - 1, y, h, '#8a94b4'); B.rect(x - Math.round(5 / z) - 1, y - Math.round(14 / z), Math.round(10 / z) + 2, Math.round(14 / z), '#4a5478'); }
    // 다리 바닥 (아스팔트, 차로 셋)와 차선
    const RE = 1.7;   // 길 가장자리 (차로 폭 단위)
    B.poly([[gx(30, -RE), gy(30)], [gx(30, RE), gy(30)], [gx(0.6, RE), gy(0.6)], [gx(0.6, -RE), gy(0.6)]], dull ? '#5a5c72' : '#6c6e86');
    for (let y = VY + 4; y < DASH; y++) for (let x = 0; x < W; x++) { if (y < gy(30)) continue; const zz = 112 / (y - VY); if (Math.abs(x - VX) > RE * 68 / zz) continue; const h1 = hash2(x * 5 + 2, y * 3 + 1); if (h1 < 0.05) B.px(x, y, '#787a92'); else if (h1 > 0.96) B.px(x, y, '#5e607a'); }
    if (snow) { // 눈 오는 날의 길: 바퀴 자국만 검고 가장자리에 눈
      for (let y = VY + 4; y < DASH; y++) { const zz = 112 / (y - VY); for (const u of [-1.2, -0.8, -0.2, 0.2, 0.8, 1.2, -1.6, 1.6]) { const x = Math.round(VX + u * 68 / zz), w = Math.max(1, Math.round(6 / zz)); if (Math.abs(u) > 1.5) B.rect(x - w * 2, y, w * 4, 1, '#d8dce8'); else B.rect(x - w, y, w * 2, 1, '#44465c'); } }
    }
    for (const u of [-0.5, 0.5]) for (let z = 1; z < 20; z *= 1.28) { const x0 = gx(z, u), x1 = gx(z * 1.12, u); B.line(x0, gy(z), x1, gy(z * 1.12), dull ? '#c8ccd8' : '#e8e8f0'); if (z < 3) B.line(x0 + 1, gy(z), x1 + 1, gy(z * 1.12), dull ? '#c8ccd8' : '#e8e8f0'); }
    B.line(gx(0.6, -RE), gy(0.6), gx(30, -RE), gy(30), '#b8bcd0'); B.line(gx(0.6, RE), gy(0.6), gx(30, RE), gy(30), '#b8bcd0');
    // 난간: 기둥과 윗대
    for (const u of [-1.9, 1.9]) {
      for (let z = 0.9; z < 20; z *= 1.12) { const x = Math.round(gx(z, u)), y = Math.round(gy(z)), h = Math.round(22 / z); B.rect(x - 1, y - h, 2 + (z < 2 ? 1 : 0), h, '#b4b8cc'); B.vline(x - 1, y - h, h, '#e0e4f0'); }
      B.line(gx(0.9, u), gy(0.9) - 24, gx(20, u), gy(20) - 1, '#d8dcea'); B.line(gx(0.9, u), gy(0.9) - 23, gx(20, u), gy(20), '#8c90a8');
      B.line(gx(0.9, u), gy(0.9) - 12, gx(20, u), gy(20) - 0.5, '#a8acc0');
    }
    // 봄 (2026-11-15): 강 건너 둑길의 벚나무 줄 (출근길 전철 봄 판과 같은 둑길). 도시 발치에 분홍 띠로 흐른다
    // 가을 (2026-11-16): 같은 둑길이 노란 은행나무 줄. 은행나무는 조금 더 높다
    if (spring || autumn) for (let k = 0; k < 30; k++) { const cx = -4 + k * 6.8 + (hash(k * 7 + 1) * 3 | 0); if (Math.abs(cx - VX) < 20) continue; K.tuft(B, 400 + k, cx, VY - 8 - (autumn ? 1 : 0), 4 + (hash(k * 3 + 2) * 2 | 0), autumn ? 3.2 : 2.5, autumn ? GINKGO_FAR : BLOSSOM_FAR, autumn ? 8 : 7); }
    // 멀리 늘어선 차들 (소실점 근처의 빨간 점들)
    for (const [z, u] of [[9, -0.1], [11, 0.05], [14, -0.05], [18, 0.1], [8, 1.05], [12, 0.95], [10, -1.05], [16, -0.95]]) carRear(B, gx(z, u) - 36 / z, gy(z) - 62 / z, 72 / z, 62 / z, { body: dull ? '#a8aab8' : '#c8cad8', dark: '#4a4a60', hi: '#f0f0f4' }, { brake: 1 });
    // 겨울 아침: 멀리 선 차들의 배기 김이 한 덩이로 뿌옇게 깔린다
    if (winter && !snow) { B.A = 0.22; for (const [z, u] of [[8, 1.05], [10, -1.05], [9, -0.1]]) B.ellipse(gx(z, u), gy(z) + 1, 7, 2.5, '#e8eef8'); B.A = 1; }
    return B;
  }

  // ───────── 밖: 저녁, 빨간불 앞의 큰길 ─────────
  const SKY_E = [[0, '#121848'], [0.4, '#262a6e'], [0.68, '#5c4488'], [0.86, '#a85c88'], [1, '#e08a6e']];
  const SKY_ER = [[0, '#0c0f2e'], [0.5, '#1a1c48'], [1, '#2e2a60']];
  const SKY_ES = [[0, '#22244e'], [0.5, '#3a3664'], [1, '#6a5478']];
  function building(B, side, z0, z1, hgt, body, edge, winC, seed) {
    // side -1 왼쪽, 1 오른쪽. 보도 안쪽 선(u = 1.6)에서 바깥으로 세운 건물 정면
    const u = 1.6 * side, xa = gx(z0, u), xb = gx(z1, u), ya = gy(z0), yb = gy(z1);
    const ta = ya - hgt / z0, tb = yb - hgt / z1;
    B.poly([[xa, ta], [xb, tb], [xb, yb], [xa, ya]], body);
    B.line(xa, ta, xb, tb, edge);
    const r = rng(seed), lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    for (let x = Math.ceil(lo) + 2; x < hi - 1; x += Math.max(2, Math.round(5 / ((z0 + z1) / 2)))) {
      const f = (x - xa) / (xb - xa), top = ta + (tb - ta) * f, bot = ya + (yb - ya) * f, zz = z0 + (z1 - z0) * f, step = Math.max(2, Math.round(7 / zz)), ww = Math.max(1, Math.round(3 / zz));
      for (let y = top + step; y < bot - step * 1.5; y += step) { const q = r(); if (q < 0.55) B.rect(x, Math.round(y), ww, Math.max(1, Math.round(3 / zz)), q < 0.1 ? '#9ad0f0' : winC); }
    }
    return [lo, hi, Math.min(ta, tb), Math.max(ya, yb)];
  }
  function viewEvening(B, weather, spring, autumn) {
    const wet = weather === 'rain', snow = weather === 'snow';
    B.col.set(K.bandSky(W, H, wet ? SKY_ER : snow ? SKY_ES : SKY_E, 14, VY, 1));
    B.lit.fill(0); B.L = 0;
    const r = rng(9);
    if (!wet && !snow) { for (let i = 0; i < 30; i++) { const x = r() * W | 0, y = Math.pow(r(), 1.5) * 60 | 0; B.px(x, y, r() < 0.3 ? '#ffffff' : '#9aa0d8'); } }
    else { const cl = wet ? ['#36366c', '#2d2d60', '#262654', '#232150', '#2b2457', '#35295d'] : ['#5a4c7a', '#4c4270', '#423a68', '#3a3462', '#40366a', '#4a3c70']; for (const [x, y, w, h, n, seed] of [[60, 50, 120, 28, 44, 61], [160, 70, 110, 24, 40, 62]]) K.blitCloud(B, K.makeCloud(seed, w, h, n, { puff: 0.13 }), x, y, cl); }
    // 먼 빌딩 실루엣
    for (let x = 0; x < W;) { const w = 5 + (r() * 10 | 0), h = 10 + (Math.pow(r(), 1.4) * 44 | 0); B.rect(x, VY - h, w, h + 4, snow ? '#4a4870' : '#2a2a5e'); for (let yy = VY - h + 3; yy < VY; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (hash2(xx, yy * 3) < 0.35) B.px(xx, yy, hash2(xx, yy) < 0.5 ? '#f0c468' : '#a8d2f0'); x += w + 1; }
    // 길 (젖었으면 밝은 얼룩), 보도
    const RD = snow ? '#3a3a52' : wet ? '#262640' : '#2a2a44';
    B.rect(0, VY, W, DASH - VY, RD);
    for (let y = VY; y < DASH; y++) for (let x = 0; x < W; x++) { const h1 = hash2(x * 5 + 2, y * 3 + 1); if (h1 < 0.05) B.px(x, y, '#32324e'); else if (h1 > 0.97) B.px(x, y, '#20203a'); if (wet && vnoise(x / 18, y / 5, 7) > 0.62) B.px(x, y, '#3c3c5c'); }
    if (snow) for (let y = VY; y < DASH; y++) { const zz = 112 / Math.max(1, y - VY); for (const u of [-1.5, 1.5]) { const x = Math.round(gx(zz, u)), w = Math.max(1, Math.round(10 / zz)); B.rect(u < 0 ? x - w : x, y, w, 1, '#c8ccdc'); } }
    for (const side of [-1, 1]) { B.poly([[gx(40, 1.6 * side), gy(40)], [gx(40, 4 * side), gy(40)], [gx(0.5, 4 * side), gy(0.5)], [gx(0.5, 1.6 * side), gy(0.5)]], snow ? '#b8bccc' : '#4a4a64'); B.line(gx(0.5, 1.6 * side), gy(0.5), gx(40, 1.6 * side), gy(40), snow ? '#e0e4f0' : '#6a6a84'); }
    // 건물: 가까운 것부터 멀리. 왼쪽 가장 가까운 것은 편의점 (가장 밝은 곳)
    building(B, -1, 1.25, 2.2, 150, '#2c2c50', '#44446a', '#f0c468', 21);
    building(B, -1, 2.2, 3.6, 110, '#262648', '#3a3a62', '#f0c468', 22);
    building(B, -1, 3.6, 6.5, 140, '#20203e', '#343458', '#e8b860', 23);
    building(B, -1, 6.5, 14, 90, '#1c1c38', '#2c2c50', '#d8a858', 24);
    building(B, 1, 1.5, 2.4, 170, '#2c2c50', '#44446a', '#f0c468', 25);
    building(B, 1, 2.4, 4, 120, '#262648', '#3a3a62', '#f0c468', 26);
    building(B, 1, 4, 7.5, 150, '#20203e', '#343458', '#e8b860', 27);
    building(B, 1, 7.5, 16, 80, '#1c1c38', '#2c2c50', '#d8a858', 28);
    // 편의점 (왼쪽 가까운 건물 1층): 초록 띠 간판과 환한 창
    { const z0 = 1.25, z1 = 2.2, xa = gx(z0, -1.6), xb = gx(z1, -1.6), ya = gy(z0), yb = gy(z1);
      const top = (f) => (ya + (yb - ya) * f) - 56 / (z0 + (z1 - z0) * f), bot = (f) => ya + (yb - ya) * f;
      B.poly([[xa, top(0)], [xb, top(1)], [xb, bot(1) - 2], [xa, bot(0) - 2]], '#fff0c0');
      for (let x = Math.ceil(xa); x <= xb; x++) { const f = (x - xa) / (xb - xa), t0 = top(f), b0 = bot(f) - 2, h = b0 - t0; B.vline(x, Math.round(t0), Math.round(h * 0.2), '#1f8a74'); if (hash2(x, 3) < 0.4) B.rect(x, Math.round(t0 + h * 0.3), 1, Math.round(h * 0.4), '#ffd27a'); if (((x - Math.ceil(xa)) % 9) === 4) B.rect(x, Math.round(t0 + h * 0.35), 2, Math.round(h * 0.5), '#5ab0c8'); }
      { const bx = Math.round(xb) - 13, by = Math.round(top(1)) + 1; B.rect(bx, by, 12, 7, '#f07a30'); K.text(B, bx + 2, by - 1, '24', '#fffbe6', 's'); }   // 24시 표시 (간판 글자는 비스듬해서 넣지 않는다)
      // 보도 위에 쏟아지는 가게 불빛
      B.A = 0.35; B.poly([[xa, bot(0) - 2], [xb, bot(1) - 2], [xb + 14, bot(1) + 10], [xa + 10, bot(0) + 30]], '#ffd27a'); B.A = 1; }
    // 세로 네온: 오른쪽 가까운 건물에 노래방, 왼쪽 둘째 건물에 치킨, 오른쪽 멀리 약국 십자
    const neon = (x, y, str, c, glow, bg) => { const h = str.length * 11 + 3; B.rect(x - 1, y - 1, 16, h + 2, '#4a4c6a'); B.rect(x, y, 14, h, bg); B.frame(x, y, 14, h, glow); K.text(B, x + 2, y + 2, str, c, 'b', { vertical: true }); B.A = 0.18; B.rect(x - 6, y - 4, 26, h + 8, glow); B.A = 1; };
    neon(Math.round(gx(1.6, 1.6)) + 6, 90, '노래방', '#ffe8f6', '#ff4fb0', '#33103a');
    neon(Math.round(gx(2.6, -1.6)) - 16, 100, '치킨', '#fff0d8', '#ff5a48', '#3a0f18');
    { const x = Math.round(gx(5, 1.6)) + 4, y = 108; B.rect(x, y, 9, 9, '#0e3a2c'); B.rect(x + 3, y + 1, 3, 7, '#5af0a0'); B.rect(x + 1, y + 3, 7, 3, '#5af0a0'); B.A = 0.25; B.disc(x + 4, y + 4, 8, '#5af0a0'); B.A = 1; }
    // 가로등: 기둥과 불빛
    for (const [z, side] of [[1.9, 1], [3.4, -1], [5.5, 1], [9, -1]]) {
      const x = Math.round(gx(z, 1.8 * side)), y = Math.round(gy(z)), h = Math.round(90 / z);
      B.rect(x, y - h, Math.max(1, Math.round(3 / z)), h, '#1a1a30'); const lx = x - side * Math.round(10 / z), ly = y - h;
      B.hline(Math.min(x, lx), ly, Math.abs(x - lx) + 1, '#1a1a30');
      for (const [rad, a] of [[Math.round(16 / z) + 3, 0.1], [Math.round(9 / z) + 2, 0.22], [Math.round(4 / z) + 1, 0.8]]) { B.A = a; B.disc(lx, ly + 1, rad, '#ffe6a0'); }
      B.A = 1;
      B.A = 0.22; B.poly([[lx - 2, ly], [lx + 2, ly], [lx + side * 6 + 20 / z, y + 8], [lx + side * 6 - 20 / z, y + 8]], '#ffe6a0'); B.A = 1;
    }
    if (spring) cherryEvening(B);   // 봄: 보도의 벚나무 (가로등 앞)
    else if (autumn) ginkgoEvening(B, wet);   // 가을: 같은 자리의 은행나무와 쓸려 모인 잎
    // 차선: 가운데 노란 두 줄(왼쪽은 마주 오는 차로), 오른쪽 버스 차로의 파란 줄
    for (const u of [-0.56, -0.48]) B.line(gx(0.6, u), gy(0.6), gx(40, u), gy(40), '#a88a30');
    B.line(gx(0.6, 0.5), gy(0.6), gx(40, 0.5), gy(40), '#3f6fd8');
    for (let z = 1; z < 20; z *= 1.28) { B.line(gx(z, 0.52), gy(z), gx(z * 1.12, 0.52), gy(z * 1.12), '#3f6fd8'); }
    // 횡단보도 (앞차 너머, z 2.3 ~ 2.6)
    for (let u = -1.6; u < 1.6; u += 0.32) B.poly([[gx(2.3, u), gy(2.3)], [gx(2.3, u + 0.18), gy(2.3)], [gx(2.65, u + 0.18), gy(2.65)], [gx(2.65, u), gy(2.65)]], wet ? '#b8b8c8' : '#cfcfdc');
    B.line(gx(2.25, -1.6), gy(2.25), gx(2.25, 1.6), gy(2.25), '#e8e8f0');
    // 신호등: 오른쪽 기둥에서 뻗은 팔, 가로 네 칸 (불은 draw가 켠다)
    const PX0 = Math.round(gx(2.0, 1.8));
    B.rect(PX0, 56, 3, Math.round(gy(2.0)) - 56, '#2a2a40'); B.vline(PX0, 56, Math.round(gy(2.0)) - 56, '#44445c');
    B.rect(86, 56, PX0 - 86, 3, '#2a2a40'); B.hline(86, 56, PX0 - 86, '#44445c');
    B.box(84, 59, 38, 12, '#1a1a2a'); B.frame(84, 59, 38, 12, '#34344a');
    // 멀리 줄지어 선 차들의 후미등과 마주 오는 차들의 전조등
    for (const [z, u] of [[7, 0.05], [8.5, -0.05], [10, 0.1], [12, 0], [15, 0.05], [19, 0], [7.5, 1.0], [9.5, 1.05], [13, 0.95]]) carRear(B, gx(z, u) - 36 / z, gy(z) - 60 / z, 72 / z, 60 / z, { body: '#2a2a48', dark: '#141428', hi: '#4a4a6a' }, { brake: 1, night: true });
    for (const z of [9, 12, 16, 22]) for (const du of [-0.2, 0.2]) { const x = Math.round(gx(z, -1.0 + du)), y = Math.round(gy(z) - 18 / z); B.A = 0.3; B.disc(x, y, 2 + 8 / z, '#fff8e0'); B.A = 1; B.px(x, y, '#ffffff'); }
    return B;
  }

  const bases = new Map();
  function getView(night, weather, winter, spring, autumn) {
    const key = night + ':' + weather + ':' + (!night && winter) + ':' + !!spring + ':' + !!autumn;   // 겨울 판은 아침에만 따로 그린다 (저녁 밖은 그대로, 성에만 유리에서)
    let B = bases.get(key);
    if (!B) { B = new PX.Surface(W, H); if (night) viewEvening(B, weather, spring, autumn); else viewMorning(B, weather === 'snow', winter, spring, weather === 'rain', autumn); bases.set(key, B); }
    return B;
  }

  // ───────── 밖에서 움직이는 것 ─────────
  function outside(S, t, o) {
    const night = o.night, snow = o.weather === 'snow', wet = o.weather === 'rain';
    const cyc = t % 24;
    // 신호등: 빨강 14초 → 초록 8초(그래도 안 간다) → 노랑 2초
    const sig = night ? (cyc < 14 ? 'R' : cyc < 22 ? 'G' : 'Y') : 'R';
    if (night) {
      const lamp = (i, c, on, glow) => { const x = 88 + i * 9, y = 64; if (on) { S.A = 0.18; S.disc(x, y, 7, glow); S.A = 0.4; S.disc(x, y, 4.5, glow); S.A = 1; } S.disc(x, y, 2.8, on ? c : '#22222e'); if (on) S.px(x - 1, y - 1, '#ffffff'); };
      lamp(0, '#ff4a4a', sig === 'R', '#ff4a4a'); lamp(1, '#ffc040', sig === 'Y', '#ffc040'); lamp(2, '#49e08c', false, '#49e08c'); lamp(3, '#49e08c', sig === 'G', '#49e08c');
      // 마주 오는 전조등: 왼쪽 차로를 따라 다가와 왼쪽 아래로 빠진다
      for (const [ph, sp] of [[0, 7], [3.1, 8.5], [5.4, 7.6]]) {
        const u = ((t + ph) % sp) / sp, z = 20 / (1 + u * 19 * u), yy = gy(z) - 16 / z, xx = gx(z, -1.0);
        if (yy > DASH + 10) continue;
        for (const du of [-14, 14]) { const x = Math.round(xx + du / z), rad = 1 + 10 / z; S.A = 0.14; S.disc(x, yy, rad * 2.2, '#fff8e0'); S.A = 0.4; S.disc(x, yy, rad, '#fff8e0'); S.A = 1; S.disc(x, yy, Math.max(0.6, rad * 0.45), '#ffffff'); }
        if (z < 3) { S.A = 0.3; S.rect(Math.round(xx - 40 / z), Math.round(yy - 20 / z), Math.round(80 / z), Math.round(28 / z), '#10102a'); S.A = 1; }
      }
      // 횡단보도를 건너는 사람 (빨간불 동안)
      if (sig !== 'G') for (const [ph, dir, umb] of [[0, 1, 0], [5, -1, 1]]) {
        const u = ((cyc - ph + 14) % 14) / 9; if (u > 1) continue;
        const z = 2.45, x = Math.round(gx(z, dir > 0 ? -1.7 + u * 3.4 : 1.7 - u * 3.4)), y = Math.round(gy(z)), h = Math.round(66 / z), step = Math.sin(t * 7) * 1.5;
        S.rect(x - 2, y - h, 4, h - 6, '#0e0e22'); S.disc(x, y - h + 1, 2.2, '#0e0e22'); S.line(x - 1, y - 6, x - 1 - step, y, '#0e0e22'); S.line(x + 1, y - 6, x + 1 + step, y, '#0e0e22');
        if (wet || umb) { S.ellipse(x, y - h - 4, 8, 3, umb ? '#d84848' : '#3f6fd8'); S.px(x, y - h - 7, '#d8d8e0'); }
      }
    } else {
      // 철교의 달빛선: 30초마다 오른쪽으로 지나간다
      const tc = t % 30;
      if (tc < 9) { const u = tc / 9, z = 3.2, x = Math.round(gx(z, -2.6) - 110 + u * 200), y = Math.round(gy(z) - 4 - 14 / z), len = 70, hh = 10;
        S.clip(0, 0, Math.round(gx(z, -1.9)) + 1, DASH);
        S.rect(x, y, len, hh, '#e8e8ee'); S.hline(x, y, len, '#f8f8fa'); S.rect(x, y + 3, len, 2, '#2f9a5c'); S.rect(x, y + hh - 2, len, 2, '#9a9ab0');
        for (let k = 3; k < len - 3; k += 7) S.rect(x + k, y + 5, 4, 3, hash2(k, 1) < 0.5 ? '#f6e6b8' : '#8ca8d0');
        S.px(x + len - 1, y + 1, '#ff5a5a'); S.unclip(); }
      // 갈매기
      for (let i = 0; i < 3; i++) { const gx0 = Math.round(120 + i * 22 + Math.sin(t * 0.3 + i * 2) * 14), gy0 = Math.round(60 + i * 7 + Math.sin(t * 0.5 + i) * 4), fl = Math.sin(t * 5 + i * 1.7), dy = fl > 0.3 ? -1 : fl < -0.3 ? 1 : 0; S.px(gx0, gy0, '#f8f8f4'); S.px(gx0 - 1, gy0 + dy, '#f8f8f4'); S.px(gx0 + 1, gy0 + dy, '#f8f8f4'); S.px(gx0 - 2, gy0 + dy * 2 - (dy < 0 ? 0 : 1), '#2c3048'); S.px(gx0 + 2, gy0 + dy * 2 - (dy < 0 ? 0 : 1), '#2c3048'); }
    }
    // 오른쪽 차로의 버스: 28초에 걸쳐 천천히 앞질러 간다
    { const u = ((t + 6) % 28) / 28, z = 1.25 + u * u * 6, w = 92 / z, h = 1.3 * w, bx = gx(z, 1.0) - w / 2, by = gy(z) - h; if (bx < W) busRear(S, bx, by, w, h, night, t); }
    // 왼쪽 차로의 택시 (아침에만, 같이 막혀 있다). 지붕의 빈차 등
    if (!night) { const tx0 = gx(1.55, -1.0) - 25, ty0 = gy(1.55) - 36; carRear(S, tx0, ty0, 50, 36, { body: '#f0a030', dark: '#7a4a10', hi: '#ffd070' }, { brake: Math.sin(t * 0.7) > 0.3 ? 1 : 0.3, snowcap: snow, exhaust: o.winter, t }); S.rect(Math.round(tx0) + 18, Math.round(ty0) - 5, 14, 5, '#f4f4ec'); S.rect(Math.round(tx0) + 20, Math.round(ty0) - 4, 10, 3, '#3f6fd8'); }
    // 바로 앞차: 브레이크를 밟았다 뗐다, 깜빡이는 차로를 바꾸고 싶어 한다
    const br = night ? (sig === 'G' ? (Math.sin(t * 2.5) > 0 ? 1 : 0.4) : 1) : (Math.sin(t * 0.9) > -0.4 ? 1 : 0.4);
    carRear(S, 48, 142, 76, 70, night ? { body: '#3c3c5e', dark: '#1a1a30', hi: '#6a6a90' } : { body: '#dcdce8', dark: '#9a9ab0', hi: '#f8f8fc' }, { brake: br, night, signal: (t % 17) < 6 ? 'R' : null, t, snowcap: snow, exhaust: o.winter });
    if (night || wet) { // 젖은 길에 번진 후미등
      S.A = wet ? 0.16 : 0.08; S.rect(50, 186, 17, 40, '#ff4a40'); S.rect(105, 186, 17, 40, '#ff4a40'); S.A = 1;
    }
    // 배달 오토바이: 16초마다 차 사이를 비집고 앞으로 빠져나간다
    { const u = ((t + 9) % 16) / 2.6; if (u < 1) { const z = 0.9 + u * u * 9, x = gx(z, 0.95), y = gy(z), k = 1 / z;
      S.rect(Math.round(x - 5 * k), Math.round(y - 30 * k), Math.round(10 * k), Math.round(14 * k), '#3f6fd8'); S.rect(Math.round(x - 4 * k), Math.round(y - 16 * k), Math.round(8 * k), Math.round(14 * k), '#1a1a2a');
      S.disc(x, y - 36 * k, 4 * k, '#f0f0f4'); S.rect(Math.round(x - 2 * k), Math.round(y - 3 * k), Math.round(4 * k), Math.round(3 * k), '#101018'); S.px(Math.round(x), Math.round(y - 8 * k), '#ff4a40'); } }
  }

  // ───────── 유리: 빗방울, 와이퍼, 눈 ─────────
  const BLADES = [{ px: 76, py: 248, len: 150, rest: 190, top: 72 }, { px: 172, py: 250, len: 118, rest: 190, top: 100 }];
  const WIPE = { rain: 4, snow: 5.5 };
  function bladeAngle(b, c) { return c < 0.55 ? b.rest - (b.rest - b.top) * (c / 0.55) : c < 1.1 ? b.top + (b.rest - b.top) * ((c - 0.55) / 0.55) : b.rest; }
  function wipeAge(b, P, c, phi) {
    if (phi > b.rest || phi < b.top) return 9;
    const tu = 0.55 * (b.rest - phi) / (b.rest - b.top), td = 0.55 + 0.55 * (phi - b.top) / (b.rest - b.top);
    return c >= td ? c - td : c >= tu ? c - tu : c + (P - td);
  }
  // 성에: 겨울 아침·저녁(눈·비 아닌 날) 유리 네 귀퉁이에 깃털처럼 낀 서리. 히터가 아직 못 녹인 자리라 가운데로 갈수록 옅어진다
  function frost(S, night) {
    const col = S.col, c = night ? [196, 208, 236] : [244, 248, 255];
    const corners = [[0, 0, 58], [W - 1, 0, 56], [0, DASH - 1, 54], [W - 1, DASH - 1, 58]];
    for (const [cx0, cy0, R] of corners) {
      for (let y = Math.max(0, cy0 - R); y <= Math.min(DASH - 1, cy0 + R); y++) for (let x = Math.max(0, cx0 - R); x <= Math.min(W - 1, cx0 + R); x++) {
        const dx = x - cx0, dy = y - cy0, d = Math.hypot(dx, dy * 1.25); if (d > R) continue;
        const u = 1 - d / R, v = vnoise(x / 4.5, y / 4.5, 21), fern = Math.abs(Math.sin(Math.atan2(dy, dx) * 9 + d * 0.6)) * 0.5;
        let a = Math.pow(u, 1.5) * (0.6 + 0.4 * v) - 0.08 + fern * u * 0.6;
        if (a <= 0.03) continue; a = Math.min(night ? 0.6 : 0.9, a);
        const i = (y * W + x) * 3; col[i] += (c[0] - col[i]) * a; col[i + 1] += (c[1] - col[i + 1]) * a; col[i + 2] += (c[2] - col[i + 2]) * a;
      }
      // 가는 서리 줄기 셋
      for (let k = 0; k < 3; k++) { const ang = Math.atan2(cy0 < DASH / 2 ? 1 : -1, cx0 < W / 2 ? 1 : -1) + (k - 1) * 0.36 + (hash(k * 7 + cx0) - 0.5) * 0.2; for (let d = 4; d < R * 1.25; d += 1) { const x = Math.round(cx0 + Math.cos(ang) * d + Math.sin(d * 0.9 + k) * 1.2), y = Math.round(cy0 + Math.sin(ang) * d * 0.8); if (x < 0 || x >= W || y < 0 || y >= DASH) break; const a = (1 - d / (R * 1.25)) * (night ? 0.5 : 0.7); const i = (y * W + x) * 3; col[i] += (c[0] - col[i]) * a; col[i + 1] += (c[1] - col[i + 1]) * a; col[i + 2] += (c[2] - col[i + 2]) * a; } }
    }
    // 유리 아랫단의 김 서림: 히터 바람이 아직 못 닿은 띠. 윗선이 물결친다
    for (let x = 0; x < W; x++) { const top = DASH - 22 - Math.round(vnoise(x / 14, 3, 22) * 8), w2 = DASH - 10 - top; for (let y = top; y < DASH - 10; y++) { const u = (y - top) / w2, a = Math.pow(u, 1.4) * (night ? 0.34 : 0.5) * (0.75 + 0.25 * vnoise(x / 5, y / 3, 23)); const i = (y * W + x) * 3; col[i] += (c[0] - col[i]) * a; col[i + 1] += (c[1] - col[i + 1]) * a; col[i + 2] += (c[2] - col[i + 2]) * a; } }
  }
  function glass(S, t, o) {
    const wet = o.weather === 'rain', snow = o.weather === 'snow', col = S.col;
    if (!wet && !snow) { // 맑은 아침: 유리에 비낀 햇빛 줄
      if (!o.night) { for (let k = 0; k < 3; k++) { const x0 = 20 + k * 22; for (let y = 0; y < DASH; y++) { const x = Math.round(x0 + y * 0.55 + k * 4); if (x < 0 || x >= W) continue; const i = (y * W + x) * 3; col[i] = col[i] * 0.86 + 255 * 0.14; col[i + 1] = col[i + 1] * 0.86 + 248 * 0.14; col[i + 2] = col[i + 2] * 0.86 + 220 * 0.14; } } }
      if (o.winter) frost(S, o.night);
      return;
    }
    const P = snow ? WIPE.snow : WIPE.rain, c = t % P;
    if (snow) { // 내리는 눈 (앞유리 너머)
      for (let i = 0; i < 110; i++) {
        const near = i % 3 === 0, sp = near ? 26 + hash(i * 3 + 2) * 14 : 11 + hash(i * 3 + 2) * 8;
        const y = (hash(i * 23 + 7) * (DASH + 20) + t * sp) % (DASH + 20) - 10, x = (((hash(i * 17 + 3) * (W + 40) - t * 3) % (W + 40)) + W + 40) % (W + 40) - 20 + Math.sin(t * 0.8 + i) * 2;
        const px = Math.round(x), py = Math.round(y); if (px < 0 || px >= W || py < 0 || py >= DASH) continue;
        const i3 = (py * W + px) * 3, a = near ? 0.9 : 0.55; col[i3] += (238 - col[i3]) * a; col[i3 + 1] += (242 - col[i3 + 1]) * a; col[i3 + 2] += (255 - col[i3 + 2]) * a;
        if (near && px + 1 < W) { const j = i3 + 3; col[j] += (238 - col[j]) * 0.5; col[j + 1] += (242 - col[j + 1]) * 0.5; col[j + 2] += (255 - col[j + 2]) * 0.5; }
      }
    }
    // 유리에 맺힌 물방울 (와이퍼가 지나간 곳은 비어 있다가 다시 맺힌다)
    const n = wet ? 150 : 50;
    for (let i = 0; i < n; i++) {
      const x = Math.floor(hash(i * 7 + 1) * W), y = Math.floor(hash(i * 13 + 2) * (DASH - 4));
      const b = x < 118 ? BLADES[0] : BLADES[1], dx = x - b.px, dy = b.py - y, rr = Math.hypot(dx, dy), phi = Math.atan2(dy, dx) * 180 / Math.PI;
      const age = rr > b.len ? 9 : wipeAge(b, P, c, phi < 0 ? phi + 360 : phi);
      const born = hash(i * 3 + 5) * 1.2;
      if (age < born) continue;
      const a = Math.min(1, (age - born) / 1.5), big = age - born > 1.6;
      const i3 = (y * W + x) * 3;
      if (snow) { col[i3] += (240 - col[i3]) * 0.8 * a; col[i3 + 1] += (244 - col[i3 + 1]) * 0.8 * a; col[i3 + 2] += (255 - col[i3 + 2]) * 0.8 * a; if (big && x + 1 < W) { col[i3 + 3] += (240 - col[i3 + 3]) * 0.6; col[i3 + 4] += (244 - col[i3 + 4]) * 0.6; col[i3 + 5] += (255 - col[i3 + 5]) * 0.6; } continue; }
      // 빗방울: 위는 밝고 아래 오른쪽은 어둡다 (굴절)
      const j = ((y + 1) * W + Math.min(W - 1, x + 1)) * 3, src = ((Math.min(DASH - 1, y + 3)) * W + x) * 3;
      col[i3] = col[i3] * (1 - 0.5 * a) + (col[src] * 0.5 + 200) * 0.5 * a * 0.5; col[i3 + 1] = col[i3 + 1] * (1 - 0.5 * a) + (col[src + 1] * 0.5 + 210) * 0.5 * a * 0.5; col[i3 + 2] = col[i3 + 2] * (1 - 0.5 * a) + (col[src + 2] * 0.5 + 240) * 0.5 * a * 0.5;
      col[j] *= 1 - 0.35 * a; col[j + 1] *= 1 - 0.35 * a; col[j + 2] *= 1 - 0.3 * a;
      if (big) { // 흘러내리는 줄
        const len = Math.min(12, Math.round((age - born - 1.6) * 7));
        for (let k = 1; k <= len; k++) { const yy = y + k; if (yy >= DASH - 2) break; const q = (yy * W + x) * 3, aa = 0.25 * (1 - k / (len + 1)); col[q] += (200 - col[q]) * aa; col[q + 1] += (210 - col[q + 1]) * aa; col[q + 2] += (240 - col[q + 2]) * aa; }
      }
    }
    // 와이퍼 날
    for (const b of BLADES) {
      const a = bladeAngle(b, c) * Math.PI / 180, tx = b.px + Math.cos(a) * b.len, ty = b.py - Math.sin(a) * b.len;
      const ax = b.px + Math.cos(a) * 10, ay = b.py - Math.sin(a) * 10;
      if (c < 1.1) { // 날이 지나간 자리의 물막
        const a2 = a + (c < 0.55 ? -1 : 1) * 0.06, nx = -Math.sin(a2), ny = -Math.cos(a2);
        S.A = 0.22; for (let k = 12; k < b.len; k += 2) S.px(Math.round(b.px + Math.cos(a2) * k + nx), Math.round(b.py - Math.sin(a2) * k + ny), '#d8e0f8'); S.A = 1;
      }
      S.line(ax, ay, tx, ty, '#0c0c16'); S.line(ax + 1, ay + 1, tx + 1, ty + 1, '#0c0c16'); S.line(ax, ay - 1, tx, ty - 1, '#3a3a4a');
    }
    if (snow) { // 유리 아랫단에 쌓인 눈
      for (let x = 0; x < W; x++) { const h = 2 + Math.round(vnoise(x / 9, 1, 8) * 4) + (x < 10 || x > W - 12 ? 3 : 0); S.rect(x, DASH - h, 1, h, '#e8ecf6'); if (hash(x) < 0.3) S.px(x, DASH - h - 1, '#f6f8ff'); }
    }
  }

  // ───────── 차 안 ─────────
  const INT_D = { head: '#3a3852', visor: '#4a4862', pillar: '#2e2c44', pillarHi: '#56546e', dash: '#34324a', dashHi: '#5a5872', dashLo: '#262438', wheel: '#1c1a2c', wheelHi: '#4a4860', wheelLo: '#121020', hub: '#262438', mirror: '#2a2838', cluster: '#101020', vent: '#1e1c30', gauge: '#8a8aa8', gaugeHi: '#c8c8dc' };
  const INT_N = { head: '#1c1a30', visor: '#242236', pillar: '#18162e', pillarHi: '#302e48', dash: '#201e38', dashHi: '#38364e', dashLo: '#141224', wheel: '#141222', wheelHi: '#343248', wheelLo: '#0c0b18', hub: '#1a182c', mirror: '#141222', cluster: '#0c0c1a', vent: '#121020', gauge: '#8aa0ff', gaugeHi: '#dce4ff' };
  const WC = [97, 392], WR = 90, WRI = 77;    // 운전대 중심, 바깥·안쪽 반지름
  const inters = new Map();
  function getInterior(night) {
    let B = inters.get(night);
    if (B) return B;
    B = K.layer(W, H); B.L = 1; inters.set(night, B);
    const C = night ? INT_N : INT_D;
    // 천장과 선바이저, A필러 (위는 굵고 아래로 갈수록 가늘다)
    B.rect(0, 0, W, 9, C.head); B.hline(0, 9, W, C.pillar);
    B.poly([[0, 7], [84, 7], [82, 23], [0, 25]], C.visor); B.hline(2, 22, 78, C.pillar); B.rect(66, 10, 12, 4, C.pillar);
    B.poly([[0, 0], [22, 0], [8, DASH], [0, DASH]], C.pillar); B.line(21, 0, 7, DASH, C.pillarHi);
    B.poly([[W - 16, 0], [W, 0], [W, DASH], [W - 6, DASH]], C.pillar); B.line(W - 16, 0, W - 6, DASH, C.pillarHi);
    // 하이패스 단말기 (룸미러 왼쪽 위)
    B.rect(60, 10, 18, 9, '#0c0c16'); B.hline(61, 10, 16, '#2a2a3a'); B.px(74, 15, '#49e08c');
    // 룸미러 (내용은 매 장 그린다)
    B.rect(84, 8, 46, 20, C.mirror); B.frame(84, 8, 46, 20, night ? '#2a2838' : '#44425c'); B.rect(104, 0, 4, 9, C.mirror);
    // 대시보드: 윗면 밝은 선, 송풍구, 비상등 버튼, 주차 번호판
    B.A = 0.3; B.rect(0, DASH - 12, W, 12, '#06060f'); B.A = 1;       // 유리 아래쪽에 비친 대시보드
    B.rect(0, DASH, W, H - DASH, C.dash); B.hline(0, DASH, W, C.dashHi); B.hline(0, DASH + 1, W, C.dash);
    for (let y = DASH + 2; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x * 7 + 1, y * 3 + 2) < 0.06) B.px(x, y, C.dashLo);
    B.vgrad(0, DASH + 30, W, 22, [[0, C.dash], [1, C.dashLo]]);
    for (const vx of [14, 150]) { B.box(vx, DASH + 14, 28, 12, C.vent); B.frame(vx, DASH + 14, 28, 12, C.dashHi); for (let k = 0; k < 4; k++) B.hline(vx + 2, DASH + 16 + k * 3, 24, C.dashHi); }
    B.box(98, DASH + 16, 12, 9, '#3a1a20'); B.poly([[104, DASH + 17], [108, DASH + 23], [100, DASH + 23]], '#ff4a40'); B.poly([[104, DASH + 19], [106, DASH + 22], [102, DASH + 22]], '#3a1a20');
    B.rect(24, DASH - 10, 38, 9, '#f4ecdc'); B.frame(24, DASH - 10, 38, 9, '#b9ae98'); B.digits(27, DASH - 8, '010-2718', '#1c1c2c');
    // 계기판 덮개
    B.poly([[30, 312], [34, 272], [52, 266], [142, 266], [160, 272], [164, 312]], C.cluster); B.line(34, 272, 52, 266, C.dashHi); B.line(52, 266, 142, 266, C.dashHi); B.line(142, 266, 160, 272, C.dashHi);
    // 운전대: 고리(위 가장자리가 밝다), 가로 살, 가운데 혼
    for (let y = 300; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - WC[0], y - WC[1]);
      if (d > WR + 1 || d < WRI - 1) continue;
      const up = (WC[1] - y) / (d || 1);
      B.px(x, y, d > WR - 0.8 || d < WRI + 0.8 ? C.wheelLo : (d > WR - 4 && up > 0.3) ? C.wheelHi : hash2(x * 3, y * 5 + 1) < 0.08 ? C.wheelLo : C.wheel);
    }
    for (const s of [-1, 1]) B.poly([[WC[0] + s * 28, WC[1] - 9], [WC[0] + s * (WRI + 2), WC[1] - 6], [WC[0] + s * (WRI + 2), WC[1] + 8], [WC[0] + s * 28, WC[1] + 11]], C.hub);
    B.disc(WC[0], WC[1], 32, C.wheelLo); B.disc(WC[0], WC[1], 30, C.hub); B.ellipse(WC[0], WC[1] - 6, 22, 14, C.wheel);
    for (let yy = -6; yy <= 6; yy++) for (let xx = -6; xx <= 6; xx++) { if (xx * xx + yy * yy > 30) continue; if ((xx - 3) * (xx - 3) + (yy + 1.5) * (yy + 1.5) <= 22) continue; B.px(WC[0] + xx, WC[1] - 8 + yy, night ? '#8a90b0' : '#c8ccdc'); }
    return B;
  }
  function mirrorView(S, t, night, weather) {
    S.clip(86, 10, 42, 16);
    if (night) {
      S.rect(86, 10, 42, 16, '#0c0c22'); S.rect(86, 10, 42, 5, '#1a1a40');
      for (let i = 0; i < 6; i++) S.px(88 + i * 7, 12 + (i & 1), '#f0c468');
      // 뒤차의 전조등이 눈부시다
      const b = 0.7 + 0.3 * Math.sin(t * 0.6);
      for (const x of [98, 116]) { S.A = 0.25 * b; S.disc(x, 20, 7, '#fff8e0'); S.A = 0.6; S.disc(x, 20, 3.2, '#fff8e0'); S.A = 1; S.disc(x, 20, 1.6, '#ffffff'); }
    } else {
      S.rect(86, 10, 42, 16, weather === 'snow' ? '#aab2c6' : '#9cc4ea'); S.rect(86, 18, 42, 8, '#6c6e86');
      S.rect(94, 14, 26, 12, '#dcdce8'); S.rect(98, 15, 18, 6, '#6a86b0'); S.ellipse(107, 20, 3, 3, '#2a2a40');   // 뒤차와 운전자
      S.A = 0.5; S.rect(99, 15, 6, 2, '#ffffff'); S.A = 1;
    }
    // 뒷좌석 머리 받침의 끝
    S.rect(124, 20, 4, 6, night ? '#1a1828' : '#2e2c44');
    S.unclip();
  }
  // 룸미러에 줄로 걸어 둔 빨간 헤드폰 (주인공 표시). 천천히 흔들린다. 게임의 시계 HUD(위 왼쪽, 41칸까지) 아래에 오게 줄을 길게 늘였다
  function headphones(S, t) {
    const sw = Math.sin(t * 1.3) * 2.2, x0 = 72, y0 = 28;   // 신호등(84~122칸)을 가리지 않게 왼쪽으로
    S.line(87, y0, x0 + sw * 0.6, y0 + 18, '#2a2233'); S.line(88, y0, x0 + 1 + sw * 0.6, y0 + 18, '#3a3250');
    const cx = x0 + sw, cy = y0 + 30;
    for (let a = 3.4; a <= 6.05; a += 0.08) { S.px(Math.round(cx + Math.cos(a) * 9), Math.round(cy + Math.sin(a) * 9), '#d83a40'); S.px(Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 8), '#f47868'); }
    for (const s of [-1, 1]) { S.ellipse(cx + s * 9, cy + 2, 3.2, 4.4, '#8f1f30'); S.ellipse(cx + s * 9, cy + 2, 2.2, 3.4, '#d83a40'); S.px(Math.round(cx + s * 9 - 1), cy + 1, '#f47868'); }
  }
  function cluster(S, t, night, o) {
    const C = night ? INT_N : INT_D;
    for (const [cx, k] of [[64, 0], [130, 1]]) {
      S.disc(cx, 300, 21, '#0a0a14'); S.disc(cx, 300, 19.5, night ? '#0e1024' : '#141428');
      for (let a = 200; a <= 340; a += 10) { const rad = a % 40 === 0 ? 15 : 17, ra = a * Math.PI / 180; S.line(cx + Math.cos(ra) * 18.5, 300 - Math.sin(ra) * 18.5, cx + Math.cos(ra) * rad, 300 - Math.sin(ra) * rad, a % 40 === 0 ? C.gaugeHi : C.gauge); }
      if (night) { S.A = 0.25; for (let a = 200; a <= 340; a += 2) { const ra = a * Math.PI / 180; S.px(Math.round(cx + Math.cos(ra) * 19), Math.round(300 - Math.sin(ra) * 19), '#6a8aff'); } S.A = 1; }
      const na = (k === 0 ? 206 : 214 + Math.sin(t * 3) * 1.5) * Math.PI / 180;        // 속도 0, 공회전
      S.line(cx, 302, cx + Math.cos(na) * 15, 302 - Math.sin(na) * 15, '#ff6a4a'); S.disc(cx, 302, 2.5, '#1c1c30');
    }
    S.rect(84, 290, 26, 12, night ? '#0e1024' : '#141428'); K.text(S, 86, 291, 'D', night ? '#dce4ff' : '#c8c8dc', 's');
    for (let i = 0; i < 4; i++) S.rect(95 + i * 3, 294 + (i === 3 ? 0 : 2), 2, i === 3 ? 6 : 4, i < 3 ? '#49e08c' : (night ? '#2a3a40' : '#2a2a40'));   // 연료
    // 우회전 깜빡이 (오른쪽 위 녹색 화살표)
    const on = Math.floor(t * 1.6) & 1;
    S.poly([[150, 280], [156, 276], [156, 284]], on ? '#49e08c' : '#1e3a30'); S.rect(146, 279, 5, 3, on ? '#49e08c' : '#1e3a30');
    if (on && night) { S.A = 0.3; S.disc(152, 280, 6, '#49e08c'); S.A = 1; }
    void o;
  }
  function phoneBody(S, x, y, w, h) {
    S.A = 0.35; S.rect(x + 3, y + h, w - 4, 4, '#0d0b1a'); S.A = 1;
    S.box(x, y, w, h, '#0d0b1a'); S.box(x + 1, y + 1, w - 2, h - 2, '#2a2233');
    S.vline(x + 1, y + 4, h - 8, '#5c5470'); S.hline(x + 4, y + 1, w - 8, '#5c5470'); S.rect(x + w / 2 - 6, y + 3, 12, 2, '#0d0b1a');
  }
  function stockScreen(S, t, sx, sy, sw, sh, o) {
    // 게임 값(o.name·o.price·o.change)이 있으면 그것을, 없으면 예시. 오르내림은 o.change의 부호(없으면 물린 날 여부)
    const bad = o.bad, up = o.change ? String(o.change).charAt(0) !== '-' : !bad, c = up ? '#ff6b6b' : '#62a2ff';
    S.rect(sx, sy, sw, sh, '#151228');
    K.text(S, sx + 3, sy + 3, (o.name) || '별빛엔터', '#ece5d6', 's');
    K.text(S, sx + 3, sy + 14, o.change || (bad ? '-6.8%' : '+2.4%'), c, 'b');
    const xe = S.digits(sx + 3, sy + 28, String(o.price || (bad ? '41200' : '62850')), '#ece5d6', 1); K.text(S, xe + 1, sy + 26, '원', '#9d97d6', 's');
    const cx = sx + 3, cy = sy + 38, cw = sw - 6, ch = 24;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = up ? 0.3 + u * 0.45 + (vnoise(x / 2.6, 1, 11) - 0.5) * 0.2 : 0.8 - u * 0.5 + (vnoise(x / 2.6, 2, 12) - 0.5) * 0.2;
      if (x >= cw - 3) v += Math.sin(t * 2.3 + x) * 0.04;
      const y = Math.round(cy + ch - 3 - clamp(v, 0, 1) * (ch - 6));
      S.A = 0.16; S.rect(cx + x, y + 1, 1, cy + ch - y - 1, c); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 1, c); py = y;
    }
    if (Math.floor(t * 2) & 1) S.rect(cx + cw - 2, py - 1, 3, 3, '#fbf7ea');
    const by = sy + sh - 15, bw = (sw - 8) >> 1;
    S.box(sx + 3, by, bw, 12, '#3f78e0'); K.text(S, sx + 3 + ((bw - 17) >> 1), by + 2, '매도', '#fffbe6', 's');
    S.box(sx + 5 + bw, by, bw, 12, '#e04855'); K.text(S, sx + 5 + bw + ((bw - 17) >> 1), by + 2, '매수', '#fffbe6', 's');
  }
  const PH = { x: 118, y: 134, w: 54, h: 104 };
  function phone(S, t, o) {
    const { x, y, w, h } = PH;
    if (o.night) { for (const [r, a] of [[48, 0.06], [30, 0.08]]) { S.A = a; S.disc(x + w / 2, y + h - 10, r, o.bad ? '#62a2ff' : '#c3c0ea'); } S.A = 1; }
    // 거치대: 대시보드 위 받침과 목, 폰을 무는 양쪽 집게
    S.rect(x + 16, DASH - 2, 22, 8, '#121020'); S.hline(x + 17, DASH - 2, 20, '#2e2c44'); S.rect(x + 24, DASH - 8, 6, 8, '#1a1828');
    phoneBody(S, x, y, w, h);
    stockScreen(S, t, x + 5, y + 9, w - 10, h - 20, o);
    S.rect(x + w / 2 - 8, y + h - 6, 16, 2, '#5c5470');
    for (const cx of [x - 3, x + w - 1]) { S.rect(cx, y + 50, 4, 16, '#1a1828'); S.rect(cx + (cx < x ? 2 : 0), y + 52, 2, 12, '#3a3850'); }
  }
  // 운전대를 쥔 손: 고리 위의 한 점(각도 deg)에 손바닥, 고리 너머로 넘어간 네 손가락 마디, 안쪽의 엄지
  function handOnWheel(S, deg, P, wear, side, t) {
    const a = deg * Math.PI / 180, br = Math.sin(t * 1.1) * 0.6;
    const ox = Math.cos(a), oy = -Math.sin(a);                 // 고리 바깥쪽 방향
    const tx = -side * -Math.sin(a), ty = -side * -Math.cos(a); // 고리를 따라 6시 쪽으로 가는 방향 (새끼손가락 쪽. 12시 쪽은 -tx, -ty)
    const px0 = WC[0] + ox * (WR - 7), py0 = WC[1] + oy * (WR - 7) + br;   // 손바닥이 닿는 고리 위의 점
    // 소매: 화면 밖 아래에서 손목으로. 손목은 손바닥 아래
    const wx = px0 - ox * 6 + side * 3, wy = py0 + 22;
    sleeve(S, wx + side * 30, wy + 90, wx, wy, 15, wear);
    cuff(S, wx + side * 1, wy - 3, 14, wear, -side * 0.3, -0.95);
    // 손등: 고리 위에 얹힌 긴 타원 (접선 방향으로 길다)
    const cx = px0 - ox * 5, cy = py0 - oy * 5 + 4;
    for (const [r1, r2, c] of [[13.5, 12.5, P.ln], [12.3, 11.3, P.b]]) { for (let i = 0; i <= 10; i++) { const u = (i - 5) / 5; S.disc(cx + tx * u * 6, cy + ty * u * 6, r1 - Math.abs(u) * 3, c); } void r2; }
    S.ellipse(cx - tx * 4 + 2 * side, cy - ty * 4 + 6, 6, 8, P.dk);
    // 고리를 넘어가는 네 손가락: 마디까지만 보이고 끝은 고리 뒤로 숨는다
    for (let k = 0; k < 4; k++) {
      const s = (k - 1.5) * 8.2, bx = cx + tx * s, by = cy + ty * s;
      finger(S, bx - ox * 2, by - oy * 2, bx + ox * 12, by + oy * 12 - 1, 4.3 - (k === 3 ? 0.5 : 0), false, P);
      S.px(Math.round(bx + ox * 6 - tx * 1), Math.round(by + oy * 6 - ty * 1), P.hi);
    }
    // 엄지: 검지 옆 밑동에서 고리 안쪽을 따라 12시 쪽으로 (2026-11-15: 전에는 6시 쪽으로 늘어져 있었다)
    finger(S, cx - ox * 7 - tx * 3, cy - oy * 7 - ty * 3, cx - ox * 12 - tx * 17, cy - oy * 12 - ty * 17, 4.8, true, P);
  }
  // 물린 날의 오른손: 핸들을 놓고 폰을 콕콕 누른다
  function handPoke(S, t, P, wear) {
    const cyc = t % 2.6, tap = cyc < 0.5 ? Math.sin(cyc / 0.5 * Math.PI) : 0, hx = 160, hy = 268 - Math.round(tap * 4);
    sleeve(S, 214, 430, hx + 20, hy + 46, 16, wear);
    cuff(S, hx + 18, hy + 34, 15, wear, -0.42, -0.9);
    S.ellipse(hx + 4, hy + 12, 14, 17, P.ln); S.ellipse(hx + 4, hy + 12, 12.8, 15.8, P.b); S.ellipse(hx + 10, hy + 18, 7, 11, P.dk);
    for (let k = 1; k < 4; k++) finger(S, hx - 6 + k * 8, hy + 2, hx - 10 + k * 8, hy - 7, 4.4, false, P);
    finger(S, hx - 8, hy + 10, hx - 20, hy - 2, 5, true, P);   // 엄지: 집게손가락 옆에 붙여 세웠다 (2026-11-15: 전에는 아래로 늘어져 있었다)
    finger(S, hx - 6, hy - 2, hx - 24 + Math.round(tap * 2), hy - 34 - Math.round(tap * 3), 5, true, P);
  }

  function draw(S, t, o) {
    o = o || {};
    const night = !!o.night, weather = o.weather || 'clear', bad = !!o.bad, winter = !!o.winter || weather === 'snow', spring = !!o.spring, autumn = !!o.autumn && !spring;
    const B = getView(night, weather, winter, spring, autumn);
    S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip();
    const ctx = { night, weather, bad, winter, name: o.name, price: o.price, change: o.change };
    outside(S, t, ctx);
    if (spring) petals(S, t, night);
    else if (autumn) leaves(S, t, night, weather === 'rain');
    // 우리 차의 보닛 (빨간 새 차)
    S.poly([[0, DASH - 24], [40, DASH - 30], [97, DASH - 32], [154, DASH - 30], [W, DASH - 24], [W, DASH], [0, DASH]], night ? '#5a1a22' : '#b8323c');
    S.poly([[2, DASH - 22], [40, DASH - 28], [97, DASH - 30], [154, DASH - 28], [W - 2, DASH - 22], [W - 8, DASH - 18], [97, DASH - 26], [8, DASH - 18]], night ? '#7a2a34' : '#e05060');
    if (!night && weather === 'clear') { S.A = 0.35; S.poly([[20, DASH - 24], [97, DASH - 28], [120, DASH - 22], [40, DASH - 19]], '#ffe8d0'); S.A = 1; }
    if (weather === 'snow') { for (let x = 0; x < W; x += 3) S.rect(x, DASH - 27 + Math.round(Math.abs(x - 97) / 40) + (hash(x) < 0.4 ? 1 : 0), 3, 2, '#eef0fa'); }
    if (spring) for (const [x, y, w] of [[14, DASH - 14, 2], [31, DASH - 20, 2], [58, DASH - 9, 1], [96, DASH - 23, 2], [121, DASH - 12, 2], [150, DASH - 19, 1], [176, DASH - 8, 2], [188, DASH - 16, 2]]) { S.rect(x, y, w, 1, night ? '#d49eb6' : '#fbd6e0'); if (w > 1) S.px(x + 1, y + 1, night ? '#a0648a' : '#f2bccc'); }   // 보닛에 앉은 꽃잎
    if (autumn) { // 보닛에 앉은 은행잎 (부채꼴: 가로 셋 + 꼭지 하나). 비에는 젖은 잎이 더 많이 들러붙는다
      const wet = weather === 'rain', c1 = wet ? '#a88c30' : night ? '#e8c858' : '#f6d85a', c2 = wet ? '#7a6420' : night ? '#b08c30' : '#d8a828';
      const spots = [[18, DASH - 13], [47, DASH - 21], [72, DASH - 9], [108, DASH - 24], [133, DASH - 11], [162, DASH - 20], [183, DASH - 7]];
      if (wet) spots.push([34, DASH - 8], [90, DASH - 15], [148, DASH - 26], [172, DASH - 13]);
      spots.forEach(([x, y], i) => { S.px(x - 1, y, c2); S.px(x, y, c1); S.px(x + 1, y, c1); if (i % 3 !== 1) S.px(x, y + 1, c2); else S.px(x + 1, y - 1, c2); });
    }
    glass(S, t, ctx);
    K.over(S, getInterior(night));
    mirrorView(S, t, night, weather); headphones(S, t);
    cluster(S, t, night, ctx);
    // 특별 장면의 차 안 판(scene-special.js)은 거치대에서 폰을 빼 들고 있어 거치대만 비고 손도 핸들에 없다 (o.handheld)
    if (o.handheld) { const { x, w } = PH; S.rect(x + 16, DASH - 2, 22, 8, '#121020'); S.hline(x + 17, DASH - 2, 20, '#2e2c44'); S.rect(x + 24, DASH - 8, 6, 8, '#1a1828'); S.rect(x + 20, DASH - 12, 14, 5, '#1a1828'); S.hline(x + 21, DASH - 12, 12, '#3a3850'); return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 }; }
    phone(S, t, ctx);
    const P = night ? SKIN_NIGHT : SKIN_DAY, wear = winter ? (night ? PUFF_N : PUFF) : (night ? HOOD_N : HOOD);
    handOnWheel(S, 148, P, wear, -1, t);
    if (bad) handPoke(S, t, P, wear); else handOnWheel(S, 32, P, wear, 1, t + 1.7);
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  const mk = (opt) => ({ w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, o, opt)) });
  root.PXScenes = root.PXScenes || {};
  // 출근길 (아침): 맑음 / 눈 / 겨울 옷
  root.PXScenes.morningSubwayCar = mk({});
  root.PXScenes.morningSubwaySnowCar = mk({ weather: 'snow' });
  root.PXScenes.morningSubwayWinterCar = mk({ winter: true });
  // 퇴근길 (저녁): 맑음 / 비 / 눈 / 겨울 옷, 물린 날(Bad)
  root.PXScenes.nightClearCar = mk({ night: true });
  root.PXScenes.nightClearBadCar = mk({ night: true, bad: true });
  root.PXScenes.nightRainCar = mk({ night: true, weather: 'rain' });
  root.PXScenes.nightRainBadCar = mk({ night: true, weather: 'rain', bad: true });
  root.PXScenes.nightSnowCar = mk({ night: true, weather: 'snow' });
  root.PXScenes.nightSnowBadCar = mk({ night: true, weather: 'snow', bad: true });
  root.PXScenes.nightWinterCar = mk({ night: true, winter: true });
  root.PXScenes.nightWinterBadCar = mk({ night: true, winter: true, bad: true });
  root.PXScenes.nightRainWinterCar = mk({ night: true, weather: 'rain', winter: true });
  root.PXScenes.nightRainWinterBadCar = mk({ night: true, weather: 'rain', winter: true, bad: true });
  // 봄 (2026-11-15): 출근길 하나, 퇴근길 넷 (맑음·물림·비·비+물림). 걷는 봄 판(scene-morning-subway.js, scene-night-rain.js)과 같은 이름 뒤에 Car
  root.PXScenes.morningSubwaySpringCar = mk({ spring: true });
  root.PXScenes.nightSpringCar = mk({ night: true, spring: true });
  root.PXScenes.nightSpringBadCar = mk({ night: true, spring: true, bad: true });
  root.PXScenes.nightRainSpringCar = mk({ night: true, weather: 'rain', spring: true });
  root.PXScenes.nightRainSpringBadCar = mk({ night: true, weather: 'rain', spring: true, bad: true });
  // 장마 (2026-11-16): 비 오는 아침 출근길의 차 안. 걷는 장마 판(scene-morning-subway.js의 morningSubwayRainSummer)과 같은 이름 뒤에 Car. 퇴근길 장마 판의 Car는 scene-night-rain.js가 비 오는 차 안 컷으로 잇는다
  root.PXScenes.morningSubwayRainSummerCar = mk({ weather: 'rain' });
  // 맑은 여름 (2026-11-16): 차 안은 맑은 판 그대로 (여름 소품은 거리 판에만)
  root.PXScenes.morningSubwaySummerCar = mk({});
  root.PXScenes.nightSummerCar = mk({ night: true });
  root.PXScenes.nightSummerBadCar = mk({ night: true, bad: true });
  // 가을 (2026-11-16, 특별일 ginkgo): 출근길 하나(둑길 은행나무 줄), 퇴근길 넷(보도 은행나무·쓸려 모인 잎·지는 잎). 걷는 가을 판과 같은 이름 뒤에 Car
  root.PXScenes.morningSubwayAutumnCar = mk({ autumn: true });
  root.PXScenes.nightAutumnCar = mk({ night: true, autumn: true });
  root.PXScenes.nightAutumnBadCar = mk({ night: true, autumn: true, bad: true });
  root.PXScenes.nightRainAutumnCar = mk({ night: true, weather: 'rain', autumn: true });
  root.PXScenes.nightRainAutumnBadCar = mk({ night: true, weather: 'rain', autumn: true, bad: true });
})(typeof globalThis !== 'undefined' ? globalThis : this);
