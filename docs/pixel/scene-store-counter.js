// 장면: 퇴근길 편의점 계산대 (18:35~18:50). 1인칭 컷. 195×422 도트, 화면에서는 2배.
// 이야기: 퇴근길 편의점(달빛편의점)에 들어와 저녁거리를 계산대에 올렸다. 점원이 삼각김밥을 찍는 동안 왼손의 폰으로 오늘 종가를 본다.
// 읽혀야 하는 것: ① 폰 화면 ② 계산대 위의 삼각김밥(과 바나나우유·컵라면) ③ 점원의 손과 스캐너의 빨간 줄.
// 구도 (ART_RULES.md "구도"): 폰이 왼쪽 절반, 오른쪽 아래에 저녁거리. 점원은 얼굴 없이 조끼와 손만. 뒤의 담배 진열장은 대비를 낮춘다.
// 빛: 형광등. 그늘은 거의 없고 색은 깨끗하다. 물린 날(…Bad)은 삼각김밥 하나뿐이고 폰도 파랗다(퇴근길 거리 판의 "물린 날은 삼각김밥 하나"와 같다).
// draw(S, t, o): o.name·o.price·o.change·o.up(폰 종목), o.bad(물린 날), o.winter(겨울 옷: 흰 패딩 소매). 값이 없으면 예시.
//   o.summer(2026-11-16): 왼팔이 맨팔(화면 왼쪽 끝에 살색과 주황 소매 끝), 컵라면 자리에 아이스바(초록 막대), 계산대 뒤 왼쪽에 고개를 젓는 탁상 선풍기, 점원 목의 땀 한 방울. 봄은 가게 안이라 기본 판 그대로.
// 등록: storeCounter, storeCounterBad, storeCounterWinter, storeCounterWinterBad, storeCounterSummer, storeCounterSummerBad. 차를 산 사람도 같은 컷(가게 안이라 차가 안 보인다).
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit, F = K.fp;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;
  const CY = 208;                                   // 계산대 먼 가장자리
  const P = F.SKIN_WARM;
  const PHONE = { x: 14, y: 176, w: 92, h: 190 };
  const COUNTER = '#dfe2e6', COUNTER_DK = '#c4c9d0', COUNTER_HI = '#f2f4f6';
  const VEST = '#2f9a8c', VEST_HI = '#62c4b4', VEST_DK = '#1f7468', SHIRT = '#f4f4f0', SHIRT_SH = '#d6d8d8';
  const CLERK = { b: '#f0c8a4', dk: '#d8a47e', ln: '#b07c5c' };

  // 점원의 팔: 반팔 셔츠 소매 아래 맨팔. 어깨(sx, sy) → 팔꿈치(ex, ey) → 손목(wx, wy). 팔꿈치 쪽으로 가늘어지고 그늘 한 단계 (2026-11-16: 막대 팔이었다)
  const SHIRT_P = { b: SHIRT, dk: SHIRT_SH, ln: '#a8aaa8' };
  function clerkArm(S, sx, sy, ex, ey, wx, wy) {
    K.mitt(S, CLERK, [{ s: [['c', sx, sy, ex, ey, 12, 10], ['c', ex, ey, wx, wy, 10, 8]] }], { sk: 4 });
    const ux = (ex - sx) * 0.45, uy = (ey - sy) * 0.45;
    K.mitt(S, SHIRT_P, [{ s: [['c', sx, sy - 2, sx + ux, sy + uy, 15, 14.5]] }], { sk: 4 });
    const l = Math.hypot(ux, uy) || 1, nx = -uy / l * 13, ny = ux / l * 13;
    S.line(sx + ux - nx, sy + uy - ny, sx + ux + nx, sy + uy + ny, SHIRT_SH);   // 소맷단
  }

  // ───────── 한 번 그려 두는 뒤: 담배 진열장, 점원 몸통, 계산대와 기계들 ─────────
  let back = null;
  function getBack() {
    if (back) return back;
    const B = back = new PX.Surface(W, H);
    B.L = 1;
    // 뒷벽과 담배 진열장 (대비를 낮춘 작은 상자들)
    B.rect(0, 0, W, CY, '#e6e3dc');
    B.rect(0, 0, W, 100, '#d9d5cc'); B.hline(0, 100, W, '#b9b4a8'); B.rect(0, 101, W, 4, '#ece9e2');
    const r = rng(5), tones = ['#c98678', '#8aa0c4', '#d8c078', '#88b094', '#a89cc4', '#e6e2d8', '#c4a080', '#90b8c0'];
    for (let row = 0; row < 4; row++) for (let x = 2; x < W; x += 11) {
      const y = 6 + row * 24, tn = tones[(r() * tones.length) | 0];
      B.rect(x, y, 9, 20, tn); B.hline(x, y, 9, '#ffffff'); B.rect(x + 2, y + 4, 5, 2, '#ffffff'); B.rect(x + 2, y + 13, 5, 4, '#ffffff'); B.vline(x + 8, y, 20, '#9a9488');
      if (r() < 0.3) B.rect(x + 1, y + 8, 7, 3, '#5a5a66');
    }
    for (let row = 0; row < 4; row++) B.hline(0, 4 + row * 24, W, '#b9b4a8');
    B.mul(0, 0, W, 101, [0.9, 0.9, 0.94]);
    // 진열장 아래 선반: 라이터와 껌
    for (let x = 4; x < W; x += 8) B.rect(x, 108, 5, 9, ['#e04848', '#3f78e0', '#f2c230', '#2fa060', '#ffffff'][(x / 8 | 0) % 5]);
    B.rect(0, 118, W, 3, '#c9c4b8');
    B.rect(0, 121, W, CY - 121, '#d2cfc6'); for (let x = 0; x < W; x += 13) B.vline(x, 121, CY - 121, '#c4c0b6');
    // ── 점원: 얼굴은 화면 위로 나갔다. 흰 셔츠에 초록 조끼, 이름표(빈 띠) ──
    const cx = 100;
    // 목과 턱 (2026-11-16: 목만 잘려 보여 머리 없는 몸통 같았다 → 얼굴 아랫부분(턱)이 화면 위 끝에 걸치게. 입은 화면 밖)
    B.rect(cx - 8, 0, 16, 16, CLERK.b); B.rect(cx - 8, 0, 4, 16, CLERK.dk);
    K.mitt(B, CLERK, [{ s: [['e', cx - 21, -2, 4, 6], ['e', cx + 21, -2, 4, 6]] }, { s: [['e', cx, -16, 21, 26]] }], { sk: 2 });   // 귀 끝과 턱
    B.hline(cx - 6, 11, 12, CLERK.dk); B.hline(cx - 4, 12, 8, CLERK.dk);                                                  // 턱 아래 그늘
    // 오른팔(화면 왼쪽)은 봉투 쪽으로 내려가 폰 뒤로 숨는다. 왼팔(화면 오른쪽, 스캐너)은 움직여서 draw가 그린다
    clerkArm(B, cx - 32, 30, cx - 50, 118, cx - 18, 226);
    B.poly([[cx - 34, 20], [cx - 16, 9], [cx - 8, 14], [cx + 8, 14], [cx + 16, 9], [cx + 34, 20], [cx + 36, 200], [cx - 36, 200]], SHIRT);
    B.poly([[cx - 30, 22], [cx - 12, 13], [cx, 38], [cx + 12, 13], [cx + 30, 22], [cx + 32, 200], [cx - 32, 200]], VEST);
    B.poly([[cx - 12, 13], [cx, 38], [cx - 2, 200], [cx - 10, 200]], VEST_DK); B.poly([[cx + 12, 13], [cx, 38], [cx + 2, 200], [cx + 10, 200]], VEST_HI);   // 앞섶
    B.poly([[cx - 12, 13], [cx, 38], [cx + 12, 13], [cx + 8, 14], [cx, 32], [cx - 8, 14]], SHIRT); B.vline(cx, 34, 10, '#c8c8c0');            // 셔츠 깃
    for (const y of [56, 84, 112, 140]) { B.rect(cx - 1, y, 3, 3, '#1a5a4c'); }                                                                 // 단추
    B.rect(cx + 10, 50, 18, 8, '#ffffff'); B.hline(cx + 10, 50, 18, '#c4c0b6'); B.rect(cx + 13, 53, 12, 2, '#9a9aa8');                           // 이름표: 빈 띠
    B.rect(cx + 14, 92, 14, 14, VEST_DK); B.hline(cx + 14, 92, 14, VEST_HI);                                                                    // 주머니
    for (let y = 44; y < 200; y += 2) B.px(cx - 30 + ((y >> 2) & 1), y, VEST_DK);                                                                // 옆선 그늘
    // 계산대: 먼 가장자리의 띠와 상판
    B.rect(0, CY - 6, W, 6, '#aab0b8'); B.hline(0, CY - 6, W, '#e4e8ec');
    B.rect(0, CY, W, H - CY, COUNTER);
    for (let y = CY; y < H; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 7 + 3, y * 3 + 1); if (hv < 0.008) B.px(x, y, COUNTER_HI); }
    B.hline(0, CY, W, COUNTER_HI);
    for (let y = CY + 1; y < CY + 16; y++) B.mul(0, y, W, 1, 0.9 + (y - CY) / 160);                                                              // 먼 가장자리의 그늘 (점원 앞)
    for (let y = CY + 2; y < H; y += 1) if (((y - CY) % 34) === 0) B.hline(0, y, W, '#d4d8de');                                                  // 상판 이음선
    // 손님 쪽 표시 화면 (가운데 뒤, 비스듬히 선 검은 판): 숫자는 draw가 쓴다
    B.poly([[96, 158], [150, 152], [152, 204], [98, 208]], '#3a3c48'); B.poly([[99, 161], [147, 156], [149, 201], [101, 205]], '#15172a'); B.rect(114, 206, 20, 6, '#3a3c48');
    // 계산대 앞쪽 "2+1" 딱지와 사탕 바구니 (오른쪽 아래)
    B.rect(150, 330, 44, 24, '#f2c230'); B.hline(150, 330, 44, '#fbe08a'); B.rect(154, 334, 36, 16, '#fff6d0'); B.digits(159, 338, '2', '#d8454c', 2); B.rect(170, 342, 5, 1, '#d8454c'); B.rect(172, 340, 1, 5, '#d8454c'); B.digits(179, 338, '1', '#d8454c', 2);
    // 동전 접시와 봉투 뭉치 (왼쪽 뒤, 폰에 반쯤 가린다)
    B.ellipse(40, 230, 26, 7, '#b8bcc4'); B.ellipse(40, 229, 24, 6, '#cfd3da'); for (const [x, y] of [[32, 228], [44, 230], [38, 231]]) { B.disc(x, y, 2.6, '#c9a85a'); B.px(x, y - 1, '#f0dc9a'); }
    B.rect(2, 236, 24, 30, '#e8e8e4'); B.rect(2, 236, 24, 3, '#2fa060'); for (let y = 240; y < 266; y += 3) B.hline(3, y, 22, '#d4d4ce');
    return B;
  }

  // ───────── 저녁거리 ─────────
  function cupNoodle(S, x, y) {   // 컵라면: 빨간 띠의 컵, 종이 뚜껑
    S.poly([[x + 4, y + 10], [x + 36, y + 10], [x + 31, y + 42], [x + 9, y + 42]], '#f2f0ea'); S.poly([[x + 4, y + 10], [x + 9, y + 10], [x + 12, y + 42], [x + 9, y + 42]], '#d6d4cc');
    S.poly([[x + 5, y + 20], [x + 35, y + 20], [x + 33, y + 32], [x + 7, y + 32]], '#d8454c'); S.rect(x + 12, y + 23, 16, 2, '#ffffff'); S.rect(x + 14, y + 27, 12, 2, '#ffffff');
    S.ellipse(x + 20, y + 10, 17, 6, '#c8c4b8'); S.ellipse(x + 20, y + 9, 16, 5, '#eee9dc'); S.ellipse(x + 20, y + 9, 10, 3, '#f8f5ec');
    S.line(x + 4, y + 10, x + 9, y + 42, '#a8a498'); S.line(x + 36, y + 10, x + 31, y + 42, '#a8a498');
  }
  function bananaMilk(S, x, y) {   // 바나나우유: 노란 컵, 은박 뚜껑, 빨대
    S.poly([[x + 6, y + 8], [x + 30, y + 8], [x + 34, y + 20], [x + 32, y + 40], [x + 4, y + 40], [x + 2, y + 20]], '#f4d44a');
    S.poly([[x + 6, y + 8], [x + 10, y + 8], [x + 8, y + 40], [x + 4, y + 40], [x + 2, y + 20]], '#d8b030');
    S.poly([[x + 26, y + 8], [x + 30, y + 8], [x + 34, y + 20], [x + 32, y + 40], [x + 28, y + 40]], '#fbe68a');
    S.ellipse(x + 18, y + 8, 13, 4, '#9a9aa8'); S.ellipse(x + 18, y + 7, 12, 3, '#dfe2ea'); S.hline(x + 10, y + 6, 10, '#f6f7fa');
    S.rect(x + 8, y + 20, 20, 10, '#ffffff'); S.rect(x + 10, y + 23, 16, 4, '#f4d44a'); S.rect(x + 12, y + 24, 12, 2, '#d88a30');
    S.line(x + 22, y + 6, x + 28, y - 10, '#ffffff'); S.line(x + 23, y + 6, x + 29, y - 10, '#c8d0e0');
  }
  function iceBar(S, x, y) {   // 아이스바 (여름): 비닐 속 연두 막대가 계산대에 비스듬히 누웠다. (x, y)는 막대 왼쪽 아래
    const body = [[x, y], [x + 40, y - 18], [x + 50, y - 16], [x + 52, y - 10], [x + 12, y + 8], [x + 2, y + 6]];
    S.poly([[x - 1, y + 1], [x + 40, y - 19], [x + 51, y - 17], [x + 53, y - 10], [x + 12, y + 9], [x + 1, y + 7]], '#3f7a58'); S.poly(body, '#8fd890');
    S.poly([[x + 4, y - 1], [x + 40, y - 17], [x + 48, y - 15], [x + 10, y + 2]], '#b8f0b0');                  // 윗면의 빛
    S.poly([[x + 2, y + 6], [x + 12, y + 8], [x + 52, y - 10], [x + 50, y - 7], [x + 12, y + 11], [x + 1, y + 8]], '#5fae6c');   // 옆면 그늘
    S.A = 0.4; S.poly([[x + 6, y + 2], [x + 46, y - 16], [x + 50, y - 13], [x + 8, y + 5]], '#ffffff'); S.A = 1;   // 비닐 광
    S.rect(x + 22, y - 6, 10, 5, '#f4f4ee'); S.px(x + 24, y - 5, '#8fd890'); S.px(x + 27, y - 5, '#8fd890'); S.px(x + 30, y - 4, '#8fd890');   // 상표 자리 (빈 띠)
    S.poly([[x - 14, y + 7], [x - 2, y + 2], [x, y + 6], [x - 12, y + 11]], '#d8c498'); S.line(x - 13, y + 8, x - 1, y + 3, '#f0e4c4'); S.line(x - 12, y + 10, x - 1, y + 5, '#a89070');   // 막대
  }
  function deskFan(S, t, x, y) {   // 탁상 선풍기 (여름): 둥근 망 머리가 좌우로 고개를 젓고 날개가 돈다. (x, y)는 머리 가운데
    const cx = x + Math.round(Math.sin(t * 0.9) * 4), a0 = t * 24;
    S.rect(x - 2, y + 10, 5, 14, '#aeb2bc'); S.vline(x - 2, y + 10, 14, '#8a8e9a'); S.rect(x - 9, y + 22, 19, 3, '#9a9ea8'); S.hline(x - 9, y + 22, 19, '#c8ccd4');   // 기둥과 받침 (폰에 거의 가린다)
    S.ellipse(cx, y + 2, 6, 5, '#8a8e9a'); S.ellipse(cx, y + 2, 5, 4, '#b4b8c2');                                                           // 모터통
    S.disc(cx, y, 13, '#8a8e9a'); S.disc(cx, y, 12, '#e6e9ee'); S.disc(cx, y, 11, '#c8ccd6');
    S.A = 0.5; S.disc(cx, y, 10, '#b0b8c8'); S.A = 1;                                                                                        // 돌아가는 날개가 흐릿한 원반
    for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; S.A = 0.8; S.line(cx + Math.cos(a) * 2, y + Math.sin(a) * 2, cx + Math.cos(a) * 9, y + Math.sin(a) * 9, '#9cb8d8'); S.line(cx + Math.cos(a + 0.25) * 3, y + Math.sin(a + 0.25) * 3, cx + Math.cos(a + 0.2) * 9, y + Math.sin(a + 0.2) * 9, '#b8ccdf'); S.A = 1; }
    for (let k = 0; k < 16; k++) { const a = k * 0.3927; S.px(Math.round(cx + Math.cos(a) * 11), Math.round(y + Math.sin(a) * 11), '#f2f4f8'); }   // 망의 테
    for (let k = 0; k < 6; k++) { const a = k * 0.5236; S.A = 0.35; S.line(cx + Math.cos(a) * 10, y + Math.sin(a) * 10, cx - Math.cos(a) * 10, y - Math.sin(a) * 10, '#f2f4f8'); S.A = 1; }   // 망의 살
    S.disc(cx, y, 2.4, '#dfe3ea'); S.px(cx, y, '#7a7e8a');
  }
  function gimbap(S, x, y) {   // 삼각김밥: 비닐 속 검은 김, 가운데 띠, 꼭대기의 뜯는 띠
    const tri = [[x + 22, y], [x + 44, y + 38], [x, y + 38]];
    S.poly([[x + 22, y - 1], [x + 46, y + 40], [x - 2, y + 40]], '#1c2a26'); S.poly(tri, '#2e4038');
    S.poly([[x + 22, y + 4], [x + 38, y + 32], [x + 6, y + 32]], '#243630');
    S.poly([[x + 22, y + 2], [x + 25, y + 7], [x + 19, y + 7]], '#f4f4ee');                                        // 꼭대기의 흰 쌀
    S.rect(x + 7, y + 20, 30, 10, '#d8454c'); S.rect(x + 5, y + 22, 34, 6, '#d8454c'); S.rect(x + 10, y + 23, 14, 2, '#ffffff'); S.rect(x + 10, y + 26, 8, 2, '#ffffff'); S.rect(x + 28, y + 23, 7, 5, '#fcd58e');   // 가운데 띠
    S.rect(x + 20, y - 1, 4, 10, '#f2f2ec'); S.px(x + 21, y - 2, '#f2f2ec'); S.px(x + 22, y - 2, '#f2f2ec');          // 뜯는 띠
    S.A = 0.35; S.line(x + 20, y + 4, x + 8, y + 30, '#ffffff'); S.line(x + 25, y + 8, x + 36, y + 30, '#ffffff'); S.A = 1;   // 비닐 광
    S.rect(x + 2, y + 33, 40, 3, '#1c2a26'); S.rect(x + 12, y + 34, 10, 3, '#ffffff'); S.px(x + 14, y + 35, '#1c2a26'); S.px(x + 17, y + 35, '#1c2a26'); S.px(x + 20, y + 35, '#1c2a26');   // 아랫단과 바코드
  }

  // ───────── 폰 화면: 오늘 종가 ─────────
  function screen(S, t, sx, sy, sw, sh, o, bad) {
    const up = o && o.up != null ? !!o.up : !bad, col = up ? '#ff6b6b' : '#62a2ff';
    S.rect(sx, sy, sw, sh, '#151228');
    S.px(sx + 5, sy + 7, '#9d97d6'); S.px(sx + 4, sy + 8, '#9d97d6'); S.px(sx + 3, sy + 9, '#9d97d6'); S.px(sx + 4, sy + 10, '#9d97d6'); S.px(sx + 5, sy + 11, '#9d97d6');
    K.stockLogo(S, sx + 9, sy + 3, o);
    const xn = K.text(S, sx + 24, sy + 5, (o && o.name) || '별빛엔터', '#ece5d6', 's');
    if (xn <= sx + sw - 13) { S.rect(sx + sw - 9, sy + 6, 3, 7, '#fcd58e'); S.rect(sx + sw - 11, sy + 8, 7, 3, '#fcd58e'); }   // 이름이 길면 관심 표시를 빼고 이름을 끝까지
    const xe = S.digits(sx + 5, sy + 22, (o && o.price) || (bad ? '41200' : '48350'), '#ece5d6', 2);
    K.text(S, xe + 1, sy + 23, '원', '#9d97d6', 's');
    K.text(S, sx + 5, sy + 37, (o && o.change) || (bad ? '-6.3%' : '+2.1%'), col, 'b');
    const cx = sx + 4, cy = sy + 52, cw = sw - 8, ch = 58;
    S.rect(cx, cy, cw, ch, '#1e1a38');
    for (let x = 0; x < cw; x += 4) S.rect(cx + x, cy + ch - 14, 2, 1, '#2a2550');
    let py = null;
    for (let x = 0; x < cw; x++) {
      const u = x / (cw - 1);
      let v = 0.3 + u * 0.2 + (u > 0.7 ? 0.2 : 0) + (PX.vnoise(x / 5.3, 5, 7) - 0.5) * 0.16 + (PX.vnoise(x / 1.9, 9, 4) - 0.5) * 0.05;
      if (!up) v = 1 - v;
      const y = Math.round(cy + ch - 4 - v * (ch - 12));
      S.A = 0.16; S.rect(cx + x, y + 2, 1, cy + ch - y - 2, col); S.A = 1;
      const a = py == null ? y : Math.min(py, y), b = py == null ? y : Math.max(py, y);
      S.rect(cx + x, a, 1, b - a + 2, col);
      py = y;
    }
    if (Math.floor(t * 2) % 2) S.rect(cx + cw - 3, py - 1, 4, 4, '#fbf7ea');   // 장은 끝났지만 끝점은 깜빡인다
    for (let i = 0; i < 4; i++) S.box(sx + 4 + i * 18, sy + 114, 16, 9, i === 0 ? '#ece5d6' : '#1e1a38');
    S.box(sx + 4, sy + 130, 34, 20, '#2a4a9c'); S.box(sx + 4, sy + 130, 34, 17, '#3f6fd8');
    K.text(S, sx + 12, sy + 134, '매도', '#fff8ee', 's');
    S.box(sx + sw - 38, sy + 130, 34, 20, '#9c2a38'); S.box(sx + sw - 38, sy + 130, 34, 17, '#d8454c');
    K.text(S, sx + sw - 30, sy + 134, '매수', '#fff8ee', 's');
  }

  // ───────── 전체 ─────────
  const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  function drawCounter(S, t, bad, summer) {
    S.col.set(getBack().col);
    if (summer) {   // 여름: 계산대 뒤 왼쪽의 탁상 선풍기(폰 위로 머리만 보인다), 점원 목의 땀 한 방울
      deskFan(S, t, 32, 160);
      const su = (t % 5) / 5; if (su < 0.5) { const sy = 2 + Math.round(su * 20); S.px(95, sy, '#bfe4ff'); S.px(95, sy - 1, '#e8f6ff'); }
    }
    // 찍는 차례: 9초에 한 바퀴. 0~3 삼각김밥을 찍고, 3~6 우유, 6~9 라면(여름엔 아이스바) (물린 날은 삼각김밥만 다시)
    const cyc = t % 9, step = bad ? 0 : Math.floor(cyc / 3), ph = cyc - step * 3;
    const prices = bad ? [1300] : [1300, 1500, summer ? 1200 : 1100];
    let total = 0; for (let i = 0; i < step; i++) total += prices[i]; if (ph > 0.9) total += prices[step];
    // 손님 쪽 표시 화면: 합계 숫자 (찍힐 때 한 줄 켜진다)
    S.clip(99, 156, 50, 50);
    const str = comma(total) || '0', wd = [...str].reduce((a, c) => a + (c === ',' ? 4 : 8), 0);
    S.digits(145 - wd, 172, str, ph > 0.9 && ph < 1.3 ? '#fcd58e' : '#79d0a0', 2);
    for (let i = 0; i < step + (ph > 0.9 ? 1 : 0); i++) S.rect(145 - 28 + i * 4, 190 + i * 4, 28 - i * 4, 2, '#3a6a5a');
    const done = step === prices.length - 1 && ph > 0.9;
    S.disc(142, 162, 1.6, done && (Math.floor(t * 3) & 1) ? '#49e08c' : '#2a4a3a');   // 다 찍히면 초록 점이 깜빡인다
    S.unclip();
    // 저녁거리: 뒤에서 앞으로. 찍는 중인 것은 점원 손에 들려 조금 떠 있다
    const lift = ph > 0.9 && ph < 1.1 ? 1 : 0;   // 찍히는 순간 살짝 들썩
    if (!bad) { const l2 = step === 2 ? lift : 0; if (summer) iceBar(S, 102, 288 - l2); else cupNoodle(S, 104, 256 - l2); }
    if (!bad) { if (step === 1) bananaMilk(S, 150, 266 - lift); else bananaMilk(S, 150, 266); }
    if (step === 0) gimbap(S, 112, 302 - lift); else gimbap(S, 112, 302);
    // 점원의 손: 왼손(화면 오른쪽)은 스캐너, 오른손(화면 왼쪽)은 봉투를 편다
    const sx0 = 160, sy0 = 212 - (ph < 0.9 ? Math.round(Math.sin(ph / 0.9 * Math.PI) * 6) : 0);
    clerkArm(S, 132, 30, 152, 120, sx0 + 10, sy0 - 6);                                                                   // 스캐너 쪽 팔 (어깨 → 팔꿈치 → 손목)
    // 스캐너 총: 검은 몸통, 회색 손잡이 윗면, 앞쪽의 유리창. 물건을 향해 비스듬하다
    S.poly([[sx0 - 10, sy0 + 2], [sx0 + 16, sy0 - 8], [sx0 + 22, sy0 + 2], [sx0 + 6, sy0 + 14], [sx0 - 12, sy0 + 12]], '#1e2030');
    S.poly([[sx0 - 8, sy0 + 2], [sx0 + 14, sy0 - 6], [sx0 + 18, sy0], [sx0 + 4, sy0 + 10]], '#50546a');
    S.rect(sx0 - 12, sy0 + 8, 6, 4, '#8ab0d8'); S.px(sx0 - 11, sy0 + 9, '#ffffff');
    K.mitt(S, CLERK, [
      { s: [['e', sx0 + 12, sy0 + 1, 9, 6, -0.33]] },
      { s: [['c', sx0 + 8, sy0 - 3, sx0 + 2, sy0 + 2, 3.5, 2.5]] },
    ], { sk: 2 });   // 손잡이를 감싼 손
    { const hx = 86, hy = 232; K.mitt(S, CLERK, [{ s: [['e', hx, hy - 1, 11, 7]] }], { sk: 2 });
      S.rect(hx - 14, hy + 4, 30, 22, '#e8e8e4'); S.rect(hx - 14, hy + 4, 30, 3, '#2fa060'); S.rect(hx - 12, hy + 9, 26, 15, '#dcdcd6'); }                                       // 봉투
    // 스캐너의 빨간 줄: 찍는 순간 물건 위를 지나간다
    if (ph > 0.55 && ph < 0.95) {
      const ty = step === 0 ? 318 - lift : step === 1 ? 286 - lift : 276 - lift, tx = step === 0 ? 134 : step === 1 ? 168 : 124;
      S.A = 0.7; S.line(sx0 - 10, sy0 + 10, tx, ty, '#ff4a4a'); S.A = 1; S.hline(tx - 14, ty, 28, '#ff6060'); S.hline(tx - 10, ty + 1, 20, '#ff9a9a');
    }
    if (ph > 0.9 && ph < 1.05) { S.rect(sx0 - 13, sy0 + 8, 8, 4, '#ffffff'); }   // 삑
  }

  function draw(S, t, o) {
    const bad = !!(o && o.bad), winter = !!(o && o.winter), summer = !!(o && o.summer), wear = winter ? F.PUFF : F.HOOD;
    S.clear();
    if (!S.alpha) drawCounter(S, t, bad, summer);
    // ── 내 왼손과 폰 ──
    const px0 = PHONE.x, py0 = PHONE.y, pw = PHONE.w, ph0 = PHONE.h;
    if (summer) {   // 여름: 맨팔 (화면 왼쪽 끝의 소매 자리가 살색. 반팔 소매 끝은 어깨 쪽이라 화면 밖)
      F.capsule(S, px0 - 60, py0 + 275, px0 - 22, py0 + 205, 25, P.ln); F.capsule(S, px0 - 60, py0 + 274, px0 - 22, py0 + 204, 23.5, P.b);
      F.capsule(S, px0 - 48, py0 + 282, px0 - 12, py0 + 214, 9, P.dk); F.capsule(S, px0 - 66, py0 + 262, px0 - 30, py0 + 196, 1.4, P.hi);
    } else {
      F.sleeve(S, px0 - 60, py0 + 274, px0 - 22, py0 + 204, 23.5, wear);
      if (wear.crease) for (let k = 1; k < 4; k++) S.line(px0 - 56 + k * 6, py0 + 262 - k * 14, px0 - 30 + k * 6, py0 + 250 - k * 14, wear.crease);
      F.cuff(S, px0 - 19, py0 + 188, 22, wear);
    }
    F.phoneBody(S, px0, py0, pw, ph0);
    screen(S, t, px0 + 5, py0 + 9, pw - 10, ph0 - 22, o, bad);
    S.rect(px0 + pw / 2 - 12, py0 + ph0 - 8, 24, 2, '#5c5470');
    const tap = ((t + 2) % 4.4) < 0.3 ? -3 : 0;
    F.gripPhone(S, P, px0, py0, pw, ph0, -1, { tap });   // 두루뭉술한 손 (kit.js, 2026-11-16)
    // 형광등이 가끔 깜빡인다
    const fl = ((t + 5) % 13) < 0.17 ? 0.93 : 1;
    return { ambient: [fl, fl, fl], lights: [], palette: null, dither: 0 };
  }

  root.PXScenes = root.PXScenes || {};
  const reg = (name, extra) => { root.PXScenes[name] = { w: W, h: H, draw: (S, t, o) => draw(S, t, Object.assign({}, o || {}, extra)) }; };
  reg('storeCounter', {}); reg('storeCounterBad', { bad: true }); reg('storeCounterWinter', { winter: true }); reg('storeCounterWinterBad', { winter: true, bad: true });
  reg('storeCounterSummer', { summer: true }); reg('storeCounterSummerBad', { summer: true, bad: true });   // 여름 (2026-11-16): 맨팔, 아이스바, 탁상 선풍기
})(typeof globalThis !== 'undefined' ? globalThis : this);
