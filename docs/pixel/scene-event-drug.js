// 이벤트 한 컷: 신약 임상 (물건 사건), 도트판. 179×120 도트.
// 수채화판(docs/watercolor/scene-event-drug.js)과 같은 사건, 같은 구도. 그림체를 견주어 보려고 그렸다 (2026-11-14).
// 읽혀야 하는 것: 장갑 낀 손이 "3상" 약병을 들어 올리고, 보안경을 쓴 연구원이 들여다본다. 가장 밝은 곳은 약병.
// 겹: 시험관 꽂이 → 약병과 손 → 연구원 → 모니터와 선반 → 약병에서 번지는 빛.
(function (root) {
  'use strict';
  const PX = root.PX, K = PX.kit;
  const { hash2 } = PX;
  const W = 179, H = 120, VX = 88;
  const INK = '#1e2a44';

  let base = null;
  function getBase() {
    if (base) return base;
    const B = base = new PX.Surface(W, H);
    B.lit.fill(1);
    // ── 실험실 벽: 약병에서 멀수록 짙어지는 청록 (계단으로) ──
    B.rect(0, 0, W, H, '#235274');
    [[118, '#28597a'], [102, '#2e6482'], [86, '#37728c'], [72, '#438298'], [58, '#5494a4'], [46, '#6aa8b0'], [36, '#86bcbc'], [27, '#a4d0c8'], [19, '#c2e4d6']].forEach(([r, c]) => B.ellipse(VX, 52, r, r * 0.92, c));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x * 3 + 1, y * 7 + 2) < 0.035) B.mul(x, y, 1, 1, 0.93);
    // 선반과 병
    B.rect(6, 30, 66, 2, '#1c4460'); B.hline(6, 30, 66, '#3a6a86');
    for (const [x, w, h, c] of [[10, 6, 13, '#2f6480'], [19, 5, 9, '#3a7890'], [27, 8, 15, '#2a5a78'], [39, 5, 11, '#3a7890'], [48, 7, 8, '#2f6480'], [58, 5, 14, '#2a5a78']]) {
      B.rect(x, 30 - h, w, h, c); B.vline(x, 30 - h, h, '#5a94a8'); B.rect(x + 1, 27 - h, w - 2, 3, c); B.hline(x + 1, 27 - h, w - 2, '#5a94a8'); B.rect(x + 1, 30 - Math.round(h * 0.5), w - 2, 2, '#c8dce0');
    }
    // 모니터 (그래프는 draw에서)
    B.rect(11, 46, 42, 29, '#1c2c50'); B.hline(11, 46, 42, '#3c5484'); B.vline(11, 46, 29, '#2c4070'); B.vline(52, 47, 28, '#101c38');
    B.rect(14, 49, 36, 23, '#0e1a36');
    for (let k = 1; k < 4; k++) B.hline(14, 49 + k * 6, 36, '#1c2e56');
    B.rect(28, 75, 8, 6, '#34466e'); B.rect(22, 81, 20, 2, '#4a5c84'); B.hline(22, 81, 20, '#6a7ca4');
    // 실험대
    B.rect(0, 102, W, 18, '#c4d4dc'); B.hline(0, 102, W, '#f0f6f8'); B.rect(0, 103, W, 2, '#dce8ee');
    for (let y = 105; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x * 5, y * 3) < 0.06) B.px(x, y, '#b4c6d0');
    B.mul(0, 100, W, 2, [0.8, 0.86, 0.92]);

    // ── 연구원 ──
    B.poly([[123, 120], [125, 99], [133, 87], [147, 81], [166, 81], [179, 86], [179, 120]], '#eef2f6');
    B.poly([[158, 82], [179, 86], [179, 120], [162, 120]], '#b4c8dc'); B.poly([[170, 86], [179, 88], [179, 120], [172, 120]], '#8aa4c4');
    B.line(125, 99, 133, 87, INK); B.line(133, 87, 147, 81, INK); B.line(124, 120, 125, 99, INK);
    B.line(150, 82, 155, 96, '#9ab0c8'); B.line(163, 82, 156, 96, '#9ab0c8');                       // 옷깃
    B.rect(148, 72, 15, 10, '#e0aa88'); B.rect(157, 72, 6, 10, '#c48a6c');
    B.ellipse(156, 50, 18, 25, '#f6d2b4'); B.ellipse(164, 52, 9, 22, '#e4b090'); B.ellipse(158, 46, 10, 14, '#f6d2b4');
    // 위생모
    B.ellipse(156, 27, 21, 14, '#8ac4dc'); B.rect(136, 27, 41, 10, '#8ac4dc'); B.ellipse(162, 28, 14, 12, '#6aa8c8'); B.rect(166, 28, 11, 9, '#5a98bc');
    B.ellipse(148, 21, 8, 4, '#b4e0ee'); B.hline(136, 36, 41, '#4a84a8'); B.hline(136, 37, 41, '#3a6a90');
    for (const x of [144, 153, 162, 170]) B.vline(x, 17 + Math.abs(x - 156) / 3, 18 - Math.abs(x - 156) / 3, '#6aa8c8');
    for (let a = 3.3; a < 6.1; a += 0.04) B.px(Math.round(156 + Math.cos(a) * 21), Math.round(27 + Math.sin(a) * 14), INK);
    B.vline(135, 27, 10, INK); B.vline(177, 27, 10, INK);
    // 마스크
    B.poly([[139, 55], [150, 52], [164, 53], [173, 57], [172, 66], [165, 74], [154, 76], [144, 70]], '#f6fafc');
    B.poly([[150, 66], [164, 68], [172, 62], [165, 74], [154, 76], [145, 70]], '#b4cce0');
    B.hline(142, 59, 29, '#c8d8e6'); B.hline(145, 64, 24, '#c8d8e6');
    B.line(139, 55, 150, 52, INK); B.line(150, 52, 164, 53, INK); B.line(164, 53, 173, 57, INK); B.line(139, 55, 144, 70, INK); B.line(144, 70, 154, 76, INK); B.line(154, 76, 165, 74, INK); B.line(165, 74, 172, 66, INK);
    B.line(173, 57, 177, 51, '#c8d8e6'); B.line(172, 66, 177, 62, '#c8d8e6');
    // 보안경: 약병의 청록빛이 비친다 (눈은 draw에서)
    B.A = 0.42; B.box(137, 37, 38, 14, '#c8fff0'); B.A = 1;
    B.frame(137, 37, 38, 14, INK); B.frame(136, 38, 40, 12, INK); B.px(137, 37, '#f6d2b4'); B.px(174, 37, '#8ac4dc');
    B.hline(140, 39, 8, '#ffffff'); B.px(140, 40, '#ffffff'); B.rect(175, 42, 4, 2, INK);

    // ── 약병에서 번지는 빛 ──
    for (const [r, a] of [[34, 0.14], [25, 0.16], [17, 0.2]]) { B.A = a; B.ellipse(VX, 52, r, r * 1.15, '#f0fff6'); }
    B.A = 1;

    // ── 병 뒤로 감은 손가락 ──
    const GL = '#5f8fe0', GH = '#8ab4f4', GD = '#34559e', GO = '#1e3470';
    for (const [y, x0] of [[54, 74], [61, 72], [68, 74]]) {
      B.box(x0, y, 92 - x0, 7, GL); B.hline(x0 + 1, y, 90 - x0, GH); B.hline(x0 + 1, y + 5, 90 - x0, GD); B.hline(x0 + 1, y + 6, 90 - x0, GD);
      B.hline(x0 + 1, y - 1, 12, GO); B.hline(x0 + 1, y + 7, 12, GO); B.vline(x0 - 1, y + 1, 5, GO); B.px(x0, y, GO); B.px(x0, y + 6, GO);
    }

    // ── 약병 ──
    B.box(79, 31, 19, 52, '#eefbf6'); B.rect(82, 24, 13, 8, '#eefbf6'); B.rect(80, 33, 17, 48, '#eefbf6');
    const LQ = ['#a4f4d0', '#7ae6bc', '#58d8ac', '#3fc8a4', '#30b89c', '#24a692', '#1a9488', '#168a84'];
    for (let y = 37; y < 82; y++) { const c = LQ[Math.min(LQ.length - 1, Math.floor((y - 37) / 45 * LQ.length + ((y & 1) ? 0.2 : -0.2) + 0.2))]; B.hline(y > 80 ? 81 : 80, y, y > 80 ? 15 : 17, c); }
    B.rect(92, 38, 5, 43, '#127a7a'); B.A = 0.5; B.rect(90, 38, 2, 43, '#127a7a'); B.A = 1;
    B.hline(80, 37, 17, '#e8fff4'); B.hline(80, 36, 17, '#c4f0de');
    B.rect(79, 42, 19, 16, '#fffdf4'); B.rect(94, 42, 4, 16, '#d4dce0'); B.rect(79, 42, 19, 3, '#e8604c'); B.hline(79, 58, 19, '#0f6a70');
    K.text(B, 80, 46, '3', '#22304c', 'b'); K.text(B, 86, 46, '상', '#22304c', 'b');
    B.vline(82, 32, 4, '#ffffff'); B.vline(82, 61, 4, '#d8fff0'); B.vline(82, 74, 6, '#d8fff0');
    // 윤곽
    B.vline(78, 33, 48, INK); B.vline(98, 33, 48, INK); B.hline(81, 83, 15, INK); B.px(79, 81, INK); B.px(79, 82, INK); B.px(80, 82, INK); B.px(97, 81, INK); B.px(97, 82, INK); B.px(96, 82, INK);
    B.px(79, 32, INK); B.px(80, 31, INK); B.px(81, 30, INK); B.px(97, 32, INK); B.px(96, 31, INK); B.px(95, 30, INK); B.vline(81, 24, 6, INK); B.vline(95, 24, 6, INK);
    // 마개
    B.rect(80, 17, 17, 8, '#c8ccd8'); B.rect(80, 17, 17, 3, '#f08a34'); B.hline(80, 17, 17, '#ffb866'); B.rect(92, 20, 5, 5, '#8a94b0');
    for (let x = 82; x < 96; x += 3) B.vline(x, 21, 3, '#9aa2b8');
    B.frame(79, 16, 19, 10, INK);

    // ── 병 앞의 엄지와 손등, 소매 ──
    const palm = [[96, 55], [103, 51], [112, 55], [117, 65], [118, 78], [111, 84], [101, 83], [96, 76]];
    B.poly(palm, GL); B.poly([[110, 57], [117, 65], [118, 78], [111, 84], [111, 70]], GD); B.hline(103, 52, 6, GH); B.line(98, 55, 103, 52, GH);
    for (let i = 0; i < palm.length; i++) { const a = palm[i], b = palm[(i + 1) % palm.length]; B.line(a[0], a[1], b[0], b[1], GO); }
    const thumb = [[101, 76], [93, 70], [86, 66], [83, 69], [87, 75], [96, 81], [103, 82]];
    B.poly(thumb, GH); B.poly([[87, 73], [96, 79], [103, 80], [103, 82], [96, 81], [87, 75]], GL);
    for (let i = 0; i < thumb.length - 1; i++) B.line(thumb[i][0], thumb[i][1], thumb[i + 1][0], thumb[i + 1][1], GO);
    B.px(86, 68, '#e8f2ff'); B.px(87, 69, '#e8f2ff'); B.px(88, 69, '#e8f2ff');
    const sleeve = [[109, 87], [119, 76], [132, 86], [132, 108], [123, 112]];
    B.poly(sleeve, '#eef2f6'); B.poly([[113, 90], [132, 99], [132, 108], [123, 112]], '#b4c8dc');
    for (let i = 0; i < sleeve.length; i++) { const a = sleeve[i], b = sleeve[(i + 1) % sleeve.length]; B.line(a[0], a[1], b[0], b[1], INK); }
    B.line(110, 86, 118, 77, GO); B.line(111, 87, 119, 78, GD);

    // ── 앞의 시험관 꽂이 ──
    [['#f48aa4', '#c85a7c'], ['#f6d060', '#c89a30'], ['#6aa6f0', '#3a6ac0'], ['#f6a058', '#c46a2c']].forEach(([c, d], i) => {
      const x = 10 + i * 12;
      B.rect(x, 79, 5, 28, '#eef8f8'); B.px(x, 107, '#c4d4dc'); B.rect(x + 1, 107, 3, 1, '#eef8f8');
      B.rect(x, 90 + i * 2, 5, 17 - i * 2, c); B.vline(x + 4, 90 + i * 2, 17 - i * 2, d); B.hline(x, 90 + i * 2, 5, '#ffffff'); B.rect(x + 1, 107, 3, 1, d);
      B.vline(x + 1, 81, 7, '#ffffff'); B.vline(x - 1, 79, 28, INK); B.vline(x + 5, 79, 28, INK); B.hline(x, 108, 5, INK); B.hline(x - 1, 78, 7, '#9ab0c0');
    });
    B.rect(5, 98, 56, 5, '#b88a5c'); B.hline(5, 98, 56, '#d8ac7c'); B.hline(5, 102, 56, '#8a5e38'); B.frame(4, 97, 58, 7, '#4a3024');
    B.rect(5, 111, 56, 4, '#96683f'); B.hline(5, 111, 56, '#b88a5c'); B.frame(4, 110, 58, 6, '#4a3024'); B.vline(6, 104, 6, '#4a3024'); B.vline(59, 104, 6, '#4a3024');
    return B;
  }

  function draw(S, t) {
    const B = getBase();
    S.col.set(B.col); S.lit.fill(1); S.L = 1; S.A = 1; S.unclip();
    // 모니터: 선이 오른쪽 위로 자라난다
    const u = (t % 7) / 7, n = Math.min(1, u * 1.4);
    const gy = (k) => Math.round(69 - k * 15 - Math.sin(k * 19) * 1.5 - (k > 0.6 ? (k - 0.6) * 9 : 0));
    let last = gy(0);
    for (let x = 0; x <= Math.round(n * 33); x++) {
      const y = gy(x / 33);
      S.vline(15 + x, Math.min(last, y), Math.abs(last - y) + 1, '#5af0b8'); S.A = 0.3; S.px(15 + x, Math.max(last, y) + 1, '#5af0b8'); S.A = 1;
      last = y;
    }
    if (Math.floor(t * 3) & 1) { S.px(15 + Math.round(n * 33), last, '#eafff6'); S.px(16 + Math.round(n * 33), last, '#eafff6'); }
    // 약 속에서 오르는 공기 방울 (손가락과 이름표 자리는 피한다)
    for (let k = 0; k < 6; k++) {
      const b = (t * (0.2 + k * 0.03) + k * 0.37) % 1, x = 81 + ((k * 5) % 11) + Math.round(Math.sin(b * 9 + k)), y = Math.round(80 - b * 42);
      if (y >= 41 && y <= 59) continue;
      S.px(x, y, '#f0fff8'); if (k % 3 === 0) S.px(x + 1, y, '#c4f0de');
    }
    // 약병의 반짝임
    for (const [x, y, ph] of [[72, 28, 0], [104, 40, 2.1], [70, 62, 4.2]]) {
      const s = Math.sin(t * 2.2 + ph);
      if (s < 0.2) continue;
      const r = s > 0.75 ? 3 : s > 0.45 ? 2 : 1;
      S.hline(x - r, y, r * 2 + 1, '#ffffff'); S.vline(x, y - r, r * 2 + 1, '#ffffff');
    }
    // 연구원의 눈: 약병을 본다. 가끔 깜빡인다
    const blink = (t % 4.3) > 4.12;
    for (const ex of [145, 162]) {
      S.hline(ex - 2, 40, 6, '#5a3a30');
      if (blink) S.hline(ex - 1, 45, 5, INK);
      else { S.rect(ex - 1, 43, 3, 4, INK); S.px(ex - 1, 43, '#9af0d0'); S.px(ex + 2, 44, '#fffaf2'); S.px(ex + 2, 45, '#fffaf2'); }
    }
    return OPT;
  }
  const OPT = { ambient: [1, 1, 1], lights: [], palette: null, dither: 0 };

  root.PXScenes = root.PXScenes || {};
  root.PXScenes.eventDrug = { w: W, h: H, draw };
})(typeof globalThis !== 'undefined' ? globalThis : this);
