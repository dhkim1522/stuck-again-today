// 이벤트 한 컷: 아이돌 열애설 (소문), 가까운 구도. 179×120 도트.
// ART_RULES.md를 따른다: 주인공(창가의 두 사람)을 허리 위로 크게, 얼굴은 칸 단위로,
// 이야기 단서(몰래 찍는 사람)는 앞쪽 구석에 하나만.
// 모든 색을 직접 칠한다(조명 계산 없음). 빛은 색을 고르는 것으로 표현한다.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash } = PX;

  const W = 179, H = 120;

  const SKIN = {
    s: '#f7d8bf', // 밝은 면
    S: '#eebd9a', // 기본
    d: '#d99a78', // 그림자
    D: '#b8735a', // 깊은 그림자
  };
  const EXTRA = ['#f7d8bf', '#eebd9a', '#d99a78', '#b8735a', '#8a4e3e', '#6b3a2a', '#4a2a22', '#c46a56'];

  // 모자와 마스크를 쓴 사람의 머리 (오른쪽을 본다). 빛은 오른쪽 위에서.
  const HEAD_A = [
    '......cccccc........',
    '....ccCCCCcccc......',
    '...cCCcccccccccc....',
    '..cCcccccccccccc....',
    '..ccccccccccccccc...',
    '.cccccccccccccccbbbb',
    '.hhhhcccccccccbbbbb.',
    '.hhhhDDdddddddd.....',
    '.hhhDdSSSSSeSSs.....',
    '.hhDdSSssssessss....',
    '.hDdDdSsssssssss....',
    '.hDDDdlmmmmmmmmmmm..',
    '.hDdddlmmmmmmmmmmmm.',
    '..DdddlmmmmmmmmmmmM.',
    '..DddMlmmmmmmmmmmM..',
    '...DdSMMmmmmmmmmM...',
    '....DddMMMMMMMMM....',
    '.....DddSs..........',
    '.....DddS...........',
    '.....DDd............',
  ];
  // 머리가 긴 사람의 머리 (왼쪽을 본다). 빛은 왼쪽 위에서.
  const HEAD_B = [
    '.......kkkkkkk..........',
    '.....kkhhhhhhhkk........',
    '....khhHHHhhhhhhk.......',
    '...khHHhhhhhhhhhhk......',
    '..khHhhhhhhhhhhyhhk.....',
    '..khhhhhhhhhhhyyyhhk....',
    '..khhhshhhhhhhhyhhhk....',
    '.khhsssshhhssshhhhhhk...',
    '.khssssssssssssdhhhhk...',
    '.khsssssssssssssdhhhhk..',
    '.sssseSsssssssssdhhhhk..',
    '.ssseSeSssssssssdhhhhk..',
    'ssspSSSssssssssdhhhhhk..',
    '.ssSSSSsssssssddhhhhhk..',
    '..srrSSssssssddhhhhhhk..',
    '..sSSrSsssssddhhhhhhk...',
    '...SSSSsssddhhhhhhhhk...',
    '....SSSSdddhhhhhhhhhk...',
    '......dddhhhhhhhhhhk....',
    '.......dDhhhhhhhhhhk....',
    '......hhhhhhhhhhhhk.....',
    '.....hhhhhhhhhhhhk......',
    '....hhhhhhhhhhhkk.......',
  ];

  function draw(S, t) {
    S.clear();
    S.L = 0; // 직접 칠한 색을 그대로 쓴다
    const PAL = root.PXScenes.homeNight.palette.concat(EXTRA);

    // 플래시: 4.6초마다 두 번 연달아
    const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
    const pop = (s) => (tf < s ? 0 : tf < s + 0.08 ? 1 : tf < s + 0.38 ? ((s + 0.38 - tf) / 0.3) * 0.5 : 0);
    const flash = Math.max(pop(0), pop(0.62));
    const startled = tf < 1.6; // 플래시 뒤 잠깐 놀란 눈

    // ── 가게 안 ──
    const gx0 = 13, gx1 = 172, gy0 = 8, gy1 = 100;
    S.clip(gx0, gy0, gx1 - gx0, gy1 - gy0);
    S.rect(gx0, gy0, gx1 - gx0, gy1 - gy0, '#7d4335');
    // 등불 빛이 퍼진 벽
    const sway = Math.round(Math.sin(t * 0.9) * 1);
    const lx = 92 + sway, ly = 17;
    S.A = 0.5; S.disc(lx, ly + 6, 62, '#9c5a3c');
    S.A = 0.5; S.disc(lx, ly + 4, 40, '#b97848');
    S.A = 0.5; S.disc(lx, ly + 2, 22, '#d39858');
    S.A = 0.6; S.disc(lx, ly, 11, '#e8b96e');
    S.A = 1;
    // 아래쪽 나무 벽
    S.rect(gx0, 70, gx1 - gx0, 30, '#5f2f30');
    for (let x = gx0 + 3; x < gx1; x += 6) S.vline(x, 70, 30, '#43202a');
    S.hline(gx0, 70, gx1 - gx0, '#9c5a3c');
    // 왼쪽 뒤 선반과 잔
    S.rect(16, 40, 30, 2, '#43202a'); S.hline(16, 40, 30, '#9c5a3c');
    for (let i = 0; i < 5; i++) {
      const c = ['#ece5d6', '#58a8bd', '#ece5d6', '#e04855', '#fcd58e'][i];
      S.rect(18 + i * 6, 35, 4, 5, c); S.hline(18 + i * 6, 35, 4, '#fffbe6');
    }
    // 매달린 화분
    S.line(24, gy0, 27, 15, '#43202a'); S.line(33, gy0, 30, 15, '#43202a');
    S.disc(29, 15, 6, '#2e6b58'); S.disc(26, 13, 3.5, '#4a8d5e'); S.disc(32, 12, 3, '#4a8d5e'); S.px(27, 11, '#79b06a'); S.px(31, 10, '#79b06a');
    S.rect(25, 16, 9, 6, '#b5573a'); S.hline(25, 16, 9, '#cf7350'); S.hline(26, 21, 7, '#8a4e3e');
    for (const v of [[24, 0], [34, 1]]) {
      const len = 9 + v[1] * 5;
      for (let k = 0; k < len; k++) S.px(v[0] + Math.round(Math.sin(k * 0.5 + t * 0.7 + v[1]) * 0.8), 21 + k, k % 4 === 0 ? '#79b06a' : '#2e6b58');
    }
    // 오른쪽 뒤 메뉴판 (글자 대신 잔 그림과 줄)
    S.rect(144, 20, 26, 26, '#43202a');
    S.rect(146, 22, 22, 22, '#1d4a4c');
    S.sprite(149, 25, ['.f.f..', 'ccccc.', 'cccccc', 'ccccc.', '.ccc..'], { c: '#ece5d6', f: '#96d6d8' });
    for (let i = 0; i < 4; i++) { S.hline(158, 26 + i * 4, 8 - (i & 1) * 2, '#79b06a'); }
    S.hline(149, 38, 15, '#79b06a'); S.hline(149, 41, 11, '#79b06a');
    // 등불
    S.vline(lx, gy0, 4, '#2a1622');
    S.poly([[lx - 7, 18], [lx - 3, 12], [lx + 4, 12], [lx + 8, 18]], '#2a1622');
    S.hline(lx - 3, 12, 7, '#5f2f30');
    S.hline(lx - 6, 17, 14, '#5f2f30');
    S.rect(lx - 3, 18, 7, 1, '#fffbe6'); S.px(lx - 4, 18, '#fdf0b8'); S.px(lx + 4, 18, '#fdf0b8');

    // ── 탁자 아래 그늘 ──
    S.rect(gx0, 92, gx1 - gx0, 8, '#2a1622');

    // ── 사람 A: 모자와 마스크 (왼쪽) ──
    const blinkA = (t % 4.2) < 0.14;
    // 후드티
    S.poly([[33, 100], [35, 72], [41, 61], [51, 56], [61, 56], [69, 61], [75, 72], [77, 100]], '#393268');
    S.poly([[33, 100], [35, 72], [41, 61], [47, 58], [46, 100]], '#2a2550');         // 등 쪽 그림자
    S.poly([[66, 59], [69, 61], [75, 72], [77, 100], [73, 100], [72, 74]], '#4b4384'); // 빛 받는 쪽
    S.ellipse(48, 58, 8, 3.5, '#2a2550');                                              // 뒤로 젖힌 후드
    S.hline(42, 56, 10, '#4b4384');
    S.vline(60, 60, 11, '#ece5d6'); S.vline(64, 60, 9, '#ece5d6');
    S.px(60, 71, '#d4cbbf'); S.px(64, 69, '#d4cbbf');
    S.rect(52, 52, 6, 5, SKIN.d); S.vline(57, 52, 4, SKIN.S);                          // 목
    S.sprite(45, 33, HEAD_A, {
      c: '#151228', C: '#393268', b: '#0d0b1a', h: '#151228',
      s: SKIN.s, S: SKIN.S, d: SKIN.d, D: SKIN.D,
      e: blinkA ? SKIN.S : '#151228', m: '#ece5d6', M: '#b5aba9', l: '#d4cbbf',
    });
    if (startled && !blinkA) { S.px(58, 41, '#151228'); S.px(57, 42, '#151228'); } // 놀라서 커진 눈
    // 팔과 잔
    S.poly([[66, 64], [73, 64], [90, 84], [85, 89]], '#4b4384');
    S.line(66, 64, 85, 88, '#2a2550');
    S.rect(85, 83, 5, 5, SKIN.S); S.hline(85, 83, 5, SKIN.s); S.px(89, 87, SKIN.d);

    // ── 사람 B: 머리가 긴 사람 (오른쪽) ──
    // 등 뒤로 흘러내린 머리
    S.poly([[116, 50], [130, 48], [138, 62], [140, 80], [128, 82], [120, 64]], '#5f2f30');
    // 스웨터
    S.rect(106, 48, 6, 10, SKIN.d);
    S.poly([[102, 100], [103, 72], [107, 60], [115, 55], [128, 56], [137, 64], [143, 80], [145, 100]], '#de6f84');
    S.poly([[103, 72], [107, 60], [114, 57], [111, 100], [102, 100]], '#f28f80');        // 빛 받는 쪽
    S.poly([[136, 66], [143, 80], [145, 100], [137, 100], [136, 78]], '#b65482');        // 그림자 쪽
    for (let y = 70; y < 100; y += 3) for (let x = 112; x < 136; x += 4) S.px(x + ((y / 3) & 1) * 2, y, '#b65482'); // 니트 결
    S.poly([[108, 56], [118, 54], [114, 60]], '#ece5d6');                                 // 깃
    S.sprite(101, 31, HEAD_B, {
      h: '#7d4335', H: '#b97848', k: '#43202a', y: '#fcd58e',
      s: SKIN.s, S: SKIN.S, d: SKIN.d, D: SKIN.D,
      e: '#2a1622', p: '#f28f80', r: '#b02f45',
    });
    if (startled) { // 웃던 눈이 동그래지고 입이 벌어진다
      S.rect(105, 41, 3, 2, SKIN.S);
      S.rect(105, 41, 2, 2, '#2a1622');
      S.rect(104, 45, 3, 2, SKIN.S);
      S.rect(104, 45, 2, 2, '#b02f45'); S.px(104, 45, '#7a1f3a');
    }
    // 팔과 유리잔
    S.poly([[106, 66], [112, 67], [101, 87], [95, 86]], '#f28f80');
    S.line(112, 67, 101, 87, '#de6f84');
    S.rect(94, 82, 5, 5, SKIN.s); S.hline(94, 86, 5, SKIN.S);
    S.rect(99, 76, 6, 12, '#c3c0ea'); S.vline(99, 76, 12, '#ece5d6');
    S.rect(100, 80, 4, 3, '#e8b96e'); S.rect(100, 83, 4, 4, '#9c5a3c'); S.hline(100, 79, 4, '#fffbe6');
    S.line(103, 70, 102, 78, '#e04855');                                                  // 빨대

    // ── 탁자와 잔 ──
    S.rect(gx0, 88, gx1 - gx0, 4, '#7d4335');
    S.hline(gx0, 88, gx1 - gx0, '#b97848');
    S.hline(gx0, 91, gx1 - gx0, '#43202a');
    S.rect(80, 81, 7, 7, '#ece5d6'); S.rect(80, 81, 7, 2, '#5f2f30'); S.vline(86, 82, 6, '#b5aba9');
    S.rect(77, 83, 3, 3, '#ece5d6'); S.px(78, 84, '#d39858');
    S.ellipse(91, 88, 5, 1.2, '#ece5d6');
    S.rect(89, 85, 4, 3, '#fdf0b8'); S.hline(89, 85, 4, '#e04855');                       // 조각 케이크
    // 김
    for (let k = 0; k < 5; k++) {
      const u = (t * 0.32 + k / 5) % 1;
      S.A = (1 - u) * 0.55;
      S.px(Math.round(83 + Math.sin(u * 5 + k * 1.7) * 1.4), Math.round(79 - u * 10), '#fffbe6');
      S.A = 1;
    }

    // 플래시가 가게 안을 하얗게
    if (flash > 0) S.mul(gx0, gy0, gx1 - gx0, gy1 - gy0, [1 + flash * 0.3, 1 + flash * 0.28, 1 + flash * 0.26]);
    // 유리에 비친 빛과 잔 그림 스티커
    S.A = 0.85;
    S.sprite(17, 78, ['..f.f...', '.......', 'cccccc..', 'c....cc.', 'c....c.c', 'c....cc.', '.cccc...'], { c: '#e8b96e', f: '#e8b96e' });
    S.A = 1;
    S.unclip();

    // ── 창틀과 바깥 ──
    // 차양
    for (let x = 0; x < W; x++) {
      const stripe = ((x / 7) | 0) & 1;
      const sc = [0, 1, 2, 3, 2, 1, 0][x % 7];
      S.vline(x, 0, 6 + sc, stripe ? '#b5aba9' : '#b02f45');
    }
    S.hline(0, 0, W, '#7a1f3a');
    // 왼쪽 바깥벽
    S.rect(0, 9, 10, 96, '#43202a');
    for (let y = 11; y < 104; y += 4) { S.hline(0, y, 10, '#2a1622'); S.vline((y >> 2) & 1 ? 4 : 7, y, 4, '#2a1622'); }
    S.rect(10, 8, 3, 94, '#2a1622'); S.vline(12, 8, 92, '#5f2f30');
    // 오른쪽 창틀
    S.rect(172, 8, 7, 94, '#2a1622'); S.vline(172, 8, 92, '#5f2f30');
    // 창턱
    S.rect(8, 100, 168, 4, '#5f2f30'); S.hline(8, 100, 168, '#9c5a3c'); S.hline(8, 103, 168, '#2a1622');
    // 보도와 젖은 바닥에 비친 불빛
    S.rect(0, 104, W, 16, '#1e1a38');
    S.rect(14, 105, 156, 2, '#43202a');
    S.rect(26, 108, 120, 1, '#43202a');
    const drift = Math.floor(t * 1.5) % 3;
    for (let k = 0; k < 9; k++) {
      const y = 105 + (k % 4) * 3, len = 4 + Math.floor(hash(k * 5) * 12);
      const x = 18 + Math.floor(hash(k * 11) * 140) + ((k + drift) % 3) - 1;
      S.hline(x, y, len, k % 3 === 0 ? '#9c5a3c' : '#5f2f30');
    }
    if (flash > 0) { S.A = flash * 0.6; S.rect(14, 105, 156, 2, '#d39858'); S.A = 1; }

    // ── 몰래 찍는 사람 (앞쪽 오른쪽 구석, 역광 실루엣) ──
    S.ellipse(158, 124, 30, 16, '#151228');                 // 어깨
    S.disc(160, 99, 12, '#151228');                         // 머리 (비니)
    S.rect(149, 88, 22, 4, '#0d0b1a');                      // 비니 접힌 단
    for (let a = -3.0; a < -1.0; a += 0.04) S.px(Math.round(160 + Math.cos(a) * 12), Math.round(99 + Math.sin(a) * 12), '#d39858'); // 가게 불빛을 받은 테두리
    for (let a = -2.7; a < -1.6; a += 0.06) S.px(Math.round(160 + Math.cos(a) * 11), Math.round(99 + Math.sin(a) * 11), '#7d4335');
    for (let a = -3.1; a < -2.45; a += 0.03) S.px(Math.round(158 + Math.cos(a) * 30), Math.round(124 + Math.sin(a) * 16), '#b97848');
    S.hline(150, 88, 20, '#43202a'); // 비니 접힌 단의 윗선
    // 사진기
    S.rect(134, 84, 17, 12, '#1e1a38'); S.hline(134, 84, 17, '#393268');
    S.disc(135, 90, 6, '#0d0b1a');
    for (let a = 0; a < 6.3; a += 0.25) S.px(Math.round(135 + Math.cos(a) * 6), Math.round(90 + Math.sin(a) * 6), '#3a3348');
    S.rect(133, 88, 2, 2, '#58a8bd');
    S.rect(141, 77, 7, 7, '#2a2233'); S.rect(141, 77, 7, 2, '#d4cbbf');                // 플래시
    S.rect(150, 87, 5, 8, '#6b3a2a'); S.vline(150, 87, 8, '#8a4e3e');                   // 손
    if (flash > 0) {
      const r = 3 + flash * 7;
      S.A = Math.min(1, flash * 1.5);
      S.disc(144, 77, r * 0.7, '#fffbe6');
      S.hline(Math.round(144 - r * 2.2), 77, Math.round(r * 4.4), '#fffbe6');
      S.vline(144, Math.round(77 - r * 1.4), Math.round(r * 2.8), '#fffbe6');
      S.A = 1;
    }

    return { ambient: [1, 1, 1], lights: [], palette: PAL, dither: 0 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventRumorClose = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
