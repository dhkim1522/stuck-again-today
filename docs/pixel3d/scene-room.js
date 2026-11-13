// C안 장면 1: 방안 (20:35, 밤). 자취방 책상과 창밖 야경.
(function (root) {
  'use strict';
  const T = root.THREE;
  const { mat, glow, tex, TX, KIT, add, box, plane, rng } = root.PX3;

  function chartTex() {
    const c = document.createElement('canvas'); c.width = 48; c.height = 30;
    const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    return { t, draw(time) {
      const g = c.getContext('2d');
      g.fillStyle = '#12102a'; g.fillRect(0, 0, 48, 30);
      g.fillStyle = '#231e44'; for (let y = 4; y < 26; y += 5) g.fillRect(1, y, 34, 1);
      let v = 14; const r = rng(5);
      for (let i = 0; i < 8; i++) {
        let nv = v + Math.round((r() - 0.42) * 6);
        if (i === 7) nv = v - 2 - Math.round(Math.sin(time * 1.1) * 2 + 1);
        nv = Math.max(4, Math.min(24, nv));
        const up = nv < v;
        g.fillStyle = up ? '#ff6b6b' : '#62a2ff';
        g.fillRect(2 + i * 4, Math.min(v, nv), 2, Math.max(1, Math.abs(nv - v)));
        v = nv;
      }
      for (let k = 0; k < 6; k++) { g.fillStyle = k < 3 ? '#2b4fb0' : '#b02f45'; g.fillRect(38, 3 + k * 4, 2 + ((k * 7 + Math.floor(time * 2)) % 7), 2); }
      g.fillStyle = '#c3c0ea'; g.fillRect(2, 27, 10, 2); g.fillStyle = '#ff6b6b'; g.fillRect(14, 27, 8, 2);
      t.needsUpdate = true;
    } };
  }

  function build() {
    const scene = new T.Scene();
    scene.background = tex(4, 64, (g) => {
      const l = g.createLinearGradient(0, 0, 0, 64);
      l.addColorStop(0, '#120f2a'); l.addColorStop(0.3, '#2f2560'); l.addColorStop(0.44, '#7a3a78'); l.addColorStop(0.52, '#e2707c'); l.addColorStop(0.58, '#f6b07a'); l.addColorStop(1, '#f6b07a');
      g.fillStyle = l; g.fillRect(0, 0, 4, 64);
    });
    scene.fog = new T.Fog('#8a4a7a', 40, 160);
    const r = rng(2);

    // ── 창밖: 도시와 고가 선로, 달 ──
    KIT.skyline(scene, { z0: -70, z1: -150, x0: -70, x1: 70, n: 110, lit: 0.3, seed: 21, wall: '#3a2c5a', dark: '#1e1838', hMin: 3, hMax: 11 });
    add(scene, new T.CircleBufferGeometry(1.6, 16), glow('#fdf0b8'), 6, 13, -60, { noCast: true });
    add(scene, new T.CircleBufferGeometry(1.5, 16), glow('#2f2560'), 6.7, 13.3, -59.9, { noCast: true }); // 초승달
    box(scene, 120, 0.5, 1.2, mat('#2a2248'), 0, 0.6, -40, { noCast: true });
    const trainWin = tex(32, 4, (g) => { g.fillStyle = '#6258a0'; g.fillRect(0, 0, 32, 4); g.fillStyle = '#fdf0b8'; for (let x = 1; x < 32; x += 4) g.fillRect(x, 1, 2, 2); });
    const train = new T.Group(); scene.add(train);
    for (let k = 0; k < 4; k++) box(train, 5.4, 1.1, 1.0, glow('#ffffff', { map: trainWin }), k * 5.6, 1.1, -40, { noCast: true });

    // ── 방 ──
    const room = new T.Group(); scene.add(room);
    const wall = tex(16, 16, (g) => { g.fillStyle = '#cdbfae'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#c4b6a4'; g.fillRect(3, 5, 2, 1); g.fillRect(11, 12, 1, 1); g.fillRect(8, 2, 1, 1); }); wall.wrapS = wall.wrapT = T.RepeatWrapping; wall.repeat.set(6, 6);
    const wm = mat('#ffffff', { map: wall });
    box(room, 4.4, 1.05, 0.12, wm, 0, 0, -1.55);                  // 창 아래
    box(room, 4.4, 2.4, 0.12, wm, 0, 2.2, -1.55);                 // 창 위
    box(room, 1.35, 1.2, 0.12, wm, -1.53, 1.05, -1.55);           // 창 왼쪽
    box(room, 1.35, 1.2, 0.12, wm, 1.53, 1.05, -1.55);            // 창 오른쪽
    box(room, 0.12, 4.6, 6, wm, -2.2, 0, 1.4); box(room, 0.12, 4.6, 6, wm, 2.2, 0, 1.4);
    const wood = tex(16, 16, (g) => { g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#6f4a31'; for (let y = 0; y < 16; y += 4) g.fillRect(0, y, 16, 1); g.fillStyle = '#9c6a44'; g.fillRect(3, 1, 5, 1); g.fillRect(10, 9, 4, 1); g.fillStyle = '#6f4a31'; g.fillRect(7, 4, 1, 4); g.fillRect(12, 12, 1, 4); });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(4, 6);
    plane(room, 4.4, 6, mat('#ffffff', { map: wood }), 0, 0, 1.4, { rx: -Math.PI / 2, noCast: true });
    box(room, 4.4, 0.1, 0.04, mat('#6f4a31'), 0, 0, -1.48);       // 걸레받이
    // 창틀
    const frame = mat('#7a4a32');
    box(room, 1.9, 0.07, 0.16, frame, 0, 1.03, -1.5); box(room, 1.9, 0.07, 0.16, frame, 0, 2.18, -1.5);
    box(room, 0.07, 1.2, 0.16, frame, -0.93, 1.03, -1.5); box(room, 0.07, 1.2, 0.16, frame, 0.93, 1.03, -1.5); box(room, 0.05, 1.2, 0.12, frame, 0, 1.03, -1.5);
    box(room, 2.1, 0.06, 0.3, mat('#9c6a44'), 0, 1.0, -1.42);     // 창턱
    add(room, new T.CylinderBufferGeometry(0.06, 0.05, 0.1, 6), mat('#b5573a'), -0.6, 1.11, -1.42);
    add(room, new T.CylinderBufferGeometry(0.03, 0.03, 0.16, 5), mat('#4a8d5e'), -0.6, 1.22, -1.42);
    // 커튼 (주름)
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) box(room, 0.1, 1.55, 0.06, mat(k % 2 ? '#6c8ea6' : '#86a7bc'), side * (0.98 + k * 0.08), 0.75, -1.4 + (k % 2) * 0.05);
    // 꼬마전구
    const bulbs = [];
    for (let k = 0; k < 9; k++) {
      const x = -1.3 + k * 0.33, y = 2.32 - Math.sin((k / 8) * Math.PI) * 0.12;
      const b = add(room, new T.SphereBufferGeometry(0.035, 5, 4), glow(['#fcd58e', '#f28f80', '#96d6d8'][k % 3]), x, y, -1.44, { noCast: true });
      bulbs.push(b);
    }
    // 벽 소품: 달력, 액자, 시계, 선반과 책, 옷걸이의 정장
    const cal = tex(10, 12, (g) => { g.fillStyle = '#ece5d6'; g.fillRect(0, 0, 10, 12); g.fillStyle = '#e04855'; g.fillRect(0, 0, 10, 3); g.fillStyle = '#948a94'; for (let y = 4; y < 12; y += 2) for (let x = 1; x < 10; x += 2) g.fillRect(x, y, 1, 1); g.strokeStyle = '#e04855'; g.strokeRect(6.5, 9.5, 2, 2); });
    plane(room, 0.3, 0.38, mat('#ffffff', { map: cal }), -0.62, 2.72, -1.48, { noCast: true });
    box(room, 0.36, 0.28, 0.03, mat('#5c3929'), -0.2, 2.62, -1.5); plane(room, 0.3, 0.22, mat('#58a8bd'), -0.2, 2.76, -1.47, { noCast: true }); plane(room, 0.3, 0.1, mat('#4a8d5e'), -0.2, 2.69, -1.46, { noCast: true });
    add(room, new T.CircleBufferGeometry(0.14, 12), mat('#ece5d6'), 0.35, 2.85, -1.47, { noCast: true }); box(room, 0.01, 0.1, 0.01, mat('#2a2233'), 0.35, 2.85, -1.45); box(room, 0.07, 0.01, 0.01, mat('#2a2233'), 0.38, 2.85, -1.45);
    box(room, 0.7, 0.04, 0.2, mat('#7a4a32'), 0.85, 2.55, -1.4);
    for (let k = 0; k < 6; k++) box(room, 0.07, 0.2 + (k % 3) * 0.04, 0.16, mat(['#e04855', '#e8b96e', '#3f78e0', '#4a8d5e', '#ece5d6', '#84407a'][k]), 0.58 + k * 0.08, 2.59, -1.4);
    add(room, new T.SphereBufferGeometry(0.08, 6, 5), mat('#4a8d5e'), 1.12, 2.68, -1.4); add(room, new T.CylinderBufferGeometry(0.06, 0.05, 0.1, 6), mat('#b5573a'), 1.12, 2.62, -1.4);
    box(room, 0.4, 0.62, 0.06, mat('#2d3558'), 1.25, 1.55, -1.38);      // 커튼 옆에 걸린 정장
    box(room, 0.05, 0.34, 0.02, mat('#e04855'), 1.25, 1.85, -1.34);       // 넥타이
    box(room, 0.14, 0.2, 0.01, mat('#ece5d6'), -1.22, 1.6, -1.36); box(room, 0.14, 0.05, 0.012, mat('#3f78e0'), -1.22, 1.75, -1.355); // 사원증

    // ── 책상 ──
    const deskM = mat('#b98654');
    box(room, 2.3, 0.06, 0.8, deskM, 0, 0.72, -1.05);
    box(room, 0.6, 0.72, 0.75, mat('#9a6b45'), -0.82, 0, -1.05);          // 서랍
    box(room, 0.05, 0.72, 0.7, deskM, 1.1, 0, -1.05);
    // 모니터
    const ch = chartTex();
    box(room, 0.78, 0.5, 0.05, mat('#2a2233'), 0, 0.98, -1.3);
    plane(room, 0.72, 0.44, glow('#ffffff', { map: ch.t }), 0, 1.23, -1.27, { noCast: true });
    box(room, 0.06, 0.2, 0.05, mat('#3a3348'), 0, 0.78, -1.3);
    box(room, 0.3, 0.02, 0.18, mat('#3a3348'), 0, 0.78, -1.3);
    box(room, 0.5, 0.03, 0.16, mat('#d4cbbf'), 0, 0.78, -0.85);          // 키보드
    // 스탠드
    const lampM = mat('#e04855');
    add(room, new T.CylinderBufferGeometry(0.1, 0.12, 0.03, 10), lampM, -0.85, 0.79, -1.15);
    add(room, new T.CylinderBufferGeometry(0.015, 0.015, 0.45, 5), lampM, -0.85, 1.0, -1.15, { rz: 0.2 });
    add(room, new T.ConeBufferGeometry(0.13, 0.16, 10, 1, true), lampM, -0.75, 1.22, -1.1, { rz: -0.5 });
    add(room, new T.SphereBufferGeometry(0.045, 6, 5), glow('#fffbe6'), -0.72, 1.17, -1.1, { noCast: true });
    // 머그잔, 컵라면, 폰
    add(room, new T.CylinderBufferGeometry(0.045, 0.045, 0.1, 8), mat('#ece5d6'), -0.45, 0.8, -0.85);
    add(room, new T.CylinderBufferGeometry(0.07, 0.055, 0.12, 8), mat('#e04855'), 0.75, 0.81, -1.0);
    box(room, 0.08, 0.01, 0.15, glow('#96d6d8'), 0.45, 0.76, -0.85, { noCast: true });
    // 본체
    box(room, 0.24, 0.5, 0.5, mat('#3a3348'), 0.85, 0, -1.0);
    // 의자와 주인공 (뒷모습, 앉음)
    const chairM = mat('#5c6690');
    box(room, 0.5, 0.06, 0.5, chairM, 0, 0.45, -0.25);
    box(room, 0.5, 0.42, 0.07, chairM, 0, 0.5, 0.0);
    add(room, new T.CylinderBufferGeometry(0.03, 0.03, 0.4, 5), mat('#2a2233'), 0, 0.22, -0.25);
    const me = KIT.person(room, { x: 0, z: -0.3, ry: Math.PI, seated: true });
    me.position.y = -0.3;
    // 방석과 고양이
    add(room, new T.CylinderBufferGeometry(0.34, 0.36, 0.08, 12), mat('#e8b96e'), -1.35, 0.04, 0.9);
    const cat = new T.Group(); room.add(cat);
    const catM = mat('#9a97a4');
    const body = add(cat, new T.SphereBufferGeometry(0.2, 8, 6), catM, 0, 0.18, 0); body.scale.set(1.3, 0.7, 1);
    add(cat, new T.SphereBufferGeometry(0.11, 7, 6), catM, -0.24, 0.2, 0.06);
    add(cat, new T.ConeBufferGeometry(0.04, 0.07, 4), catM, -0.29, 0.31, 0.04); add(cat, new T.ConeBufferGeometry(0.04, 0.07, 4), catM, -0.2, 0.31, 0.06);
    add(cat, new T.TorusBufferGeometry(0.16, 0.03, 4, 10, Math.PI), catM, 0.12, 0.1, 0.12, { rx: Math.PI / 2 });
    cat.position.set(-1.35, 0.06, 0.9);
    // 러그와 휴지통
    const rugT = tex(16, 16, (g) => { g.fillStyle = '#2f7896'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#58a8bd'; g.fillRect(1, 1, 14, 1); g.fillRect(1, 14, 14, 1); g.fillStyle = '#96d6d8'; g.fillRect(7, 7, 2, 2); g.fillRect(3, 4, 1, 1); g.fillRect(12, 11, 1, 1); });
    plane(room, 1.6, 1.8, mat('#ffffff', { map: rugT }), 0.2, 0.01, 0.6, { rx: -Math.PI / 2, noCast: true });
    add(room, new T.CylinderBufferGeometry(0.15, 0.13, 0.32, 8), mat('#544b5c'), 1.6, 0.16, 0.2);

    // ── 빛 ──
    scene.add(new T.HemisphereLight('#6a6aa8', '#3a2a3a', 0.75));
    const fill = new T.DirectionalLight('#b0a0d0', 0.4); fill.position.set(1, 3, 8); scene.add(fill);
    const lamp = new T.SpotLight('#ffcf8a', 3.2, 4, 0.65, 0.5, 1.4);
    lamp.position.set(-0.72, 1.17, -1.1); lamp.target.position.set(-0.3, 0.7, -0.6);
    lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.02;
    scene.add(lamp); scene.add(lamp.target);
    const mon = new T.PointLight('#7d8ce0', 1.0, 3.5, 2); mon.position.set(0, 1.2, -0.9); scene.add(mon);
    const dusk = new T.DirectionalLight('#c06a8a', 0.35); dusk.position.set(0, 3, -10); scene.add(dusk);
    const fairy = new T.PointLight('#ffb878', 0.5, 2.5, 2); fairy.position.set(0, 2.2, -1.2); scene.add(fairy);

    // 김
    const steam = [];
    for (let k = 0; k < 4; k++) steam.push(add(room, new T.SphereBufferGeometry(0.02, 4, 3), glow('#fffbe6', { transparent: true, opacity: 0.5 }), -0.45, 0.9, -0.85, { noCast: true }));

    const camera = new T.PerspectiveCamera(42, 195 / 422, 0.05, 200);
    camera.position.set(0.05, 1.45, 5.4);
    camera.lookAt(0, 1.38, -1);

    function update(t) {
      ch.draw(t);
      train.position.x = -50 + ((t * 8 + 30) % 100);
      bulbs.forEach((b, i) => { b.visible = Math.sin(t * 1.4 + i * 1.9) > -0.35; });
      cat.children[0].scale.y = 0.7 + (Math.sin(t * 1.1) > 0 ? 0.04 : 0);
      steam.forEach((s, k) => { const u = (t * 0.35 + k / 4) % 1; s.position.set(-0.45 + Math.sin(u * 6 + k) * 0.02, 0.88 + u * 0.3, -0.85); s.material.opacity = (1 - u) * 0.6; });
      me.position.y = -0.3 + (Math.sin(t * 1.25) > 0.15 ? 0 : -0.01);
    }
    return { scene, camera, update };
  }

  root.PX3Scenes = root.PX3Scenes || {};
  root.PX3Scenes.room = { build, clock: '20:35', place: '11월 13일 화 · 집' };
})(typeof globalThis !== 'undefined' ? globalThis : this);
