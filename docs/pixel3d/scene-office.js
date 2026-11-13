// C안 장면 3: 회사 (13:20, 낮). 창가 자리, 모니터 옆에 몰래 세운 폰의 주식 차트.
// 블라인드 사이로 들어온 햇빛이 책상과 사람 위에 줄무늬 그림자를 만든다.
(function (root) {
  'use strict';
  const T = root.THREE;
  const { mat, glow, tex, TX, KIT, add, box, plane, rng } = root.PX3;

  function phoneTex() {
    const c = document.createElement('canvas'); c.width = 12; c.height = 22;
    const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    return { t, draw(time) {
      const g = c.getContext('2d');
      g.fillStyle = '#151228'; g.fillRect(0, 0, 12, 22);
      g.fillStyle = '#c3c0ea'; g.fillRect(1, 1, 6, 1);
      g.fillStyle = '#ff6b6b'; g.fillRect(1, 3, 5, 2);
      let v = 14; const r = rng(9);
      for (let i = 0; i < 9; i++) { const nv = i === 8 ? 8 - Math.round(Math.sin(time * 1.3) + 1) : Math.max(6, Math.min(18, v + Math.round((r() - 0.55) * 4))); g.fillStyle = '#ff6b6b'; g.fillRect(1 + i, Math.min(v, nv), 1, Math.max(1, Math.abs(nv - v))); v = nv; }
      g.fillStyle = '#e04855'; g.fillRect(1, 19, 4, 2); g.fillStyle = '#3f78e0'; g.fillRect(7, 19, 4, 2);
      t.needsUpdate = true;
    } };
  }

  function build() {
    const scene = new T.Scene();
    scene.background = tex(4, 64, (g) => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#5aa0dc'); l.addColorStop(0.6, '#a8d2ec'); l.addColorStop(1, '#e2f0f2'); g.fillStyle = l; g.fillRect(0, 0, 4, 64); });
    scene.fog = new T.Fog('#c4dcec', 30, 160);

    // 창밖 빌딩숲 (낮)
    KIT.skyline(scene, { z0: -40, z1: -160, x0: -80, x1: 80, n: 100, lit: 0, unlit: true, seed: 44, wall: '#e6e8f0', dark: '#a8cce6', hMin: 10, hMax: 70 });
    const cloud = tex(48, 16, (g) => { g.fillStyle = '#ffffff'; [[10, 10, 6], [20, 7, 8], [32, 8, 7], [40, 11, 5]].forEach((b) => { g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); }); g.fillStyle = '#d4e0f2'; g.fillRect(4, 13, 40, 3); });
    const clouds = [];
    for (let k = 0; k < 3; k++) clouds.push(add(scene, new T.PlaneBufferGeometry(40, 13), glow('#ffffff', { map: cloud, transparent: true, alphaTest: 0.5, fog: false }), -30 + k * 30, 55 + k * 10, -150, { noCast: true }));

    const room = new T.Group(); scene.add(room);
    // 바닥, 천장, 창틀
    const carpet = tex(16, 16, (g) => { g.fillStyle = '#5a6278'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#525a70'; for (let i = 0; i < 16; i += 4) g.fillRect(i, 0, 1, 16); });
    carpet.wrapS = carpet.wrapT = T.RepeatWrapping; carpet.repeat.set(6, 6);
    plane(room, 10, 10, mat('#ffffff', { map: carpet }), 0, 0, 2, { rx: -Math.PI / 2, noCast: true });
    box(room, 10, 0.1, 10, glow('#e8e6ee'), 0, 3.2, 2, { noCast: true });
    for (const lx of [-1.5, 1.5]) box(room, 1.2, 0.04, 0.3, glow('#fffbe6'), lx, 3.16, 1.0, { noCast: true });
    for (let x = -4; x <= 4; x += 1.6) box(room, 0.1, 3.2, 0.14, mat('#8a8494'), x, 0, -2.3);  // 창 기둥
    box(room, 10, 0.5, 0.3, mat('#d4cbbf'), 0, 0, -2.25);                                        // 창 아래
    box(room, 10, 0.12, 0.2, mat('#8a8494'), 0, 0.5, -2.2);
    // 블라인드 (위쪽 절반만 내려옴)
    const slats = new T.Group(); room.add(slats);
    for (let y = 2.3; y < 3.15; y += 0.09) box(slats, 9.6, 0.02, 0.08, mat('#f4efe4'), 0, y, -2.05, { rx: 0.35 });
    // 책상과 칸막이
    box(room, 1.9, 0.06, 0.9, mat('#d8cfc0'), 0, 0.74, -1.25);
    box(room, 0.06, 0.74, 0.8, mat('#b5aba9'), -0.9, 0, -1.25); box(room, 0.06, 0.74, 0.8, mat('#b5aba9'), 0.9, 0, -1.25);
    const fabric = tex(8, 8, (g) => { g.fillStyle = '#7a86a8'; g.fillRect(0, 0, 8, 8); g.fillStyle = '#6e7a9c'; g.fillRect(0, 0, 8, 1); g.fillRect(0, 4, 8, 1); });
    fabric.wrapS = fabric.wrapT = T.RepeatWrapping; fabric.repeat.set(3, 3);
    box(room, 0.06, 1.25, 1.4, mat('#ffffff', { map: fabric }), -1.0, 0, -0.9);
    box(room, 0.06, 1.25, 1.4, mat('#ffffff', { map: fabric }), 1.0, 0, -0.9);
    // 옆자리 동료 (칸막이 너머 머리만)
    add(room, new T.SphereBufferGeometry(0.17, 7, 6), mat('#3a2a22'), -1.7, 1.33, -0.9);
    add(room, new T.SphereBufferGeometry(0.17, 7, 6), mat('#6b4a3a'), 1.75, 1.36, -1.2);
    // 모니터 (엑셀)
    const xl = tex(32, 20, (g) => { g.fillStyle = '#f4f6f2'; g.fillRect(0, 0, 32, 20); g.fillStyle = '#2f8a5a'; g.fillRect(0, 0, 32, 3); g.fillStyle = '#c8d4c4'; for (let x = 0; x < 32; x += 6) g.fillRect(x, 3, 1, 17); for (let y = 5; y < 20; y += 2) g.fillRect(0, y, 32, 1); g.fillStyle = '#4a8d5e'; g.fillRect(7, 8, 4, 1); g.fillRect(13, 12, 5, 1); });
    box(room, 0.78, 0.48, 0.05, mat('#2a2233'), -0.05, 0.98, -1.55);
    plane(room, 0.72, 0.42, glow('#ffffff', { map: xl }), -0.05, 1.22, -1.52, { noCast: true });
    box(room, 0.06, 0.2, 0.05, mat('#3a3348'), -0.05, 0.78, -1.55);
    box(room, 0.5, 0.03, 0.17, mat('#d4cbbf'), -0.05, 0.78, -1.05);
    // 모니터 옆에 몰래 세운 폰
    const ph = phoneTex();
    box(room, 0.1, 0.18, 0.015, mat('#151228'), 0.48, 0.79, -1.3, { rx: -0.2 });
    plane(room, 0.085, 0.16, glow('#ffffff', { map: ph.t }), 0.48, 0.88, -1.287, { rx: -0.2, noCast: true });
    // 서류 더미, 화분, 머그잔, 명패
    for (let k = 0; k < 6; k++) box(room, 0.32, 0.03, 0.24, mat(k % 2 ? '#ece5d6' : '#f8f4ea'), -0.62, 0.77 + k * 0.03, -1.3, { ry: (k % 3) * 0.06 });
    add(room, new T.CylinderBufferGeometry(0.08, 0.06, 0.12, 7), mat('#ece5d6'), 0.7, 0.83, -1.55);
    for (let k = 0; k < 5; k++) add(room, new T.ConeBufferGeometry(0.03, 0.3, 4), mat('#4a8d5e'), 0.7 + Math.cos(k * 1.3) * 0.04, 1.02, -1.55 + Math.sin(k * 1.3) * 0.04, { rz: Math.cos(k * 1.3) * 0.3, rx: Math.sin(k * 1.3) * 0.3 });
    add(room, new T.CylinderBufferGeometry(0.045, 0.045, 0.1, 8), mat('#3f78e0'), 0.32, 0.82, -1.0);
    // 의자와 주인공 (뒷모습, 앉음). 회사에서는 헤드폰을 목에 건다.
    box(room, 0.52, 0.06, 0.5, mat('#2a2233'), 0, 0.46, -0.45);
    box(room, 0.5, 0.42, 0.07, mat('#2a2233'), 0, 0.52, -0.2);
    const me = KIT.person(room, { x: 0, z: -0.5, ry: Math.PI, seated: true, phones: false });
    me.position.y = -0.3;
    add(me, new T.TorusBufferGeometry(0.16, 0.025, 4, 10), mat('#e04855'), 0, 1.55, 0, { rx: Math.PI / 2 });
    const hands = [add(room, new T.BoxBufferGeometry(0.08, 0.04, 0.1), mat('#f0c4a4'), -0.12, 0.81, -1.02), add(room, new T.BoxBufferGeometry(0.08, 0.04, 0.1), mat('#f0c4a4'), 0.06, 0.81, -1.02)];
    // 지나가는 부장 (앞쪽, 크게 지나간다)
    const boss = KIT.person(scene, { x: -4, z: 1.2, ry: Math.PI / 2, coat: '#2d3558', pants: '#22283f', hair: '#2a2626', phones: false, scale: 1.05 });

    // 빛: 블라인드 사이 햇빛
    scene.add(new T.HemisphereLight('#f0f4ff', '#9a8a7a', 0.95));
    const fill = new T.DirectionalLight('#fff6ea', 0.35); fill.position.set(0, 4, 10); scene.add(fill);
    const sun = new T.DirectionalLight('#fff2d6', 1.35);
    sun.position.set(1.5, 22, -12); sun.target.position.set(0, 0, -0.5);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
    scene.add(sun); scene.add(sun.target);
    const mon = new T.PointLight('#e6f2ff', 0.4, 2.5, 2); mon.position.set(0, 1.2, -1.2); scene.add(mon);

    const camera = new T.PerspectiveCamera(46, 195 / 422, 0.05, 400);
    camera.position.set(0.1, 1.6, 3.6);
    camera.lookAt(0, 1.3, -2);

    function update(t) {
      ph.draw(t);
      clouds.forEach((c, k) => { c.position.x = -70 + ((k * 45 + t * (1.5 + k * 0.4)) % 140); });
      const typing = Math.floor(t * 8) % 2;
      hands[0].position.y = 0.81 + (typing ? 0.015 : 0); hands[1].position.y = 0.81 + (typing ? 0 : 0.015);
      const c = (t % 12) / 12;                                                        // 12초마다 부장이 지나간다
      boss.position.x = c < 0.35 ? -4 + (c / 0.35) * 8 : 6;
      boss.position.y = Math.floor(t * 3) % 2 ? 0.02 : 0;
      slats.position.y = Math.sin(t * 0.4) * 0.004;                                    // 블라인드가 살짝 흔들린다
    }
    return { scene, camera, update };
  }

  root.PX3Scenes = root.PX3Scenes || {};
  root.PX3Scenes.office = { build, clock: '13:20', place: '11월 14일 수 · 회사' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
