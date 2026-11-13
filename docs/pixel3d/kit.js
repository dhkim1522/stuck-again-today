// C안 도구: 3D로 장면을 짓고, 낮은 해상도(195×422)로 찍어 도트로 만든다.
// 찍은 뒤 처리: 물체 경계에 1칸 윤곽선 → 약한 점무늬 → 정해진 색(색 묶음)으로 맞추기.
// three.js r128 (전역 THREE)을 쓴다.
(function (root) {
  'use strict';
  const T = root.THREE;

  // ── 색 묶음: 색마다 어두운 쪽은 파랑·보라로, 밝은 쪽은 노랑으로 기우는 8단계 (도트 그림의 기본 기법) ──
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    const f = (n) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4)];
  }
  function lerpHue(a, b, u) { let d = ((b - a + 540) % 360) - 180; return a + d * u; }
  function makePalette() {
    const out = [];
    const hues = [[0, 0.62], [18, 0.7], [32, 0.75], [46, 0.8], [75, 0.5], [125, 0.42], [165, 0.42], [195, 0.55], [215, 0.6], [240, 0.45], [270, 0.4], [320, 0.5]];
    for (const [H, S] of hues) {
      for (let k = 0; k < 8; k++) {
        const t = k / 7;
        const h = t < 0.5 ? lerpHue(H, 250, (0.5 - t) * 0.5) : lerpHue(H, 55, (t - 0.5) * 0.35);
        const s = S * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15)));
        out.push(hsl(h, s, 0.07 + 0.86 * Math.pow(t, 0.95)));
      }
    }
    for (let k = 0; k < 9; k++) { const t = k / 8; out.push(hsl(250, 0.18, 0.05 + 0.9 * t)); } // 차가운 회색
    for (let k = 0; k < 8; k++) { const t = k / 7; out.push(hsl(30, 0.16, 0.1 + 0.85 * t)); }  // 따뜻한 회색
    out.push([1, 0.98, 0.9], [0.05, 0.04, 0.1], [1, 0.3, 0.55], [0.3, 0.95, 1]);                // 흰빛, 거의 검정, 네온
    return out;
  }

  const POST_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  function postFS(n) {
    return [
      'precision highp float;',
      'uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tPal; uniform sampler2D tBayer;',
      'uniform vec2 res; uniform float cNear; uniform float cFar; uniform float dither; uniform float outline;',
      'varying vec2 vUv;',
      'float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * cNear * cFar) / (cFar + cNear - z * (cFar - cNear)); }',
      'void main(){',
      '  vec2 px = 1.0 / res;',
      '  vec3 c = texture2D(tColor, vUv).rgb;',
      '  float d = lin(texture2D(tDepth, vUv).r);',
      '  float e = 0.0;',
      '  float th = d * 0.06 + 0.12;',
      '  if (lin(texture2D(tDepth, vUv + vec2(px.x, 0.0)).r) - d > th) e = 1.0;',
      '  if (lin(texture2D(tDepth, vUv - vec2(px.x, 0.0)).r) - d > th) e = 1.0;',
      '  if (lin(texture2D(tDepth, vUv + vec2(0.0, px.y)).r) - d > th) e = 1.0;',
      '  if (lin(texture2D(tDepth, vUv - vec2(0.0, px.y)).r) - d > th) e = 1.0;',
      '  c = mix(c, c * vec3(0.42, 0.42, 0.55), e * outline);',
      '  float b = texture2D(tBayer, gl_FragCoord.xy / 4.0).r;',
      '  c += (b - 0.47) * dither;',
      '  vec3 best = c; float bd = 1e9;',
      '  for (int i = 0; i < ' + n + '; i++) {',
      '    vec3 p = texture2D(tPal, vec2((float(i) + 0.5) / ' + n + '.0, 0.5)).rgb;',
      '    vec3 q = c - p; float dd = dot(q * q, vec3(0.32, 0.5, 0.18));',
      '    if (dd < bd) { bd = dd; best = p; }',
      '  }',
      '  gl_FragColor = vec4(best, 1.0);',
      '}',
    ].join('\n');
  }

  class PixelRenderer {
    constructor(canvas, w, h, opt) {
      opt = opt || {};
      this.w = w; this.h = h;
      canvas.width = w; canvas.height = h;
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
      r.setPixelRatio(1);
      r.setSize(w, h, false);
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.BasicShadowMap;
      this.rt = new T.WebGLRenderTarget(w, h, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      this.rt.depthTexture = new T.DepthTexture(w, h);
      this.rt.depthTexture.type = T.UnsignedIntType;
      const pal = opt.palette || makePalette();
      const pd = new Uint8Array(pal.length * 4);
      pal.forEach((c, i) => { pd[i * 4] = Math.round(c[0] * 255); pd[i * 4 + 1] = Math.round(c[1] * 255); pd[i * 4 + 2] = Math.round(c[2] * 255); pd[i * 4 + 3] = 255; });
      const palTex = new T.DataTexture(pd, pal.length, 1, T.RGBAFormat);
      palTex.magFilter = palTex.minFilter = T.NearestFilter; palTex.needsUpdate = true;
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      const bd = new Uint8Array(64);
      B.forEach((v, i) => { bd[i * 4] = bd[i * 4 + 1] = bd[i * 4 + 2] = Math.round((v / 16) * 255); bd[i * 4 + 3] = 255; });
      const bayer = new T.DataTexture(bd, 4, 4, T.RGBAFormat);
      bayer.magFilter = bayer.minFilter = T.NearestFilter; bayer.wrapS = bayer.wrapT = T.RepeatWrapping; bayer.needsUpdate = true;
      this.post = new T.ShaderMaterial({
        uniforms: {
          tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tPal: { value: palTex }, tBayer: { value: bayer },
          res: { value: new T.Vector2(w, h) }, cNear: { value: 0.1 }, cFar: { value: 200 },
          dither: { value: opt.dither == null ? 0.035 : opt.dither }, outline: { value: opt.outline == null ? 1 : opt.outline },
        },
        vertexShader: POST_VS, fragmentShader: postFS(pal.length), depthTest: false, depthWrite: false,
      });
      this.quadScene = new T.Scene();
      this.quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quadScene.add(new T.Mesh(new T.PlaneBufferGeometry(2, 2), this.post));
    }
    render(scene, camera) {
      this.post.uniforms.cNear.value = camera.near; this.post.uniforms.cFar.value = camera.far;
      this.r.setRenderTarget(this.rt);
      this.r.render(scene, camera);
      this.r.setRenderTarget(null);
      this.r.render(this.quadScene, this.quadCam);
    }
  }

  // ── 재료 ──
  function mat(color, o) {
    o = o || {};
    return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.92, metalness: 0, side: T.DoubleSide, flatShading: true }, o));
  }
  function glow(color, o) { return new T.MeshBasicMaterial(Object.assign({ color, side: T.DoubleSide, fog: true }, o || {})); }
  // 캔버스에 그린 그림을 바닥면·벽면 무늬로 (칸이 뭉개지지 않게 가장 가까운 칸으로)
  function tex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(g, w, h);
    const t = new T.CanvasTexture(c);
    // 가까이서는 칸이 또렷하게, 멀리서 줄어들 때는 섞어서 지글거리지 않게
    t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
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

  function add(parent, geo, m, x, y, z, o) {
    const mesh = new T.Mesh(geo, m);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.castShadow = !(o && o.noCast);
    mesh.receiveShadow = !(o && o.noReceive);
    if (o && o.ry) mesh.rotation.y = o.ry;
    if (o && o.rx) mesh.rotation.x = o.rx;
    if (o && o.rz) mesh.rotation.z = o.rz;
    parent.add(mesh);
    return mesh;
  }
  function box(parent, w, h, d, m, x, y, z, o) { return add(parent, new T.BoxBufferGeometry(w, h, d), m, x, y + h / 2, z, o); }
  function plane(parent, w, h, m, x, y, z, o) { return add(parent, new T.PlaneBufferGeometry(w, h), m, x, y, z, o); }

  // ── 무늬 ──
  const TX = {
    brick(base, mortar, seed) {
      const r = rng(seed || 1);
      return tex(32, 32, (g) => {
        g.fillStyle = mortar; g.fillRect(0, 0, 32, 32);
        for (let y = 0; y < 32; y += 4) for (let x = -((y / 4) % 2) * 4; x < 32; x += 8) {
          const v = r();
          g.fillStyle = v < 0.2 ? shade(base, 0.85) : v > 0.85 ? shade(base, 1.12) : base;
          g.fillRect(x, y, 7, 3);
        }
      });
    },
    tiles(a, b, size) {
      return tex(16, 16, (g) => {
        g.fillStyle = a; g.fillRect(0, 0, 16, 16);
        g.fillStyle = b; g.fillRect(0, 0, 16, 1); g.fillRect(0, 0, 1, 16);
        if (size === 2) { g.fillRect(0, 8, 16, 1); g.fillRect(8, 0, 1, 16); }
      });
    },
    plaster(base, seed) { // 얼룩진 벽
      const r = rng(seed || 3);
      return tex(32, 32, (g) => {
        g.fillStyle = base; g.fillRect(0, 0, 32, 32);
        for (let i = 0; i < 40; i++) { g.fillStyle = shade(base, 0.9 + r() * 0.08); g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 1 + Math.floor(r() * 3), 1 + Math.floor(r() * 2)); }
        for (let i = 0; i < 3; i++) { g.fillStyle = shade(base, 0.82); const x = Math.floor(r() * 30); g.fillRect(x, 0, 1, 10 + Math.floor(r() * 14)); }
      });
    },
    windows(cols, rows, lit, seed, o) { // 건물 창 (밤에 불 켜진 창)
      o = o || {};
      const r = rng(seed || 5);
      const cw = 8, rh = 10;
      return tex(cols * cw, rows * rh, (g) => {
        g.fillStyle = o.wall || '#2a2440'; g.fillRect(0, 0, cols * cw, rows * rh);
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          const on = r() < lit;
          g.fillStyle = on ? (r() < 0.3 ? '#fff1b8' : r() < 0.5 ? '#ffc879' : '#f7a85a') : (o.dark || '#141026');
          g.fillRect(x * cw + 2, y * rh + 2, cw - 4, rh - 4);
          if (on && r() < 0.3) { g.fillStyle = '#8a5a48'; g.fillRect(x * cw + 2, y * rh + 2 + Math.floor(r() * 3), cw - 4, 1); }
        }
      });
    },
  };
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  // 글자판 (도트 글꼴로 그린 간판)
  function signTex(w, h, draw) { return tex(w, h, draw); }

  // ── 부품 ──
  const KIT = {
    // 낮은 다각형 사람. 정면이 +z. o.back이면 뒷모습(뒤통수가 카메라 쪽)
    person(parent, o) {
      o = Object.assign({ coat: '#f0a03c', pants: '#2f3a66', hair: '#1c1826', skin: '#f0c4a4', phones: true, x: 0, z: 0, ry: 0, scale: 1 }, o);
      const g = new T.Group();
      const M = (c) => mat(c, { flatShading: true });
      if (o.seated) { // 앉은 자세: 허벅지는 앞으로, 정강이는 아래로
        for (const lx of [-0.1, 0.1]) {
          box(g, 0.17, 0.17, 0.55, M(o.pants), lx, 0.72, 0.22);
          box(g, 0.16, 0.5, 0.17, M(o.pants), lx, 0.3, 0.46);
          box(g, 0.2, 0.08, 0.28, M('#1a1622'), lx, 0.3, 0.52);
        }
      } else {
        box(g, 0.16, 0.8, 0.18, M(o.pants), -0.1, 0, 0); box(g, 0.16, 0.8, 0.18, M(o.pants), 0.1, 0, 0);
        box(g, 0.2, 0.08, 0.28, M('#1a1622'), -0.1, 0, 0.04); box(g, 0.2, 0.08, 0.28, M('#1a1622'), 0.1, 0, 0.04);
      }
      add(g, new T.CylinderBufferGeometry(0.24, 0.3, 0.72, 7), M(o.coat), 0, 1.15, 0);
      add(g, new T.CylinderBufferGeometry(0.2, 0.24, 0.12, 7), M(shade(o.coat, 0.82)), 0, 1.53, -0.02); // 모자 달린 목
      add(g, new T.CylinderBufferGeometry(0.07, 0.08, 0.6, 5), M(o.coat), -0.32, 1.15, 0, { rz: 0.12 });
      add(g, new T.CylinderBufferGeometry(0.07, 0.08, 0.6, 5), M(o.coat), 0.32, 1.15, 0, { rz: -0.12 });
      add(g, new T.SphereBufferGeometry(0.17, 7, 6), M(o.skin), 0, 1.74, 0.01);
      add(g, new T.SphereBufferGeometry(0.185, 7, 6), M(o.hair), 0, 1.78, -0.03);
      if (o.phones) {
        add(g, new T.TorusBufferGeometry(0.19, 0.022, 4, 10, Math.PI), M('#ece5d6'), 0, 1.78, 0, {});
        add(g, new T.CylinderBufferGeometry(0.07, 0.07, 0.06, 8), M('#e04855'), -0.19, 1.74, 0, { rz: Math.PI / 2 });
        add(g, new T.CylinderBufferGeometry(0.07, 0.07, 0.06, 8), M('#e04855'), 0.19, 1.74, 0, { rz: Math.PI / 2 });
      }
      g.position.set(o.x, 0, o.z); g.rotation.y = o.ry; g.scale.setScalar(o.scale);
      parent.add(g);
      return g;
    },
    umbrella(parent, x, y, z, color) {
      const g = new T.Group();
      add(g, new T.ConeBufferGeometry(0.62, 0.32, 8, 1, true), mat(color), 0, 0, 0);
      add(g, new T.CylinderBufferGeometry(0.012, 0.012, 0.9, 4), mat('#2a2233'), 0, -0.42, 0);
      g.position.set(x, y, z); parent.add(g);
      return g;
    },
    pole(parent, x, z, h) {
      add(parent, new T.CylinderBufferGeometry(0.11, 0.13, h, 7), mat('#8a8494'), x, h / 2, z);
      box(parent, 1.4, 0.1, 0.1, mat('#6f6878'), x, h - 0.6, z);
      for (const dx of [-0.6, -0.3, 0.3, 0.6]) box(parent, 0.05, 0.12, 0.05, mat('#ece5d6'), x + dx, h - 0.5, z);
      box(parent, 0.34, 0.5, 0.3, mat('#6f6878'), x + 0.2, h - 1.6, z);
    },
    wire(parent, a, b, sag, color) {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        pts.push(new T.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u));
      }
      const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: color || '#120f1e' }));
      parent.add(line);
      return line;
    },
    car(parent, o) {
      o = Object.assign({ body: '#e8b84a', x: 0, z: 0, ry: 0, taxi: false }, o);
      const g = new T.Group();
      box(g, 1.7, 0.5, 3.9, mat(o.body, { roughness: 0.5 }), 0, 0.28, 0);
      box(g, 1.72, 0.06, 3.92, mat(shade(o.body, 0.7)), 0, 0.5, 0);                       // 옆 줄
      add(g, new T.CylinderBufferGeometry(0.62, 0.78, 2.1, 4, 1), mat(shade(o.body, 0.95), { roughness: 0.5 }), 0, 1.02, -0.2, { ry: Math.PI / 4, rx: Math.PI / 2 }); // 지붕(사다리꼴)
      add(g, new T.CylinderBufferGeometry(0.6, 0.76, 1.7, 4, 1), mat('#22304a', { roughness: 0.2 }), 0, 1.0, -0.2, { ry: Math.PI / 4, rx: Math.PI / 2 });         // 유리
      box(g, 1.74, 0.42, 0.06, mat('#22304a'), 0, 0.82, -0.2);                            // 가운데 기둥
      for (const wx of [-0.78, 0.78]) for (const wz of [-1.25, 1.25]) add(g, new T.CylinderBufferGeometry(0.32, 0.32, 0.22, 10), mat('#141018'), wx, 0.32, wz, { rz: Math.PI / 2 });
      box(g, 0.3, 0.14, 0.04, glow('#fff3c4'), -0.55, 0.5, 1.96, { noCast: true }); box(g, 0.3, 0.14, 0.04, glow('#fff3c4'), 0.55, 0.5, 1.96, { noCast: true });
      box(g, 0.3, 0.12, 0.04, glow('#ff3b3b'), -0.6, 0.55, -1.96, { noCast: true }); box(g, 0.3, 0.12, 0.04, glow('#ff3b3b'), 0.6, 0.55, -1.96, { noCast: true });
      if (o.taxi) box(g, 0.5, 0.16, 0.25, glow('#fff1a8'), 0, 1.04, -0.2, { noCast: true });
      g.position.set(o.x, 0, o.z); g.rotation.y = o.ry;
      parent.add(g);
      return g;
    },
    // 먼 빌딩 숲 (밤이면 창에 불)
    skyline(parent, o) {
      o = Object.assign({ z0: -40, z1: -80, x0: -40, x1: 40, n: 40, lit: 0.35, seed: 7, wall: '#2a2440', dark: '#141026', hMin: 8, hMax: 34 }, o);
      const r = rng(o.seed);
      for (let i = 0; i < o.n; i++) {
        const w = 3 + r() * 6, d = 3 + r() * 5, h = o.hMin + r() * (o.hMax - o.hMin);
        const x = o.x0 + r() * (o.x1 - o.x0), z = o.z0 + r() * (o.z1 - o.z0);
        const t = TX.windows(Math.max(2, Math.round(w)), Math.max(3, Math.round(h / 1.5)), o.lit, Math.floor(r() * 1e6), { wall: o.wall, dark: o.dark });
        const m = o.lit > 0 || o.unlit ? glow('#ffffff', { map: t }) : mat('#ffffff', { map: t });
        box(parent, w, h, d, m, x, 0, z, { noCast: true });
      }
    },
    // 비: 짧은 선 여러 개. update(t)로 떨어뜨린다.
    rain(parent, o) {
      o = Object.assign({ n: 700, x0: -6, x1: 6, y1: 9, z0: -1, z1: 9, len: 0.35, speed: 9, color: '#9fb6e8', seed: 9 }, o);
      const r = rng(o.seed), pos = new Float32Array(o.n * 6), base = [];
      for (let i = 0; i < o.n; i++) base.push([o.x0 + r() * (o.x1 - o.x0), r() * o.y1, o.z0 + r() * (o.z1 - o.z0)]);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const lines = new T.LineSegments(geo, new T.LineBasicMaterial({ color: o.color, transparent: true, opacity: 0.7 }));
      parent.add(lines);
      return {
        update(t) {
          for (let i = 0; i < o.n; i++) {
            const b = base[i];
            const y = ((b[1] - t * o.speed) % o.y1 + o.y1) % o.y1;
            pos.set([b[0], y, b[2], b[0] - 0.04, y + o.len, b[2]], i * 6);
          }
          geo.attributes.position.needsUpdate = true;
        },
      };
    },
  };

  // 바닥 아래로 뒤집은 장면 (젖은 바닥에 비친 모습). 빛은 빼고 복사한다.
  function mirrorOf(group) {
    const m = group.clone(true);
    const lights = [];
    m.traverse((o) => { if (o.isLight) lights.push(o); o.castShadow = false; });
    lights.forEach((l) => l.parent.remove(l));
    m.scale.y = -1;
    return m;
  }

  root.PX3 = { PixelRenderer, makePalette, mat, glow, tex, TX, KIT, add, box, plane, rng, shade, mirrorOf, signTex };
})(typeof globalThis !== 'undefined' ? globalThis : this);
