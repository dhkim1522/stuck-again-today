// 장면: 낮의 회사, 창가 자리 (13시대). 195×422 도트. "풍부한 도트" 기준의 실내 낮 장면.
// 읽혀야 하는 것: 모니터에는 엑셀, 그 옆에 몰래 세워 둔 폰에는 주식 차트. 창밖은 눈부시게 맑다.
// 빛: 오른쪽 위 창에서 든 햇빛이 칸막이와 책상에 창 모양으로 떨어지고, 블라인드 살이 줄무늬를 만든다.
// 겹: 하늘 → 구름 → 먼 도시 → 건너편 빌딩(곤돌라, 옥상의 사람) → 창틀·블라인드·창턱 → 맞은편 자리와 지나가는 부장
//     → 칸막이와 그 위의 서류철 → 책상과 모니터 → 주인공과 의자.
// 이 그림은 사용자가 고른 판이다(2026-11-13). 검토를 받아 여러 군데 고친 판보다 이쪽이 낫다고 해서 되돌렸다. 더 다듬지 않는다.
// 시간대 (2026-11-14): 같은 그림에 빛만 바꿔 입힌다. morningOffice(아침), dayOffice(한낮, 고른 판 그대로), duskOffice(노을).
//   창은 남쪽을 본다. 아침에는 낮은 해가 왼쪽(동쪽)에서 비스듬히 들고, 건너편 유리 빌딩에 해가 비친다.
//   노을에는 해가 오른쪽 빌딩 옆에 걸려 건물이 실루엣이 되고, 칸막이와 주인공은 역광, 책상 양옆으로 주황빛이 길게 든다.
// 움직임: 구름, 비행기, 곤돌라, 옥상의 담배 연기, 부장, 맞은편 동료, 폰 차트, 엑셀 칸, 커피 김, 타자 치는 손, 햇빛 속 먼지, 본체 불빛.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const { clamp, SH, SH2, LEAF, tuft } = K;
  const W = 195, H = 422;
  const WX = 10, WY = 14, WW = 175, WH = 168;   // 창 (유리 안쪽)
  const BL = 34;    // 블라인드를 내린 높이
  const PY = 200;   // 칸막이 윗줄
  const DY = 268;   // 책상 윗면이 시작하는 줄
  const DE = 344;   // 책상 앞 모서리

  // ───────── 창밖 ─────────
  const SKY_KEYS = [[0, '#2458b6'], [0.35, '#3f80d4'], [0.7, '#72b0ea'], [1, '#bcdcf6']];
  function back(S, t, M) {
    S.col.set(M._sky || (M._sky = K.bandSky(W, H, M.sky, 18, 188)));
    if (M.sun) { // 해: 계단처럼 끊어 번지는 빛, 그 위에 동그란 해
      const [sx, sy] = M.sun;
      for (const [r, a] of [[58, 0.14], [44, 0.16], [31, 0.2], [20, 0.26], [13, 0.4]]) { S.A = a; S.disc(sx, sy, r, '#ffd27e'); }
      S.A = 1; S.disc(sx, sy, 8, '#ffe9a6'); S.disc(sx, sy, 6, '#fff8dc');
    }
    // 비행기 구름
    { const u = (t % 90) / 90, x = Math.round(-20 + u * 240), y = Math.round(78 - u * 30);
      for (let k = 2; k < 30; k++) { S.A = 0.8 * (1 - k / 30); S.px(x - k, Math.round(y + k * 0.125), M.trail); } S.A = 1; S.px(x, y, '#ffffff'); S.px(x - 1, y, M.trail === '#ffffff' ? '#dfe8f6' : M.trail); }
    const clouds = M._clouds || (M._clouds = M.clouds());
    for (const c of clouds) { const span = W + 220; K.blitCloud(S, c.c, ((c.x + t * c.v + 110) % span + span) % span - 110, c.y, M.cloudRamp); }
    tone(S, M.far);
    // 먼 산과 도시 세 겹 (멀수록 하늘색에 가깝다)
    for (let x = 0; x < W; x++) { const a = 150 - 12 * PX.vnoise(x / 40, 2.2, 3) - 4 * PX.vnoise(x / 11, 1.1, 4); for (let y = Math.round(a); y < 170; y++) S.px(x, y, y - a < 2 ? '#aecaf0' : '#a2c0ec'); }
    let far = M._far;
    if (!far) {
      far = M._far = [];
      for (const L of [{ base: 158, n: 16, h: [8, 30], c: ['#9bb9e7', '#bcd3f1', '#86a7de'], seed: 5 }, { base: 170, n: 12, h: [12, 44], c: ['#7f9fda', '#a8c3ec', '#6a8bcd'], seed: 6 }, { base: 184, n: 9, h: [14, 40], c: ['#6585c8', '#93b0e2', '#5071b8'], seed: 7 }]) {
        const r = rng(L.seed);
        far.push(['r', 0, L.base - 4, W, 60, L.c[0]]);
        for (let i = 0; i < L.n; i++) {
          const w = 7 + (r() * 9 | 0), x = Math.round((i + r() * 0.8) * (W / L.n)) - 3, h = L.h[0] + (r() * (L.h[1] - L.h[0]) | 0), y = L.base - h;
          far.push(['r', x, y, w, h + 60, L.c[0]], ['r', x, y, 2, h + 60, L.c[1]], ['r', x + w - 1, y, 1, h + 60, L.c[2]], ['r', x, y, w, 1, L.c[1]]);
          for (let yy = y + 3; yy < L.base + 30; yy += 3) for (let xx = x + 3; xx < x + w - 1; xx += 2) if (r() < 0.7) far.push(['r', xx, yy, 1, 1, L.c[2]]);
          if (r() < 0.4) far.push(['r', x + (w >> 1), y - 5, 1, 5, L.c[2]]);
          if (r() < 0.3) far.push(['r', x + 1, y - 3, w - 3, 3, L.c[0]], ['r', x + 1, y - 3, w - 3, 1, L.c[1]]);
        }
      }
      // 타워 크레인
      far.push(['r', 96, 126, 1, 34, '#6a8bcd'], ['r', 84, 128, 30, 1, '#6a8bcd'], ['r', 108, 129, 1, 5, '#6a8bcd'], ['r', 95, 124, 3, 2, '#e8788a']);
    }
    for (const f of far) S.rect(f[1], f[2], f[3], f[4], f[5]);
    tone(S, null);
    if (M.mist) for (const [y, hgt, a] of M.mist.bands) { S.A = a; S.rect(0, y, W, hgt, M.mist.c); S.A = 1; }   // 아침 안개: 먼 도시의 발치를 띠로 덮는다
    tone(S, M.near);

    // 건너편 유리 빌딩 (오른쪽): 하늘이 비치는 창, 옥상 간판, 창 닦는 곤돌라
    const TX = 120, TT = 74;
    S.rect(TX, TT, 70, 134, '#5b80c2'); S.rect(TX, TT, 4, 134, '#a9c6ee'); S.vline(TX + 4, TT, 134, '#7fa2da'); S.hline(TX, TT, 70, '#d6e6f8');
    for (let y = TT + 6; y < 192; y += 9) {
      S.hline(TX + 5, y + 7, 65, '#46689f'); S.hline(TX + 5, y + 8, 65, '#6a8cc8');
      for (let x = TX + 7; x < 190; x += 10) {
        const hv = hash2(x, y);
        S.rect(x, y, 8, 7, hv < 0.16 ? '#cfe4f8' : hv < 0.5 ? '#8fb4e6' : '#7aa0da');
        S.hline(x, y, 8, '#dcecfa'); S.vline(x, y, 7, hv < 0.5 ? '#b8d4f2' : '#9cc0ea'); S.hline(x, y + 6, 8, '#5878b8');
        if (hv > 0.9) { S.rect(x + 2, y + 2, 4, 5, '#e8d8a8'); S.px(x + 4, y + 3, '#8a6a58'); }                 // 불 켠 사무실
      }
    }
    S.rect(TX + 8, TT - 15, 50, 13, '#f4f6fa'); S.frame(TX + 8, TT - 15, 50, 13, '#3c5490'); K.text(S, TX + 12, TT - 13, '달빛증권', '#2a4a9c', 'b');
    S.vline(TX + 14, TT - 2, 2, '#3c5490'); S.vline(TX + 50, TT - 2, 2, '#3c5490');
    S.vline(TX + 64, TT - 22, 22, '#5071b8'); S.px(TX + 64, TT - 23, Math.floor(t * 1.5) & 1 ? '#ff6a78' : '#b05868');
    { // 곤돌라: 천천히 오르내린다
      const gy = Math.round(122 + Math.sin(t * 0.12) * 28), gx = TX + 26;
      S.vline(gx, TT, gy - TT, '#34508a'); S.vline(gx + 15, TT, gy - TT, '#34508a');
      S.rect(gx - 1, gy, 18, 6, '#f2c230'); S.hline(gx - 1, gy, 18, '#fbe27a'); S.hline(gx - 1, gy + 5, 18, '#b88a1c'); for (let k = 0; k < 4; k++) S.vline(gx + 1 + k * 5, gy + 1, 4, '#b88a1c');
      for (const [px, c] of [[gx + 3, '#3f78c8'], [gx + 10, '#d8454c']]) { S.rect(px, gy - 6, 3, 6, c); S.rect(px, gy - 9, 3, 3, '#f0c098'); S.hline(px, gy - 10, 3, '#f2c230'); }
      const wipe = Math.floor(t * 2) & 1; S.px(gx + 2 - wipe, gy - 5, '#f0c098'); S.px(gx + 13 + wipe, gy - 6, '#f0c098');
    }
    // 건너편 낮은 건물 (왼쪽): 옥상에 나와 쉬는 사람
    const LY = 136;
    S.rect(0, LY, 72, 60, '#dccbb6'); S.rect(0, LY, 72, 3, '#f4e8d4'); S.rect(67, LY, 5, 60, '#b29c8e'); S.hline(0, LY + 3, 67, '#c4b29e');
    for (let y = LY + 9; y < 192; y += 12) for (let x = 5; x < 62; x += 12) { S.rect(x, y, 9, 8, '#4a6498'); S.hline(x, y, 9, '#9cbce4'); S.vline(x, y, 8, '#7a9cd0'); S.vline(x + 4, y, 8, '#3a5288'); S.rect(x - 1, y + 8, 11, 1, '#f4e8d4'); if (hash2(x, y) < 0.25) S.rect(x + 5, y + 1, 4, 7, '#e8dcc8'); }
    S.rect(0, LY - 5, 72, 5, '#c9b8a4'); for (let x = 1; x < 72; x += 4) S.vline(x, LY - 9, 4, '#8a7c78'); S.hline(0, LY - 9, 72, '#a09088');               // 난간
    S.box(44, LY - 22, 15, 14, '#3f78c8'); S.vline(45, LY - 20, 10, '#7fb0ec'); S.vline(57, LY - 20, 11, '#2a569e'); S.hline(46, LY - 22, 11, '#9cc4f0');   // 물탱크
    S.rect(6, LY - 15, 13, 7, '#e9e8e2'); S.hline(6, LY - 15, 13, '#ffffff'); S.disc(10, LY - 11, 2.4, '#5a5e80'); S.rect(22, LY - 15, 13, 7, '#e9e8e2'); S.hline(22, LY - 15, 13, '#ffffff'); S.disc(26, LY - 11, 2.4, '#5a5e80');
    { const px = 63; S.rect(px, LY - 17, 3, 8, '#f4f2ea'); S.rect(px, LY - 9, 3, 4, '#34385a'); S.rect(px, LY - 20, 3, 3, '#e0a078'); S.hline(px, LY - 21, 3, '#221e36'); S.px(px + 3, LY - 16, '#e0a078');   // 쉬러 나온 사람
      for (let k = 0; k < 4; k++) { const u = (t * 0.25 + k / 4) % 1; S.A = 0.6 * (1 - u); S.px(px + 4 + Math.round(u * 5 + Math.sin(u * 7 + k) * 1.5), LY - 18 - Math.round(u * 12), '#f4f6fa'); } S.A = 1; }
    tuft(S, 31, 78, 192, 9, 10, K.LEAF_FAR, 26); tuft(S, 32, 96, 195, 10, 8, K.LEAF_FAR, 24); tuft(S, 33, 110, 196, 7, 6, K.LEAF_FAR, 14);
    tone(S, null);
    if (M.outside) M.outside(S, t, TX, TT, LY);
    if (M.season) M.season(S, t, M);   // 계절 덧입히기 (봄: 건물 사이 길가의 벚나무, 유리 앞을 지나는 꽃잎)
  }

  // ───────── 창틀과 블라인드 (유리 자리는 비워 둔다) ─────────
  function getFrame(M) {
    if (M._frame) return M._frame;
    const B = M._frame = K.layer(W, H);
    B.L = 1;
    B.rect(0, 0, W, PY, '#e8e3da');
    for (let y = 0; y < PY; y++) for (let x = 0; x < W; x++) if (hash2(x * 3, y * 5) < 0.03) B.px(x, y, '#ddd7cd');
    B.rect(WX - 4, WY - 4, WW + 8, WH + 8, '#f6f4ee'); B.frame(WX - 4, WY - 4, WW + 8, WH + 8, '#b4b2be'); B.hline(WX - 3, WY - 3, WW + 6, '#ffffff'); B.vline(WX - 3, WY - 3, WH + 6, '#ffffff');
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) { const i = y * W + x; B.lit[i] = 0; B.col[i * 3] = B.col[i * 3 + 1] = B.col[i * 3 + 2] = 0; }
    for (const mx of [WX + 57, WX + 116]) { B.rect(mx, WY, 3, WH, '#f6f4ee'); B.vline(mx + 2, WY, WH, '#b4b2be'); B.vline(mx, WY, WH, '#ffffff'); }
    B.frame(WX - 1, WY - 1, WW + 2, WH + 2, '#9a98a8');
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) { const k = (x + y * 0.8) % 61; if (k < 3) { B.A = 0.15; B.px(x, y, '#ffffff'); } else if (k > 7 && k < 8.5) { B.A = 0.09; B.px(x, y, '#ffffff'); } }
    B.A = 1;
    // 블라인드: 조금만 내렸다. 살마다 윗면은 밝고 아랫면은 그늘진다.
    for (let y = WY; y < WY + BL; y += 4) { B.rect(WX, y, WW, 3, '#f1ecdf'); B.hline(WX, y, WW, '#fffdf4'); B.hline(WX, y + 2, WW, '#c8c0b2'); for (let x = WX; x < WX + WW; x++) if (hash2(x, y) < 0.05) B.px(x, y + 1, '#e4dece'); }
    B.rect(WX, WY + BL, WW, 3, '#d6cfc2'); B.hline(WX, WY + BL, WW, '#f1ecdf'); B.hline(WX, WY + BL + 2, WW, '#a09a98');
    for (const cx of [WX + 28, WX + 88, WX + 146]) B.vline(cx, WY, BL, '#b8b0a4');
    B.vline(WX + WW - 5, WY + BL, 70, '#ece6da'); B.rect(WX + WW - 6, WY + BL + 70, 3, 6, '#c4bdb0'); B.px(WX + WW - 5, WY + BL + 76, '#8e8884');
    // 창턱
    B.rect(WX - 6, WY + WH + 4, WW + 12, 5, '#f4f1ea'); B.hline(WX - 6, WY + WH + 4, WW + 12, '#ffffff'); B.hline(WX - 6, WY + WH + 8, WW + 12, '#a4a2b0');
    B.mul(0, WY + WH + 9, W, 3, SH2);
    // 창턱 위: 선인장, 다육이, 텀블러
    const sy = WY + WH + 4;
    const cx0 = 60;
    B.rect(cx0, sy - 7, 9, 7, '#c8683e'); B.hline(cx0, sy - 7, 9, '#e08a54'); B.vline(cx0 + 8, sy - 6, 6, '#964a34');
    B.box(cx0 + 2, sy - 19, 5, 12, '#3a7a48'); B.vline(cx0 + 3, sy - 18, 10, '#5a9a58'); B.rect(cx0 - 1, sy - 14, 3, 2, '#3a7a48'); B.vline(cx0 - 1, sy - 16, 3, '#3a7a48'); B.rect(cx0 + 7, sy - 12, 3, 2, '#3a7a48'); B.vline(cx0 + 9, sy - 15, 4, '#3a7a48'); B.px(cx0 + 4, sy - 20, '#f47a8c');
    B.rect(cx0 + 16, sy - 5, 8, 5, '#eae6dc'); B.hline(cx0 + 16, sy - 5, 8, '#ffffff'); tuft(B, 61, cx0 + 20, sy - 7, 4, 2, ['#3a7a58', '#58a070', '#8ac890', '#b8e0b0'], 7);
    B.rect(cx0 + 30, sy - 12, 6, 12, '#3f6fd8'); B.vline(cx0 + 30, sy - 12, 12, '#7aa0f0'); B.vline(cx0 + 35, sy - 11, 11, '#2a4a9c'); B.rect(cx0 + 30, sy - 14, 6, 2, '#2c2a44');
    if (M.wall) M.wall(B, sy);
    return B;
  }

  // ───────── 맞은편 자리, 지나가는 부장 ─────────
  function across(S, t, M) {
    tone(S, M.people);
    // 부장: 칸막이 뒤 통로를 지나간다. 이쪽을 흘끗 본다.
    const per = 21, u = (t % per) / per;
    if (u < 0.42) {
      const x = Math.round(-26 + (u / 0.42) * (W + 50)), bob = Math.floor(t * 4) & 1, y = 164 + bob;
      S.ellipse(x, y + 36, 18, 14, '#2c3250'); S.rect(x - 16, y + 30, 32, 20, '#2c3250'); S.line(x - 17, y + 32, x - 12, y + 25, '#454c70'); S.line(x + 17, y + 32, x + 12, y + 25, '#1c2038');
      S.rect(x - 3, y + 21, 7, 5, '#c89a80'); S.poly([[x - 5, y + 24], [x + 6, y + 24], [x + 1, y + 34]], '#f2f0ea'); S.vline(x, y + 26, 9, '#8a3040'); S.px(x + 1, y + 27, '#b04860');
      S.ellipse(x, y + 11, 10, 11, '#dcae8e'); S.rect(x + 6, y + 6, 4, 12, '#c89a80');
      S.ellipse(x - 2, y + 5, 9, 4.4, '#3a3448'); S.rect(x - 10, y + 5, 4, 10, '#3a3448'); S.rect(x + 7, y + 6, 3, 6, '#3a3448');
      S.hline(x - 4, y + 1, 9, '#e8c0a0'); S.hline(x - 2, y, 5, '#f4d4b8');                                        // 훤한 정수리
      S.rect(x - 8, y + 10, 6, 4, '#2c2a44'); S.rect(x + 1, y + 10, 6, 4, '#2c2a44'); S.hline(x - 2, y + 11, 3, '#2c2a44'); S.rect(x - 7, y + 11, 4, 2, '#cfe4f8'); S.rect(x + 2, y + 11, 4, 2, '#cfe4f8');   // 안경
      S.px(x - 5 + (u > 0.2 ? 2 : 0), y + 12, '#2c2a44'); S.px(x + 4 + (u > 0.2 ? 1 : 0), y + 12, '#2c2a44');
      S.hline(x - 2, y + 18, 5, '#9a6a58'); S.px(x - 3, y + 17, '#9a6a58');
    }
    // 맞은편 동료: 자기 모니터 너머로 눈만 보인다. 가끔 이쪽을 흘끗 본다.
    const peek = (t % 9) > 7.6, hy = PY - 30 - (peek ? 2 : 0);
    S.ellipse(165, hy + 8, 8, 9, '#f0c8a4'); S.ellipse(165, hy + 4, 8.4, 6, '#5a3a30'); S.rect(157, hy + 4, 3, 9, '#5a3a30'); S.rect(171, hy + 4, 3, 9, '#5a3a30');
    S.disc(166, hy - 3, 3.4, '#5a3a30'); S.px(165, hy - 5, '#8a5a48'); S.hline(160, hy + 2, 6, '#7a5244');
    S.px(162 + (peek ? -1 : 0), hy + 10, '#2c2a44'); S.px(168 + (peek ? -1 : 0), hy + 10, '#2c2a44'); S.hline(161, hy + 8, 3, '#5a3a30'); S.hline(167, hy + 8, 3, '#5a3a30');
    S.rect(152, PY - 20, 27, 18, '#3a3c58'); S.hline(152, PY - 20, 27, '#6a6c8c'); S.vline(152, PY - 20, 18, '#55587a'); S.vline(178, PY - 19, 17, '#26283e'); S.rect(163, PY - 13, 4, 3, '#8e90a8'); S.rect(162, PY - 2, 6, 2, '#2c2e44');
    tone(S, null);
  }

  // ───────── 칸막이, 책상, 모니터, 주인공 ─────────
  function getFront(M) {
    if (M._front) return M._front;
    const B = M._front = K.layer(W, H);
    B.L = 1;
    // 칸막이
    B.rect(0, PY, W, DY - PY, '#6d86b2');
    for (let y = PY + 3; y < DY; y++) for (let x = 0; x < W; x++) { if (((x + y) & 1) === 0 && hash2(x, y) < 0.5) B.px(x, y, '#667fac'); else if (hash2(x * 7, y * 3) < 0.04) B.px(x, y, '#7b93bc'); }
    B.rect(0, PY, W, 3, '#e1e3ea'); B.hline(0, PY, W, '#ffffff'); B.hline(0, PY + 2, W, '#9698ae');
    for (const x of [46, 150]) { B.vline(x, PY + 3, DY - PY - 3, '#566e9c'); B.vline(x + 1, PY + 3, DY - PY - 3, '#8098c4'); }
    B.rect(0, DY - 4, W, 4, '#5a7098'); B.hline(0, DY - 4, W, '#8098c4');
    // 칸막이 위 서류철
    const bind = [['#3f6fd8', 6], ['#3f6fd8', 6], ['#d8454c', 5], ['#f2f0ea', 6], ['#2f8a5c', 7], ['#e8a030', 5], ['#4a4e62', 6]];
    let bx = 2;
    bind.forEach(([c, w], i) => { const h = 21 + (i % 3) * 2, y = PY - h; B.rect(bx, y, w, h, c); B.vline(bx, y, h, '#ffffff'); B.vline(bx + w - 1, y, h, '#2c2a44'); B.rect(bx + 1, y + 4, w - 2, 7, '#fbf8f0'); B.hline(bx + 2, y + 6, w - 4, '#8a8898'); B.disc(bx + w / 2 - 0.5, y + h - 4, 1, '#2c2a44'); bx += w; });
    B.poly([[bx, PY], [bx + 2, PY - 20], [bx + 7, PY - 19], [bx + 6, PY]], '#c8d4ea'); B.line(bx + 2, PY - 20, bx, PY, '#ffffff');   // 기대 세운 파일
    // 칸막이에 꽂은 것: 달력(월급날), 내려가는 실적 그래프, 쪽지, 사진, 사원증
    B.mul(9, PY + 10, 31, 37, SH2);
    B.rect(8, PY + 7, 30, 38, '#fbf8f0'); B.rect(8, PY + 7, 30, 13, '#d8454c');
    if (M.winter || M.month) { const mon = M.winter ? '12월' : M.month; K.text(B, 8 + Math.floor((30 - K.textW(mon, 's')) / 2), PY + 9, mon, '#fffaea', 's'); }   // 겨울 판은 12월, 봄 판은 4월
    else { K.text(B, 13, PY + 9, '6', '#fffaea', 's'); K.text(B, 20, PY + 9, '월', '#fffaea', 's'); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) B.px(11 + c * 5, PY + 24 + r * 5, c === 5 ? '#d8454c' : '#9a98a8');
    B.frame(24, PY + 32, 5, 5, '#d8454c'); B.px(26, PY + 34, '#d8454c'); B.px(22, PY + 6, '#e8b830'); B.px(23, PY + 6, '#b88a1c');
    B.mul(159, PY + 9, 33, 22, SH2);
    B.rect(158, PY + 8, 32, 21, '#fbf8f0'); B.frame(158, PY + 8, 32, 21, '#b8b6c4');
    for (let k = 0; k < 4; k++) B.hline(161, PY + 12 + k * 4, 26, '#e4e2ea');
    { let ly = PY + 12; for (let x = 0; x < 25; x++) { const ny = PY + 12 + Math.round(x * 0.5 + Math.sin(x * 0.9) * 1.6); B.vline(161 + x, Math.min(ly, ny), Math.abs(ny - ly) + 1, '#3f6fd8'); ly = ny; } B.px(186, PY + 25, '#d8454c'); B.px(185, PY + 26, '#d8454c'); B.px(187, PY + 26, '#d8454c'); }
    B.px(174, PY + 7, '#d8454c');
    B.rect(172, PY + 33, 22, 14, '#fbe27a'); B.hline(172, PY + 46, 22, '#d8b840'); K.text(B, 174, PY + 35, '퇴근', '#6a5a20', 's'); B.px(183, PY + 32, '#d8454c');
    B.rect(153, PY + 31, 12, 10, '#f8a8b8'); B.hline(153, PY + 40, 12, '#d87a90'); B.hline(155, PY + 34, 8, '#8a4a60'); B.hline(155, PY + 37, 6, '#8a4a60');
    B.rect(4, PY + 48, 15, 12, '#fbf8f0'); B.rect(5, PY + 49, 13, 8, '#7fb0e0'); B.rect(5, PY + 54, 13, 3, '#6aa060'); B.px(15, PY + 50, '#fbe27a'); B.px(9, PY + 53, '#e8dcc8'); B.px(10, PY + 53, '#e8dcc8');
    B.vline(34, PY + 46, 6, '#3f6fd8'); B.rect(29, PY + 52, 11, 14, '#fbf8f0'); B.frame(29, PY + 52, 11, 14, '#9a98a8'); B.rect(32, PY + 55, 5, 5, '#f0c098'); B.rect(32, PY + 54, 5, 2, '#221e36'); B.hline(31, PY + 62, 7, '#3f6fd8'); B.rect(32, PY + 60, 5, 1, '#ee8430');
    // 칸막이 끝에 걸어 둔 화분의 덩굴
    B.rect(184, PY - 9, 10, 9, '#eae6dc'); B.hline(184, PY - 9, 10, '#ffffff'); B.vline(193, PY - 8, 8, '#b8b4ac');
    tuft(B, 71, 189, PY - 12, 6, 4, LEAF, 12);
    for (const [vx, vl] of [[185, 16], [189, 24], [193, 12]]) for (let k = 0; k < vl; k += 3) { B.px(vx + ((k / 3) & 1), PY + 2 + k, LEAF[4]); B.px(vx + ((k / 3) & 1) + (k % 2 ? 1 : -1), PY + 3 + k, LEAF[6]); }

    // 책상 윗면
    B.rect(0, DY, W, DE - DY, '#eadfca');
    for (let y = DY; y < DE; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 9 + 2); if (hv < 0.04) B.px(x, y, '#dfd3bc'); else if (hv > 0.97) B.px(x, y, '#f4ebd8'); }
    for (let y = DY + 9; y < DE; y += 17) for (let x = 0; x < W; x++) if (hash2(x >> 3, y) < 0.6) B.px(x, y + (hash2(x >> 4, y + 1) < 0.3 ? 1 : 0), '#e0d4bc');
    B.mul(0, DY, W, 3, SH2);
    B.rect(0, DE, W, 5, '#c8b898'); B.hline(0, DE, W, '#f6eedc'); B.hline(0, DE + 4, W, '#8a7c70');
    // 책상 밑: 본체, 서랍
    B.rect(0, DE + 5, W, H - DE - 5, '#3c4060');
    for (let y = DE + 5; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x * 3 + 5, y * 7) < 0.1) B.px(x, y, '#444968');
    B.mul(0, DE + 5, W, 8, [0.7, 0.72, 0.85]);
    B.rect(8, DE + 10, 26, 60, '#2a2c44'); B.vline(8, DE + 10, 60, '#44466a'); B.hline(8, DE + 10, 26, '#55587e'); for (let k = 0; k < 5; k++) B.hline(12, DE + 22 + k * 3, 18, '#1c1e34');
    B.rect(152, DE + 8, 40, 66, '#b8b4ac'); B.vline(152, DE + 8, 66, '#dcd8ce'); B.hline(152, DE + 8, 40, '#dcd8ce'); B.hline(152, DE + 28, 40, '#8e8a84'); B.rect(166, DE + 16, 12, 2, '#6e6a68'); B.rect(166, DE + 36, 12, 2, '#6e6a68');

    // 모니터
    B.mul(62, DY + 2, 84, 5, SH);
    B.rect(88, DY - 10, 20, 12, '#3c3e5a'); B.vline(88, DY - 10, 12, '#5a5c7c'); B.rect(76, DY + 1, 44, 4, '#44466a'); B.hline(76, DY + 1, 44, '#7072a0');
    B.rect(48, PY - 6, 100, 70, '#262840'); B.hline(48, PY - 6, 100, '#4a4c6c'); B.vline(48, PY - 6, 70, '#3a3c5a'); B.rect(48, PY + 60, 100, 4, '#1c1e34'); B.vline(147, PY - 5, 68, '#16182c');
    B.px(98, PY + 61, '#6ae090');
    const sx = 51, sy = PY - 3, sw = 94, sh = 61;
    B.rect(sx, sy, sw, sh, '#fbfcf8');
    B.rect(sx, sy, sw, 5, '#2f8a5c'); B.hline(sx + 2, sy + 2, 14, '#bfe6cc'); B.px(sx + sw - 3, sy + 2, '#ffffff'); B.px(sx + sw - 6, sy + 2, '#bfe6cc'); B.px(sx + sw - 9, sy + 2, '#bfe6cc');
    B.rect(sx, sy + 5, sw, 4, '#e8ece6'); for (let k = 0; k < 9; k++) B.rect(sx + 2 + k * 6, sy + 6, 4, 2, k === 2 ? '#2f8a5c' : '#b8beb8');
    B.rect(sx, sy + 9, 6, sh - 9, '#eef0ec');
    for (let y = sy + 13; y < sy + sh; y += 5) B.hline(sx, y, sw, '#dfe3dc');
    for (let x = sx + 6; x < sx + sw; x += 13) B.vline(x, sy + 9, sh - 9, '#dfe3dc');
    const r = rng(8);
    for (let ry = 0; ry < 9; ry++) for (let cx = 0; cx < 4; cx++) { const q = r(); if (q < 0.8) B.hline(sx + 8 + cx * 13, sy + 11 + ry * 5, 3 + (q * 9 | 0), cx === 0 ? '#3a3c58' : q < 0.15 ? '#d8454c' : '#70748c'); }
    B.rect(sx + 6, sy + 9, sw - 6, 4, '#d6ecd8'); for (let cx = 0; cx < 7; cx++) B.hline(sx + 8 + cx * 13, sy + 10, 7, '#2f8a5c');
    B.rect(sx + 60, sy + 26, 31, 26, '#ffffff'); B.frame(sx + 60, sy + 26, 31, 26, '#b8beb8');
    [9, 13, 7, 16, 11].forEach((hh, k) => B.rect(sx + 63 + k * 5, sy + 49 - hh, 3, hh, k === 3 ? '#e8a030' : '#4a8ad8'));
    B.rect(sx, sy + sh - 4, sw, 4, '#e8ece6'); B.rect(sx + 2, sy + sh - 3, 16, 2, '#ffffff'); B.rect(sx + 20, sy + sh - 3, 12, 2, '#cfd4cc');
    for (let y = sy; y < sy + sh; y++) for (let x = sx; x < sx + sw; x++) { const k = (x + y * 0.9) % 53; if (k < 2.5) { B.A = 0.2; B.px(x, y, '#cfe4ff'); } }
    B.A = 1;
    B.rect(52, PY + 57, 9, 9, '#f8a8b8'); B.hline(52, PY + 65, 9, '#d87a90'); B.hline(54, PY + 60, 5, '#8a4a60'); B.hline(54, PY + 62, 4, '#8a4a60');          // 모니터에 붙인 쪽지
    B.rect(135, PY + 56, 10, 10, '#a8e0c0'); B.hline(135, PY + 65, 10, '#70b890'); B.hline(137, PY + 59, 6, '#3a6a58'); B.hline(137, PY + 62, 4, '#3a6a58');

    // 왼쪽: 화분, 서류 더미, 머그잔, 과자
    B.mul(5, DY + 18, 26, 4, SH);
    B.rect(8, DY + 4, 16, 3, '#d8814a'); B.hline(8, DY + 4, 16, '#f0a868'); B.rect(10, DY + 7, 12, 12, '#c06a3c'); B.vline(10, DY + 7, 12, '#e08a54'); B.vline(21, DY + 7, 12, '#8e4a30');
    tuft(B, 51, 16, DY - 8, 11, 12, LEAF, 42);
    B.mul(26, DY + 40, 36, 4, SH);
    for (let k = 0; k < 5; k++) { B.rect(24 + (k & 1), DY + 36 - k * 3, 34, 3, k === 2 ? '#f4e8b8' : '#fbfaf4'); B.hline(24 + (k & 1), DY + 38 - k * 3, 34, '#b9b6c0'); }
    B.hline(28, DY + 26, 20, '#9a98a8'); B.hline(28, DY + 28, 14, '#9a98a8'); B.rect(50, DY + 24, 5, 5, '#d8454c'); B.line(30, DY + 22, 44, DY + 20, '#3f6fd8'); B.px(45, DY + 20, '#2c2a44');
    B.mul(34, DY + 61, 16, 3, SH);
    B.rect(32, DY + 47, 13, 14, '#f6f4ee'); B.vline(32, DY + 47, 14, '#ffffff'); B.vline(44, DY + 48, 13, '#c4c2cc'); B.hline(33, DY + 47, 11, '#6a4030'); B.hline(33, DY + 48, 11, '#8a5a40');
    B.rect(45, DY + 50, 3, 2, '#f6f4ee'); B.rect(47, DY + 52, 2, 5, '#f6f4ee'); B.rect(45, DY + 57, 3, 2, '#dcdae0'); B.rect(35, DY + 53, 6, 4, '#3f78c8');
    B.mul(8, DY + 58, 20, 3, SH);
    B.rect(6, DY + 50, 20, 8, '#c8303c'); B.hline(6, DY + 50, 20, '#f06a70'); B.rect(11, DY + 52, 10, 4, '#f6d24c'); B.vline(6, DY + 50, 8, '#f8f0e0'); B.vline(25, DY + 50, 8, '#8a2030');     // 과자
    B.rect(8, DY + 64, 14, 2, '#e8d8a0'); B.rect(8, DY + 66, 14, 1, '#b8a868'); B.rect(10, DY + 62, 3, 2, '#d8454c');                                               // 믹스커피 봉지
    // 오른쪽: 세워 둔 폰(화면은 draw에서), 볼펜통, 마우스, 돼지 저금통, 메모지
    B.mul(153, DY + 12, 22, 4, SH);
    B.rect(150, DY - 26, 21, 38, '#1c1e34'); B.hline(150, DY - 26, 21, '#4a4c6c'); B.vline(150, DY - 26, 38, '#3a3c5a'); B.rect(148, DY + 8, 25, 5, '#70748c'); B.hline(148, DY + 8, 25, '#a0a4b8');
    for (let k = 0; k < 14; k++) B.px(160 + Math.round(Math.sin(k * 0.5) * 2), DY + 13 + k, '#f2f0ea');                                                           // 충전 줄
    B.mul(178, DY + 26, 14, 3, SH);
    B.rect(177, DY + 8, 13, 18, '#4a5068'); B.vline(177, DY + 8, 18, '#70768e'); B.hline(177, DY + 8, 13, '#2c3048');
    B.vline(180, DY - 2, 10, '#d8454c'); B.vline(183, DY - 5, 13, '#3f78c8'); B.vline(186, DY - 1, 9, '#e8b830'); B.px(183, DY - 6, '#1c1e34'); B.rect(188, DY, 2, 8, '#2f8a5c');
    B.mul(146, DY + 50, 12, 3, SH);
    B.box(145, DY + 36, 10, 14, '#f0eef2'); B.vline(150, DY + 37, 4, '#b8b6c4'); B.hline(146, DY + 49, 8, '#a8a6b4'); B.vline(145, DY + 38, 10, '#ffffff');
    B.mul(166, DY + 60, 24, 4, SH);
    B.ellipse(177, DY + 51, 11, 8, '#f6a0b4'); B.ellipse(174, DY + 48, 6, 4, '#fbc4d0'); B.rect(186, DY + 49, 5, 5, '#f6a0b4'); B.px(188, DY + 51, '#c86a84'); B.px(190, DY + 51, '#c86a84');
    B.rect(169, DY + 57, 3, 4, '#d87a94'); B.rect(180, DY + 57, 3, 4, '#d87a94'); B.poly([[170, DY + 44], [172, DY + 40], [175, DY + 44]], '#f6a0b4'); B.px(183, DY + 47, '#2c2a44'); B.hline(174, DY + 43, 5, '#8a4a60');
    B.rect(160, DY + 64, 12, 9, '#fbe27a'); B.hline(160, DY + 72, 12, '#d8b840'); B.hline(162, DY + 67, 7, '#8a7a30'); B.hline(162, DY + 69, 5, '#8a7a30');
    if (M.desk) M.desk(B);   // 계절 소품 (여름: 아이스커피, 책상 선풍기)
    // 자판
    B.mul(58, DY + 52, 82, 4, SH);
    B.rect(56, DY + 34, 82, 18, '#e4e2e8'); B.hline(56, DY + 34, 82, '#ffffff'); B.hline(56, DY + 51, 82, '#9a98a8');
    for (let ry = 0; ry < 4; ry++) for (let kx = 0; kx < 19; kx++) { B.rect(58 + kx * 4 + (ry & 1), DY + 36 + ry * 4, 3, 3, '#f8f8fa'); B.px(60 + kx * 4 + (ry & 1), DY + 38 + ry * 4, '#b8b6c4'); }

    // 창으로 든 햇빛: 창 모양으로 떨어지고, 블라인드 살과 창살이 그림자를 만든다
    const c = B.col;
    for (let y = PY + 3; y < DE; y++) for (let x = 0; x < W; x++) {
      if ((x >= 51 && x < 145 && y < PY + 58) || (x >= 150 && x < 171 && y < DY + 12 && (!M.light || y >= DY - 26))) continue;   // 스스로 빛나는 화면은 그대로
      const u = x + (y - PY) * 0.5, v = y - PY, j = (y * W + x) * 3;
      if (M.light) { const q = M.light(x, y, u, v); c[j] = Math.min(255, c[j] * q[0] + q[3]); c[j + 1] = Math.min(255, c[j + 1] * q[1] + q[4]); c[j + 2] = Math.min(255, c[j + 2] * q[2] + q[5]); continue; }
      const inLight = u > 70 && u < 216 && ((u - 70) % 49) > 3;                                    // 창살 그림자
      const slat = v < 22 && ((v + x * 0.2) % 6) < 2.4;                                            // 블라인드 살
      if (inLight && !slat) { c[j] = Math.min(255, c[j] * 1.06 + 4); c[j + 1] = Math.min(255, c[j + 1] * 1.03 + 2); c[j + 2] *= 0.97; }
      else { c[j] *= 0.72; c[j + 1] *= 0.75; c[j + 2] *= 0.93; }
    }
    if (M.under) B.mul(0, DE, W, H - DE, M.under);
    if (M.top) M.top(B);
    const bare = M.hero && new Float32Array(B.col);   // 주인공을 그리기 전 그림 (역광을 입힐 칸을 가려내려고)

    // 의자와 주인공 (뒷모습)
    B.rect(44, 342, 12, 6, '#2a2c46'); B.hline(44, 342, 12, '#55587e'); B.rect(140, 342, 12, 6, '#2a2c46'); B.hline(140, 342, 12, '#55587e');   // 팔걸이
    B.rect(58, 356, 80, 66, '#2a2c46'); B.poly([[58, 358], [62, 346], [134, 346], [138, 358]], '#34365a'); B.hline(63, 346, 70, '#6a6c94'); B.hline(62, 347, 72, '#484a72');
    for (let y = 352; y < H; y += 2) for (let x = 61; x < 136; x += 2) if (((x + y) >> 1) & 1) B.px(x, y, '#33355a');
    B.vline(58, 358, 64, '#44466a'); B.vline(137, 358, 64, '#1c1e34');
    if (M.winter) { // 겨울 (2026-11-15): 등받이에 걸어 둔 흰 롱패딩(접힌 모자가 등받이 위로 넘어와 있다)과 왼쪽 팔걸이에 늘어뜨린 초록 목도리. 안은 난방이라 주인공은 후드 차림 그대로
      const P = '#eeeef4', PS = '#cfd0dc', PD = '#b4b6c6', PH = '#fbfbfe';
      B.poly([[56, 362], [60, 350], [136, 350], [140, 362], [140, H], [56, H]], P);
      B.vline(56, 362, H - 362, PD); B.vline(57, 360, H - 360, PS); B.vline(139, 362, H - 362, PS); B.vline(140, 362, H - 362, PD);
      for (let y = 368; y < H; y += 9) { B.hline(58, y, 81, PS); B.hline(58, y + 1, 81, PH); }                                   // 누빔 솔기
      for (let y = 362; y < H; y += 9) for (let x = 60; x < 137; x += 2) if (hash2(x, y) < 0.1) B.px(x, y + 4, PH);
      B.ellipse(98, 353, 38, 7, PD); B.ellipse(98, 351, 36, 6, P); B.ellipse(98, 349, 30, 3, PH);                                  // 접힌 모자
      B.vline(98, 360, H - 360, PD); for (let y = 362; y < H; y += 4) B.px(99, y, '#8e90a4');                                       // 지퍼
      B.rect(45, 338, 10, 50, '#2f7a5c'); B.vline(45, 338, 50, '#58a880'); B.vline(54, 338, 50, '#1f5a44'); B.hline(45, 338, 10, '#58a880');
      for (let y = 343, k = 0; y < 386; y += 6, k++) B.hline(46, y, 8, k & 1 ? '#3b8e6a' : '#27694f');                           // 목도리 짜임
      B.rect(44, 388, 12, 2, '#2f7a5c'); for (let x = 44; x < 56; x += 2) B.vline(x, 390, 4, '#58a880');                            // 술
    }
    // 팔 (자판 쪽으로 뻗었다)
    B.poly([[56, 350], [54, 332], [58, 318], [68, 314], [72, 330], [70, 350]], '#c4601e'); B.line(54, 332, 58, 318, '#93431c'); B.hline(57, 316, 9, '#93431c');
    B.poly([[140, 350], [142, 332], [138, 318], [128, 314], [124, 330], [126, 350]], '#f9a850'); B.line(142, 332, 138, 318, '#fcc878'); B.hline(129, 316, 9, '#d87226');
    if (M.summer) { // 여름 (2026-11-16): 반팔. 팔꿈치 아래가 맨팔이고 소매 끝에 한 줄
      B.poly([[54, 332], [58, 318], [68, 314], [72, 330], [71, 342], [55, 342]], '#d4916a'); B.line(54, 332, 58, 318, '#a8684a'); B.hline(57, 316, 9, '#a8684a'); B.vline(70, 318, 23, '#e8a882'); B.vline(55, 333, 9, '#a8684a');
      B.poly([[142, 332], [138, 318], [128, 314], [124, 330], [125, 342], [141, 342]], '#f4c49c'); B.line(142, 332, 138, 318, '#fbd8b8'); B.hline(129, 316, 9, '#d4916a'); B.vline(125, 318, 23, '#d4916a'); B.vline(141, 333, 9, '#fbd8b8');
      B.hline(55, 342, 17, '#c8641e'); B.hline(55, 343, 17, '#e08a34'); B.hline(125, 342, 17, '#e08a34'); B.hline(125, 343, 17, '#fcc878');
    }
    // 몸통
    B.poly([[62, 352], [64, 334], [72, 323], [88, 318], [108, 318], [124, 323], [132, 334], [134, 352]], '#ee8430');
    B.poly([[108, 318], [124, 323], [132, 334], [134, 352], [116, 352], [112, 330]], '#f9a850');
    B.poly([[62, 352], [64, 334], [72, 323], [80, 320], [78, 352]], '#d06a22');
    for (let k = 0; k < 3; k++) { B.hline(65, 331 + k * 8, 66, '#c8641e'); B.hline(112, 331 + k * 8, 20, '#e08a34'); }
    B.vline(98, 326, 26, '#c8641e');
    B.line(124, 323, 132, 334, '#fcd088'); B.line(64, 334, 72, 323, '#a04c1c');
    // 뒤로 넘긴 모자와 목
    B.poly([[80, 326], [84, 317], [112, 317], [116, 326], [108, 331], [88, 331]], '#f08e3a'); B.hline(85, 317, 27, '#fbb868'); B.hline(88, 331, 20, '#b85a1e'); B.line(80, 326, 84, 317, '#c8641e');
    B.rect(91, 311, 14, 7, '#e0a078'); B.hline(91, 316, 14, '#b87858'); B.rect(102, 311, 3, 6, '#f4c49c');
    // 머리: 햇빛 받는 오른쪽이 밝다
    B.ellipse(98, 297, 18, 18, '#221e36');
    for (let a = -1.1; a < 0.5; a += 0.04) { B.px(Math.round(98 + Math.cos(a) * 15), Math.round(297 + Math.sin(a) * 15), '#3d3860'); if (a > -0.8 && a < 0.1) B.px(Math.round(98 + Math.cos(a) * 13), Math.round(297 + Math.sin(a) * 13), '#4a4472'); }
    B.ellipse(105, 289, 6, 4, '#3d3860'); B.px(109, 287, '#6a6498'); B.px(110, 288, '#6a6498');
    for (let x = 82; x < 115; x += 2) B.vline(x, 311 + (hash(x) * 2 | 0), 2 + (hash(x + 9) * 3 | 0), '#221e36');
    B.px(92, 281, '#221e36'); B.px(93, 280, '#221e36'); B.px(101, 279, '#221e36');                                                                 // 삐친 머리
    // 헤드폰
    for (let a = 0; a <= 44; a++) { const q = Math.PI + a / 44 * Math.PI, hx = 98 + Math.cos(q) * 19.5, hy = 296 + Math.sin(q) * 19.5; B.rect(Math.round(hx), Math.round(hy), 2, 3, a > 24 ? '#f47868' : a < 6 ? '#8f1f30' : '#d83a40'); }
    B.box(75, 289, 8, 16, '#c8303c'); B.vline(75, 291, 12, '#8f1f30'); B.vline(82, 291, 12, '#e04a50'); B.rect(77, 293, 4, 8, '#a82634');
    B.box(113, 289, 8, 16, '#e84a4a'); B.vline(120, 291, 12, '#fbb0a0'); B.vline(113, 291, 12, '#c8303c'); B.rect(115, 293, 4, 8, '#f47868');
    if (M.hero) { // 역광: 주인공과 의자를 어둡게 물들이고, 빛을 등진 윗가장자리에 한 줄 테두리를 준다
      const own = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) { const j = i * 3; own[i] = (c[j] !== bare[j] || c[j + 1] !== bare[j + 1] || c[j + 2] !== bare[j + 2]) ? 1 : 0; }
      for (let y = 270; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, j = i * 3;
        if (!own[i]) continue;
        const rim = y >= 350 ? null : !own[i - W] ? M.hero.rim : !own[i - W * 2] ? M.hero.rim2 : null;
        if (rim) { const r = PX.rgb(rim); c[j] = r[0]; c[j + 1] = r[1]; c[j + 2] = r[2]; }
        else { c[j] *= M.hero.tint[0]; c[j + 1] *= M.hero.tint[1]; c[j + 2] *= M.hero.tint[2]; }
      }
    }
    return B;
  }

  function live(S, t, M) {
    // 폰 화면: 오르는 빨간 선
    const px = 152, py = DY - 24, pw = 17, ph = 30;
    S.rect(px, py, pw, ph, '#151228');
    S.hline(px + 1, py + 2, 8, '#ece5d6'); S.hline(px + 1, py + 5, 11, '#ff6b6b'); S.px(px + pw - 3, py + 2, '#fcd58e');
    let last = 0;
    for (let x = 0; x < pw - 2; x++) {
      const v = 18 - x * 0.55 + Math.sin(x * 0.9 + 2) * 2 + (x > 9 ? -4 : 0) + Math.sin(t * 2 + x) * (x > 12 ? 1 : 0);
      const y = clamp(Math.round(py + 8 + v * 0.8), py + 8, py + ph - 6);
      if (x) S.vline(px + 1 + x, Math.min(last, y), Math.abs(last - y) + 1, '#ff6b6b'); else S.px(px + 1, y, '#ff6b6b');
      last = y;
    }
    S.rect(px + 1, py + ph - 4, 7, 3, '#3f6fd8'); S.rect(px + 9, py + ph - 4, 7, 3, '#d8454c');
    if (Math.floor(t * 2) & 1) S.px(px + pw - 2, last, '#ffffff');
    // 엑셀: 고른 칸이 옮겨 다닌다
    const cell = Math.floor(t * 0.7) % 12, cx = 57 + (cell % 3) * 13, cy = PY + 6 + Math.floor(cell / 3) * 5 + 5;
    S.frame(cx, cy, 14, 6, '#2f8a5c'); S.px(cx + 13, cy + 5, '#2f8a5c');
    tone(S, M.small);
    // 커피 김 (여름에는 아이스커피라 김이 없다. 대신 책상 선풍기가 돈다)
    if (!M.summer) for (let k = 0; k < 3; k++) { const u = (t * 0.4 + k / 3) % 1; S.A = 0.7 * (1 - u); S.px(38 + Math.round(Math.sin(u * 6 + k * 2) * 1.5), DY + 45 - Math.round(u * 12), '#ffffff'); }
    S.A = 1;
    if (M.summer) fanLive(S, t);
    // 타자 치는 손
    const tap = Math.floor(t * 7) % 4;
    S.rect(60, DY + 45 - (tap === 0 ? 1 : 0), 9, 5, '#e0a078'); S.hline(60, DY + 45 - (tap === 0 ? 1 : 0), 9, '#c88a68'); S.px(61, DY + 44 - (tap === 1 ? 1 : 0), '#e0a078'); S.px(65, DY + 44 - (tap === 3 ? 1 : 0), '#e0a078');
    S.rect(125, DY + 45 - (tap === 2 ? 1 : 0), 9, 5, '#f4c49c'); S.hline(125, DY + 49, 9, '#e0a078'); S.px(127, DY + 44 - (tap === 0 ? 1 : 0), '#f4c49c'); S.px(131, DY + 44 - (tap === 1 ? 1 : 0), '#f4c49c');
    // 햇빛 속에 떠다니는 먼지 (눈 오는 날은 햇빛이 없어 보이지 않는다)
    for (let i = 0; i < (M.flat ? 0 : 16); i++) {
      const u = ((t * 0.05 + hash(i * 7)) % 1), x = 96 + hash(i * 3 + 1) * 96 - u * 14 + Math.sin(t * 0.6 + i) * 3, y = PY + 6 + ((hash(i * 5 + 2) * 70 + u * 60) % 70);
      const a = 0.35 + 0.35 * Math.sin(t * 1.4 + i * 2.1);
      if (a < 0.15 || (x >= 51 && x < 147 && y < PY + 62)) continue;
      S.A = a; S.px(Math.round(x), Math.round(y), '#fffbe6');
    }
    S.A = 1;
    tone(S, null);
    // 화분 잎, 본체 불빛
    if (Math.sin(t * 1.1) > 0.4 && !M.small) { S.px(27, DY - 12, LEAF[6]); S.px(28, DY - 13, LEAF[7]); }
    S.px(14, DE + 15, Math.floor(t * 3) % 5 ? '#6ae090' : '#2a6a48'); S.px(17, DE + 15, '#f2c230');
  }

  // ───────── 시간대: 같은 그림에 빛만 바꿔 입힌다 ─────────
  // 색 바꾸기: 밝기에 따라 색 띠(ramp)에서 고른 색을 섞는다. 어두운 쪽은 보라·남색, 밝은 쪽은 주황·노랑.
  function grade(o) {
    const st = (o.ramp || []).map(([p, c]) => [p, PX.rgb(c)]), mul = o.mul || [1, 1, 1], mix = o.ramp ? o.mix : 0, memo = new Map();
    function calc(c) {
      const v = PX.rgb(c), l = clamp((v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) / 255 * (o.gain || 1), 0, 1);
      const out = [v[0] * mul[0], v[1] * mul[1], v[2] * mul[2]];
      if (!mix) return out;
      let k = 0;
      while (k < st.length - 2 && l > st[k + 1][0]) k++;
      const a = st[k], b = st[k + 1], u = clamp((l - a[0]) / (b[0] - a[0]), 0, 1);
      for (let i = 0; i < 3; i++) out[i] = out[i] * (1 - mix) + (a[1][i] + (b[1][i] - a[1][i]) * u) * mix;
      return out;
    }
    return (c) => { if (typeof c !== 'string') return calc(c); let v = memo.get(c); if (!v) memo.set(c, v = calc(c)); return v; };
  }
  // 지금부터 S에 찍는 색을 g로 바꿔 찍는다. null이면 원래대로.
  const rawPx = PX.Surface.prototype.px;
  function tone(S, g) { if (g) S.px = function (x, y, c) { rawPx.call(this, x, y, g(c)); }; else delete S.px; }
  // 한 번 그려 둔 겹(B)의 칸을 물들인다. f(x, y) = [r, g, b] 배수 또는 null
  function wash(B, f) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (B.lit[i] <= 0) continue;
      const m = f(x, y);
      if (m) { B.col[i * 3] = Math.min(255, B.col[i * 3] * m[0]); B.col[i * 3 + 1] = Math.min(255, B.col[i * 3 + 1] * m[1]); B.col[i * 3 + 2] = Math.min(255, B.col[i * 3 + 2] * m[2]); }
    }
  }
  const inGlass = (x, y) => x >= WX && x < WX + WW && y >= WY && y < WY + WH;

  const DAY = {
    sky: SKY_KEYS, trail: '#ffffff',
    clouds: () => [
      { c: K.makeCloud(21, 124, 96, 96, { skew: -0.05 }), x: 64, y: 172, v: 0.05 },
      { c: K.makeCloud(22, 64, 22, 26, { puff: 0.13 }), x: 150, y: 76, v: 0.12 },
      { c: K.makeCloud(23, 34, 9, 12, { puff: 0.13 }), x: 46, y: 62, v: 0.1 },
      { c: K.makeCloud(24, 20, 6, 7, { puff: 0.15 }), x: 104, y: 98, v: 0.1 },
    ],
  };

  // 아침 (08시대): 하늘 아래쪽이 살구빛이고 먼 도시는 안개에 잠겼다. 건너편 건물이 금빛을 받는다.
  const MORNING = {
    sky: [[0, '#3f7fd6'], [0.4, '#7ab2ec'], [0.75, '#c4def4'], [1, '#fbe4cc']], trail: '#fff4e0',
    cloudRamp: ['#fffdf6', '#fdf0e2', '#f2dcdc', '#d8c8e2', '#bab4de', '#a2a4d6'],
    clouds: () => [
      { c: K.makeCloud(51, 70, 26, 40), x: 44, y: 124, v: 0.05 },
      { c: K.makeCloud(52, 44, 12, 16, { puff: 0.12 }), x: 140, y: 66, v: 0.1 },
      { c: K.makeCloud(53, 96, 8, 30, { puff: 0.07 }), x: 96, y: 152, v: 0.03 },
      { c: K.makeCloud(54, 24, 7, 8, { puff: 0.15 }), x: 100, y: 92, v: 0.1 },
    ],
    far: grade({ ramp: [[0.4, '#8ea4d6'], [0.6, '#b6c4e6'], [0.8, '#e2d8e6'], [1, '#fdeadc']], mix: 0.8 }),
    mist: { c: '#fbe6d2', bands: [[160, 8, 0.16], [168, 8, 0.32], [176, 16, 0.5]] },
    near: grade({ ramp: [[0, '#28386e'], [0.5, '#8a8cc0'], [0.8, '#fbd9b0'], [1, '#fff6dc']], mix: 0.3, mul: [1.04, 1, 0.94] }),
    outside(S, t, TX, TT) { // 유리 빌딩에 비친 아침 해
      for (let y = TT + 6; y < 192; y += 9) for (let x = TX + 7; x < 190; x += 10) {
        const hv = hash2(x + 5, y + 2);
        if (hv < 0.2) { S.rect(x, y, 8, 6, '#ffe6ae'); S.hline(x, y, 8, '#fff8e0'); S.vline(x + 7, y + 1, 5, '#f6c88e'); }
      }
      S.vline(TX, TT, 134, '#fff2d4'); S.vline(TX + 1, TT, 134, '#fbdcae');
    },
    light(x, y, u, v) { // 해가 낮아 왼쪽(동쪽)에서 비스듬히 길게 든다. 한낮과 기울기가 반대다
      const w = x - v * 0.7 + 60, inLight = w > 0 && w < 170 && (w % 57) > 4, slat = v < 30 && ((v - x * 0.25 + 60) % 6) < 2.4;
      return inLight && !slat ? [1.06, 1.01, 0.93, 7, 3, 0] : [0.79, 0.8, 0.95, 0, 0, 0];
    },
  };

  // 노을 (17시대): 해가 유리 빌딩 옆, 먼 도시 위에 걸렸다. 건물은 실루엣이 되고 불 켠 창이 늘어난다.
  const SUN = [113, 141];
  const DUSK = {
    sky: [[0, '#3b4a9e'], [0.3, '#7460ae'], [0.55, '#d27a9c'], [0.78, '#f9a06c'], [1, '#ffd68c']], trail: '#ffc8a0', sun: SUN,
    cloudRamp: ['#ffb48a', '#ee8e94', '#c070a0', '#94589c', '#744a94', '#5c4088'],
    clouds: () => [
      { c: K.makeCloud(41, 110, 12, 46, { puff: 0.07 }), x: 64, y: 100, v: 0.04 },
      { c: K.makeCloud(42, 70, 9, 30, { puff: 0.08 }), x: 150, y: 72, v: 0.07 },
      { c: K.makeCloud(43, 44, 7, 16, { puff: 0.1 }), x: 30, y: 58, v: 0.06 },
      { c: K.makeCloud(44, 64, 30, 40), x: 14, y: 150, v: 0.03 },
    ],
    far: grade({ ramp: [[0.35, '#5e4484'], [0.5, '#94669a'], [0.65, '#d08a90'], [0.8, '#f6b888'], [1, '#ffdca8']], mix: 1 }),
    near: grade({ ramp: [[0, '#1e1a3c'], [0.3, '#3a2c5c'], [0.5, '#644274'], [0.7, '#a85c7c'], [0.85, '#e8906c'], [1, '#ffcf8a']], mix: 0.85, gain: 0.75 }),
    outside(S, t, TX, TT, LY) {
      // 유리 빌딩: 해 쪽 모서리가 빛나고, 불 켠 사무실이 늘었다. 옥상 간판에도 불이 들어왔다.
      S.vline(TX, TT, 134, '#ffb070'); S.vline(TX + 1, TT, 134, '#e88a6a'); S.hline(TX, TT, 70, '#f09a70');
      const gy = Math.round(122 + Math.sin(t * 0.12) * 28), gx = TX + 26;
      for (let y = TT + 6; y < 192; y += 9) for (let x = TX + 7; x < 190; x += 10) {
        if (hash2(x + 3, y + 1) < 0.62 || (x + 8 > gx - 1 && x < gx + 17 && y + 7 > gy - 10 && y < gy + 6)) continue;
        S.rect(x + 1, y + 1, 6, 5, '#ffdf9a'); S.hline(x + 1, y + 1, 6, '#fff2c8'); if (hash2(x, y + 7) < 0.4) S.rect(x + 3, y + 3, 2, 3, '#8a5a58');
        if ((x <= gx && gx < x + 8) || (x <= gx + 15 && gx + 15 < x + 8)) { const cx = x <= gx && gx < x + 8 ? gx : gx + 15; if (y < gy) S.vline(cx, y, 7, '#2a2248'); }
      }
      S.rect(TX + 8, TT - 15, 50, 13, '#fff4d6'); S.frame(TX + 8, TT - 15, 50, 13, '#3a2c5c'); K.text(S, TX + 12, TT - 13, '달빛증권', '#2a4a9c', 'b');
      // 낮은 건물: 해 쪽 옆면과 옥상 테두리, 불 켠 창 몇 개
      S.rect(67, LY, 5, 60, '#f09a70'); S.vline(71, LY, 60, '#ffc48a'); S.hline(0, LY, 67, '#c87a84');
      for (let y = LY + 9; y < 192; y += 12) for (let x = 5; x < 62; x += 12) if (hash2(x + 1, y + 4) > 0.6) { S.rect(x + 1, y + 1, 7, 6, '#ffd98a'); S.vline(x + 4, y + 1, 6, '#b8785a'); }
      S.vline(58, LY - 20, 11, '#ffb070');   // 물탱크 모서리
    },
    wall(B, sy) { // 벽과 창틀은 역광, 블라인드는 빛이 비쳐 환하다
      const bar = (x) => (x >= WX + 57 && x < WX + 60) || (x >= WX + 116 && x < WX + 119);
      wash(B, (x, y) => inGlass(x, y) ? (y < WY + BL + 3 ? [1, 0.8, 0.56] : bar(x) ? (x === WX + 57 || x === WX + 116 ? [0.95, 0.66, 0.5] : [0.56, 0.44, 0.66]) : [1, 0.84, 0.6]) : y === sy ? [1, 0.78, 0.52] : [0.68, 0.56, 0.74]);
    },
    people: grade({ mul: [0.6, 0.48, 0.72] }),
    small: grade({ mul: [0.72, 0.6, 0.82] }),
    light(x, y) { // 칸막이는 등졌고, 책상에는 모니터와 폰 그림자를 뺀 양옆으로 빛이 든다
      const d = y - DY, k = d * 0.45;
      const lit = d >= 12 && (x < 46 - k || x > 177 - k * 0.3);
      return lit ? [1.08, 0.88, 0.62, 18, 2, 0] : [0.6, 0.5, 0.8, 0, 0, 0];
    },
    top(B) { // 칸막이 위에 올린 것들도 등졌다. 칸막이 윗면에만 빛이 한 줄 걸린다
      wash(B, (x, y) => y >= PY + 3 || (x >= 51 && x < 145 && y >= PY - 3) ? null : y === PY ? [1, 0.78, 0.5] : [0.62, 0.5, 0.74]);
    },
    under: [0.6, 0.5, 0.8],
    hero: { tint: [0.6, 0.48, 0.72], rim: '#ffc880', rim2: '#f08e4c' },
  };

  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  // 눈 오는 날 (2026-11-14): 창밖만 바뀐다. 하늘이 흐려지고, 건너편 옥상과 난간에 눈이 얹히고, 눈이 내린다
  function snowOutside(S, t) {
    const c = S.col;
    for (let i = 0, n = W * PY; i < n; i++) { const j = i * 3; c[j] += (172 - c[j]) * 0.5; c[j + 1] += (180 - c[j + 1]) * 0.5; c[j + 2] += (204 - c[j + 2]) * 0.5; }
    const cap = (x, y, w) => { for (let k = 0; k < w; k++) { S.px(x + k, y - 1, '#ffffff'); if (hash2(x + k, y) < 0.6) S.px(x + k, y - 2, '#f0f4fc'); if (hash2(x + k, y + 3) < 0.12) S.px(x + k, y, '#e6ecf8'); } };
    cap(120, 74, 70); cap(128, 59, 50); cap(0, 127, 72); cap(44, 114, 15); cap(6, 121, 13); cap(22, 121, 13);
    for (let i = 0; i < 150; i++) {
      const near = i % 3 === 0, sp = near ? 26 + hash(i * 3 + 2) * 12 : 12 + hash(i * 3 + 2) * 8;
      const y = (hash(i * 23 + 7) * (PY + 10) + t * sp) % (PY + 10) - 5;
      const x = (((hash(i * 17 + 3) * (W + 30) - t * (near ? 6 : 3)) % (W + 30)) + W + 30) % (W + 30) - 15 + Math.sin(t * (0.5 + hash(i * 5 + 1)) + i) * (near ? 4 : 2);
      S.A = near ? 1 : 0.75; S.px(Math.round(x), Math.round(y), '#ffffff');
      if (near) { S.A = 0.8; S.px(Math.round(x) + 1, Math.round(y), '#ffffff'); S.px(Math.round(x), Math.round(y) + 1, '#f0f4fc'); }
    }
    S.A = 1;
  }
  // 겨울 (2026-11-15): 유리 아랫단에 서린 김. 몇 줄기는 물방울이 흘러내려 맑다
  function winterGlass(S) {
    const y0 = WY + WH - 24, c = S.col;
    for (let y = y0; y < WY + WH; y++) {
      const k = (y - y0) / 24;
      for (let x = WX; x < WX + WW; x++) {
        const drip = hash(x * 3 + 1) < 0.08 && y > y0 + 4 + hash(x * 5 + 2) * 16;
        if (drip) { if (y === Math.floor(y0 + 5 + hash(x * 5 + 2) * 16)) { const j = (y * W + x) * 3; c[j] = Math.min(255, c[j] + 40); c[j + 1] = Math.min(255, c[j + 1] + 40); c[j + 2] = 255; } continue; }
        const a = Math.min(0.8, k * k * 0.95 + hash2(x, y) * 0.08), j = (y * W + x) * 3;
        c[j] += (226 - c[j]) * a; c[j + 1] += (231 - c[j + 1]) * a; c[j + 2] += (240 - c[j + 2]) * a;
      }
    }
  }
  function scene(M, snow) {
    return { w: W, h: H, draw(S, t, o) {
      S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
      back(S, t, M);
      if (snow) snowOutside(S, t);
      if (M.winter) winterGlass(S);
      K.over(S, getFrame(M));
      across(S, t, M);
      K.over(S, getFront(M));
      // 게임이 o.month('11월')를 넘기면 칸막이 달력의 달을 그 달로 (없으면 그림마다 정한 달)
      if (o && o.month) { const L0 = S.L; S.L = 1; S.rect(8, PY + 7, 30, 13, '#d8454c'); K.text(S, 8 + Math.floor((30 - K.textW(o.month, 's')) / 2), PY + 9, o.month, '#fffaea', 's'); S.L = L0; }
      live(S, t, M);
      return OPT;
    } };
  }
  // 겨울 판 (2026-11-15): 같은 시간대 묶음에 겨울 표시(의자의 패딩·목도리, 김 서림)를 더한 복사본. 원래 묶음은 그대로라 원래 장면은 한 칸도 바뀌지 않는다.
  //   눈 오는 날(FLAT_*)은 해가 없다: 창 모양 햇빛과 블라인드 줄무늬, 먼지, 역광 테두리를 모두 빼고 방 안을 고르게 흐린 푸른빛으로 둔다.
  const variant = (M, ...extra) => Object.assign({}, M, ...extra);
  const WINTER = { winter: true };
  const FLAT_DAY = { flat: true, light: () => [0.84, 0.86, 0.96, 10, 10, 14], hero: null, top: null, wall: null, under: null, sun: null };
  const FLAT_DUSK = { flat: true, light: () => [0.64, 0.6, 0.82, 0, 2, 12], under: [0.64, 0.6, 0.82], hero: null, sun: null,
    top(B) { wash(B, (x, y) => y >= PY + 3 || (x >= 51 && x < 145 && y >= PY - 3) ? null : [0.72, 0.68, 0.86]); },
    wall(B, sy) { wash(B, (x, y) => inGlass(x, y) ? [0.78, 0.76, 0.88] : y === sy ? [0.8, 0.78, 0.9] : [0.72, 0.68, 0.86]); } };
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.dayOffice = scene(DAY);
  root.PXScenes.morningOffice = scene(MORNING);
  root.PXScenes.duskOffice = scene(DUSK);
  // 겨울 한낮에는 여름 뭉게구름 대신 낮고 납작한 겨울 구름 (2026-11-15)
  const WINTER_SKY = { clouds: () => [
    { c: K.makeCloud(25, 150, 12, 54, { puff: 0.07 }), x: 70, y: 124, v: 0.04 },
    { c: K.makeCloud(26, 86, 9, 32, { puff: 0.08 }), x: 160, y: 104, v: 0.07 },
    { c: K.makeCloud(23, 34, 9, 12, { puff: 0.13 }), x: 46, y: 62, v: 0.1 },
    { c: K.makeCloud(27, 50, 6, 18, { puff: 0.1 }), x: 96, y: 84, v: 0.06 },
  ] };
  root.PXScenes.dayOfficeWinter = scene(variant(DAY, WINTER, WINTER_SKY));
  root.PXScenes.morningOfficeWinter = scene(variant(MORNING, WINTER));
  root.PXScenes.duskOfficeWinter = scene(variant(DUSK, WINTER));
  root.PXScenes.dayOfficeSnow = scene(variant(DAY, WINTER, WINTER_SKY, FLAT_DAY), true);
  root.PXScenes.morningOfficeSnow = scene(variant(MORNING, WINTER, FLAT_DAY, { outside: null }), true);
  root.PXScenes.duskOfficeSnow = scene(variant(DUSK, WINTER, FLAT_DUSK), true);
  // 봄 (2026-11-15): 창밖만 바뀐다. 낮은 건물과 유리 빌딩 사이 길가에 벚나무 세 그루가 먼 도시 앞에 서고, 유리 앞으로 꽃잎이 지나간다. 달력은 4월.
  //   벚꽃은 그 시간대의 가까운 것 색조(near)를 받아 아침엔 금빛, 노을엔 역광의 자줏빛이 된다. 방 안은 그대로
  const BLOSSOM = ['#4a2c48', '#6e3a5e', '#9a4e78', '#c46a92', '#de8aaa', '#f0a8bf', '#f9c6d3', '#fee6ec'];
  let cherries = null;
  const SPRING = { month: '4월', season(S, t, M) {
    tone(S, M.near);
    // 줄기: 보도에서 올라온다 (아래는 창턱에 가린다)
    for (const [x, y, h] of [[86, 170, 14], [108, 176, 10], [120, 180, 6]]) { S.rect(x - 1, y, 3, h, '#4a3a48'); S.vline(x + 1, y, h, '#6a5a60'); S.line(x, y, x - 5, y - 8, '#4a3a48'); S.line(x + 1, y, x + 6, y - 7, '#4a3a48'); }
    if (!cherries) cherries = K.makePuffs(93, [[86, 158, 16, 0.85], [78, 166, 9], [96, 164, 8], [108, 168, 11, 0.85], [120, 174, 8, 0.9]], 0.17, 1.5, 3.2,
      (x, y, q) => 0.28 + Math.max(0, 1 - (y - 142) / 32) * 0.32 + (q > 0.8 ? 0.14 : 0) + PX.vnoise(x / 8, y / 6, 94) * 0.22);
    for (const p of cherries) K.drawPuff(S, p, BLOSSOM);
    // 유리 앞을 지나는 꽃잎 (블라인드 아래, 창틀 안에서만)
    for (let i = 0; i < 14; i++) {
      const per = 6 + (i % 4) * 1.3, u = ((t + i * 2.3) % per) / per;
      const x = WX + WW - 4 - (i * 37) % 120 - u * 90 + Math.sin(u * 8 + i) * 5, y = WY + BL + 6 + (i % 5) * 11 + u * 110 + Math.sin(u * 11 + i) * 3;
      if (x < WX || x >= WX + WW || y >= WY + WH) continue;
      const c = u > 0.5 ? '#f9c6d3' : '#f0a8bf';
      S.px(Math.round(x), Math.round(y), c); if ((i + Math.floor(u * 5)) & 1) S.px(Math.round(x) + 1, Math.round(y), c);
    }
    tone(S, null);
  } };
  root.PXScenes.dayOfficeSpring = scene(variant(DAY, SPRING));
  root.PXScenes.morningOfficeSpring = scene(variant(MORNING, SPRING));
  root.PXScenes.duskOfficeSpring = scene(variant(DUSK, SPRING));

  // 가을 (2026-11-16, 특별일 ginkgo 10-20~11-10): 벚나무가 섰던 길가의 같은 가로수 셋이 노란 은행나무. 유리 앞으로 은행잎이 좌우로 팔랑이며 떨어진다. 달력은 10월. 방 안은 그대로
  const GINKGO = ['#4a3a14', '#6e5418', '#92701c', '#b88c20', '#d8a828', '#ecc23a', '#f6d85a', '#fbe98a'];
  let ginkgos = null;
  const AUTUMN = { month: '10월', season(S, t, M) {
    tone(S, M.near);
    for (const [x, y, h] of [[86, 170, 14], [108, 176, 10], [120, 180, 6]]) { S.rect(x - 1, y, 3, h, '#4a3a2c'); S.vline(x + 1, y, h, '#6a5a48'); S.line(x, y, x - 5, y - 8, '#4a3a2c'); S.line(x + 1, y, x + 6, y - 7, '#4a3a2c'); }
    if (!ginkgos) ginkgos = K.makePuffs(97, [[86, 156, 17, 0.85], [77, 165, 9], [97, 163, 9], [108, 167, 12, 0.85], [120, 173, 8, 0.9]], 0.17, 1.5, 3.2,
      (x, y, q) => 0.26 + Math.max(0, 1 - (y - 140) / 34) * 0.34 + (q > 0.8 ? 0.14 : 0) + PX.vnoise(x / 8, y / 6, 98) * 0.22);
    for (const p of ginkgos) K.drawPuff(S, p, GINKGO);
    // 나무 발치의 보도에 쌓인 잎 (창턱에 가리기 전 몇 줄만 보인다)
    for (let i = 0; i < 26; i++) { const x = 74 + Math.floor(hash(i * 7 + 1) * 56), y = 177 + Math.floor(hash(i * 5 + 3) * 5); S.px(x, y, hash(i) < 0.5 ? '#ecc23a' : '#d8a828'); if (hash(i * 3) < 0.5) S.px(x + 1, y, '#f6d85a'); }
    // 유리 앞을 지나는 은행잎: 느리게 떨어지며 좌우로 크게 흔들린다 (부채꼴은 두 칸 가로 + 한 칸 세로)
    for (let i = 0; i < 12; i++) {
      const per = 9 + (i % 4) * 1.6, u = ((t + i * 2.7) % per) / per;
      const x = WX + 20 + (i * 41) % 150 + Math.sin(u * 7 + i) * 9, y = WY + BL + 4 + (i % 3) * 8 + u * 124 + Math.sin(u * 14 + i) * 2;
      if (x < WX || x >= WX + WW - 1 || y >= WY + WH - 1) continue;
      const c = u > 0.5 ? '#f6d85a' : '#ecc23a', X = Math.round(x), Y = Math.round(y);
      S.px(X, Y, c); S.px(X + 1, Y, c); if (Math.floor(u * 6) & 1) S.px(X, Y + 1, '#d8a828'); else S.px(X + 1, Y + 1, '#d8a828');
    }
    tone(S, null);
  } };
  root.PXScenes.dayOfficeAutumn = scene(variant(DAY, AUTUMN));
  root.PXScenes.morningOfficeAutumn = scene(variant(MORNING, AUTUMN));
  root.PXScenes.duskOfficeAutumn = scene(variant(DUSK, AUTUMN));

  // 맑은 여름 (2026-11-16): 한낮 창밖은 더 짙은 하늘에 높이 솟은 소나기구름, 유리 바깥에 붙은 매미 한 마리. 책상에는 머그잔 대신 아이스커피와 작은 선풍기(날개가 돌고 리본이 날린다).
  //   주인공은 반팔 티(팔꿈치 아래 맨팔). 달력은 8월. 아침·노을은 제 하늘을 그대로 쓴다
  const FAN = [13, DY + 32];
  function cicada(S, cx, cy, t) {
    const tr = (t % 2.6) < 0.2 ? 1 : 0;
    S.A = 0.55; S.poly([[cx - 1, cy + 2], [cx - 4 - tr, cy + 6], [cx - 3, cy + 12], [cx, cy + 9]], '#eef4f8'); S.poly([[cx + 1, cy + 2], [cx + 4 + tr, cy + 6], [cx + 3, cy + 12], [cx, cy + 9]], '#eef4f8'); S.A = 1;
    S.line(cx - 3 - tr, cy + 6, cx - 1, cy + 10, '#9aa4b0'); S.line(cx + 3 + tr, cy + 6, cx + 1, cy + 10, '#9aa4b0');
    S.rect(cx - 1, cy + 1, 3, 9, '#4a3a28'); S.rect(cx - 2, cy, 5, 4, '#5e4a30'); S.hline(cx - 1, cy + 1, 3, '#7a6240'); S.px(cx - 2, cy + 1, '#1c1a20'); S.px(cx + 2, cy + 1, '#1c1a20');
    S.px(cx - 2, cy + 5, '#1c1a20'); S.px(cx + 2, cy + 5, '#1c1a20'); S.px(cx - 2, cy + 7, '#1c1a20'); S.px(cx + 2, cy + 7, '#1c1a20');
  }
  function fanLive(S, t) {
    const [fx, fy] = FAN, a0 = t * 22;
    for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; S.line(fx, fy, Math.round(fx + Math.cos(a) * 5), Math.round(fy + Math.sin(a) * 5), '#c8ccd8'); }
    S.px(fx, fy, '#5a5e78');
    for (let k = 0; k < 7; k++) S.px(fx + 9 + k, fy - 2 + Math.round(Math.sin(t * 9 + k * 0.9) * (0.5 + k * 0.25)), k < 3 ? '#e8485a' : '#f06a78');   // 그릴에 묶은 리본
  }
  const SUMMER = { month: '8월', summer: true,
    season(S, t) { cicada(S, WX + WW - 26, WY + BL + 52, t); },
    desk(B) {
      const [fx, fy] = FAN;
      B.mul(fx - 7, DY + 47, 15, 3, SH);
      B.ellipse(fx, DY + 46, 7, 2, '#8a8ea8'); B.ellipse(fx, DY + 45, 7, 2, '#dcdfe8'); B.rect(fx - 1, fy + 6, 3, 8, '#9a9cb0'); B.vline(fx - 1, fy + 6, 8, '#dcdfe8');
      B.disc(fx, fy, 7.5, '#9a9cb0'); B.disc(fx, fy, 6.5, '#eef0f4'); for (let r = 2; r < 7; r += 2) for (let a = 0; a < 6.28; a += 0.12) B.px(Math.round(fx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r), '#c8ccd8');
      B.px(fx - 6, fy - 3, '#ffffff'); B.px(fx - 5, fy - 4, '#ffffff'); B.rect(fx + 1, fy - 9, 3, 2, '#e8485a');
      // 아이스커피: 머그잔 자리에 뚜껑 덮은 투명 컵, 얼음, 초록 빨대. 손잡이 자리는 책상 색으로 되돌린다
      B.rect(45, DY + 49, 4, 11, '#eadfca'); B.rect(44, DY + 47, 2, 2, '#eadfca');
      B.rect(32, DY + 47, 13, 14, '#7a4e30'); B.rect(32, DY + 47, 13, 5, '#b8a08c'); B.vline(32, DY + 47, 14, '#c8b4a4'); B.vline(44, DY + 47, 14, '#5a3620');
      B.rect(34, DY + 49, 3, 3, '#f4f6fa'); B.rect(39, DY + 50, 3, 3, '#f4f6fa'); B.rect(36, DY + 53, 3, 2, '#e8ecf4'); B.px(41, DY + 55, '#e8ecf4');
      B.rect(31, DY + 45, 15, 3, '#f6f4ee'); B.hline(31, DY + 45, 15, '#ffffff'); B.hline(31, DY + 47, 15, '#c4c2cc'); B.rect(40, DY + 37, 2, 9, '#2f8a5c'); B.px(41, DY + 37, '#4f9a60');
    },
  };
  const SUMMER_SKY = { sky: [[0, '#123c9c'], [0.3, '#2058bc'], [0.55, '#3c86d8'], [0.78, '#80b8ea'], [1, '#dcebf2']], clouds: () => [
    { c: K.makeCloud(61, 104, 124, 104, { tall: 1.6 }), x: 36, y: 172, v: 0.03 },        // 소나기구름: 낮은 건물 뒤에서 높이 솟는다
    { c: K.makeCloud(62, 64, 22, 26, { puff: 0.13 }), x: 154, y: 80, v: 0.1 },
    { c: K.makeCloud(63, 30, 8, 10, { puff: 0.14 }), x: 100, y: 52, v: 0.08 },
  ] };
  root.PXScenes.dayOfficeSummer = scene(variant(DAY, SUMMER, SUMMER_SKY));
  root.PXScenes.morningOfficeSummer = scene(variant(MORNING, SUMMER));
  root.PXScenes.duskOfficeSummer = scene(variant(DUSK, SUMMER));
})(typeof globalThis !== 'undefined' ? globalThis : this);
