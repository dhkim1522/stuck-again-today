// 결산 카드 그리기와 보내기 (V3-1, 시안 docs/pixel/share.src.html의 drawCard). 서버 없이 폰 안에서 캔버스로 그린다.
// 카드는 1080×1350(4:5) "수첩에서 찢은 일기 한 장": 종이 → 스프링 구멍 → 붙인 사진 → 영수증과 오늘 손익 → 오늘의 한 줄 → 게임 이름 · N일째.
// 모든 치수는 6의 배수(카드의 도트 한 칸 = 6px), 글꼴은 Galmuri의 4배·6배.
// 친구에게 보내도 부담 없게 총자산·현금·보유 종목 이름·수량은 넣지 않는다. 금액은 오늘 손익 하나뿐.
// 보내기: 폰(손가락 화면이고 파일 공유가 되면)은 기기 공유 시트, 아니면 PNG 내려받기. 앱은 공유 플러그인으로 기기 공유 시트(nativeShare.ts).

import type { DayRecord } from '../engine/player.ts';
import { cardPhoto, type CardPhoto } from './cardPhoto.ts';
import { dateLabel, pct, won } from './format.ts';
import type { Game } from './game.ts';
import { isNativeApp, shareNative } from './nativeShare.ts';
import { paintPixelScene, preparePixelDesign, PXScenes } from './pixel.ts';
import { loadEventImage, loadLegacyScene } from './watercolor.ts';

export const CARD_W = 1080;
export const CARD_H = 1350;

export interface CardData {
  date: string;
  pnl: number;
  rate: number;
  line: string;
  /** 처음 시작한 날부터 며칠째 (거래일) */
  dayNo: number;
  photo: CardPhoto;
}

/** 그 결산 하루의 카드 내용 */
export function cardData(game: Game, rec: DayRecord): CardData {
  return {
    date: rec.date,
    pnl: rec.pnl,
    rate: rec.pnlRate,
    line: rec.line,
    dayNo: rec.day - game.account.startDay + 1,
    photo: cardPhoto(game, rec, { dot: (s) => !!PXScenes[s], wc: () => true }),
  };
}

/** '+612,000' / '-841,400' / '0' (부호는 금액에만, "원"은 따로 작게) */
export function signedAmount(n: number): string {
  const r = Math.round(n);
  return `${r > 0 ? '+' : r < 0 ? '-' : ''}${won(Math.abs(r))}`;
}

/** 카드 파일 이름 */
export function cardFileName(date: string): string {
  return `stuck-${date}.png`;
}

/** 카드 설명 (그림을 볼 수 없는 사람에게) */
export function cardAlt(d: CardData): string {
  return `결산 카드: ${dateLabel(d.date)}, ${d.photo.cap}, 오늘의 손익 ${signedAmount(d.pnl)}원 ${pct(d.rate)}, ${d.line}`;
}

/**
 * 도트 차트가 있는 영수증 22×20칸 (결산 모달과 카드가 같은 그림).
 * (ox, oy)에 s배로 찍는다.
 */
export function drawStatementIcon(g: CanvasRenderingContext2D, bad: boolean, ox: number, oy: number, s: number): void {
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(ox + x * s, oy + y * s, w * s, h * s);
  };
  const tile = '#37415b';
  const paper = '#f3e7c9';
  r(1, 0, 20, 20, tile);
  r(0, 1, 22, 18, tile);
  r(5, 2, 12, 15, paper);
  for (let x = 5; x < 17; x += 3) r(x, 17, 2, 1, paper);
  r(7, 4, 8, 1, '#7e715f');
  r(7, 6, 5, 1, '#a7947a');
  const trend = [[7, 14, 3, 1], [9, 12, 1, 2], [9, 12, 3, 1], [11, 10, 1, 2], [11, 10, 3, 1], [13, 8, 1, 2], [13, 8, 2, 1]] as const;
  const ink = bad ? '#315f9a' : '#af4248';
  for (const [x, y, w, h] of trend) {
    r(x, bad ? 23 - y - h : y, w, h, ink);
  }
}

// ───────── 사진 ─────────

/** 도트 장면 한 장면 (그림의 3초 지점, 움직임 없이) */
async function dotPhoto(scene: string, opt?: unknown): Promise<HTMLCanvasElement> {
  const sc = PXScenes[scene]!;
  await preparePixelDesign(scene);
  const c = document.createElement('canvas');
  c.width = sc.w;
  c.height = sc.h;
  const g = c.getContext('2d')!;
  paintPixelScene(g, scene, 3, opt);
  return c;
}

/** 새 삽화는 비율을 유지한다. 기존 그림은 수채화 다섯 겹을 3배로 칠해 한 장(1074×720)으로 합친다. */
async function wcPhoto(scene: string): Promise<HTMLCanvasElement> {
  const bitmap = await loadEventImage(scene);
  const c = document.createElement('canvas');
  c.width = 1074;
  c.height = 720;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbf8f1';
  g.fillRect(0, 0, 1074, 720);
  if (bitmap) {
    const scale = Math.min(1074 / bitmap.naturalWidth, 690 / bitmap.naturalHeight);
    const w = bitmap.naturalWidth * scale;
    const h = bitmap.naturalHeight * scale;
    g.drawImage(bitmap, (1074 - w) / 2, (720 - h) / 2, w, h);
    return c;
  }
  const previous = await loadLegacyScene(scene);
  if (!previous) return c;
  const cv: Record<string, HTMLCanvasElement> = {};
  for (const k of ['back', 'clouds', 'front', 'fx', 'paper']) cv[k] = document.createElement('canvas');
  previous.setup(cv, 3)(4);
  for (const k of ['back', 'clouds', 'front', 'fx']) if (cv[k]!.width) g.drawImage(cv[k]!, 0, 0, 1074, 720);
  if (cv.paper!.width) {
    g.globalCompositeOperation = 'multiply';
    g.drawImage(cv.paper!, 0, 0, 1074, 720);
    g.globalCompositeOperation = 'source-over';
  }
  return c;
}

// ───────── 카드 ─────────

const FONTS = ['36px G9', '44px G11', '66px G11', '84px G14'];
/** 캔버스 글자는 글꼴이 없으면 기본 글꼴로 찍히므로 먼저 싣는다 */
const cardFonts = (): Promise<unknown> => (document.fonts ? Promise.all(FONTS.map((f) => document.fonts.load(f))).catch(() => undefined) : Promise.resolve());

export function hash2(x: number, y: number): number {
  // 수첩 표지(Notebook.tsx drawCover)와 같은 종이 결
  let n = (x * 374761393 + y * 668265263) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** 띄어쓰기에서만 줄을 바꾼다 (낱말 하나가 너비를 넘으면 글자로) */
export function wrapText(g: CanvasRenderingContext2D, s: string, max: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of s.split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width <= max) {
      cur = t;
      continue;
    }
    if (cur) lines.push(cur);
    if (g.measureText(w).width <= max) {
      cur = w;
      continue;
    }
    cur = '';
    for (const ch of w) {
      if (g.measureText(cur + ch).width > max) {
        lines.push(cur);
        cur = '';
      }
      cur += ch;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** 한 줄 칸에 들어가게 뒤를 줄인다 */
function fitLine(g: CanvasRenderingContext2D, s: string, max: number): string {
  if (g.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** 카드를 c(1080×1350)에 그린다. 글꼴과 사진이 준비된 뒤에 */
export async function drawCard(c: HTMLCanvasElement, d: CardData): Promise<void> {
  await cardFonts();
  const p = d.photo;
  const pic = await (p.kind === 'wc' ? wcPhoto(p.scene) : dotPhoto(p.scene, p.opt));
  const g = c.getContext('2d')!;
  const W = CARD_W;
  const H = CARD_H;
  const bad = d.pnl < 0;
  const col = d.pnl < 0 ? '#3f6fd8' : d.pnl > 0 ? '#d8454c' : '#2a2550';
  const r = (x: number, y: number, w: number, h: number, cc: string) => {
    g.fillStyle = cc;
    g.fillRect(x, y, w, h);
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.textBaseline = 'top';
  g.textAlign = 'left';
  // 종이와 결
  r(0, 0, W, H, '#f3ead6');
  for (let py = 0; py < H / 6; py++) for (let px = 0; px < W / 6; px++) if (hash2(px * 3 + 1, py * 5 + 2) < 0.03) r(px * 6, py * 6, 6, 6, '#ece2cb');
  // 스프링 구멍 열둘: 수첩에서 찢어 온 자국
  for (let i = 0; i < 12; i++) {
    const hx = 48 + i * 84;
    r(hx, 12, 24, 24, '#4a3446');
    r(hx + 24, 18, 6, 18, 'rgba(120,96,80,0.18)');
    r(hx, 36, 24, 6, 'rgba(120,96,80,0.18)');
  }
  // 붙인 사진(즉석 사진처럼 아래 흰 테가 넓다): 그림자 → 흰 테 → 그림 1008×648 → 아래 테에 날짜와 장소
  r(30, 72, 1032, 708, '#ddcfb0');
  r(24, 60, 1032, 708, '#fffdf6');
  if (p.kind === 'dot') g.drawImage(pic, p.x, p.y, 168, 108, 36, 72, 1008, 648);
  else {
    g.imageSmoothingEnabled = true;
    g.drawImage(pic, 0, 15, 1074, 690, 36, 72, 1008, 648);
    g.imageSmoothingEnabled = false;
  }
  g.font = '36px G9';
  g.fillStyle = '#6b6394';
  g.fillText(fitLine(g, `${dateLabel(d.date)} · ${p.cap}`, 1008), 36, 726);
  // 테이프 둘 (흰 테의 위쪽 모서리를 붙잡는다)
  r(72, 48, 144, 36, 'rgba(252,225,160,0.75)');
  r(864, 48, 144, 36, 'rgba(252,225,160,0.75)');
  // 영수증 + 오늘 손익
  drawStatementIcon(g, bad, 36, 804, 4);
  g.fillStyle = '#6b6394';
  g.fillText('오늘의 손익', 148, 804);
  g.font = '84px G14';
  g.fillStyle = col;
  const amt = signedAmount(d.pnl);
  g.fillText(amt, 148, 852);
  g.fillText(amt, 154, 852); // 한 칸 굵게 (폰의 text-shadow 2px가 6배)
  const aw = g.measureText(amt).width + 6;
  g.font = '36px G9';
  g.fillText('원', 148 + aw + 8, 894);
  g.font = '44px G11';
  g.fillText(`어제보다 ${pct(d.rate)}`, 148, 948);
  // 오늘의 한 줄 (공책 줄 위. 두 줄이 보통, 세 줄까지)
  g.font = '66px G11';
  let y = 1020;
  for (const ln of wrapText(g, d.line, 1008).slice(0, 3)) {
    r(36, y + 78, 1008, 4, '#ddcfb0');
    g.fillStyle = '#2a2550';
    g.fillText(ln, 36, y + 6);
    y += 84;
  }
  for (; y + 78 <= 1260; y += 84) r(36, y + 78, 1008, 4, '#e9dec5'); // 남은 공책 줄은 옅게
  // 게임 이름 · N일째
  r(36, 1296, 24, 24, '#fcd58e');
  r(42, 1302, 24, 24, '#d39858');
  r(36, 1296, 24, 24, '#fcd58e');
  g.font = '36px G9';
  g.fillStyle = '#6b6394';
  g.fillText('오늘도 물렸다', 78, 1290);
  g.textAlign = 'right';
  g.fillStyle = '#a49cbf';
  g.fillText(`${d.dayNo}일째`, 1044, 1290);
  g.textAlign = 'left';
}

// ───────── 보내기 ─────────

/** 기기 공유 시트로 그림 파일을 보낼 수 있나 (폰). PC는 공유가 되더라도 PNG 저장 쪽이 낫다 */
export function canShareFiles(): boolean {
  if (isNativeApp()) return true;
  try {
    const touch = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
    return touch && !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

function saveFile(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** 보낸다: 폰은 공유 시트(카톡·인스타·사진 저장), 안 되면 PNG 내려받기. 사용자가 공유 시트를 닫으면 'cancelled' */
export async function sendCard(file: File): Promise<'shared' | 'saved' | 'cancelled'> {
  // 앱 웹뷰는 navigator.share가 없고 내려받기도 조용히 실패하므로 앱 공유 시트만 쓴다. 실패하면 던져서 버튼이 「다시 시도」로
  if (isNativeApp()) return shareNative(file, '오늘도 물렸다');
  if (canShareFiles()) {
    try {
      await navigator.share({ files: [file], title: '오늘도 물렸다' });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
      // 막혔으면(권한 등) 내려받기로
    }
  }
  saveFile(file);
  return 'saved';
}
