// 67세 완주 「내 주식 인생」 카드(1안, 자산 변화 중심). 수첩에서 찢어 낸 세로 한 장에 생애 손익과 나이별 순자산을 남긴다.
import type { CompletedLife } from '../engine/chapterLife.ts';
import morning from '../assets/ending/freeMorning.webp';
import { endingCardData, shortWon } from './endingCardData.ts';
import { won } from './format.ts';
import { CARD_W, drawStatementIcon, hash2, signedAmount, wrapText } from './shareCard.ts';

export const ENDING_CARD_FILE = '내 주식 인생.png';
/** 휴대폰 사진첩과 이야기 공유에 맞춘 9:16 */
export const ENDING_CARD_H = 1920;

/** 하루 카드 글꼴에 굵은 제목(G11B)을 더한다. 캔버스는 글꼴이 없으면 기본 글꼴로 찍으므로 먼저 싣는다 */
const FONTS = ['36px G9', '44px G11', '66px G11B', '84px G14'];
const cardFonts = (): Promise<unknown> => (document.fonts ? Promise.all(FONTS.map((f) => document.fonts.load(f))).catch(() => undefined) : Promise.resolve());

export async function drawEndingCard(record: CompletedLife): Promise<HTMLCanvasElement> {
  const d = endingCardData(record);
  const photo = new Image();
  photo.src = morning;
  await Promise.all([photo.decode(), cardFonts()]);
  const c = document.createElement('canvas');
  c.width = CARD_W;
  c.height = ENDING_CARD_H;
  const g = c.getContext('2d')!;
  const W = CARD_W;
  const H = ENDING_CARD_H;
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

  const ink = '#2a2550', muted = '#6b6394', rule = '#ddcfb0', white = '#fffdf6';
  function label(text: string, x: number, y: number, font: string, fill: string, max: number, align: CanvasTextAlign = 'left') {
    g.font = font;
    g.textAlign = align;
    g.fillStyle = fill;
    g.fillText(text, x, y, max);
  }
  const title = '내 주식 인생';
  const titleY = 78;
  label(title, 36, titleY, '66px G11B', ink, 660);
  const { history } = d;
  if (history.length) {
    const ages = history[0]!.age + '세 ~ ' + history.at(-1)!.age + '세';
    // 두 글꼴의 여백이 달라 실제 글자 아랫선을 기준으로 맞춘다.
    const bottom = titleY + g.measureText(title).actualBoundingBoxDescent;
    g.font = '36px G9';
    const ageY = Math.round(bottom - g.measureText(ages).actualBoundingBoxDescent);
    label(ages, 1044, ageY, g.font, muted, 330, 'right');
  }
  // 블라인드부터 의자 좌판까지 담고 사진 아래 경계는 y=1020에 유지한다.
  const cropHeight = 276;
  const photoY = 1020 - cropHeight * 3;
  const frame = cropHeight * 3 + 24;
  r(30, photoY, 1032, frame, rule);
  r(24, photoY - 12, 1032, frame, white);
  g.drawImage(photo, 37, 96, 336, cropHeight, 36, photoY, 1008, cropHeight * 3);
  for (const x of [72, 864]) r(x, photoY - 24, 144, 36, 'rgba(252,225,160,0.75)');

  const top = photoY + frame + 24;
  drawStatementIcon(g, bad, 36, top, 4);
  label('생애 주식 손익', 150, top, '36px G9', muted, 870);
  const amount = signedAmount(d.pnl);
  label(amount, 150, top + 66, '84px G14', col, 834);
  label(amount, 156, top + 66, '84px G14', col, 834);
  const width = Math.min(834, g.measureText(amount).width);
  label('원', 168 + width, top + 108, '36px G9', col, 42);
  label('최종 순자산', 36, top + 174, '44px G11', ink, 300);
  label(won(d.assets) + '원', 1044, top + 174, '44px G11', ink, 690, 'right');

  const chart = top + 234;
  r(36, chart, 1008, 6, rule);
  label('나이별 순자산', 36, chart + 18, '36px G9', muted, 660);
  const values = history.map(v => v.endCash);
  const hi = Math.max(0, ...values), lo = Math.min(0, ...values);
  // 양쪽에 값이 있으면 0선 위아래로 최소 두 칸씩 확보한다.
  const slots = 33;
  const up = Math.min(slots - (lo < 0 ? 2 : 0), Math.max(hi > 0 ? 2 : 0,
    Math.round(slots * hi / (hi - lo || 1))));
  const plotTop = chart + 72;
  const base = plotTop + up * 6;
  const row = plotTop + slots * 6 + 18;
  const ageY = row + 48;
  r(36, base, 1008, 6, rule);
  history.forEach(({ age, endCash }, i) => {
    const x = 132 + 204 * i;
    if (endCash !== 0) {
      const negative = endCash < 0;
      const ratio = negative ? (slots - up) * endCash / lo : up * endCash / hi;
      const h = 6 * Math.max(2, Math.round(ratio));
      const y = negative ? base + 6 : base - h;
      r(x - 42, y, 84, h, negative ? '#3f6fd8' : muted);
      r(x - 42, negative ? y + h - 6 : y, 84, 6, ink);
    }
    label(shortWon(endCash), x, row, '36px G9', ink, 186, 'center');
    label(age + '세', x, ageY, '36px G9', muted, 180, 'center');
  });

  const footerY = H - 54;
  if (d.memory) {
    // 나이 글자 아래 42px을 비우고 마지막 공책 줄은 게임 이름 위에서 끝낸다.
    const memoryY = ageY + 36 + 42;
    const height = footerY - 6 - memoryY;
    const max = 1008;
    let lines: string[] = [];
    let step = 0;
    for (const size of [44, 36, 27, 18]) {
      g.font = size % 11 === 0 ? size + 'px G11' : size + 'px G9';
      step = Math.ceil(size / 6) * 6 + (size >= 36 ? 30 : 18);
      lines = wrapText(g, d.memory, max);
      if (lines.length * step <= height) break;
    }
    const start = memoryY + 6 * Math.floor((height - step * lines.length) / 12);
    lines.forEach((line, i) => {
      const y = start + step * i;
      label(line, 36, y, g.font, ink, max);
      r(36, y + step - (step >= 66 ? 18 : 12), max, 6, rule);
    });
  }
  r(42, H - 42, 24, 24, '#d39858');
  r(36, H - 48, 24, 24, '#fcd58e');
  label('오늘도 물렸다', 78, footerY, '36px G9', muted, 660);
  return c;
}

/** 미리보기와 공유가 같은 그림을 쓰도록 한 번 그려 파일로 만든다 */
export async function prepareEndingCard(record: CompletedLife): Promise<File> {
  const canvas = await drawEndingCard(record);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) throw new Error('PNG');
  return new File([blob], ENDING_CARD_FILE, { type: 'image/png' });
}
