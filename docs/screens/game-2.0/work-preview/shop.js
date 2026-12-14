// 가게 마감 비교 시안. t는 초, 화면 좌표는 390 × 844.
function drawShop(ctx, art, t, mode) {
  const sec = Math.max(0, Math.min(60, t));
  ctx.save(); ctx.clearRect(0, 0, 390, 844); ctx.imageSmoothingEnabled = false;
  if (mode === 'now') {
    if (!art.home || sec >= 1.5) { ctx.drawImage(art.paid, 0, 0, 390, 844); ctx.restore(); return; }
    ctx.drawImage(art.home, 0, 0, 390, 844);
    // 기존 choice-clock: 1.5초 동안 배경만 어두워졌다 밝아지고 시계는 위에 남는다.
    const u = sec / 1.5;
    const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const opacity = u < .18 ? ease(u / .18) : u > .83 ? ease((1 - u) / .17) : 1;
    ctx.fillStyle = `rgba(8,12,24,${.6 * opacity})`; ctx.fillRect(0, 0, 390, 844);
    ctx.drawImage(art.home, 16, 16, 132, 76, 16, 16, 132, 76);
    ctx.fillStyle = '#10182a'; ctx.fillRect(27, 26, 82, 28);
    const minute = Math.min(120, Math.floor(u * 120));
    const time = `${20 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
    ctx.fillStyle = '#f4ebdb'; ctx.font = '700 25px Pretendard, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.fillText(time, 27, 50);
    ctx.restore(); return;
  }
  if (sec >= 60) { ctx.drawImage(art.paid, 0, 0, 390, 844); ctx.restore(); return; }
  ctx.drawImage(art.store, 0, 0, 390, 844);
  const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const fadeA = mode === 'A' ? smooth((sec - 8) / 2) * (1 - smooth((sec - 55) / 2)) : 0;
  const fadeC = mode === 'C' ? smooth((sec - 24) / 2) * (1 - smooth((sec - 44) / 2)) : 0;
  // A안의 어두운 정지 장면도 실제로 같은 프레임에 멈춘다.
  const phase = mode === 'A' && sec >= 10 && sec < 55 ? 10 : sec;
  const frame = Math.floor(phase * 12) / 12;
  // 문 유리 안쪽에서만 비가 흐른다.
  ctx.save(); ctx.beginPath(); ctx.rect(5, 48, 100, 313); ctx.clip();
  for (let i = 0; i < 28; i++) {
    const x = 7 + (i * 37 % 96), y = 48 + ((i * 91 + Math.floor(frame * (23 + i % 4 * 7))) % 313);
    ctx.fillStyle = i % 3 ? 'rgba(164,202,229,.34)' : 'rgba(237,206,159,.33)';
    ctx.fillRect(x, y, 2, 4 + (i % 4) * 2);
  }
  ctx.restore();
  // 바닥의 작고 따뜻한 반사광.
  for (let i = 0; i < 8; i++) {
    const x = 14 + (i * 29 % 152), y = 422 + i * 46;
    ctx.fillStyle = `rgba(255,191,114,${.05 + .035 * (1 + Math.sin(frame * 1.3 + i))})`;
    ctx.fillRect(x, y, 4 + i % 3 * 2, 5 + i % 2 * 3);
  }
  // 카운터 위의 작은 물건을 가지런히 밀어 놓는다.
  const tidy = frame % 12;
  if (tidy < 3.5) {
    const dx = Math.round(9 * smooth(tidy / 2));
    ctx.fillStyle = '#352b3a'; ctx.fillRect(209 + dx, 297, 21, 7);
    ctx.fillStyle = '#bd8660'; ctx.fillRect(211 + dx, 292, 16, 6);
    ctx.fillStyle = '#f1c68d'; ctx.fillRect(213 + dx, 292, 11, 2);
  }
  // 빗자루 머리는 바닥을 쓸고 자루는 화면 밖 플레이어 쪽으로 이어진다.
  const swing = Math.sin(frame * 1.28);
  const bx = 96 + Math.round(swing * 34), by = 557 + Math.round(Math.abs(swing) * 16);
  ctx.fillStyle = 'rgba(22,17,30,.30)';
  ctx.beginPath(); ctx.ellipse(bx + 5, by + 19, 53, 8, -.08, 0, Math.PI * 2); ctx.fill();
  // 쓸 때 바닥의 작은 조각이 머리 쪽으로 조금씩 모인다.
  for (let i = 0; i < 6; i++) {
    const pull = (swing + 1) / 2;
    const x = Math.round(25 + i * 19 + pull * (bx - (25 + i * 19)) * .28);
    const y = 579 + (i % 3) * 12;
    ctx.fillStyle = i % 2 ? '#ad815a' : '#6e5149'; ctx.fillRect(x, y, 3 + i % 2 * 2, 2);
  }
  ctx.save(); ctx.translate(bx, by); ctx.rotate(-.10);
  ctx.fillStyle = '#443445'; ctx.fillRect(-43, 1, 88, 10);
  ctx.fillStyle = '#a36e47'; ctx.fillRect(-40, 0, 82, 7);
  ctx.fillStyle = '#d1a36d'; ctx.fillRect(-35, 1, 70, 2);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#b78556' : '#80543c'; ctx.fillRect(-39 + i * 7, 8, 5, 10 + i % 3 * 2); }
  ctx.restore();
  // 선을 계단으로 쌓아 원본 도트와 같은 선명도를 유지한다.
  const ex = 418, ey = 871;
  const sx = bx + 12, sy = by + 2;
  const steps = 150;
  for (let i = steps; i >= 0; i--) {
    const q = i / steps, x = Math.round(sx + (ex - sx) * q), y = Math.round(sy + (ey - sy) * q);
    const w = Math.round(5 + q * 7);
    ctx.fillStyle = '#443445'; ctx.fillRect(x - w / 2 - 2, y, w + 4, 4);
    ctx.fillStyle = '#bc8b60'; ctx.fillRect(x - w / 2, y, w, 4);
    ctx.fillStyle = '#ead0a0'; ctx.fillRect(x - w / 2, y, 2, 3);
  }
  // 마지막에 실내등이 차분하게 꺼진다.
  const lightsOut = smooth((sec - 57) / 2.4);
  if (lightsOut) { ctx.fillStyle = `rgba(12,17,35,${.38 * lightsOut})`; ctx.fillRect(0, 0, 390, 844); }
  const minutes = Math.min(119, Math.floor(sec * 2));
  const time = `${20 + Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
  ctx.fillStyle = 'rgba(12,21,39,.89)'; ctx.fillRect(16, 16, 145, 76);
  ctx.strokeStyle = 'rgba(164,181,203,.45)'; ctx.lineWidth = 1; ctx.strokeRect(16.5, 16.5, 144, 75);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'start'; ctx.fillStyle = '#f4ebdb';
  ctx.font = '700 25px Pretendard, sans-serif'; ctx.fillText(time, 27, 46);
  ctx.fillStyle = '#c8ced9'; ctx.font = '500 14px Pretendard, sans-serif'; ctx.fillText('│ 가게', 98, 44);
  ctx.fillStyle = '#b9c3d1'; ctx.font = '500 16px Pretendard, sans-serif'; ctx.fillText('1월 22일 화', 27, 70);
  if (fadeA > 0) {
    ctx.fillStyle = `rgba(5,12,27,${.80 * fadeA})`; ctx.fillRect(0, 0, 390, 844);
    ctx.save(); ctx.globalAlpha = fadeA; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff2d6'; ctx.font = '700 28px Pretendard, sans-serif'; ctx.fillText('가게 마감 중…', 195, 370);
    ctx.fillStyle = '#d2d9e2'; ctx.font = '700 25px Pretendard, sans-serif'; ctx.fillText(time, 195, 411);
    ctx.fillStyle = '#f7d393'; ctx.font = '700 16px Pretendard, sans-serif'; ctx.fillText(`남은 시간 ${Math.max(1, Math.ceil(60 - sec))}초`, 195, 459);
    for (let i = 0; i < 20; i++) { ctx.fillStyle = i < Math.floor(sec / 3) ? '#f2c777' : '#536078'; ctx.fillRect(75 + i * 12, 482, 8, 6); }
    ctx.restore();
  }
  if (fadeC > 0) {
    ctx.save(); ctx.globalAlpha = fadeC;
    ctx.fillStyle = 'rgba(5,12,27,.22)'; ctx.fillRect(0, 0, 390, 844);
    const g = ctx.createLinearGradient(0, 642, 0, 810); g.addColorStop(0, 'rgba(9,17,32,0)'); g.addColorStop(.25, 'rgba(9,17,32,.83)'); g.addColorStop(1, 'rgba(9,17,32,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 642, 390, 202);
    ctx.fillStyle = '#f5e8d0'; ctx.font = '700 17px Pretendard, sans-serif'; ctx.fillText('가게 마감 중…', 26, 722);
    ctx.textAlign = 'right'; ctx.fillStyle = '#eac680'; ctx.font = '700 15px Pretendard, sans-serif'; ctx.fillText(`남은 시간 ${Math.ceil(60 - sec)}초`, 364, 722); ctx.textAlign = 'start';
    for (let i = 0; i < 28; i++) { ctx.fillStyle = i < Math.floor(sec / 60 * 28) ? '#eec77e' : '#536078'; ctx.fillRect(26 + i * 12, 741, 8, 5); }
    ctx.restore();
  }
  ctx.restore();
}
