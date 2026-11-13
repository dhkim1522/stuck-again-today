// C안 장면 5: 이벤트 "열애설" (소문). 179×120. 카페 창가의 두 사람, 앞쪽 구석에 몰래 찍는 사람.
(function (root) {
  'use strict';
  const T = root.THREE;
  const { mat, glow, tex, TX, KIT, add, box, plane, rng } = root.PX3;

  // 얼굴 (칸 단위로 그린 눈, 볼, 입)
  function faceTex(kind) {
    const c = document.createElement('canvas'); c.width = 10; c.height = 10;
    const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    function draw(startled) {
      const g = c.getContext('2d'); g.clearRect(0, 0, 10, 10);
      g.fillStyle = '#2a1622';
      if (kind === 'b') {
        if (startled) { g.fillRect(2, 3, 2, 2); g.fillRect(6, 3, 2, 2); g.fillStyle = '#b02f45'; g.fillRect(4, 7, 2, 2); }
        else { g.fillRect(2, 4, 1, 1); g.fillRect(3, 3, 1, 1); g.fillRect(4, 4, 1, 1); g.fillRect(6, 4, 1, 1); g.fillRect(7, 3, 1, 1); g.fillRect(8, 4, 1, 1); g.fillStyle = '#b02f45'; g.fillRect(4, 7, 2, 1); }
        g.fillStyle = '#f28f80'; g.fillRect(1, 6, 2, 1); g.fillRect(7, 6, 2, 1);
      } else { // 모자 아래 눈만
        if (startled) { g.fillRect(2, 3, 2, 2); g.fillRect(6, 3, 2, 2); } else { g.fillRect(2, 4, 2, 1); g.fillRect(6, 4, 2, 1); }
      }
      t.needsUpdate = true;
    }
    draw(false);
    return { t, draw };
  }

  function build() {
    const scene = new T.Scene();
    scene.background = new T.Color('#141026');
    const r = rng(12);

    // ── 가게 안 ──
    const wallT = tex(16, 16, (g) => { g.fillStyle = '#b97848'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#a8673c'; g.fillRect(0, 7, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(5, 0, 1, 7); g.fillRect(12, 8, 1, 7); });
    wallT.wrapS = wallT.wrapT = T.RepeatWrapping; wallT.repeat.set(5, 3);
    plane(scene, 6, 3.2, mat('#ffffff', { map: wallT }), 0, 1.6, -1.6, { noCast: true });
    box(scene, 6, 1.0, 0.1, mat('#5f2f30'), 0, 0, -1.55);
    box(scene, 1.4, 0.05, 0.25, mat('#5f2f30'), -1.7, 1.9, -1.45);
    for (let k = 0; k < 5; k++) box(scene, 0.14, 0.18, 0.14, mat(['#ece5d6', '#58a8bd', '#e04855', '#fcd58e', '#ece5d6'][k]), -2.25 + k * 0.28, 1.95, -1.45);
    const menu = tex(16, 12, (g) => { g.fillStyle = '#1d4a4c'; g.fillRect(0, 0, 16, 12); g.fillStyle = '#ece5d6'; g.fillRect(2, 2, 4, 3); g.fillStyle = '#79b06a'; g.fillRect(8, 2, 6, 1); g.fillRect(8, 5, 5, 1); g.fillRect(2, 8, 12, 1); });
    plane(scene, 0.9, 0.68, mat('#ffffff', { map: menu }), 1.8, 1.95, -1.52, { noCast: true });
    // 등불
    add(scene, new T.CylinderBufferGeometry(0.01, 0.01, 0.8, 4), mat('#2a1622'), 0, 2.6, -0.4);
    const shade = add(scene, new T.ConeBufferGeometry(0.25, 0.22, 10, 1, true), mat('#2a1622'), 0, 2.15, -0.4);
    add(scene, new T.SphereBufferGeometry(0.07, 6, 5), glow('#fffbe6'), 0, 2.06, -0.4, { noCast: true });
    // 탁자와 잔
    add(scene, new T.CylinderBufferGeometry(0.55, 0.55, 0.05, 14), mat('#7d4335'), 0, 0.78, -0.4);
    add(scene, new T.CylinderBufferGeometry(0.05, 0.05, 0.75, 6), mat('#43202a'), 0, 0.4, -0.4);
    add(scene, new T.CylinderBufferGeometry(0.06, 0.05, 0.11, 8), mat('#ece5d6'), -0.22, 0.86, -0.3);
    add(scene, new T.CylinderBufferGeometry(0.05, 0.05, 0.18, 8), mat('#c3c0ea', { transparent: true, opacity: 0.8 }), 0.22, 0.9, -0.32);
    add(scene, new T.CylinderBufferGeometry(0.045, 0.045, 0.09, 8), mat('#9c5a3c'), 0.22, 0.86, -0.32);
    box(scene, 0.12, 0.06, 0.1, mat('#fdf0b8'), 0.0, 0.8, -0.22);
    // 두 사람 (서로 마주 보며 살짝 카메라 쪽으로)
    const a = KIT.person(scene, { x: -0.62, z: -0.45, ry: Math.PI / 2 - 0.45, seated: true, phones: false, coat: '#393268', pants: '#2a2550', hair: '#151228' });
    a.position.y = -0.32;
    const capM = mat('#151228');
    add(a, new T.SphereBufferGeometry(0.195, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), capM, 0, 1.79, -0.02);
    box(a, 0.22, 0.03, 0.18, capM, 0, 1.79, 0.2);                                          // 모자 챙
    box(a, 0.26, 0.12, 0.08, mat('#ece5d6'), 0, 1.66, 0.14);                               // 마스크
    const fa = faceTex('a');
    plane(a, 0.2, 0.2, new T.MeshBasicMaterial({ map: fa.t, transparent: true, alphaTest: 0.5 }), 0, 1.76, 0.172, { noCast: true });
    const b = KIT.person(scene, { x: 0.62, z: -0.45, ry: -Math.PI / 2 + 0.45, seated: true, phones: false, coat: '#de6f84', pants: '#5a2f6a', hair: '#7d4335' });
    b.position.y = -0.32;
    box(b, 0.36, 0.5, 0.14, mat('#7d4335'), 0, 1.45, -0.12);                                // 긴 머리
    box(b, 0.34, 0.06, 0.06, mat('#7d4335'), 0, 1.88, 0.14);                                // 앞머리
    add(b, new T.SphereBufferGeometry(0.03, 5, 4), glow('#fcd58e'), 0.13, 1.86, 0.1, { noCast: true }); // 머리핀
    const fb = faceTex('b');
    plane(b, 0.2, 0.2, new T.MeshBasicMaterial({ map: fb.t, transparent: true, alphaTest: 0.5 }), 0, 1.75, 0.172, { noCast: true });

    // ── 창틀, 차양, 바깥벽 ──
    const brick = TX.brick('#5a2f30', '#2a1622', 6); brick.wrapS = brick.wrapT = T.RepeatWrapping; brick.repeat.set(1, 4);
    box(scene, 1.4, 3.6, 0.3, mat('#ffffff', { map: brick }), -2.35, 0, 1.0);
    box(scene, 1.4, 3.6, 0.3, mat('#ffffff', { map: brick }), 2.35, 0, 1.0);
    box(scene, 0.12, 2.0, 0.16, mat('#2a1622'), -1.6, 0.6, 1.0); box(scene, 0.12, 2.0, 0.16, mat('#2a1622'), 1.6, 0.6, 1.0);
    box(scene, 3.4, 0.14, 0.4, mat('#5f2f30'), 0, 0.5, 1.05);                               // 창턱
    box(scene, 3.4, 0.5, 0.3, mat('#2a1622'), 0, 0, 1.0);
    const aw = tex(16, 4, (g) => { for (let x = 0; x < 16; x++) { g.fillStyle = (Math.floor(x / 2) % 2) ? '#b5aba9' : '#b02f45'; g.fillRect(x, 0, 1, 4); } });
    aw.wrapS = T.RepeatWrapping; aw.repeat.set(3, 1);
    add(scene, new T.PlaneBufferGeometry(4, 0.7), mat('#ffffff', { map: aw }), 0, 2.7, 1.3, { rx: -0.9 });
    plane(scene, 3.2, 2.0, new T.MeshStandardMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.1, side: T.DoubleSide }), 0, 1.6, 0.98, { noCast: true });
    // 잔 그림 스티커
    const st = tex(8, 8, (g) => { g.strokeStyle = '#e8b96e'; g.strokeRect(1.5, 3.5, 4, 3); g.fillStyle = '#e8b96e'; g.fillRect(6, 4, 1, 2); g.fillRect(2, 1, 1, 1); g.fillRect(4, 1, 1, 1); });
    plane(scene, 0.28, 0.28, new T.MeshBasicMaterial({ map: st, transparent: true, alphaTest: 0.5 }), -1.25, 0.85, 0.97, { noCast: true });

    // ── 몰래 찍는 사람 (앞쪽 오른쪽 구석, 등지고) ──
    const spy = KIT.person(scene, { x: 1.0, z: 2.0, ry: Math.PI + 0.35, coat: '#1e1a38', pants: '#151228', hair: '#0d0b1a', phones: false });
    spy.position.y = -0.62;
    add(spy, new T.SphereBufferGeometry(0.2, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#0d0b1a'), 0, 1.8, -0.02); // 비니
    const cam = new T.Group(); scene.add(cam);
    box(cam, 0.24, 0.16, 0.12, mat('#2a2233'), 0, 0, 0);
    add(cam, new T.CylinderBufferGeometry(0.06, 0.07, 0.14, 10), mat('#151228'), -0.02, 0.08, -0.1, { rx: Math.PI / 2 });
    box(cam, 0.08, 0.06, 0.06, mat('#d4cbbf'), 0.06, 0.13, 0);
    cam.position.set(0.78, 1.05, 1.62); cam.rotation.y = 0.35;
    const flashSprite = add(scene, new T.SphereBufferGeometry(0.05, 6, 5), glow('#ffffff'), 0.82, 1.2, 1.6, { noCast: true });

    // ── 빛 ──
    scene.add(new T.HemisphereLight('#4a4a8a', '#1a1222', 0.35));
    const lamp = new T.PointLight('#ffcf8a', 2.4, 5, 1.5); lamp.position.set(0, 1.95, -0.4); scene.add(lamp);
    const rim = new T.DirectionalLight('#ffb878', 0.5); rim.position.set(0, 2, -4); scene.add(rim);
    const front = new T.PointLight('#ffd8a8', 1.1, 4, 1.5); front.position.set(0, 1.5, 0.4); scene.add(front); // 창가에 반사된 빛 (얼굴이 보이게) // 가게 불빛이 바깥 사람 테두리를 비춘다
    const flash = new T.PointLight('#ffffff', 0, 6, 1.5); flash.position.set(0.82, 1.2, 1.5); scene.add(flash);

    const camera = new T.PerspectiveCamera(44, 179 / 120, 0.05, 100);
    camera.position.set(0.15, 1.35, 3.6);
    camera.lookAt(0, 1.3, -0.3);

    function update(t) {
      const tf = ((t + 0.8) % 4.6 + 4.6) % 4.6;
      const pop = (s) => (tf < s ? 0 : tf < s + 0.08 ? 1 : tf < s + 0.38 ? ((s + 0.38 - tf) / 0.3) * 0.5 : 0);
      const f = Math.max(pop(0), pop(0.62));
      flash.intensity = f * 2.2;
      flashSprite.visible = f > 0.3;
      flashSprite.scale.setScalar(1 + f * 2);
      const startled = tf < 1.6;
      fa.draw(startled); fb.draw(startled);
      shade.rotation.z = Math.sin(t * 0.9) * 0.03;
      b.rotation.y = -Math.PI / 2 + 0.45 + (startled ? 0.25 : Math.sin(t * 0.8) * 0.04);  // 놀라 고개를 돌린다
    }
    return { scene, camera, update };
  }

  root.PX3Scenes = root.PX3Scenes || {};
  root.PX3Scenes.cafe = { build, w: 179, h: 120 };
})(typeof globalThis !== 'undefined' ? globalThis : this);
