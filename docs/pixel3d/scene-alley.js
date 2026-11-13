// C안 장면 2: 출근길 (08:12, 맑은 아침). 골목의 동네 슈퍼 앞.
// 햇빛(선명한 그림자)과 나뭇잎 사이로 떨어지는 얼룩 그림자가 핵심.
(function (root) {
  'use strict';
  const T = root.THREE;
  const { mat, glow, tex, TX, KIT, add, box, plane, rng, shade } = root.PX3;

  function cloudTex(seed) {
    const r = rng(seed);
    return tex(48, 20, (g) => {
      const blobs = [];
      for (let i = 0; i < 7; i++) blobs.push([8 + r() * 32, 10 + r() * 4, 4 + r() * 6]);
      for (let y = 0; y < 20; y++) for (let x = 0; x < 48; x++) {
        let inside = false, top = true;
        for (const b of blobs) { const d = Math.hypot(x - b[0], y - b[1]); if (d < b[2]) inside = true; if (Math.hypot(x - b[0], y - 2 - b[1]) < b[2]) top = false; }
        if (!inside || y > 15) continue;
        g.fillStyle = top ? '#ffffff' : y > 12 ? '#c8d4ee' : '#eef2fb';
        g.fillRect(x, y, 1, 1);
      }
    });
  }

  function build() {
    const scene = new T.Scene();
    scene.background = tex(4, 64, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 64);
      l.addColorStop(0, '#3f86d6'); l.addColorStop(0.5, '#7cbbe6'); l.addColorStop(1, '#cfe8f0');
      g.fillStyle = l; g.fillRect(0, 0, 4, 64);
    });
    scene.fog = new T.Fog('#b8d8ec', 30, 110);
    const r = rng(7);

    // 먼 도시 (낮)
    KIT.skyline(scene, { z0: -40, z1: -110, x0: -60, x1: 60, n: 60, lit: 0, seed: 33, wall: '#c9c6d8', dark: '#8fa4c4', hMin: 6, hMax: 30 });
    // 구름
    const clouds = [];
    for (let k = 0; k < 4; k++) {
      const c = add(scene, new T.PlaneBufferGeometry(34, 14), glow('#ffffff', { map: cloudTex(40 + k), transparent: true, alphaTest: 0.5, fog: false }), -20 + k * 14, 34 + (k % 2) * 12, -90 + k * 3, { noCast: true });
      clouds.push(c);
    }

    // ── 왼쪽 흰 벽 건물 ──
    const lb = new T.Group(); scene.add(lb); lb.position.x = 1.7;
    const wallT = TX.plaster('#e9e2d6', 17); wallT.wrapS = wallT.wrapT = T.RepeatWrapping; wallT.repeat.set(1, 2);
    box(lb, 5, 9, 6, mat('#ffffff', { map: wallT }), -5.6, 0, -2.2);
    box(lb, 5.4, 0.35, 6.4, mat('#c9674a'), -5.6, 9, -2.2);                               // 기와 처마
    for (let k = 0; k < 6; k++) box(lb, 5.4, 0.08, 0.2, mat('#a84e38'), -5.6, 9.32, -5 + k * 1.1);
    box(lb, 1.0, 1.4, 0.1, mat('#a5623f'), -4.6, 5.2, 0.82);                               // 덧문 창
    box(lb, 0.8, 1.2, 0.1, mat('#6f8fbf'), -4.6, 5.3, 0.84);
    box(lb, 1.6, 0.1, 0.6, mat('#9c9aae'), -4.6, 4.9, 1.1);                                 // 발코니
    for (let k = 0; k < 9; k++) box(lb, 0.03, 0.5, 0.03, mat('#3a3348'), -5.35 + k * 0.19, 5.0, 1.38);
    box(lb, 1.6, 0.04, 0.04, mat('#3a3348'), -4.6, 5.5, 1.38);
    for (let k = 0; k < 5; k++) add(lb, new T.SphereBufferGeometry(0.14, 5, 4), mat(k % 2 ? '#e8574a' : '#4a8d5e'), -5.2 + k * 0.3, 5.15, 1.15);
    box(lb, 1.0, 0.7, 0.5, mat('#e2dfe6'), -3.9, 3.1, 0.95);                                // 실외기
    add(lb, new T.CircleBufferGeometry(0.24, 10), mat('#8a8494'), -4.05, 3.45, 1.21, { noCast: true });
    box(lb, 0.06, 3.1, 0.06, mat('#b5aba9'), -3.4, 0, 0.9);                                  // 배관
    box(lb, 0.7, 0.9, 0.1, mat('#7d99c4'), -4.2, 1.6, 0.82);
    // 아래쪽 분홍빛 벽
    box(lb, 5.02, 1.6, 6.02, mat('#e8a090'), -5.6, 0, -2.2);

    // ── 전봇대, 신호등, 표지판 ──
    KIT.pole(scene, -2.6, 1.6, 10);
    KIT.wire(scene, [-3.2, 9.5, 1.6], [-12, 11, -2], 0.5);
    KIT.wire(scene, [-2.0, 9.5, 1.6], [12, 10.5, -1], 1.0);
    KIT.wire(scene, [-2.3, 9.5, 1.6], [12, 9.8, 2], 0.9);
    box(scene, 0.4, 1.0, 0.32, mat('#4a4652'), -2.15, 3.6, 1.6);                                 // 신호등
    const sigs = [];
    for (let k = 0; k < 3; k++) sigs.push(add(scene, new T.CircleBufferGeometry(0.11, 8), glow('#2c2633'), -2.15, 4.4 - k * 0.3, 1.77, { noCast: true }));
    add(scene, new T.CircleBufferGeometry(0.34, 14), mat('#d8473a'), -2.6, 5.3, 1.75, { noCast: true });   // 속도 표지판
    const sp = tex(12, 12, (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(6, 6, 5, 0, 7); g.fill(); g.fillStyle = '#2c2633'; g.font = '9px G9, sans-serif'; g.textBaseline = 'top'; g.fillText('30', 1, 1); });
    plane(scene, 0.5, 0.5, mat('#ffffff', { map: sp, transparent: true, alphaTest: 0.5 }), -2.6, 5.3, 1.76, { noCast: true });

    // ── 슈퍼 뒤의 나무 (잎 덩어리가 햇빛을 가려 얼룩 그림자를 만든다) ──
    add(scene, new T.CylinderBufferGeometry(0.22, 0.3, 7, 6), mat('#6e482b'), 2.6, 3.5, -4.6);
    const leafCols = ['#7cc04e', '#4fa04a', '#2f8a4a', '#b8dc6e'];
    const leafGeo = new T.IcosahedronBufferGeometry(0.42, 0);
    const N = 340, leaves = new T.InstancedMesh(leafGeo, mat('#ffffff', { emissive: '#14301a' }), N);
    const m4 = new T.Matrix4(), col = new T.Color();
    const centers = [[1.0, 8.2, -3.8, 2.6], [3.6, 8.8, -4.4, 2.8], [5.6, 7.6, -3.6, 2.2], [2.4, 6.8, -2.4, 2.0], [-0.4, 7.0, -2.8, 1.6]];
    for (let i = 0; i < N; i++) {
      const c = centers[i % centers.length];
      let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
      m4.makeRotationFromEuler(new T.Euler(r() * 3, r() * 3, r() * 3));
      m4.setPosition(c[0] + x * c[3], c[1] + y * c[3] * 0.75, c[2] + z * c[3] * 0.8);
      leaves.setMatrixAt(i, m4);
      col.set(leafCols[y > 0.3 ? 3 : Math.floor(r() * 3)]); leaves.setColorAt(i, col);
    }
    leaves.castShadow = true; leaves.receiveShadow = true;
    scene.add(leaves);

    // ── 슈퍼 ──
    const shop = new T.Group(); scene.add(shop); shop.position.x = -1.8;
    const cream = TX.plaster('#efdfc2', 19); cream.wrapS = cream.wrapT = T.RepeatWrapping; cream.repeat.set(1, 1);
    box(shop, 7, 5.6, 5, mat('#ffffff', { map: cream }), 3.6, 0, -2.9);
    const sign = tex(96, 22, (g) => {
      g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 96, 22);
      g.fillStyle = '#3a6fc6'; g.fillRect(3, 4, 14, 14); g.fillStyle = '#ffffff'; g.font = '9px G9, sans-serif'; g.textBaseline = 'top'; g.fillText('24', 4, 6);
      g.fillStyle = '#d23b34'; g.font = '14px G14, sans-serif'; g.fillText('행운슈퍼', 24, 1);
      g.fillStyle = '#2f8a5a'; g.font = '9px G9, sans-serif'; g.fillText('야채·과일·잡화', 26, 13);
      g.strokeStyle = '#4e3a42'; g.strokeRect(0.5, 0.5, 95, 21);
    });
    plane(shop, 4.4, 1.0, mat('#ffffff', { map: sign }), 3.6, 4.2, -0.38);
    box(shop, 1.2, 0.8, 0.8, mat('#e2dfe6'), 6.0, 5.6, -1.4);                                    // 지붕 위 실외기
    // 줄무늬 차양
    const aw = tex(16, 8, (g) => { for (let x = 0; x < 16; x++) { g.fillStyle = (Math.floor(x / 2) % 2) ? '#f4f1ea' : '#3a6fc6'; g.fillRect(x, 0, 1, 8); } g.fillStyle = 'rgba(0,0,0,0)'; });
    aw.wrapS = T.RepeatWrapping; aw.repeat.set(3, 1);
    const awning = add(shop, new T.PlaneBufferGeometry(6.6, 1.5), mat('#ffffff', { map: aw }), 3.6, 3.0, 0.3, { rx: -0.7 });
    awning.castShadow = true;
    // 가게 앞: 냉장고, 가게 안, 창과 등, 냉동고, 의자와 고양이
    box(shop, 1.3, 2.4, 0.7, mat('#d8473a'), 1.0, 0, -0.1);
    const fridge = tex(12, 24, (g) => { g.fillStyle = '#a9cbd8'; g.fillRect(0, 0, 12, 24); const c = ['#e8574a', '#f2c14e', '#5fae6b', '#5a8fd6', '#f08fb0']; for (let y = 0; y < 5; y++) { g.fillStyle = '#7a6a70'; g.fillRect(0, 4 + y * 4, 12, 1); for (let x = 0; x < 6; x++) { g.fillStyle = c[(x + y) % 5]; g.fillRect(1 + x * 2, 1 + y * 4, 1, 3); } } });
    plane(shop, 1.05, 2.0, glow('#ffffff', { map: fridge }), 1.0, 1.25, 0.26, { noCast: true });
    const inside = tex(24, 24, (g) => { g.fillStyle = '#f2a65a'; g.fillRect(0, 0, 24, 24); g.fillStyle = '#c97a3a'; g.fillRect(0, 16, 24, 8); const c = ['#e8574a', '#f6d68c', '#ffffff', '#5a8fd6', '#5fae6b']; for (let s = 0; s < 3; s++) { g.fillStyle = '#8a4a2a'; g.fillRect(0, 4 + s * 5, 24, 1); for (let x = 1; x < 23; x += 2) { g.fillStyle = c[(x + s) % 5]; g.fillRect(x, 1 + s * 5, 1, 3); } } });
    plane(shop, 1.8, 2.3, glow('#ffffff', { map: inside }), 2.7, 1.15, -0.37, { noCast: true });
    plane(shop, 1.6, 1.4, mat('#86aebd', { roughness: 0.3 }), 4.8, 1.8, -0.37, { noCast: true });
    plane(shop, 0.6, 0.8, mat('#5fae6b'), 4.4, 1.9, -0.35, { noCast: true }); plane(shop, 0.5, 0.4, mat('#f2c14e'), 5.2, 2.1, -0.35, { noCast: true });
    ['#e8574a', '#f2c14e', '#5fae6b', '#f08fb0'].forEach((c, k) => add(shop, new T.SphereBufferGeometry(0.17, 7, 6), mat(c), 3.75, 2.5 - k * 0.36, 0.0));
    box(shop, 1.5, 0.95, 0.8, mat('#dfe9f2'), 4.9, 0, 0.1); box(shop, 1.52, 0.12, 0.82, mat('#4f86d6'), 4.9, 0.95, 0.1);
    add(shop, new T.CylinderBufferGeometry(0.24, 0.2, 0.06, 10), mat('#e0453c'), 2.7, 0.55, 0.5);
    for (const lx of [-0.15, 0.15]) for (const lz of [-0.15, 0.15]) box(shop, 0.04, 0.55, 0.04, mat('#e0453c'), 2.7 + lx, 0, 0.5 + lz);
    const cat = new T.Group(); shop.add(cat);
    const catB = add(cat, new T.SphereBufferGeometry(0.2, 8, 6), mat('#f0a35e'), 0, 0, 0); catB.scale.set(1.3, 0.65, 1);
    add(cat, new T.SphereBufferGeometry(0.11, 7, 6), mat('#f0a35e'), -0.24, 0.04, 0.08);
    add(cat, new T.ConeBufferGeometry(0.04, 0.07, 4), mat('#f0a35e'), -0.3, 0.15, 0.06); add(cat, new T.ConeBufferGeometry(0.04, 0.07, 4), mat('#f0a35e'), -0.2, 0.15, 0.1);
    const tail = add(cat, new T.CylinderBufferGeometry(0.03, 0.03, 0.35, 4), mat('#d07a3a'), 0.28, 0.12, 0, { rz: -0.6 });
    cat.position.set(2.7, 0.7, 0.5);

    // 화면 위쪽 밖의 나뭇가지 (보이지 않고 그림자만 떨어진다)
    const over = new T.InstancedMesh(leafGeo, mat('#4fa04a'), 160);
    for (let i = 0; i < 160; i++) {
      m4.makeRotationFromEuler(new T.Euler(r() * 3, r() * 3, r() * 3));
      m4.setPosition(6.5 + r() * 7, 9.5 + r() * 1.5, 10 + r() * 6);
      over.setMatrixAt(i, m4);
    }
    over.castShadow = true; scene.add(over);

    // ── 바닥: 보도와 골목길 ──
    const pave = TX.tiles('#a8a0a8', '#948c96', 2); pave.wrapS = pave.wrapT = T.RepeatWrapping; pave.repeat.set(10, 8);
    plane(scene, 40, 30, mat('#ffffff', { map: pave }), 0, 0, 10, { rx: -Math.PI / 2, noCast: true });

    // ── 주인공: 커피를 들고 선 뒷모습 ──
    const me = KIT.person(scene, { x: -0.6, z: 4.2, ry: Math.PI + 0.25 });
    add(me, new T.CylinderBufferGeometry(0.05, 0.04, 0.14, 7), mat('#ffffff'), -0.36, 0.88, 0.08);
    box(me, 0.34, 0.42, 0.16, mat('#3e8f9a'), 0, 1.0, -0.26);                                  // 가방
    const steam = [];
    for (let k = 0; k < 3; k++) steam.push(add(scene, new T.SphereBufferGeometry(0.04, 4, 3), glow('#ffffff', { transparent: true, opacity: 0.6 }), 0, 0, 0, { noCast: true }));

    // ── 빛 ──
    scene.add(new T.HemisphereLight('#bfe0ff', '#8aa070', 0.55));
    const sun = new T.DirectionalLight('#fff0d0', 1.05);
    sun.position.set(9, 14, 12); sun.target.position.set(0, 0, 0);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 });
    scene.add(sun); scene.add(sun.target);
    const fr = new T.PointLight('#bfe8ff', 0.4, 3, 2); fr.position.set(1.0, 1.3, 0.8); scene.add(fr);

    const camera = new T.PerspectiveCamera(52, 195 / 422, 0.1, 300);
    camera.position.set(0.2, 1.7, 17);
    camera.lookAt(0.3, 4.3, 0);

    function update(t) {
      clouds.forEach((c, k) => { c.position.x = -50 + ((k * 30 + t * (1.2 + k * 0.3)) % 100); });
      const c = t % 10, s = c < 5 ? 0 : c < 9 ? 2 : 1;
      sigs.forEach((m, k) => m.material.color.set(k === s ? ['#ff5a4e', '#ffc94a', '#5fd38a'][k] : '#2c2633'));
      tail.rotation.z = -0.6 + Math.sin(t * 1.4) * 0.4;
      steam.forEach((p, k) => { const u = (t * 0.35 + k / 3) % 1; const w = me.localToWorld(new T.Vector3(-0.36, 0.98 + u * 0.4, 0.08)); p.position.copy(w); p.position.x += Math.sin(u * 6 + k) * 0.05; p.material.opacity = (1 - u) * 0.7; });
      leaves.rotation.z = Math.sin(t * 0.6) * 0.003;
      over.position.x = Math.sin(t * 0.7) * 0.08; over.position.z = Math.sin(t * 0.5 + 1) * 0.05;                                          // 잎이 살짝 흔들려 그림자가 일렁인다
    }
    return { scene, camera, update };
  }

  root.PX3Scenes = root.PX3Scenes || {};
  root.PX3Scenes.alley = { build, clock: '08:12', place: '11월 14일 수 · 출근길' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
