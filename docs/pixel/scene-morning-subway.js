// 장면: 아침 출근길 지하철, 강을 건너는 중 (08시대). 195×422 도트. "풍부한 도트" 기준.
// 겹: 아침 하늘 → 강 건너 도시 → 강물 → 스쳐 가는 철교 → 창틀과 객실 → 앉은 사람들 → 선 주인공과 기둥 → 손잡이.
// 움직임: 흘러가는 도시와 철교, 강물 반짝임, 바닥의 햇빛에 스치는 철교 그림자, 흔들리는 손잡이, 조는 사람, 주인공.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash, hash2, rng } = PX;
  const { clamp, SH, SH2 } = K;
  const W = 195, H = 422;
  const WINS = [[6, 108, 84, 138], [105, 108, 84, 138]];   // 창 (x, y, w, h)
  const SEAT = 282, FLOOR = 300;   // 의자 윗면, 바닥

  // ───────── 창밖 ─────────
  const SKYK = [[0, '#4f93dc'], [0.5, '#9cc8ee'], [0.8, '#f4dcc0'], [1, '#fbeacb']];
  let sky = null, city = null;
  function outside(S, t) {
    S.col.set(sky || (sky = K.bandSky(W, H, SKYK, 14, 216, 1.5)));
    if (!city) { // 강 건너 도시 한 줄 (이어 붙여 흐르게 한다)
      const r = rng(77); city = [];
      for (let x = 0; x < 420;) { const w = 5 + (r() * 10 | 0); city.push([x, w, 8 + (Math.pow(r(), 1.5) * 34 | 0), r()]); x += w + (r() < 0.2 ? 3 : 0); }
    }
    // 해
    S.disc(150, 196, 9, '#fff6d8'); S.A = 0.35; S.disc(150, 196, 14, '#fff0c0'); S.A = 1;
    const off = (t * 5) % 420;
    for (const b of city) for (const rep of [0, 420]) {
      const x = Math.round(b[0] - off + rep);
      if (x > W || x + b[1] < 0) continue;
      const y = 216 - b[2];
      S.rect(x, y, b[1], b[2], b[3] < 0.3 ? '#8fa9de' : '#a3b9e6'); S.vline(x + b[1] - 1, y, b[2], '#c6d4f0'); S.hline(x, y, b[1], '#c6d4f0');
      if (b[3] > 0.8) S.vline(x + (b[1] >> 1), y - 5, 5, '#8fa9de');
    }
    // 강물
    S.rect(0, 216, W, 32, '#74a8de'); S.rect(0, 216, W, 2, '#bcd4f0'); S.rect(0, 227, W, 21, '#5f95d2');
    for (let i = 0; i < 46; i++) {
      const x = Math.floor((hash(i * 7) * 260 - t * (9 + hash(i) * 8)) % 260 + 260) % 260 - 30, y = 219 + Math.floor(hash(i * 3 + 1) * 26);
      const on = Math.sin(t * 3 + i) > -0.2;
      S.hline(x, y, 2 + (i % 3), Math.abs(x - 150) < 26 ? (on ? '#fff6d8' : '#f6dca8') : (on ? '#a8ccf0' : '#86b4e4'));
    }
    // 철교: 빠르게 스쳐 간다
    const bo = (t * 96) % 56;
    S.rect(0, 108, W, 4, '#3d5c98'); S.rect(0, 238, W, 8, '#34508a'); S.hline(0, 238, W, '#6f8cc4');
    for (let k = -1; k < 5; k++) {
      const x0 = Math.round(k * 56 - bo);
      S.rect(x0, 108, 4, 132, '#3d5c98'); S.vline(x0, 108, 132, '#6f8cc4');
      for (let d = 0; d < 126; d++) { const xx = Math.round(d * 52 / 126); S.rect(x0 + 4 + xx, 112 + d, 2, 1, '#46669f'); S.rect(x0 + 56 - xx, 112 + d, 2, 1, '#3d5c98'); }
    }
  }
  function beamShade(t, x) { const u = ((x + t * 96) % 56 + 56) % 56; return u < 7; }

  // ───────── 객실 (한 번 그려 둔다) ─────────
  const PEOPLE = [ // x, 머리색, 옷색, 옷 그늘, 하는 일
    [22, '#2a2233', '#5a6ea8', '#44568a', 'phone'], [48, '#6a4a3a', '#e8d8c0', '#c4b29c', 'ear'], [74, '#1f1a2c', '#4a4e62', '#363a4e', 'doze'],
    [152, '#c9cbd4', '#7a5a4a', '#5e4438', 'paper'], [178, '#2a2233', '#c8607c', '#a04862', 'phone'],
  ];
  function person(S, p, nod) { // 앉은 사람 (머리 꼭대기에서 바닥까지 52칸)
    const x = p[0], top = SEAT - 34 + (nod || 0);
    S.rect(x - 6, SEAT + 2, 5, FLOOR - SEAT - 3, '#34385a'); S.rect(x + 1, SEAT + 2, 5, FLOOR - SEAT - 3, '#3c4066');
    S.rect(x - 7, FLOOR - 3, 7, 3, '#1c1a34'); S.rect(x + 1, FLOOR - 3, 7, 3, '#1c1a34');
    S.rect(x - 7, SEAT - 3, 14, 7, '#3c4066'); S.hline(x - 7, SEAT - 3, 14, '#50547e');
    S.poly([[x - 7, SEAT - 2], [x - 8, SEAT - 19], [x - 4, SEAT - 23], [x + 4, SEAT - 23], [x + 8, SEAT - 19], [x + 7, SEAT - 2]], p[2]);
    S.poly([[x - 7, SEAT - 2], [x - 8, SEAT - 19], [x - 4, SEAT - 23], [x - 3, SEAT - 2]], p[3]);
    S.line(x + 4, SEAT - 23, x + 8, SEAT - 19, '#ffffff');
    S.rect(x - 1, top + 10, 3, 3, '#e0a078');
    S.ellipse(x, top + 6, 5, 6, '#f0c098'); S.ellipse(x, top + 3, 5.4, 4, p[1]); S.rect(x - 5, top + 3, 2, 4, p[1]);
    if (p[4] === 'doze') { S.hline(x - 3, top + 7, 2, '#2a2040'); S.hline(x + 1, top + 7, 2, '#2a2040'); }
    else { S.px(x - 2, top + 7, '#2a2040'); S.px(x + 2, top + 7, '#2a2040'); }
    if (p[4] === 'ear') { S.px(x - 5, top + 7, '#f2f2ec'); S.px(x + 5, top + 7, '#f2f2ec'); S.vline(x - 5, top + 8, 9, '#f2f2ec'); }
    if (p[4] === 'phone') { S.rect(x - 2, SEAT - 12, 4, 7, '#1c1a34'); S.rect(x - 1, SEAT - 11, 2, 5, '#9cd0f4'); S.rect(x - 4, SEAT - 8, 2, 3, '#f0c098'); S.rect(x + 2, SEAT - 8, 2, 3, '#f0c098'); }
    if (p[4] === 'paper') { S.rect(x - 8, SEAT - 16, 16, 12, '#f4f0e4'); S.vline(x, SEAT - 16, 12, '#c8c2b4'); for (let k = 0; k < 3; k++) { S.hline(x - 6, SEAT - 12 + k * 3, 4, '#8a8698'); S.hline(x + 2, SEAT - 12 + k * 3, 4, '#8a8698'); } S.rect(x - 6, SEAT - 15, 4, 2, '#d8454c'); }
    if (p[4] === 'doze') { S.rect(x - 5, SEAT - 10, 10, 8, '#6a5a48'); S.hline(x - 5, SEAT - 10, 10, '#8a7860'); }
  }
  let cabin = null;
  function getCabin() {
    if (cabin) return cabin;
    const B = cabin = K.layer(W, H);
    B.L = 1;
    // 벽과 천장
    B.rect(0, 0, W, FLOOR, '#dfe4e8');
    B.rect(0, 0, W, 56, '#eef1f2'); B.hline(0, 56, W, '#b4bac6');
    for (let x = 12; x < W; x += 60) { B.rect(x, 46, 40, 5, '#fffdf0'); B.hline(x, 51, 40, '#c9ced6'); }
    for (let x = 0; x < W; x += 30) B.vline(x, 0, 44, '#e2e6e8');         // 형광등
    // 광고판
    const ads = [['커피', '#6a4030', '#f6e8c8'], ['은행', '#2a60c8', '#f2f6ff'], ['학원', '#d8454c', '#fff6e0'], ['약국', '#2f8a5c', '#f2fff6'], ['서점', '#e8a030', '#3a2a20']];
    ads.forEach((a, i) => { const x = 3 + i * 39; B.rect(x, 62, 36, 22, a[1]); B.frame(x, 62, 36, 22, '#8e94a6'); K.text(B, x + 7, 67, a[0], a[2], 'b'); B.hline(x + 6, 79, 24, a[2]); });
    B.mul(0, 84, W, 2, SH2);
    // 선반
    B.rect(0, 90, W, 3, '#c0c6d0'); B.hline(0, 90, W, '#f4f6f8'); for (let x = 4; x < W; x += 6) B.vline(x, 93, 5, '#a8aebc'); B.hline(0, 98, W, '#9aa0b0');
    // 창 구멍과 창틀
    for (const [x, y, w, h] of WINS) {
      B.rect(x - 3, y - 3, w + 6, h + 6, '#b6bcc8'); B.frame(x - 3, y - 3, w + 6, h + 6, '#8e94a6'); B.hline(x - 2, y - 2, w + 4, '#e8ecf0');
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { const i = yy * W + xx; B.lit[i] = 0; B.col[i * 3] = B.col[i * 3 + 1] = B.col[i * 3 + 2] = 0; }
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { const k = (xx + yy * 0.8) % 67; if (k < 3) { B.A = 0.2; B.px(xx, yy, '#ffffff'); } }
      B.A = 1;
      B.rect(x, y + 40, w, 2, '#b6bcc8');
    }
    B.rect(94, 130, 7, 10, '#f4f0e4'); B.frame(94, 130, 7, 10, '#8e94a6'); B.px(97, 134, '#d8454c');     // 비상 안내
    // 긴 의자: 등받이와 앉는 면
    B.rect(0, SEAT - 26, W, 24, '#3aa08c'); B.hline(0, SEAT - 26, W, '#6cc8b0'); B.hline(0, SEAT - 3, W, '#247a6c');
    B.rect(0, SEAT - 2, W, 8, '#2f8f7e'); B.hline(0, SEAT - 2, W, '#52b49e'); B.rect(0, SEAT + 4, W, 2, '#1f6a5e');
    for (let x = 9; x < W; x += 26) B.vline(x, SEAT - 25, 30, '#2a8674');
    for (let y = SEAT - 25; y < SEAT + 4; y++) for (let x = 0; x < W; x++) if (hash2(x * 3, y * 5) < 0.06) B.px(x, y, '#35987f');
    B.rect(0, SEAT + 6, W, FLOOR - SEAT - 6, '#aab0bc'); B.hline(0, SEAT + 6, W, '#7e8498');
    for (let x = 6; x < W; x += 9) B.vline(x, SEAT + 8, FLOOR - SEAT - 9, '#9aa0ae');
    B.mul(0, SEAT + 6, W, 3, SH);
    for (const p of PEOPLE) if (p[4] !== 'doze') person(B, p);
    // 빈자리의 쇼핑백
    B.rect(112, SEAT - 15, 12, 14, '#f0e4cc'); B.frame(112, SEAT - 15, 12, 14, '#b8a888'); B.line(115, SEAT - 15, 116, SEAT - 20, '#8a7a60'); B.line(121, SEAT - 15, 120, SEAT - 20, '#8a7a60'); B.rect(115, SEAT - 10, 6, 3, '#d8454c');
    // 바닥
    B.rect(0, FLOOR, W, H - FLOOR, '#8d94a6');
    for (let y = FLOOR; y < H; y++) for (let x = 0; x < W; x++) { const hv = hash2(x * 7 + 1, y * 3 + 4); if (hv < 0.08) B.px(x, y, '#838a9c'); else if (hv > 0.95) B.px(x, y, '#9ba2b2'); }
    B.hline(0, FLOOR, W, '#6a7088'); for (let x = 20; x < W; x += 44) B.vline(x, FLOOR + 1, H - FLOOR, '#7e8498');
    B.mul(0, FLOOR, W, 6, SH);
    // 손잡이가 달린 봉
    B.rect(0, 100, W, 3, '#c9cdd6'); B.hline(0, 100, W, '#f4f6f8'); B.hline(0, 102, W, '#8e94a6');
    return B;
  }

  function strap(S, x, t, big) {
    const sw = Math.sin(t * 2.1 + x * 0.3) * (big ? 4 : 2), y0 = big ? 0 : 103, len = big ? 132 : 24, r = big ? 11 : 5;
    for (let k = 0; k < len; k++) { const xx = Math.round(x + sw * (k / len)); S.rect(xx - 1, y0 + k, big ? 4 : 2, 1, k % 6 < 3 ? '#e8e4d8' : '#cfcabc'); }
    const cx = Math.round(x + sw) + (big ? 1 : 0), cy = y0 + len + r - 2;
    for (let a = 0; a < 72; a++) { const q = a / 72 * 6.283, px = Math.round(cx + Math.cos(q) * r), py = Math.round(cy + Math.sin(q) * r); S.rect(px, py, big ? 3 : 1, big ? 3 : 1, Math.sin(q) < -0.2 ? '#fbf8ee' : '#d8d2c0'); }
  }

  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };
  function draw(S, t) {
    S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    outside(S, t);
    K.over(S, getCabin());
    // 조는 사람: 고개가 천천히 떨어졌다가 화들짝 든다
    const d = (t % 7), nod = d < 5 ? Math.round(d * 1.1) : d < 5.2 ? 0 : 0;
    person(S, PEOPLE[2], nod);
    if (d > 5 && d < 5.5) { S.px(82, SEAT - 34, '#1c1a34'); S.px(84, SEAT - 37, '#1c1a34'); }
    // 바닥에 떨어진 창 모양 햇빛, 그 위를 스치는 철교 그림자
    for (const [wx, , ww] of WINS) for (let y = FLOOR + 10; y < FLOOR + 56; y++) for (let k = 0; k < ww - 16; k++) {
      const x = wx + k - Math.round((y - FLOOR) * 0.7) + 10;
      if (x < 0 || x >= W || beamShade(t, x + (y - FLOOR))) continue;
      const j = (y * W + x) * 3; S.col[j] = Math.min(255, S.col[j] * 1.34 + 14); S.col[j + 1] = Math.min(255, S.col[j + 1] * 1.26 + 8); S.col[j + 2] *= 1.08;
    }
    // 기둥
    S.rect(166, 56, 4, FLOOR + 18 - 56, '#c9cdd6'); S.vline(166, 56, FLOOR + 18 - 56, '#f4f6f8'); S.vline(169, 56, FLOOR + 18 - 56, '#8e94a6'); S.rect(164, FLOOR + 17, 8, 3, '#70768a');
    // 주인공 (서서 폰을 본다. 전철이 흔들릴 때 한 칸씩 흔들린다)
    const sway = Math.round(Math.sin(t * 2.1) * 0.8), hx = 96 + sway, hy = FLOOR + 10 - 69;
    for (let yy = -2; yy <= 2; yy++) for (let xx = -14; xx <= 14; xx++) { if (xx * xx / 196 + yy * yy / 4 > 1) continue; const j = ((hy + 69 + yy) * W + hx + 14 + xx) * 3; S.col[j] *= SH[0]; S.col[j + 1] *= SH[1]; S.col[j + 2] *= SH[2]; }
    S.sprite(hx, hy + 15, K.HERO.slice(15), K.HEROMAP);
    S.sprite(hx, hy + (Math.sin(t * 1.4) > 0.3 ? 1 : 0), K.HERO.slice(0, 15), K.HEROMAP);
    if ((t % 4.2) < 0.15) S.px(hx + 21, hy + 8, '#d89a78');
    if (Math.floor(t * 1.2) % 3 === 0) S.px(hx + 21, hy + 24, '#f4c49c');
    // 손잡이: 뒤쪽은 작게, 맨 앞 하나는 크게
    for (const x of [18, 44, 86, 112, 150, 184]) strap(S, x, t, false);
    strap(S, 62, t + 1, true);
    return OPT;
  }
  root.PXScenes = root.PXScenes || {};
  root.PXScenes.morningSubway = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
