// 장면: 출근길 만원 전철 안, 손잡이를 잡고 폰을 본다 (07:45~08:00). 1인칭 컷. 195×422 도트, 화면에서는 2배.
// 이야기: 막 올라탄 전철. 왼손은 머리 위 손잡이 고리, 오른손의 폰에는 장 열기 전 관심 종목. 앞사람의 어깨 너머 창밖으로 강과 아침 해가 흐른다.
// 읽혀야 하는 것: ① 폰 화면 ② 손잡이를 쥔 내 손 ③ 사람들 틈의 창과 강 ④ 다른 사람들의 폰 불빛.
// 구도 (ART_RULES.md "구도"): 폰이 화면 폭의 절반. 배경은 대비를 낮춘 사람들의 등과 창 하나뿐. 창밖은 밖에서 잡은 전철 판(scene-morning-subway.js)과 같은 강·도시·아침 해·철교 난간.
// 빛: 창에서 오는 아침 해(왼쪽 앞). 머리와 어깨의 창 쪽 가장자리가 따뜻하게 빛나고, 폰 불빛은 손과 턱에 희게 닿는다. 철교 기둥이 지날 때마다 빛이 잠깐 끊긴다.
// draw(S, t, o): o.name·o.price·o.change·o.up(폰 종목), o.winter(겨울 옷: 흰 패딩 소매, 창밖도 겨울 하늘). 값이 없으면 예시.
//   o.spring(2026-11-16): 창밖 강 건너 둑길의 벚나무 줄과 창을 스치는 꽃잎, 뿌연 봄 하늘. 옷은 후드 그대로.
//   o.summer(2026-11-16): 반팔(두 팔 다 맨팔, 왼팔 어깨 쪽에 주황 소매 끝), 짙은 여름 하늘과 솟은 소나기구름, 앞사람들은 얇은 옷, 먼 사람의 폰 자리에 손풍기, 손목의 땀 한 방울.
// 등록: subwayGrip, subwayGripWinter, subwayGripSpring, subwayGripSummer. 차를 산 사람(…Car)은 차 안 출근길 컷(scene-drive.js)을 그대로 쓴다.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit, F = K.fp;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;
  const WX0 = 24, WX1 = 170, WY0 = 104, WY1 = 198;      // 창유리
  const HZ = 152;                                        // 창 안에서 강과 도시가 만나는 줄
  const SUN = [46, 138];
  const P = F.SKIN_WARM;
  const PHONE = { x: 74, y: 196, w: 92, h: 190 };

  // ───────── 창밖: 밖에서 잡은 전철 판과 같은 아침 ─────────
  const SKYK = [[0, '#6aa0dc'], [0.4, '#a6ccec'], [0.8, '#f4d6bc'], [1, '#fdeccb']];
  const SKYK_W = [[0, '#8cb0d8'], [0.45, '#c4d6e8'], [0.85, '#eee2d4'], [1, '#f6eadc']];
  const SKYK_SP = [[0, '#78a8dc'], [0.4, '#b4cce8'], [0.78, '#ecdcdc'], [1, '#f8ecdc']];            // 봄: 옅은 안개(황사)에 지평선이 뿌옇고 분홍빛
  const SKYK_SU = [[0, '#2c62c4'], [0.42, '#5c9cdc'], [0.76, '#bcdcf0'], [0.92, '#f4ecda'], [1, '#fdf6e0']];   // 여름: 머리 위는 짙은 파랑, 지평선은 더위에 희다
  const WARM = ['#fffaf0', '#fdeedc', '#f6d6c4', '#e0bcc4', '#c0a8c8', '#a498c6'];
  const BLOSSOM_FAR = ['#b07090', '#cc8aa6', '#e2a6bc', '#f2c4d2', '#fbe0e8', '#fff2f6'];               // 밖에서 잡은 전철 판(scene-morning-subway.js)과 같은 둑길 벚나무 색
  const PETAL = ['#f4b4c6', '#fad0dc', '#e894ae'];
  let sky = null, skyW = null, skySp = null, skySu = null, city = null, clouds = null, cloudsSu = null;
  function outside(S, t, mode) {
    const winter = mode === 'winter', spring = mode === 'spring', summer = mode === 'summer';
    S.clip(WX0, WY0, WX1 - WX0, WY1 - WY0);
    const band = winter ? (skyW || (skyW = K.bandSky(W, H, SKYK_W, 12, HZ, 1.2))) : spring ? (skySp || (skySp = K.bandSky(W, H, SKYK_SP, 12, HZ, 1.2))) : summer ? (skySu || (skySu = K.bandSky(W, H, SKYK_SU, 12, HZ, 1.2))) : (sky || (sky = K.bandSky(W, H, SKYK, 12, HZ, 1.2)));
    for (let y = WY0; y < HZ; y++) for (let x = WX0; x < WX1; x++) { const j = (y * W + x) * 3; S.px(x, y, [band[j], band[j + 1], band[j + 2]]); }
    if (summer) { S.A = 0.16; S.disc(SUN[0], SUN[1], 34, '#fff4d8'); }   // 여름: 해무리 한 겹 더
    S.A = 0.22; S.disc(SUN[0], SUN[1], 22, '#fff0c8'); S.A = 0.4; S.disc(SUN[0], SUN[1], 13, '#fff4d0'); S.A = 1; S.disc(SUN[0], SUN[1], 7, '#fffbe8');
    if (!clouds) clouds = [[K.makeCloud(51, 54, 18, 26, { puff: 0.12 }), 120, 128, 1.0], [K.makeCloud(52, 30, 8, 11, { puff: 0.13 }), 40, 118, 1.2], [K.makeCloud(53, 70, 10, 16, { puff: 0.1 }), 240, 122, 0.9]];
    // 여름: 큰 구름 둘이 소나기구름으로 높이 솟는다 (창 위로 잘린다)
    if (summer && !cloudsSu) cloudsSu = [[K.makeCloud(51, 60, 44, 56, { puff: 0.12, tall: 1.6 }), 120, 128, 0.8], clouds[1], [K.makeCloud(53, 78, 30, 42, { puff: 0.1, tall: 1.5 }), 240, 126, 0.7]];
    for (const c of (summer ? cloudsSu : clouds)) K.blitCloud(S, c[0], ((c[1] - t * c[3]) % 300 + 300) % 300 - 60, c[2], WARM);
    // 먼 산
    for (let x = WX0; x < WX1; x++) { const u = x + t * 1.6, a = HZ - 12 - 10 * PX.vnoise(u / 50, 2.2, 3) - 3 * PX.vnoise(u / 13, 1.1, 4); for (let y = Math.round(a); y < HZ; y++) S.px(x, y, y - a < 2 ? (winter ? '#eceef6' : spring ? '#e2dcea' : '#d2d6ee') : spring ? '#c6c8e4' : '#bcc6e8'); }
    // 강 건너 도시 (해를 등져 가장자리만 따뜻하다)
    if (!city) { const r = rng(77); city = []; for (let x = 0; x < 420;) { const w = 5 + (r() * 10 | 0); city.push([x, w, 4 + (Math.pow(r(), 1.6) * 20 | 0), r(), r()]); x += w + (r() < 0.2 ? 3 : 0); } }
    const off = (t * 3.2) % 420;
    for (const b of city) for (const rep of [0, 420]) {
      const x = Math.round(b[0] - off + rep);
      if (x > WX1 || x + b[1] < WX0) continue;
      const y = HZ - b[2], body = b[3] < 0.35 ? '#8ea4dc' : '#a0b4e4';
      S.rect(x, y, b[1], b[2], body); S.hline(x, y, b[1], '#f8dcc0'); S.vline(x, y, b[2], '#f0d0c0'); S.vline(x + b[1] - 1, y, b[2], b[3] < 0.35 ? '#7c94d0' : '#8ea4dc');
      for (let yy = y + 3; yy < HZ - 1; yy += 3) for (let xx = x + 2; xx < x + b[1] - 1; xx += 2) { const hv = hash2(b[0] + xx - x, yy); if (hv < 0.4) S.px(xx, yy, hv < 0.05 ? '#fff4d0' : '#7c94d0'); }
    }
    // 봄: 강 건너 둑길의 벚나무 줄 (도시 발치에 분홍 띠가 도시와 같은 빠르기로 흐른다)
    if (spring) {
      for (const rep of [0, 420]) for (let k = 0; k < 36; k++) {
        const cx = Math.round(k * 12 + (hash(k * 7 + 1) * 6 | 0) - off + rep);
        if (cx < WX0 - 10 || cx > WX1 + 10) continue;
        K.tuft(S, 300 + k, cx, HZ - 3, 5 + (hash(k * 3 + 2) * 3 | 0), 3 + (hash(k * 5 + 4) * 2 | 0), BLOSSOM_FAR, 8);
      }
      for (let x = WX0; x < WX1; x++) if (hash2(x + Math.round(off), 77) < 0.35) S.px(x, HZ - 1, '#9a6a80');   // 둑길의 나무 밑동
    }
    // 강: 해가 길게 비친다
    S.rect(WX0, HZ, WX1 - WX0, WY1 - HZ, '#8ab8e6'); S.rect(WX0, HZ, WX1 - WX0, 2, '#d4e2f4'); S.rect(WX0, HZ + 14, WX1 - WX0, WY1 - HZ - 14, '#7cace0'); S.rect(WX0, HZ + 30, WX1 - WX0, WY1 - HZ - 30, '#6e9ed6');
    for (let y = HZ + 2; y < WY1; y++) { const half = 3 + (y - HZ) * 0.5; for (let k = 0; k < 4; k++) { const h1 = hash(y * 31 + k * 7 + Math.floor(t * 5 + k) * 13); if (h1 < 0.55) S.hline(Math.round(SUN[0] - half + h1 * half * 3.3), y, 1 + (k & 1), h1 < 0.2 ? '#fffbe8' : '#fbe6c0'); } }
    for (let i = 0; i < 40; i++) { const x = Math.floor((hash(i * 7) * 200 - t * (16 + hash(i) * 12)) % 200 + 200) % 200 + WX0 - 20, y = HZ + 4 + Math.floor(hash(i * 3 + 1) * 40); S.hline(x, y, 3 + (i % 4), Math.sin(t * 3 + i) > -0.2 ? '#9cc4ec' : '#6f9fd4'); }
    // 철교 난간: 창 바로 밖을 빠르게 지난다
    S.rect(WX0, 178, WX1 - WX0, 3, '#6e7898'); S.hline(WX0, 178, WX1 - WX0, '#dfe4ee');
    const ro = (t * 66) % 14;
    for (let k = -1; k < 12; k++) { const x0 = Math.round(WX0 + k * 14 - ro); S.vline(x0, 164, 34, '#56608a'); S.vline(x0 + 1, 164, 34, '#8e98b8'); }
    S.rect(WX0, 164, WX1 - WX0, 2, '#56608a');
    // 철교의 큰 기둥 (300칸마다): 지나갈 때 창이 잠깐 어두워진다
    const gx = girderX(t);
    if (gx > WX0 - 30 && gx < WX1 + 10) { S.rect(gx, WY0, 22, WY1 - WY0, '#3a4a60'); S.vline(gx, WY0, WY1 - WY0, '#5e7088'); S.vline(gx + 21, WY0, WY1 - WY0, '#22303f'); for (let y = WY0 + 6; y < WY1; y += 16) S.hline(gx + 3, y, 16, '#2c3a4c'); }
    // 봄: 창 바로 밖을 스쳐 뒤로 날리는 꽃잎 (전철이 달리니 거의 가로로)
    if (spring) for (let i = 0; i < 14; i++) {
      const sp = 70 + hash(i * 5 + 3) * 50, x = Math.round(((hash(i * 7 + 1) * 180 - t * sp) % 180 + 180) % 180 + WX0 - 16), y = Math.round(WY0 + 6 + hash(i * 3 + 2) * (WY1 - WY0 - 12) + Math.sin(t * 4 + i) * 2);
      const c = PETAL[i % 3]; S.px(x, y, c); S.px(x + 1, y, c); if (i % 2) S.px(x + 1, y + 1, PETAL[2]);
    }
    // 유리: 푸른 기와 비낀 빛
    for (let y = WY0; y < WY1; y++) for (let x = WX0; x < WX1; x++) { const k = (x + y * 0.8) % 47; if (k < 3) { S.A = 0.22; S.px(x, y, '#ffffff'); } else if (k > 8 && k < 9.5) { S.A = 0.12; S.px(x, y, '#ffffff'); } }
    S.A = 1;
    S.unclip();
  }
  const girderX = (t) => Math.round(WX1 + 40 - (t * 66) % 300);

  // ───────── 한 번 그려 두는 객실 안과 앞사람들 (창 자리는 비워 둔다) ─────────
  const fronts = {};
  function getFront(summer) {
    const key = summer ? 'summer' : 'base';
    if (fronts[key]) return fronts[key];
    const B = fronts[key] = K.layer(W, H);
    B.L = 1;
    // 앞사람들의 옷: 기본은 코트, 여름은 얇은 옷 (A 흰 셔츠, B 하늘색 블라우스, C 연회색 티)
    const CA = summer ? ['#e4e7ee', '#cdd2dc', '#b4bccc'] : ['#2f3a66', '#283158', '#4a5a8c'];
    const CB = summer ? ['#bcd6e8', '#9cbcd4'] : ['#6a6f82', '#596074'];
    const CC = summer ? ['#c8ccd6', '#dcdfe6'] : ['#5c6478', '#7c8498'];
    // 천장과 형광등
    B.rect(0, 0, W, 42, '#dfe3e8'); B.rect(0, 0, W, 18, '#e9ecef'); B.rect(26, 4, 144, 9, '#f8f8f2'); B.hline(26, 12, 144, '#cfd4da'); B.hline(26, 4, 144, '#ffffff');
    for (let x = 0; x < W; x += 9) B.vline(x, 18, 24, '#d4d9df');
    // 손잡이 봉
    B.rect(0, 44, W, 5, '#9ea4b2'); B.hline(0, 44, W, '#d8dce2'); B.hline(0, 48, W, '#6e7488');
    // 창 위 벽과 광고판 (글자 없는 빈 광고. 색만)
    B.rect(0, 49, W, WY0 - 49, '#d2d7de'); B.hline(0, 49, W, '#eef0f2');
    for (const [x, w, c] of [[6, 40, '#f0c8c0'], [52, 44, '#c8dcf0'], [102, 36, '#f4e4b8'], [144, 46, '#cfe6d2']]) { B.rect(x, 64, w, 30, '#b8bec8'); B.rect(x + 1, 65, w - 2, 28, c); B.hline(x + 1, 65, w - 2, '#ffffff'); B.rect(x + 5, 72, w - 10, 3, '#ffffff'); B.rect(x + 5, 80, w - 16, 2, '#ffffff'); B.rect(x + 5, 86, w - 20, 2, '#ffffff'); }
    // 창틀 (유리 자리는 비운다)
    B.rect(WX0 - 4, WY0 - 4, WX1 - WX0 + 8, WY1 - WY0 + 8, '#aab0bc'); B.hline(WX0 - 4, WY0 - 4, WX1 - WX0 + 8, '#f2f4f6'); B.vline(WX0 - 4, WY0 - 4, WY1 - WY0 + 8, '#e4e6ea');
    B.rect(WX0 - 2, WY0 - 2, WX1 - WX0 + 4, WY1 - WY0 + 4, '#2c3044');
    B.lit.fill(0, WY0 * W, WY1 * W);                      // 창 안쪽 줄을 통째로 비우고
    for (let y = WY0; y < WY1; y++) { for (let x = 0; x < WX0 - 2; x++) B.lit[y * W + x] = 1; for (let x = WX1 + 2; x < W; x++) B.lit[y * W + x] = 1; }   // 창틀 양옆 벽은 다시 채운다
    B.rect(0, WY0, WX0 - 2, WY1 - WY0, '#d2d7de'); B.rect(WX1 + 2, WY0, W - WX1 - 2, WY1 - WY0, '#d2d7de'); B.vline(WX0 - 2, WY0, WY1 - WY0, '#2c3044'); B.vline(WX1 + 1, WY0, WY1 - WY0, '#2c3044');
    // 창 아래 벽과 건너편 긴 의자 (대부분 사람과 폰에 가린다)
    B.rect(0, WY1 + 2, W, 14, '#c9ced6'); B.hline(0, WY1 + 2, W, '#e6e9ee');
    B.rect(0, WY1 + 16, W, 60, '#3aa08c'); B.hline(0, WY1 + 16, W, '#6cc8b0'); B.rect(0, WY1 + 44, W, 32, '#2f8a78');
    B.rect(0, WY1 + 76, W, H, '#8e94a6');
    // 건너편에 앉은 사람 둘 (머리와 어깨만, 틈으로 보인다)
    for (const [x, hair, top] of [[62, '#221e30', '#5a6690'], [146, '#4a3028', '#c08a7a']]) { B.rect(x - 8, WY1 + 8, 17, 10, top); B.ellipse(x, WY1 + 1, 5, 6, '#f0c098'); B.ellipse(x, WY1 - 2, 5.6, 4, hair); }
    // ── 앞에 선 사람들 (뒷모습, 대비는 낮게) ──
    // C: 조금 먼 사람 (왼쪽 가운데). 고개를 숙여 폰을 본다
    { const x = 76, y = 172;
      B.ellipse(x, y + 26, 16, 10, CC[0]); B.rect(x - 16, y + 26, 32, 80, CC[0]); B.vline(x + 15, y + 26, 80, CC[1]);
      B.rect(x - 2, y + 11, 5, 5, '#d8a078'); B.ellipse(x, y + 2, 9.5, 11, '#1e1a2a'); B.px(x - 4, y - 7, '#4a4660'); B.px(x - 5, y - 6, '#4a4660'); }
    // A: 바로 앞 왼쪽. 머리 가운데 가르마, 흰 이어폰 줄, 남색 코트, 가방끈
    { const x = 26, y = 212;
      B.ellipse(x, y + 44, 44, 16, CA[0]); B.rect(x - 44, y + 44, 88, H, CA[0]); B.rect(x - 44, y + 44, 30, H, CA[1]);
      for (let yy = y + 50; yy < H; yy += 3) B.px(x + 36 + ((yy >> 1) & 1), yy, CA[2]);   // 코트(여름엔 셔츠) 솔기
      B.rect(x + 6, y + 44, 9, H, '#55597c'); B.vline(x + 6, y + 44, H, '#7c8098');            // 가방끈
      B.rect(x - 4, y + 18, 9, 10, '#dba57c'); B.rect(x - 4, y + 18, 3, 10, '#c4885e');           // 목
      B.ellipse(x, y, 21, 23, '#2a2233'); B.ellipse(x + 3, y - 4, 16, 16, '#38304a');
      for (let k = -14; k <= 14; k += 4) B.line(x + k, y - 20, x + k * 1.4, y + 10, '#1a1624');  // 머리카락 결
      for (let a = -1.2; a < 0.6; a += 0.04) B.px(Math.round(x + Math.cos(a) * 20), Math.round(y + Math.sin(a) * 22), '#f8dcc0');   // 창 쪽 테두리 빛
      B.rect(x + 17, y + 2, 4, 6, '#e4d4b8'); B.line(x + 19, y + 8, x + 22, y + 44, '#f4f2ea');  // 귀와 이어폰 줄
    }
    // B: 바로 앞 오른쪽, 4분의 3 뒷모습. 묶은 갈색 머리, 회색 코트. 턱 끝이 폰 빛을 받는다
    { const x = 164, y = 182;
      B.ellipse(x + 6, y + 42, 46, 16, CB[0]); B.rect(x - 40, y + 42, 100, H, CB[0]); B.rect(x - 40, y + 42, 22, H, CB[1]);
      B.rect(x - 6, y + 18, 11, 8, '#dba57c');
      B.ellipse(x, y, 18, 20, '#3a2a30'); B.ellipse(x - 3, y - 4, 13, 14, '#4e3a3e'); B.disc(x + 12, y + 6, 6, '#3a2a30');   // 머리와 낮게 묶은 머리
      B.poly([[x - 18, y - 2], [x - 12, y + 4], [x - 10, y + 14], [x - 16, y + 16]], '#f0c098'); B.px(x - 15, y + 7, '#e0a078');   // 볼
    }
    return B;
  }

  // ───────── 폰 화면: 장 열기 전의 관심 종목 ─────────
  function screen(S, t, sx, sy, sw, sh, o) {
    const up = !o || o.up == null ? true : !!o.up, col = up ? '#ff6b6b' : '#62a2ff';
    S.rect(sx, sy, sw, sh, '#151228');
    S.px(sx + 5, sy + 7, '#9d97d6'); S.px(sx + 4, sy + 8, '#9d97d6'); S.px(sx + 3, sy + 9, '#9d97d6'); S.px(sx + 4, sy + 10, '#9d97d6'); S.px(sx + 5, sy + 11, '#9d97d6');
    S.box(sx + 10, sy + 4, 11, 11, '#84407a'); S.rect(sx + 14, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + 12, sy + 8, 7, 3, '#fcd58e');
    K.text(S, sx + 24, sy + 5, (o && o.name) || '별빛엔터', '#ece5d6', 's');
    S.rect(sx + sw - 9, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + sw - 11, sy + 8, 7, 3, '#fcd58e');
    const xe = S.digits(sx + 5, sy + 22, (o && o.price) || '48350', '#ece5d6', 2);
    K.text(S, xe + 1, sy + 23, '원', '#9d97d6', 's');
    K.text(S, sx + 5, sy + 37, (o && o.change) || '+8.4%', col, 'b');
    const cx = sx + 4, cy = sy + 52, cw = sw - 8, ch = 58;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 4) S.rect(cx + x, cy + ch - 14, 2, 1, '#2a2550');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = 0.2 + u * 0.1 + (u > 0.62 ? 0.4 : 0) + (PX.vnoise(x / 5.3, 4, 7) - 0.5) * 0.16 + (PX.vnoise(x / 1.9, 8, 4) - 0.5) * 0.05;
      if (x >= cw - 4) v += Math.sin(t * 2.3 + x) * 0.03 + (hash(Math.floor(t * 3) + x) - 0.5) * 0.04;
      if (!up) v = 1 - v;
      const y = Math.round(cy + ch - 4 - v * (ch - 12));
      S.A = 0.16; S.rect(cx + x, y + 2, 1, cy + ch - y - 2, col); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 2, col);
      py = y;
    }
    if (Math.floor(t * 2) % 2) S.rect(cx + cw - 3, py - 1, 4, 4, '#fbf7ea');
    for (let i = 0; i < 4; i++) S.box(sx + 4 + i * 18, sy + 114, 16, 9, i === 0 ? '#ece5d6' : '#1e1a38');
    S.box(sx + 4, sy + 130, 34, 20, '#2a4a9c'); S.box(sx + 4, sy + 130, 34, 17, '#3f6fd8');
    K.text(S, sx + 12, sy + 134, '매도', '#fff8ee', 's');
    S.box(sx + sw - 38, sy + 130, 34, 20, '#9c2a38'); S.box(sx + sw - 38, sy + 130, 34, 17, '#d8454c');
    K.text(S, sx + sw - 30, sy + 134, '매수', '#fff8ee', 's');
  }

  // ───────── 전체 ─────────
  // 맨팔 (여름): 윤곽 → 살 → 아래쪽 그늘 → 위쪽 빛 줄. (x0, y0)이 어깨 쪽, (x1, y1)이 손목 쪽
  function bareArm(S, x0, y0, x1, y1, r) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;   // 왼쪽 위 → 오른쪽 아래로 가는 팔이면 (nx, ny)는 오른쪽 위
    F.capsule(S, x0, y0 + 1, x1, y1 + 1, r + 1.5, P.ln); F.capsule(S, x0, y0, x1, y1, r, P.b);
    F.capsule(S, x0 - nx * r * 0.55, y0 - ny * r * 0.55, x1 - nx * r * 0.55, y1 - ny * r * 0.55, r * 0.42, P.dk);
    F.capsule(S, x0 + nx * r * 0.6, y0 + ny * r * 0.6, x1 + nx * r * 0.6, y1 + ny * r * 0.6, 1.4, P.hi);
  }
  // 반팔 소매 끝: 어깨 쪽에서 len만큼만 주황 소매, 끝에 짙은 단
  function shortSleeve(S, x0, y0, x1, y1, r, len) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const ex = x0 + ux * len, ey = y0 + uy * len;
    F.sleeve(S, x0, y0, ex, ey, r + 1, F.HOOD);
    F.capsule(S, ex - nx * (r + 1), ey - ny * (r + 1), ex + nx * (r + 1), ey + ny * (r + 1), 1.6, F.HOOD.c[2]);
    F.capsule(S, ex - nx * (r + 1) + ux * 2, ey - ny * (r + 1) + uy * 2, ex + nx * (r + 1) + ux * 2, ey + ny * (r + 1) + uy * 2, 1.2, F.HOOD.c[1]);
  }
  function draw(S, t, o) {
    const winter = !!(o && o.winter), spring = !!(o && o.spring), summer = !!(o && o.summer), wear = winter ? F.PUFF : F.HOOD;
    const mode = winter ? 'winter' : spring ? 'spring' : summer ? 'summer' : null;
    S.clear(); S.lit.fill(1); S.L = 1; S.A = 1;
    S.rect(0, 0, W, H, '#8e94a6');
    outside(S, t, mode);
    K.over(S, getFront(summer));
    const sway = Math.sin(t * 1.7) * 2, sw1 = Math.round(sway), sw2 = Math.round(sway * 0.5);
    // 다른 손잡이들 (봉에 매달려 같은 박자로 흔들린다)
    for (const x of [16, 56, 144, 182]) {
      const sx = x + sw1;
      S.rect(sx - 2, 49, 4, 16, '#e8e4d8'); S.vline(sx - 2, 49, 16, '#c8c2b4');
      S.ellipse(sx, 76, 10, 12, '#a8a294'); S.ellipse(sx, 76, 8, 10, '#d2d7de'); S.ellipse(sx, 75, 8.6, 10.2, '#f0ece2'); S.ellipse(sx, 76, 6, 8, '#d2d7de');
    }
    // 창 위 LED 안내 (주황 글자가 흐른다)
    S.rect(118, 88, 58, 11, '#1c1e32'); S.frame(118, 88, 58, 11, '#70768e');
    S.clip(119, 89, 56, 9); { let tx = 176 - Math.floor(t * 9) % 110; tx = K.text(S, tx, 89, '다음 역', '#ffb030', 's') + 6; K.text(S, tx, 89, '달빛', '#6ae090', 's'); } S.unclip();
    // 철교 기둥이 지나며 빛이 잠깐 끊긴다
    const gx = girderX(t);
    if (gx > WX0 - 30 && gx < WX1 + 10) S.mul(0, 0, W, H, [0.9, 0.9, 0.94]);
    // 앞사람들의 폰 불빛: C는 왼쪽 틈으로 작은 화면, B는 오른쪽에 큰 화면과 턱에 닿은 빛
    if (summer) {   // 여름: C의 폰 자리에 손풍기 (흰 손잡이, 둥근 망, 돌아가는 날개 셋)
      const fx = 63, fy = 208, a0 = t * 22;
      S.rect(fx - 2, fy + 7, 5, 16, '#e8e8ee'); S.vline(fx - 2, fy + 7, 16, '#c4c6d0'); S.vline(fx + 2, fy + 7, 16, '#fafafc'); S.rect(fx - 1, fy + 12, 3, 2, '#7cc0f0');
      S.disc(fx, fy, 8, '#9ea4b4'); S.disc(fx, fy, 7, '#dfe4ee'); S.disc(fx, fy, 6, '#c2c8d6');
      S.A = 0.55; S.disc(fx, fy, 5.5, '#aeb8cc'); S.A = 1;
      for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; S.line(fx, fy, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, '#8ab0d8'); S.line(fx + Math.cos(a) * 2, fy + Math.sin(a) * 2 + 1, fx + Math.cos(a) * 5, fy + Math.sin(a) * 5 + 1, '#a8c4e4'); }
      S.disc(fx, fy, 1.6, '#f4f4f8'); S.px(fx, fy, '#9098a8');
      for (let k = 0; k < 8; k++) { const a = k * 0.785; S.px(Math.round(fx + Math.cos(a) * 7), Math.round(fy + Math.sin(a) * 7), '#f4f6fa'); }   // 망의 테
    } else { const fx = 58, fy = 206, b = 0.6 + 0.4 * Math.sin(t * 1.1);
      for (const [r, a] of [[14, 0.08 * b], [8, 0.14 * b]]) { S.A = a; S.disc(fx + 5, fy + 7, r, '#9ac8ff'); }
      S.A = 1; S.rect(fx, fy, 11, 16, '#10121e'); S.rect(fx + 1, fy + 1, 9, 14, '#dfe8ff'); for (let k = 0; k < 4; k++) S.hline(fx + 2, fy + 3 + k * 3, 5 - (k & 1) * 2, '#9ab0d8'); }
    { const fx = 172, fy = 246, sc = Math.floor(t * 1.6) % 5;
      for (const [r, a] of [[30, 0.08], [20, 0.12], [12, 0.18]]) { S.A = a; S.disc(fx + 9, fy + 14, r, '#9ac8ff'); }
      S.A = 0.4; S.poly([[146, 184], [152, 186], [154, 198], [148, 200]], '#cfe0ff'); S.A = 1;   // B의 턱에 닿은 빛
      S.rect(fx - 1, fy - 1, 20, 30, '#10121e'); S.rect(fx + 1, fy + 1, 16, 26, '#dfe8ff');
      for (let k = 0; k < 6; k++) { const yy = fy + 3 + ((k * 4 + sc) % 24); S.hline(fx + 3, yy, 6 + ((k * 7) % 7), k % 3 ? '#9ab0d8' : '#ff8f8f'); }
      S.ellipse(fx + 22, fy + 30, 7, 5, P.ln); S.ellipse(fx + 22, fy + 29, 6, 4, P.b);   // B의 손
    }
    // ── 내 왼손: 머리 위 손잡이 고리 (띠 → 고리 → 주먹 → 소매가 고리 아래를 지난다) ──
    const hx = 100 + sw2, hy = 84;
    S.rect(hx - 4, 49, 8, 20, '#e8e4d8'); S.vline(hx - 4, 49, 20, '#c8c2b4'); S.vline(hx + 3, 49, 20, '#fbf9f2'); S.hline(hx - 4, 66, 8, '#8a8478');
    S.ellipse(hx, hy, 16, 18, '#8a8478'); S.ellipse(hx, hy, 14, 16, '#a8a294'); S.ellipse(hx, hy - 1, 14.6, 16.2, '#f0ece2'); S.ellipse(hx, hy, 10.6, 12.6, '#8a8478'); S.ellipse(hx, hy, 9.6, 11.6, '#d2d7de');   // 고리(안쪽은 벽 색)
    S.clip(hx - 11, hy - 12, 22, 24); S.lit.fill(1); outsideHole(S, hx, hy); S.unclip();
    const fist = { x: hx, y: hy - 10 };
    S.ellipse(fist.x, fist.y, 18, 13, P.ln); S.ellipse(fist.x, fist.y - 1, 17, 12, P.b); S.ellipse(fist.x + 5, fist.y + 2, 9, 7, P.dk);
    for (let k = 0; k < 4; k++) { const fx = fist.x - 11 + k * 7.4; F.finger(S, fx, fist.y - 6 + (k === 0 || k === 3 ? 2 : 0), fx + 1, fist.y + 10 - (k === 3 ? 3 : 0), 3.6 - (k === 3 ? 0.4 : 0), false, P); }
    for (let k = 0; k < 4; k++) S.hline(fist.x - 13 + k * 7.4, fist.y - 7 + (k === 0 || k === 3 ? 2 : 0), 5, P.dk);   // 마디
    F.finger(S, fist.x - 16, fist.y + 2, fist.x - 6, fist.y + 12, 4.2, true, P);   // 엄지: 집게손가락 아래를 감는다
    F.capsule(S, hx - 1, hy - 2, hx - 4, hy + 14, 9.5, P.ln); F.capsule(S, hx - 1, hy - 2, hx - 4, hy + 13, 8.5, P.b); S.vline(hx + 3, hy, 12, P.hi);   // 손목
    if (summer) {   // 여름: 맨팔. 어깨 쪽(화면 왼쪽 아래 밖)에서 들어오는 짧은 주황 소매, 팔꿈치 안쪽 주름, 손목 안쪽의 땀 한 방울
      bareArm(S, -36 + sw2, 252, hx - 7, hy + 30, 16);
      shortSleeve(S, -36 + sw2, 252, hx - 7, hy + 30, 16, 52);
      S.A = 0.5; S.line(hx - 46, hy + 54, hx - 40, hy + 62, P.dk); S.line(hx - 50, hy + 60, hx - 45, hy + 67, P.dk); S.A = 1;
      const su = (t % 7) / 7; if (su < 0.45) { const sy = hy + 26 + Math.round(su * 30), sx = hx - 2 - Math.round(su * 10); S.px(sx, sy, '#bfe4ff'); S.px(sx, sy - 1, '#e8f6ff'); }
    } else {
      F.sleeve(S, -36 + sw2, 252, hx - 7, hy + 30, 16, wear);
      if (wear.crease) for (let k = 0; k < 5; k++) S.line(hx - 36 - k * 18, hy + 46 + k * 20, hx - 16 - k * 18, hy + 36 + k * 20, wear.crease);
      F.cuff(S, hx - 9, hy + 18, 12.5, wear);
    }
    // ── 오른손의 폰 (왼쪽 테두리에 손가락 넷, 오른쪽에 손바닥과 엄지, 소매는 오른쪽 아래 구석) ──
    const px0 = PHONE.x + sw2, py0 = PHONE.y + (Math.floor(t * 1.7) % 2 ? 0 : 0), pw = PHONE.w, ph = PHONE.h;
    if (summer) { bareArm(S, px0 + pw + 44, 440, px0 + pw + 10, py0 + 190, 24); shortSleeve(S, px0 + pw + 44, 440, px0 + pw + 10, py0 + 190, 24, 30); }
    else { F.sleeve(S, px0 + pw + 44, 440, px0 + pw + 10, py0 + 190, 24, wear); F.cuff(S, px0 + pw + 6, py0 + 172, 23, wear); }
    S.ellipse(px0 + pw + 6, py0 + 128, 22, 44, P.ln); S.ellipse(px0 + pw + 6, py0 + 127, 20.8, 42.8, P.b); S.ellipse(px0 + pw + 14, py0 + 140, 9, 26, P.dk);
    F.phoneBody(S, px0, py0, pw, ph);
    screen(S, t, px0 + 5, py0 + 9, pw - 10, ph - 22, o);
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    for (let k = 0; k < 4; k++) { const fy = py0 + 58 + k * 22; F.finger(S, px0 - 10, fy + 3, px0 + 3, fy, 5.4 - (k === 3 ? 0.8 : 0), true, P); }
    const tap = ((t + 1) % 3.6) < 0.3 ? -3 : 0;
    F.finger(S, px0 + pw + 14, py0 + ph - 12, px0 + pw - 14 + tap, py0 + ph - 2 + tap, 8.2, true, P);   // 엄지: 폰 아래 테두리를 받친다
    // 폰 불빛이 손에 희게 닿는다
    for (const [r, a] of [[84, 0.04], [62, 0.05], [44, 0.05]]) { S.A = a; S.disc(px0 + pw / 2, py0 + 96, r, '#dfe8ff'); }
    S.A = 1;
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }
  // 고리 안으로 보이는 뒷벽 (고리 안은 그냥 벽)
  function outsideHole(S, x, y) { S.ellipse(x, y, 9.6, 11.6, '#d2d7de'); }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.subwayGrip = { w: W, h: H, draw: (S, t, o) => draw(S, t, o) };
  root.PXScenes.subwayGripWinter = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, o || {}, { winter: true })) };
  root.PXScenes.subwayGripSpring = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, o || {}, { spring: true })) };   // 봄 (2026-11-16): 창밖 둑길 벚나무
  root.PXScenes.subwayGripSummer = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, o || {}, { summer: true })) };   // 여름 (2026-11-16): 반팔, 소나기구름, 손풍기
  // 차를 산 사람: 차 안 출근길 컷을 그대로 (게임이 이름 뒤에 Car를 붙여 찾는다)
  root.PXScenes.subwayGripCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.morningSubwayCar.draw(S, t, o) };
  root.PXScenes.subwayGripWinterCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.morningSubwayWinterCar.draw(S, t, o) };
  root.PXScenes.subwayGripSpringCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.morningSubwaySpringCar.draw(S, t, o) };
  root.PXScenes.subwayGripSummerCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.morningSubwaySummerCar.draw(S, t, o) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
