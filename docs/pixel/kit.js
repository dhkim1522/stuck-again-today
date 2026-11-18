// 풍부한 도트 장면을 위한 공용 부품. engine.js 위에 얹는다 (PX.kit).
// 기준 장면: scene-day-alley.js. 규칙: ART_RULES.md "풍부한 도트".
// 원칙: 색은 직접 고르고(팔레트로 맞추지 않음), 점무늬를 쓰지 않으며, 그늘은 한 가지 색조(SH)를 곱해 만든다.
(function (root) {
  'use strict';
  const PX = root.PX;
  const { hash2, rng, vnoise } = PX;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  const SH = [0.58, 0.62, 0.9];    // 햇빛 그늘: 어둡게 하면서 파랗게
  const SH2 = [0.8, 0.82, 0.96];   // 옅은 그늘 (처마 밑, 맞닿는 곳)

  // ───────── 하늘: 잔잔한 띠 ─────────
  // keys = [[0..1, 색], ...]. 띠의 경계는 한 줄만 엇갈려 찍는다. 결과는 S.col에 그대로 덮어쓸 수 있는 배열.
  function bandSky(w, h, keys, bands, bot, gamma) {
    const T = new PX.Surface(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = Math.pow(Math.min(1, y / bot), gamma || 0.95) * bands + ((x + y) & 1 ? 0.04 : -0.04);
      const p = Math.min(1, Math.floor(f) / (bands - 1));
      let k = 0;
      while (k < keys.length - 2 && p > keys[k + 1][0]) k++;
      const a = keys[k], b = keys[k + 1], u = clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
      const ca = PX.rgb(a[1]), cb = PX.rgb(b[1]);
      T.px(x, y, [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, ca[2] + (cb[2] - ca[2]) * u]);
    }
    return new Float32Array(T.col);
  }

  // ───────── 구름 ─────────
  // 동그란 덩이를 위에서 아래로 겹쳐 쌓는다. 덩이마다 위는 밝고 아래는 어둡게 칠해 몽글몽글해진다.
  // 결과의 칸 값은 0(가장 밝음)..5(가장 어두움). 색은 blitCloud에 넘기는 6색으로 정한다.
  const CLOUD_DAY = ['#ffffff', '#ebf2fb', '#d0e0f5', '#b3caed', '#99b5e3', '#86a4d9'];
  function makeCloud(seed, w, h, n, o) {
    o = o || {};
    const r = rng(seed), pad = 6;
    const gw = Math.ceil(w + pad * 2), gh = Math.ceil(h + pad * 2);
    const g = new Int8Array(gw * gh).fill(-1);
    const ox = gw / 2, oy = gh - pad;
    const puffs = [];
    for (let i = 0; i < n; i++) {
      const u = Math.pow(r(), o.tall || 1.25);
      const rad = Math.max(2.2, w * (o.puff || 0.15) * (1 - u * 0.5) * (0.6 + r() * 0.75));
      const half = Math.max(0, w * 0.5 * (1 - Math.pow(u, 0.8) * 0.8) - rad * 0.7);
      puffs.push({ x: ox + (o.skew || 0) * u * w + (r() * 2 - 1) * half, y: oy - rad * 0.35 - u * Math.max(0, h - rad * 1.3), r: rad, k: r() });
    }
    puffs.sort((a, b) => (a.y + a.k * 7) - (b.y + b.k * 7));
    for (const p of puffs) {
      const x0 = Math.max(0, Math.floor(p.x - p.r - 3)), x1 = Math.min(gw - 1, Math.ceil(p.x + p.r + 3));
      const y0 = Math.max(0, Math.floor(p.y - p.r - 3)), y1 = Math.min(oy, Math.ceil(p.y + p.r + 3));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - p.x, dy = y - p.y;
        const rr = p.r * (1 + (vnoise(x / 2.4, y / 2.4, seed) - 0.5) * 0.55);
        if (dx * dx + dy * dy > rr * rr) continue;
        const nrm = (-dx * 0.5 - dy * 0.86) / p.r + (vnoise(x / 3.1, y / 3.1, seed + 5) - 0.5) * 0.5;
        g[y * gw + x] = nrm > 0.46 ? 0 : nrm > 0.1 ? 1 : nrm > -0.3 ? 2 : 3;
      }
    }
    // 꼭대기에서 멀수록(두꺼울수록), 밑변에 가까울수록 한 단계씩 어둡게. 위 가장자리는 가장 밝게.
    for (let x = 0; x < gw; x++) {
      let depth = 0;
      for (let y = 0; y < gh; y++) {
        const i = y * gw + x;
        if (g[i] < 0) { depth = Math.max(0, depth - 3); continue; }
        depth++;
        let tn = g[i];
        if (depth <= 1) tn = 0;
        else {
          if (depth > h * 0.16 + 4) tn++;
          const low = (y - (oy - h)) / h;
          if (low > 0.74) tn++;
          if (low > 0.92) tn++;
        }
        g[i] = Math.min(5, tn);
      }
    }
    return { g, gw, gh, ox, oy };
  }
  function blitCloud(S, c, bx, by, ramp) { // (bx, by) = 구름 밑변 가운데
    ramp = ramp || CLOUD_DAY;
    const x0 = Math.round(bx - c.ox), y0 = Math.round(by - c.oy);
    for (let y = 0; y < c.gh; y++) for (let x = 0; x < c.gw; x++) {
      const tn = c.g[y * c.gw + x];
      if (tn >= 0) S.px(x0 + x, y0 + y, ramp[tn]);
    }
  }

  // ───────── 나뭇잎 덩이 ─────────
  // ramp는 어두운 색부터 밝은 색 순서. 어두운 쪽은 파랑·청록으로, 밝은 쪽은 노랑으로 기운다.
  const LEAF = ['#0f1f2a', '#152d32', '#1c3f38', '#28553e', '#3a6e44', '#56894a', '#7ea556', '#aac46a'];
  const LEAF_FAR = ['#1d4450', '#275a56', '#35745c', '#4f9262', '#76b06e', '#a0cc7e'];
  function drawPuff(S, p, ramp, ox) {
    const x0 = Math.floor(p.x - p.r - 1), x1 = Math.ceil(p.x + p.r + 1);
    const y0 = Math.floor(p.y - p.r - 1), y1 = Math.ceil(p.y + p.r + 1);
    const base = 1 + Math.floor(p.l * (ramp.length - 2.01));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - p.x, dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy) / p.r;
      if (d > 1 || (d > 0.72 && hash2(x * 3 + 1, y * 7 + (p.s | 0)) < 0.38)) continue;
      const nrm = (-dx * 0.55 - dy * 0.83) / p.r;
      const idx = base + (nrm > 0.3 ? 1 : nrm < -0.25 ? -1 : 0);
      S.px(x + (ox || 0), y, ramp[clamp(idx, 0, ramp.length - 1)]);
    }
  }
  // blobs = [[cx, cy, R, 세로비?], ...] 안에 작은 덩이를 뿌린다. light(x, y, 가장자리까지 0..1) = 밝기 0..1
  function makePuffs(seed, blobs, dens, rMin, rMax, light) {
    const r = rng(seed), out = [];
    for (const b of blobs) {
      const n = Math.round(b[2] * b[2] * dens);
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, q = Math.sqrt(r()) * b[2];
        const x = b[0] + Math.cos(a) * q, y = b[1] + Math.sin(a) * q * (b[3] || 1);
        if (vnoise(x / 8, y / 8, seed + 3) < 0.2 && q > b[2] * 0.45) continue; // 하늘이 비치는 구멍
        out.push({ x, y, r: rMin + r() * (rMax - rMin), l: clamp(light(x, y, q / b[2]) + (r() - 0.5) * 0.22, 0, 1), s: r() * 99, ph: r() * 6.283 });
      }
    }
    out.sort((a, b) => a.l - b.l); // 어두운 것부터. 밝은 잎이 앞에 온다.
    return out;
  }
  // 작은 풀·화분의 잎 뭉치
  function tuft(S, seed, cx, cy, rx, ry, ramp, n) {
    const r = rng(seed);
    const ps = [];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, q = Math.sqrt(r());
      const y = cy + Math.sin(a) * q * ry;
      ps.push({ x: cx + Math.cos(a) * q * rx, y, r: 1.6 + r() * 1.8, l: clamp(0.75 - (y - cy + ry) / (ry * 2.2) + (r() - 0.5) * 0.4, 0, 1), s: r() * 99 });
    }
    ps.sort((a, b) => a.l - b.l);
    for (const p of ps) drawPuff(S, p, ramp);
  }

  // ───────── 그늘 ─────────
  // 나뭇잎 얼룩: 0..1. 값이 큰 곳이 그늘 덩어리.
  function dapple(x, y) { return vnoise(x / 7, y / 5.5, 21) * 0.7 + vnoise(x / 2.6, y / 2.3, 22) * 0.3; }
  // mask(칸마다 0/1)에 tint를 곱한다. 외톨이 칸은 지우고 외톨이 구멍은 메워 손으로 찍은 듯한 덩어리로 만든다.
  function shade(S, mask, tint) {
    const w = S.w, h = S.h, c = S.col;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, n = mask[i - 1] + mask[i + 1] + mask[i - w] + mask[i + w];
      if (!(mask[i] ? n >= 2 : n >= 3)) continue;
      const j = i * 3;
      c[j] *= tint[0]; c[j + 1] *= tint[1]; c[j + 2] *= tint[2];
    }
  }

  // ───────── 표면과 선 ─────────
  function glassShine(S, x, y, w, h, a, c1, c2) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const k = ((xx - x) + (yy - y) * 0.8 + 400) % 21;
      if (k < 4) { S.A = a; S.px(xx, yy, c1 || '#9cc0ea'); }
      else if (k >= 6 && k < 8) { S.A = a * 0.8; S.px(xx, yy, c2 || '#d2e4f6'); }
    }
    S.A = 1;
  }
  const BRICK = { tones: ['#b85c40', '#c66e4a', '#a9503c', '#d27e54'], mortar: '#8a4640' };
  function brick(S, x, y, w, h, o) {
    o = o || BRICK;
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const row = Math.floor(yy / 3), ox = (row & 1) ? 3 : 0;
      if (yy % 3 === 2 || (xx + ox) % 6 === 5) { S.px(xx, yy, o.mortar); continue; }
      const hv = hash2(Math.floor((xx + ox) / 6) * 7 + 3, row * 13 + 1);
      S.px(xx, yy, o.tones[hv < 0.5 ? 0 : hv < 0.75 ? 1 : hv < 0.9 ? 2 : 3]);
    }
  }
  // 늘어진 줄. sag = 가운데가 처지는 칸 수
  function wire(S, x0, y0, x1, y1, sag, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      S.px(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)), c);
    }
  }
  function wireY(x0, y0, x1, y1, sag, x) { const u = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * u + sag * 4 * u * (1 - u); }

  // ───────── 간판 글자 ─────────
  // 실제 도트 글꼴(Galmuri)에서 뽑아 둔 칸 그림(glyphs.js)으로 쓴다. font: 'b' 굵은 10칸 높이, 's' 가는 9칸 높이.
  // 없는 글자는 glyphs.cjs의 TEXT에 더하고 다시 만든다. 가짜 글자 모양은 쓰지 않는다.
  function text(S, x, y, str, c, font, o) {
    const G = root.PXGlyphs[font || 'b'], gap = (o && o.gap != null) ? o.gap : 1, vert = o && o.vertical;
    for (const ch of String(str)) {
      if (ch === ' ') { if (vert) y += 4; else x += 4; continue; }
      const g = G[ch];
      if (!g) throw new Error('glyphs.js에 없는 글자: ' + ch);
      const w = g[0].length;
      for (let r = 0; r < g.length; r++) for (let i = 0; i < w; i++) if (g[r][i] === '#') S.px(x + i, y + r, c);
      if (vert) y += g.length + gap; else x += w + gap;
    }
    return vert ? y : x;
  }
  function textW(str, font, gap) {
    const G = root.PXGlyphs[font || 'b'];
    let w = 0;
    for (const ch of String(str)) w += (ch === ' ' ? 4 : G[ch][0].length + (gap == null ? 1 : gap));
    return w - (gap == null ? 1 : gap);
  }

  // ───────── 한 번 그려 두는 앞 장면 ─────────
  // 움직이지 않는 부분은 layer()에 한 번만 그리고 매 장 over()로 얹는다. lit을 덮인 정도(알파)로 쓴다.
  // (조명을 쓰지 않는 낮 장면용. 조명을 쓰는 장면은 전체를 덮는 그림을 통째로 복사한다.)
  function layer(w, h) {
    const B = new PX.Surface(w, h);
    B.col.fill(0); B.lit.fill(0);
    return B;
  }
  function over(S, B) {
    const bc = B.col, bl = B.lit, sc = S.col;
    for (let i = 0, n = S.w * S.h; i < n; i++) {
      const a = bl[i];
      if (a <= 0) continue;
      const j = i * 3;
      if (a >= 1) { sc[j] = bc[j]; sc[j + 1] = bc[j + 1]; sc[j + 2] = bc[j + 2]; }
      else { const b = 1 - a; sc[j] = sc[j] * b + bc[j]; sc[j + 1] = sc[j + 1] * b + bc[j + 1]; sc[j + 2] = sc[j + 2] * b + bc[j + 2]; }
    }
  }

  // ───────── 주인공 (옆모습, 오른쪽을 봄. 26×69칸) ─────────
  // 빛바랜 주황 겉옷, 빨간 헤드폰, 더벅머리와 뿔테 안경, 회색 가방. 0~14줄이 머리.
  // 오른손(21~27줄)에 폰 P·p, 왼손(33~38줄)에 커피 c·C·v. 다른 것을 들릴 때는 그 글자의 색을 지운 사본을 쓴다.
  const HERO = [
    '..........k..rr..k........',
    '........kkkkkrrkkk.kk.....',
    '.......kkkkKKrrkkkkkkk....',
    '........kkKKkrrkkkkkkkk...',
    '......kkkkKkkrrkkkkkkkkk..',
    '........kkkkkrrkkkkkkks...',
    '.......kkkkrrrrrrkkkkss...',
    '........kkkrRRRrdksksss...',
    '........kkkrRRrrdfffffff..',
    '........kkkrRrrrdsfLsfSs..',
    '.........kkrrrrddsfSsfss..',
    '.........kkkddddssffffS...',
    '..........kkSssssssSSs....',
    '............SSsssSeSs.....',
    '.............SSSSsss......',
    '.........qoooOSSs.........',
    '........qooooOOOoo........',
    '.....gGqooooooooOOo.......',
    '....gGGqoooooooooOOo......',
    '...gGGGqooooooooooOo......',
    '...gGGgqoooooqoooooo......',
    '..gGGGgqoooooqooooOo...Pp.',
    '..gGGggqoooooqoooooOo..Pp.',
    '..gGGggqqqqqqqooooooO.Pp..',
    '..gGgggqoooooqooooooOOPp..',
    '..gGgggqoooooqooooooOsPp..',
    '..gggggqoooooqqooooOOssp..',
    '..gggbgqooooooqqoOOOosS...',
    '..ggbbgqoooooooqqqOOo.....',
    '..ggbbgqqqqqqqqqqqqoo.....',
    '..gbbbgqoooooooooqqq......',
    '..gbbbgqooooooooooq.......',
    '...bbbgqoooooooooooo......',
    '...bbbbqoooooooooooovvvv..',
    '....bbbqoooooooooooocccc..',
    '.....bbqqqqqqqqqqqqsCCCC..',
    '.......qooooooooooosCCCC..',
    '.......qoooooooooooScccc..',
    '.......qooooooooooooccc...',
    '.......qoooooooooooo......',
    '.......Qqoooooooooqq......',
    '........QQqqqqqqqqQ.......',
    '.........nnnnnnnnnn.......',
    '.........nnnnnnNnnn.......',
    '.........nnnnmnNnnn.......',
    '.........nnnnmnNnnn.......',
    '.........nnnnmnNnnn.......',
    '.........nnnnmnNnnnn......',
    '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......',
    '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......',
    '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......',
    '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......', '.........nnnnm.nNnnn......',
    '.........mnnnm.mNnnn......',
    '.........mmmmm.mmmmm......',
    '.........wwwww.wwwww......',
    '.........wwwwwwWwwwwww....',
    '.........WWWWWWxWWWWWWW...',
  ];
  const HEROMAP = {
    x: '#1c1a34', k: '#221e36', K: '#48426c', r: '#d83a40', R: '#f47868', d: '#8f1f30',
    s: '#e4b189', S: '#a87566', e: '#2a2040', f: '#1a1923', L: '#7796a6',
    o: '#ce753a', O: '#e49458', q: '#a2522c', Q: '#713721',
    n: '#2f3a66', N: '#4a5a8c', m: '#1f2748', w: '#fbf7ea', W: '#bdbac8',
    g: '#5b6a8e', G: '#8494b8', b: '#3d4868',
    p: '#262444', P: '#a8dcf8', c: '#fbf7ea', C: '#b47c48', v: '#3a2630',
  };
  // 겨울 옷 (2026-11-14): 무릎까지 오는 흰 롱패딩과 초록 목도리 u·U. 주인공을 알아보는 표시는 빨간 헤드폰 하나다.
  // 여름 옷본(HERO)에서 겉옷 자락을 늘이고 목도리를 두른다. 손에 든 것(P·p, c·C·v)의 자리는 그대로.
  const HERO_WINTER = HERO.map((row, i) => {
    const put = (r, x, s) => r.slice(0, x) + s + r.slice(x + s.length);
    if (i === 13) return put(row, 9, 'uuuU');
    if (i === 14) return put(row, 8, 'uuuuUUUUuuu');
    if (i === 15) return put(row, 8, 'uuuUUUUuuuu');
    if (i >= 16 && i <= 22) return put(row, 13, 'uUu');
    if (i === 23) return put(row, 13, 'uqu');
    if (i === 40) return '.......qoooooooooooo......';
    if (i === 41 || i === 47 || i === 53) return '.......qqqqqqqqqqqqq......';
    if (i >= 42 && i <= 54) return '.......qooooooooooOo......';
    if (i === 55) return '.......QQqqqqqqqqqqQ......';
    return row;
  });
  const HEROMAP_WINTER = Object.assign({}, HEROMAP, { o: '#e6e2da', O: '#fbf9f2', q: '#b4b0c2', Q: '#8a879e', u: '#2f7a5c', U: '#58a880' });
  // 여름 옷 (2026-11-16, 맑은 여름 6~8월): 후드 없는 주황 반팔 티. 목이 드러나고, 폰을 든 오른팔과 커피를 든 왼팔은 팔꿈치 아래가 맨팔(살색 s·S, 윤곽 T).
  // 소매 끝은 23번째 줄의 q 선. 손에 든 것(P·p, c·C·v)의 자리는 그대로라 장면마다 지우는 글자도 같다.
  const HERO_SUMMER = HERO.map((row, i) => {
    const put = (r, x, s) => r.slice(0, x) + s + r.slice(x + s.length);
    if (i === 15) return '.............SSSs.........';
    if (i === 16) return '........qooooOSSsoo.......';
    if (i === 23) return put(row, 14, 'qqqqqqq');
    if (i === 24 || i === 25) return put(row, 13, 'TssssssSs');
    if (i === 26) return put(row, 13, 'TTssssSSss');
    if (i === 27) return put(row, 14, 'TTssssSsS');
    if (i === 28) return put(row, 15, 'TTTssS');
    if (i === 29) return put(row, 14, 'TTTTT');
    if (i === 35) return put(row, 14, 'TTTTT');
    if (i === 36) return put(row, 14, 'Tsssss');
    if (i === 37) return put(row, 14, 'TssssS');
    if (i === 38) return put(row, 14, 'TssssT');
    return row;
  });
  const HEROMAP_SUMMER = Object.assign({}, HEROMAP, { T: '#b9785c' });

  // 색 지도를 한꺼번에 물들인다 (밤 장면의 인물 등). drop = 지울 글자들
  function tintMap(map, tint, drop) {
    const out = {};
    for (const k of Object.keys(map)) {
      if (drop && drop.includes(k)) continue;
      const c = PX.rgb(map[k]);
      out[k] = [c[0] * tint[0], c[1] * tint[1], c[2] * tint[2]];
    }
    return out;
  }

  // ───────── 1인칭 컷의 손과 소매 (2026-11-15: scene-special.js의 것을 새 1인칭 컷이 같이 쓰게 공용으로 옮김. 기존 장면 파일은 제 것을 그대로 쓴다) ─────────
  // 살색 묶음 {b 바탕, hi 빛, dk 그늘, ln 윤곽, nail 손톱}: 그 자리의 빛에 맞춰 고른다
  const SKIN_WARM = { b: '#d9ad95', hi: '#e6bda5', dk: '#be8c7d', ln: '#946969', nail: '#ebc7b1' };     // 낮, 형광등
  const SKIN_NIGHT = { b: '#c39b83', hi: '#d5ac92', dk: '#a67c6d', ln: '#7f5b5c', nail: '#dfbda5' };    // 밤거리
  const SKIN_BLUE = { b: '#a798aa', hi: '#bbaabc', dk: '#8b7a94', ln: '#655873', nail: '#cbbdd2' };     // 어두운 방
  // 옷 묶음: c [바탕, 그늘, 윤곽], cuff [윤곽, 바탕], crease 주름 색(후드), quilt 누빔 솔기(패딩), hi 빛 받는 가장자리, rib 니트 골
  const HOOD = { c: ['#ee8430', '#c4601e', '#93431c'], cuff: ['#93431c', '#c4601e'], crease: '#d9722a' };
  const HOOD_DIM = { c: ['#c4601e', '#93431c', '#5e2c18'], cuff: ['#5e2c18', '#93431c'], crease: '#7a3a1c' };
  const PUFF = { c: ['#d8d4d0', '#a6a2b6', '#7a7790'], hi: '#f2efe8', cuff: ['#1f5a44', '#2f7a5c'], rib: '#58a880', quilt: true };
  function capsule(S, x0, y0, x1, y1, r, c) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= n; i++) S.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c);
  }
  // 손가락 한 마디: 윤곽 → 살 → 빛 받는 줄(늘 위쪽) → 마디 주름 둘 → (끝이면) 손톱. (x1, y1)이 손끝
  function finger(S, x0, y0, x1, y1, r, nail, P) {
    capsule(S, x0, y0, x1, y1, r + 1, P.ln); capsule(S, x0, y0, x1, y1, r, P.b);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, up = dx > 0 ? -1 : 1, nx = -dy / len * up, ny = dx / len * up;
    capsule(S, x0 + nx * r * 0.45, y0 + ny * r * 0.45, x1 + nx * r * 0.45, y1 + ny * r * 0.45, Math.max(0.8, r * 0.28), P.hi);
    for (const u of [0.38, 0.66]) { const mx = x0 + dx * u, my = y0 + dy * u; S.line(mx - nx * r * 0.7, my - ny * r * 0.7, mx + nx * r * 0.7, my + ny * r * 0.7, P.dk); }
    if (nail) { const tx = x1 - dx / len * r * 0.2, ty = y1 - dy / len * r * 0.2; S.disc(tx, ty, r * 0.62, P.nail); S.px(Math.round(tx - 1), Math.round(ty - 1), '#ffffff'); }
  }
  // 소매: (x0, y0)이 화면 밖의 팔꿈치 쪽, (x1, y1)이 손목 쪽. 패딩이면 가로지르는 누빔 솔기와 빛 받는 가장자리
  // 후드 소매는 등진 쪽(오른쪽 아래)에 그늘 한 줄과 비스듬한 주름 몇 개 (2026-11-16: 결 없는 주황 원통처럼 보였다)
  function sleeve(S, x0, y0, x1, y1, r, wear) {
    const w = wear || HOOD, c = w.c;
    capsule(S, x0, y0 + 1, x1, y1 + 1, r + 1.5, c[2]); capsule(S, x0, y0, x1, y1, r, c[0]);
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    let nx = -uy, ny = ux;
    if (!w.quilt) {
      if (nx + ny * 1.2 < 0) { nx = -nx; ny = -ny; }   // (nx, ny): 그늘 쪽
      capsule(S, x0 + nx * r * 0.62, y0 + ny * r * 0.62, x1 + nx * r * 0.62, y1 + ny * r * 0.62, Math.max(1.2, r * 0.32), c[1]);
      if (!w.crease) for (let d = 12; d < len - 6; d += 17) {   // 장면이 제 주름을 긋는 소매(crease)는 겹치지 않게 건너뛴다
        const mx = x0 + ux * d, my = y0 + uy * d;
        S.line(mx + nx * r * 0.85, my + ny * r * 0.85, mx - nx * r * 0.2 + ux * 5, my - ny * r * 0.2 + uy * 5, c[1]);
      }
      return;
    }
    nx = -uy; ny = ux;
    for (let d = 7; d < len - 2; d += 14) {
      const mx = x0 + ux * d, my = y0 + uy * d;
      for (let s = -r + 1; s <= r - 1; s++) {
        const bulge = (1 - (s / r) * (s / r)) * 3, px = mx + nx * s - ux * bulge, py = my + ny * s - uy * bulge;
        S.px(Math.round(px), Math.round(py), c[1]); S.px(Math.round(px + ux * 1.5), Math.round(py + uy * 1.5), w.hi);
      }
    }
    capsule(S, x0 + nx * r * 0.62, y0 + ny * r * 0.62, x1 + nx * r * 0.62, y1 + ny * r * 0.62, 1.3, w.hi);
  }
  // 소맷단: 손목을 감싼 고리. 니트 소맷단이면 골이 보인다
  function cuff(S, x, y, r, wear) {
    const w = wear || HOOD;
    capsule(S, x, y, x + 6, y + 8, r, w.cuff[0]); capsule(S, x, y - 1, x + 6, y + 7, r - 1.5, w.cuff[1]);
    if (w.rib) for (let k = -3; k <= 3; k++) { const ox = k * 5; S.line(x + ox, y - r + 5 + Math.abs(k) * 0.6, x + 6 + ox * 0.6, y + 8 - r + 5 + Math.abs(k) * 0.6, w.rib); }
  }
  // 폰 몸체 (검은 테, 위쪽 스피커 구멍)
  function phoneBody(S, x, y, w, h) {
    S.A = 0.35; S.rect(x + 3, y + h, w - 4, 4, '#0d0b1a'); S.A = 1;
    S.box(x, y, w, h, '#0d0b1a'); S.box(x + 1, y + 1, w - 2, h - 2, '#2a2233');
    S.vline(x + 1, y + 4, h - 8, '#5c5470'); S.hline(x + 4, y + 1, w - 8, '#5c5470'); S.rect(x + w / 2 - 8, y + 4, 16, 2, '#0d0b1a');
  }
  // ───────── 두루뭉술한 손 (2026-11-16 사용자 결정) ─────────
  // 손가락을 하나하나 나누지 않는다. 벙어리장갑처럼 둥근 손 덩어리에 엄지만 살짝. 점무늬·마디·손톱 없이 윤곽 + 살 + 그늘 한 단계.
  // 1인칭 컷의 손은 모두 이것으로 그린다(편의점 점원의 맨팔처럼 굵기가 바뀌는 팔다리도). 폰 화면(숫자·매도·매수·시계)은 가리지 않고 테두리까지만 걸친다.
  // groups = [{ s: [도형, …], cut: [[x, y, w, h], …] }, …]: 앞 묶음부터 칠한다. 한 묶음의 도형은 하나의 덩어리로 합쳐진다.
  //   도형: ['e', cx, cy, rx, ry, 기울기(라디안)] 타원, ['c', x0, y0, x1, y1, r0, r1] 끝으로 갈수록 굵기가 바뀌는 막대.
  //   cut: 그 묶음을 칠하지 않을 네모들(폰 뒤로 숨은 손바닥). 윤곽은 자르기 전의 모양으로 정한다.
  //   뒤 묶음이 앞 묶음 위에 얹힌 경계는 윤곽 대신 그늘 색 선이 된다(엄지와 손등 사이).
  // o.sd: 그늘이 지는 쪽 [dx, dy] (빛의 반대. 기본 [1, 1.2]: 빛이 왼쪽 위), o.sk: 그늘 두께(기본 3칸), o.hi: 빛 받는 가장자리 한 줄
  function inShape(p, x, y) {
    if (p[0] === 'e') {
      const dx = x - p[1], dy = y - p[2], a = p[5] || 0, ca = Math.cos(a), sa = Math.sin(a);
      const u = (dx * ca + dy * sa) / p[3], v = (-dx * sa + dy * ca) / p[4];
      return u * u + v * v <= 1;
    }
    const ax = p[1], ay = p[2], bx = p[3] - ax, by = p[4] - ay, l2 = bx * bx + by * by || 1;
    const u = clamp(((x - ax) * bx + (y - ay) * by) / l2, 0, 1), r = p[5] + ((p[6] == null ? p[5] : p[6]) - p[5]) * u;
    const ex = x - ax - bx * u, ey = y - ay - by * u;
    return ex * ex + ey * ey <= r * r;
  }
  function shapeBox(p) {
    if (p[0] === 'e') { const m = Math.max(p[3], p[4]); return [p[1] - m, p[2] - m, p[1] + m, p[2] + m]; }
    const r = Math.max(p[5], p[6] == null ? p[5] : p[6]);
    return [Math.min(p[1], p[3]) - r, Math.min(p[2], p[4]) - r, Math.max(p[1], p[3]) + r, Math.max(p[2], p[4]) + r];
  }
  function mitt(S, P, groups, o) {
    o = o || {};
    const sd = o.sd || [1, 1.2], sl = Math.hypot(sd[0], sd[1]) || 1, sk = o.sk == null ? 3 : o.sk, sx = sd[0] / sl, sy = sd[1] / sl;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const g of groups) for (const p of g.s) { const b = shapeBox(p); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; x1 = Math.ceil(x1) + 2; y1 = Math.ceil(y1) + 2;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, prev = new Uint8Array(bw * bh);
    for (const g of groups) {
      const inG = (x, y) => { for (const p of g.s) if (inShape(p, x + 0.5, y + 0.5)) return true; return false; };
      const m = new Uint8Array(bw * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (inG(x0 + x, y0 + y)) m[y * bw + x] = 1;
      const at = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bh ? 0 : m[y * bw + x]);
      const cut = g.cut || [];
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        if (!m[y * bw + x]) continue;
        const X = x0 + x, Y = y0 + y;
        if (cut.some((c) => X >= c[0] && X < c[0] + c[2] && Y >= c[1] && Y < c[1] + c[3])) continue;
        let c = P.b, edge = 0, seam = 1;
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (at(x + ox, y + oy)) continue;
          edge = 1;
          const q = (y + oy) * bw + (x + ox);
          if (!(x + ox >= 0 && y + oy >= 0 && x + ox < bw && y + oy < bh && prev[q])) seam = 0;
        }
        if (edge) c = seam ? P.dk : P.ln;
        else if (!inG(X + sx * sk, Y + sy * sk)) c = P.dk;
        else if (o.hi && !inG(X - sx * 1.6, Y - sy * 1.6)) c = P.hi;
        S.px(X, Y, c);
      }
      for (let i = 0; i < m.length; i++) if (m[i]) prev[i] = 1;
    }
  }

  // 폰을 한 손으로 쥔 손: 폰을 그린 뒤에 부른다. side -1 왼손(손바닥이 폰 왼쪽), 1 오른손.
  // 손바닥과 가는 손목은 폰 뒤에 두고, 맞은편 테두리에 짧은 손끝 덩어리만 걸친다. 엄지는 폰 앞 아래에서 비스듬히 꺾인다.
  // 장면 속 폰은 그림이라 손이 글자를 조금 가려도 된다(2026-11-16 사용자 결정). 쥔 모양이 자연스러운 것이 먼저.
  // o.tap: 엄지가 눌렀다 뗄 때의 y 차, o.sd: 그늘 쪽
  function gripPhone(S, P, px0, py0, pw, ph, side, o) {
    o = o || {};
    const X = (x) => (side < 0 ? px0 + x : px0 + pw - x), tap = o.tap || 0, k = ph / 186;
    const bottom = py0 + ph;
    mitt(S, P, [
      {
        s: [
          ['e', X(-7 * k), bottom - 43 * k, 18 * k, 34 * k, -side * 0.17],
          ['c', X(-7 * k), bottom - 28 * k, X(-16 * k), bottom - 1 * k, 15 * k, 11 * k],
        ],
        cut: [[px0, py0, pw, ph]],
      },
      { s: [['c', X(pw + 1 * k), bottom - 91 * k, X(pw + 4 * k), bottom - 55 * k, 7.5 * k, 6 * k]] },
      {
        s: [
          ['c', X(-13 * k), bottom - 11 * k, X(-4 * k), bottom - 19 * k, 8 * k, 7.5 * k],
          ['c', X(-4 * k), bottom - 19 * k, X(12 * k), bottom - 27 * k + tap, 7.5 * k, 5.5 * k],
        ],
      },
    ], { hi: true, ...o });
  }

  const fp = { SKIN_WARM, SKIN_NIGHT, SKIN_BLUE, HOOD, HOOD_DIM, PUFF, capsule, finger, sleeve, cuff, phoneBody, mitt, gripPhone };

  // 1인칭 폰 화면의 종목 그림 (14×14칸, (x, y)가 왼쪽 위). 게임이 o.logo = { bg, rows, map }(앱의 업종 그림 12×12칸)을 넘기면 그것을,
  // 없으면 예시(보라 바탕에 노란 십자)를 그린다
  function stockLogo(S, x, y, o) {
    const L = o && o.logo;
    if (!L) { S.box(x + 1, y + 1, 11, 11, '#84407a'); S.rect(x + 5, y + 3, 3, 7, '#fcd58e'); S.rect(x + 3, y + 5, 7, 3, '#fcd58e'); return; }
    S.box(x, y, 14, 14, L.bg);
    L.rows.forEach((row, r) => { for (let i = 0; i < row.length; i++) { const c = L.map[row[i]]; if (c) S.px(x + 1 + i, y + 1 + r, c); } });
  }

  PX.kit = { clamp, SH, SH2, bandSky, CLOUD_DAY, makeCloud, blitCloud, LEAF, LEAF_FAR, drawPuff, makePuffs, tuft, dapple, shade, glassShine, BRICK, brick, wire, wireY, text, textW, layer, over, HERO, HEROMAP, HERO_WINTER, HEROMAP_WINTER, HERO_SUMMER, HEROMAP_SUMMER, tintMap, fp, mitt, stockLogo };
})(typeof globalThis !== 'undefined' ? globalThis : this);
