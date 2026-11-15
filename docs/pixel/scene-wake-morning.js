// 장면: 아침, 이불 속에서 (07:00 기상). 1인칭 컷. 195×422 도트, 화면에서는 2배로 보여 준다.
// 이야기: 눈을 뜨면 손에 든 폰에서 알람이 울리고, 이불 너머로 밝아진 내 방이 보인다. 고양이가 이불 위에 앉아 나를 본다.
//         주황 후드는 의자에 걸쳐 두었고(잠옷으로 갈아입었다), 책상에는 어젯밤의 컵라면과 맥주 캔이 그대로 있다.
// 방은 "밤의 집 책상"(scene-home-night.js)과 같은 방, 같은 가구다. 카메라가 침대 위에 있어서 침대는 이불로만 보인다.
// 3인칭 장면 사이에 1인칭 컷을 섞는 첫 장면이다(만화의 여러 컷처럼). 손에 든 폰이 곧 게임의 폰이다.
// draw(S, t, o): o.alarm(참/거짓)으로 알람을 켜고 끈다(주지 않으면 9초마다 4초씩 울린다). o.clock('07:12')으로 폰의 시각을 바꾼다.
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
    // 아침 빛에서 주황 겉옷과 손이 제 색으로 보이도록 더한 색
    '#c97a2c', '#f0a03c', '#ffc06a', '#f9d9c0', '#f4c49c', '#e8b796', '#d89a78', '#b9785c',
  ];

  // 투룸의 벽지 색(옅은 쑥색)을 더한 팔레트
  const PAL2 = PAL.concat(['#c3d0c4', '#b6c5b8', '#a2b2a6', '#8a9a90', '#6c7c78']);

  // ───────── 창밖 (아침) ─────────
  // wx(겨울, 2026-11-15): { winter, snow }. 겨울이면 지붕·물탱크·선로에 눈이 얹히고(아침 해를 받아 분홍빛 흰색) 유리 귀퉁이에 성에가 낀다.
  //   눈 오는 아침은 해도 새도 없는 잿빛 하늘에 눈이 내린다. 값이 없으면 한 칸도 바뀌지 않는다.
  // wx.spring(봄, 2026-11-15): 마당의 벚나무 가지가 창 왼쪽 위 모서리에서 유리 바로 앞으로 들어온다(밤의 집 봄 판과 같은 가지). 아침 해를 받아 거의 흰 분홍.
  //   wx.rain(봄비 아침): 해도 새도 없는 뿌연 하늘, 젖어 짙어진 꽃, 유리를 타고 흐르는 빗줄기. 꽃잎은 비에 떨어져 곧게 내린다.
  const BLOSSOM = ['#4a2c48', '#6e3a5e', '#9a4e78', '#c46a92', '#de8aaa', '#f0a8bf', '#f9c6d3', '#fee6ec'];
  const BLOSSOM_WET = ['#3a2440', '#5a3458', '#7e4670', '#a0608a', '#bc7ea0', '#d09ab4', '#e0b4c6', '#ecc8d4'];
  const PAL_SP = PAL.concat(BLOSSOM, BLOSSOM_WET, ['#2a1c2c', '#5a4050', '#8a98c0']), PAL2_SP = PAL2.concat(BLOSSOM, BLOSSOM_WET, ['#2a1c2c', '#5a4050', '#8a98c0']);
  // wx.summer(장마, 2026-11-16): wakeMorningRainSummer. 봄비 아침과 같은 비 오는 창인데 벚나무 가지가 없고, 비가 더 굵고 많으며, 유리 아랫단에 김이 서린다
  const RAIN_SUMMER = ['#56628f', '#7484b0', '#98a8cc', '#b5aba9', '#393268', '#c3c0ea', '#fffbe6', '#a8b0c4'];
  const PAL_SU = PAL.concat(RAIN_SUMMER), PAL2_SU = PAL2.concat(RAIN_SUMMER);
  // wx.hot(맑은 여름, 2026-11-16): wakeMorningSummer. 얇은 베이지 홑이불, 일찍 뜬 해가 더 세게 들어온 방, 창 바깥 유리에 붙은 매미 한 마리(날개가 가끔 떨린다). 창밖은 그대로
  const HOT = ['#f2ead8', '#dcd2bc', '#c0b49c', '#9a8e78', '#4a3a28', '#5e4a30', '#7a6240', '#1c1a20', '#eef4f8', '#9aa4b0'];
  const PAL_HOT = PAL.concat(HOT), PAL2_HOT = PAL2.concat(HOT);
  // wx.autumn(가을, 2026-11-16, 특별일 ginkgo): 봄 벚나무 자리의 같은 가지가 노란 은행나무(아침 해를 받아 거의 흰 노랑). wx.rain과 함께면 비에 젖어 짙은 노랑, 잎이 곧게 떨어진다. 밤의 집 가을 판과 같은 가지
  const GINKGO = ['#4a3a14', '#6e5418', '#92701c', '#b88c20', '#d8a828', '#ecc23a', '#f6d85a', '#fbe98a'];
  const GINKGO_WET = ['#3a2c10', '#5a4414', '#786018', '#967a1c', '#b09228', '#c8a838', '#d8bc50', '#e4cc70'];
  const PAL_AU = PAL.concat(GINKGO, GINKGO_WET, ['#2a1c2c', '#5a4050', '#8a98c0']), PAL2_AU = PAL2.concat(GINKGO, GINKGO_WET, ['#2a1c2c', '#5a4050', '#8a98c0']);
  function leavesDay(S, t, gx, gy, gw, gh, rain) {
    for (let i = 0; i < (rain ? 5 : 8); i++) {
      const per = (rain ? 5 : 9) + (i % 3) * 1.8, u = ((t + i * 3.1) % per) / per;
      const x = gx + 8 + (i * 23) % 58 + u * (rain ? 6 : 30) + Math.sin(u * 7 + i) * (rain ? 1.5 : 8), y = gy + 16 + (i % 4) * 8 + u * (gh - 24) + Math.sin(u * 12 + i) * 2;
      if (x > gx + gw - 2) continue;
      const c = rain ? '#c8a838' : u > 0.5 ? '#f6d85a' : '#ecc23a', X = Math.round(x), Y = Math.round(y);
      S.px(X, Y, c); S.px(X + 1, Y, c); S.px(X + (Math.floor(u * 6) & 1), Y + 1, rain ? '#967a1c' : '#d8a828');
    }
  }
  function cicada(S, t, cx, cy) {
    const tr = (t % 2.6) < 0.2 ? 1 : 0;
    S.A = 0.55; S.poly([[cx - 1, cy + 2], [cx - 4 - tr, cy + 6], [cx - 3, cy + 12], [cx, cy + 9]], '#eef4f8'); S.poly([[cx + 1, cy + 2], [cx + 4 + tr, cy + 6], [cx + 3, cy + 12], [cx, cy + 9]], '#eef4f8'); S.A = 1;
    S.line(cx - 3 - tr, cy + 6, cx - 1, cy + 10, '#9aa4b0'); S.line(cx + 3 + tr, cy + 6, cx + 1, cy + 10, '#9aa4b0');
    S.rect(cx - 1, cy + 1, 3, 9, '#4a3a28'); S.rect(cx - 2, cy, 5, 4, '#5e4a30'); S.hline(cx - 1, cy + 1, 3, '#7a6240'); S.px(cx - 2, cy + 1, '#1c1a20'); S.px(cx + 2, cy + 1, '#1c1a20');
    S.px(cx - 2, cy + 5, '#1c1a20'); S.px(cx + 2, cy + 5, '#1c1a20'); S.px(cx - 2, cy + 7, '#1c1a20'); S.px(cx + 2, cy + 7, '#1c1a20');
  }
  let blossoms = null;
  function cherryDay(S, t, gx, gy, rain, ramp) {
    const K = PX.kit;
    const br = (pts, wd) => { for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < wd; k++) S.line(gx + pts[i][0], gy + pts[i][1] + k, gx + pts[i + 1][0], gy + pts[i + 1][1] + k, k === 0 ? '#5a4050' : '#2a1c2c'); };
    br([[-2, 4], [16, 9], [38, 7], [58, 13], [74, 17]], 3); br([[16, 9], [24, 26], [20, 42]], 2); br([[38, 7], [48, 24], [46, 34]], 1); br([[58, 13], [66, 28]], 1); br([[24, 26], [34, 32]], 1);
    if (!blossoms) blossoms = K.makePuffs(91, [[gx + 6, gy + 7, 13, 0.8], [gx + 26, gy + 16, 12], [gx + 44, gy + 9, 10], [gx + 22, gy + 38, 8], [gx + 62, gy + 15, 8], [gx + 50, gy + 28, 7], [gx + 34, gy + 30, 6]], 0.15, 1.6, 3.6,
      (x, y, q) => 0.3 + Math.max(0, 1 - (y - gy) / 46) * 0.3 + (q > 0.78 ? 0.14 : 0) + PX.vnoise(x / 9, y / 7, 92) * 0.22);
    for (const p of blossoms) K.drawPuff(S, p, ramp || (rain ? BLOSSOM_WET : BLOSSOM));
  }
  function petalsDay(S, t, gx, gy, gw, gh, rain) {
    for (let i = 0; i < (rain ? 6 : 10); i++) {
      const per = (rain ? 4 : 7) + (i % 3) * 1.5, u = ((t + i * 2.9) % per) / per;
      const x = gx + 4 + (i * 29) % 60 + u * (rain ? 14 : 70) + Math.sin(u * 9 + i) * (rain ? 1.5 : 4), y = gy + 14 + (i % 4) * 9 + u * (gh - 20) + Math.sin(u * 13 + i) * 2;
      if (x > gx + gw - 1) continue;
      const c = rain ? '#d09ab4' : u > 0.5 ? '#f9c6d3' : '#f0a8bf';
      S.px(Math.round(x), Math.round(y), c); if ((i + Math.floor(u * 6)) & 1) S.px(Math.round(x) + 1, Math.round(y), c);
    }
  }
  function rainOnGlass(S, t, gx, gy, gw, gh, heavy) {
    // 유리를 타고 흐르는 빗줄기 (가깝고 굵은 것 몇 줄)와 뒤로 내리는 가는 비 (장마에는 더 많이)
    S.A = 0.45;
    for (let i = 0; i < (heavy ? 84 : 46); i++) {
      const sp = 70 + hash(i * 3 + 2) * 50, len = 4 + (i % 3) * 2, x = gx + Math.floor(hash(i * 17 + 3) * gw), y = gy - 8 + ((hash(i * 23 + 7) * (gh + 16) + t * sp) % (gh + 16));
      S.vline(x, Math.round(y), len, '#c3c0ea');
    }
    S.A = 0.8;
    for (let i = 0; i < (heavy ? 10 : 7); i++) {
      const x = gx + 6 + Math.floor(hash(i * 11 + 5) * (gw - 12)), head = gy - 4 + ((t * (14 + i * 3) + hash(i * 7) * gh) % (gh + 30));
      for (let k = 0; k < 12; k++) { const yy = Math.round(head - k); if (yy < gy || yy >= gy + gh) continue; S.px(x + (k > 7 ? ((i + k) & 1) : 0), yy, k < 2 ? '#fffbe6' : '#c3c0ea'); }
    }
    S.A = 1;
  }
  function windowView(S, t, gx, gy, gw, gh, wx) {
    const winter = !!(wx && wx.winter), snow = !!(wx && wx.snow), spring = !!(wx && wx.spring), rain = !!(wx && wx.rain), summer = !!(wx && wx.summer), autumn = !!(wx && wx.autumn);
    const snowTop = snow ? '#ece5d6' : '#fffbe6', snowSide = snow ? '#d4cbbf' : '#fdf0b8';
    const dull = snow || rain;   // 해가 없는 아침
    S.clip(gx, gy, gw, gh);
    S.L = 0;
    S.vgrad(gx, gy, gw, gh, snow ? [
      [0, '#7484b0'], [0.4, '#98a8cc'], [0.75, '#c3c0ea'], [1, '#d4cbbf'],
    ] : rain ? [
      [0, '#56628f'], [0.35, '#7484b0'], [0.7, '#98a8cc'], [1, '#b5aba9'],
    ] : [
      [0, '#3f78e0'], [0.3, '#62a2ff'], [0.55, '#96d6d8'], [0.74, '#fdf0b8'], [0.86, '#fcd58e'], [1, '#f9b27c'],
    ]);
    const horizon = gy + gh - 20;

    // 막 떠오른 해 (빌딩 사이에 걸린다)
    const sx = gx + 80, sy = horizon - 10;
    if (!dull) { S.A = 0.22; S.disc(sx, sy, 22, '#fffbe6'); S.A = 0.3; S.disc(sx, sy, 14, '#fffbe6'); S.A = 1; }
    if (!dull) S.disc(sx, sy, 7, '#fffbe6');

    // 구름 (아래가 해에 물든다. 천천히 흐른다)
    const clouds = [
      { x: 8, y: 34, s: 0.9, parts: [[0, 0, 6], [8, -3, 8], [18, -1, 7], [27, 1, 5]] },
      { x: 62, y: 18, s: 0.6, parts: [[0, 0, 4], [6, -2, 5], [13, 0, 4]] },
      { x: 96, y: 40, s: 1.2, parts: [[0, 0, 5], [8, -2, 7], [17, 0, 6], [25, 1, 4]] },
    ];
    if (!snow) for (const c of clouds) {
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
        S.px(x, y, rain ? (top ? '#7484b0' : low ? '#393268' : '#56628f') : top ? '#fffbe6' : low ? '#f9b27c' : '#fdf0b8');   // 봄비: 낮게 깔린 짙은 비구름
      }
    }
    // 새 두 마리
    if (!dull) for (let i = 0; i < 2; i++) {
      const bx = gx + ((t * (7 + i * 2) + i * 47) % (gw + 30)) - 12, by2 = gy + 14 + i * 9 + Math.round(Math.sin(t * 1.3 + i * 2) * 2);
      const up = Math.sin(t * 9 + i * 3) > 0;
      S.px(bx, by2, '#2a2550'); S.px(bx - 1, by2 + (up ? -1 : 1), '#2a2550'); S.px(bx + 1, by2 + (up ? -1 : 1), '#2a2550'); S.px(bx - 2, by2 + (up ? -1 : 0), '#2a2550'); S.px(bx + 2, by2 + (up ? -1 : 0), '#2a2550');
    }

    // 먼 빌딩 (아침 안개에 흐려진 연보라)
    const rf = rng(5);
    for (let x = gx - 3; x < gx + gw;) {
      const bw = 5 + Math.floor(rf() * 8), bh = 16 + Math.floor(rf() * 34);
      S.rect(x, horizon - bh, bw, bh + 30, '#9d97d6');
      S.vline(x + bw - 1, horizon - bh, bh + 30, '#c3c0ea');
      for (let wy = horizon - bh + 2; wy < horizon; wy += 3) for (let wx = x + 1; wx < x + bw - 1; wx += 2) {
        if (hash2(wx, wy) < 0.06) S.px(wx, wy, '#fffbe6'); // 해가 닿은 유리
      }
      x += bw + (rf() < 0.3 ? 1 : 0);
    }
    // 언덕 위 타워
    for (let x = 0; x < 46; x++) {
      const hh = Math.round(Math.sin((x / 46) * Math.PI) * 13);
      S.rect(gx + 58 + x, horizon - 8 - hh, 1, hh + 12, '#7d74bd');
    }
    S.vline(gx + 81, horizon - 46, 26, '#7d74bd');
    S.rect(gx + 79, horizon - 38, 5, 3, '#7d74bd');
    S.rect(gx + 80, horizon - 35, 3, 2, '#7d74bd');
    // 가운데 빌딩
    const rm = rng(23);
    for (let x = gx - 2; x < gx + gw;) {
      const bw = 8 + Math.floor(rm() * 9), bh = 10 + Math.floor(rm() * 26);
      const top = horizon + 4 - bh;
      S.rect(x, top, bw, bh + 30, '#6258a0');
      S.vline(x + bw - 1, top, bh + 30, '#9d97d6');
      S.hline(x, top, bw, winter ? snowSide : '#f9b27c');
      if (winter) S.hline(x, top - 1, bw, snowTop);   // 옥상에 얹힌 눈
      if (rm() < 0.4) S.vline(x + (bw >> 1), top - 6, 6, '#4b4384');
      else if (rm() < 0.5) S.rect(x + 2, top - 3, 4, 3, '#4b4384');
      for (let wy = top + 2; wy < horizon + 6; wy += 4) for (let wx = x + 2; wx < x + bw - 1; wx += 3) {
        const id = wx * 131 + wy * 17;
        if (hash(id) > 0.42) continue;
        S.rect(wx, wy, 1, 2, hash(id + 1) < 0.25 ? '#fdf0b8' : '#4b4384');
      }
      x += bw + (rm() < 0.5 ? 1 : 0);
    }

    // 고가 선로와 출근 전철 (자주 지나간다)
    const ry = gy + gh - 30;
    const period = 10, car = 22, n = 4, len = n * (car + 1);
    const tt = ((t + 3) % period + period) % period;
    const tx = Math.round(gx - len + tt * 36);
    if (tx < gx + gw) {
      for (let i = 0; i < n; i++) {
        const x = tx + i * (car + 1);
        S.box(x, ry - 9, car, 9, '#c3c0ea');
        S.hline(x + 1, ry - 9, car - 2, '#ece5d6');
        S.hline(x, ry - 2, car, '#6258a0');
        S.hline(x, ry - 4, car, '#3f78e0');
        for (let k = 0; k < 4; k++) S.rect(x + 2 + k * 5, ry - 7, 3, 2, '#2f7896');
        S.vline(x + 10, ry - 7, 5, '#7d74bd');
      }
    }
    S.rect(gx, ry, gw, 3, '#4b4384');
    S.hline(gx, ry, gw, '#7d74bd');
    if (winter) S.hline(gx, ry - 1, gw, snowTop);   // 선로 위의 눈
    for (let x = gx + 9; x < gx + gw; x += 27) S.rect(x, ry + 3, 3, 40, '#4b4384');

    // 가까운 지붕들 (해를 등져 어둡고, 윗선만 빛난다)
    const by = gy + gh;
    S.rect(gx, by - 19, 36, 19, '#393268');
    S.hline(gx, by - 19, 36, '#f9b27c');
    S.rect(gx + 5, by - 27, 10, 8, '#e8b96e'); // 노란 물탱크
    S.hline(gx + 4, by - 28, 12, '#fdf0b8'); S.vline(gx + 5, by - 27, 8, '#d39858');
    S.vline(gx + 25, by - 38, 19, '#2a2550'); // 안테나
    S.hline(gx + 22, by - 36, 7, '#2a2550'); S.hline(gx + 23, by - 32, 5, '#2a2550');
    S.rect(gx + 36, by - 11, 28, 11, '#4b4384');
    S.hline(gx + 36, by - 11, 28, '#f9b27c');
    S.rect(gx + 42, by - 15, 5, 4, '#4b4384');
    S.rect(gx + 64, by - 25, 44, 25, '#393268');
    S.hline(gx + 63, by - 26, 46, '#f9b27c');
    if (winter) { // 지붕과 물탱크, 안테나 받침에 쌓인 눈
      S.hline(gx, by - 19, 36, snowSide); S.hline(gx, by - 20, 36, snowTop); S.hline(gx + 4, by - 28, 12, snowSide); S.hline(gx + 4, by - 29, 12, snowTop);
      S.hline(gx + 36, by - 11, 28, snowSide); S.hline(gx + 36, by - 12, 28, snowTop); S.hline(gx + 42, by - 16, 5, snowTop);
      S.hline(gx + 63, by - 26, 46, snowSide); S.hline(gx + 63, by - 27, 46, snowTop); S.hline(gx + 22, by - 37, 7, snowTop);
    }
    // 맞은편 집 창문 (하늘이 비친다. 한 집은 벌써 불을 켰다)
    const wins = [[68, 21], [77, 21], [86, 21], [95, 21], [68, 11], [77, 11], [86, 11], [95, 11]];
    wins.forEach((w, i) => {
      const x = gx + w[0], y = by - w[1];
      if (i === 2) { S.rect(x, y, 6, 6, '#fcd58e'); S.rect(x + 2, y + 2, 2, 4, '#7d4335'); }
      else { S.rect(x, y, 6, 6, '#58a8bd'); S.rect(x, y, 6, 2, '#96d6d8'); }
      S.vline(x + 3, y, 6, '#2a2550');
    });
    if (winter) wins.forEach((w) => S.hline(gx + w[0], by - w[1] + 6, 6, snowTop));   // 창턱의 눈
    // 전깃줄
    for (let x = gx + 25; x < gx + gw; x++) {
      const u = (x - gx - 25) / (gw - 25);
      S.px(x, by - 37 + Math.round(Math.sin(u * Math.PI) * 5 - u * 6), '#2a2550');
      S.px(x, by - 33 + Math.round(Math.sin(u * Math.PI) * 6 - u * 5), '#2a2550');
    }
    if (snow) { // 창밖에 내리는 눈
      for (let i = 0; i < 70; i++) {
        const sp = 9 + hash(i * 3 + 2) * 9, span = gh + 8, spx = gw + 10;
        const y = gy - 4 + ((hash(i * 23 + 7) * span + t * sp) % span);
        const x = gx - 5 + ((((hash(i * 17 + 3) * spx - t * 2 + Math.sin(t * (0.6 + hash(i * 5 + 1)) + i) * 2) % spx) + spx) % spx);
        S.px(Math.round(x), Math.round(y), i % 3 ? '#ece5d6' : '#fffbe6');
      }
    }
    if (winter) { // 유리 귀퉁이에 낀 성에
      for (const [cx, cy] of [[gx, gy], [gx + gw - 1, gy], [gx, gy + gh - 1], [gx + gw - 1, gy + gh - 1]]) {
        for (let y = -19; y <= 19; y++) for (let x = -25; x <= 25; x++) {
          const d = Math.hypot(x / 25, y / 19); if (d >= 1) continue;
          const n = hash2(cx + x, cy + y), a = Math.pow(1 - d, 1.6) * 1.15 - n * 0.3;
          if (a <= 0.05) continue;
          S.A = Math.min(0.9, a); S.px(cx + x, cy + y, n < 0.5 ? '#ece5d6' : '#fffbe6');
        }
      }
      S.A = 1;
    }
    if (spring) { cherryDay(S, t, gx, gy, rain); petalsDay(S, t, gx, gy, gw, gh, rain); }   // 봄: 유리 앞의 벚나무 가지와 꽃잎
    if (autumn) { cherryDay(S, t, gx, gy, rain, rain ? GINKGO_WET : GINKGO); leavesDay(S, t, gx, gy, gw, gh, rain); }   // 가을: 같은 가지가 은행나무, 팔랑이는 은행잎
    if (rain) rainOnGlass(S, t, gx, gy, gw, gh, summer);
    if (summer) { // 장마: 유리 아랫단의 김 (눅눅한 아침)
      for (let yy = gy + gh - 18; yy < gy + gh; yy++) { S.A = (yy - gy - gh + 18) / 18 * 0.55; for (let xx = gx; xx < gx + gw; xx++) if (hash2(xx, yy * 3) > 0.1) S.px(xx, yy, '#a8b0c4'); }
      S.A = 1;
    }

    // 유리에 비친 빛
    S.A = rain ? 0.08 : 0.14;
    S.poly([[gx + 22, gy], [gx + 36, gy], [gx, gy + 62], [gx, gy + 38]], '#ffffff');
    S.poly([[gx + 42, gy], [gx + 46, gy], [gx, gy + 80], [gx, gy + 73]], '#ffffff');
    S.A = 1;
    S.L = 1;
    S.unclip();
  }

  // 겨울 (2026-11-15): 책상 위 귤 그릇 (밤의 집과 같은 자리)
  function tangerines(S, x, y) {
    S.ellipse(x + 6, y + 6, 7, 3, '#2f7896'); S.hline(x + 1, y + 4, 11, '#58a8bd');
    S.disc(x + 3, y + 3, 2.4, '#f28f80'); S.disc(x + 9, y + 3, 2.4, '#f28f80'); S.disc(x + 6, y + 1, 2.4, '#f9b27c');
    S.px(x + 2, y + 2, '#f9b27c'); S.px(x + 8, y + 2, '#f9b27c'); S.px(x + 6, y - 1, '#4a8d5e'); S.px(x + 5, y, '#fcd58e');
    S.mul(x, y + 9, 13, 1, 0.8);
  }

  // 두 점을 잇는 굵은 막대 (엄지, 손목, 소매)
  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 손가락 한 마디: 윤곽 → 살 → 빛 받는 줄 → 마디 주름 둘 → (끝이면) 손톱. (x1,y1)이 손끝. scene-special.js와 같은 방식
  function finger(S, x0, y0, x1, y1, r, nail, P) {
    capsule(S, x0, y0, x1, y1, r + 1, P.ln); capsule(S, x0, y0, x1, y1, r, P.b);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, up = dx > 0 ? -1 : 1, nx = -dy / len * up, ny = dx / len * up; // 빛 받는 줄은 늘 위쪽
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), P.hi);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, P.dk); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, P.nail); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }
  // 이불의 윗선 (누워서 본 내 무릎이 두 번 솟는다)
  const QUILT = [[0, 328], [22, 319], [46, 310], [68, 299], [88, 312], [106, 321], [126, 304], [150, 296], [174, 306], [196, 317]];
  function quiltTop(x) {
    let k = 0;
    while (k < QUILT.length - 2 && x > QUILT[k + 1][0]) k++;
    const a = QUILT[k], b = QUILT[k + 1];
    const u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    return a[1] + (b[1] - a[1]) * (u * u * (3 - 2 * u));
  }
  // ───────── 전체 장면 ─────────
  function draw(S, t, o) {
    S.clear();
    const lights = [];

    // 벽
    // o.room === 'two'면 이사한 투룸(wakeMorningTwo, 2026-11-14). 바뀌는 것은 scene-home-night.js의 투룸 판과 같다
    const two = !!(o && o.room === 'two');
    // 겨울(o.winter)·눈 오는 아침(o.snow, 겨울을 포함): 창밖 눈과 성에, 초록 겨울 이불, 책상 위 귤. 가구는 그대로
    const snow = !!(o && o.snow), winter = snow || !!(o && o.winter);
    // 봄(o.spring)·봄비 아침(o.rain, 봄을 포함): 창밖 벚나무 가지와 꽃잎, 비 오는 아침은 흐린 빛에 햇빛 줄기가 없다. 가구와 이불은 그대로
    // 장마(o.summer, 2026-11-16): 비 오는 창에 벚나무가 없다
    const autumn = !!(o && o.autumn);   // 가을(2026-11-16, 특별일 ginkgo): 창밖 가지가 은행나무. 비 오는 가을 아침은 봄비 아침과 같은 흐린 빛
    const summer = !!(o && o.summer), spring = !!(o && (o.spring || (o.rain && !summer && !autumn))), rain = !!(o && o.rain);
    const hot = !!(o && o.hot);   // 맑은 여름(2026-11-16): 홑이불, 센 아침 해, 유리의 매미
    S.rect(0, 0, W, 300, two ? '#c3d0c4' : '#d9cdbc');
    for (let x = 3; x < W; x += 8) S.vline(x, 0, 292, two ? '#b6c5b8' : '#d0c3b0');
    for (let y = 0; y < 44; y += 2) S.mul(0, y, W, 2, 0.78 + (y / 44) * 0.22);
    if (two) { S.rect(0, 0, W, 6, '#ece5d6'); S.hline(0, 6, W, '#948a94'); S.hline(0, 7, W, '#aebcb0'); }
    // 걸레받이와 바닥
    S.rect(0, 290, W, 10, two ? '#cfc8ba' : '#80573f');
    S.hline(0, 290, W, two ? '#ece5d6' : '#a37657');
    if (two) { // 옆방으로 난 문: 아침 해가 든 빈 방, 건너편 벽에 창 하나, 바닥에 상자 하나
      const dx = 169, dy = 166, dw = W - dx, dh = 290 - dy;
      S.rect(dx, dy, dw, dh, '#94a69c');
      S.rect(dx, 238, dw, 52, '#8f6a48'); S.hline(dx, 238, dw, '#73553c');
      S.rect(175, 175, 17, 30, '#ece5d6');
      S.L = 0;
      S.vgrad(176, 176, 15, 28, [[0, '#3f78e0'], [0.6, '#62a2ff'], [1, '#96d6d8']]);
      S.rect(178, 181, 6, 3, '#fffbe6'); S.rect(180, 179, 3, 2, '#fffbe6');
      S.rect(177, 197, 5, 7, '#7d74bd'); S.rect(184, 194, 6, 10, '#6258a0');
      if (winter) { S.hline(177, 196, 5, '#ece5d6'); S.hline(184, 193, 6, '#ece5d6'); }
      S.L = 1;
      S.vline(183, 176, 28, '#ece5d6'); S.hline(176, 189, 15, '#ece5d6');
      S.A = 0.5; S.poly([[170, 208], [184, 208], [179, 238], [169, 238]], '#ece5d6'); S.A = 1;
      S.rect(185, 225, 10, 13, '#b98a58'); S.hline(185, 225, 10, '#dcb080'); S.vline(190, 225, 5, '#ece5d6'); S.hline(185, 230, 10, '#8a6440');
      S.vline(182, dy, 5, '#544b5c'); S.rect(181, dy + 5, 3, 3, '#73687a');
      S.rect(dx - 3, dy - 4, dw + 3, 4, '#ece5d6'); S.rect(dx - 3, dy - 4, 3, dh + 4, '#ece5d6');
      S.vline(dx - 1, dy, dh, '#948a94'); S.hline(dx - 1, dy - 1, dw + 1, '#948a94');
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
    windowView(S, t, gx, gy, gw, gh, { winter, snow, spring, rain, summer, autumn });
    if (hot) { S.L = 0; cicada(S, t, gx + gw - 14, gy + 9); S.L = 1; }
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
          const b = 0; // 아침에는 꺼져 있다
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
    const bd = two ? 24 : 0;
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
    hand((7.05 / 12) * 6.283, 3.4, '#2a2233');
    hand((2 / 60) * 6.283 + t / 3600 * 6.283, 5.5, '#2a2233');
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
    S.rect(160, 276, 9, 3, '#1d4a4c');
    S.L = 1;

    // 모니터
    S.box(42, 176, 82, 62, '#2a2233');
    S.hline(44, 176, 78, '#544b5c');
    S.vline(42, 178, 58, '#3a3348');
    S.rect(45, 179, 76, 54, '#1e1a38');
    S.L = 0;
    S.A = 0.3; S.poly([[66, 181], [84, 181], [80, 200], [62, 200]], '#58a8bd'); S.poly([[87, 181], [104, 181], [100, 200], [83, 200]], '#58a8bd');
    S.A = 0.16; S.poly([[61, 203], [79, 203], [72, 231], [54, 231]], '#fcd58e'); S.poly([[82, 203], [99, 203], [92, 231], [75, 231]], '#fcd58e');
    S.A = 1; S.L = 1;
    S.px(83, 235, '#5f2f30');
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
    S.rect(21, 215, 20, 2, '#b5aba9');

    // 머그잔
    S.box(34, 242, 9, 9, '#ece5d6');
    S.hline(35, 245, 7, '#e04855'); S.hline(35, 247, 7, '#e04855');
    S.rect(43, 244, 2, 4, '#ece5d6'); S.px(43, 245, '#bb8757'); S.px(43, 246, '#bb8757');
    S.hline(35, 242, 7, '#5f2f30');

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
    S.box(169, 243, 7, 12, '#58a8bd');
    S.rect(169, 247, 7, 4, '#ece5d6');
    S.hline(170, 243, 5, '#b5aba9');
    S.vline(169, 244, 10, '#96d6d8');
    S.mul(150, 255, 13, 2, 0.75); S.mul(169, 255, 8, 2, 0.75); S.mul(34, 251, 10, 2, 0.75);

    // 벗어 둔 헤드폰
    for (let a = Math.PI; a <= Math.PI * 2 + 0.01; a += 0.05) {
      S.px(112 + Math.cos(a) * 9.4, 257 + Math.sin(a) * 8, '#ece5d6');
      S.px(112 + Math.cos(a) * 8.4, 257 + Math.sin(a) * 7, '#b5aba9');
    }
    S.box(100, 254, 6, 10, '#e04855'); S.vline(100, 256, 6, '#ff8f8f');
    S.box(118, 254, 6, 10, '#e04855'); S.vline(123, 256, 6, '#b02f45');
    S.mul(100, 264, 24, 2, 0.75);
    if (winter) tangerines(S, 125, 258);

    // 바닥: 러그
    S.rect(58, 326, 112, 96, '#2f7896');
    S.frame(60, 328, 108, 96, '#ece5d6');
    S.frame(63, 331, 102, 96, '#58a8bd');
    for (let y = 338; y < 422; y += 10) for (let x = 70 + ((y / 10) & 1) * 8; x < 160; x += 16) {
      S.px(x, y, '#96d6d8'); S.px(x - 1, y + 1, '#96d6d8'); S.px(x + 1, y + 1, '#96d6d8'); S.px(x, y + 2, '#96d6d8');
    }
    S.mul(0, 300, W, 3, 0.7); S.mul(0, 303, W, 3, 0.85);

    // 휴지통
    S.poly([[167, 318], [185, 318], [183, 342], [169, 342]], '#544b5c');
    S.hline(166, 317, 20, '#73687a');
    S.vline(170, 319, 22, '#73687a');
    S.disc(173, 315, 3, '#ece5d6'); S.disc(179, 314, 3, '#d4cbbf'); S.px(172, 314, '#b5aba9'); S.px(180, 315, '#948a94');
    S.disc(160, 344, 2.4, '#ece5d6'); S.px(160, 345, '#b5aba9');
    S.mul(168, 342, 17, 2, 0.72);

    // 의자와, 등받이에 걸쳐 둔 주황 후드 (잠옷으로 갈아입었다)
    const chair = '#3d4466', chairHi = '#5c6690', chairDk = '#2a2e4a';
    S.ellipse(110, 298, 20, 7, chair);
    S.rect(90, 298, 41, 30, chair);
    for (let x = 92; x < 129; x++) {
      const dy = Math.round(7 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 110) / 20, 2))));
      S.px(x, 298 - dy, chairHi);
    }
    S.rect(80, 308, 8, 3, '#2a2233'); S.rect(132, 308, 8, 3, '#2a2233');
    const hood = '#f0a03c', hoodDk = '#c97a2c', hoodHi = '#ffc06a';
    S.rect(83, 296, 7, 22, hoodDk); S.rect(84, 296, 6, 21, hood);       // 늘어진 소매
    S.rect(131, 296, 7, 18, hoodDk); S.rect(131, 296, 6, 17, hood);
    S.ellipse(110, 296, 23.5, 8.5, hoodDk);
    S.ellipse(110, 295, 22.5, 7.5, hood);
    S.rect(88, 295, 45, 13, hood);
    S.hline(88, 308, 45, hoodDk);
    for (let x = 90; x < 131; x++) {
      const dy = Math.round(7.5 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 110) / 22.5, 2))));
      S.px(x, 295 - dy, hoodHi);
    }
    S.ellipse(110, 301, 9.5, 6, hoodDk); S.ellipse(110, 300, 8.5, 5, hood);     // 접힌 모자
    for (let a = -2.7; a < -0.45; a += 0.1) S.px(110 + Math.cos(a) * 8, 300 + Math.sin(a) * 4.6, hoodHi);
    S.line(97, 296, 95, 307, hoodDk); S.line(123, 296, 125, 307, hoodDk);
    S.px(107, 304, '#ece5d6'); S.px(113, 304, '#ece5d6'); S.vline(107, 305, 3, '#ece5d6'); S.vline(113, 305, 4, '#ece5d6'); // 모자 끈

    S.L = 1;
    // 슬리퍼
    S.ellipse(66, 344, 4, 2, '#f28f80'); S.ellipse(74, 347, 4, 2, '#f28f80');
    S.hline(63, 343, 4, '#fcb8a0'); S.hline(71, 346, 4, '#fcb8a0');

    // 햇빛 속 먼지
    S.L = 0;
    for (let i = 0; i < (snow || rain ? 0 : 18); i++) {   // 눈·비 오는 아침에는 햇빛 줄기가 없다
      const y = 182 + ((t * 1.3 + hash(i * 7) * 170) % 170);
      const x = 40 + hash(i * 3 + 1) * 112 + Math.sin(t * 0.35 + i * 1.3) * 4;
      const a = 0.3 + 0.25 * Math.sin(t * 1.9 + i * 2.3);
      if (a < 0.12) continue;
      S.A = a;
      S.px(Math.round(x), Math.round(y), '#fffbe6');
    }
    S.A = 1; S.L = 1;

    // ───────── 1인칭: 고양이, 이불, 폰을 든 손 ─────────
    // 고양이: 이불 너머 바닥(책상 앞)에 앉아 나를 본다 (밥 달라는 얼굴). 이불이 앞에 있으므로 이불보다 먼저 그려 발과 배 아래가 이불에 가려진다
    // (2026-11-15 사용자 지적: 이불 뒤에 그렸는데 발이 이불 위로 뚫고 나와 보였다 → 순서를 바꾸고 3칸 내렸다)
    {
      const cx = 44, cy = 289, cat = '#9a97a4', catDk = '#6f6c7c', catLn = '#3a3348', catWh = '#ece5d6';
      const blink = (t % 5.2) < 0.18, ear = (t % 7.3) < 0.25 ? 1 : 0;
      const sway = Math.round(Math.sin(t * 1.6) * 2);
      // 꼬리: 몸 오른쪽에 바짝 세웠다 (밥 달라고 조를 때의 꼬리. 끝만 까딱인다)
      for (let a = 0; a < 16; a++) {
        const u = a / 15, curl = u > 0.7 ? (u - 0.7) * 10 : 0;
        S.rect(Math.round(cx + 11 + curl + (u > 0.6 ? sway * (u - 0.6) * 2.5 : 0)), Math.round(cy + 20 - u * 18), 3, 3, a % 5 < 2 ? catDk : cat);
      }
      S.ellipse(cx, cy + 14, 11, 13, catLn);
      S.ellipse(cx, cy + 14, 10, 12, cat);
      S.ellipse(cx, cy + 17, 5, 8, catWh);
      S.hline(cx - 9, cy + 10, 4, catDk); S.hline(cx + 6, cy + 10, 4, catDk); S.hline(cx - 10, cy + 14, 4, catDk); S.hline(cx + 7, cy + 14, 4, catDk);
      S.ellipse(cx - 4, cy + 26, 3.2, 2.2, catLn); S.ellipse(cx + 4, cy + 26, 3.2, 2.2, catLn);
      S.ellipse(cx - 4, cy + 25.5, 2.6, 1.8, catWh); S.ellipse(cx + 4, cy + 25.5, 2.6, 1.8, catWh);
      // 귀와 머리
      S.poly([[cx - 10, cy - 2], [cx - 9, cy - 13 - ear], [cx - 2, cy - 6]], catLn); S.poly([[cx + 10, cy - 2], [cx + 9, cy - 13], [cx + 2, cy - 6]], catLn);
      S.poly([[cx - 9, cy - 3], [cx - 8, cy - 11 - ear], [cx - 3, cy - 6]], cat); S.poly([[cx + 9, cy - 3], [cx + 8, cy - 11], [cx + 3, cy - 6]], cat);
      S.px(cx - 7, cy - 7, '#f2a0b0'); S.px(cx - 7, cy - 6, '#f2a0b0'); S.px(cx + 6, cy - 7, '#f2a0b0'); S.px(cx + 6, cy - 6, '#f2a0b0');
      S.ellipse(cx, cy, 10, 8.5, catLn);
      S.ellipse(cx, cy, 9, 7.5, cat);
      S.vline(cx - 2, cy - 7, 3, catDk); S.vline(cx, cy - 7, 4, catDk); S.vline(cx + 2, cy - 7, 3, catDk);
      S.hline(cx - 9, cy + 1, 3, catDk); S.hline(cx + 7, cy + 1, 3, catDk);
      S.ellipse(cx, cy + 3.5, 4, 2.6, catWh);
      if (blink) { S.hline(cx - 6, cy, 4, catLn); S.hline(cx + 3, cy, 4, catLn); }
      else {
        S.rect(cx - 6, cy - 2, 4, 4, '#b0d07e'); S.rect(cx + 3, cy - 2, 4, 4, '#b0d07e');
        S.rect(cx - 5, cy - 2, 2, 4, '#2a2233'); S.rect(cx + 4, cy - 2, 2, 4, '#2a2233');
        S.px(cx - 6, cy - 2, '#fffbe6'); S.px(cx + 3, cy - 2, '#fffbe6');
      }
      S.px(cx, cy + 2, '#de6f84'); S.px(cx - 1, cy + 4, catDk); S.px(cx + 1, cy + 4, catDk);
    }

    // 이불 (윗선을 따라 줄무늬가 무릎의 굴곡을 드러낸다)
    const quilt = winter ? ['#b0d07e', '#79b06a', '#4a8d5e', '#2e6b58'] : hot ? ['#f2ead8', '#dcd2bc', '#c0b49c', '#9a8e78'] : ['#c3c0ea', '#98a8cc', '#7484b0', '#56628f'];   // 겨울에는 두꺼운 초록 극세사 이불, 맑은 여름에는 얇은 베이지 홑이불
    for (let x = 0; x < W; x++) {
      const top = Math.round(quiltTop(x));
      for (let y = top; y < H; y++) {
        const d = y - top;
        let c = quilt[2];
        if (d < 1) c = quilt[0];
        else if (d < 3) c = quilt[1];
        else if ((d + 3) % 12 < 2) c = quilt[1];
        else if ((d + 3) % 12 === 2) c = quilt[3];
        S.px(x, y, c);
      }
    }
    S.line(106, 323, 101, 346, quilt[3]); S.line(107, 323, 114, 344, quilt[3]);
    S.line(46, 312, 39, 334, quilt[3]); S.line(175, 308, 182, 330, quilt[3]); S.line(22, 321, 20, 340, quilt[3]);
    for (let x = 0; x < W; x++) S.mul(x, Math.round(quiltTop(x)) - 2, 1, 2, 0.8); // 이불 너머 바닥에 진 그늘

    // 폰을 든 내 오른손 (잠옷 소매). 알람이 울리면 폰이 떨고 화면이 번쩍인다.
    // 오른손 한 손 쥐기: 손바닥은 폰 뒤, 네 손가락 끝은 폰 왼쪽 테두리로 넘어오고(검지가 위, 새끼가 아래로 갈수록 작다), 엄지는 화면 위
    {
      const ring = o && o.alarm != null ? !!o.alarm : (t % 9) < 4;
      const jig = ring && Math.floor(t * 14) % 2 ? 1 : 0, flash = ring && Math.floor(t * 5) % 2 === 0;
      const px0 = 120 + jig, py0 = 264, pw = 42, ph = 72;
      const skin = '#e8b796', skinHi = '#f4c49c', skinDk = '#d89a78', skinLn = '#b9785c';
      const P = { b: skin, hi: skinHi, dk: skinDk, ln: skinLn, nail: '#f9d9c0' };
      // 소매 (오른쪽 아래에서 올라온다)
      capsule(S, 176, 362, 212, 428, 18, '#7484b0');
      capsule(S, 175, 361, 211, 427, 16.5, '#ece5d6');
      for (let k = 0; k < 14; k++) { // 잠옷 줄무늬
        const ax = 175 + k * 2.8, ay = 361 + k * 5.2;
        S.line(ax - 15, ay + 8, ax + 15, ay - 8, '#98a8cc');
      }
      capsule(S, 168, 350, 174, 360, 15.5, '#98a8cc'); capsule(S, 167, 349, 173, 359, 14.5, '#ece5d6'); // 소매 끝단
      // 손목과 손바닥 (폰 뒤에서 받친다)
      capsule(S, 165, 334, 168, 348, 10.5, skinLn); capsule(S, 164, 333, 167, 347, 9.6, skin);
      S.ellipse(px0 + pw + 2, py0 + ph - 5, 13.5, 19, skinLn);
      S.ellipse(px0 + pw + 1, py0 + ph - 6, 12.6, 18, skin);
      S.ellipse(px0 + pw + 4, py0 + ph + 2, 7, 8, skinDk);
      S.line(px0 + pw + 7, py0 + ph - 3, px0 + pw + 12, py0 + ph + 8, skinDk);   // 엄지 밑동과 손바닥 사이 주름
      // 폰
      S.box(px0, py0, pw, ph, '#0d0b1a');
      S.box(px0 + 1, py0 + 1, pw - 2, ph - 2, '#2a2233');
      S.vline(px0 + 1, py0 + 3, ph - 6, '#544b5c');
      const sx = px0 + 3, sy = py0 + 5, sw = pw - 6, sh = ph - 11;
      S.L = 0;
      S.vgrad(sx, sy, sw, sh, [[0, '#2a2550'], [1, '#151228']]);
      S.rect(sx + sw - 8, sy + 2, 5, 2, '#9d97d6'); S.px(sx + 2, sy + 2, '#9d97d6'); S.px(sx + 4, sy + 2, '#9d97d6'); // 위쪽 표시
      S.digits(sx + 1, sy + 8, (o && o.clock) || '07:00', flash ? '#fcd58e' : '#fffbe6', 2);
      S.rect(sx + 10, sy + 22, 16, 2, '#6258a0');
      if (ring) { // 알람: 흔들리는 종과 두 버튼
        const bx = sx + 13 + (Math.floor(t * 10) % 2 ? 1 : -1), by2 = sy + 29;
        S.sprite(bx, by2, ['....y....', '...yyy...', '..yyyyy..', '..yhyyy..', '..yhyyy..', '.yyyyyyy.', 'yyyyyyyyy', '....o....', '...oo....'], { y: '#fcd58e', h: '#fffbe6', o: '#d39858' });
        const k = Math.floor(t * 5) % 2;
        S.px(bx - 3 - k, by2 + 1, '#fcd58e'); S.px(bx - 4 - k, by2 + 3, '#fcd58e'); S.px(bx + 11 + k, by2 + 1, '#fcd58e'); S.px(bx + 12 + k, by2 + 3, '#fcd58e');
        S.box(sx + 3, sy + 44, 13, 9, '#544b5c'); S.hline(sx + 6, sy + 48, 7, '#c3c0ea');
        S.box(sx + 20, sy + 44, 13, 9, '#e04855'); S.hline(sx + 23, sy + 48, 7, '#fffbe6');
      } else { // 밤사이 쌓인 알림 두 개
        for (let i = 0; i < 2; i++) {
          const y = sy + 28 + i * 14;
          S.box(sx + 2, y, sw - 4, 12, '#393268');
          S.rect(sx + 4, y + 3, 6, 6, i ? '#fcd58e' : '#e04855');
          S.hline(sx + 12, y + 3, 17, '#c3c0ea'); S.hline(sx + 12, y + 6, 11, '#7d74bd'); S.hline(sx + 12, y + 8, 14, '#7d74bd');
        }
        S.px(sx + 6, sy + 33, '#fffbe6'); S.px(sx + 7, sy + 32, '#fffbe6'); S.px(sx + 8, sy + 34, '#fffbe6'); // 증권 앱의 작은 차트
        S.rect(sx + 12, sy + sh - 4, 12, 1, '#7d74bd');
      }
      S.L = 1;
      if (ring) { // 떨리는 선
        const k = Math.floor(t * 7) % 2;
        S.px(px0 - 8 - k, py0 + 6, '#b02f45'); S.px(px0 - 10 - k, py0 + 10, '#b02f45'); S.px(px0 - 8 - k, py0 + 14, '#b02f45');
        S.px(px0 + pw + 7 + k, py0 + 6, '#b02f45'); S.px(px0 + pw + 9 + k, py0 + 10, '#b02f45'); S.px(px0 + pw + 7 + k, py0 + 14, '#b02f45');
      }
      // 폰 왼쪽 테두리로 넘어온 손가락 끝 넷: 테두리 위에 손톱이 보이고 둘째 마디는 폰 밖으로 (검지가 위, 새끼는 짧고 가늘다)
      for (let i = 0; i < 4; i++) {
        const fy = py0 + 19 + i * 12, r = [4.4, 4.4, 4.0, 3.4][i];
        finger(S, px0 - 10 + (i === 3 ? 3 : 0), fy + 1, px0 + 2, fy, r, true, P);
      }
      // 엄지: 손바닥 오른쪽 아래에서 화면 위로 올라와 끄기 버튼 위에 멈춰 있다 (마디 주름 둘, 손톱)
      finger(S, px0 + pw + 5, py0 + ph - 8, px0 + pw - 10, py0 + ph - 28, 5.2, true, P);
    }

    // 조명: 방 전체가 밝다. 창 둘레와 이불 위쪽에 아침 햇빛이 따뜻하게 얹힌다.
    const dim = snow || rain;   // 해 없는 아침의 방 안 빛 (눈·비 같음)
    lights.push({ x: 90, y: 300, r: 90, c: dim ? [0.06, 0.08, 0.14] : hot ? [0.3, 0.22, 0.06] : [0.22, 0.15, 0.02] });
    lights.push({ x: 97, y: 130, r: 130, c: dim ? [0.08, 0.1, 0.16] : hot ? [0.28, 0.24, 0.12] : [0.2, 0.16, 0.06] });   // 여름 아침은 해가 일찍 떠 더 세게 든다

    return { ambient: dim ? [0.8, 0.81, 0.9] : hot ? [0.9, 0.88, 0.9] : [0.84, 0.82, 0.86], lights, palette: hot ? (two ? PAL2_HOT : PAL_HOT) : summer ? (two ? PAL2_SU : PAL_SU) : autumn ? (two ? PAL2_AU : PAL_AU) : spring ? (two ? PAL2_SP : PAL_SP) : two ? PAL2 : PAL, dither: 5 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.wakeMorning = { w: W, h: H, draw, palette: PAL };
  root.PXScenes.wakeMorningTwo = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({ room: 'two' }, o)), palette: PAL2 };
  // 겨울 (2026-11-15): 이름 뒤에 Winter(겨울, 눈 없음)·Snow(눈 오는 아침). 투룸은 그 뒤에 Two(게임이 집 장면 이름 뒤에 Two를 붙인다)
  const withOpts = (opts, pal) => ({ w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, opts, o)), palette: pal });
  root.PXScenes.wakeMorningWinter = withOpts({ winter: true }, PAL);
  root.PXScenes.wakeMorningSnow = withOpts({ snow: true }, PAL);
  root.PXScenes.wakeMorningWinterTwo = withOpts({ winter: true, room: 'two' }, PAL2);
  root.PXScenes.wakeMorningSnowTwo = withOpts({ snow: true, room: 'two' }, PAL2);
  // 봄 (2026-11-15): 창밖 벚나무 가지(Spring)와 봄비 아침(RainSpring, 퇴근길 nightRainSpring과 같은 이름 규칙). 투룸은 그 뒤에 Two
  root.PXScenes.wakeMorningSpring = withOpts({ spring: true }, PAL);
  root.PXScenes.wakeMorningRainSpring = withOpts({ rain: true }, PAL);
  root.PXScenes.wakeMorningSpringTwo = withOpts({ spring: true, room: 'two' }, PAL2);
  root.PXScenes.wakeMorningRainSpringTwo = withOpts({ rain: true, room: 'two' }, PAL2);
  // 장마 (2026-11-16, 여름의 비 오는 아침): 벚나무 없는 비 오는 창, 굵은 비, 유리 아랫단의 김
  root.PXScenes.wakeMorningRainSummer = withOpts({ rain: true, summer: true }, PAL_SU);
  root.PXScenes.wakeMorningRainSummerTwo = withOpts({ rain: true, summer: true, room: 'two' }, PAL2_SU);
  // 맑은 여름 (2026-11-16): 얇은 홑이불, 센 아침 해, 유리의 매미
  root.PXScenes.wakeMorningSummer = withOpts({ hot: true }, PAL_HOT);
  root.PXScenes.wakeMorningSummerTwo = withOpts({ hot: true, room: 'two' }, PAL2_HOT);
  // 가을 (2026-11-16, 특별일 ginkgo): 창밖 은행나무 가지. 비 오는 아침은 젖은 잎과 빗줄기
  root.PXScenes.wakeMorningAutumn = withOpts({ autumn: true }, PAL_AU);
  root.PXScenes.wakeMorningRainAutumn = withOpts({ autumn: true, rain: true }, PAL_AU);
  root.PXScenes.wakeMorningAutumnTwo = withOpts({ autumn: true, room: 'two' }, PAL2_AU);
  root.PXScenes.wakeMorningRainAutumnTwo = withOpts({ autumn: true, rain: true, room: 'two' }, PAL2_AU);
})(typeof globalThis !== 'undefined' ? globalThis : this);
