// 390 × 844 비교 시안. 같은 시간에는 항상 같은 프레임을 그린다.
function drawDrive(ctx, art, t, mode) {
  const W = 390, H = 844;
  const sec = Math.max(0, Math.min(60, t));
  const now = mode === 'now';
  const done = now ? sec >= 3.5 : sec >= 60;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  if (done) { ctx.drawImage(art.receipt, 0, 0, W, H); ctx.restore(); return; }
  ctx.drawImage(art.road, 0, 0, W, H);
  const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const fadeA = mode === 'A' ? smooth((sec - 8) / 2) * (1 - smooth((sec - 54) / 2)) : 0;
  const fadeC = mode === 'C' ? smooth((sec - 24) / 2) * (1 - smooth((sec - 44) / 2)) : 0;
  const movement = 1 - fadeA;
  // 움직임은 앞유리 안에서만. 고정된 그림은 확대하거나 흔들지 않는다.
  ctx.save();
  ctx.beginPath(); ctx.moveTo(53, 150); ctx.lineTo(380, 138); ctx.lineTo(390, 520); ctx.lineTo(64, 520); ctx.closePath(); ctx.clip();
  const phase = sec;
  ctx.globalAlpha = now ? 0 : movement;
  // 젖은 도로의 빛이 소실점에서 가까워지며 벌어진다.
  for (let i = 0; i < 18; i++) {
    const p = (phase * .21 + i / 18) % 1;
    const depth = p * p;
    const side = i % 2 ? 1 : -1;
    const x = 194 + side * (22 + depth * 148) + ((i * 31) % 17 - 8);
    const y = 407 + depth * 105;
    ctx.fillStyle = i % 3 ? `rgba(255,184,91,${.08 + depth * .25})` : `rgba(245,110,105,${.07 + depth * .18})`;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(2 + depth * 8)), Math.max(1, Math.round(2 + depth * 8)));
  }
  // 차선과 가로등 반사가 소실점에서 앞으로 흘러온다.
  for (let i = 0; i < 4; i++) {
    const p = (phase * .16 + i / 4) % 1;
    const d = p * p;
    const x = 211 + d * 54, y = 409 + d * 103;
    ctx.fillStyle = 'rgba(213,220,218,.44)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2 + d * 5, y); ctx.lineTo(x + 4 + d * 11, y + 2 + d * 13); ctx.lineTo(x + d * 3, y + 2 + d * 13); ctx.fill();
  }
  for (let i = 0; i < 6; i++) {
    const p = (phase * .13 + i / 6) % 1, d = p * p;
    const x = 182 - d * 103, y = 410 + d * 103;
    ctx.fillStyle = `rgba(255,190,91,${.09 + .22 * d})`;
    ctx.fillRect(Math.round(x), Math.round(y), 2 + d * 8, 2 + d * 12);
  }
  const tail = .5 + .5 * Math.sin(phase * 1.2);
  ctx.fillStyle = `rgba(255,85,72,${.25 + tail * .25})`;
  ctx.fillRect(184, 405, 3, 2); ctx.fillRect(208, 405, 3, 2);
  // 크기와 속도가 다른 빗방울.
  for (let i = 0; i < 42; i++) {
    const x = 56 + ((i * 83 + Math.floor(phase * (5 + i % 4))) % 328);
    const y = 150 + ((i * 137 + Math.floor(phase * (28 + i % 5 * 8))) % 364);
    ctx.fillStyle = i % 3 ? 'rgba(156,193,218,.18)' : 'rgba(231,216,178,.24)';
    ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, 3 + i % 5);
  }
  // 와이퍼가 가끔 유리 아래쪽을 쓸고 돌아온다.
  const cycle = phase % 7;
  if (cycle < 1.5 && movement > .1) {
    const sweep = Math.sin(Math.PI * cycle / 1.5);
    ctx.save(); ctx.translate(203, 529); ctx.rotate(-.14 - sweep * 1.02);
    ctx.fillStyle = 'rgba(9,14,26,.72)'; ctx.fillRect(-5, -5, 165, 4);
    ctx.fillStyle = 'rgba(139,169,185,.3)'; ctx.fillRect(2, -6, 152, 1); ctx.restore();
  }
  ctx.restore();
  // 현재 HUD의 날짜, 시계와 버튼 위치를 유지한다.
  const minute = now ? Math.min(1, Math.floor(sec / 2)) : Math.min(29, Math.floor(sec / 2));
  ctx.fillStyle = 'rgba(12,21,39,.89)'; ctx.fillRect(16, 16, 160, 76);
  ctx.strokeStyle = 'rgba(164,181,203,.45)'; ctx.lineWidth = 1; ctx.strokeRect(16.5, 16.5, 159, 75);
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#f4ebdb';
  ctx.font = '700 25px Pretendard, sans-serif'; ctx.fillText(`20:${String(minute).padStart(2, '0')}`, 27, 46);
  ctx.fillStyle = '#c8ced9'; ctx.font = '500 14px Pretendard, sans-serif'; ctx.fillText('│ 대리운전', 98, 44);
  ctx.fillStyle = '#b9c3d1'; ctx.font = '500 16px Pretendard, sans-serif'; ctx.fillText('1월 16일 금', 27, 70);
  if (now) {
    ctx.fillStyle = '#25384e'; ctx.fillRect(220, 682, 154, 51);
    ctx.strokeStyle = '#8194a9'; ctx.strokeRect(220.5, 682.5, 153, 50);
    ctx.fillStyle = '#f5ead7'; ctx.font = '700 19px Pretendard, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('정산 바로 보기', 297, 714); ctx.textAlign = 'start';
  }
  if (fadeA > 0) {
    ctx.fillStyle = `rgba(5,12,27,${.80 * fadeA})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = fadeA; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff2d6'; ctx.font = '700 26px Pretendard, sans-serif'; ctx.fillText('대리운전 진행 중…', 195, 370);
    ctx.fillStyle = '#efc77e'; ctx.font = '700 29px Pretendard, sans-serif'; ctx.fillText(`20:${String(minute).padStart(2, '0')}`, 195, 418);
    const remaining = Math.max(1, Math.ceil(60 - sec));
    ctx.fillStyle = '#f7d393'; ctx.font = '700 16px Pretendard, sans-serif'; ctx.fillText(`남은 시간 ${remaining}초`, 195, 459);
    for (let i = 0; i < 20; i++) { ctx.fillStyle = i < Math.floor(sec / 3) ? '#f2c777' : '#536078'; ctx.fillRect(75 + i * 12, 482, 8, 6); }
    ctx.restore();
  }
  if (fadeC > 0) {
    ctx.save(); ctx.globalAlpha = fadeC;
    ctx.fillStyle = 'rgba(5,12,27,.22)'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 642, 0, 810); g.addColorStop(0, 'rgba(9,17,32,0)'); g.addColorStop(.25, 'rgba(9,17,32,.83)'); g.addColorStop(1, 'rgba(9,17,32,.92)'); ctx.fillStyle = g; ctx.fillRect(0, 642, W, 202);
    ctx.fillStyle = '#f5e8d0'; ctx.font = '700 17px Pretendard, sans-serif'; ctx.fillText('대리운전 진행 중…', 26, 722);
    ctx.textAlign = 'right'; ctx.fillStyle = '#eac680'; ctx.font = '700 15px Pretendard, sans-serif'; ctx.fillText(`남은 시간 ${Math.ceil(60 - sec)}초`, 364, 722); ctx.textAlign = 'start';
    for (let i = 0; i < 28; i++) { ctx.fillStyle = i < Math.floor(sec / 60 * 28) ? '#eec77e' : '#536078'; ctx.fillRect(26 + i * 12, 741, 8, 5); }
    ctx.restore();
  }
  ctx.restore();
}
