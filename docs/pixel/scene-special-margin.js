// 장면: 반대매매 날 (특별 장면, 2026-11-17). 1인칭 컷, 195×422 도트, 화면에서는 2배.
//   specialMarginCall  신용으로 산 주식이 아침 08:00에 강제로 팔린 날의 밤. 위에서 내려다본 책상(대박 날 `specialJackpot`과 같은 책상, 같은 스탠드 불빛).
//   치킨·피자 대신 컵라면 하나와 삼각김밥. 왼손의 폰에는 08:00 반대매매 알림, 그 아래 "담보 비율 160% · 안전"이 초록으로 반짝인다(앱만 신났다).
//   오른손 젓가락이 면을 들어 올리고, 고양이는 스탠드 불빛 아래 둥글게 말고 잔다(무심한 세상). 키보드 옆 포스트잇 "신용"에는 빨간 가위표.
// 읽혀야 하는 것: ① 폰의 빨간 "반대매매" 딱지 ② 컵라면 ③ 포스트잇의 "신용 ✕". 물려도 웃는 톤: 초록 "안전" 반짝임과 자는 고양이.
// 구도 (ART_RULES.md "구도"): 폰과 컵라면 둘을 크게, 나머지는 어둡게. 조명은 쓰지 않고 색을 그 자리의 빛에 맞춰 직접 고른다(L=0).
// 손은 두루뭉술한 공용 손(kit.js K.mitt·K.fp.gripPhone, 2026-11-16 사용자 결정).
// draw(S, t, o): o.name(팔린 종목), o.qty(팔린 주 수 '635'), o.change(오늘 계좌 등락 '-23.4%'), o.ratio(담보 비율 '160%'). 손익 금액은 칸이 좁아 쓰지 않는다.
//   없는 값은 예시로 그린다.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const W = 195, H = 422;
  const { SKIN_WARM, HOOD, capsule, sleeve, cuff, phoneBody, gripPhone } = K.fp, mitt = K.mitt;
  const BLUE = '#62a2ff', RED = '#e04855', GREEN = '#79d0a0', DIM = '#9d97d6', PAPER = '#ece5d6';

  // 네 갈래 반짝임
  function spark(S, x, y, k, c) {
    S.px(x, y, '#ffffff');
    for (let i = 1; i <= k; i++) { S.px(x - i, y, c); S.px(x + i, y, c); S.px(x, y - i, c); S.px(x, y + i, c); }
  }

  // ───────── 움직이지 않는 바탕: 책상, 꺼진 모니터, 자판, 포스트잇, 삼각김밥, 컵라면 ─────────
  let base = null;
  function getBase() {
    if (base) return base;
    const B = base = new PX.Surface(W, H);
    B.L = 0;
    // 책상 (위에서 내려다봄): 대박 날과 같은 나무와 결
    B.rect(0, 0, W, H, '#b98654');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 5 + 1, y * 2 + 3); if (hv < 0.05) B.px(x, y, '#ad7a4a'); else if (hv > 0.96) B.px(x, y, '#c6945e'); }
    for (let y = 30; y < H; y += 47) for (let x = 0; x < W; x++) if (hash2(x >> 4, y) < 0.7) B.px(x, y + Math.round(Math.sin(x * 0.05 + y) * 2), '#a57244');
    // 스탠드 불빛 (왼쪽 위). 밤이라 바깥쪽은 조금 어둡다
    for (const [r, a] of [[190, 0.1], [130, 0.12], [80, 0.14]]) { B.A = a; B.disc(30, 70, r, '#ffe2a0'); }
    B.A = 0.18; B.rect(0, 300, W, 122, '#3a2a40'); B.A = 0.1; B.rect(120, 240, 75, 182, '#3a2a40'); B.A = 1;
    // 꺼진 모니터 아랫부분과 받침, 밀어 올린 자판 (대박 날과 같은 자리)
    B.rect(22, 0, 150, 14, '#1c1d30'); B.hline(22, 13, 150, '#101120'); B.rect(84, 14, 26, 8, '#3c3e5a'); B.box(68, 20, 58, 8, '#44466a'); B.hline(70, 20, 54, '#7072a0');
    for (let x = 26; x < 170; x += 3) B.px(x, 4 + ((x / 3) & 1), '#262840');     // 꺼진 화면의 희미한 비침
    B.A = 0.3; B.rect(60, 28, 74, 5, '#5e3c24'); B.A = 1;
    B.box(30, 36, 122, 34, '#d8d4dc'); B.hline(32, 36, 118, '#f6f4f8'); B.hline(32, 69, 118, '#8e8c9c');
    for (let r0 = 0; r0 < 3; r0++) for (let kx = 34 + r0 * 3; kx < 144; kx += 9) { B.box(kx, 40 + r0 * 9, 8, 7, '#f2f0f4'); B.hline(kx + 1, 46 + r0 * 9, 6, '#b0aebc'); }
    // 포스트잇 "신용"에 빨간 가위표 (자판 오른쪽, 살짝 비뚤게)
    B.A = 0.3; B.poly([[160, 44], [194, 42], [196, 76], [162, 78]], '#5e3c24'); B.A = 1;
    B.poly([[157, 40], [191, 38], [193, 72], [159, 74]], '#f6e27a'); B.poly([[157, 40], [191, 38], [191, 44], [157, 46]], '#e8cf5c');
    B.line(158, 73, 162, 70, '#d8bc48');
    K.text(B, 163, 48, '신용', '#3a3348', 'b');
    for (const d of [0, 1]) { B.line(161 + d, 45, 189 + d, 69, '#e03c3c'); B.line(189 - d, 44, 161 - d, 68, '#e03c3c'); }
    // 삼각김밥 (고양이와 컵라면 사이): 초록 비닐, 흰 띠, 뜯는 선 ①
    B.A = 0.3; B.poly([[80, 134], [114, 134], [97, 100]], '#5e3c24'); B.A = 1;
    B.poly([[76, 131], [112, 131], [94, 96]], '#1f5a44'); B.poly([[79, 129], [109, 129], [94, 100]], '#2f7a5c');
    B.poly([[86, 129], [102, 129], [94, 113]], '#1c1c2c');                               // 김
    B.poly([[90, 108], [98, 108], [100, 129], [88, 129]], '#f4f0e4'); B.vline(94, 108, 21, '#d8d0c0');  // 흰 띠
    for (let y = 101; y < 128; y += 3) B.px(94 + Math.round((y - 101) * 0.02), y, '#9ad8b0');          // 뜯는 점선
    B.disc(94, 122, 3, '#e03c3c'); B.px(94, 121, '#fff4d8'); B.px(94, 123, '#fff4d8');
    // 컵라면 (위에서 본 모습): 흰 컵 테두리, 안쪽 빨간 국물과 면
    const cx = 146, cy = 142, R = 34;
    B.A = 0.32; B.disc(cx + 3, cy + 5, R + 1, '#5e3c24'); B.A = 1;
    B.disc(cx, cy, R + 1, '#c8c2b4'); B.disc(cx, cy, R, '#f4efe2');
    for (let a = 0; a < 6.283; a += 0.11) { const q = Math.sin(a * 9) > 0.3; B.px(Math.round(cx + Math.cos(a) * (R - 1.5)), Math.round(cy + Math.sin(a) * (R - 1.5)), q ? '#d84838' : '#f4efe2'); }   // 테두리의 빨간 무늬
    B.disc(cx, cy, R - 4, '#d8d0bc'); B.disc(cx, cy, R - 5, '#c84a2e'); B.disc(cx - 1, cy - 1, R - 7, '#d8562e');
    // 국물의 기름 동그라미와 빛
    for (let i = 0; i < 14; i++) { const a = hash(i * 5) * 6.283, d = hash(i * 7 + 1) * (R - 9), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; B.disc(x, y, 1.2 + hash(i * 3 + 2) * 1.5, '#ee8a52'); }
    B.A = 0.5; B.ellipse(cx - 10, cy - 12, 7, 3, '#ffd8a0'); B.A = 1;
    // 면: 구불구불한 노란 가닥
    for (let i = 0; i < 16; i++) {
      const r = rng(70 + i), x0 = cx - 20 + r() * 40, y0 = cy - 18 + r() * 36, ph0 = r() * 6.3;
      for (let k = 0; k < 14; k++) { const x = x0 + k * 1.4, y = y0 + Math.sin(k * 0.9 + ph0) * 2.2; if (Math.hypot(x - cx, y - cy) < R - 8) B.px(Math.round(x), Math.round(y), k % 5 === 2 ? '#f8e6a0' : '#f0c868'); }
    }
    // 파와 건더기
    for (let i = 0; i < 9; i++) { const a = hash(i * 11 + 3) * 6.283, d = 4 + hash(i * 13 + 4) * (R - 14), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); B.rect(x, y, 2, 2, i % 3 ? '#4a9a52' : '#8a3a1c'); B.px(x, y, i % 3 ? '#7cc47a' : '#b85a30'); }
    // 뒤로 젖힌 종이 뚜껑 (오른쪽 위, 화면 밖으로 조금 나간다)
    B.A = 0.3; B.ellipse(184, 96, 26, 20, '#5e3c24'); B.A = 1;
    B.ellipse(181, 92, 26, 20, '#d8d0bc'); B.ellipse(180, 91, 24, 18, '#f4efe2');
    B.ellipse(180, 91, 14, 10, '#e8e0cc'); B.ellipse(180, 91, 12, 8, '#d84838'); K.text(B, 171, 87, '라면', '#fff4d8', 's');
    B.line(160, 104, 174, 112, '#c8c2b4');
    return B;
  }

  // ───────── 폰 화면: 알림 셋 ─────────
  function marginScreen(S, t, sx, sy, sw, sh, o) {
    S.rect(sx, sy, sw, sh, '#151228');
    // 머리: 종과 "알림", 빨간 숫자
    S.rect(sx + 6, sy + 6, 5, 6, '#fcd58e'); S.hline(sx + 5, sy + 12, 7, '#fcd58e'); S.px(sx + 8, sy + 5, '#fcd58e'); S.px(sx + 8, sy + 14, '#fcd58e');
    K.text(S, sx + 16, sy + 5, '알림', PAPER, 's');
    S.rect(sx + sw - 11, sy + 6, 7, 7, RED); S.digits(sx + sw - 9, sy + 7, '3', '#fffbe6');
    // ① 08:00 반대매매
    let y = sy + 20;
    S.box(sx + 3, y, sw - 6, 42, '#1e1a38'); S.rect(sx + 3, y + 2, 2, 38, RED);
    // 딱지는 가는 글꼴로 (굵은 글꼴의 '반'은 뽑아 둔 칸 그림에서 윗줄이 잘려 '만'처럼 보인다)
    const tw = K.textW('반대매매', 's') + 6, tx = sx + 7;
    S.box(tx, y + 3, tw, 13, Math.floor(t * 2) & 1 ? '#ff6b6b' : RED); K.text(S, tx + 3, y + 5, '반대매매', '#fffbe6', 's');
    S.digits(sx + sw - 23, y + 7, '08:00', DIM);
    K.text(S, sx + 9, y + 19, (o && o.name) || '새싹바이오', PAPER, 's');
    const qty = (o && o.qty) || '635';
    K.text(S, sx + 9, y + 30, qty + '주 팔림', DIM, 's');
    // ② 담보 비율: 앱만 신났다
    y += 46;
    S.box(sx + 3, y, sw - 6, 38, '#1e1a38'); S.rect(sx + 3, y + 2, 2, 34, GREEN);
    K.text(S, sx + 9, y + 4, '담보 비율', DIM, 's');
    const ratio = (o && o.ratio) || '160%';
    const rx = K.text(S, sx + 9, y + 17, ratio, GREEN, 'b');
    const bw = K.textW('안전', 's') + 6;
    S.box(rx + 5, y + 18, bw, 13, '#1f5a44'); K.text(S, rx + 8, y + 20, '안전', '#b0f0c8', 's');
    // 체크 표시와 반짝임 (3초에 한 번)
    const cyc = t % 3;
    S.line(sx + sw - 20, y + 9, sx + sw - 17, y + 12, GREEN); S.line(sx + sw - 17, y + 12, sx + sw - 11, y + 5, GREEN);
    if (cyc < 1.1) for (const [dx, dy, ph0] of [[sw - 30, 6, 0], [sw - 8, 29, 0.4], [sw - 34, 31, 0.8], [sw - 12, 2, 0.2]]) { const b = Math.sin((cyc - ph0) * 4); if (b > 0.1) spark(S, sx + dx, y + dy, b > 0.7 ? 2 : 1, '#b0f0c8'); }
    // ③ 오늘 손익: 파랗다
    y += 42;
    S.box(sx + 3, y, sw - 6, 34, '#1e1a38'); S.rect(sx + 3, y + 2, 2, 30, BLUE);
    K.text(S, sx + 9, y + 4, '오늘', DIM, 's');
    K.text(S, sx + 9, y + 17, (o && o.change) || '-23.4%', BLUE, 'b');
  }

  // ───────── 자는 고양이 (스탠드 불빛 아래, 위에서 본 모습) ─────────
  function sleepingCat(S, t) {
    const G = '#8a8596', GD = '#625e76', GW = '#d6d2e0', ST = '#6e6a82';
    const br = Math.sin(t * 1.1) > 0 ? 1 : 0;                   // 숨
    const cx = 38, cy = 118;
    S.A = 0.3; S.ellipse(cx + 3, cy + 4, 35, 25 + br, '#5e3c24'); S.A = 1;
    S.ellipse(cx, cy, 34, 24 + br, GD); S.ellipse(cx, cy, 32.4, 22.6 + br, G);
    // 등의 줄무늬
    for (let i = -2; i <= 2; i++) { const x = cx - 6 + i * 9; S.line(x, cy - 18 - br, x - 3, cy - 4, ST); S.line(x - 3, cy - 4, x + 1, cy + 8, ST); }
    // 빛 받는 위쪽 가장자리
    for (let a = 3.4; a < 5.6; a += 0.06) S.px(Math.round(cx + Math.cos(a) * 31), Math.round(cy + Math.sin(a) * (21.6 + br)), '#a8a4b6');
    // 꼬리: 몸 아래를 돌아 머리 앞까지
    capsule(S, cx - 30, cy + 10, cx - 12, cy + 26, 4.4, GD); capsule(S, cx - 30, cy + 10, cx - 12, cy + 26, 3.2, G);
    const flick = (t % 7) < 0.5 ? Math.round(Math.sin((t % 7) * 12) * 2) : 0;
    capsule(S, cx - 12, cy + 26, cx + 30, cy + 28 + flick, 4.4, GD); capsule(S, cx - 12, cy + 26, cx + 30, cy + 28 + flick, 3.2, G);
    for (let k = 0; k < 4; k++) S.vline(cx - 2 + k * 8, cy + 25 + flick * (k / 4), 5, ST);
    S.disc(cx + 31, cy + 28 + flick, 3.4, GD); S.disc(cx + 31, cy + 28 + flick, 2.2, GW);
    // 머리: 오른쪽 아래로 파묻었다. 귀는 가끔 쫑긋
    const hx = cx + 24, hy = cy + 10, ear = (t % 5.3) < 0.25 ? 2 : 0;
    S.poly([[hx - 4, hy - 12], [hx - 10, hy - 22 - ear], [hx + 4, hy - 14]], GD); S.poly([[hx + 10, hy - 10], [hx + 16, hy - 20], [hx + 14, hy - 6]], GD);
    S.poly([[hx - 3, hy - 13], [hx - 8, hy - 19 - ear], [hx + 2, hy - 14]], '#b08aa0'); S.poly([[hx + 10, hy - 9], [hx + 14, hy - 16], [hx + 13, hy - 7]], '#b08aa0');
    S.ellipse(hx, hy, 14, 12, GD); S.ellipse(hx, hy, 12.6, 10.6, G);
    S.line(hx - 6, hy - 10, hx - 5, hy - 3, ST); S.line(hx, hy - 11, hx, hy - 2, ST); S.line(hx + 6, hy - 10, hx + 5, hy - 3, ST);
    S.ellipse(hx + 2, hy + 5, 7, 4.6, GW);
    // 감은 눈 (평화롭다), 코
    S.line(hx - 7, hy + 1, hx - 3, hy + 3, '#2a2233'); S.line(hx + 4, hy + 2, hx + 8, hy + 1, '#2a2233');
    S.poly([[hx + 1, hy + 4], [hx + 4, hy + 4], [hx + 2.5, hy + 6]], '#d88a9a');
    // 수염
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) S.line(hx + 2 + s * 6, hy + 5 + k * 2, hx + 2 + s * 18, hy + 3 + k * 4, '#dedbe6');
    // 앞발 하나가 머리 옆으로 나와 있다
    S.ellipse(hx - 14, hy + 9, 6, 4.4, GD); S.ellipse(hx - 14, hy + 9, 5, 3.4, GW); S.vline(hx - 16, hy + 10, 2, G); S.vline(hx - 13, hy + 10, 2, G);
  }

  function marginCall(S, t, o) {
    if (S.alpha) { S.clear(); S.L = 0; }
    else { const B = getBase(); S.col.set(B.col); S.lit.fill(0); S.L = 0; S.A = 1; S.unclip(); }
    const P = SKIN_WARM;
    const cupX = 146, cupY = 142;
    // 모니터 대기 불: 느리게 깜빡인다
    S.px(97, 11, (t % 2.6) < 1.3 ? '#ffa040' : '#5a3a20');
    // 김: 위에서 보니 커지며 흐려진다
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.22 + i / 9) % 1, a = hash(i * 9 + 1) * 6.283, d = 6 + hash(i * 3 + 2) * 16;
      const x = cupX + Math.cos(a) * d + Math.sin(t * 0.8 + i) * 3 * u, y = cupY + Math.sin(a) * d - u * 10;
      S.A = 0.28 * (1 - u) * (0.6 + 0.4 * Math.sin(t * 2 + i)); S.disc(Math.round(x), Math.round(y), 2.5 + u * 7, '#fff6e6');
    }
    S.A = 1;
    sleepingCat(S, t);
    // 폰의 푸른 빛이 책상에 번진다
    const px0 = 26, py0 = 200, pw = 86, ph = 176;
    for (const [r, a] of [[80, 0.05], [50, 0.06]]) { S.A = a; S.disc(px0 + pw / 2, py0 + 70, r, BLUE); }
    S.A = 1;
    // 왼손과 폰: 소매(왼쪽 아래) → 폰 → 화면 → 손
    sleeve(S, px0 - 60, py0 + 274, px0 - 22, py0 + 204, 23.5, HOOD);
    cuff(S, px0 - 19, py0 + 188, 22, HOOD);
    phoneBody(S, px0, py0, pw, ph);
    marginScreen(S, t, px0 + 5, py0 + 9, pw - 10, ph - 22, o);
    S.rect(px0 + pw / 2 - 12, py0 + ph - 8, 24, 2, '#5c5470');
    gripPhone(S, P, px0, py0, pw, ph, -1);
    // 오른손 젓가락: 6초에 한 번 면을 들어 올린다 (1.0 올림 → 1.9 들고 있음 → 3.3 내림)
    const cyc = t % 6;
    const ease = (u) => u * u * (3 - 2 * u);
    const lift = cyc < 1 ? 0 : cyc < 1.9 ? ease((cyc - 1) / 0.9) : cyc < 3.3 ? 1 : cyc < 4 ? 1 - ease((cyc - 3.3) / 0.7) : 0;
    const hold = cyc >= 1.9 && cyc < 3.3, trem = hold ? Math.round(Math.sin(t * 30) * 0.7) : 0;
    const hx = 160 + Math.round(lift * 4) + trem, hy = 300 + Math.round(lift * 26) + Math.round(Math.sin(t * 1.5) * 1);
    const tipx = cupX - 4 + Math.round(lift * 10) + trem, tipy = cupY + 6 + Math.round(lift * 64);
    sleeve(S, 216, 452, hx + 18, hy + 62, 23, HOOD);
    for (let k = 0; k < 4; k++) S.line(hx + 14 + k * 9, hy + 78 + k * 13, hx + 40 + k * 9, hy + 66 + k * 13, HOOD.crease);
    cuff(S, hx + 12, hy + 50, 22, HOOD);
    // 나무젓가락 둘: 손 아래로 조금 나가고, 끝은 컵 안(또는 들어 올린 면)
    S.line(hx + 14, hy + 30, tipx - 2, tipy, '#e8d8b0'); S.line(hx + 19, hy + 32, tipx + 3, tipy + 1, '#d8c498');
    S.line(hx + 15, hy + 31, tipx - 1, tipy + 1, '#c8b488');
    // 들어 올린 면: 젓가락 끝에서 컵 안으로 이어지는 노란 가닥 (입 쪽으로 당겨 올리니 컵에서 아래로 늘어난다)
    if (lift > 0.05) {
      const len = Math.max(1, tipy - (cupY + 4));
      for (let s = 0; s < 6; s++) {
        const ox = (s - 2.5) * 2, sway = Math.sin(t * 4 + s) * (hold ? 1.2 : 0.4), ex = cupX - 6 + s * 3 + Math.sin(s * 2.1) * 4;
        for (let k = 0; k <= len; k += 1) {
          const u = k / len, x = tipx + ox + (ex - tipx - ox) * u * u + Math.sin(u * 6 + s + t * 2) * (0.8 + u * 1.6) + sway * (1 - u), y = tipy - k;
          S.px(Math.round(x), Math.round(y), '#d8a84c'); S.px(Math.round(x) + 1, Math.round(y), k % 4 === 1 ? '#f8e6a0' : '#f0c868');
        }
      }
      if (hold) for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; S.A = 0.3 * (1 - u); S.disc(tipx + Math.sin(t + i) * 5, tipy - 10 - u * 10, 2 + u * 4, '#fff6e6'); }
      S.A = 1;
      // 국물 방울 하나가 떨어진다
      if (lift > 0.9 && (cyc % 0.8) < 0.3) S.px(tipx - 4, tipy - 24 + Math.round((cyc % 0.8) * 14), '#d8562e');
    }
    // 주먹 덩어리가 젓가락을 감싸고, 엄지가 위를 가로지른다
    mitt(S, P, [
      { s: [['e', hx, hy + 10, 17, 17, -0.28], ['c', hx + 5, hy + 13, hx + 11, hy + 23, 13, 9]] },
      { s: [['c', hx - 15, hy + 6, hx + 1, hy - 1, 6, 5], ['c', hx + 1, hy - 1, hx + 10, hy - 4, 5, 4]] },
    ], { sk: 4, hi: true });
    return { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  }

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.specialMarginCall = { w: W, h: H, draw: marginCall };
  // 비 안 오는 밤·겨울밤·겨울 비 밤의 반대매매 책상(원화 M1-1~M3-1, src/data/scenes.ts). 같은 책상이라 폰 자리도 같다. 결산 카드 사진(src/ui/shareCard.ts)이 이 이름을 찾는다
  root.PXScenes.specialMarginCallClear = { w: W, h: H, draw: marginCall };
  root.PXScenes.specialMarginCallWinter = { w: W, h: H, draw: marginCall };
  root.PXScenes.specialMarginCallSnow = { w: W, h: H, draw: marginCall };
  root.PXScenes.specialMarginCallRainWinter = { w: W, h: H, draw: marginCall };
})(typeof globalThis !== 'undefined' ? globalThis : this);
