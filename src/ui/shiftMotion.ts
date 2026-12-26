import type { WeatherId } from '../data/conditions.ts';
import type { SideJobKind } from '../data/sideJobs.ts';
import { SIDE_JOB_WAGES } from '../data/sideJobWages.ts';
import { advance } from '../engine/clock.ts';
import type { ChoiceReceipt } from './game.ts';

export const SHIFT_ART = { width: 390, height: 844 } as const;
const FPS = 12;

export function shiftFrame(elapsedMs: number, durationMs: number, receipt: Pick<ChoiceReceipt, 'from' | 'to' | 'minutes'>) {
  const elapsed = Math.max(0, Math.min(elapsedMs, durationMs));
  const done = elapsed === durationMs;
  const index = Math.floor(elapsed * FPS / 1000);
  const minute = done ? receipt.to.minute
    : advance(receipt.from, Math.floor(elapsed / durationMs * receipt.minutes)).minute;
  return { done, index, minute };
}

export function hourlyShiftFrame(elapsedMs: number, fromMinute: number, durationMs: number) {
  const elapsed = Math.min(elapsedMs, durationMs);
  return {
    done: elapsed === durationMs,
    index: Math.floor(elapsed * FPS / 1_000),
    minute: fromMinute + Math.floor(elapsed * SIDE_JOB_WAGES.gameMinutesPerSecond / 1_000),
  };
}

export function paintShift(ctx: CanvasRenderingContext2D, kind: SideJobKind, weather: WeatherId, index: number, durationMs: number): void {
  ctx.clearRect(0, 0, SHIFT_ART.width, SHIFT_ART.height);
  const seconds = index / FPS;
  if (kind === 'designatedDrive') drawDrive(ctx, seconds, weather === 'rain');
  else drawShop(ctx, seconds, durationMs / 1000, weather);
}

// 승인 시안의 좌표를 원본 390×844 그림에 고정한다. 가장자리와 거울은 움직임을 받지 않는다.
function drawDrive(ctx: CanvasRenderingContext2D, seconds: number, rain: boolean): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(53, 163);
  ctx.lineTo(68, 151);
  ctx.lineTo(345, 140);
  ctx.lineTo(345, 165);
  ctx.lineTo(315, 172);
  ctx.lineTo(302, 183);
  ctx.lineTo(298, 213);
  ctx.lineTo(302, 222);
  ctx.lineTo(390, 222);
  ctx.lineTo(390, 510);
  ctx.lineTo(66, 522);
  ctx.lineTo(54, 470);
  ctx.closePath();
  ctx.clip();

  if (rain) drawRoadReflections(ctx, seconds);
  for (let i = 0; i < 4; i++) {
    const phase = (seconds * .16 + i / 4) % 1;
    const depth = phase * phase;
    const x = 211 + depth * 62;
    const y = 416 + depth * 96;
    ctx.fillStyle = rain ? 'rgba(213,220,218,.38)' : 'rgba(213,220,218,.27)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2 + depth * 5, y);
    ctx.lineTo(x + 4 + depth * 11, y + 2 + depth * 13);
    ctx.lineTo(x + depth * 3, y + 2 + depth * 13);
    ctx.fill();
  }

  const tail = .5 + .5 * Math.sin(seconds * 1.2);
  ctx.fillStyle = `rgba(255,85,72,${.22 + tail * .28})`;
  ctx.fillRect(186, 408, 4, 2);
  ctx.fillRect(208, 408, 4, 2);
  if (rain) drawWindshieldRain(ctx, seconds);
  ctx.restore();
}

function drawRoadReflections(ctx: CanvasRenderingContext2D, seconds: number): void {
  for (let i = 0; i < 18; i++) {
    const phase = (seconds * .21 + i / 18) % 1;
    const depth = phase * phase;
    const side = i % 2 ? 1 : -1;
    const x = 194 + side * (22 + depth * 148) + (i * 31 % 17 - 8);
    const y = 414 + depth * 98;
    ctx.fillStyle = i % 3 ? `rgba(255,184,91,${.08 + depth * .25})` : `rgba(245,110,105,${.07 + depth * .18})`;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(2 + depth * 8), Math.round(2 + depth * 8));
  }
  for (let i = 0; i < 6; i++) {
    const phase = (seconds * .13 + i / 6) % 1;
    const depth = phase * phase;
    const x = 182 - depth * 103;
    const y = 418 + depth * 95;
    ctx.fillStyle = `rgba(255,190,91,${.09 + .22 * depth})`;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(2 + depth * 8), Math.round(2 + depth * 12));
  }
}

function drawWindshieldRain(ctx: CanvasRenderingContext2D, seconds: number): void {
  for (let i = 0; i < 42; i++) {
    const x = 56 + (i * 83 + Math.floor(seconds * (5 + i % 4))) % 328;
    const y = 150 + (i * 137 + Math.floor(seconds * (28 + i % 5 * 8))) % 364;
    ctx.fillStyle = i % 3 ? 'rgba(156,193,218,.18)' : 'rgba(231,216,178,.24)';
    ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, 3 + i % 5);
  }
  const sweepSeconds = seconds % 7;
  if (sweepSeconds >= 1.5) return;
  const sweep = Math.sin(Math.PI * sweepSeconds / 1.5);
  ctx.save();
  ctx.translate(203, 529);
  ctx.rotate(-.14 - sweep * 1.02);
  ctx.fillStyle = 'rgba(9,14,26,.72)';
  ctx.fillRect(-5, -5, 165, 4);
  ctx.fillStyle = 'rgba(139,169,185,.3)';
  ctx.fillRect(2, -6, 152, 1);
  ctx.restore();
}

// 편의점 계산대 그림(storeCounter와 2.1 그림 T1~T6)의 유리문은 모두 같은 자리다. 비 오는 날은 빗줄기, 눈 오는 날은 눈송이가 유리 너머로 내린다
function drawShop(ctx: CanvasRenderingContext2D, seconds: number, duration: number, weather: WeatherId): void {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(5, 31);
  ctx.lineTo(113, 101);
  ctx.lineTo(106, 367);
  ctx.lineTo(5, 406);
  ctx.closePath();
  ctx.clip();
  if (weather === 'rain') {
    for (let i = 0; i < 28; i++) {
      const x = 7 + i * 37 % 96;
      const y = 31 + (i * 91 + Math.floor(seconds * (23 + i % 4 * 7))) % 375;
      ctx.fillStyle = i % 3 ? 'rgba(164,202,229,.28)' : 'rgba(237,206,159,.29)';
      ctx.fillRect(x, y, 2, 4 + i % 4 * 2);
    }
  } else if (weather === 'snow') {
    for (let i = 0; i < 26; i++) {
      const size = i % 3 ? 2 : 3;
      const x = 7 + (i * 37 + Math.round(Math.sin(seconds * .9 + i) * 3)) % 96;
      const y = 31 + (i * 91 + Math.floor(seconds * (9 + i % 4 * 3))) % 375;
      ctx.fillStyle = '#191f3140';
      ctx.fillRect(x + 1, y + 1, size, size);
      ctx.fillStyle = '#e2ecffd9';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.restore();

  const closeAt = Math.max(0, duration - 3);
  drawBroom(ctx, Math.min(seconds, closeAt));

  // 가게 안쪽 조명만 내리고 유리문 밖의 밤거리는 그대로 둔다.
  const closing = Math.max(0, Math.min(1, (seconds - closeAt) / 2.4));
  if (closing > 0) {
    const dim = closing * closing * (3 - 2 * closing);
    ctx.fillStyle = `rgba(12,17,35,${.58 * dim})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(SHIFT_ART.width, 0);
    ctx.lineTo(SHIFT_ART.width, SHIFT_ART.height);
    ctx.lineTo(0, SHIFT_ART.height);
    ctx.lineTo(0, 412);
    ctx.lineTo(114, 372);
    ctx.lineTo(122, 91);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(33,25,31,${.62 * dim})`;
    ctx.beginPath();
    ctx.ellipse(306, 108, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(225, 79, 42, 8);
  }
}

function drawBroom(ctx: CanvasRenderingContext2D, seconds: number): void {
  const swing = Math.sin(seconds * 1.28);
  const x = 96 + Math.round(swing * 34);
  const y = 557 + Math.round(Math.abs(swing) * 16);
  ctx.fillStyle = 'rgba(22,17,30,.30)';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 19, 53, 8, -.08, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    const startX = 25 + i * 19;
    const dustX = Math.round(startX + (swing + 1) / 2 * (x - startX) * .28);
    ctx.fillStyle = i % 2 ? '#ad815a' : '#6e5149';
    ctx.fillRect(dustX, 579 + i % 3 * 12, 3 + i % 2 * 2, 2);
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.10);
  ctx.fillStyle = '#443445';
  ctx.fillRect(-43, 1, 88, 10);
  ctx.fillStyle = '#a36e47';
  ctx.fillRect(-40, 0, 82, 7);
  ctx.fillStyle = '#d1a36d';
  ctx.fillRect(-35, 1, 70, 2);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#b78556' : '#80543c';
    ctx.fillRect(-39 + i * 7, 8, 5, 10 + i % 3 * 2);
  }
  ctx.restore();

  // 자루는 화면 오른쪽 아래의 플레이어 쪽으로 이어진다.
  const startX = x + 12;
  const startY = y + 2;
  for (let i = 150; i >= 0; i--) {
    const along = i / 150;
    const handleX = Math.round(startX + (418 - startX) * along);
    const handleY = Math.round(startY + (871 - startY) * along);
    const width = Math.round(5 + along * 7);
    const left = Math.round(handleX - width / 2);
    ctx.fillStyle = '#443445';
    ctx.fillRect(left - 2, handleY, width + 4, 4);
    ctx.fillStyle = '#bc8b60';
    ctx.fillRect(left, handleY, width, 4);
    ctx.fillStyle = '#ead0a0';
    ctx.fillRect(left, handleY, 2, 3);
  }
}
