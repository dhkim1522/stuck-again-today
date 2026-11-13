// 이벤트 한 컷: 아이돌 열애설 (소문). 179×120 도트. "풍부한 도트" 기준으로 다시 그린 판.
// 구도: 밤 골목에서 카페 창 너머로 본 두 사람(허리 위, 머리 20칸), 앞쪽 구석에 몰래 찍는 사람과 카메라 화면.
// 읽혀야 하는 것: ① 창가에 마주 앉은 두 사람 ② 그걸 몰래 찍는 누군가. 가장 밝은 곳은 창 하나.
// 움직임: 플래시와 놀란 눈, 김, 줄 전구, 카메라 화면.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const { clamp } = K;
  const W = 179, H = 120;
  const AMB = [0.4, 0.43, 0.7];
  const E = (B, f) => { B.L = 0; f(); B.L = 1; };

  // 창 (안쪽 유리)
  const WX = 14, WY = 24, WW = 112, WH = 64;
  const LAMP = [70, 34];

  // 모자와 마스크를 쓴 남자 (오른쪽을 본다)
  const MAN = [
    '......nnnnnnnn........',
    '....nnNNNNnnnnnn......',
    '...nnNNnnnnnnnnnn.....',
    '..nnNnnnnnnnnnnnnn....',
    '..nnnnnnnnnnnnnnnn....',
    '..bnnnnnnnnnnnnnnbbbbb',
    '..kbbbbbbbbbbbbbbbbbbb',
    '..kkkssssssssshh......',
    '..kksssssssEEsh.......',
    '..kkSSsssssseshh......',
    '..kkSSssssssssshh.....',
    '...kSswwwwwwwwwww.....',
    '...kwwwwwwwwwwwwww....',
    '...ksSwwwwwwwwwww.....',
    '....sSwwwwwwwwwww.....',
    '....SSsWwwwwwwww......',
    '.....SSsWWwwww........',
    '......SSssss..........',
    '.......SSsss..........',
    '.......SSss...........',
  ];
  // 머리가 긴 여자 (왼쪽을 본다)
  const WOMAN = [
    '.........dddddddd.......',
    '.......ddhhHHHhhhdd.....',
    '......dhhHHHHhhhhhhd....',
    '.....dhhHHhhhhhhhhhhd...',
    '....dhhhhhhhhhhhhhhhhd..',
    '....hhhhhhhsshhhhhhhhd..',
    '...hhhhsssssshhhhhhhhhd.',
    '...hsssssssssshhhhhhhhd.',
    '..hssEEssssssshhhhhhhhd.',
    '..sssesssssssSShhhhhhhd.',
    '.ssssssppssssSdhhhhhhhd.',
    '..sssspppsssSSdhhhhhhhd.',
    '..srrsssssssSddhhhhhhhd.',
    '...sssssssSSSddhhhhhhhd.',
    '....ssssssSSdddhhhhhhhd.',
    '.....sssSSS.ddhhhhhhhhd.',
    '.......SSs..dhhhHhhhhhd.',
    '.......SSs..dhhHHhhhhhd.',
    '......sSSs..dhhHhhhhhhd.',
  ];
  const FACE = {
    n: '#2c356c', N: '#4a5898', b: '#1c2248', k: '#221e36',
    s: '#f6c8a0', S: '#dc9c7a', h: '#ffe0bc', e: '#2a2040', E: '#2a2040',
    w: '#f6f4ee', W: '#cfd0dc',
  };
  const FACE_W = {
    d: '#5a2e30', h: '#8e4c3a', H: '#c27a4c',
    s: '#f8ceaa', S: '#e2a482', e: '#2a2040', E: '#2a2040', p: '#f69a94', r: '#d8505a',
  };

  let base = null;
  function getBase() {
    if (base) return base;
    const B = base = new PX.Surface(W, H);
    B.col.fill(0); B.lit.fill(1); B.L = 1;
    // 벽돌 벽
    K.brick(B, 0, 0, W, H, { tones: ['#8c6c7c', '#987888', '#7e6072', '#a4848e'], mortar: '#5c4a62' });
    // 길
    B.rect(0, 108, W, 12, '#8486a0'); B.hline(0, 108, W, '#a6a8be'); B.hline(0, 109, W, '#6a6c8a');
    for (let x = 6; x < W; x += 14) B.vline(x, 110, 10, '#6e7090');
    B.mul(0, 104, W, 4, [0.72, 0.72, 0.82]);
    // 벽의 홈통, 전단
    B.rect(137, 0, 3, 108, '#7a7c98'); B.vline(137, 0, 108, '#a4a6ba'); B.vline(139, 0, 108, '#55587a'); B.hline(136, 40, 5, '#55587a'); B.hline(136, 84, 5, '#55587a');
    B.rect(146, 46, 12, 15, '#d8d0c0'); B.hline(148, 49, 8, '#b86a70'); B.hline(148, 52, 6, '#8a8898'); B.hline(148, 55, 8, '#8a8898'); B.px(146, 60, '#8c6c7c');

    // 창틀
    B.rect(WX - 4, WY - 4, WW + 8, WH + 8, '#4a3038');
    B.rect(WX - 3, WY - 3, WW + 6, WH + 6, '#7a5040'); B.hline(WX - 3, WY - 3, WW + 6, '#9a6a50'); B.vline(WX - 3, WY - 3, WH + 6, '#9a6a50');
    B.rect(WX - 1, WY - 1, WW + 2, WH + 2, '#3a2630');
    // 창턱
    B.rect(WX - 6, WY + WH + 4, WW + 12, 3, '#9a8a90'); B.hline(WX - 6, WY + WH + 4, WW + 12, '#c4b8b8'); B.mul(WX - 5, WY + WH + 7, WW + 10, 2, [0.6, 0.6, 0.75]);

    // 창 안 (스스로 빛난다): 등에서 멀수록 한 단계씩 어두워지는 벽
    E(B, () => {
      const ring = ['#fff0b8', '#fddc90', '#f6c474', '#eaaa5e', '#d8904e'];
      for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) {
        const d = Math.hypot(x - LAMP[0], (y - LAMP[1]) * 1.15);
        B.px(x, y, ring[clamp(Math.floor((d + ((x + y) & 1 ? 1.5 : 0)) / 17), 0, 4)]);
      }
      // 징두리 판벽
      B.rect(WX, WY + 44, WW, 20, '#b06a40'); B.hline(WX, WY + 44, WW, '#d89458'); for (let x = WX + 5; x < WX + WW; x += 9) B.vline(x, WY + 45, 19, '#96563a');
      // 선반과 병, 작은 화분
      B.rect(WX + 2, WY + 24, 17, 2, '#8a4e34'); B.hline(WX + 2, WY + 24, 17, '#c07a4c');
      const bt = [['#3f8a68', 7], ['#f2efe4', 4], ['#c84848', 6]];
      bt.forEach(([c, h], i) => { B.rect(WX + 3 + i * 4, WY + 24 - h, 3, h, c); B.px(WX + 3 + i * 4, WY + 24 - h, '#fffbe6'); if (h > 5) B.px(WX + 4 + i * 4, WY + 23 - h, c); });
      B.rect(WX + 15, WY + 21, 4, 3, '#c0683c'); K.tuft(B, 5, WX + 17, WY + 18, 3, 3, ['#2a5a3c', '#3a7a48', '#58a058', '#8ac870'], 6);
      // 액자
      B.rect(WX + 44, WY + 3, 9, 11, '#6a4030'); B.rect(WX + 45, WY + 4, 7, 9, '#f2e8d0'); B.rect(WX + 46, WY + 9, 5, 3, '#6aa0a8'); B.px(WX + 49, WY + 6, '#f08a50');
      // 칠판 메뉴
      B.rect(WX + 86, WY + 6, 22, 18, '#6a4030'); B.rect(WX + 87, WY + 7, 20, 16, '#24443e');
      B.sprite(WX + 89, WY + 9, ['.ww..', 'wwww.', 'wwwww', 'wwww.', '.ww..'], { w: '#e8f0e0' });
      B.hline(WX + 96, WY + 10, 9, '#cfe0c8'); B.hline(WX + 96, WY + 13, 7, '#9fc0a0'); B.hline(WX + 89, WY + 17, 16, '#9fc0a0'); B.hline(WX + 89, WY + 20, 11, '#cfe0c8');
      // 등
      B.vline(LAMP[0], WY, LAMP[1] - WY - 4, '#4a2e3a');
      B.poly([[LAMP[0] - 7, LAMP[1] + 2], [LAMP[0] - 4, LAMP[1] - 4], [LAMP[0] + 5, LAMP[1] - 4], [LAMP[0] + 8, LAMP[1] + 2]], '#5a3440');
      B.hline(LAMP[0] - 4, LAMP[1] - 4, 9, '#8a5a58'); B.hline(LAMP[0] - 6, LAMP[1] + 2, 13, '#fffbe6'); B.hline(LAMP[0] - 4, LAMP[1] + 3, 9, '#fff4c8');
      // 유리의 글자
      K.text(B, WX + 3, WY + 2, '커피', '#fff8dc', 's');
      B.hline(WX + 3, WY + 12, 17, '#fff8dc');
    });
    return B;
  }

  // 사람과 탁자 (창 안, 스스로 빛난다)
  function people(S, t, startled) {
    S.L = 0;
    S.clip(WX, WY, WW, WH);
    // 남자: 후드
    const mx = 34, my = 31;
    S.poly([[mx - 6, 90], [mx - 5, my + 30], [mx, my + 21], [mx + 4, my + 18], [mx + 14, my + 19], [mx + 24, my + 26], [mx + 27, 90]], '#3a478c');
    S.poly([[mx - 5, my + 30], [mx, my + 21], [mx + 5, my + 19], [mx + 2, 90], [mx - 6, 90]], '#2a346c');      // 등 쪽 그늘
    S.poly([[mx - 1, my + 21], [mx + 1, my + 14], [mx + 6, my + 13], [mx + 9, my + 20]], '#2a346c');            // 뒤로 넘긴 모자
    S.poly([[mx + 14, my + 19], [mx + 24, my + 26], [mx + 26, 90], [mx + 18, 90], [mx + 17, my + 30]], '#4656a2');   // 등불 받는 앞쪽
    S.line(mx + 6, my + 30, mx + 4, my + 46, '#2a346c'); S.line(mx + 11, my + 34, mx + 10, my + 46, '#2f3a78');
    S.line(mx + 14, my + 20, mx + 15, my + 31, '#c8ccd8'); S.line(mx + 17, my + 22, mx + 18, my + 30, '#c8ccd8'); // 끈
    S.line(mx + 14, my + 19, mx + 24, my + 26, '#6c7cc8'); S.line(mx + 24, my + 26, mx + 26, my + 40, '#6c7cc8'); // 등불 받는 어깨선
    S.sprite(mx, my, MAN, FACE);
    S.px(mx + 5, my + 11, '#f6f4ee'); S.px(mx + 4, my + 10, '#f6f4ee');   // 귀에 건 마스크 끈
    // 여자: 분홍 겉옷, 긴 머리
    const wx = 84, wy = 30;
    S.poly([[wx + 12, wy + 16], [wx + 23, wy + 16], [wx + 25, wy + 44], [wx + 16, wy + 46], [wx + 12, wy + 30]], '#8e4c3a');   // 어깨 뒤로 내린 머리
    S.vline(wx + 17, wy + 19, 24, '#c27a4c'); S.vline(wx + 21, wy + 18, 26, '#5a2e30'); S.vline(wx + 14, wy + 20, 22, '#5a2e30');
    S.poly([[wx - 2, 90], [wx - 1, wy + 28], [wx + 6, wy + 21], [wx + 16, wy + 20], [wx + 26, wy + 28], [wx + 28, 90]], '#f08c9e');
    S.poly([[wx + 16, wy + 21], [wx + 26, wy + 28], [wx + 28, 90], [wx + 20, 90]], '#d06a84');
    S.line(wx - 1, wy + 28, wx + 6, wy + 21, '#ffc0c4'); S.line(wx - 1, wy + 28, wx - 2, wy + 42, '#ffc0c4');
    S.poly([[wx + 6, wy + 21], [wx + 11, wy + 21], [wx + 8, wy + 30]], '#fbf4ea');                              // 안에 받쳐 입은 흰 옷
    S.line(wx + 6, wy + 21, wx + 8, wy + 31, '#d06a84'); S.line(wx + 11, wy + 21, wx + 8, wy + 31, '#d06a84');
    S.vline(wx + 8, wy + 32, 14, '#d06a84'); for (let k = 0; k < 3; k++) S.px(wx + 7, wy + 34 + k * 5, '#fff0d0');
    S.rect(wx + 6, wy + 19, 5, 3, '#f8ceaa');                               // 목
    S.sprite(wx, wy, WOMAN, FACE_W);
    S.px(wx + 12, wy + 9, '#fff0b0'); S.px(wx + 12, wy + 8, '#ffd060');   // 머리핀
    // 놀란 눈
    if (startled) {
      S.rect(mx + 11, my + 7, 2, 3, '#2a2040'); S.px(mx + 11, my + 7, '#fffbe6'); S.px(mx + 13, my + 8, '#f6c8a0'); S.px(mx + 12, my + 8, '#2a2040');
      S.rect(wx + 5, wy + 7, 2, 3, '#2a2040'); S.px(wx + 6, wy + 7, '#fffbe6');
      S.px(wx + 3, wy + 12, '#f8ceaa'); S.px(wx + 4, wy + 12, '#f8ceaa'); S.rect(wx + 3, wy + 13, 2, 2, '#b83848');  // 벌어진 입
    }
    // 탁자
    S.rect(WX, 77, WW, 4, '#c47a44'); S.hline(WX, 77, WW, '#f0b070'); S.rect(WX, 81, WW, 9, '#7c4434'); S.hline(WX, 81, WW, '#5e3030');
    for (let x = WX + 7; x < WX + WW; x += 13) S.vline(x, 82, 8, '#6a3830');
    // 남자의 팔과 머그잔
    S.poly([[mx + 18, my + 36], [mx + 23, my + 33], [mx + 28, my + 40], [mx + 27, my + 46], [mx + 19, my + 46]], '#3a478c');
    S.line(mx + 23, my + 33, mx + 28, my + 40, '#6c7cc8'); S.hline(mx + 24, my + 45, 4, '#2a346c');
    S.rect(mx + 27, my + 42, 4, 4, '#f6c8a0'); S.hline(mx + 27, my + 45, 4, '#dc9c7a');
    S.rect(mx + 31, my + 39, 7, 7, '#f6f4ee'); S.vline(mx + 31, my + 39, 7, '#ffffff'); S.vline(mx + 37, my + 40, 6, '#c8c6d0'); S.hline(mx + 32, my + 39, 5, '#8a5a40');
    S.px(mx + 38, my + 41, '#f6f4ee'); S.px(mx + 39, my + 42, '#f6f4ee'); S.px(mx + 38, my + 43, '#f6f4ee');
    // 가운데 꽃병
    S.rect(75, 71, 3, 6, '#9ad0d8'); S.px(75, 71, '#e0f6f8'); S.vline(76, 65, 6, '#3a7a48'); S.px(75, 64, '#f6688a'); S.px(76, 63, '#f6688a'); S.px(77, 64, '#f6688a'); S.px(76, 64, '#ffe070'); S.px(78, 67, '#58a058');
    // 여자의 팔과 빨대 꽂은 잔
    S.poly([[wx + 8, wy + 34], [wx + 3, wy + 35], [wx + 1, wy + 42], [wx + 2, wy + 47], [wx + 9, wy + 47]], '#f08c9e');
    S.line(wx + 3, wy + 35, wx + 1, wy + 42, '#ffc0c4'); S.hline(wx + 2, wy + 46, 5, '#d06a84');
    S.rect(wx - 2, wy + 42, 4, 4, '#f8ceaa'); S.hline(wx - 2, wy + 45, 4, '#e2a482');
    S.rect(wx - 6, wy + 36, 5, 11, '#e8f4f6'); S.rect(wx - 6, wy + 40, 5, 7, '#c8814a'); S.vline(wx - 6, wy + 36, 11, '#ffffff'); S.px(wx - 4, wy + 42, '#f6e0c0'); S.px(wx - 3, wy + 44, '#f6e0c0');
    S.line(wx - 4, wy + 36, wx - 2, wy + 31, '#e8505a');
    // 김
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.35 + k / 3) % 1;
      S.A = 0.8 * (1 - u);
      S.px(mx + 34 + Math.round(Math.sin(u * 6 + k * 2) * 1.4), my + 37 - Math.round(u * 11), '#ffffff');
    }
    S.A = 1;
    // 유리에 비친 밤 (엷은 빗금)
    for (let y = WY; y < WY + WH; y++) for (let x = WX; x < WX + WW; x++) {
      const k = (x - WX + (y - WY) * 0.9) % 47;
      if (k < 2.2) { S.A = 0.2; S.px(x, y, '#ffffff'); } else if (k > 5 && k < 6.2) { S.A = 0.12; S.px(x, y, '#ffffff'); }
    }
    S.A = 1;
    S.unclip();
    S.L = 1;
  }

  // 창 밖의 것: 차양, 화단, 간판, 줄 전구
  function outside(S, t) {
    S.L = 1;
    // 차양
    for (let x = 4; x < 134; x++) {
      const s = Math.floor((x + 2) / 7) & 1, c = s ? ['#f4ead8', '#c8bcac'] : ['#c2423e', '#8a2c34'];
      S.vline(x, 6, 10, c[0]); S.px(x, 6, s ? '#fffaf0' : '#e06a58'); S.px(x, 15, c[1]);
      const k = (x + 2) % 7; S.vline(x, 16, k === 0 || k === 6 ? 1 : k === 1 || k === 5 ? 2 : 3, c[0]);
    }
    S.hline(4, 5, 130, '#4a3038');
    S.mul(WX - 4, 19, WW + 8, 2, [0.6, 0.6, 0.75]);
    // 화단
    S.rect(WX - 2, 97, WW + 4, 9, '#8a5238'); S.hline(WX - 2, 97, WW + 4, '#b87a50'); S.hline(WX - 2, 105, WW + 4, '#5a3430');
    for (let x = WX + 10; x < WX + WW; x += 14) S.vline(x, 98, 8, '#6e4030');
    const greens = ['#24483a', '#346a48', '#4e8c54', '#78b060', '#a8d078'];
    for (let i = 0; i < 9; i++) K.tuft(S, 40 + i, WX + 5 + i * 13, 93 - (i % 3), 6, 3 + (i & 1), greens, 9);
    const fl = [['#ff7a8a', '#ffc0c8'], ['#ffd860', '#fff4b8'], ['#f4f0e8', '#ffffff']];
    for (let i = 0; i < 16; i++) { const fx = WX + 2 + Math.floor(hash(i * 7 + 1) * (WW - 2)), fy = 88 + Math.floor(hash(i * 5 + 3) * 6), c = fl[i % 3]; S.px(fx, fy, c[0]); S.px(fx + 1, fy, c[1]); }
    // 돌출 간판
    S.hline(140, 22, 10, '#3a2a30'); S.vline(150, 22, 3, '#3a2a30');
    S.disc(150.5, 34.5, 9.5, '#3a2a30'); S.disc(150.5, 34.5, 8.2, '#e8d8b8'); S.disc(150.5, 34.5, 7, '#5a3438');
    S.sprite(146, 31, ['.w.w....', '........', 'wwwwww..', 'wwwwwww.', 'wwwwww.w', 'wwwwwww.', '.wwww...'], { w: '#f6e8c8' });
    // 줄 전구
    S.L = 0;
    K.wire(S, 134, 6, 182, 12, 4, '#1a1830');
    for (let i = 0; i < 6; i++) {
      const bx = 138 + i * 8, by = Math.round(K.wireY(134, 6, 182, 12, 4, bx)) + 1;
      const on = Math.sin(t * 1.7 + i * 2.1) > -0.5;
      S.px(bx, by, on ? '#fff4c0' : '#a88a58'); S.px(bx, by + 1, on ? '#ffd870' : '#8a6a48');
    }
    S.L = 1;
  }

  // 몰래 찍는 사람 (맨 앞, 어두운 실루엣과 창 불빛을 받은 가장자리)
  function snapper(S, t) {
    S.L = 0;
    const D = '#0e1024', D2 = '#171a34', RIM = '#c8885a';
    S.poly([[126, 120], [132, 104], [146, 97], [179, 94], [179, 120]], D);
    S.ellipse(161, 90, 17, 19, D);
    S.ellipse(156, 92, 10, 12, D2);                                        // 모자 안쪽
    for (let y = 72; y < 110; y++) {                                       // 왼쪽 가장자리 빛
      for (let x = 126; x < 170; x++) { const dx = (x - 161) / 17.35, dy = (y - 90) / 19.35; if (dx * dx + dy * dy <= 1) { if (y < 100 && y > 74) S.px(x, y, RIM); break; } }
    }
    S.line(132, 104, 146, 97, RIM);
    // 카메라를 든 팔
    S.poly([[138, 120], [133, 96], [131, 84], [139, 82], [147, 100], [152, 120]], D2);
    S.line(133, 96, 131, 84, '#8a6048');
    // 카메라 (뒷면)
    S.rect(118, 66, 24, 17, '#22253f'); S.hline(118, 66, 24, '#55587e'); S.vline(118, 66, 17, '#3c4062'); S.rect(118, 81, 24, 2, '#15172c');
    S.rect(126, 62, 9, 4, '#22253f'); S.hline(126, 62, 9, '#55587e');
    S.rect(119, 61, 6, 5, '#c9cbd8'); S.hline(119, 61, 6, '#ffffff');                          // 플래시
    S.rect(137, 69, 3, 3, '#3c4062'); S.px(138, 75, '#e04848'); S.px(138, 78, '#3c4062');
    // 화면 속의 두 사람
    S.rect(120, 68, 15, 12, '#0a0c1c');
    S.rect(121, 69, 13, 10, '#f0b866'); S.rect(121, 76, 13, 3, '#b06a40');
    S.rect(123, 72, 3, 5, '#3a478c'); S.px(124, 71, '#2c356c'); S.px(124, 72, '#f6f4ee');
    S.rect(129, 72, 3, 5, '#f08c9e'); S.rect(129, 70, 3, 2, '#8e4c3a');
    S.px(127, 70, '#fffbe6');
    if (Math.floor(t * 2) & 1) S.px(122, 70, '#ff4040');
    S.frame(122, 70, 11, 8, '#ffffff'); S.px(122, 70, '#f0b866'); S.px(132, 70, '#f0b866'); S.px(122, 77, '#b06a40'); S.px(132, 77, '#b06a40');
    S.rect(126, 70, 3, 1, '#f0b866'); S.rect(126, 77, 3, 1, '#b06a40'); S.rect(122, 73, 1, 2, '#f0b866'); S.rect(132, 73, 1, 2, '#f0b866');
    // 손가락
    S.rect(139, 72, 5, 9, '#2c2438'); S.hline(139, 74, 5, '#171a34'); S.hline(139, 77, 5, '#171a34'); S.vline(139, 72, 9, '#8a6048');
    S.rect(116, 78, 5, 6, '#2c2438'); S.hline(116, 78, 5, '#8a6048');
    S.L = 1;
  }

  // 플래시: 4.6초마다 두 번 터진다. 0..1
  function flashAt(t) {
    const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
    const pop = (s) => (tf < s ? 0 : tf < s + 0.09 ? 1 : tf < s + 0.4 ? ((s + 0.4 - tf) / 0.31) * 0.45 : 0);
    return { f: Math.max(pop(0), pop(0.62)), startled: tf < 1.7 };
  }

  function draw(S, t) {
    const B = getBase();
    S.col.set(B.col); S.lit.set(B.lit); S.L = 1; S.A = 1; S.unclip();
    const { f, startled } = flashAt(t);
    people(S, t, startled);
    outside(S, t);
    snapper(S, t);
    if (f > 0) { // 플래시의 별 모양
      S.L = 0;
      const r = Math.round(3 + f * 9);
      S.hline(122 - r, 63, r * 2 + 1, '#ffffff'); S.vline(122, 63 - r, r * 2 + 1, '#ffffff');
      S.disc(122, 63, 2 + f * 3, '#ffffff');
      for (let k = 1; k < r * 0.6; k++) { S.px(122 - k, 63 - k, '#fffbe0'); S.px(122 + k, 63 - k, '#fffbe0'); S.px(122 - k, 63 + k, '#fffbe0'); S.px(122 + k, 63 + k, '#fffbe0'); }
      S.L = 1;
    }
    const lights = [
      { x: 70, y: 58, r: 104, c: [1.2, 0.86, 0.46], steps: 6, pow: 1.5, mask: (x, y) => (y > 18 ? 1 : 0.3) },
      { x: 70, y: 100, r: 60, c: [0.5, 0.36, 0.2], steps: 4 },
      { x: 158, y: 12, r: 30, c: [0.5, 0.4, 0.2], steps: 3 },
    ];
    if (f > 0) lights.push({ x: 122, y: 63, r: 190, c: [1.5 * f, 1.5 * f, 1.4 * f], steps: 6, pow: 1.2 });
    return { ambient: AMB, lights, palette: null, dither: 0, post: f > 0.5 ? flashPost : null };
  }
  // 플래시가 터진 순간에는 창 안까지 하얗게 날린다
  function flashPost(out) {
    for (let i = 0; i < out.length; i += 4) { out[i] += (255 - out[i]) * 0.28; out[i + 1] += (255 - out[i + 1]) * 0.28; out[i + 2] += (250 - out[i + 2]) * 0.28; }
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventRumorWin = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
