// 장면: 밤의 집 책상 (20시 이후). 195×422 도트, 화면에서는 2배로 보여 준다.
// draw(S, t)는 t초 시점의 한 장면을 그리고 조명 설정을 돌려준다. 같은 t는 항상 같은 그림.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash, hash2, rng } = PX;

  const W = 195, H = 422;

  const PAL = [
    // 밤의 보라·남색
    '#0d0b1a', '#151228', '#1e1a38', '#2a2550', '#393268', '#4b4384', '#6258a0', '#7d74bd', '#9d97d6', '#c3c0ea',
    // 노을
    '#5a2f6a', '#84407a', '#b65482', '#de6f84', '#f28f80', '#f9b27c', '#fcd58e',
    // 스탠드 불빛과 나무
    '#2a1622', '#43202a', '#5f2f30', '#7d4335', '#9c5a3c', '#b97848', '#d39858', '#e8b96e', '#f6d68c', '#fdf0b8', '#fffbe6',
    // 벽과 회색
    '#3a3348', '#544b5c', '#73687a', '#948a94', '#b5aba9', '#d4cbbf', '#ece5d6',
    // 초록·청록
    '#12303a', '#1d4a4c', '#2e6b58', '#4a8d5e', '#79b06a', '#b0d07e', '#1f4e6a', '#2f7896', '#58a8bd', '#96d6d8',
    // 푸른 그늘 속 나무, 푸른 회색 (커튼)
    '#3d2a3c', '#553a46', '#6f4c4e', '#8a6458', '#3c456e', '#56628f', '#7484b0', '#98a8cc',
    // 빨강·파랑 (주가)
    '#7a1f3a', '#b02f45', '#e04855', '#ff6b6b', '#2b4fb0', '#3f78e0', '#62a2ff',
  ];

  // 투룸의 벽지 색(옅은 쑥색)을 더한 팔레트
  const PAL2 = PAL.concat(['#c3d0c4', '#b6c5b8', '#a2b2a6', '#8a9a90', '#6c7c78']);

  // ───────── 창밖 ─────────
  // wx(겨울, 2026-11-15): { winter, snow }. 겨울이면 지붕·물탱크·선로에 눈이 얹히고 유리 귀퉁이에 성에가 낀다.
  //   눈 오는 밤은 구름이 낮게 깔려 도시 불빛에 물든 흐린 하늘(별·달·구름 없음)에 눈이 내린다. 값이 없으면 한 칸도 바뀌지 않는다.
  // wx.spring(봄, 2026-11-15): 마당의 벚나무 가지가 창 왼쪽 위 모서리에서 유리 바로 앞으로 들어와 하늘과 먼 도시를 덮는다(퇴근길 봄 판과 같은 "앞을 덮는 것").
  //   밤벚꽃은 달빛과 방 안 불빛을 받아 위쪽이 밝고, 꽃잎이 창을 가로질러 날린다. 아침 기상 판(scene-wake-morning.js)도 같은 가지다.
  const BLOSSOM_NIGHT = ['#3e2440', '#5e3458', '#7e4a70', '#a0648a', '#bc82a2', '#d49eb6', '#e8bcca', '#f6d8e0'];
  const PAL_SP = PAL.concat(BLOSSOM_NIGHT, ['#2a1c2c', '#5a4050']), PAL2_SP = PAL2.concat(BLOSSOM_NIGHT, ['#2a1c2c', '#5a4050']);
  // wx.rain(장마, 2026-11-16): homeNightRainSummer. 도시 불빛에 물든 낮은 비구름(별·달·구름 없음), 물안개에 잠긴 먼 빌딩, 창밖에 곧게 내리는 비, 유리를 타고 흐르는 물방울, 유리 아랫단의 김. 방 안은 그대로
  const RAIN_NIGHT = ['#2a2550', '#393268', '#544b5c', '#6e5f74', '#84607a', '#73687a', '#7d74bd', '#9d97d6', '#c3c0ea', '#fffbe6'];
  const PAL_RN = PAL.concat(RAIN_NIGHT), PAL2_RN = PAL2.concat(RAIN_NIGHT);
  // wx.autumn(가을, 2026-11-16, 특별일 ginkgo): 봄과 같은 자리의 마당 나무 가지가 노란 은행나무. 방 안 불빛과 가로등을 받아 아래쪽이 밝고, 은행잎이 좌우로 팔랑이며 떨어진다. 아침 기상 판도 같은 가지
  const GINKGO_NIGHT = ['#3a2c1c', '#5a4424', '#7c5c2c', '#9e7a34', '#c09840', '#dcb650', '#f0d070', '#fbe98a'];
  const PAL_AU = PAL.concat(GINKGO_NIGHT, ['#2a1c2c', '#5a4050']), PAL2_AU = PAL2.concat(GINKGO_NIGHT, ['#2a1c2c', '#5a4050']);
  let blossoms = null;
  function leavesNight(S, t, gx, gy, gw, gh) {
    // 떨어지는 은행잎: 꽃잎보다 느리고 좌우로 크게 흔들린다. 부채꼴은 두 칸 가로 + 한 칸 세로
    for (let i = 0; i < 8; i++) {
      const per = 9 + (i % 3) * 1.8, u = ((t + i * 3.1) % per) / per;
      const x = gx + 8 + (i * 23) % 58 + u * 30 + Math.sin(u * 7 + i) * 8, y = gy + 16 + (i % 4) * 8 + u * (gh - 24) + Math.sin(u * 12 + i) * 2;
      if (x > gx + gw - 2) continue;
      const c = u > 0.55 ? '#f0d070' : '#dcb650', X = Math.round(x), Y = Math.round(y);
      S.px(X, Y, c); S.px(X + 1, Y, c); S.px(X + (Math.floor(u * 6) & 1), Y + 1, '#c09840');
    }
  }
  function cherryNight(S, t, gx, gy, ramp) {
    const K = PX.kit;
    const br = (pts, wd) => { for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < wd; k++) S.line(gx + pts[i][0], gy + pts[i][1] + k, gx + pts[i + 1][0], gy + pts[i + 1][1] + k, k === 0 ? '#5a4050' : '#2a1c2c'); };
    br([[-2, 4], [16, 9], [38, 7], [58, 13], [74, 17]], 3); br([[16, 9], [24, 26], [20, 42]], 2); br([[38, 7], [48, 24], [46, 34]], 1); br([[58, 13], [66, 28]], 1); br([[24, 26], [34, 32]], 1);
    if (!blossoms) blossoms = K.makePuffs(91, [[gx + 6, gy + 7, 13, 0.8], [gx + 26, gy + 16, 12], [gx + 44, gy + 9, 10], [gx + 22, gy + 38, 8], [gx + 62, gy + 15, 8], [gx + 50, gy + 28, 7], [gx + 34, gy + 30, 6]], 0.15, 1.6, 3.6,
      (x, y, q) => 0.12 + Math.max(0, 1 - (y - gy) / 46) * 0.42 + (q > 0.78 ? 0.16 : 0) + PX.vnoise(x / 9, y / 7, 92) * 0.22);
    for (const p of blossoms) K.drawPuff(S, p, ramp || BLOSSOM_NIGHT);
  }
  function petalsNight(S, t, gx, gy, gw, gh) {
    // 날리는 꽃잎: 가지에서 떨어져 오른쪽 아래로 비스듬히 (지붕·전깃줄 앞)
    for (let i = 0; i < 9; i++) {
      const per = 7 + (i % 3) * 1.7, u = ((t + i * 2.9) % per) / per;
      const x = gx + 4 + (i * 29) % 60 + u * 70 + Math.sin(u * 9 + i) * 4, y = gy + 14 + (i % 4) * 9 + u * (gh - 20) + Math.sin(u * 13 + i) * 2;
      if (x > gx + gw - 1) continue;
      const c = u > 0.55 ? '#d49eb6' : '#bc82a2';
      S.px(Math.round(x), Math.round(y), c); if ((i + Math.floor(u * 6)) & 1) S.px(Math.round(x) + 1, Math.round(y), c);
    }
  }
  function windowView(S, t, gx, gy, gw, gh, wx) {
    const winter = !!(wx && wx.winter), snow = !!(wx && wx.snow), spring = !!(wx && wx.spring), rain = !!(wx && wx.rain), autumn = !!(wx && wx.autumn);
    const dull = snow || rain;   // 구름이 낮게 깔린 밤 (별·달·구름 없음)
    S.clip(gx, gy, gw, gh);
    S.L = 0;
    S.vgrad(gx, gy, gw, gh, snow ? [
      [0, '#2a2550'], [0.35, '#393268'], [0.6, '#544b5c'], [0.8, '#73687a'], [1, '#84407a'],
    ] : rain ? [
      [0, '#2a2550'], [0.3, '#393268'], [0.55, '#544b5c'], [0.78, '#6e5f74'], [1, '#84607a'],
    ] : [
      [0, '#17143a'], [0.3, '#2f2560'], [0.52, '#63377a'], [0.68, '#a84f80'], [0.8, '#e2707c'], [0.9, '#f6a878'], [1, '#fcd58e'],
    ]);

    // 별
    const rs = rng(11);
    for (let i = 0; i < 46; i++) {
      const sx = gx + Math.floor(rs() * gw), sy = gy + Math.floor(rs() * gh * 0.5);
      const ph = rs() * 6.28, sp = 0.5 + rs() * 1.6, big = rs() < 0.16;
      const b = 0.5 + 0.5 * Math.sin(t * sp + ph);
      if (b < 0.3 || dull) continue;
      S.px(sx, sy, b > 0.75 ? '#fffbe6' : '#9d97d6');
      if (big && b > 0.85) {
        S.px(sx - 1, sy, '#9d97d6'); S.px(sx + 1, sy, '#9d97d6'); S.px(sx, sy - 1, '#9d97d6'); S.px(sx, sy + 1, '#9d97d6');
      }
    }

    // 초승달
    const mx = gx + 80, my = gy + 19;
    if (!dull) { S.A = 0.1; S.disc(mx, my, 11, '#9d97d6'); S.A = 1; }
    if (!dull) for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
      if (x * x + y * y > 60) continue;
      const ex = x - 4, ey = y + 2;
      if (ex * ex + ey * ey <= 46) continue;
      S.px(mx + x, my + y, x < -4 ? '#fffbe6' : '#fdf0b8');
    }

    // 구름 (천천히 흐른다)
    const clouds = [
      { x: 8, y: 44, s: 0.9, parts: [[0, 0, 6], [8, -3, 8], [18, -1, 7], [27, 1, 5]] },
      { x: 62, y: 28, s: 0.6, parts: [[0, 0, 4], [6, -2, 5], [13, 0, 4]] },
      { x: 96, y: 42, s: 1.2, parts: [[0, 0, 5], [8, -2, 7], [17, 0, 6], [25, 1, 4]] },
    ];
    if (!dull) for (const c of clouds) {
      const span = gw + 70;
      const ox = gx + (((c.x + t * c.s) % span) + span) % span - 35;
      const base = gy + c.y + 5;
      const inside = (x, y) => {
        if (y >= base) return false;
        for (const p of c.parts) {
          const dx = x - (ox + p[0]), dy = y - (gy + c.y + p[1]);
          if (dx * dx + dy * dy <= p[2] * p[2]) return true;
        }
        return false;
      };
      for (let y = base - 14; y < base; y++) for (let x = ox - 8; x < ox + 36; x++) {
        if (!inside(x, y)) continue;
        const top = !inside(x, y - 2);
        const low = !inside(x, y + 2);
        S.px(x, y, top ? '#f9b27c' : low ? '#b65482' : '#de6f84');
      }
    }

    // 먼 빌딩 (노을에 흐려진 보라)
    const horizon = gy + gh - 20;
    const rf = rng(5);
    for (let x = gx - 3; x < gx + gw;) {
      const bw = 5 + Math.floor(rf() * 8), bh = 16 + Math.floor(rf() * 34);
      S.rect(x, horizon - bh, bw, bh + 30, '#84407a');
      S.vline(x, horizon - bh, bh + 30, '#b65482');
      for (let wy = horizon - bh + 2; wy < horizon; wy += 3) for (let wx = x + 1; wx < x + bw - 1; wx += 2) {
        if (hash2(wx, wy) < 0.2) S.px(wx, wy, '#f9b27c');
      }
      x += bw + (rf() < 0.3 ? 1 : 0);
    }
    // 언덕 위 타워
    for (let x = 0; x < 46; x++) {
      const hh = Math.round(Math.sin((x / 46) * Math.PI) * 13);
      S.rect(gx + 58 + x, horizon - 8 - hh, 1, hh + 12, '#5a2f6a');
    }
    S.vline(gx + 81, horizon - 46, 26, '#5a2f6a');
    S.rect(gx + 79, horizon - 38, 5, 3, '#5a2f6a');
    S.rect(gx + 80, horizon - 35, 3, 2, '#5a2f6a');
    S.px(gx + 81, horizon - 37, '#fcd58e');
    if (Math.sin(t * 2.2) > 0) S.px(gx + 81, horizon - 47, '#ff6b6b');
    // 가운데 빌딩 (더 짙은 보라, 창문이 깜빡인다)
    const rm = rng(23);
    for (let x = gx - 2; x < gx + gw;) {
      const bw = 8 + Math.floor(rm() * 9), bh = 10 + Math.floor(rm() * 26);
      const top = horizon + 4 - bh;
      S.rect(x, top, bw, bh + 30, '#393268');
      S.vline(x, top, bh + 30, '#4b4384');
      if (winter) S.hline(x, top - 1, bw, '#7d74bd');   // 옥상에 얹힌 눈
      if (rm() < 0.4) {
        S.vline(x + (bw >> 1), top - 6, 6, '#2a2550');
        if (Math.sin(t * 3.1 + x) > 0.2) S.px(x + (bw >> 1), top - 7, '#ff6b6b');
      } else if (rm() < 0.5) {
        S.rect(x + 2, top - 3, 4, 3, '#2a2550');
      }
      for (let wy = top + 2; wy < horizon + 6; wy += 4) for (let wx = x + 2; wx < x + bw - 1; wx += 3) {
        const id = wx * 131 + wy * 17;
        if (hash(id) > 0.42) continue;
        const slot = Math.floor(t / (6 + hash(id + 7) * 10) + hash(id + 3) * 9);
        if (hash(id + slot * 53) < 0.18) continue;
        S.rect(wx, wy, 1, 2, hash(id + 1) < 0.3 ? '#fdf0b8' : '#f9b27c');
      }
      x += bw + (rm() < 0.5 ? 1 : 0);
    }

    if (rain) { S.A = 0.28; S.rect(gx, gy, gw, horizon + 8 - gy, '#544b5c'); S.A = 1; }   // 장마: 물안개가 먼 빌딩을 덮는다 (전철과 가까운 지붕은 또렷)
    // 고가 선로와 전철
    const ry = gy + gh - 30;
    const period = 17, car = 22, n = 4, len = n * (car + 1);
    const tt = ((t + 3) % period + period) % period;
    const tx = Math.round(gx - len + tt * 32);
    if (tx < gx + gw) {
      for (let i = 0; i < n; i++) {
        const x = tx + i * (car + 1);
        S.box(x, ry - 9, car, 9, '#6258a0');
        S.hline(x + 1, ry - 9, car - 2, '#9d97d6');
        S.hline(x, ry - 2, car, '#393268');
        for (let k = 0; k < 4; k++) S.rect(x + 2 + k * 5, ry - 7, 3, 3, '#fdf0b8');
        S.vline(x + 10, ry - 7, 5, '#4b4384');
      }
      S.px(tx + len - 1, ry - 4, '#fffbe6');
      S.px(tx + len, ry - 4, '#fdf0b8');
    }
    S.rect(gx, ry, gw, 3, '#1e1a38');
    S.hline(gx, ry, gw, '#4b4384');
    if (winter) S.hline(gx, ry - 1, gw, '#9d97d6');   // 선로 위의 눈
    for (let x = gx + 9; x < gx + gw; x += 27) S.rect(x, ry + 3, 3, 40, '#1e1a38');

    // 가까운 지붕들 (거의 실루엣)
    const by = gy + gh;
    S.rect(gx, by - 19, 36, 19, '#151228');
    S.rect(gx + 5, by - 27, 10, 8, '#151228'); // 물탱크
    S.hline(gx + 4, by - 28, 12, '#1e1a38');
    S.vline(gx + 25, by - 38, 19, '#151228'); // 안테나
    S.hline(gx + 22, by - 36, 7, '#151228'); S.hline(gx + 23, by - 32, 5, '#151228');
    S.rect(gx + 36, by - 11, 28, 11, '#1e1a38');
    S.rect(gx + 42, by - 15, 5, 4, '#1e1a38');
    S.rect(gx + 64, by - 25, 44, 25, '#151228');
    S.hline(gx + 63, by - 26, 46, '#1e1a38');
    if (winter) { // 지붕과 물탱크, 안테나 받침에 얹힌 눈 (도시 불빛에 푸르스름하다)
      S.hline(gx, by - 20, 36, '#9d97d6'); S.hline(gx + 4, by - 29, 12, '#c3c0ea'); S.hline(gx + 36, by - 12, 28, '#9d97d6'); S.hline(gx + 42, by - 16, 5, '#9d97d6');
      S.hline(gx + 63, by - 27, 46, '#c3c0ea'); S.hline(gx + 22, by - 37, 7, '#9d97d6');
    }
    // 맞은편 집 창문
    const wins = [[68, 21], [77, 21], [86, 21], [95, 21], [68, 11], [77, 11], [86, 11], [95, 11]];
    wins.forEach((w, i) => {
      const x = gx + w[0], y = by - w[1];
      if (i === 6) { // TV를 보는 집
        const f = hash(Math.floor(t * 2.5) + 91);
        S.rect(x, y, 6, 6, f < 0.33 ? '#58a8bd' : f < 0.66 ? '#96d6d8' : '#2f7896');
      } else if (hash(i * 13 + 5) < 0.6) {
        S.rect(x, y, 6, 6, '#f9b27c');
        S.rect(x, y, 6, 2, '#fcd58e');
        if (i === 1) S.rect(x + 2, y + 2, 2, 4, '#7d4335'); // 사람 그림자
      } else {
        S.rect(x, y, 6, 6, '#1e1a38');
      }
      S.vline(x + 3, y, 6, '#151228');
    });
    if (winter) wins.forEach((w) => S.hline(gx + w[0], by - w[1] + 6, 6, '#9d97d6'));   // 창턱의 눈
    // 전깃줄
    for (let x = gx + 25; x < gx + gw; x++) {
      const u = (x - gx - 25) / (gw - 25);
      S.px(x, by - 37 + Math.round(Math.sin(u * Math.PI) * 5 - u * 6), '#0d0b1a');
      S.px(x, by - 33 + Math.round(Math.sin(u * Math.PI) * 6 - u * 5), '#0d0b1a');
    }
    if (spring) { cherryNight(S, t, gx, gy); petalsNight(S, t, gx, gy, gw, gh); }   // 봄: 유리 앞의 벚나무 가지와 꽃잎 (지붕·전깃줄 앞)
    if (autumn) { cherryNight(S, t, gx, gy, GINKGO_NIGHT); leavesNight(S, t, gx, gy, gw, gh); }   // 가을: 같은 가지가 은행나무, 팔랑이는 은행잎
    if (rain) { // 장마: 곧게 내리는 비(방 안 불빛에 닿는 가까운 것은 밝다), 유리를 타고 흐르는 물방울, 유리 아랫단의 김
      S.A = 0.55;
      for (let i = 0; i < 64; i++) {
        const sp = 70 + hash(i * 3 + 2) * 50, len = 3 + (i % 3), x = gx + Math.floor(hash(i * 17 + 3) * gw), y = gy - 8 + ((hash(i * 23 + 7) * (gh + 16) + t * sp) % (gh + 16));
        S.vline(x, Math.round(y), len, i % 4 === 0 ? '#9d97d6' : '#7d74bd');
      }
      S.A = 0.85;
      for (let i = 0; i < 6; i++) {
        const x = gx + 6 + Math.floor(hash(i * 11 + 5) * (gw - 12)), head = gy - 4 + ((t * (10 + i * 3) + hash(i * 7) * gh) % (gh + 30));
        for (let k = 0; k < 11; k++) { const yy = Math.round(head - k); if (yy < gy || yy >= gy + gh) continue; S.px(x + (k > 6 ? ((i + k) & 1) : 0), yy, k < 2 ? '#fffbe6' : '#c3c0ea'); }
      }
      for (let yy = gy + gh - 16; yy < gy + gh; yy++) { S.A = (yy - gy - gh + 16) / 16 * 0.5; for (let xx = gx; xx < gx + gw; xx++) if (hash2(xx, yy * 3) > 0.12) S.px(xx, yy, '#73687a'); }
      S.A = 1;
    }
    if (snow) { // 창밖에 내리는 눈: 먼 것은 흐리고 가까운 것은 희다
      for (let i = 0; i < 70; i++) {
        const sp = 9 + hash(i * 3 + 2) * 9, span = gh + 8, spx = gw + 10;
        const y = gy - 4 + ((hash(i * 23 + 7) * span + t * sp) % span);
        const x = gx - 5 + ((((hash(i * 17 + 3) * spx - t * 2 + Math.sin(t * (0.6 + hash(i * 5 + 1)) + i) * 2) % spx) + spx) % spx);
        S.px(Math.round(x), Math.round(y), i % 3 ? '#c3c0ea' : '#ece5d6');
      }
    }
    if (winter) { // 유리 귀퉁이에 낀 성에
      for (const [cx, cy] of [[gx, gy], [gx + gw - 1, gy], [gx, gy + gh - 1], [gx + gw - 1, gy + gh - 1]]) {
        for (let y = -19; y <= 19; y++) for (let x = -25; x <= 25; x++) {
          const d = Math.hypot(x / 25, y / 19); if (d >= 1) continue;
          const n = hash2(cx + x, cy + y), a = Math.pow(1 - d, 1.6) * 1.15 - n * 0.3;
          if (a <= 0.05) continue;
          S.A = Math.min(0.9, a); S.px(cx + x, cy + y, n < 0.5 ? '#c3c0ea' : '#ece5d6');
        }
      }
      S.A = 1;
    }

    // 유리에 비친 빛
    S.A = 0.07;
    S.poly([[gx + 22, gy], [gx + 36, gy], [gx, gy + 62], [gx, gy + 38]], '#ffffff');
    S.poly([[gx + 42, gy], [gx + 46, gy], [gx, gy + 80], [gx, gy + 73]], '#ffffff');
    S.A = 1;
    S.L = 1;
    S.unclip();
  }

  // ───────── 모니터 화면 ─────────
  function screen(S, t, x, y, w, h) {
    S.L = 0;
    S.rect(x, y, w, h, '#12102a');
    // 위 줄: 종목 이름, 현재가
    S.rect(x + 2, y + 2, 13, 3, '#c3c0ea');
    S.rect(x + 17, y + 2, 9, 3, '#ff6b6b');
    S.rect(x + 28, y + 3, 5, 2, '#b02f45');
    if (Math.sin(t * 4) > -0.2) S.rect(x + w - 5, y + 2, 2, 2, '#e04855');
    // 차트
    const cx = x + 2, cy = y + 8, cw = 52, ch = 28;
    for (let gyy = cy; gyy <= cy + ch; gyy += 7) S.hline(cx, gyy, cw, '#231e44');
    for (let gxx = cx + 12; gxx < cx + cw; gxx += 13) S.vline(gxx, cy, ch, '#1c1838');
    const n = 13;
    let v = 0.3;
    const closes = [];
    for (let i = 0; i < n; i++) {
      const open = v;
      let close = open + (hash(i * 7 + 3) - 0.4) * 0.26;
      if (i === n - 1) close = open + 0.07 + Math.sin(t * 0.8) * 0.05 + (hash(Math.floor(t * 4) + 5) - 0.5) * 0.03;
      close = Math.min(0.95, Math.max(0.06, close));
      const hi = Math.max(open, close) + hash(i * 11 + 1) * 0.07, lo = Math.min(open, close) - hash(i * 5 + 9) * 0.07;
      const up = close >= open;
      const Y = (q) => Math.round(cy + ch - 1 - q * (ch - 2));
      const X = cx + 1 + i * 4;
      const c = up ? '#ff6b6b' : '#62a2ff';
      S.vline(X + 1, Y(hi), Math.max(1, Y(lo) - Y(hi)), c);
      S.rect(X, Math.min(Y(open), Y(close)), 3, Math.max(1, Math.abs(Y(open) - Y(close))), c);
      // 거래량
      const vh = 1 + Math.floor(hash(i * 3 + 2) * 6);
      S.rect(X, y + 45 - vh, 3, vh, up ? '#b02f45' : '#2b4fb0');
      closes.push([X + 1, Y(close)]);
      v = close;
    }
    for (let i = 2; i < n; i++) {
      const a = closes[i - 1], b = closes[i];
      S.line(a[0], a[1] - 4 + (i % 3), b[0], b[1] - 4 + ((i + 1) % 3), '#f6d68c');
    }
    const last = closes[n - 1];
    for (let xx = cx; xx < cx + cw; xx += 2) S.px(xx, last[1], '#948a94');
    S.rect(cx + cw - 7, last[1] - 1, 7, 3, '#e04855');
    // 호가
    const ox = x + 57;
    for (let r = 0; r < 9; r++) {
      const yy = y + 8 + r * 4;
      if (r === 4) { S.rect(ox, yy, 16, 3, '#fdf0b8'); continue; }
      const wv = 3 + Math.floor(hash(r * 17 + Math.floor(t * 1.5 + r * 0.37)) * 12);
      S.rect(ox + 16 - wv, yy, wv, 3, r < 4 ? '#2b4fb0' : '#b02f45');
      S.px(ox + 16 - wv, yy + 1, r < 4 ? '#62a2ff' : '#ff6b6b');
    }
    // 아래 줄
    S.rect(x + 2, y + h - 6, 10, 3, '#4b4384');
    S.rect(x + 14, y + h - 6, 16, 3, '#393268');
    S.rect(x + 32, y + h - 6, 8, 3, '#2e6b58');
    S.rect(x + w - 19, y + h - 7, 8, 5, '#3f78e0');
    S.rect(x + w - 10, y + h - 7, 8, 5, '#e04855');
    S.L = 1;
  }

  function steam(S, t, x, y, n, height, seed) {
    for (let i = 0; i < n; i++) {
      const life = (((t * 0.28 + i / n + seed) % 1) + 1) % 1;
      const py = y - life * height;
      const px = x + Math.sin(life * 5 + i * 2.1 + seed * 9) * (1 + 2.2 * life);
      S.A = (1 - life) * 0.42;
      const sz = life < 0.5 ? 2 : 1;
      S.rect(Math.round(px), Math.round(py), sz, sz + (life < 0.3 ? 1 : 0), '#fffbe6');
    }
    S.A = 1;
  }

  // 겨울 (2026-11-15): 바닥의 전기난로. 코일 두 줄이 주황으로 달아오르고 바닥과 방석을 따뜻하게 물들인다. by = 바닥에 닿는 줄
  function heater(S, t, lights, x, by) {
    const glow = 0.86 + 0.14 * Math.sin(t * 6.3) * Math.sin(t * 2.1), hot = glow > 0.9;
    S.ellipse(x + 9, by - 1, 10, 2.2, '#2a2233'); S.ellipse(x + 9, by - 2, 9, 2, '#544b5c');
    S.rect(x, by - 26, 18, 24, '#3a3348'); S.frame(x, by - 26, 18, 24, '#2a2233'); S.vline(x + 1, by - 25, 22, '#544b5c');
    S.L = 0;
    S.rect(x + 3, by - 23, 12, 18, '#9c5a3c');                                                 // 반사판
    S.rect(x + 4, by - 22, 10, 16, hot ? '#d39858' : '#b97848');
    S.rect(x + 5, by - 21, 2, 14, '#f28f80'); S.rect(x + 11, by - 21, 2, 14, '#f28f80');       // 코일 두 줄
    S.vline(x + 6, by - 20, 12, hot ? '#fdf0b8' : '#fcd58e'); S.vline(x + 12, by - 20, 12, hot ? '#fdf0b8' : '#fcd58e');
    S.L = 1;
    for (let y = by - 22; y < by - 5; y += 3) S.hline(x + 3, y, 12, '#2a2233');              // 안전망
    S.vline(x + 9, by - 23, 18, '#2a2233');
    S.px(x + 15, by - 4, '#e04855'); S.px(x + 2, by - 4, '#79b06a');                            // 손잡이 쪽 전원등
    lights.push({ x: x + 9, y: by - 14, r: 58, c: [0.95 * glow, 0.4 * glow, 0.08], mask: (px, py) => (py > by - 26 ? 1 : 0.3) });
  }
  // 맑은 여름 (2026-11-16): 전기난로 자리의 선풍기. 고개를 저어 날개 둘레가 보이는 폭이 바뀌고, 날개는 돌아서 흐릿하다. by = 바닥에 닿는 줄
  function fan(S, t, x, by) {
    const sw = Math.sin(t * 0.7), cx = x + 9 + Math.round(sw * 2), rx = 4 + Math.abs(sw) * 5, cy = by - 30;
    S.ellipse(x + 9, by - 1, 9, 2.2, '#2a2233'); S.ellipse(x + 9, by - 2, 8, 1.8, '#9a9cb0');            // 받침
    S.rect(x + 8, by - 20, 3, 18, '#9a9cb0'); S.vline(x + 8, by - 20, 18, '#dcdfe8'); S.vline(x + 10, by - 20, 18, '#5a5e78');   // 기둥
    S.rect(x + 6, by - 12, 7, 3, '#dcdfe8'); S.px(x + 7, by - 11, '#e8485a'); S.px(x + 10, by - 11, '#4f9a60');                   // 단추
    S.ellipse(cx, cy, rx, 9, '#5a5e78'); S.ellipse(cx, cy, Math.max(0.8, rx - 1.2), 7.8, '#dcdfe8');                            // 그물망 테
    S.ellipse(cx, cy, Math.max(0.6, rx - 2.4), 6.4, Math.floor(t * 12) & 1 ? '#c8c8d0' : '#b5aba9');                           // 도는 날개 (흐릿)
    for (let k = -6; k <= 6; k += 3) S.hline(Math.round(cx - rx * 0.8), cy + k, Math.round(rx * 1.6), '#9a9cb0');              // 그물 살
    S.disc(cx, cy, 1.4, '#5a5e78');
  }
  // 맑은 여름 (2026-11-16): 선풍기 옆 바닥의 모기향. 초록 소용돌이에 불씨 하나, 가는 연기가 올라간다
  function coil(S, t, x, y) {
    S.ellipse(x, y, 6, 1.6, '#2a2233'); S.ellipse(x, y - 1, 5, 1.3, '#9a9cb0');
    S.ellipse(x, y - 3, 5.5, 2.4, '#2e6a48'); S.ellipse(x, y - 3, 3.6, 1.5, '#4f9a60'); S.ellipse(x, y - 3, 1.8, 0.8, '#2e6a48');
    S.L = 0; S.px(x + 5, y - 4, Math.floor(t * 3) & 1 ? '#fcd58e' : '#e8485a');
    for (let k = 0; k < 6; k++) { const u = (t * 0.25 + k / 6) % 1; S.A = 0.35 * (1 - u); S.px(Math.round(x + 5 + Math.sin(u * 7 + t * 0.4) * (1 + u * 3)), Math.round(y - 5 - u * 34), '#c8c8d0'); }
    S.A = 1; S.L = 1;
  }
  const HOT = ['#dcdfe8', '#9a9cb0', '#5a5e78', '#2e6a48', '#4f9a60', '#c8c8d0', '#e8485a'];
  const PAL_HOT = PAL.concat(HOT), PAL2_HOT = PAL2.concat(HOT);
  // 겨울 (2026-11-15): 책상 위 귤 그릇
  function tangerines(S, x, y) {
    S.ellipse(x + 6, y + 6, 7, 3, '#2f7896'); S.hline(x + 1, y + 4, 11, '#58a8bd');
    S.disc(x + 3, y + 3, 2.4, '#f28f80'); S.disc(x + 9, y + 3, 2.4, '#f28f80'); S.disc(x + 6, y + 1, 2.4, '#f9b27c');
    S.px(x + 2, y + 2, '#f9b27c'); S.px(x + 8, y + 2, '#f9b27c'); S.px(x + 6, y - 1, '#4a8d5e'); S.px(x + 5, y, '#fcd58e');
    S.mul(x, y + 9, 13, 1, 0.8);
  }

  // 두 점을 잇는 굵은 막대 (기지개 켜는 팔)
  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 기지개 켜는 팔. k: 0(내림) → 0.5(접어 올림) → 1(머리 위로 다 뻗음). 책상 앞에 앉은 뒷모습 기준.
  function stretchArms(S, k, bob, hood, hoodDk, hoodHi) {
    const mix = (a, b) => a + (b - a) * k;
    for (const sgn of [-1, 1]) {
      const sx0 = 110 + sgn * 22, sy0 = 274 + bob;
      const ex = 110 + sgn * mix(25, 31), ey = mix(288, 254);
      const wx = 110 + sgn * mix(23, 26), wy = mix(298, 231);
      capsule(S, sx0, sy0 + 1, ex, ey + 1, 6, hoodDk); capsule(S, sx0, sy0, ex, ey, 5.2, hood);
      capsule(S, ex, ey + 1, wx, wy + 1, 5.2, hoodDk); capsule(S, ex, ey, wx, wy, 4.5, hood);
      S.line(ex - sgn * 4, ey - 3, wx - sgn * 4, wy + 1, hoodHi);
      S.disc(wx, wy - 6, 4.2, '#e8b796'); S.px(wx - 2, wy - 4, '#c98e6c'); S.px(wx + 2, wy - 4, '#c98e6c'); // 쥔 주먹
      S.rect(wx - 4, wy - 2, 9, 2, hoodDk); // 소매 끝
    }
  }

  // ───────── 전체 장면 ─────────
  // o.stretch(0..1)를 주면 주인공이 기지개를 켠다 (잠자기를 눌렀을 때). 주지 않으면 평소 모습.
  // o.room === 'two'면 이사한 투룸(homeNightTwo, 2026-11-14): 가구와 옷은 그대로 따라왔고, 벽지와 걸레받이가 바뀌고,
  //   오른쪽에 불 꺼진 빈 방으로 난 문이 생겼다(그 방에도 창이 하나). 정장은 왼쪽 벽으로, 못 건 액자는 풀지 않은 상자에.
  function draw(S, t, o) {
    S.clear();
    const lights = [];

    // 벽
    const two = !!(o && o.room === 'two');
    // 겨울(o.winter)·눈 오는 밤(o.snow, 겨울을 포함): 창밖 눈과 성에, 바닥의 전기난로, 책상 위 귤. 가구와 옷은 그대로(난방)
    const snow = !!(o && o.snow), winter = snow || !!(o && o.winter), spring = !!(o && o.spring), rain = !!(o && o.rain);   // rain: 장마(2026-11-16), 창밖만 바뀐다
    const hot = !!(o && o.hot);   // 맑은 여름(2026-11-16): 난로 자리의 선풍기와 모기향. 창밖은 그대로(노을이 늦게까지 남는 여름 저녁)
    const autumn = !!(o && o.autumn);   // 가을(2026-11-16, 특별일 ginkgo): 창밖만 바뀐다. 봄 가지 자리의 은행나무와 떨어지는 잎
    S.rect(0, 0, W, 300, two ? '#c3d0c4' : '#d9cdbc');
    for (let x = 3; x < W; x += 8) S.vline(x, 0, 292, two ? '#b6c5b8' : '#d0c3b0');
    for (let y = 0; y < 44; y += 2) S.mul(0, y, W, 2, 0.78 + (y / 44) * 0.22);
    if (two) { S.rect(0, 0, W, 6, '#ece5d6'); S.hline(0, 6, W, '#948a94'); S.hline(0, 7, W, '#aebcb0'); }   // 천장 몰딩
    // 걸레받이와 바닥
    S.rect(0, 290, W, 10, two ? '#cfc8ba' : '#80573f');
    S.hline(0, 290, W, two ? '#ece5d6' : '#a37657');
    if (two) { // 옆방으로 난 문: 불 꺼진 빈 방, 건너편 벽에 창 하나, 바닥에 상자 하나
      const dx = 169, dy = 166, dw = W - dx, dh = 290 - dy;
      S.L = 0;
      S.rect(dx, dy, dw, dh, '#15132c');
      S.rect(dx, 238, dw, 52, '#1e1a38'); S.hline(dx, 238, dw, '#2a2550');
      S.rect(175, 175, 17, 30, '#393268');
      S.vgrad(176, 176, 15, 28, [[0, '#17143a'], [0.45, '#3a2c68'], [0.8, '#a84f80'], [1, '#e2707c']]);
      S.vline(183, 176, 28, '#393268'); S.hline(176, 189, 15, '#393268');
      S.px(179, 180, '#fffbe6'); S.px(188, 183, '#9d97d6'); S.px(186, 178, '#9d97d6');
      S.rect(177, 198, 5, 6, '#1e1a38'); S.rect(184, 195, 6, 9, '#151228');                       // 창밖 지붕
      if (winter) { S.hline(177, 197, 5, '#4b4384'); S.hline(184, 194, 6, '#4b4384'); }
      S.A = 0.45; S.poly([[171, 208], [186, 208], [181, 238], [169, 238]], '#3a2c68'); S.A = 1;   // 벽에 떨어진 달빛
      S.rect(185, 225, 10, 13, '#4d3c44'); S.hline(185, 225, 10, '#6f5a5c'); S.vline(190, 225, 5, '#8a7a78'); S.hline(185, 230, 10, '#3d2a3c');
      S.vline(182, dy, 5, '#2a2550'); S.rect(181, dy + 5, 3, 3, '#393268');                       // 전구는 아직 안 달았다
      S.L = 1;
      S.rect(dx - 3, dy - 4, dw + 3, 4, '#ece5d6'); S.rect(dx - 3, dy - 4, 3, dh + 4, '#ece5d6');
      S.vline(dx - 1, dy, dh, '#b5aba9'); S.hline(dx - 1, dy - 1, dw + 1, '#b5aba9');
      lights.push({ x: 183, y: 192, r: 24, c: [0.14, 0.1, 0.26] });
    }
    S.rect(0, 300, W, H - 300, '#a67649');
    for (let r = 0; r < 12; r++) {
      const y = 300 + r * 11;
      S.hline(0, y, W, '#84593a');
      S.hline(0, y + 1, W, '#b5855a');
      for (let k = 0; k < 4; k++) {
        const jx = Math.floor(hash(r * 31 + 7) * 70) + k * 68 - 20;
        S.vline(jx, y, 11, '#84593a');
      }
      for (let k = 0; k < 9; k++) {
        const kx = Math.floor(hash(r * 17 + k * 5) * W), kl = 3 + Math.floor(hash(r + k * 9) * 9);
        S.hline(kx, y + 4 + Math.floor(hash(k * 3 + r) * 5), kl, '#9a6c44');
      }
    }

    // 창문
    const WX = 40, WY = 54, WW = 114, WH = 118;
    const gx = WX + 4, gy = WY + 4, gw = WW - 8, gh = WH - 8;
    windowView(S, t, gx, gy, gw, gh, { winter, snow, spring, rain, autumn });
    const wood = '#8c5b3c', woodHi = '#b07c56', woodDk = '#5c3929';
    S.rect(WX, WY, WW, 4, wood); S.rect(WX, WY + WH - 4, WW, 4, wood);
    S.rect(WX, WY, 4, WH, wood); S.rect(WX + WW - 4, WY, 4, WH, wood);
    S.hline(WX, WY, WW, woodHi); S.vline(WX, WY, WH, woodHi);
    S.hline(gx, gy, gw, woodDk); S.vline(gx, gy, gh, woodDk);
    S.rect(gx + (gw >> 1) - 1, gy, 3, gh, wood);
    S.vline(gx + (gw >> 1) - 1, gy, gh, woodHi);
    S.rect(gx, gy + 38, gw, 3, wood);
    S.hline(gx, gy + 38, gw, woodHi);
    // 창턱
    const sillY = WY + WH;
    S.rect(WX - 5, sillY, WW + 10, 4, woodHi);
    S.hline(WX - 5, sillY, WW + 10, '#c99670');
    S.rect(WX - 3, sillY + 4, WW + 6, 2, woodDk);
    S.mul(WX - 3, sillY + 6, WW + 6, 4, 0.8);
    // 창턱 위: 선인장, 오리
    S.rect(WX + 16, sillY - 6, 8, 6, '#b5573a'); S.hline(WX + 15, sillY - 7, 10, '#cf7350');
    S.rect(WX + 18, sillY - 16, 4, 10, '#4a8d5e'); S.vline(WX + 18, sillY - 16, 10, '#79b06a');
    S.rect(WX + 22, sillY - 12, 3, 2, '#4a8d5e'); S.rect(WX + 24, sillY - 15, 2, 4, '#4a8d5e');
    S.px(WX + 19, sillY - 17, '#f28f80');
    S.sprite(WX + WW - 30, sillY - 8, [
      '..yy....',
      '.yyky...',
      'oyyy....',
      '.yyyyyy.',
      '.yyyyyyy',
      '.yyyyyy.',
      '..yyyy..',
    ], { y: '#f6d68c', k: '#2a1622', o: '#f28f40' });

    // 커튼
    S.rect(30, 46, 134, 2, woodDk);
    S.disc(29, 47, 2, woodDk); S.disc(164, 47, 2, woodDk);
    const fold = ['#a9c3d2', '#86a7bc', '#86a7bc', '#6c8ea6', '#56768f', '#7799b0'];
    const curtain = (x0, w, ph) => {
      const y0 = 48, y1 = 186;
      for (let y = y0; y < y1; y++) {
        const sway = Math.round(Math.sin(t * 0.55 + ph) * 1.4 * ((y - y0) / (y1 - y0)));
        for (let i = 0; i < w; i++) {
          const hem = [0, 1, 2, 2, 1, 0][(i + 600 - sway) % 6];
          if (y >= y1 - 3 + hem) continue;
          S.px(x0 + i, y, fold[(i + 600 - sway) % 6]);
        }
      }
      for (let i = 1; i < w; i += 4) S.rect(x0 + i, 45, 2, 3, '#d4cbbf');
    };
    curtain(28, 24, 0);
    curtain(143, 24, 1.7);
    S.mul(52, 58, 2, 114, 0.86); S.mul(141, 58, 2, 114, 0.86);

    // 꼬마전구
    const anchors = [[-4, 60], [28, 44], [62, 42], [97, 41], [132, 42], [166, 44], [199, 62]];
    const bulbCol = ['#fcd58e', '#f28f80', '#96d6d8', '#fdf0b8'];
    let bi = 0;
    for (let a = 0; a < anchors.length - 1; a++) {
      const p = anchors[a], q = anchors[a + 1];
      const steps = Math.abs(q[0] - p[0]);
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = p[0] + (q[0] - p[0]) * u;
        const y = p[1] + (q[1] - p[1]) * u + Math.sin(u * Math.PI) * 6;
        S.px(Math.round(x), Math.round(y), '#3a3348');
        if (s % 8 === 4) {
          const b = 0.55 + 0.45 * Math.sin(t * 1.4 + bi * 1.9);
          const c = bulbCol[bi % 4];
          const bx = Math.round(x), by = Math.round(y) + 1;
          S.L = 0;
          if (b > 0.35) {
            S.rect(bx, by, 2, 2, c);
            S.px(bx, by, '#fffbe6');
          } else {
            S.rect(bx, by, 2, 2, '#73687a');
          }
          S.L = 1;
          if (b > 0.35) {
            const cc = PX.rgb(c);
            lights.push({ x: bx + 1, y: by + 1, r: 10, c: [cc[0] / 255 * 0.42 * b, cc[1] / 255 * 0.42 * b, cc[2] / 255 * 0.42 * b] });
          }
          bi++;
        }
      }
    }

    // 왼쪽 벽: 달력(25일에 동그라미), 액자
    S.mul(6, 71, 21, 27, 0.8);
    S.rect(5, 69, 20, 26, '#ece5d6');
    S.rect(5, 69, 20, 6, '#e04855');
    S.px(9, 71, '#fffbe6'); S.px(20, 71, '#fffbe6');
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) S.px(7 + c * 3, 78 + r * 3, c === 0 ? '#e04855' : '#948a94');
    S.frame(15, 86, 5, 5, '#e04855');
    if (!two) {
      S.rect(6, 104, 18, 15, '#5c3929');
      S.rect(8, 106, 14, 11, '#58a8bd');
      S.poly([[8, 117], [8, 113], [13, 109], [17, 113], [22, 110], [22, 117]], '#4a8d5e');
      S.rect(17, 107, 2, 2, '#fdf0b8');
    }

    // 왼쪽 벽 아래: 고리에 건 사원증
    const bd = two ? 24 : 0;   // 투룸에서는 정장이 이 벽에 걸려 사원증이 아래로 내려갔다
    S.rect(13, 132 + bd, 3, 2, woodDk);
    S.line(14, 134 + bd, 10, 150 + bd, '#3f78e0'); S.line(15, 134 + bd, 18, 150 + bd, '#3f78e0');
    S.line(10, 150 + bd, 14, 156 + bd, '#3f78e0'); S.line(18, 150 + bd, 14, 156 + bd, '#3f78e0');
    S.mul(11, 158 + bd, 9, 12, 0.82);
    S.rect(10, 156 + bd, 9, 12, '#ece5d6');
    S.rect(10, 156 + bd, 9, 3, '#3f78e0');
    S.rect(12, 160 + bd, 5, 4, '#e8b796'); S.hline(12, 160 + bd, 5, '#2a2233');
    S.hline(11, 166 + bd, 7, '#948a94');
    // 오른쪽 벽 아래: 옷걸이에 건 정장과 넥타이
    { const X = two ? -169 : 0, Y = two ? -72 : 0;
      S.px(183 + X, 170 + Y, '#b5aba9'); S.px(182 + X, 169 + Y, '#b5aba9'); S.px(184 + X, 169 + Y, '#b5aba9'); S.vline(183 + X, 171 + Y, 2, '#b5aba9');
      S.line(183 + X, 173 + Y, 171 + X, 179 + Y, '#b5aba9'); S.line(183 + X, 173 + Y, 195 + X, 179 + Y, '#b5aba9');
      S.mul(172 + X, 181 + Y, 23, 44, 0.84);
      S.poly([[170 + X, 179 + Y], [183 + X, 174 + Y], [196 + X, 179 + Y], [196 + X, 222 + Y], [170 + X, 222 + Y]], '#2d3558');
      S.vline(170 + X, 180 + Y, 42, '#4a5480');
      S.poly([[179 + X, 176 + Y], [183 + X, 190 + Y], [187 + X, 176 + Y]], '#ece5d6');
      S.poly([[182 + X, 180 + Y], [185 + X, 180 + Y], [186 + X, 200 + Y], [183 + X, 204 + Y], [181 + X, 200 + Y]], '#e04855');
      S.line(178 + X, 177 + Y, 182 + X, 196 + Y, '#1c2140'); S.line(188 + X, 177 + Y, 185 + X, 196 + Y, '#1c2140');
      S.px(183 + X, 208 + Y, '#1c2140'); S.px(183 + X, 214 + Y, '#1c2140');
      S.hline(172 + X, 205 + Y, 5, '#1c2140'); }
    // 오른쪽 벽: 시계, 선반
    S.mul(173, 69, 19, 19, 0.82);
    S.disc(182, 77, 9, '#544b5c');
    S.disc(182, 77, 7.4, '#ece5d6');
    S.px(182, 71, '#544b5c'); S.px(182, 83, '#544b5c'); S.px(176, 77, '#544b5c'); S.px(188, 77, '#544b5c');
    const hand = (ang, len, c) => S.line(182, 77, 182 + Math.sin(ang) * len, 77 - Math.cos(ang) * len, c);
    hand((8.6 / 12) * 6.283, 3.4, '#2a2233');
    hand((36 / 60) * 6.283 + t / 3600 * 6.283, 5.5, '#2a2233');
    hand((Math.floor(t) % 60) / 60 * 6.283, 6, '#e04855');
    S.px(182, 77, '#2a2233');

    const shelf = (y) => {
      S.rect(168, y, 27, 3, wood); S.hline(168, y, 27, woodHi);
      S.mul(168, y + 3, 27, 3, 0.8);
      S.px(171, y + 3, woodDk); S.px(171, y + 4, woodDk); S.px(191, y + 3, woodDk); S.px(191, y + 4, woodDk);
    };
    shelf(118);
    const books = [[3, 13, '#e04855'], [4, 11, '#e8b96e'], [3, 14, '#3f78e0'], [4, 12, '#4a8d5e'], [3, 10, '#ece5d6'], [4, 13, '#84407a']];
    let bx0 = 170;
    for (const b of books) {
      S.rect(bx0, 118 - b[1], b[0], b[1], b[2]);
      S.hline(bx0, 118 - b[1] + 2, b[0], '#fdf0b8');
      S.vline(bx0, 118 - b[1], b[1], '#2a2233');
      bx0 += b[0];
    }
    shelf(152);
    S.sprite(170, 143, [ // 돼지 저금통
      '.p....p...',
      '.pppppppp.',
      'ppkpppppps',
      'pppppppppp',
      'nppppppppp',
      '.pppppppp.',
      '.d.d..d.d.',
    ], { p: '#f2a0b0', k: '#2a1622', n: '#de6f84', s: '#de6f84', d: '#c06080' });
    S.rect(174, 142, 3, 1, '#2a1622');
    S.rect(184, 146, 7, 6, '#b5573a');
    S.sprite(183, 139, ['..g.g..', '.ggggg.', 'gglgglg', '.ggggg.', '..ggg..', '...g...', '...g...'], { g: '#4a8d5e', l: '#79b06a' });

    // 책상
    S.rect(4, 246, 187, 22, '#bb8757');
    S.hline(4, 246, 187, '#d8a672');
    S.hline(14, 252, 60, '#a97849'); S.hline(96, 257, 70, '#a97849'); S.hline(30, 263, 44, '#a97849'); S.hline(120, 250, 50, '#a97849');
    S.rect(2, 268, 191, 4, '#855a3c');
    S.hline(2, 268, 191, '#a97849');
    S.mul(8, 272, 180, 28, 0.5);
    // 서랍
    S.rect(8, 272, 46, 28, '#9a6b45');
    S.frame(8, 272, 46, 28, '#6f4a31');
    S.frame(11, 275, 40, 10, '#6f4a31'); S.frame(11, 287, 40, 10, '#6f4a31');
    S.hline(12, 276, 38, '#b5855a'); S.hline(12, 288, 38, '#b5855a');
    S.rect(28, 279, 6, 2, '#e8b96e'); S.rect(28, 291, 6, 2, '#e8b96e');
    S.rect(181, 272, 6, 28, '#855a3c');
    // 본체
    S.box(148, 273, 25, 27, '#3a3348');
    S.vline(148, 274, 25, '#544b5c');
    for (let y = 286; y < 298; y += 2) S.hline(152, y, 17, '#2a2233');
    S.L = 0;
    S.px(152, 277, '#79b06a');
    if (hash(Math.floor(t * 6) + 4) > 0.55) S.px(155, 277, '#f9b27c');
    S.rect(160, 276, 9, 3, '#1d4a4c');
    S.hline(160 + (Math.floor(t * 5) % 7), 277, 2, '#96d6d8');
    S.L = 1;
    lights.push({ x: 160, y: 280, r: 16, c: [0.08, 0.4, 0.38] });

    // 모니터
    S.box(42, 176, 82, 62, '#2a2233');
    S.hline(44, 176, 78, '#544b5c');
    S.vline(42, 178, 58, '#3a3348');
    screen(S, t, 45, 179, 76, 54);
    S.px(83, 235, '#79b06a');
    S.rect(79, 238, 8, 9, '#3a3348'); S.vline(79, 238, 9, '#544b5c');
    S.ellipse(83, 249, 13, 2.4, '#3a3348');
    S.hline(73, 247, 20, '#544b5c');
    // 붙임쪽지
    S.rect(120, 181, 8, 8, '#f6d68c'); S.hline(122, 184, 4, '#9c5a3c'); S.hline(122, 186, 3, '#9c5a3c');
    S.rect(121, 191, 7, 7, '#f28f80'); S.hline(123, 194, 3, '#7a1f3a');
    S.rect(38, 196, 7, 7, '#96d6d8'); S.hline(40, 199, 3, '#1f4e6a');

    // 스탠드
    const lamp = '#e04855', lampDk = '#b02f45';
    S.ellipse(20, 250, 7, 2.2, lampDk); S.hline(15, 249, 10, lamp);
    S.line(20, 249, 13, 225, lampDk); S.line(21, 249, 14, 225, lamp);
    S.disc(14, 224, 1.6, '#2a2233');
    S.line(14, 223, 27, 208, lampDk); S.line(15, 224, 28, 209, lamp);
    S.poly([[25, 204], [35, 204], [42, 215], [19, 215]], lamp);
    S.line(26, 205, 21, 214, '#ff8f8f');
    S.hline(25, 204, 10, '#ff8f8f');
    S.L = 0;
    S.rect(21, 215, 20, 2, '#fdf0b8');
    S.ellipse(30.5, 217, 4, 1.6, '#fffbe6');
    S.L = 1;
    lights.push({
      x: 30.5, y: 217, r: 178, c: [1.05, 0.66, 0.26],
      mask: (x, y) => {
        const dx = x - 30.5, dy = y - 215;
        if (dy <= 0) return 0.1;
        const a = Math.abs(Math.atan2(dx, dy));
        return a < 0.95 ? 1 : a < 1.4 ? 0.1 + ((1.4 - a) / 0.45) * 0.9 : 0.1;
      },
    });

    // 머그잔
    S.box(34, 242, 9, 9, '#ece5d6');
    S.hline(35, 245, 7, '#e04855'); S.hline(35, 247, 7, '#e04855');
    S.rect(43, 244, 2, 4, '#ece5d6'); S.px(43, 245, '#bb8757'); S.px(43, 246, '#bb8757');
    S.hline(35, 242, 7, '#5f2f30');
    steam(S, t, 38, 239, 5, 20, 0.13);

    // 키보드
    S.box(54, 256, 36, 8, '#d4cbbf');
    S.hline(55, 263, 34, '#948a94');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 16; c++) S.px(56 + c * 2 + (r & 1), 257 + r * 2, '#948a94');

    // 컵라면, 맥주
    S.poly([[150, 240], [163, 240], [161, 255], [152, 255]], '#ece5d6');
    S.rect(151, 244, 11, 5, '#e04855');
    S.rect(153, 245, 7, 3, '#fdf0b8');
    S.hline(150, 240, 13, '#b5aba9');
    S.poly([[150, 240], [156, 240], [152, 235], [148, 236]], '#d4cbbf');
    S.line(156, 240, 160, 229, '#d39858'); S.line(158, 240, 163, 230, '#d39858');
    steam(S, t, 157, 236, 7, 26, 0.61);
    S.box(169, 243, 7, 12, '#58a8bd');
    S.rect(169, 247, 7, 4, '#ece5d6');
    S.hline(170, 243, 5, '#b5aba9');
    S.vline(169, 244, 10, '#96d6d8');
    S.mul(150, 255, 13, 2, 0.75); S.mul(169, 255, 8, 2, 0.75); S.mul(34, 251, 10, 2, 0.75);

    // 책상 위 폰 (가끔 알림이 켜진다)
    S.box(139, 259, 9, 6, '#151228');
    const ping = (t % 9) < 2.2;
    S.L = 0;
    S.rect(140, 260, 7, 4, ping ? '#96d6d8' : '#231e44');
    if (ping) { S.hline(141, 261, 4, '#fffbe6'); S.hline(141, 263, 3, '#2f7896'); }
    S.L = 1;
    if (ping) lights.push({ x: 143, y: 261, r: 16, c: [0.25, 0.5, 0.5] });
    if (winter) tangerines(S, 125, 258);

    // 바닥: 러그
    S.rect(58, 326, 112, 96, '#2f7896');
    S.frame(60, 328, 108, 96, '#ece5d6');
    S.frame(63, 331, 102, 96, '#58a8bd');
    for (let y = 338; y < 422; y += 10) for (let x = 70 + ((y / 10) & 1) * 8; x < 160; x += 16) {
      S.px(x, y, '#96d6d8'); S.px(x - 1, y + 1, '#96d6d8'); S.px(x + 1, y + 1, '#96d6d8'); S.px(x, y + 2, '#96d6d8');
    }
    S.mul(0, 300, W, 3, 0.7); S.mul(0, 303, W, 3, 0.85);
    if (winter) heater(S, t, lights, 58, 328);
    if (hot) { fan(S, t, 58, 328); coil(S, t, 84, 332); }

    // 휴지통
    S.poly([[167, 318], [185, 318], [183, 342], [169, 342]], '#544b5c');
    S.hline(166, 317, 20, '#73687a');
    S.vline(170, 319, 22, '#73687a');
    S.disc(173, 315, 3, '#ece5d6'); S.disc(179, 314, 3, '#d4cbbf'); S.px(172, 314, '#b5aba9'); S.px(180, 315, '#948a94');
    S.disc(160, 344, 2.4, '#ece5d6'); S.px(160, 345, '#b5aba9');
    S.mul(168, 342, 17, 2, 0.72);
    if (two) { // 아직 풀지 않은 이삿짐 상자 하나. 못 건 액자가 꽂혀 있다
      S.rect(175, 345, 15, 13, '#5c3929'); S.rect(177, 347, 11, 11, '#58a8bd'); S.poly([[177, 358], [177, 354], [181, 351], [184, 354], [188, 352], [188, 358]], '#4a8d5e'); S.rect(184, 348, 2, 2, '#fdf0b8');
      S.rect(169, 358, 26, 24, '#b98a58'); S.hline(169, 358, 26, '#dcb080'); S.vline(169, 358, 24, '#cfa070'); S.rect(169, 369, 26, 2, '#ece5d6'); S.vline(181, 358, 11, '#ece5d6');
      S.hline(172, 375, 8, '#8a6440'); S.hline(172, 377, 5, '#8a6440');
      S.mul(169, 382, 26, 2, 0.72);
    }

    // 고양이와 방석
    const br = Math.sin(t * 1.1) > 0 ? 1 : 0;
    S.ellipse(30, 353, 24, 7, '#b97848');
    S.ellipse(30, 351, 23, 5.5, '#e8b96e');
    S.mul(8, 358, 46, 3, 0.75);
    const cat = '#9a97a4', catDk = '#6f6c7c', catWh = '#ece5d6';
    S.L = 0.8;
    S.ellipse(33, 343 - br * 0.6, 15, 7.5 + br * 0.6, cat);
    for (let i = 0; i < 5; i++) S.vline(28 + i * 4, 336 - br, 4, catDk);
    S.ellipse(18, 342, 7, 6, cat);
    S.poly([[12, 337], [13, 332], [17, 336]], cat); S.poly([[19, 336], [23, 332], [24, 338]], cat);
    S.px(14, 334, '#f2a0b0'); S.px(22, 334, '#f2a0b0');
    S.ellipse(17, 345, 4, 2.6, catWh);
    S.hline(13, 342, 3, '#2a2233'); S.hline(19, 342, 3, '#2a2233');
    S.px(17, 344, '#de6f84');
    S.vline(17, 337, 2, catDk); S.vline(15, 338, 1, catDk); S.vline(19, 338, 1, catDk);
    // 꼬리
    const tw = (t % 6.5) < 0.5 ? 1 : 0;
    for (let a = 0; a < 26; a++) {
      const u = a / 25;
      const tx = 48 - u * 24, ty = 345 + Math.sin(u * 2.6) * 5 - (u > 0.8 ? tw * 2 : 0);
      S.rect(Math.round(tx), Math.round(ty), 2, 2, a % 6 < 2 ? catDk : cat);
    }

    S.L = 1;
    // 주인공 (뒷모습)과 의자
    const bob = Math.sin(t * 1.25) > 0.15 ? 0 : 1;
    const hood = '#f0a03c', hoodDk = '#c97a2c', hoodHi = '#ffc06a';
    // 팔과 어깨 (주인공은 어둠 속에서도 조금 또렷하게)
    S.L = 0.8;
    const stretch = o && o.stretch ? Math.round(o.stretch * 2) / 2 : 0;
    if (stretch > 0) stretchArms(S, stretch, bob, hood, hoodDk, hoodHi);
    else {
      S.ellipse(86, 288 + bob, 6, 13, hood);
      S.ellipse(134, 288 + bob, 6, 13, hood);
      S.vline(81, 282 + bob, 14, hoodHi);
    }
    S.ellipse(110, 277 + bob, 26, 13, hood);
    for (let x = 88; x < 106; x++) S.px(x, 266 + bob + Math.round(((106 - x) * (106 - x)) / 60), hoodHi);
    S.ellipse(110, 268 + bob, 13, 5, hoodDk);
    S.hline(101, 266 + bob, 18, hood);
    // 의자 등받이
    const chair = '#3d4466', chairHi = '#5c6690', chairDk = '#2a2e4a';
    S.L = 1;
    S.ellipse(110, 298, 20, 7, chair);
    S.rect(90, 298, 41, 50, chair);
    S.ellipse(110, 348, 20, 5, chair);
    for (let y = 296; y < 348; y++) for (let x = 93; x < 128; x++) if (((x + y) & 3) === 0) S.px(x, y, chairDk);
    for (let x = 92; x < 129; x++) {
      const dy = Math.round(7 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 110) / 20, 2))));
      S.px(x, 298 - dy, chairHi);
    }
    S.vline(90, 300, 46, chairHi);
    S.rect(104, 310, 13, 2, chairDk);
    S.rect(80, 308, 8, 3, '#2a2233'); S.rect(132, 308, 8, 3, '#2a2233');
    S.rect(82, 311, 3, 16, '#2a2233'); S.rect(135, 311, 3, 16, '#2a2233');
    S.rect(108, 353, 5, 22, '#2a2233');
    S.line(110, 374, 88, 384, '#2a2233'); S.line(110, 374, 132, 384, '#2a2233'); S.line(110, 374, 110, 388, '#2a2233');
    // 머리
    S.L = 0.8;
    const hy = 249 + bob;
    S.rect(106, hy + 11, 8, 4, '#e8b796');
    S.ellipse(110, hy, 13, 12.5, '#2a2233');
    S.rect(98, hy + 2, 24, 10, '#2a2233');
    S.px(98, hy + 11, '#d9cdbc'); S.px(121, hy + 11, '#d9cdbc');
    for (let a = -2.7; a < -1.5; a += 0.09) S.px(110 + Math.cos(a) * 10, hy + Math.sin(a) * 9.5, '#5a4a66');
    for (let a = -2.6; a < -1.9; a += 0.12) S.px(110 + Math.cos(a) * 7, hy + Math.sin(a) * 6.5, '#4a3d58');
    for (let a = -0.9; a < 0.5; a += 0.1) S.px(110 + Math.cos(a) * 12, hy + Math.sin(a) * 11.5, '#4b4384');
    S.px(111, hy - 13, '#2a2233'); S.px(112, hy - 14, '#2a2233');
    // 헤드폰
    for (let a = -2.75; a <= -0.39; a += 0.04) {
      S.px(110 + Math.cos(a) * 14.6, hy + 1 + Math.sin(a) * 14.6, '#ece5d6');
      S.px(110 + Math.cos(a) * 13.6, hy + 1 + Math.sin(a) * 13.6, '#b5aba9');
    }
    S.box(94, hy - 4, 5, 11, '#e04855'); S.vline(94, hy - 2, 7, '#ff8f8f');
    S.box(121, hy - 4, 5, 11, '#e04855'); S.vline(125, hy - 2, 7, '#b02f45');

    S.L = 1;
    // 슬리퍼
    S.ellipse(66, 344, 4, 2, '#f28f80'); S.ellipse(74, 347, 4, 2, '#f28f80');
    S.hline(63, 343, 4, '#fcb8a0'); S.hline(71, 346, 4, '#fcb8a0');

    // 스탠드 불빛 속 먼지
    S.L = 0;
    for (let i = 0; i < 18; i++) {
      const fall = ((t * 1.6 + hash(i * 7) * 60) % 60);
      const x = 12 + hash(i * 3 + 1) * 74 + Math.sin(t * 0.35 + i * 1.3) * 4;
      const y = 222 + fall;
      const dx = x - 30.5, dy = y - 215;
      if (dy < 2 || Math.abs(Math.atan2(dx, dy)) > 0.95) continue;
      const a = 0.22 + 0.22 * Math.sin(t * 1.9 + i * 2.3);
      if (a < 0.1) continue;
      S.A = a;
      S.px(Math.round(x), Math.round(y), '#fdf0b8');
    }
    S.A = 1; S.L = 1;

    // 조명: 모니터, 창밖 노을
    lights.push({ x: 83, y: 222, r: 112, c: [0.34, 0.44, 0.8], mask: (x, y) => (y > 200 ? 1 : y < 150 ? 0.25 : 0.25 + ((y - 150) / 50) * 0.75) });
    lights.push({ x: 97, y: 150, r: 120, c: rain ? [0.18, 0.16, 0.3] : [0.34, 0.16, 0.28] });   // 장마에는 노을 대신 흐린 도시 불빛

    return { ambient: [0.36, 0.36, 0.58], lights, palette: hot ? (two ? PAL2_HOT : PAL_HOT) : rain ? (two ? PAL2_RN : PAL_RN) : spring ? (two ? PAL2_SP : PAL_SP) : autumn ? (two ? PAL2_AU : PAL_AU) : two ? PAL2 : PAL, dither: 5 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.homeNight = { w: W, h: H, draw, palette: PAL };
  root.PXScenes.homeNightTwo = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({ room: 'two' }, o)), palette: PAL2 };
  // 겨울 (2026-11-15): 이름 뒤에 Winter(겨울, 눈 없음)·Snow(눈 오는 밤). 투룸은 그 뒤에 Two(게임이 집 장면 이름 뒤에 Two를 붙인다)
  const withOpts = (opts, pal) => ({ w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, opts, o)), palette: pal });
  root.PXScenes.homeNightWinter = withOpts({ winter: true }, PAL);
  root.PXScenes.homeNightSnow = withOpts({ snow: true }, PAL);
  root.PXScenes.homeNightWinterTwo = withOpts({ winter: true, room: 'two' }, PAL2);
  root.PXScenes.homeNightSnowTwo = withOpts({ snow: true, room: 'two' }, PAL2);
  // 봄 (2026-11-15): 창밖 지붕 뒤의 밤벚꽃과 날리는 꽃잎. 방 안은 그대로
  root.PXScenes.homeNightSpring = withOpts({ spring: true }, PAL);
  root.PXScenes.homeNightSpringTwo = withOpts({ spring: true, room: 'two' }, PAL2);
  // 장마 (2026-11-16, 여름의 비 오는 밤): 창밖의 비와 물안개, 유리의 물방울과 김
  root.PXScenes.homeNightRainSummer = withOpts({ rain: true }, PAL_RN);
  root.PXScenes.homeNightRainSummerTwo = withOpts({ rain: true, room: 'two' }, PAL2_RN);
  // 맑은 여름 (2026-11-16): 바닥의 선풍기(고개를 젓는다)와 모기향. 창밖은 그대로
  root.PXScenes.homeNightSummer = withOpts({ hot: true }, PAL_HOT);
  root.PXScenes.homeNightSummerTwo = withOpts({ hot: true, room: 'two' }, PAL2_HOT);
  // 가을 (2026-11-16, 특별일 ginkgo): 창밖 은행나무 가지와 떨어지는 잎
  root.PXScenes.homeNightAutumn = withOpts({ autumn: true }, PAL_AU);
  root.PXScenes.homeNightAutumnTwo = withOpts({ autumn: true, room: 'two' }, PAL2_AU);
})(typeof globalThis !== 'undefined' ? globalThis : this);
