// 도트 그리기 도구. 브라우저와 node 양쪽에서 같은 코드로 돈다.
// 흐름: 밑색을 칠한다(col) → 조명을 얹는다(render) → 정해진 팔레트 색으로 맞춘다(디더링).
(function (root) {
  'use strict';

  const hexCache = new Map();
  function rgb(c) {
    if (typeof c !== 'string') return c;
    let v = hexCache.get(c);
    if (!v) {
      const n = parseInt(c.slice(1), 16);
      v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      hexCache.set(c, v);
    }
    return v;
  }

  // 정수 → 0..1 고정 난수. 같은 입력은 항상 같은 값.
  function hash(n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = (n + (n << 3)) | 0;
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    n = n ^ (n >>> 15);
    return (n >>> 0) / 4294967296;
  }
  function hash2(x, y) {
    return hash(Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663));
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const DIGITS = {
    0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
    3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
    6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '001', '010', '010'], 8: ['111', '101', '111', '101', '111'],
    9: ['111', '101', '111', '001', '111'], ':': ['0', '1', '0', '1', '0'], '-': ['000', '000', '111', '000', '000'],
    ',': ['0', '0', '0', '1', '1'],
  };

  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  class Surface {
    constructor(w, h, layer = false) {
      this.w = w;
      this.h = h;
      this.col = new Float32Array(w * h * 3);
      this.lit = new Float32Array(w * h); // 1 = 조명을 받음, 0 = 스스로 빛남
      this.light = new Float32Array(w * h * 3);
      this.out = new Uint8ClampedArray(w * h * 4);
      this.alpha = layer ? new Float32Array(w * h) : null;
      this.L = 1; // 지금 그리는 것이 조명을 받는 정도
      this.A = 1; // 지금 그리는 것의 불투명도
      this.c0x = 0; this.c0y = 0; this.c1x = w; this.c1y = h;
      this.luts = new Map();
    }
    clear() {
      this.col.fill(0);
      this.lit.fill(1);
      this.alpha?.fill(0);
      this.L = 1; this.A = 1;
      this.unclip();
    }
    clip(x, y, w, h) {
      this.c0x = Math.max(0, x | 0); this.c0y = Math.max(0, y | 0);
      this.c1x = Math.min(this.w, (x + w) | 0); this.c1y = Math.min(this.h, (y + h) | 0);
    }
    unclip() { this.c0x = 0; this.c0y = 0; this.c1x = this.w; this.c1y = this.h; }

    px(x, y, c) {
      x |= 0; y |= 0;
      if (x < this.c0x || y < this.c0y || x >= this.c1x || y >= this.c1y) return;
      c = rgb(c);
      const i = y * this.w + x, j = i * 3, a = this.A;
      const before = this.alpha?.[i] ?? 1;
      if (this.alpha) this.alpha[i] = a + before * (1 - a);
      if (a >= 1) {
        this.col[j] = c[0]; this.col[j + 1] = c[1]; this.col[j + 2] = c[2];
        this.lit[i] = this.L;
      } else {
        const b = 1 - a;
        this.col[j] = this.col[j] * b + c[0] * a;
        this.col[j + 1] = this.col[j + 1] * b + c[1] * a;
        this.col[j + 2] = this.col[j + 2] * b + c[2] * a;
        const combined = before * b + a;
        if (combined > 0) this.lit[i] = (this.lit[i] * before * b + this.L * a) / combined;
      }
    }
    rect(x, y, w, h, c) {
      x |= 0; y |= 0; w |= 0; h |= 0;
      const x0 = Math.max(x, this.c0x), y0 = Math.max(y, this.c0y);
      const x1 = Math.min(x + w, this.c1x), y1 = Math.min(y + h, this.c1y);
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
    hline(x, y, len, c) { this.rect(x, y, len, 1, c); }
    vline(x, y, len, c) { this.rect(x, y, 1, len, c); }
    frame(x, y, w, h, c) {
      this.hline(x, y, w, c); this.hline(x, y + h - 1, w, c);
      this.vline(x, y, h, c); this.vline(x + w - 1, y, h, c);
    }
    // 모서리를 1픽셀 깎은 상자
    box(x, y, w, h, c) {
      this.rect(x + 1, y, w - 2, h, c);
      this.rect(x, y + 1, w, h - 2, c);
    }
    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
    ellipse(cx, cy, rx, ry, c) {
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / (rx + 0.35), dy = (y - cy) / (ry + 0.35);
        if (dx * dx + dy * dy <= 1) this.px(x, y, c);
      }
    }
    disc(cx, cy, r, c) { this.ellipse(cx, cy, r, r, c); }
    poly(pts, c) {
      let minY = Infinity, maxY = -Infinity;
      for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
        const xs = [];
        const sy = y + 0.5;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
            xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
          }
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.px(x, y, c);
        }
      }
    }
    // 세로 그라데이션. stops = [[0..1, 색], ...]
    vgrad(x, y, w, h, stops) {
      const st = stops.map((s) => [s[0], rgb(s[1])]);
      for (let yy = 0; yy < h; yy++) {
        const p = h > 1 ? yy / (h - 1) : 0;
        let k = 0;
        while (k < st.length - 2 && p > st[k + 1][0]) k++;
        const a = st[k], b = st[k + 1];
        const f = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0] || 1)));
        this.rect(x, y + yy, w, 1, [
          a[1][0] + (b[1][0] - a[1][0]) * f,
          a[1][1] + (b[1][1] - a[1][1]) * f,
          a[1][2] + (b[1][2] - a[1][2]) * f,
        ]);
      }
    }
    // 글자 그림. rows = 문자열 배열, map = { 문자: 색 }. 지도에 없는 문자는 비운다.
    sprite(x, y, rows, map, flip) {
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        for (let i = 0; i < row.length; i++) {
          const c = map[row[flip ? row.length - 1 - i : i]];
          if (c) this.px(x + i, y + r, c);
        }
      }
    }
    // 3×5 숫자 (전광판, 번호표). ':'와 '-'도 된다.
    // k는 배율 (2면 6×10 숫자)
    digits(x, y, str, c, k) {
      k = k || 1;
      for (const ch of String(str)) {
        const g = DIGITS[ch];
        if (!g) { x += 2 * k; continue; }
        const w = g[0].length;
        for (let r = 0; r < 5; r++) for (let i = 0; i < w; i++) if (g[r][i] === '1') this.rect(x + i * k, y + r * k, k, k, c);
        x += (w + 1) * k;
      }
      return x;
    }
    // 밑색을 어둡게/밝게 (그림자, 얼룩)
    mul(x, y, w, h, f) {
      const x0 = Math.max(x | 0, this.c0x), y0 = Math.max(y | 0, this.c0y);
      const x1 = Math.min((x + w) | 0, this.c1x), y1 = Math.min((y + h) | 0, this.c1y);
      const fr = typeof f === 'number' ? f : f[0], fg = typeof f === 'number' ? f : f[1], fb = typeof f === 'number' ? f : f[2];
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const j = (yy * this.w + xx) * 3;
        this.col[j] *= fr; this.col[j + 1] *= fg; this.col[j + 2] *= fb;
      }
    }

    lutFor(palette) {
      let lut = this.luts.get(palette);
      if (lut) return lut;
      const pal = palette.map(rgb);
      lut = new Uint8Array(32768);
      for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
        const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4;
        let best = 0, bd = Infinity;
        for (let k = 0; k < pal.length; k++) {
          const dr = R - pal[k][0], dg = G - pal[k][1], db = B - pal[k][2];
          const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
          if (d < bd) { bd = d; best = k; }
        }
        lut[(r << 10) | (g << 5) | b] = best;
      }
      this.luts.set(palette, lut);
      return lut;
    }

    // 조명을 얹고 팔레트 색으로 맞춘다.
    // opt = { ambient:[r,g,b], lights:[{x,y,r,c:[r,g,b],mask?(x,y)->0..1,steps?}], palette:[...]|null, dither:세기, post?(out,w,h) }
    render(opt) {
      const { w, h, col, lit, light, out } = this;
      const amb = opt.ambient;
      for (let i = 0, n = w * h; i < n; i++) {
        light[i * 3] = amb[0]; light[i * 3 + 1] = amb[1]; light[i * 3 + 2] = amb[2];
      }
      for (const l of opt.lights) {
        const x0 = Math.max(0, Math.floor(l.x - l.r)), x1 = Math.min(w, Math.ceil(l.x + l.r));
        const y0 = Math.max(0, Math.floor(l.y - l.r)), y1 = Math.min(h, Math.ceil(l.y + l.r));
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const dx = x - l.x, dy = y - l.y;
          const d = Math.sqrt(dx * dx + dy * dy) / l.r;
          if (d >= 1) continue;
          let f = l.pow ? Math.pow(1 - d, l.pow) : (1 - d) * (1 - d); // pow가 작을수록 빛이 멀리 간다
          if (l.mask) f *= l.mask(x, y);
          if (l.steps) f = Math.ceil(f * l.steps - 0.35) / l.steps; // 빛을 계단으로 끊는다 (점무늬 없이 번지는 빛)
          if (f <= 0) continue;
          const j = (y * w + x) * 3;
          light[j] += l.c[0] * f; light[j + 1] += l.c[1] * f; light[j + 2] += l.c[2] * f;
        }
      }
      if (opt.raw) { // 팔레트에 맞추지 않은 원래 색 (수채화 후처리용)
        const fin = this.fin || (this.fin = new Float32Array(w * h * 3));
        for (let i = 0, n = w * h; i < n; i++) {
          const j = i * 3, k = lit[i];
          fin[j] = Math.min(255, col[j] * (1 - k + light[j] * k));
          fin[j + 1] = Math.min(255, col[j + 1] * (1 - k + light[j + 1] * k));
          fin[j + 2] = Math.min(255, col[j + 2] * (1 - k + light[j + 2] * k));
        }
        return fin;
      }
      if (this.alpha) { // 새 배경 위에 올리는 폰과 움직이는 전경만 내보낸다.
        for (let i = 0, n = w * h; i < n; i++) {
          const a = this.alpha[i], j = i * 3, k = lit[i], o = i * 4;
          out[o] = a > 0 ? col[j] / a * (1 - k + light[j] * k) : 0;
          out[o + 1] = a > 0 ? col[j + 1] / a * (1 - k + light[j + 1] * k) : 0;
          out[o + 2] = a > 0 ? col[j + 2] / a * (1 - k + light[j + 2] * k) : 0;
          out[o + 3] = a * 255;
        }
        return out;
      }
      if (!opt.palette) { // 팔레트에 맞추지 않고 칠한 색 그대로 낸다 (색을 직접 고른 장면용)
        for (let i = 0, n = w * h; i < n; i++) {
          const j = i * 3, k = lit[i], o = i * 4;
          out[o] = col[j] * (1 - k + light[j] * k);
          out[o + 1] = col[j + 1] * (1 - k + light[j + 1] * k);
          out[o + 2] = col[j + 2] * (1 - k + light[j + 2] * k);
          out[o + 3] = 255;
        }
        if (opt.post) opt.post(out, w, h); // 다 칠한 그림에 덧그리기 (물에 비친 모습, 비)
        return out;
      }
      const pal = opt.palette.map(rgb);
      const lut = this.lutFor(opt.palette);
      const amp = opt.dither == null ? 12 : opt.dither;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, j = i * 3, k = lit[i];
        const th = (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * amp;
        let r = col[j] * (1 - k + light[j] * k) + th;
        let g = col[j + 1] * (1 - k + light[j + 1] * k) + th;
        let b = col[j + 2] * (1 - k + light[j + 2] * k) + th;
        r = r < 0 ? 0 : r > 255 ? 255 : r;
        g = g < 0 ? 0 : g > 255 ? 255 : g;
        b = b < 0 ? 0 : b > 255 ? 255 : b;
        const p = pal[lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)]];
        const o = i * 4;
        out[o] = p[0]; out[o + 1] = p[1]; out[o + 2] = p[2]; out[o + 3] = 255;
      }
      return out;
    }
  }

  // 부드러운 잡음 (0..1)
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const o = s * 57;
    const a = hash2(xi + o, yi), b = hash2(xi + 1 + o, yi), c = hash2(xi + o, yi + 1), d = hash2(xi + 1 + o, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function boxBlur(src, dst, tmp, w, h, r) {
    const n = 2 * r + 1;
    for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += src[(y * w + Math.min(w - 1, Math.max(0, k))) * 3 + c];
      for (let x = 0; x < w; x++) {
        tmp[(y * w + x) * 3 + c] = acc / n;
        acc += src[(y * w + Math.min(w - 1, x + r + 1)) * 3 + c] - src[(y * w + Math.max(0, x - r)) * 3 + c];
      }
    }
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += tmp[(Math.min(h - 1, Math.max(0, k)) * w + x) * 3 + c];
      for (let y = 0; y < h; y++) {
        dst[(y * w + x) * 3 + c] = acc / n;
        acc += tmp[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - tmp[(Math.max(0, y - r) * w + x) * 3 + c];
      }
    }
  }

  // 같은 그림을 수채화처럼 다시 칠한다. 결과는 가로세로 2배 크기의 RGBA.
  // 순서: 2배로 키우며 가장자리를 흔든다 → 번지게 한다 → 색면 가장자리에 물감이 고이게 한다
  //       → 종이 결과 얼룩을 얹는다 → 테두리는 칠하지 않은 종이로 남긴다.
  function watercolor(S, opt) {
    const w = S.w, h = S.h, W2 = w * 2, H2 = h * 2, N = W2 * H2;
    const src = S.render(Object.assign({}, opt, { raw: true }));
    const st = S.wc || (S.wc = { a: new Float32Array(N * 3), b: new Float32Array(N * 3), c: new Float32Array(N * 3), t: new Float32Array(N * 3), out: new Uint8ClampedArray(N * 4), field: null });
    if (!st.field) { // 흔들림과 종이 결은 한 번만 만든다
      st.field = new Float32Array(N * 5);
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
        const i = (y * W2 + x) * 5;
        st.field[i] = (vnoise(x / 17, y / 17, 1) - 0.5) * 3 + (vnoise(x / 4, y / 4, 2) - 0.5) * 1.3;
        st.field[i + 1] = (vnoise(x / 17, y / 17, 3) - 0.5) * 3 + (vnoise(x / 4, y / 4, 4) - 0.5) * 1.3;
        st.field[i + 2] = 1 + (vnoise(x / 42, y / 42, 5) - 0.5) * 0.2; // 물 얼룩
        st.field[i + 3] = (hash2(x, y) - 0.5) * 0.09 + (vnoise(x / 2.3, y / 2.3, 7) - 0.5) * 0.13; // 종이 결
        const d = Math.min(x, y, W2 - 1 - x, H2 - 1 - y);
        const edge = 3 + vnoise(x / 11, y / 11, 9) * 11 + vnoise(x / 3.5, y / 3.5, 11) * 3;
        st.field[i + 4] = Math.min(1, Math.max(0, (d - edge + 2.5) / 2.5)); // 테두리
      }
    }
    const { a, b, c, t, out, field } = st;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const i = y * W2 + x;
      let sx = (x + field[i * 5]) / 2 - 0.25, sy = (y + field[i * 5 + 1]) / 2 - 0.25;
      sx = Math.min(w - 1.001, Math.max(0, sx)); sy = Math.min(h - 1.001, Math.max(0, sy));
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
      const p = (y0 * w + x0) * 3, q = p + 3, r = p + w * 3, s = r + 3;
      for (let ch = 0; ch < 3; ch++) {
        a[i * 3 + ch] = (src[p + ch] * (1 - fx) + src[q + ch] * fx) * (1 - fy) + (src[r + ch] * (1 - fx) + src[s + ch] * fx) * fy;
      }
    }
    boxBlur(a, b, t, W2, H2, 1);
    boxBlur(b, c, t, W2, H2, 3);
    const paper = [246, 238, 222];
    for (let i = 0; i < N; i++) {
      const j = i * 3, f = i * 5;
      const lb = b[j] * 0.3 + b[j + 1] * 0.59 + b[j + 2] * 0.11;
      const lc = c[j] * 0.3 + c[j + 1] * 0.59 + c[j + 2] * 0.11;
      const pool = 1 - Math.min(0.42, Math.abs(lb - lc) / 42); // 가장자리에 고인 물감
      const grain = 1 + field[f + 3] * (1.25 - lb / 255);
      const k = pool * field[f + 2] * grain;
      const m = field[f + 4];
      for (let ch = 0; ch < 3; ch++) {
        let v = 255 * Math.pow(Math.max(0, b[j + ch]) / 255, 0.68) * k; // 물을 탄 듯 밝게
        v = v * 0.86 + paper[ch] * 0.14;
        out[i * 4 + ch] = v * m + paper[ch] * (1 - field[f + 3] * 0.5) * (1 - m);
      }
      out[i * 4 + 3] = 255;
    }
    return out;
  }

  const PX = { Surface, rgb, hash, hash2, rng, vnoise, watercolor };
  root.PX = PX;
  if (typeof module !== 'undefined' && module.exports) module.exports = PX;
})(typeof globalThis !== 'undefined' ? globalThis : this);
