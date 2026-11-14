// 수채화 그리기 도구 (브라우저 캔버스).
// 칠(wash): 가장자리가 흔들리는 반투명 색면을 몇 겹 겹치고, 가장자리에 물감이 고이게 하고,
//           종이 결에 따라 물감이 빠지는 자국(입자)과 번진 얼룩(블룸)을 남긴다. 겹치면 곱해져서 짙어진다.
// 펜 선(ink): 굵기가 조금씩 변하고 가끔 끊기는 손 선.
// 같은 씨앗(seed)이면 항상 같은 그림이 나온다.
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function h1(n) {
    n = (n << 13) ^ n;
    return (1.0 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824.0) * 0.5 + 0.5;
  }
  function vn1(x) { // 1차원 부드러운 잡음 0..1
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return h1(i) * (1 - u) + h1(i + 1) * u;
  }

  function makeGrain(size, seed) { // 물감이 빠지는 입자 무늬 (알파만 있음)
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'), img = g.createImageData(size, size), r = rng(seed);
    for (let i = 0; i < size * size; i++) {
      const v = r();
      img.data[i * 4 + 3] = v > 0.8 ? 255 * (v - 0.8) * 5 : 0;
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  class Painter {
    constructor(canvas, w, h, dpr, seed) {
      this.c = canvas; this.w = w; this.h = h; this.d = dpr;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      this.ctx = canvas.getContext('2d');
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.lineCap = 'round'; this.ctx.lineJoin = 'round';
      this.tmp = document.createElement('canvas');
      this.tmp.width = canvas.width; this.tmp.height = canvas.height;
      this.t = this.tmp.getContext('2d');
      this.t.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.r = rng(seed || 1);
      this.grain = this.t.createPattern(makeGrain(128, (seed || 1) + 7), 'repeat');
      this.paperColor = '#fbf8f1';
    }
    rand(a, b) { return a + (b - a) * this.r(); }

    // ── 모양 ──
    static rect(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
    static ellipse(cx, cy, rx, ry, n) {
      n = n || 28;
      const p = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
      return p;
    }

    // 가장자리를 흔든다. amp: 흔들림 폭, seg: 마디 길이
    jitter(pts, amp, seg, closed) {
      if (closed === undefined) closed = true;
      const out = [], n = pts.length, sd = this.r() * 1000;
      let s = 0;
      const last = closed ? n : n - 1;
      for (let i = 0; i < last; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const steps = Math.max(1, Math.ceil(len / seg)), nx = -dy / len, ny = dx / len;
        for (let k = 0; k < steps; k++) {
          const u = k / steps;
          const off = amp * ((vn1(s / 11 + sd) * 2 - 1) + 0.35 * (this.r() * 2 - 1));
          out.push([a[0] + dx * u + nx * off, a[1] + dy * u + ny * off]);
          s += len / steps;
        }
      }
      if (!closed) out.push(pts[n - 1]);
      return out;
    }
    path(g, p, closed) {
      g.beginPath();
      g.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
      if (closed !== false) g.closePath();
    }

    // 종이색으로 불투명하게 덮는다 (뒤의 하늘을 가릴 때)
    base(pts, color, amp) {
      const g = this.ctx;
      g.save();
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      g.fillStyle = color || this.paperColor;
      this.path(g, this.jitter(pts, amp == null ? 1 : amp, 6));
      g.fill();
      g.restore();
    }

    // 칠
    wash(pts, color, o) {
      o = Object.assign({ a: 0.5, layers: 2, amp: 1.8, seg: 6, edge: 0.55, gran: 0.25, blooms: 0, mode: 'multiply', grad: null }, o || {});
      const t = this.t;
      t.save(); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, this.tmp.width, this.tmp.height); t.restore();
      const per = 1 - Math.pow(1 - o.a, 1 / o.layers);
      const fill = o.grad ? o.grad(t) : color;
      let p = null;
      t.globalCompositeOperation = 'source-over';
      for (let l = 0; l < o.layers; l++) {
        p = this.jitter(pts, o.amp, o.seg);
        t.globalAlpha = per; t.fillStyle = fill;
        this.path(t, p); t.fill();
      }
      if (o.edge > 0) { // 가장자리에 고인 물감
        t.globalAlpha = Math.min(1, o.edge * per * 1.6);
        t.strokeStyle = o.grad ? fill : color; t.lineWidth = 1.3;
        t.filter = 'blur(0.6px)';
        this.path(t, p); t.stroke();
        t.filter = 'none';
      }
      if (o.gran > 0 || o.blooms > 0) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const q of pts) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
        t.globalCompositeOperation = 'destination-out';
        if (o.gran > 0) { t.globalAlpha = o.gran; t.fillStyle = this.grain; t.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); }
        for (let b = 0; b < o.blooms; b++) { // 물이 번진 얼룩
          const bx = this.rand(x0, x1), by = this.rand(y0, y1), br = this.rand(6, 18);
          const rg = t.createRadialGradient(bx, by, br * 0.2, bx, by, br);
          rg.addColorStop(0, 'rgba(0,0,0,0.5)'); rg.addColorStop(0.8, 'rgba(0,0,0,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
          t.globalAlpha = 0.6; t.fillStyle = rg;
          t.fillRect(bx - br, by - br, br * 2, br * 2);
        }
        t.globalCompositeOperation = 'source-over';
      }
      t.globalAlpha = 1;
      const g = this.ctx;
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = o.mode; g.globalAlpha = 1;
      g.drawImage(this.tmp, 0, 0);
      g.restore();
    }

    // 작은 붓 자국 (잎, 꽃). 임시 캔버스 없이 바로 곱해 칠한다.
    dab(cx, cy, rx, ry, color, a) {
      const g = this.ctx;
      const p = this.jitter(Painter.ellipse(cx, cy, rx, ry, 12), Math.min(rx, ry) * 0.3, 3);
      g.save();
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = a; g.fillStyle = color;
      this.path(g, p); g.fill();
      g.globalAlpha = a * 0.5; g.strokeStyle = color; g.lineWidth = 0.8;
      g.stroke();
      g.restore();
    }

    // 펜 선
    ink(pts, o) {
      o = Object.assign({ c: '#5a4048', w: 1, wob: 0.5, closed: false, gap: 0.02, a: 0.9, seg: 4 }, o || {});
      const src = o.closed ? pts.concat([pts[0]]) : pts;
      const p = this.jitter(src, o.wob, o.seg, false);
      const g = this.ctx, sd = this.r() * 100;
      g.save();
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = o.c; g.globalAlpha = o.a;
      for (let i = 1; i < p.length; i++) {
        if (this.r() < o.gap) continue;
        g.lineWidth = o.w * (0.65 + 0.7 * vn1(i / 5 + sd));
        g.beginPath(); g.moveTo(p[i - 1][0], p[i - 1][1]); g.lineTo(p[i][0], p[i][1]); g.stroke();
      }
      g.restore();
    }
    inkRect(x, y, w, h, o) { this.ink(Painter.rect(x, y, w, h), Object.assign({ closed: true }, o || {})); }
    inkCircle(cx, cy, r, o) { this.ink(Painter.ellipse(cx, cy, r, r, Math.max(12, Math.round(r * 1.5))), Object.assign({ closed: true }, o || {})); }

    // 잎 덩어리: 밝은 초록 → 중간 → 짙은 초록을 아래·오른쪽에. 위쪽 가장자리에 짧은 펜 터치.
    foliage(cx, cy, rx, ry, o) {
      o = Object.assign({ greens: ['#cfe07e', '#86c05e', '#3f8f5a', '#2a6a52'], n: 40, inkC: '#b85c3c', opaque: true }, o || {});
      if (o.opaque) this.base(Painter.ellipse(cx, cy, rx * 0.92, ry * 0.9, 24), this.paperColor, 3);
      const R = this.r.bind(this);
      const inside = () => { let x, y; do { x = R() * 2 - 1; y = R() * 2 - 1; } while (x * x + y * y > 1); return [x, y]; };
      this.wash(Painter.ellipse(cx, cy, rx * 0.95, ry * 0.92, 30), o.greens[0], { a: 0.75, amp: Math.min(rx, ry) * 0.12, seg: 5, edge: 0.4, gran: 0.15 });
      for (let i = 0; i < o.n; i++) { const q = inside(); this.dab(cx + q[0] * rx, cy + q[1] * ry, this.rand(5, 10), this.rand(4, 8), o.greens[0], 0.45); }
      for (let i = 0; i < o.n * 1.4; i++) { const q = inside(); if (q[0] * 0.6 + q[1] < -0.35) continue; this.dab(cx + q[0] * rx, cy + q[1] * ry, this.rand(3, 7), this.rand(3, 6), o.greens[1], 0.55); }
      for (let i = 0; i < o.n * 0.9; i++) { const q = inside(); if (q[0] * 0.5 + q[1] < 0.15) continue; this.dab(cx + q[0] * rx * 0.92, cy + q[1] * ry * 0.92, this.rand(2.5, 5), this.rand(2, 4.5), o.greens[2], 0.6); }
      for (let i = 0; i < o.n * 0.2; i++) { const q = inside(); if (q[1] < 0.3) continue; this.dab(cx + q[0] * rx * 0.85, cy + q[1] * ry * 0.85, this.rand(1.5, 3), this.rand(1.5, 3), o.greens[3], 0.6); }
      // 위쪽 가장자리의 펜 터치
      if (o.inkC) for (let a = Math.PI * 1.08; a < Math.PI * 1.92; a += this.rand(0.2, 0.36)) {
        const x = cx + Math.cos(a) * rx * 0.97, y = cy + Math.sin(a) * ry * 0.97;
        const nx = Math.cos(a), ny = Math.sin(a);
        this.ink([[x - ny * 1.5, y + nx * 1.5], [x + nx * 3, y + ny * 3], [x + ny * 1.5, y - nx * 1.5]], { c: o.inkC, w: 0.6, wob: 0.3, seg: 2, gap: 0, a: 0.75 });
      }
    }

    // 뭉게구름: 원 여러 개의 합. 종이색으로 채우고 아래·오른쪽에 연보라·살구 그늘, 위쪽 윤곽에 붉은 펜 선.
    cloud(circles, o) {
      o = Object.assign({ bottom: null, shade: '#cdc5ea', warm: '#f6cdb9', inkC: '#c25b3f' }, o || {});
      const g = this.ctx;
      const bottom = o.bottom == null ? Math.max(...circles.map((c) => c[1])) + 10 : o.bottom;
      g.save();
      g.beginPath(); g.rect(-1000, -1000, 4000, bottom + 1000); g.clip();
      for (const c of circles) this.base(Painter.ellipse(c[0], c[1], c[2], c[2], 30), this.paperColor, 0.8);
      g.restore();
      let x0 = Infinity, x1 = -Infinity;
      for (const c of circles) { x0 = Math.min(x0, c[0] - c[2]); x1 = Math.max(x1, c[0] + c[2]); }
      g.save(); g.beginPath(); g.rect(-1000, -1000, 4000, bottom + 1000); g.clip();
      this.wash(Painter.ellipse((x0 + x1) / 2, bottom - 8, (x1 - x0) * 0.46, 16, 30), o.shade, { a: 0.4, edge: 0.2, gran: 0.15 });
      this.wash(Painter.ellipse(x1 - (x1 - x0) * 0.2, bottom - 24, (x1 - x0) * 0.18, 20, 24), o.warm, { a: 0.3, edge: 0.1, gran: 0.1 });
      g.restore();
      // 윤곽: 다른 원 안에 들어가지 않는 바깥 둘레 중 위쪽만
      for (const c of circles) {
        let run = [];
        const flush = () => { if (run.length > 2) this.ink(run, { c: o.inkC, w: 0.9, wob: 0.3, seg: 3, gap: 0 }); run = []; };
        for (let a = Math.PI * 0.95; a <= Math.PI * 2.05; a += 0.06) {
          const x = c[0] + Math.cos(a) * c[2], y = c[1] + Math.sin(a) * c[2];
          let out = y < bottom - 6;
          for (const d of circles) if (d !== c && Math.hypot(x - d[0], y - d[1]) < d[2] - 0.5) { out = false; break; }
          if (out) run.push([x, y]); else flush();
        }
        flush();
      }
    }

    text(str, x, y, font, color, o) {
      o = Object.assign({ mode: 'multiply', a: 0.92, align: 'left' }, o || {});
      const g = this.ctx;
      g.save();
      g.font = font; g.textAlign = o.align; g.textBaseline = 'alphabetic';
      g.globalCompositeOperation = o.mode; g.globalAlpha = o.a; g.fillStyle = color;
      g.fillText(str, x, y);
      g.globalAlpha = o.a * 0.25; g.fillText(str, x + 0.4, y + 0.3); // 살짝 번진 자국
      g.restore();
    }

    // 맨 끝에서 아래쪽을 흰 종이로 지운다
    fadeOut(y0, y1) {
      const g = this.ctx;
      g.save();
      g.globalCompositeOperation = 'destination-out';
      const lg = g.createLinearGradient(0, y0, 0, y1);
      lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = lg; g.fillRect(-10, y0, this.w + 20, y1 - y0 + 20);
      g.restore();
    }
  }

  // 종이 결 (화면 맨 위에 곱하기로 덮는다)
  function paperTexture(canvas, w, h, dpr, seed) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    const img = g.createImageData(W, H), r = rng(seed || 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const v = 255 - Math.pow(r(), 5) * 22 - r() * 5 - vn1((x * 0.7 + y * 1.3) / 90) * 4;
      img.data[i] = v; img.data[i + 1] = v - 1; img.data[i + 2] = v - 4; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }

  // 점들을 부드러운 곡선으로 잇는다 (사람의 머리·팔, 구름, 칠의 가장자리)
  function smooth(pts, closed, k) {
    k = k || 6;
    const n = pts.length, out = [], at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }

  root.WC = { Painter, rng, vn1, paperTexture, smooth };
})(typeof globalThis !== 'undefined' ? globalThis : this);
