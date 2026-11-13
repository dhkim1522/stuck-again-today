// C안 장면 4: 퇴근길 (19:40, 비 오는 저녁). 골목 편의점 앞.
(function (root) {
  'use strict';
  const T = root.THREE;
  const { mat, glow, tex, TX, KIT, add, box, plane, rng, shade, mirrorOf } = root.PX3;

  function storeFront() { // 가게 안을 그린 유리 너머 그림 (밝은 진열대)
    return tex(64, 32, (g) => {
      g.fillStyle = '#d9cfb8'; g.fillRect(0, 0, 64, 32);
      g.fillStyle = '#efe6cc'; g.fillRect(0, 0, 64, 4);
      g.fillStyle = '#b8ac94'; g.fillRect(0, 28, 64, 4);
      const r = rng(21);
      const cols = ['#e04855', '#fcd58e', '#3f78e0', '#4a8d5e', '#f28f80', '#ffffff', '#f0a03c'];
      for (let s = 0; s < 4; s++) {
        const y = 6 + s * 6;
        g.fillStyle = '#b5aba9'; g.fillRect(2, y + 4, 60, 1);
        for (let x = 3; x < 61; x += 2) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y + 1 + Math.floor(r() * 2), 1, 3 - Math.floor(r() * 2)); }
      }
    });
  }

  function build() {
    const scene = new T.Scene();
    scene.background = tex(4, 64, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 64);
      l.addColorStop(0, '#0f0d22'); l.addColorStop(0.55, '#2a2550'); l.addColorStop(1, '#5a3a6a');
      g.fillStyle = l; g.fillRect(0, 0, 4, 64);
    });
    scene.fog = new T.Fog('#2b2850', 14, 70);
    const world = new T.Group();
    scene.add(world);
    const r = rng(4);

    // ── 먼 도시 ──
    KIT.skyline(world, { z0: -28, z1: -70, x0: -45, x1: 45, n: 46, lit: 0.32, seed: 11, wall: '#2c2848', dark: '#17142c', hMin: 10, hMax: 40 });

    // ── 편의점 건물 ──
    const brick = TX.brick('#6b3a3a', '#3a2a30', 3); brick.wrapS = brick.wrapT = T.RepeatWrapping; brick.repeat.set(3, 3);
    box(world, 5.6, 6.4, 5, mat('#ffffff', { map: brick }), 0, 3.6, -3.6);                     // 위층
    const upWin = TX.windows(4, 3, 0.6, 31, { wall: '#5a3434', dark: '#1e1626' });
    plane(world, 4.6, 4.4, glow('#ffffff', { map: upWin }), 0, 6.8, -1.08, { noCast: true });
    box(world, 5.6, 0.25, 5.2, mat('#3a3448'), 0, 3.4, -3.5);                                  // 처마 띠
    // 간판
    const sign = tex(128, 18, (g) => {
      g.fillStyle = '#1f8a86'; g.fillRect(0, 0, 128, 18);
      g.fillStyle = '#f0a03c'; g.fillRect(0, 13, 128, 3);
      g.fillStyle = '#e04855'; g.fillRect(0, 16, 128, 2);
      g.fillStyle = '#ffffff'; g.font = '11px G11, sans-serif'; g.textBaseline = 'top'; g.fillText('하루마트', 8, 1);
      g.fillStyle = '#fff1a8'; g.fillRect(70, 3, 18, 8); g.fillStyle = '#1f8a86'; g.font = '9px G9, sans-serif'; g.fillText('24', 73, 2);
      g.fillStyle = '#d4f2ee'; g.font = '9px G9, sans-serif'; g.fillText('편의점', 96, 2);
    });
    plane(world, 5.4, 0.76, glow('#ffffff', { map: sign }), 0, 3.02, -1.02, { noCast: true });
    // 1층: 유리창 너머 가게 안
    box(world, 5.6, 2.62, 4.6, mat('#e9e4dc'), 0, 0, -3.6);                                     // 가게 몸통
    const inside = new T.Group(); world.add(inside);
    plane(inside, 5.0, 2.3, glow('#ffffff', { map: storeFront() }), 0, 1.25, -3.2, { noCast: true });
    box(inside, 1.6, 0.9, 0.5, mat('#d4cbbf'), 1.4, 0, -2.2);                                   // 계산대
    KIT.person(inside, { coat: '#3f78e0', x: 1.4, z: -2.6, scale: 0.95, phones: false, hair: '#3a2a22' }); // 점원
    for (const sx of [-1.8, -0.6]) {                                                             // 진열대
      box(inside, 0.7, 1.4, 1.6, mat('#ece5d6'), sx, 0, -2.6);
      for (let k = 0; k < 4; k++) box(inside, 0.72, 0.18, 1.62, mat(['#e04855', '#fcd58e', '#3f78e0', '#4a8d5e'][(k + (sx > 0 ? 1 : 0)) % 4]), sx, 0.25 + k * 0.3, -2.6, { noCast: true });
    }
    for (const lx of [-1.5, 0, 1.5]) plane(inside, 0.9, 0.12, glow('#fffbe6'), lx, 2.5, -2.4, { rx: Math.PI / 2, noCast: true });
    plane(world, 5.2, 2.4, new T.MeshStandardMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.16, roughness: 0.1, side: T.DoubleSide }), 0, 1.3, -1.05, { noCast: true }); // 유리
    for (const fx of [-2.62, -0.9, 0.9, 2.62]) box(world, 0.1, 2.5, 0.1, mat('#d4cbbf'), fx, 0, -1.05);
    box(world, 5.4, 0.1, 0.1, mat('#d4cbbf'), 0, 2.48, -1.05);
    box(world, 5.4, 0.18, 0.2, mat('#8a8494'), 0, 0, -1.0);
    // 문 앞 매트, 우산꽂이, 입간판, 자판기, 쓰레기통
    plane(world, 1.1, 0.6, mat('#2e6b58'), -0.2, 0.012, -0.55, { rx: -Math.PI / 2, noCast: true });
    add(world, new T.CylinderBufferGeometry(0.18, 0.16, 0.6, 8), mat('#8a8494'), -2.2, 0.3, -0.65);
    for (let k = 0; k < 3; k++) add(world, new T.CylinderBufferGeometry(0.02, 0.02, 0.9, 4), mat(['#e04855', '#3f78e0', '#fcd58e'][k]), -2.25 + k * 0.05, 0.75, -0.65, { rz: -0.15 + k * 0.12 });
    const board = tex(16, 20, (g) => { g.fillStyle = '#1e1a38'; g.fillRect(0, 0, 16, 20); g.fillStyle = '#ece5d6'; g.fillRect(2, 3, 12, 1); g.fillRect(2, 7, 9, 1); g.fillStyle = '#fcd58e'; g.fillRect(2, 11, 12, 1); g.fillRect(2, 15, 7, 1); });
    add(world, new T.BoxBufferGeometry(0.55, 0.8, 0.05), mat('#ffffff', { map: board }), 1.0, 0.42, 0.1, { rx: -0.12 });
    const vend = tex(16, 32, (g) => {
      g.fillStyle = '#e04855'; g.fillRect(0, 0, 16, 32);
      g.fillStyle = '#d4f2ee'; g.fillRect(2, 3, 12, 15);
      const c = ['#3f78e0', '#fcd58e', '#e04855', '#4a8d5e', '#ffffff'];
      for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { g.fillStyle = c[(x + y * 2) % 5]; g.fillRect(3 + x * 3, 4 + y * 5, 2, 4); }
      g.fillStyle = '#1e1a38'; g.fillRect(3, 22, 10, 4); g.fillStyle = '#79b06a'; g.fillRect(4, 20, 2, 1);
    });
    box(world, 0.85, 1.85, 0.7, mat('#e04855'), 2.35, 0, -0.6);
    plane(world, 0.78, 1.7, glow('#ffffff', { map: vend }), 2.35, 0.95, -0.24, { noCast: true });
    add(world, new T.CylinderBufferGeometry(0.22, 0.2, 0.75, 8), mat('#2e6b58'), 3.05, 0.38, -0.5);
    add(world, new T.CylinderBufferGeometry(0.22, 0.2, 0.75, 8), mat('#3f78e0'), 3.5, 0.38, -0.5);

    // ── 왼쪽 건물 (치킨집) ──
    const brick2 = TX.brick('#4b3a5a', '#2a2238', 8); brick2.wrapS = brick2.wrapT = T.RepeatWrapping; brick2.repeat.set(4, 6);
    box(world, 6, 11, 6, mat('#ffffff', { map: brick2 }), -5.9, 0, -3.2);
    const w2 = TX.windows(5, 6, 0.45, 41, { wall: '#3a2e4c', dark: '#16122a' });
    plane(world, 5, 8, glow('#ffffff', { map: w2 }), -5.9, 6.6, -0.18, { noCast: true });
    const chicken = tex(10, 32, (g) => {
      g.fillStyle = '#1e1a38'; g.fillRect(0, 0, 10, 32);
      g.strokeStyle = '#ff6b9a'; g.strokeRect(0.5, 0.5, 9, 31);
      g.fillStyle = '#ffd1e0'; g.font = '9px G9, sans-serif'; g.textBaseline = 'top';
      g.fillText('치', 1, 2); g.fillText('킨', 1, 12); g.fillText('호', 1, 22);
    });
    plane(world, 0.62, 2.0, glow('#ffffff', { map: chicken }), -3.25, 4.4, 0.05, { noCast: true });
    box(world, 0.06, 0.06, 0.4, mat('#2a2233'), -3.25, 5.3, -0.12);
    const shutter = tex(16, 16, (g) => { g.fillStyle = '#7a7286'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#5a5268'; for (let y = 0; y < 16; y += 2) g.fillRect(0, y, 16, 1); });
    plane(world, 3.4, 2.4, mat('#ffffff', { map: shutter }), -5.0, 1.2, -0.18);
    // ── 오른쪽 건물 (호프집) ──
    const plaster = TX.plaster('#8f8798', 13); plaster.wrapS = plaster.wrapT = T.RepeatWrapping; plaster.repeat.set(3, 4);
    box(world, 6, 9, 6, mat('#ffffff', { map: plaster }), 5.9, 0, -3.4);
    const w3 = TX.windows(4, 4, 0.5, 51, { wall: '#6a6278', dark: '#1e1a30' });
    plane(world, 4.2, 4.8, glow('#ffffff', { map: w3 }), 5.6, 5.4, -0.38, { noCast: true });
    const pub = tex(32, 16, (g) => {
      g.fillStyle = '#ffb35a'; g.fillRect(0, 0, 32, 16);
      g.fillStyle = '#8a3a1a'; for (let x = 2; x < 30; x += 7) g.fillRect(x, 0, 1, 16);
      g.fillStyle = '#5f2f30'; g.fillRect(4, 9, 6, 4); g.fillRect(20, 8, 5, 5);
    });
    plane(world, 2.6, 1.4, glow('#ffffff', { map: pub }), 5.2, 1.3, -0.38, { noCast: true });
    for (let k = 0; k < 2; k++) {
      add(world, new T.SphereBufferGeometry(0.22, 8, 6), glow('#ff5a4e'), 3.7 + k * 0.6, 2.7, -0.2, { noCast: true });
    }

    // ── 전봇대, 전깃줄 ──
    KIT.pole(world, -2.4, 1.6, 9);
    KIT.wire(world, [-3.0, 8.5, 1.6], [-9, 9.5, -3], 0.4);
    KIT.wire(world, [-1.8, 8.5, 1.6], [9, 8.2, -2], 0.9);
    KIT.wire(world, [-2.1, 8.5, 1.6], [6, 7.6, -0.5], 0.6);
    // 가로등
    add(world, new T.CylinderBufferGeometry(0.06, 0.07, 4.6, 6), mat('#4a4652'), 3.6, 2.3, 1.2);
    box(world, 0.7, 0.08, 0.12, mat('#4a4652'), 3.3, 4.55, 1.2);
    box(world, 0.34, 0.1, 0.2, glow('#fff1b8'), 3.0, 4.45, 1.2, { noCast: true });

    // ── 바닥 (젖어서 위 장면이 비친다) ──
    const mirror = mirrorOf(world);
    scene.add(mirror);
    const side = TX.tiles('#5a5468', '#3e3a4c', 2); side.repeat.set(10, 4);
    plane(scene, 20, 4.2, new T.MeshStandardMaterial({ map: side, transparent: true, opacity: 0.8, roughness: 0.6, side: T.DoubleSide }), 0, 0.0, 0.9, { rx: -Math.PI / 2, noCast: true });
    plane(scene, 20, 0.25, mat('#8a8494'), 0, 0.12, 3.0, { noCast: true });                    // 연석
    plane(scene, 30, 20, new T.MeshStandardMaterial({ color: '#2a2838', transparent: true, opacity: 0.8, roughness: 0.55, side: T.DoubleSide }), 0, -0.02, 13, { rx: -Math.PI / 2, noCast: true });
    for (let x = -14; x < 14; x += 3.2) plane(scene, 1.6, 0.14, glow('#b5aba9', { transparent: true, opacity: 0.55 }), x, -0.005, 7.6, { rx: -Math.PI / 2, noCast: true }); // 차선

    // ── 사람: 우산 쓰고 가게로 가는 주인공 (뒷모습) ──
    const me = KIT.person(scene, { x: 0.55, z: 3.6, ry: Math.PI });
    const umb = KIT.umbrella(scene, 0.62, 2.15, 3.55, '#3a6fc6');
    umb.rotation.z = -0.12;
    // 맞은편에서 오는 사람
    const other = KIT.person(scene, { x: -1.7, z: 1.8, ry: 0.4, coat: '#5a5268', pants: '#2a2233', phones: false, scale: 0.97 });
    const umb2 = KIT.umbrella(scene, -1.7, 2.1, 1.8, '#e8e2dc');

    // ── 택시 ──
    const taxi = KIT.car(scene, { body: '#f2a516', taxi: true, ry: Math.PI / 2, x: -12, z: 6.3 });
    const head = new T.SpotLight('#fff1c8', 2.2, 16, 0.5, 0.6);
    head.position.set(0, 0.6, 2.2); head.target.position.set(0, 0, 9); taxi.add(head); taxi.add(head.target);

    // ── 빛 ──
    scene.add(new T.HemisphereLight('#5a5a9a', '#241c30', 0.6));
    const fill = new T.DirectionalLight('#8a90d0', 0.45); fill.position.set(2, 4, 20); scene.add(fill); // 카메라 쪽에서 오는 약한 빛 (겉옷 색이 보이게)
    const shop = new T.PointLight('#ffe8c4', 1.6, 12, 1.6); shop.position.set(0, 2.2, -0.2); scene.add(shop);
    const sg = new T.PointLight('#4fd0c8', 0.8, 6, 2); sg.position.set(0, 3.0, 0.2); scene.add(sg);
    const neon = new T.PointLight('#ff6b9a', 1.1, 6, 2); neon.position.set(-3.2, 4.4, 0.6); scene.add(neon);
    const lamp = new T.PointLight('#ffd89a', 1.4, 9, 1.6); lamp.position.set(3.0, 4.3, 1.3); scene.add(lamp);
    const vendL = new T.PointLight('#bfe8ff', 0.7, 4, 2); vendL.position.set(2.35, 1.2, 0.3); scene.add(vendL);
    const lantern = new T.PointLight('#ff6a4a', 0.8, 5, 2); lantern.position.set(4.0, 2.6, 0.4); scene.add(lantern);

    // ── 비와 튀는 물방울 ──
    const rain = KIT.rain(scene, { n: 850, x0: -8, x1: 8, y1: 14, z0: 2, z1: 15, len: 0.4, speed: 12, seed: 3, color: '#7d8cc4' });
    const splashN = 60, sp = new Float32Array(splashN * 3);
    const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(sp, 3));
    scene.add(new T.Points(sgeo, new T.PointsMaterial({ color: '#c8d8ff', size: 1, sizeAttenuation: false })));

    const camera = new T.PerspectiveCamera(50, 195 / 422, 0.1, 200);
    camera.position.set(0.2, 2.0, 19);
    camera.lookAt(0, 4.1, 0);

    function update(t) {
      rain.update(t);
      const sr = rng(Math.floor(t * 12));
      for (let i = 0; i < splashN; i++) sp.set([-7 + sr() * 14, 0.03, -0.6 + sr() * 13], i * 3);
      sgeo.attributes.position.needsUpdate = true;
      const c = Math.min(1, (t % 16) / 3.2);                                           // 16초마다 3초 동안 지나간다
      taxi.position.x = -14 + c * 28;
      head.intensity = taxi.position.x > -7 && taxi.position.x < 7 ? 2.2 : 0;
      mirror.position.x = Math.sin(t * 2.7) * 0.03 + Math.sin(t * 5.3) * 0.015;      // 물웅덩이 일렁임
      neon.intensity = (Math.floor(t * 6) % 23 === 0) ? 0.1 : 1.1;                    // 간판이 가끔 깜빡
      sg.intensity = 0.8 + Math.sin(t * 3) * 0.1;
      const step = Math.floor(t * 2) % 2;                                                 // 걸음
      me.position.y = step * 0.02; umb.position.y = 2.15 + step * 0.02;
      other.position.z = 1.8 + ((t * 0.35) % 3); umb2.position.z = other.position.z;
    }
    return { scene, camera, update };
  }

  root.PX3Scenes = root.PX3Scenes || {};
  root.PX3Scenes.rain = { build, clock: '19:40', place: '11월 14일 수 · 퇴근길' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
