// 장면: 비 오는 밤 퇴근길, 편의점 앞 (19시대). 195×422 도트.
// 목표 그림체: docs/references/dot_Design4 (젖은 길에 비친 불빛, 네온 간판, 밝은 가게와 차가운 밤).
// 그리는 방식 (ART_RULES.md "풍부한 도트"의 밤 장면)
//   바탕: 하늘·먼 빌딩·건물·길을 한 번 그려 둔다. 스스로 빛나는 것(창, 간판, 가게 안)은 L=0, 나머지는 L=1.
//   매 장: 바탕을 복사 → 깜빡이는 것과 주인공 → 조명(계단으로 끊은 빛) → 덧그리기(길에 비친 모습, 비).
// 날씨 (2026-11-14): 같은 거리의 맑은 저녁 판 nightClear / nightClearBad. 비 대신 노을이 남은 하늘과 초승달, 마른 길.
//   비 오는 판(nightRain / nightRainBad)의 그림은 그대로다. 아래에서 wet이 날씨를 가른다.
// 겨울 (2026-11-14): 눈 오는 밤 nightSnow / nightSnowBad (snow), 겨울 옷만 입은 맑은 저녁 nightWinter / nightWinterBad (winter).
//   눈은 지붕·턱·차 위에 쌓이고(snowCaps), 길은 눈밭에 바퀴 자국만 젖어 비친다. 물린 날은 머리와 어깨에 눈이 쌓인다.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng, vnoise } = PX;
  const { clamp, wire } = K;

  const W = 195, H = 422;
  const GY = 292;     // 건물이 땅에 닿는 줄
  const RY = 304;     // 찻길이 시작하는 줄 (이 아래가 물에 비친다)
  const AMB = [0.36, 0.4, 0.66];
  const E = (B, f) => { B.L = 0; f(); B.L = 1; };   // 스스로 빛나는 것을 그린다
  let wet = true;     // 지금 그리는 판의 날씨 (비 / 맑음)
  const AMB_CLEAR = [0.47, 0.47, 0.72];
  let snow = false;   // 눈 오는 밤
  let winter = false; // 겨울 옷
  let xmas = false;   // 연말 장식 (2026-11-15): 편의점 벽의 꼬마전구, 문의 리스, 창 안의 작은 트리, 눈사람의 산타 모자
  const AMB_SNOW = [0.5, 0.52, 0.76];
  let spring = false; // 봄 (2026-11-15): 왼쪽 위를 덮는 벚나무 가지(가로등 불빛에 비친 밤벚꽃), 길에 떨어진 꽃잎, 날리는 꽃잎
  const BLOSSOM_NIGHT = ['#3e2440', '#5e3458', '#7e4a70', '#a0648a', '#bc82a2', '#d49eb6', '#e8bcca'];
  let blossoms = null;
  // 장마 (2026-11-16): 6~7월 비 오는 밤 nightRainSummer / nightRainSummerBad. 비 오는 밤 판 위에 더한다.
  //   보도를 지나는 우산 행렬(다섯 사람, 비닐·검정·노랑·빨강·남색 우산), 보도에 고인 물(가게 불빛이 비친다), 김 서린 가게 유리(안이 더워 아래쪽이 뿌옇고 물방울이 흘러내린 자국만 맑다),
  //   약국 벽의 빗물받이에서 보도로 콸콸 쏟아지는 물, 더 굵고 많은 비, 먼 빌딩을 덮는 물안개. 주인공 옷은 그대로(밤의 얇은 후드).
  let monsoon = false;
  // 맑은 여름 (2026-11-16): 6~8월 맑은 저녁 nightSummer / nightSummerBad. 맑은 저녁 판 위에 더한다.
  //   해가 길어 아직 밝은 노을 하늘(별 없음, 노을에 물든 뭉게구름과 높은 소나기구름), 펼친 파라솔, 편의점 앞 아이스크림 냉동고와 수박 더미,
  //   치킨집 안의 선풍기(고개를 젓는다), 차양 밑 파란 해충 퇴치등(가끔 튄다), 반팔 차림으로 보도를 지나는 사람들(부채질, 아이스크림), 주인공은 반팔 티(kit.HERO_SUMMER).
  let summer = false;
  const AMB_SUMMER = [0.6, 0.58, 0.76];
  // 가을 (2026-11-16): 9~11월 nightAutumn / nightAutumnBad / nightRainAutumn / nightRainAutumnBad. 봄 판의 벚나무 가지가 같은 자리에서 은행나무 가지가 된다(가로등 불빛에 노란 잎),
  //   보도와 찻길 가장자리에 떨어진 은행잎, 팔랑이며 내리는 잎. 주인공 옷은 기본(얇은 주황 후드)
  let autumn = false;
  const GINKGO_NIGHT = ['#3a2c1c', '#5a4424', '#7c5c2c', '#9e7a34', '#c09840', '#dcb650', '#f0d070'];
  const SKYU = [[0, '#1c2a6c'], [0.3, '#3a4a9c'], [0.55, '#8862a0'], [0.78, '#e0847a'], [1, '#ffc070']];
  const UCLOUD = ['#ffd8b8', '#f4a890', '#c87c98', '#8e5e90', '#6a4e86', '#54467a'];
  function summerDeco(B) {
    // 편의점 앞 아이스크림 냉동고 (비 오는 날의 우산 통 자리): 흰 몸체, 파란 뚜껑, 옆면의 아이스바 그림 둘
    B.rect(121, 274, 14, 18, '#e8ecf4'); B.vline(121, 274, 18, '#ffffff'); B.hline(121, 274, 14, '#ffffff'); B.vline(134, 274, 18, '#a8acc0'); B.hline(121, 291, 14, '#8e90a8');
    B.rect(121, 274, 14, 3, '#3f78d0'); B.hline(121, 274, 14, '#7ab0f0');
    B.rect(124, 280, 3, 7, '#f06a8a'); B.rect(129, 280, 3, 7, '#7ac8f0'); B.vline(125, 287, 2, '#d8c8a0'); B.vline(130, 287, 2, '#d8c8a0');
    // 수박 더미: 문 왼쪽 보도, 나무 받침 위. 짙은 초록에 검은 줄, 맨 위는 반으로 자른 것(빨간 속)
    B.rect(59, 290, 11, 2, '#8a6a40');
    for (const [cx, cy] of [[61.5, 287], [66.5, 287]]) { B.disc(cx, cy, 3.2, '#2e7a48'); B.disc(cx - 1, cy - 1, 1.4, '#4f9a60'); B.px(cx + 1, cy - 2, '#1e5030'); B.px(cx + 2, cy, '#1e5030'); B.px(cx, cy + 2, '#1e5030'); }
    B.disc(64, 282, 3, '#2e7a48'); B.ellipse(64, 282, 2.2, 1.6, '#e8485a'); B.hline(63, 281, 3, '#f8788a'); B.px(64, 283, '#2a1a30');
    // 차양 밑 해충 퇴치등: 파란 형광관 (빛은 lights, 가끔 튀는 불꽃은 summerLive)
    B.vline(40, 232, 3, '#2a2a44');
    B.L = 0; B.rect(36, 235, 9, 3, '#3a3a60'); B.hline(37, 236, 7, '#9ad0ff'); B.px(40, 236, '#e8f8ff'); B.L = 1;
  }
  // 여름에만 움직이는 것: 치킨집 안의 선풍기(고개를 젓는다), 해충 퇴치등의 불꽃
  function summerLive(S, t) {
    S.L = 0;
    const sw = Math.sin(t * 0.9), rx = 1.6 + Math.abs(sw) * 1.6, fx = 6 + Math.round(sw * 1.2);
    S.vline(6, 254, 12, '#8a8aa0'); S.hline(4, 265, 5, '#8a8aa0');
    S.ellipse(fx, 251, rx, 3.2, '#c8ccdc'); S.ellipse(fx, 251, Math.max(0.8, rx - 1.2), 2, '#eef0f8'); S.px(fx, 251, '#5a5a78');
    if ((t % 3.7) < 0.1) { S.px(40, 236, '#ffffff'); S.px(39, 235, '#dff4ff'); S.px(41, 237, '#dff4ff'); }
    S.L = 1;
  }
  const puddle = new Uint8Array(W * H);   // 보도에 고인 물 (0..255, post에서 위 그림이 비친다)
  function monsoonDeco(B) {
    // 보도의 물웅덩이: 낮은 데 고였다. 가장자리는 얕다
    for (const [cx, cy, rx, ry] of [[22, 299, 15, 2.6], [78, 300, 20, 3], [118, 298, 10, 2.2], [182, 299, 13, 2.8]]) {
      for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d > 1 || y <= GY || y >= RY || x < 0 || x >= W) continue;
        puddle[y * W + x] = d > 0.7 ? 140 : 230;
        B.mul(x, y, 1, 1, [0.62, 0.64, 0.8]);
      }
    }
    // 가게 유리의 김: 안이 더워 아래쪽이 뿌옇다. 물방울이 흘러내린 자국만 맑다 (창틀은 그대로)
    const trails = [];
    for (let i = 0; i < 11; i++) trails.push([SX0 + 3 + Math.floor(hash(i * 7 + 3) * (SX1 - SX0 - 6)), 250 + Math.floor(hash(i * 11 + 5) * 24)]);
    B.L = 0;
    for (let y = 254; y < 288; y++) for (let x = SX0 + 2; x < SX1 - 2; x++) {
      if (B.lit[y * W + x] > 0.5) continue;
      let clear = false;
      for (const [tx, ty] of trails) if (y >= ty && (x === tx || (x === tx + 1 && hash2(tx, y) < 0.3))) { clear = true; break; }
      if (clear) continue;
      B.A = Math.min(0.8, (y - 254) / 34 * 0.95) * (0.8 + vnoise(x / 7, y / 5, 61) * 0.35);
      B.px(x, y, '#c2ccd6');
    }
    B.A = 1;
    for (const [tx, ty] of trails) { B.px(tx, ty, '#ffffff'); B.px(tx, ty + 1, '#eaf2ff'); }
    // 치킨집 유리에도 옅게
    for (let y = 256; y < 274; y++) for (let x = 4; x < 29; x++) { if (B.lit[y * W + x] > 0.5) continue; B.A = (y - 256) / 18 * 0.6; B.px(x, y, '#c8bcb0'); }
    B.A = 1; B.L = 1;
    // 약국 벽의 빗물받이: 전광판 아래에서 보도까지, 아래 끝이 꺾여 보도로 쏟아진다 (물줄기는 gush에서)
    B.rect(192, 112, 3, 174, '#8e90a8'); B.vline(192, 112, 174, '#b4b6c8'); B.vline(194, 112, 174, '#62648a');
    for (let y = 130; y < 286; y += 36) B.rect(191, y, 5, 2, '#62648a');
    B.rect(188, 284, 7, 4, '#8e90a8'); B.hline(188, 284, 7, '#b4b6c8'); B.rect(188, 286, 2, 3, '#62648a');
  }
  // 우산 행렬: 보도를 지나는 사람 다섯. 주인공보다 두세 칸 뒤라 조금 작다(56~64칸). 실루엣과 우산 색으로만 읽힌다
  const WALKERS = [
    { x0: 10, sp: 11, dir: 1, coat: '#2a2848', hi: '#4a4a74', um: ['#1e2040', '#3a3c64'], h: 62 },
    { x0: 96, sp: 9, dir: -1, coat: '#4a3a40', hi: '#6a5a60', um: ['#d8b030', '#f4d860'], h: 58 },
    { x0: 150, sp: 13, dir: 1, coat: '#3a3458', hi: '#5a5880', um: ['#b8d0ea', '#eaf6ff'], vinyl: true, h: 64 },
    { x0: 40, sp: 8, dir: -1, coat: '#2c3050', hi: '#4c5078', um: ['#b83a40', '#dc5c58'], h: 56 },
    { x0: 200, sp: 10, dir: 1, coat: '#34304a', hi: '#56506e', um: ['#2b356c', '#4a5ca8'], h: 60 },
  ];
  // 택시는 보도보다 앞에 있어, 그 뒤를 지나는 사람은 택시에 가린다 (택시 모양을 한 번 떠 둔다)
  let taxiMask = null;
  function getTaxiMask() {
    if (taxiMask) return taxiMask;
    const T = new PX.Surface(W, H), keep = road.slice();
    T.col.fill(-1); drawTaxi(T); road.set(keep);
    taxiMask = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (T.col[i * 3] !== -1) taxiMask[i] = 1;
    return taxiMask;
  }
  // 여름의 행인: 같은 다섯 사람이 우산 없이 반팔 차림(흰·하늘·노랑·분홍·풀빛 셔츠, 맨팔). 둘째는 부채질, 넷째는 아이스크림
  const WALKERS_SUMMER = [['#dcd8cc', '#f6f4ec'], ['#6aa0d8', '#9cc8f0'], ['#e8c850', '#f8e890'], ['#d07088', '#eaa0b0'], ['#5a8a6c', '#86b494']];
  function walkers(S, t, B) {
    S.L = 1;
    const span = W + 80;
    for (let i = 0; i < WALKERS.length; i++) {
      const w = summer ? Object.assign({}, WALKERS[i], { coat: WALKERS_SUMMER[i][0], hi: WALKERS_SUMMER[i][1] }) : WALKERS[i];
      const x = Math.round(((w.x0 + w.dir * t * w.sp) % span + span) % span - 40);
      if (x < -30 || x > W + 4) continue;
      const fy = GY + 3 + (i % 3);                                  // 발 (주인공의 발 303보다 위 = 뒤)
      const step = Math.floor(t * 5 + i * 1.3) & 1, bob = step ? 0 : 1, ty = fy - w.h + bob;
      // 다리와 신발
      S.rect(x + (step ? 2 : 4), fy - 14, 3, 14, w.coat); S.rect(x + (step ? 8 : 6), fy - 14, 3, 14, w.coat);
      S.hline(x + (step ? 1 : 4), fy - 1, 4, '#16162a'); S.hline(x + (step ? 8 : 6), fy - 1, 4, '#16162a');
      // 몸: 가게 불빛을 받는 오른쪽 가장자리가 한 줄 밝다. 우산을 든 팔
      S.rect(x + 1, ty + 10, 11, w.h - 24, w.coat); S.vline(x + 11, ty + 11, w.h - 26, w.hi); S.hline(x + 2, ty + 10, 9, w.hi);
      S.rect(x + (w.dir > 0 ? 9 : 1), ty + 12, 3, 10, w.hi); S.rect(x + (w.dir > 0 ? 10 : 1), ty + 7, 2, 5, '#d8b090');
      // 머리 (실루엣)와 목
      S.rect(x + 4, ty + 7, 5, 3, '#c89878'); S.rect(x + 3, ty + 1, 7, 7, '#201c30'); S.hline(x + 3, ty + 1, 7, '#302c44');
      if (summer) { // 반팔: 소매 아래는 맨팔. 둘째는 부채를 흔들고, 넷째는 아이스크림을 들었다
        const ax = x + (w.dir > 0 ? 9 : 1);
        S.rect(ax, ty + 16, 3, 7, '#d8b090'); S.px(ax + (w.dir > 0 ? 2 : 0), ty + 17, '#f0cca8');
        if (i === 1) { const fy = ty + 13 + (Math.floor(t * 4) & 1 ? 0 : 2); S.rect(ax + (w.dir > 0 ? 3 : -4), fy, 4, 4, '#f6d24c'); S.px(ax + (w.dir > 0 ? 4 : -3), fy + 1, '#fff4b0'); }
        if (i === 3) { const ix = ax + (w.dir > 0 ? 3 : -1); S.vline(ix, ty + 17, 5, '#d8c8a0'); S.rect(ix - 1, ty + 12, 3, 5, '#f08aa0'); S.px(ix - 1, ty + 12, '#fbc0cc'); }
        continue;
      }
      // 우산: 머리 위 둥근 지붕. 위 가장자리가 밝고 살이 보인다. 비닐 우산은 비친다
      const ux = x + 6, uy = ty - 2;
      if (w.vinyl) S.A = 0.55;
      for (let yy = -8; yy <= 0; yy++) for (let xx = -13; xx <= 13; xx++) {
        const d = (xx * xx) / 169 + (yy * yy) / 64;
        if (d > 1) continue;
        if (yy === 0 && ((xx + 13) % 6 === 0)) continue;
        let c = ((xx + 13 + yy) % 7 === 0) ? w.um[0] : w.um[1];
        if (d < 0.8 && yy > -3) c = w.um[0];
        if (d > 0.82 && yy < -2) c = w.um[1];
        S.px(ux + xx, uy + yy, c);
      }
      S.A = 1;
      S.vline(ux, uy - 10, 3, '#c9cbd8'); S.vline(ux, uy + 1, ty + 7 - uy, '#9a9cb4');
      // 우산 끝에서 떨어지는 물
      const u = (t * 1.6 + i * 0.41) % 1; if (u < 0.7) S.px(ux + 12 * w.dir, uy + 1 + Math.round(u * u * 30), '#9fb4e8');
    }
    const m = getTaxiMask();
    for (let y = TYW - 52; y <= RY; y++) for (let x = 0; x < TX + 100; x++) { const i = y * W + x; if (!m[i]) continue; S.col[i * 3] = B.col[i * 3]; S.col[i * 3 + 1] = B.col[i * 3 + 1]; S.col[i * 3 + 2] = B.col[i * 3 + 2]; S.lit[i] = B.lit[i]; }
  }
  // 빗물받이 끝에서 보도로 쏟아지는 물줄기, 튀는 물방울, 거품
  function gush(S, t) {
    S.L = 1;
    const g = Math.floor(t * 9) & 1;
    for (let k = 0; k < 7; k++) { const yy = 288 + k; S.px(189, yy, k < 2 ? '#dfe8ff' : g ? '#c8d8f8' : '#b0c2ec'); S.px(190, yy, k === 3 ? '#b8c8f0' : '#eef4ff'); if (k > 2 && (k + g) & 1) S.px(188, yy, '#b8c8f0'); }
    for (let k = 0; k < 9; k++) {
      const u = (t * 2.6 + k * 0.23) % 1, dx = Math.round((k - 4) * u * 1.6), dy = Math.round(-6 * u * (1 - u) + u * 2);
      S.px(189 + dx, 295 + dy, u < 0.5 ? '#eef4ff' : '#b8c8f0');
    }
    S.A = 0.55; S.ellipse(189, 296, 6, 1.8, '#c8d4f0'); S.A = 1;
    for (let k = 0; k < 6; k++) if (hash(k * 13 + Math.floor(t * 8)) < 0.6) S.px(184 + k * 2, 295 + (k & 1), '#f4f8ff');
  }
  function springDeco(B) {
    // 가지: 화면 왼쪽 위 모서리에서 들어와 오른쪽으로 뻗는다 (어둡게, 조명을 받는다)
    B.L = 1;
    const br = (pts, wd) => { for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < wd; k++) B.line(pts[i][0], pts[i][1] + k, pts[i + 1][0], pts[i + 1][1] + k, k === 0 ? '#5a4050' : '#2a1c2c'); };
    br([[-2, 14], [20, 18], [46, 16], [72, 22], [96, 20]], 3); br([[20, 18], [30, 36], [26, 56]], 2); br([[46, 16], [58, 4], [70, -2]], 2); br([[72, 22], [84, 34], [100, 40]], 1); br([[30, 36], [44, 44]], 1);
    // 꽃: 스스로 조금 빛나는 색으로(L=0). 가로등과 가게 불빛이 닿는 아래쪽이 밝다
    if (!blossoms) blossoms = K.makePuffs(73, [[-6, 2, 30, 0.8], [26, 10, 22], [52, 4, 18], [30, 40, 15], [76, 18, 14], [94, 34, 10]], 0.13, 1.8, 4.0, (x, y, q) => 0.08 + vnoise(x / 15, y / 12, 43) * 0.75 + y / 160 + (q > 0.8 ? 0.1 : 0));
    B.L = 0;
    for (const p of blossoms) K.drawPuff(B, p, autumn ? GINKGO_NIGHT : BLOSSOM_NIGHT);
    // 길에 떨어진 꽃잎(가을에는 은행잎, 더 많이): 가게 불빛 앞 보도와 찻길 가장자리 (조명을 받는 밝은 색)
    B.L = 1;
    const r = rng(31), fall = autumn ? ['#e8c450', '#f4dc78', '#c09838'] : ['#f2bccc', '#fbd6e0', '#d4a0b4'];
    for (let i = 0; i < (autumn ? 60 : 34); i++) { const x = 10 + (r() * 180 | 0), y = GY - 2 + (r() * 26 | 0); B.px(x, y, r() < 0.5 ? fall[0] : fall[1]); if (autumn && r() < 0.5) B.px(x + 1, y, fall[2]); }
    for (let i = 0; i < 18; i++) { const x = (r() * 60 | 0), y = 6 + (r() * 60 | 0); if (vnoise(x / 9, y / 9, 44) > 0.5) B.px(x, y + 60, fall[2]); }   // 가지 아래 담벼락에 붙은 꽃잎
  }
  function petalsNight(S, t) {
    S.L = 0;
    for (let i = 0; i < (autumn ? 10 : 8); i++) {
      const per = 8 + (i % 3) * 2.1, u = ((t + i * 3.3) % per) / per;
      const x = 10 + (i * 23) % 90 + u * 80 + Math.sin(u * 8 + i) * (autumn ? 10 : 6), y = 20 + (i % 4) * 12 + u * 300 + Math.sin(u * 13 + i) * 3;
      if (y > 330) continue;
      const lit = autumn ? (y > 200 ? '#f4dc78' : '#a88838') : (y > 200 ? '#f0b8ca' : '#b07a94');   // 아래로 내려오면 가게 불빛에 밝아진다
      S.px(Math.round(x), Math.round(y), lit); if ((i + Math.floor(u * 5)) & 1) S.px(Math.round(x) + 1, Math.round(y), lit);
      if (autumn && Math.sin(u * 8 + i) > 0.5) S.px(Math.round(x), Math.round(y) + 1, lit);   // 팔랑이는 부채꼴 잎
    }
    S.L = 1;
  }

  // ───────── 하늘과 먼 빌딩 ─────────
  const SKYK = [[0, '#0c0f2e'], [0.4, '#181b46'], [0.75, '#2e2a60'], [1, '#5a3f78']];
  const NCLOUD = ['#36366c', '#2d2d60', '#262654', '#232150', '#2b2457', '#35295d'];
  // 맑은 저녁: 해가 막 넘어가 지평선에 노을이 남았다. 구름은 아래쪽만 물들고, 별과 초승달이 떴다.
  const SKYC = [[0, '#121848'], [0.34, '#262a6e'], [0.6, '#5c4488'], [0.82, '#c0648a'], [1, '#f49c6e']];
  const CCLOUD = ['#f0908a', '#c06c9a', '#84528e', '#5e4484', '#4a3c7a', '#3e3672'];
  const stars = [];
  const MOON = [124, 52];
  function drawSkyClear(B) {
    B.col.set(K.bandSky(W, H, summer ? SKYU : SKYC, 16, 122));
    B.lit.fill(0);
    B.L = 0;
    const r = rng(91);
    if (summer) { // 여름: 아직 밝아 별이 없다. 노을에 물든 뭉게구름과 오른쪽의 높은 소나기구름
      B.px(150, 30, '#fff6e0');
      for (const [x, y, w, h, n, seed] of [[40, 84, 90, 12, 34, 21], [100, 110, 70, 9, 24, 23], [166, 118, 76, 46, 52, 26], [10, 120, 54, 8, 18, 27]]) K.blitCloud(B, K.makeCloud(seed, w, h, n, { puff: 0.09 }), x, y, UCLOUD);
      return;
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * W | 0, y = Math.pow(r(), 1.5) * 96 | 0, q = r();
      B.px(x, y, q < 0.2 ? '#ffffff' : q < 0.6 ? '#b8c0f0' : '#7c84c8');
      if (q < 0.2) stars.push([x, y, r() * 6]);
    }
    // 초승달
    for (const [rad, a] of [[19, 0.07], [13, 0.1], [9, 0.14]]) { B.A = a; B.disc(MOON[0], MOON[1], rad, '#c8ccff'); }
    B.A = 1;
    for (let yy = -7; yy <= 7; yy++) for (let xx = -7; xx <= 7; xx++) {
      if (xx * xx + yy * yy > 46) continue;
      const ex = xx - 3.6, ey = yy + 1.8;
      if (ex * ex + ey * ey <= 36) continue;
      B.px(MOON[0] + xx, MOON[1] + yy, xx < -4 ? '#fffbe0' : '#ffe9a0');
    }
    for (const [x, y, w, h, n, seed] of [[40, 80, 96, 10, 34, 21], [168, 62, 90, 9, 30, 22], [96, 104, 70, 8, 24, 23]]) {
      K.blitCloud(B, K.makeCloud(seed, w, h, n, { puff: 0.08 }), x, y, CCLOUD);
    }
  }
  // 눈 오는 밤: 구름이 도시 불빛을 받아 하늘이 불그스름하게 밝다
  const SKYS = [[0, '#22244e'], [0.4, '#33305e'], [0.75, '#52446f'], [1, '#86627e']];
  const SCLOUD = ['#5a4c7a', '#4c4270', '#423a68', '#3a3462', '#40366a', '#4a3c70'];
  function drawSky(B) {
    B.col.set(K.bandSky(W, H, snow ? SKYS : SKYK, 14, 156));
    B.lit.fill(0);
    B.L = 0;
    for (const [x, y, w, h, n, seed] of [[150, 40, 130, 30, 46, 12], [36, 64, 120, 32, 44, 11], [110, 104, 170, 30, 56, 13], [8, 118, 90, 24, 30, 14], [188, 132, 90, 26, 30, 15]]) {
      K.blitCloud(B, K.makeCloud(seed, w, h, n, { puff: 0.13 }), x, y, snow ? SCLOUD : NCLOUD);
    }
  }
  const SKYLINE = [
    { base: 150, n: 15, h: [36, 98], w: [8, 15], seed: 51, body: '#30346c', edge: '#3c417c', lit: 0.2, warm: '#d8b070', cool: '#90a8dc' },
    { base: 158, n: 12, h: [26, 72], w: [9, 17], seed: 52, body: '#232758', edge: '#2e336a', lit: 0.26, warm: '#f0c468', cool: '#a8d2f0' },
    { base: 166, n: 9, h: [16, 48], w: [10, 20], seed: 53, body: '#181b46', edge: '#222656', lit: 0.3, warm: '#f6cc70', cool: '#b6dcf4' },
  ];
  // 맑은 저녁의 먼 빌딩: 노을 앞의 실루엣. 멀수록 노을에 물든 보라
  const SKYLINE_CLEAR = [
    { body: '#5a4a8c', edge: '#7a5c98' }, { body: '#3a3874', edge: '#4c4684' }, { body: '#222558', edge: '#2e3068' },
  ].map((c, i) => Object.assign({}, SKYLINE[i], c));
  const beacons = [];
  function drawSkyline(B) {
    B.L = 0;
    for (const L of (wet || snow ? SKYLINE : SKYLINE_CLEAR)) {
      const r = rng(L.seed);
      B.rect(0, L.base - 8, W, 150, L.body);
      for (let i = 0; i < L.n; i++) {
        const w = L.w[0] + (r() * (L.w[1] - L.w[0]) | 0);
        const x = Math.round((i + r() * 0.7) * (W / L.n)) - 3;
        const h = L.h[0] + (Math.pow(r(), 1.6) * (L.h[1] - L.h[0]) | 0), y = L.base - h;
        B.rect(x, y, w, h + 150, L.body); B.vline(x, y, h + 150, L.edge); B.hline(x, y, w, L.edge);
        const wy = 3 + (r() * 2 | 0), wx = 2 + (r() * 2 | 0), cool = r() < 0.4;
        for (let yy = y + 3; yy < L.base + 10; yy += wy) for (let xx = x + 2; xx < x + w - 1; xx += wx) {
          const q = r();
          if (q < L.lit) B.px(xx, yy, (q < L.lit * 0.25) !== cool ? L.cool : L.warm);
        }
        const top = r();
        if (top < 0.3) { B.rect(x + 2, y - 3, w - 4, 3, L.body); B.hline(x + 2, y - 3, w - 4, L.edge); }
        else if (top < 0.5) { B.vline(x + (w >> 1), y - 8, 8, L.edge); if (h > 50) { const ph = r() * 6; if (!beacons.done) beacons.push([x + (w >> 1), y - 9, ph]); } }
        else if (top < 0.62 && w > 10) { B.rect(x + 2, y - 5, w - 4, 4, '#3a2a5e'); B.hline(x + 3, y - 4, w - 6, L.base === SKYLINE[0].base ? '#c070a0' : '#ff8ac0'); }
      }
    }
  }

  // ───────── 작은 부품 ─────────
  // 밤의 창. kind: 'warm' 불 켠 방, 'dark' 불 끈 방
  function nwin(B, x, y, w, h, kind, deco) {
    B.rect(x - 1, y - 1, w + 2, h + 2, '#55587a');
    B.rect(x, y, w, h, '#c9cbd8');
    const gx = x + 1, gy = y + 1, gw = w - 2, gh = h - 2;
    E(B, () => {
      if (kind === 'warm') B.vgrad(gx, gy, gw, gh, [[0, '#ffe08a'], [1, '#f0a850']]);
      else { B.rect(gx, gy, gw, gh, '#171b42'); for (let k = 0; k < gh; k++) { const sx = gx + ((k * 0.8 + 3) % gw | 0); B.px(sx, gy + k, '#28306a'); B.px(Math.min(gx + gw - 1, sx + 1), gy + k, '#222a5c'); } }
      if (deco) deco(gx, gy, gw, gh);
    });
    B.vline(x + (w >> 1), y, h, '#c9cbd8');
    B.rect(x - 2, y + h, w + 4, 2, '#b4b6c8'); B.hline(x - 2, y + h, w + 4, '#dcdde8');
    B.mul(x - 1, y + h + 2, w + 3, 2, [0.7, 0.7, 0.8]);
  }
  function acUnit(B, x, y) {
    B.rect(x, y, 15, 11, '#c4c6d4'); B.hline(x, y, 15, '#e4e5ee'); B.vline(x + 14, y, 11, '#8e90a8'); B.hline(x, y + 10, 15, '#7e8098');
    B.disc(x + 5.5, y + 5.5, 3.8, '#4a4e70'); B.disc(x + 5.5, y + 5.5, 2.6, '#2e3254'); B.px(x + 5, y + 5, '#9a9cb4');
    for (let k = 0; k < 3; k++) B.hline(x + 11, y + 3 + k * 2, 2, '#8e90a8');
    B.hline(x - 1, y + 12, 17, '#5d6080'); B.px(x + 1, y + 11, '#5d6080'); B.px(x + 13, y + 11, '#5d6080');
  }
  // 세로 네온 간판
  function neon(B, x, y, str, c, glow, bg, on) {
    const h = str.length * 11 + 3;
    B.rect(x - 1, y - 1, 16, h + 2, '#4a4c6a');
    E(B, () => {
      B.rect(x, y, 14, h, bg);
      B.frame(x, y, 14, h, on ? glow : bg);
      K.text(B, x + 2, y + 2, str, on ? c : glow, 'b', { vertical: true });
    });
  }

  // ───────── 건물: 왼쪽 (치킨집) ─────────
  function drawLeft(B) {
    const x1 = 46, top = 70;
    B.rect(0, top, x1, GY - top, '#8c8ea8');
    for (let y = top; y < GY; y += 4) B.hline(0, y + 3, x1, '#7a7c98');
    for (let y = top, k = 0; y < GY; y += 4, k++) for (let x = (k & 1) ? 4 : 0; x < x1; x += 8) B.px(x, y + 1, '#7a7c98');
    B.rect(x1 - 2, top, 2, GY - top, '#6c6e8a');
    B.rect(0, top - 6, x1 + 2, 6, '#9c9eb6'); B.hline(0, top - 6, x1 + 2, '#c0c2d2'); B.hline(0, top - 1, x1 + 2, '#62648a');
    // 옥상의 안테나와 화분
    B.vline(10, top - 22, 16, '#3c3e60'); B.hline(6, top - 20, 9, '#3c3e60'); B.hline(7, top - 16, 7, '#3c3e60');
    B.rect(26, top - 12, 12, 6, '#5a5c7c'); B.hline(26, top - 12, 12, '#7a7c98');
    // 4층: TV 켠 방
    nwin(B, 5, 82, 20, 24, 'dark', (gx, gy, gw, gh) => { B.rect(gx, gy, gw, gh, '#2c3a78'); B.rect(gx + 2, gy + 13, 8, 5, '#9cc4f4'); B.rect(gx + 12, gy + 9, 5, gh - 9, '#1a2050'); });
    acUnit(B, 28, 94);
    B.hline(0, 116, x1, '#6c6e8a'); B.hline(0, 117, x1, '#a0a2b8');
    // 3층: 불 켠 창과 실외기
    nwin(B, 5, 128, 20, 24, 'warm', (gx, gy, gw, gh) => {
      B.rect(gx, gy, 5, gh, '#ffd070'); B.vline(gx + 2, gy, gh, '#e8a850');
      B.rect(gx + 11, gy + 10, 5, gh - 10, '#7a4a3a'); B.rect(gx + 12, gy + 7, 3, 4, '#5a3430'); // 방 안의 사람
    });
    acUnit(B, 28, 140);
    // 2층: 불 끈 창, 빨랫대
    nwin(B, 5, 176, 20, 24, 'dark');
    B.hline(3, 203, 26, '#3c3e60'); B.rect(6, 204, 4, 6, '#b8a8c8'); B.rect(12, 204, 5, 8, '#8a9ac8'); B.rect(19, 204, 4, 5, '#c8b8a8');
    // 가스관
    B.vline(31, 112, 110, '#c8a030'); B.vline(32, 112, 110, '#8a6a20'); B.hline(26, 214, 6, '#c8a030');
    // 1층: 차양, 호프집 창, 문
    B.rect(0, 222, x1, GY - 222, '#6e5a62');
    for (let x = 0; x < x1 + 2; x++) {
      const s = Math.floor(x / 5) & 1, c = s ? ['#e8dcc8', '#b8ac9c'] : ['#b8403c', '#7e2a30'];
      B.vline(x, 224, 8, c[0]); B.px(x, 231, c[1]);
      const k = x % 5; B.vline(x, 232, k === 0 || k === 4 ? 1 : 2, c[0]);
    }
    B.hline(0, 223, x1 + 2, '#4a3a48');
    E(B, () => {
      B.vgrad(4, 240, 25, 34, [[0, '#ffd27a'], [1, '#f09a48']]);
      B.rect(15, 240, 3, 4, '#5a3430'); B.rect(13, 244, 7, 3, '#ffe9a8'); B.hline(12, 247, 9, '#c87a38'); // 등
      // 술 마시는 두 사람
      B.rect(7, 256, 7, 18, '#5a3a48'); B.disc(10.5, 253.5, 3, '#4a2e40');
      B.rect(20, 258, 7, 16, '#6a4250'); B.disc(23.5, 255.5, 3, '#4a2e40');
      B.rect(15, 262, 3, 5, '#ffe9a8'); B.hline(15, 262, 3, '#fffbe6'); B.hline(5, 267, 23, '#8a4a30');
      B.rect(5, 242, 8, 6, '#d8503a'); B.hline(6, 244, 6, '#ffe9a8'); B.hline(6, 246, 4, '#ffe9a8');
    });
    B.frame(3, 239, 27, 36, '#3a2e3e'); B.vline(16, 240, 34, '#3a2e3e');
    B.rect(32, 240, 12, 52, '#5a4038'); B.frame(32, 240, 12, 52, '#3a2a2e'); B.vline(41, 264, 6, '#c8a860');
    E(B, () => { B.rect(34, 244, 8, 12, '#f4b860'); B.rect(36, 248, 4, 8, '#7a4a3a'); });
    // 맥주 상자
    B.rect(1, 278, 12, 7, '#d8a830'); B.frame(1, 278, 12, 7, '#8a6820'); B.rect(1, 285, 12, 7, '#c84038'); B.frame(1, 285, 12, 7, '#7a2630');
    for (let k = 0; k < 3; k++) { B.vline(4 + k * 3, 280, 4, '#8a6820'); B.vline(4 + k * 3, 287, 4, '#7a2630'); }
    // 돌출 간판은 draw에서 (깜빡임)
  }

  // ───────── 건물: 가운데 (편의점) ─────────
  const SX0 = 58, SX1 = 160;
  function drawStore(B) {
    // 골목 틈
    E(B, () => {
      B.rect(46, 150, 12, GY - 150, '#121433');
      B.rect(49, 196, 4, 9, '#ff7a9a'); B.px(50, 198, '#ffd0dc'); B.px(51, 202, '#ffd0dc');
      B.px(54, 224, '#f6cc70'); B.px(48, 236, '#b6dcf4'); B.px(55, 252, '#f6cc70'); B.rect(50, 262, 3, 2, '#f0a850');
    });
    // 2층 벽돌
    K.brick(B, SX0, 150, SX1 - SX0, 72, { tones: ['#a8584a', '#b46650', '#984c44', '#c07458'], mortar: '#7c4444' });
    B.rect(SX0, 150, 2, 72, '#7c4444'); B.rect(SX1 - 2, 150, 2, 72, '#6a3a40');
    B.rect(SX0 - 2, 143, SX1 - SX0 + 4, 7, '#a8a2b0'); B.hline(SX0 - 2, 143, SX1 - SX0 + 4, '#d0ccd6'); B.hline(SX0 - 2, 149, SX1 - SX0 + 4, '#6a6682');
    B.mul(SX0, 150, SX1 - SX0, 3, [0.7, 0.7, 0.8]);
    // 옥상: 물탱크, 옥탑방
    B.box(70, 120, 20, 20, '#c8a03a'); B.rect(72, 121, 3, 18, '#e0bc58'); B.rect(85, 121, 4, 18, '#9a7828');
    for (let k = 0; k < 3; k++) B.hline(71, 125 + k * 5, 18, '#a8842c');
    B.rect(72, 140, 2, 3, '#3c3e60'); B.rect(86, 140, 2, 3, '#3c3e60');
    B.rect(104, 122, 40, 21, '#9aa0b0'); B.rect(102, 119, 44, 3, '#6e7288'); B.hline(102, 119, 44, '#9a9eb4');
    E(B, () => { B.vgrad(110, 127, 12, 10, [[0, '#ffe08a'], [1, '#f0a850']]); B.rect(113, 131, 4, 6, '#8a5a40'); });
    B.frame(109, 126, 14, 12, '#4a4e6a'); B.rect(130, 127, 9, 16, '#3a6a70'); B.frame(130, 127, 9, 16, '#28484e');
    // 2층 창
    nwin(B, 70, 164, 30, 32, 'warm', (gx, gy, gw, gh) => {
      B.rect(gx, gy, 7, gh, '#ffeeb8'); B.vline(gx + 3, gy, gh, '#f0c880'); B.vline(gx + 6, gy, gh, '#e8b060');
      B.rect(gx + gw - 6, gy, 6, gh, '#ffeeb8'); B.vline(gx + gw - 3, gy, gh, '#f0c880');
      B.rect(gx + 9, gy + gh - 8, 4, 8, '#b8683a'); K.tuft(B, 61, gx + 11, gy + gh - 11, 4, 4, ['#3a4a30', '#4a6238', '#5a7a40', '#6f9248'], 8);
    });
    nwin(B, 118, 164, 30, 32, 'dark');
    acUnit(B, 102, 200);
    B.vline(155, 152, 70, '#c8a030'); B.vline(156, 152, 70, '#8a6a20');
    B.vline(64, 150, 72, '#9a9eb4'); B.vline(65, 150, 72, '#6e7288');
    // 간판
    E(B, () => {
      B.rect(SX0, 222, SX1 - SX0, 17, '#f2fbf6');
      B.rect(SX0, 222, SX1 - SX0, 2, '#18a48c'); B.rect(SX0, 236, SX1 - SX0, 1, '#f6c840'); B.rect(SX0, 237, SX1 - SX0, 2, '#18a48c');
      B.rect(SX0, 224, 18, 12, '#18a48c');
      for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { // 초승달
        if (xx * xx + yy * yy > 18) continue;
        const ex = xx - 2.4, ey = yy + 1.2;
        if (ex * ex + ey * ey <= 12) continue;
        B.px(SX0 + 8 + xx, 230 + yy, '#ffe070');
      }
      B.px(SX0 + 13, 227, '#ffffff'); B.px(SX0 + 14, 232, '#d8f4ec');
      K.text(B, SX0 + 21, 225, '달빛편의점', '#0f6e62', 'b');
      B.rect(SX1 - 20, 224, 20, 12, '#f07a30'); K.text(B, SX1 - 17, 225, '24', '#fffbe6', 'b');
    });
    B.hline(SX0 - 1, 239, SX1 - SX0 + 2, '#2a2c48'); B.hline(SX0 - 1, 221, SX1 - SX0 + 2, '#5a4a58');

    // 가게 안 (스스로 빛난다)
    E(B, () => {
      B.rect(SX0, 240, SX1 - SX0, 48, '#ffefbe');
      B.rect(SX0, 278, SX1 - SX0, 10, '#f3dea2');
      for (let x = SX0; x < SX1; x += 9) B.vline(x, 279, 9, '#e6cc8c');
      B.hline(SX0, 278, SX1 - SX0, '#d8b878');
      B.rect(64, 241, 30, 2, '#fffdf2'); B.rect(102, 241, 16, 2, '#fffdf2'); B.rect(124, 241, 30, 2, '#fffdf2');
      // 뒷벽 음료 냉장고
      B.rect(99, 246, 58, 28, '#bfdadd'); B.rect(100, 247, 56, 26, '#e8f8f8');
      const r = rng(77), cs = ['#3e9c64', '#d83a40', '#f08a34', '#f6d24c', '#3f78d0', '#8a5cc0', '#58b8b8', '#f6a0b0', '#2c2a44'];
      for (let s = 0; s < 4; s++) {
        const sy = 252 + s * 6;
        B.hline(100, sy + 1, 56, '#a4c6cc');
        for (let x = 101; x < 155; x += 2) { if ((x - 100) % 14 === 13) continue; const c = cs[(r() * cs.length) | 0]; B.vline(x, sy - 3, 4, c); }
      }
      for (let x = 113; x < 156; x += 14) B.vline(x, 247, 26, '#9cc0c8');
      // 담배 진열장과 계산대, 점원
      B.rect(62, 244, 34, 15, '#e4d2a0');
      for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 11; xx++) B.rect(63 + xx * 3, 245 + yy * 5, 2, 4, ['#d84848', '#f0f0e8', '#3f78d0', '#2c2a44', '#48a878', '#f6c840'][(xx * 5 + yy * 3) % 6]);
      B.rect(73, 249, 8, 7, '#f0c098'); B.rect(72, 247, 10, 4, '#3a2a38'); B.px(75, 252, '#3a2a38'); B.px(78, 252, '#3a2a38'); // 점원 얼굴
      B.rect(70, 256, 14, 11, '#fbf7ea'); B.rect(70, 256, 4, 11, '#2fa878'); B.rect(80, 256, 4, 11, '#2fa878'); B.hline(74, 256, 6, '#e0d8c8');
      B.rect(62, 266, 35, 3, '#e0a058'); B.hline(62, 266, 35, '#f6c888'); B.rect(62, 269, 35, 19, '#b0723c'); B.hline(62, 269, 35, '#8a5630');
      for (let x = 66; x < 96; x += 7) B.vline(x, 270, 18, '#9a6234');
      B.rect(86, 257, 9, 9, '#3a3c5a'); B.rect(87, 258, 7, 4, '#7fe0c8'); B.hline(88, 259, 4, '#e8fff8');   // 계산기
      B.rect(63, 259, 6, 7, '#f6a030'); B.frame(63, 259, 6, 7, '#b86a20'); B.px(65, 262, '#fff0b0'); B.px(66, 263, '#fff0b0'); // 온장고
      // 가운데 진열대
      for (const [gx, gw] of [[123, 34]]) {
        B.rect(gx, 262, gw, 26, '#dcae68'); B.vline(gx, 262, 26, '#b08040'); B.vline(gx + gw - 1, 262, 26, '#b08040');
        for (let s = 0; s < 3; s++) {
          const sy = 270 + s * 8;
          B.hline(gx, sy, gw, '#a87838'); B.hline(gx, sy + 1, gw, '#c89858');
          for (let x = gx + 1; x < gx + gw - 2;) { const pw = 2 + (r() * 2 | 0), ph = 4 + (r() * 2 | 0); B.rect(x, sy - ph, pw, ph, cs[(r() * (cs.length - 1)) | 0]); B.hline(x, sy - ph + 1, pw, '#fffbe6'); x += pw + 1; }
        }
      }
      // 창에 붙인 것
      B.rect(124, 244, 17, 13, '#f6d040'); B.frame(124, 244, 17, 13, '#d83030'); K.text(B, 126, 246, '1+1', '#d83030', 's');
      B.rect(143, 244, 13, 9, '#2a60c8'); B.sprite(144, 246, ['.#..###.#.#', '#.#..#..###', '###..#..#.#', '#.#..#..#.#', '#.#..#..#.#'], { '#': '#f2f6ff' });
    });
    // 창틀과 문
    for (const x of [SX0, 97, 120, SX1 - 2]) { B.rect(x, 240, 2, 52, '#34365a'); B.vline(x, 240, 52, '#55587e'); }
    B.vline(109, 242, 46, '#34365a');
    B.rect(SX0, 288, SX1 - SX0, 4, '#4c4e6e'); B.hline(SX0, 288, SX1 - SX0, '#6e7090');
    E(B, () => { B.rect(99, 240, 21, 2, '#34365a'); B.rect(106, 240, 7, 2, '#e04848'); B.vline(106, 262, 9, '#fffdf2'); B.vline(112, 262, 9, '#fffdf2'); });
    B.rect(100, 290, 19, 2, '#3a5a58');

    // 가게 앞: 접은 파라솔과 탁자, 의자
    B.vline(88, 250, 34, '#c8cad8');
    if (summer) { // 여름: 파라솔을 펼쳤다. 빨강·흰 줄무늬 지붕, 아래 가장자리의 술
      for (let yy = 0; yy < 9; yy++) { const hw = Math.round(Math.sqrt(1 - ((8 - yy) / 8) ** 2) * 22); for (let xx = -hw; xx <= hw; xx++) { const seg = Math.floor((xx + 22 + yy * 0.3) / 6) & 1; B.px(88 + xx, 250 + yy, seg ? '#f2e8dc' : (yy > 6 ? '#8e2a34' : '#c83a40')); } }
      B.hline(66, 259, 45, '#8e2a34'); for (let xx = -21; xx <= 21; xx += 6) B.px(88 + xx, 260, '#f2e8dc');
      B.px(88, 249, '#f6c840');
    } else { B.poly([[85, 254], [91, 254], [90, 276], [86, 276]], '#c83a40'); B.vline(88, 254, 22, '#f2e8dc'); B.vline(86, 256, 18, '#8e2a34'); B.px(88, 250, '#f6c840'); }
    B.ellipse(88, 281, 9, 2.2, '#e6e8f0'); B.hline(81, 280, 14, '#fbfbfd'); B.hline(81, 283, 14, '#8e90a8');
    B.vline(88, 283, 9, '#8e90a8'); B.hline(85, 291, 7, '#6e7090');
    for (const cx of [70]) {
      B.rect(cx, 275, 8, 8, '#3a6ac8'); B.hline(cx, 275, 8, '#6a94e8'); B.vline(cx, 275, 8, '#6a94e8'); B.rect(cx, 283, 8, 2, '#2a4e9c');
      B.vline(cx, 285, 7, '#2a4e9c'); B.vline(cx + 7, 285, 7, '#2a4e9c');
    }
    // 미끄럼 주의 표지와 우산 통 (비 오는 날만)
    if (!wet) return;
    B.poly([[60, 292], [63, 279], [66, 292]], '#f2c230'); B.vline(63, 282, 5, '#2c2a44'); B.px(63, 289, '#2c2a44');
    B.rect(122, 281, 7, 11, '#6a6c8a'); B.vline(122, 281, 11, '#8e90aa'); B.hline(122, 281, 7, '#9a9cb4');
    B.vline(123, 272, 9, '#d84848'); B.vline(125, 270, 11, '#f2f2ec'); B.vline(127, 273, 8, '#3f78d0'); B.px(124, 272, '#d84848'); B.px(126, 270, '#f2f2ec');
  }

  // ───────── 건물: 오른쪽 (노래방, 약국) ─────────
  function drawRight(B) {
    const x0 = SX1, top = 96;
    B.rect(x0, top, W - x0, GY - top, '#7a789c');
    for (let y = top + 9; y < GY; y += 10) B.hline(x0, y, W - x0, '#69678c');
    for (let x = x0 + 8; x < W; x += 12) B.vline(x, top, 126, '#6f6d92');
    B.rect(x0, top, 2, GY - top, '#8e8cae');
    B.rect(x0 - 1, top - 6, W - x0 + 1, 6, '#8a88a8'); B.hline(x0 - 1, top - 6, W - x0 + 1, '#b0aec8'); B.hline(x0 - 1, top - 1, W - x0 + 1, '#56547a');
    nwin(B, 166, 112, 24, 20, 'warm', (gx, gy, gw, gh) => { B.rect(gx, gy, gw, gh, '#f4c070'); for (let k = 0; k < gh; k += 2) B.hline(gx, gy + k, gw, '#d89850'); });
    // 주가 전광판 틀: 옥상 난간에 걸어 둔 판 (2026-11-14 테스트 지적: 옥상 위(y 71)에 두면 게임의 시험 버튼에 가려서 난간 높이로 내렸다. 창은 그만큼 아래로)
    B.rect(164, top - 4, 31, 18, '#2c2e4c'); B.hline(164, top - 5, 31, '#3c3e60'); B.vline(168, top + 14, 3, '#3c3e60'); B.vline(190, top + 14, 3, '#3c3e60');
    nwin(B, 178, 186, 14, 20, 'dark');
    // 약국: 셔터를 내렸다 (십자등은 draw에서)
    B.rect(x0 + 18, 238, W - x0 - 18, GY - 238, '#8e90a8');
    for (let y = 239; y < GY; y += 3) { B.hline(x0 + 18, y, W - x0 - 18, '#a8aabe'); B.hline(x0 + 18, y + 2, W - x0 - 18, '#6e7090'); }
    B.rect(x0 + 2, 238, 16, GY - 238, '#5e5c82');
    // 자판기
    B.rect(163, 250, 15, 42, '#c8404a'); B.vline(163, 250, 42, '#e86a70'); B.vline(177, 250, 42, '#8a2a38'); B.hline(163, 250, 15, '#e86a70');
    E(B, () => {
      B.rect(165, 253, 11, 22, '#eaf6ff');
      const cs = ['#d83a40', '#3e9c64', '#f6d24c', '#3f78d0', '#f08a34', '#8a5cc0'];
      for (let s = 0; s < 3; s++) { B.hline(165, 259 + s * 7, 11, '#a8c0d8'); for (let k = 0; k < 4; k++) { B.rect(166 + k * 3, 255 + s * 7, 2, 4, cs[(s * 2 + k) % 6]); B.px(166 + k * 3, 260 + s * 7, '#58e0a0'); } }
      B.rect(165, 278, 4, 3, '#58e0a0'); B.px(172, 279, '#ff6a6a');
    });
    B.rect(165, 284, 11, 5, '#2a2c48'); B.hline(165, 284, 11, '#55587a');
  }

  // ───────── 전봇대 ─────────
  const PWIRES = [[51, 74, 240, 58, 9], [51, 78, 240, 66, 10], [51, 74, -40, 62, 6], [51, 98, 240, 90, 11], [51, 101, 240, 96, 12], [51, 98, -40, 104, 6]];
  function drawPole(B) {
    E(B, () => { for (const w of PWIRES) wire(B, w[0], w[1], w[2], w[3], w[4], '#0a0c24'); wire(B, 51, 112, 70, 150, 3, '#0a0c24'); wire(B, 51, 116, 30, 118, 1, '#0a0c24'); });
    B.rect(49, 68, 5, GY + 4 - 68, '#8a8ca4'); B.vline(49, 68, GY + 4 - 68, '#b4b6c8'); B.vline(53, 68, GY + 4 - 68, '#5a5c7c'); B.vline(52, 68, GY + 4 - 68, '#70728e');
    for (let y = 90; y < GY; y += 24) B.hline(49, y, 5, '#62648a');
    B.rect(40, 72, 23, 2, '#3c3e60'); B.rect(43, 80, 17, 2, '#3c3e60');
    for (const ix of [41, 46, 56, 61]) B.rect(ix, 69, 2, 3, '#c9cbd8');
    B.rect(54, 86, 8, 14, '#7a7c98'); B.vline(54, 86, 14, '#a4a6ba'); B.rect(59, 86, 3, 14, '#50527a'); B.hline(54, 92, 8, '#50527a');
    for (let a = 0; a < 36; a++) { const q = a / 36 * 6.283; E(B, () => B.px(Math.round(44 + Math.cos(q) * 4), Math.round(108 + Math.sin(q) * 4.6), '#0a0c24')); }
    // 가로등
    B.rect(54, 146, 10, 2, '#62648a'); B.hline(54, 146, 10, '#9a9cb4'); B.rect(61, 148, 8, 3, '#50527a');
    E(B, () => { B.hline(62, 151, 6, '#fff4c0'); B.hline(63, 152, 4, '#ffe08a'); });
    B.rect(49, 232, 5, 8, '#e8e4d0'); B.hline(50, 234, 3, '#c85a6a'); B.hline(50, 236, 3, '#7a7c98');
    for (let y = 272; y < 292; y++) for (let k = 0; k < 5; k++) B.px(49 + k, y, ((y + k) >> 2) & 1 ? '#e8b82e' : '#2c2a44');
  }

  // ───────── 길 ─────────
  const road = new Uint8Array(W * H);   // 물에 비치는 정도 (0..255)
  function drawGround(B) {
    // 보도
    B.rect(0, GY, W, RY - GY, '#9a9cb2');
    for (let x = 0; x < W; x++) { if ((x + 5) % 11 === 0) B.vline(x, GY, 8, '#7e8098'); }
    B.hline(0, GY, W, '#6e7090'); B.hline(0, GY + 4, W, '#8688a0');
    B.rect(0, GY + 8, W, 4, '#b0b2c4'); B.hline(0, GY + 8, W, '#cfd0dc'); B.hline(0, GY + 11, W, '#5e607e');
    for (let x = 0; x < W; x++) for (let y = GY; y < RY; y++) if (hash2(x * 3, y * 7) < 0.07) B.px(x, y, '#aeb0c4');
    // 찻길
    B.rect(0, RY, W, H - RY, '#3e4260');
    for (let y = RY; y < H; y++) for (let x = 0; x < W; x++) {
      const hv = hash2(x * 7 + 3, y * 11 + 5);
      if (hv < 0.07) B.px(x, y, '#353954'); else if (hv > 0.95) B.px(x, y, '#4a4e6e');
      road[y * W + x] = 255;
    }
    // 횡단보도 (멀어질수록 가늘게)
    for (const [y, h] of [[309, 2], [316, 3], [325, 4], [336, 5], [349, 6], [364, 7], [381, 9], [400, 11]]) {
      for (let yy = y; yy < y + h; yy++) for (let x = 60; x < 132; x++) {
        const hv = hash2(x * 5 + 1, yy * 3 + 2);
        if (hv > 0.05) B.px(x, yy, hv > 0.85 ? '#e6e9f4' : '#d4d8e8');
      }
    }
    // 노란 가장자리 선, 맨홀
    for (let x = 136; x < W; x++) if (hash2(x, 9) > 0.15) { B.px(x, 308, '#d8b040'); B.px(x, 309, '#c09a34'); }
    B.ellipse(158, 330, 10, 3.2, '#2e3250'); B.ellipse(158, 330, 8, 2.2, '#454a6a'); B.hline(152, 330, 13, '#2e3250');
  }

  // ───────── 눈 ─────────
  // 쌓인 눈: 턱 위에 얹힌 흰 줄. [왼쪽, 턱의 윗줄, 너비, 두께]
  const CAPS = [
    [0, 64, 48, 3], [26, 58, 12, 2], [28, 94, 15, 2], [28, 140, 15, 2], [102, 200, 15, 2],
    [3, 106, 24, 2], [3, 152, 24, 2], [3, 200, 24, 1], [68, 196, 34, 2], [116, 196, 34, 2], [164, 128, 28, 2], [176, 206, 18, 1],
    [0, 223, 48, 2], [56, 143, 106, 3], [70, 120, 20, 2], [102, 119, 44, 3], [57, 221, 104, 2],
    [159, 90, 36, 3], [164, 70, 31, 2], [33, 167, 16, 2], [161, 143, 16, 2],
    [40, 72, 23, 1], [43, 80, 17, 1], [54, 86, 8, 1], [54, 146, 15, 1],
    [163, 250, 15, 2], [81, 280, 14, 1], [70, 275, 8, 1], [1, 278, 12, 1], [86, 254, 5, 1],
  ];
  function cap(B, x, y, w, th, seed) {
    for (let k = 0; k < w; k++) {
      const xx = x + k; if (xx < 0 || xx >= W) continue;
      const edge = k === 0 || k === w - 1 ? 1 : 0, far = y < 215;
      const hgt = Math.max(1, th - edge - (hash2(xx * 3 + seed, y) < 0.3 ? 1 : 0) + (th > 2 && hash2(xx + seed, y * 5) > 0.8 ? 1 : 0));
      for (let j = 1; j <= hgt; j++) B.px(xx, y - j, far ? (j === hgt ? '#c2caec' : j === 1 && hgt > 1 ? '#7f88b8' : '#a2abd6') : (j === hgt ? '#f4f6ff' : j === 1 && hgt > 1 ? '#b4bcdc' : '#dde2f4'));
    }
    // 가장자리에서 흘러내린 눈
    if (w > 12) for (let k = 2; k < w - 2; k += 5 + (hash(k + seed) * 4 | 0)) if (hash(k * 7 + seed) < 0.5) B.px(x + k, y, y < 215 ? '#a2abd6' : '#dde2f4');
  }
  function snowCaps(B) {
    B.L = 1;
    CAPS.forEach((c, i) => { B.L = c[1] < 215 ? 0 : 1; cap(B, c[0], c[1], c[2], c[3], i * 11); });
    B.L = 1;
    // 택시 지붕과 지붕 등, 앞덮개
    cap(B, TX + 33, TYW - 44, 32, 3, 5); cap(B, TX + 42, TYW - 50, 15, 1, 6);
    for (let k = 0; k < 15; k++) B.px(TX + 81 + k, TYW - 27 + Math.round(k * 0.27), '#dde2f4');
    // 보도 구석에 쓸어 모은 눈 더미
    for (const [mx, mw, mh] of [[36, 13, 5], [176, 12, 4]]) for (let k = 0; k < mw; k++) {
      const hgt = Math.round(Math.sin((k + 0.5) / mw * Math.PI) * mh);
      for (let j = 0; j < hgt; j++) B.px(mx + k, GY - 1 - j, j === hgt - 1 ? '#f4f6ff' : k < mw / 2 ? '#dde2f4' : '#bcc4e0');
    }
    // 눈사람 (가게 앞, 누가 만들어 두고 갔다)
    const sx = 126, sy = GY;
    B.disc(sx, sy - 5, 5.2, '#e4e8f6'); B.disc(sx, sy - 13, 3.6, '#eef0fa');
    for (let j = 0; j < 9; j++) { B.px(sx + 4, sy - 2 - j, '#b4bcdc'); if (j < 5) B.px(sx + 3, sy - 11 - j, '#c4cbe6'); }
    B.px(sx - 1, sy - 14, '#2c2a44'); B.px(sx + 1, sy - 14, '#2c2a44'); B.px(sx, sy - 12, '#f08a34'); B.px(sx - 1, sy - 12, '#f08a34');
    B.hline(sx - 3, sy - 10, 7, '#c83a40'); B.px(sx + 2, sy - 9, '#c83a40'); B.px(sx + 2, sy - 8, '#c83a40');
    B.px(sx, sy - 7, '#2c2a44'); B.px(sx, sy - 4, '#2c2a44');
    B.line(sx - 5, sy - 7, sx - 9, sy - 11, '#5a4038'); B.line(sx + 5, sy - 7, sx + 8, sy - 10, '#5a4038');
    // 가게 문 옆에 세워 둔 눈삽
    B.vline(61, 268, 20, '#b8863a'); B.rect(59, 286, 5, 6, '#d84848'); B.hline(59, 286, 5, '#f07a70'); B.hline(60, 267, 3, '#b8863a');
  }
  function drawGroundSnow(B) {
    // 보도: 눈이 덮였고, 가게 문 앞만 밟혀 다져졌다
    B.rect(0, GY, W, RY - GY, '#bcc2dc');
    for (let x = 0; x < W; x++) for (let y = GY; y < RY; y++) {
      const hv = hash2(x * 3, y * 7);
      if (hv < 0.12) B.px(x, y, '#a8aecb'); else if (hv > 0.93) B.px(x, y, '#d6dbf0');
    }
    for (let x = 96; x < 124; x++) for (let y = GY; y < RY - 2; y++) if (hash2(x * 5, y * 3) < 0.6) B.px(x, y, hash2(x, y) < 0.4 ? '#8288a8' : '#989ebc');
    B.hline(0, RY - 1, W, '#9096b4'); B.hline(0, GY, W, '#9aa0be');
    // 발자국: 가게 문에서 주인공 자리까지, 그리고 왼쪽으로 이어진 다른 사람의 것
    for (let k = 0; k < 9; k++) { const fx = 118 + k * 4, fy = GY + 5 + (k & 1) * 3 + (k > 5 ? 2 : 0); B.hline(fx, fy, 2, '#7e84a4'); B.px(fx, fy + 1, '#989ebc'); }
    for (let k = 0; k < 14; k++) { const fx = 92 - k * 6, fy = GY + 3 + (k & 1) * 3; if (fx < 0) break; B.hline(fx, fy, 2, '#8a90b0'); }
    // 찻길: 눈밭. 바퀴가 지나간 줄만 녹아 젖었다(그 줄에만 불빛이 비친다)
    B.rect(0, RY, W, H - RY, '#a2a9c8');
    for (let y = RY; y < H; y++) for (let x = 0; x < W; x++) {
      const hv = hash2(x * 7 + 3, y * 11 + 5);
      if (hv < 0.1) B.px(x, y, '#9198ba'); else if (hv > 0.94) B.px(x, y, '#c4cae4');
      road[y * W + x] = 0;
    }
    for (const [ty, th] of [[314, 3], [325, 5], [361, 6], [380, 8]]) {
      for (let x = 0; x < W; x++) {
        if (vnoise(x / 9, ty, 5) < 0.2) continue;                       // 군데군데 눈이 다시 덮였다
        const wob = Math.round(Math.sin(x * 0.045 + ty) * 2 + Math.sin(x * 0.13 + ty * 2) * 1), e0 = hash2(x, ty) < 0.5 ? 1 : 0, e1 = hash2(x * 3, ty + 9) < 0.5 ? 1 : 0;
        for (let y = ty + wob - e0; y < ty + wob + th + e1; y++) {
          if (y < RY || y >= H) continue;
          const mid = y > ty + wob && y < ty + wob + th - 1;
          B.px(x, y, mid ? (hash2(x * 5, y * 3) < 0.12 ? '#6a7092' : '#4c5072') : '#787fa2');
          road[y * W + x] = mid ? 255 : 120;
        }
      }
    }
    // 맨홀: 따뜻해서 눈이 녹았다 (김은 draw에서)
    B.ellipse(158, 330, 11, 3.6, '#8088a8'); B.ellipse(158, 330, 9, 2.6, '#2e3250'); B.ellipse(158, 330, 7, 1.8, '#454a6a'); B.hline(153, 330, 11, '#2e3250');
    // 길가에 밀려 쌓인 눈 턱
    for (let x = 0; x < W; x++) { const hgt = 1 + (hash2(x * 2, 77) < 0.5 ? 1 : 0) + (hash2(x >> 2, 78) < 0.3 ? 1 : 0); for (let j = 0; j < hgt; j++) B.px(x, RY + 2 - j, j === hgt - 1 ? '#d6dbf0' : '#b0b7d4'); }
    // 눈밭의 반짝임
    for (let i = 0; i < 60; i++) { const x = hash(i * 7 + 1) * W | 0, y = RY + 4 + (hash(i * 13 + 2) * (H - RY - 5) | 0); if (!road[y * W + x]) B.px(x, y, '#e4e8fa'); }
  }

  // ───────── 택시 (서 있다) ─────────
  const TX = -30, TYW = 327; // 왼쪽 끝, 바퀴가 땅에 닿는 줄
  function drawTaxi(B) {
    const x = TX, y = TYW;
    B.mul(Math.max(0, x + 6), y - 2, 92 + Math.min(0, x + 6), 5, [0.4, 0.4, 0.55]);       // 차 밑 그늘
    // 지붕
    B.poly([[x + 22, y - 26], [x + 32, y - 43], [x + 66, y - 43], [x + 80, y - 26]], '#d87a2c');
    B.hline(x + 32, y - 43, 34, '#f8b860'); B.hline(x + 33, y - 44, 32, '#b85e20'); B.hline(x + 33, y - 42, 32, '#e89440');
    E(B, () => {
      B.poly([[x + 27, y - 27], [x + 35, y - 40], [x + 47, y - 40], [x + 47, y - 27]], '#222a58');
      B.poly([[x + 50, y - 27], [x + 50, y - 40], [x + 64, y - 40], [x + 75, y - 27]], '#222a58');
      B.line(x + 37, y - 39, x + 31, y - 29, '#44528e'); B.line(x + 39, y - 39, x + 33, y - 29, '#333e74');
      B.line(x + 62, y - 38, x + 70, y - 29, '#44528e');
      B.rect(x + 56, y - 36, 7, 9, '#10132c'); B.disc(x + 59.5, y - 36, 3, '#10132c');   // 기사
      B.rect(x + 37, y - 33, 6, 6, '#141833'); B.hline(x + 36, y - 35, 8, '#141833');     // 뒷자리 머리받이
      B.rect(x + 66, y - 30, 4, 2, '#ff4a40');                                            // 빈차 등
    });
    // 지붕 등
    B.rect(x + 42, y - 50, 15, 6, '#3a3c5a');
    E(B, () => { B.rect(x + 43, y - 49, 13, 4, '#bff060'); B.hline(x + 44, y - 48, 11, '#f4ffc8'); B.px(x + 46, y - 47, '#5a8a20'); B.px(x + 49, y - 47, '#5a8a20'); B.px(x + 52, y - 47, '#5a8a20'); });
    // 몸통
    B.rect(x + 6, y - 26, 76, 15, '#e0842e'); B.hline(x + 7, y - 26, 74, '#fbbe6a'); B.hline(x + 7, y - 25, 74, '#f0a04a');
    B.poly([[x + 80, y - 26], [x + 96, y - 22], [x + 97, y - 11], [x + 80, y - 11]], '#e0842e'); B.line(x + 80, y - 26, x + 96, y - 22, '#fbbe6a');
    B.rect(x + 6, y - 13, 91, 4, '#b0601f'); B.rect(x + 6, y - 9, 92, 3, '#34365a'); B.hline(x + 6, y - 9, 92, '#55587e');
    B.rect(x + 30, y - 19, 42, 3, '#f4f2ea'); B.hline(x + 30, y - 17, 42, '#c8c6cc');     // 옆줄
    B.vline(x + 48, y - 26, 14, '#a85a1e'); B.vline(x + 49, y - 26, 14, '#f0a04a'); B.vline(x + 22, y - 25, 13, '#a85a1e'); B.vline(x + 79, y - 25, 13, '#a85a1e');
    B.rect(x + 41, y - 23, 4, 1, '#3a2a2e'); B.rect(x + 68, y - 23, 4, 1, '#3a2a2e');
    B.rect(x + 74, y - 30, 3, 3, '#b0601f'); B.px(x + 76, y - 29, '#f0a04a');             // 거울
    // 바퀴
    for (const wx of [x + 24, x + 76]) {
      B.disc(wx, y - 11, 10, '#1c1e38');
      B.disc(wx, y - 8, 8.2, '#101226'); B.disc(wx, y - 8, 4.6, '#8a8ca4'); B.disc(wx, y - 8, 2.4, '#55587a'); B.px(wx, y - 8, '#c9cbd8');
      B.px(wx - 3, y - 8, '#55587a'); B.px(wx + 3, y - 8, '#55587a'); B.px(wx, y - 11, '#55587a'); B.px(wx, y - 5, '#55587a');
    }
    // 앞 등
    E(B, () => { B.rect(x + 93, y - 21, 4, 4, '#fffbe0'); B.rect(x + 94, y - 17, 3, 2, '#ffd060'); B.px(x + 92, y - 20, '#fff0a0'); });
    // 지붕에 맺힌 빗물
    if (wet) for (let k = 0; k < 9; k++) B.px(x + 34 + k * 4 - (k & 1), y - 45, '#9fb4e8');
    for (let yy = y - 52; yy <= y; yy++) for (let xx = Math.max(0, x + 4); xx < x + 99; xx++) road[yy * W + xx] = 0;
    // 길에 비친 차 (직접 그린다)
    if (wet) E(B, () => {
      for (let k = 0; k < 20; k++) {
        if (k % 4 === 3) continue;
        const yy = y + 1 + k, a = 0.62 * (1 - k / 20), sh = Math.round(Math.sin(k * 0.9) * 1.2);
        B.A = a; B.hline(Math.max(0, x + 8 + sh), yy, 88 + Math.min(0, x + 8), k < 3 ? '#262848' : k < 12 ? '#a05c28' : '#6a4840');
        if (k > 2 && k < 8) { B.A = a * 0.9; B.hline(x + 30 + sh, yy, 42, '#b8b4bc'); }
        B.A = Math.min(1, a * 1.5); B.hline(x + 91 + sh, yy, 6, '#fff4c8');
      }
      B.A = 1;
    });
    for (let yy = y + 1; yy < y + 21; yy++) for (let xx = 0; xx < x + 100; xx++) road[yy * W + xx] = 70;
  }

  // ───────── 연말 장식 (2026-11-15) ─────────
  // 편의점 2층 벽돌 벽에 늘어뜨린 꼬마전구 세 줄(깜빡임은 flicker에서), 문에 건 리스, 담배 진열장 위 작은 트리, 눈 오는 날은 눈사람에 산타 모자
  const BULBS = [];
  const BULB_C = ['#ff5a5a', '#5af0a0', '#ffd040', '#5a9aff'];
  function xmasDeco(B) {
    BULBS.length = 0;
    E(B, () => {
      for (let x = SX0 + 1; x < SX1 - 1; x++) {
        const u = (x - SX0 - 1) / (SX1 - SX0 - 2), y = 202 + Math.round(Math.abs(Math.sin(u * Math.PI * 3)) * 6);
        B.L = 1; B.px(x, y, '#2a2c48'); B.L = 0;
        if ((x - SX0) % 6 === 3) { BULBS.push([x, y + 1, BULB_C[BULBS.length % 4]]); B.rect(x, y + 1, 2, 2, BULBS[BULBS.length - 1][2]); }
      }
      // 문의 리스: 왼쪽 유리 가운데. 초록 고리에 빨간 열매, 아래에 리본
      const wx = 104, wy = 252;
      for (let a = 0; a < 24; a++) { const q = a / 24 * Math.PI * 2, px = Math.round(wx + Math.cos(q) * 4.5), py = Math.round(wy + Math.sin(q) * 4.5); B.px(px, py, a % 3 ? '#2f8a5c' : '#1f5a44'); B.px(Math.round(wx + Math.cos(q) * 3.2), Math.round(wy + Math.sin(q) * 3.2), '#3b9a68'); }
      B.px(wx - 3, wy - 2, '#ff5a5a'); B.px(wx + 3, wy - 1, '#ff5a5a'); B.px(wx, wy - 4, '#ffd040'); B.px(wx - 2, wy + 3, '#ff5a5a');
      B.rect(wx - 2, wy + 4, 5, 2, '#d83a40'); B.px(wx, wy + 5, '#8f1f30'); B.px(wx - 3, wy + 6, '#d83a40'); B.px(wx + 3, wy + 6, '#d83a40');
      // 담배 진열장 앞 작은 트리 (계산기 위)
      const tx = 90, ty = 256;
      for (let r = 0; r < 11; r++) { const hw = Math.min(4, Math.floor(r / 2.4)); B.hline(tx - hw, ty - r, hw * 2 + 1, r % 3 === 2 ? '#1f5a44' : '#2f8a5c'); }
      B.px(tx - 1, ty - 2, '#ff5a5a'); B.px(tx + 2, ty - 5, '#ffd040'); B.px(tx - 2, ty - 7, '#5a9aff'); B.px(tx + 1, ty - 9, '#ff5a5a'); B.px(tx, ty - 11, '#ffe070'); B.px(tx, ty - 12, '#fff8d0');
      B.L = 1; B.rect(tx - 1, ty + 1, 3, 2, '#8a5a40'); B.L = 0;
    });
    if (snow) { // 눈사람의 산타 모자
      const sx = 126, sy = GY - 16;
      B.poly([[sx - 4, sy], [sx + 4, sy], [sx + 1, sy - 6]], '#d83a40'); B.hline(sx - 4, sy, 9, '#f4f6ff'); B.px(sx + 2, sy - 6, '#f4f6ff'); B.px(sx + 3, sy - 6, '#f4f6ff'); B.px(sx - 1, sy - 3, '#f06060');
    }
  }
  function twinkle(S, t) {
    const k = Math.floor(t * 2.5);
    S.L = 0;
    BULBS.forEach((b, i) => { const on = (i + k) % 3 !== 0; S.rect(b[0], b[1], 2, 2, on ? b[2] : '#4a4868'); if (on && (i + k) % 3 === 1) S.px(b[0], b[1], '#ffffff'); });
    S.L = 1;
  }

  // ───────── 바탕 ─────────
  const bases = {};
  function getBase() {
    const key = (wet ? 'wet' : snow ? 'snow' : 'clear') + (xmas ? 'X' : '') + (spring ? 'S' : '') + (monsoon ? 'M' : '') + (summer ? 'U' : '') + (autumn ? 'A' : '');
    if (bases[key]) return bases[key];
    const B = bases[key] = new PX.Surface(W, H);
    if (wet || snow) drawSky(B); else drawSkyClear(B);
    drawSkyline(B); beacons.done = true;
    B.L = 1;
    drawLeft(B); drawRight(B); drawStore(B); if (snow) drawGroundSnow(B); else drawGround(B); drawPole(B); drawTaxi(B);
    if (snow) snowCaps(B);
    if (xmas) xmasDeco(B);
    if (spring || autumn) springDeco(B);
    if (monsoon) monsoonDeco(B);
    if (summer) summerDeco(B);
    return B;
  }

  // ───────── 움직이는 것 ─────────
  const NIGHT = [0.56, 0.56, 0.8];
  // mood: 'ok' 평범한 날(우산, 두둑한 봉지) / 'bad' 크게 물린 날(우산 없이 비를 맞으며 폰만 본다, 삼각김밥 하나)
  const heroCache = {};
  function heroArt(bad) {
    const key = (bad ? 'bad' : 'ok') + (wet ? '' : 'Clear') + (winter ? 'W' : '') + (summer ? 'U' : '');
    if (heroCache[key]) return heroCache[key];
    const map = K.tintMap(winter ? K.HEROMAP_WINTER : summer ? K.HEROMAP_SUMMER : K.HEROMAP, bad ? [0.48, 0.5, 0.78] : NIGHT, bad || !wet ? 'cCv' : 'PpcCv');   // 맑은 날은 우산 대신 폰을 든다
    if (!bad) { map.r = '#b8323c'; map.R = '#e06058'; if (!winter) { map.o = '#c0682c'; map.O = '#e89048'; } else { map.o = '#b8b6c8'; map.O = '#e4e2ec'; map.u = '#2a7458'; map.U = '#4fa07c'; } if (!wet) { map.P = '#a8dcf8'; map.p = '#1c2040'; } }
    else { map.P = '#8cc4ff'; map.p = '#1c2040'; map.K = '#5a6aa0'; }
    // 가게 불빛을 등진 쪽(왼쪽 가장자리)에 따뜻한 테두리 빛
    const rows = (winter ? K.HERO_WINTER : summer ? K.HERO_SUMMER : K.HERO).map((row) => { const i = row.search(/[^.]/); return i < 0 ? row : row.slice(0, i) + '!' + row.slice(i + 1); });
    map['!'] = bad ? '#c89868' : '#f6c078';
    return (heroCache[key] = { map, rows });
  }
  function hero(S, t, bad) {
    const { map, rows } = heroArt(bad);
    const x = 139, y = 234;
    const breath = Math.sin(t * (bad ? 0.9 : 1.4)) > 0.3 ? 1 : 0;
    S.L = 0;
    const ux = x + 16, uy = y - 3;
    if (!bad) {
      // 우산
      if (wet) for (let yy = -12; yy <= 0; yy++) for (let xx = -20; xx <= 20; xx++) {
        const d = (xx * xx) / 420 + (yy * yy) / 150;
        if (d > 1) continue;
        if (yy === 0 && ((xx + 20) % 8 === 0)) continue;
        const seg = Math.floor((xx + 20 + yy * 0.2) / 8) & 1;
        let c = seg ? '#2b356c' : '#232b5a';
        if (d > 0.82 && yy < -1) c = '#6278c0';
        if (yy > -3 && xx < -2) c = '#6a5a6e';        // 가게 불빛을 받는 안쪽
        S.px(ux + xx, uy + yy, c);
      }
      if (wet) { S.vline(ux, uy - 14, 3, '#c9cbd8'); S.vline(x + 22, uy + 1, y + 26 - uy, '#9a9cb4'); }
      S.sprite(x, y + 15, rows.slice(15), map);
      S.sprite(x, y + breath, rows.slice(0, 15), map);
      if ((t % 4.6) < 0.15) S.px(x + 21, y + 8 + breath, '#8a6a70');
      if (!wet) { // 폰 불빛이 얼굴에 옅게 어리고, 화면의 빨간 숫자가 깜빡인다
        S.px(x + 22, y + 9 + breath, '#e8c4b0'); S.px(x + 22, y + 11 + breath, '#e8c4b0');
        if (Math.floor(t * 2) & 1) S.px(x + 23, y + 22, '#ff6b6b');
      }
      if (winter) breathPuff(S, t, x + 25, y + 12 + breath, 3.4);
      if (snow) { S.hline(x + 11, y - 1 + breath, 5, '#e8ecf8'); S.px(x + 9, y + 15, '#e8ecf8'); S.px(x + 10, y + 15, '#e8ecf8'); }   // 머리와 어깨에 살짝 앉은 눈
      // 두둑한 봉지: 맥주와 치킨 상자
      const sw = Math.round(Math.sin(t * 1.1) * 0.6);
      S.vline(x + 20, y + 37, 3, '#c8ccd8');
      S.rect(x + 15 + sw, y + 40, 11, 11, '#c4c8dc'); S.vline(x + 15 + sw, y + 40, 11, '#eef0f8'); S.hline(x + 16 + sw, y + 50, 9, '#8e92ac');
      S.rect(x + 17 + sw, y + 44, 6, 5, '#d8a038'); S.hline(x + 17 + sw, y + 44, 6, '#f0c860'); S.rect(x + 23 + sw, y + 42, 2, 7, '#4f9a70'); S.px(x + 23 + sw, y + 41, '#c8ccd8');
      // 우산 끝에서 떨어지는 물방울
      if (wet) for (let k = 0; k < 6; k++) {
        const u = (t * 1.3 + k * 0.37) % 1, dx = ux - 20 + k * 8;
        if (u < 0.75) S.px(dx, uy + 1 + Math.round(u * u * 26), '#9fb4e8');
      }
    } else {
      // 고개를 떨구고 폰만 본다. 어깨가 처져 몸이 한 칸 내려앉는다.
      S.sprite(x, y + 16, rows.slice(15), map);
      S.sprite(x + 2, y + 4, rows.slice(0, 15), map);
      // 폰 화면: 어둠 속에서 혼자 파랗게 빛난다
      S.A = 0.3; S.disc(x + 23, y + 26, 6, '#6aa8ff'); S.A = 0.45; S.disc(x + 23, y + 26, 3.4, '#8cc4ff'); S.A = 1;
      S.rect(x + 22, y + 23, 2, 7, '#d8ecff'); S.vline(x + 24, y + 23, 7, '#1c2040');
      S.rect(x + 20, y + 28, 3, 3, map.s); S.px(x + 23, y + 29, map.s);
      // 폰 불빛이 얼굴에 파랗게
      S.px(x + 23, y + 13, '#9ab8e8'); S.px(x + 24, y + 12, '#9ab8e8'); S.px(x + 23, y + 15, '#8aa8dc'); S.px(x + 22, y + 16, '#8aa8dc');
      S.px(x + 23, y + 12, '#1c2040');                                   // 뜬 채 굳은 눈
      // 폰 화면의 파란 숫자가 깜빡인다
      if (Math.floor(t * 3) & 1) { S.px(x + 23, y + 24, '#5a9aff'); S.px(x + 22, y + 27, '#5a9aff'); }
      // 머리와 어깨에 튀는 비
      if (wet) for (let k = 0; k < 7; k++) {
        const cyc = Math.floor(t * 6 + k * 0.4), px = x + 9 + Math.floor(hash(k * 31 + cyc * 7) * 16);
        const py = px < x + 13 || px > x + 23 ? y + 31 : y + 3 + Math.round(Math.abs(px - x - 18) * 0.4);
        S.px(px, py, '#b8c8f0'); S.px(px + (k & 1 ? 1 : -1), py - 1, '#8098d0');
      }
      // 젖은 머리 끝에서 떨어지는 물
      const u = (t * 0.8) % 1; if (wet && u < 0.6) S.px(x + 11, y + 14 + Math.round(u * 20), '#9fb4e8');
      if (snow) { // 서 있는 동안 머리와 어깨, 가방에 눈이 쌓였다
        for (let k = 0; k < 10; k++) { const hgt = k < 2 || k > 7 ? 1 : 2; for (let j = 0; j < hgt; j++) S.px(x + 12 + k, y + 4 - j, j === hgt - 1 ? '#f4f6ff' : '#cfd6ee'); }
        S.hline(x + 8, y + 15, 5, '#f4f6ff'); S.hline(x + 9, y + 16, 3, '#cfd6ee'); S.hline(x + 4, y + 17, 3, '#f4f6ff'); S.px(x + 3, y + 18, '#e8ecf8');
      }
      if (winter) breathPuff(S, t, x + 27, y + 17, 5.5);
      // 한숨
      const sg = (t % 5.5);
      if (sg < 1.2) for (let k = 0; k < 3; k++) { S.A = 0.5 * (1 - sg / 1.2); S.px(x + 26 + Math.round(sg * 5) + k, y + 17 - Math.round(sg * 2) + (k & 1), '#c8d4f0'); }
      S.A = 1;
      // 얇은 봉지: 삼각김밥 하나
      S.vline(x + 20, y + 40, 3, '#a8acc4');
      S.rect(x + 18, y + 43, 6, 7, '#a4a8c0'); S.vline(x + 18, y + 43, 7, '#d4d8e8'); S.hline(x + 19, y + 49, 4, '#7c80a0');
      S.px(x + 21, y + 45, '#2c2a44'); S.hline(x + 20, y + 46, 3, '#2c2a44'); S.hline(x + 20, y + 47, 3, '#e8ecf4');
    }
    S.L = 1;
  }
  // 입김: 겨울에는 숨이 하얗게 나온다
  function breathPuff(S, t, x, y, every) {
    const u = (t % every) / 1.5;
    if (u >= 1) return;
    for (const [dx, dy, a] of [[0, 0, 0.6], [1, -1, 0.5], [2, 0, 0.4], [1, 1, 0.3], [3, -1, 0.3]]) {
      S.A = a * (1 - u); S.px(Math.round(x + dx + u * 5), Math.round(y + dy - u * 3), '#e8ecfa');
    }
    S.A = 1;
  }
  // 눈 오는 밤에만 움직이는 것: 맨홀의 김
  function snowNight(S, t) {
    S.L = 0;
    for (let k = 0; k < 5; k++) {
      const u = (t * 0.35 + k / 5) % 1, x = 158 + Math.sin(u * 5 + k * 1.7) * (2 + u * 4), y = 328 - u * 26;
      S.A = 0.42 * (1 - u); S.disc(Math.round(x), Math.round(y), 1.5 + u * 3, '#cfd6ee');
    }
    S.A = 1;
  }
  function flicker(S, t, B, bad) {
    S.L = 1;
    // 치킨 간판: 가끔 깜빡인다
    const f = (t % 6.3);
    const on = !(f > 5.6 && f < 5.72) && !(f > 5.86 && f < 5.94);
    neon(S, 34, 168, '치킨', '#fff0d8', '#ff5a48', '#3a0f18', on);
    neon(S, SX1 + 2, 144, '노래방', '#ffe8f6', '#ff4fb0', '#33103a', true);
    S.L = 0;
    // 약국 십자등
    const g = Math.floor(t * 1.2) & 1;
    S.rect(182, 222, 11, 11, '#0e3a2c'); S.rect(186, 223, 3, 9, g ? '#5af0a0' : '#2a9a68'); S.rect(183, 226, 9, 3, g ? '#5af0a0' : '#2a9a68');
    // 옥상의 주가 전광판 (글자가 흐른다)
    S.rect(165, 93, 30, 16, '#0c0e22');
    S.clip(165, 93, 30, 16);
    const msg = bad ? [['-18.2%', '#5a9aff'], ['-9.7%', '#5a9aff'], ['-30.0%', '#5a9aff'], ['-12.4%', '#5a9aff']] : [['+8.4%', '#ff5a5a'], ['-4.1%', '#5a9aff'], ['+30.0%', '#ff5a5a'], ['-6.7%', '#5a9aff']];
    let tx = 196 - Math.floor(t * 9) % 170;
    for (const [m, c] of msg) { K.text(S, tx, 97, m, c, 's'); tx += K.textW(m, 's') + 8; }
    S.unclip();
    // 노래방 창: 색이 바뀐다
    const kc = ['#c84fd8', '#4f8ae8', '#e84f8a', '#4fd8c0'][Math.floor(t * 0.8) % 4];
    S.rect(179, 151, 12, 22, kc);
    S.A = 0.45; S.rect(179, 151, 12, 8, '#ffffff'); S.A = 1;
    S.rect(183, 163, 4, 10, '#2a1a40'); S.disc(185, 161, 2, '#2a1a40'); S.px(188, 164, '#2a1a40'); S.px(189, 163, '#2a1a40');
    S.L = 1; S.frame(178, 150, 14, 24, '#55537a'); S.L = 0;
    // 가운데 건물 2층의 TV 불빛
    const tv = hash(Math.floor(t * 5)) * 0.5 + 0.3;
    S.A = tv; S.rect(133, 178, 14, 17, '#6fa0f0'); S.A = 1;
    // 먼 빌딩의 빨간 등
    for (const b of beacons) if (Math.sin(t * 2.2 + b[2]) > 0.2) { S.px(b[0], b[1], '#ff5a5a'); }
    // 택시 깜빡이
    if (Math.floor(t * 2.4) & 1) { S.rect(TX + 93, TYW - 16, 4, 2, '#ffb030'); S.rect(TX + 78, TYW - 21, 2, 2, '#ffb030'); }
    if (snow) snowNight(S, t); else if (!wet) clearNight(S, t);
    if (xmas) twinkle(S, t);
    if (spring || autumn) petalsNight(S, t);
    if (monsoon) { walkers(S, t, B); gush(S, t); }
    if (summer) { walkers(S, t, B); summerLive(S, t); }
    S.L = 1;
  }

  // 맑은 저녁에만 움직이는 것: 반짝이는 별, 지나가는 비행기, 가로등에 모인 날벌레, 자판기 옆 고양이
  function clearNight(S, t) {
    S.L = 0;
    if (!summer) for (const st of stars) if (Math.sin(t * 1.7 + st[2]) < -0.55) S.px(st[0], st[1], '#5a62a8');
    { const u = (t % 70) / 70, x = Math.round(210 - u * 240), y = Math.round(30 + u * 16);
      S.px(x, y, '#d8dcf4'); S.px(x + 1, y, '#9aa0d0'); if (Math.floor(t * 1.6) & 1) S.px(x - 1, y, '#ff5a5a'); }
    for (let i = 0; i < 5; i++) {
      const a = t * (1.6 + i * 0.37) + i * 2.1, x = 65 + Math.cos(a) * (4 + i) + Math.sin(a * 2.3) * 2, y = 158 + Math.sin(a * 1.3) * (3 + (i & 1) * 2) + i;
      S.px(Math.round(x), Math.round(y), i & 1 ? '#fff4c0' : '#e8c890');
    }
    // 고양이: 자판기 옆 보도에 앉아 꼬리만 까딱인다
    const cx = 181, cy = GY;
    S.rect(cx, cy - 7, 7, 7, '#2a2848'); S.rect(cx + 1, cy - 12, 5, 5, '#2a2848'); S.px(cx + 1, cy - 13, '#2a2848'); S.px(cx + 5, cy - 13, '#2a2848');
    S.vline(cx, cy - 6, 6, '#5a6aa8'); S.px(cx + 1, cy - 11, '#5a6aa8');
    if ((t % 5.2) > 0.2) { S.px(cx + 2, cy - 10, '#e8e06a'); S.px(cx + 4, cy - 10, '#e8e06a'); }
    const tl = Math.floor(t * 1.5) % 4;
    S.hline(cx + 7, cy - 1, 3, '#2a2848'); S.px(cx + 10, cy - 1 - (tl === 1 ? 1 : 0), '#2a2848'); S.px(cx + 11, cy - 2 - (tl === 1 || tl === 2 ? 1 : 0), '#2a2848');
  }

  // ───────── 조명 ─────────
  const cone = (x, y) => { const dy = y - 151; return dy >= 0 && Math.abs(x - 65) < dy * 0.4 + 3 ? 1 : 0; };
  function lights(t) {
    const f = (t % 6.3), chick = (f > 5.6 && f < 5.72) || (f > 5.86 && f < 5.94) ? 0.2 : 1;
    const kk = [[0.7, 0.25, 0.8], [0.25, 0.45, 0.85], [0.85, 0.25, 0.5], [0.25, 0.75, 0.65]][Math.floor(t * 0.8) % 4];
    return [
      { x: 109, y: 268, r: 112, c: [1.55, 1.2, 0.62], steps: 7, pow: 1.6, mask: (x, y) => (y >= 239 ? 1 : 0) },
      { x: 65, y: 151, r: 230, c: [0.85, 0.68, 0.4], steps: 7, pow: 1.1, mask: cone },
      { x: 65, y: 152, r: 22, c: [0.9, 0.7, 0.4], steps: 3 },
      { x: 41, y: 182, r: 30, c: [0.9 * chick, 0.2 * chick, 0.16 * chick], steps: 4 },
      { x: 17, y: 266, r: 46, c: [0.75, 0.45, 0.18], steps: 4, mask: (x, y) => (y > 234 ? 1 : 0) },
      { x: SX1 + 9, y: 162, r: 38, c: [0.75, 0.18, 0.5], steps: 4 },
      { x: 185, y: 162, r: 30, c: kk.map((v) => v * 0.5), steps: 3 },
      { x: 188, y: 229, r: 20, c: [0.12, 0.55, 0.32], steps: 3 },
      { x: 170, y: 270, r: 36, c: [0.4, 0.55, 0.8], steps: 4, mask: (x, y) => (y > 248 ? 1 : 0) },
      { x: 109, y: 226, r: 40, c: [0.22, 0.42, 0.38], steps: 3, mask: (x, y) => (y < 224 ? 1 : 0) },
      { x: 85, y: 180, r: 26, c: [0.5, 0.36, 0.14], steps: 3 },
      { x: TX + 97, y: TYW - 18, r: 100, c: [1.1, 1.0, 0.66], steps: 7, pow: 1.4, mask: (x, y) => (x >= TX + 96 && y > TYW - 24 - (x - TX - 96) * 0.12 && y < TYW - 8 + (x - TX - 96) * 0.5 ? 1 : 0) },
    ].concat(summer ? [{ x: 40, y: 237, r: (t % 3.7) < 0.1 ? 24 : 15, c: [0.22, 0.4, 1.0], steps: 3 }] : []);   // 여름: 차양 밑 해충 퇴치등의 파란빛
  }

  // ───────── 덧그리기: 길에 비친 모습과 비 ─────────
  let T = 0;
  function post(out, w, h) {
    // 장마: 물안개가 먼 빌딩과 하늘을 뿌옇게 덮는다 (아래로 갈수록 옅어진다)
    if (monsoon) for (let y = 0; y < 190; y++) {
      const k = y < 140 ? 0.16 : 0.16 * (1 - (y - 140) / 50);
      for (let x = 0; x < w; x++) { const di = (y * w + x) * 4; out[di] += (98 - out[di]) * k; out[di + 1] += (106 - out[di + 1]) * k; out[di + 2] += (152 - out[di + 2]) * k; }
    }
    // 물에 비친 모습: 찻길 시작 줄을 거울 삼아 위쪽 그림을 뒤집어 섞는다. 밝은 것일수록 또렷하게.
    for (let y = RY; y < h; y++) {
      const d = y - RY, sy = Math.round(RY - 2 - d * 1.12);
      if (sy < 1) break;
      const wob = Math.round(Math.sin(y * 0.55 + T * 2.4) * (0.4 + d * 0.02) + Math.sin(y * 0.21 - T * 1.1) * 0.9);
      const gap = hash(y * 13 + 5) < 0.14 ? 0.45 : 1;              // 군데군데 끊기는 줄
      const rowK = gap * Math.max(0.4, 1 - d / 170) * (wet ? 1 : snow ? 0.55 : 0.2);   // 마른 길에는 불빛만 옅게 어린다
      for (let x = 0; x < w; x++) {
        const m = road[y * w + x];
        if (!m) continue;
        const sx = clamp(x + wob, 0, w - 1), si = (sy * w + sx) * 4, s2 = si - w * 4, di = (y * w + x) * 4;
        const r = (out[si] + out[s2]) / 2, g = (out[si + 1] + out[s2 + 1]) / 2, b = (out[si + 2] + out[s2 + 2]) / 2;
        const lum = (r * 0.3 + g * 0.5 + b * 0.2) / 255;
        const patch = vnoise(x / 26, y / 6, 3) > 0.3 ? 1 : 0.6;
        const k = Math.min(0.8, (0.14 + lum * 0.8) * patch * rowK) * (m / 255);
        out[di] += (r - out[di]) * k; out[di + 1] += (g - out[di + 1]) * k; out[di + 2] += (b - out[di + 2]) * k;
      }
    }
    // 장마: 보도에 고인 물에 가게 앞이 비친다 (보도 윗줄을 거울 삼는다)
    if (monsoon) for (let y = GY + 1; y < RY; y++) {
      const sy = GY - 1 - Math.round((y - GY) * 1.5), wob = Math.round(Math.sin(y * 0.7 + T * 2.1) * 0.6);
      for (let x = 0; x < w; x++) {
        const m = puddle[y * w + x];
        if (!m) continue;
        const sx = clamp(x + wob, 0, w - 1), si = (sy * w + sx) * 4, di = (y * w + x) * 4;
        const lum = (out[si] * 0.3 + out[si + 1] * 0.5 + out[si + 2] * 0.2) / 255;
        const k = Math.min(0.75, 0.18 + lum * 0.7) * (m / 255);
        out[di] += (out[si] - out[di]) * k; out[di + 1] += (out[si + 1] - out[di + 1]) * k; out[di + 2] += (out[si + 2] - out[di + 2]) * k;
      }
    }
    if (snow) snowfall(out, w, h);
    if (!wet) return;
    // 빗방울이 만든 동그라미 (장마에는 더 많이)
    for (let i = 0; i < (monsoon ? 44 : 26); i++) {
      const life = (T * 2.2 + hash(i * 13 + 1) * 5) % 1.6;
      if (life > 0.5) continue;
      const cyc = Math.floor((T * 2.2 + hash(i * 13 + 1) * 5) / 1.6);
      const x = Math.floor(hash(i * 7 + cyc * 31) * w), y = RY + 3 + Math.floor(hash(i * 5 + cyc * 17) * (h - RY - 4));
      const rx = 1 + Math.floor(life * 6);
      for (const [dx, dy] of [[-rx, 0], [rx, 0], [0, -1], [0, 1], [-rx + 1, -1], [rx - 1, -1], [-rx + 1, 1], [rx - 1, 1]]) {
        const px = x + dx, py = y + dy;
        if (px < 0 || px >= w || py >= h || !road[py * w + px]) continue;
        const di = (py * w + px) * 4, a = 0.5 * (1 - life * 2);
        out[di] += (190 - out[di]) * a; out[di + 1] += (205 - out[di + 1]) * a; out[di + 2] += (250 - out[di + 2]) * a;
      }
    }
    // 비 (장마에는 더 굵고 많이)
    for (let i = 0; i < (monsoon ? 400 : 210); i++) {
      const sp = 250 + hash(i * 3 + 2) * 130, len = 4 + Math.floor(hash(i * 11 + 5) * 5) + (monsoon ? 2 : 0);
      const x0 = hash(i * 17 + 3) * (w + 60), y0 = (hash(i * 23 + 7) * (h + 40) + T * sp) % (h + 40) - 20;
      for (let k = 0; k < len; k++) {
        const px = Math.round(x0 - (y0 + k) * 0.22), py = Math.round(y0 + k);
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const di = (py * w + px) * 4;
        const lum = (out[di] * 0.3 + out[di + 1] * 0.5 + out[di + 2] * 0.2) / 255;
        const a = (0.22 + lum * 0.36 + (cone(px, py) ? 0.24 : 0)) * (k / len * 0.6 + 0.4);
        out[di] += (176 - out[di]) * a; out[di + 1] += (194 - out[di + 1]) * a; out[di + 2] += (246 - out[di + 2]) * a;
      }
    }
    // 보도와 차 지붕, 우산에 튀는 물
    for (let i = 0; i < (monsoon ? 40 : 16); i++) {
      const cyc = Math.floor(T * 7 + i * 0.37);
      const x = Math.floor(hash(i * 29 + cyc * 13) * w), y = GY + 1 + Math.floor(hash(i * 3 + cyc * 7) * 10);
      const di = (y * w + x) * 4;
      out[di] += (200 - out[di]) * 0.6; out[di + 1] += (212 - out[di + 1]) * 0.6; out[di + 2] += (250 - out[di + 2]) * 0.6;
      if (y > 0) { const d2 = ((y - 1) * w + x) * 4; out[d2] += (200 - out[d2]) * 0.3; out[d2 + 1] += (212 - out[d2 + 1]) * 0.3; out[d2 + 2] += (250 - out[d2 + 2]) * 0.3; }
    }
  }

  // 내리는 눈: 먼 것은 작고 느리게, 가까운 것은 크고 빠르게. 바람에 왼쪽으로 조금 밀린다
  function snowfall(out, w, h) {
    for (let i = 0; i < 230; i++) {
      const near = i % 4 === 0, sp = near ? 30 + hash(i * 3 + 2) * 16 : 13 + hash(i * 3 + 2) * 10;
      const y = (hash(i * 23 + 7) * (h + 20) + T * sp) % (h + 20) - 10;
      const span = w + 40, drift = Math.sin(T * (0.5 + hash(i * 5 + 1) * 0.9) + i) * (near ? 4 : 2.5);
      const x = (((hash(i * 17 + 3) * span - T * (near ? 7 : 3)) % span) + span) % span - 20 + drift;
      const px = Math.round(x), py = Math.round(y);
      const dots = near ? [[0, 0, 0.95], [1, 0, 0.7], [0, 1, 0.55]] : [[0, 0, 0.62]];
      for (const [dx, dy, a0] of dots) {
        const qx = px + dx, qy = py + dy;
        if (qx < 0 || qx >= w || qy < 0 || qy >= h) continue;
        const di = (qy * w + qx) * 4, a = Math.min(1, a0 + (cone(qx, qy) ? 0.25 : 0));
        out[di] += (238 - out[di]) * a; out[di + 1] += (242 - out[di + 1]) * a; out[di + 2] += (255 - out[di + 2]) * a;
      }
    }
  }

  function draw(S, t, mood, weather, cold, deco) {
    const bad = mood === 'bad';
    snow = weather === 'snow'; wet = !weather; winter = snow || !!cold; xmas = deco === 'xmas'; spring = deco === 'spring'; monsoon = deco === 'monsoon'; summer = deco === 'summer'; autumn = deco === 'autumn';
    const B = getBase();
    S.col.set(B.col); S.lit.set(B.lit); S.L = 1; S.A = 1; S.unclip();
    flicker(S, t, B, bad);
    hero(S, t, bad);
    T = t;
    return { ambient: wet ? AMB : snow ? AMB_SNOW : summer ? AMB_SUMMER : AMB_CLEAR, lights: lights(t), palette: null, dither: 0, post };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.nightRain = { w: W, h: H, draw };
  root.PXScenes.nightRainBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad') };
  root.PXScenes.nightClear = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear') };
  root.PXScenes.nightClearBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear') };
  root.PXScenes.nightSnow = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'snow') };
  root.PXScenes.nightSnowBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'snow') };
  root.PXScenes.nightWinter = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear', true) };
  root.PXScenes.nightWinterBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear', true) };
  root.PXScenes.nightRainWinter = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', undefined, true) };
  root.PXScenes.nightRainWinterBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', undefined, true) };
  // 연말 (2026-11-15, 12월 20일~31일 special yearEnd): 겨울 판 여섯에 장식을 더한 판. 이름 뒤에 Xmas
  root.PXScenes.nightWinterXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear', true, 'xmas') };
  root.PXScenes.nightWinterBadXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear', true, 'xmas') };
  root.PXScenes.nightSnowXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'snow', false, 'xmas') };
  root.PXScenes.nightSnowBadXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'snow', false, 'xmas') };
  root.PXScenes.nightRainWinterXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', undefined, true, 'xmas') };
  root.PXScenes.nightRainWinterBadXmas = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', undefined, true, 'xmas') };
  // 차를 산 사람은 연말에도 차 안 컷(scene-drive.js의 …Car)을 그대로 본다. 게임이 이름 뒤에 Car를 붙여 찾으므로 여기서 이어 준다
  for (const n of ['nightWinter', 'nightWinterBad', 'nightSnow', 'nightSnowBad', 'nightRainWinter', 'nightRainWinterBad']) {
    root.PXScenes[n + 'XmasCar'] = { w: W, h: H, draw: (S, t, o) => root.PXScenes[n + 'Car'].draw(S, t, o) };
  }
  // 봄 (2026-11-15): 맑은 저녁과 비 오는 밤의 벚꽃 판. 차 안 봄 판(…SpringCar)은 scene-drive.js에 있다
  root.PXScenes.nightSpring = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear', false, 'spring') };
  root.PXScenes.nightSpringBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear', false, 'spring') };
  root.PXScenes.nightRainSpring = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', undefined, false, 'spring') };
  root.PXScenes.nightRainSpringBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', undefined, false, 'spring') };
  // 장마 (2026-11-16, 여름의 비 오는 밤): 우산 행렬과 고인 물. 차를 산 사람은 비 오는 차 안 컷(scene-drive.js의 nightRainCar)을 그대로 본다
  root.PXScenes.nightRainSummer = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', undefined, false, 'monsoon') };
  root.PXScenes.nightRainSummerBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', undefined, false, 'monsoon') };
  // 맑은 여름 (2026-11-16): 조건은 여름 + 비 아님. 차 안 판은 scene-drive.js(…Car)
  root.PXScenes.nightSummer = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear', false, 'summer') };
  root.PXScenes.nightSummerBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear', false, 'summer') };
  root.PXScenes.nightRainSummerCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.nightRainCar.draw(S, t, o) };
  // 가을 (2026-11-16): 은행나무 가지와 은행잎. 차 안 판은 scene-drive.js(…Car)
  root.PXScenes.nightAutumn = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', 'clear', false, 'autumn') };
  root.PXScenes.nightAutumnBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', 'clear', false, 'autumn') };
  root.PXScenes.nightRainAutumn = { w: W, h: H, draw: (S, t) => draw(S, t, 'ok', undefined, false, 'autumn') };
  root.PXScenes.nightRainAutumnBad = { w: W, h: H, draw: (S, t) => draw(S, t, 'bad', undefined, false, 'autumn') };
  root.PXScenes.nightRainSummerBadCar = { w: W, h: H, draw: (S, t, o) => root.PXScenes.nightRainBadCar.draw(S, t, o) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
