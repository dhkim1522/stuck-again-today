// 이야기 「판 종목을 동기가 산다」의 화면 카드. 규칙은 src/engine/soldStockMate.ts, 문구는 src/data/stories/soldStockMate.ts
// 그림 기록은 docs/art/sold-stock-mate/result.md. 15:40 그림은 본문과 같은 등락 갈래를 따른다(합친 한 장도 같다)
import lunchArt from '../assets/events/soldMateLunch.webp';
import downArt from '../assets/events/soldMateDown.webp';
import flatArt from '../assets/events/soldMateFlat.webp';
import upArt from '../assets/events/soldMateUp.webp';
import {
  SOLD_MATE_COPY as COPY, SOLD_STOCK_MATE_RULES as RULES, soldMateMove, type SoldMateChoice, type SoldMateMove,
} from '../data/stories/soldStockMate.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { sync } from '../engine/player.ts';
import {
  SOLD_MATE_LUNCH_STOP, SOLD_MATE_REPORT_STOP, soldMateOpened, soldMateRate, soldStockMate,
} from '../engine/soldStockMate.ts';
import { pct } from './format.ts';
import { markSeen, now, type ChoiceReceipt, type Game } from './game.ts';
import type { LifeStoryCardDetails } from './lifeStoryCards.ts';
import { stockOf } from './market.ts';

export type SoldMateCardId = typeof SOLD_MATE_LUNCH_STOP | typeof SOLD_MATE_REPORT_STOP;
export type SoldMateCardChoice = 'sold-mate-why' | 'sold-mate-stop' | 'sold-mate-seen' | 'sold-mate-stock';

const CARD_IDS: readonly string[] = [SOLD_MATE_LUNCH_STOP, SOLD_MATE_REPORT_STOP];
export const isSoldMateCard = (id: string): id is SoldMateCardId => CARD_IDS.includes(id);
export const isSoldMateCardChoice = (choice: unknown): choice is SoldMateCardChoice =>
  typeof choice === 'string' && choice.startsWith('sold-mate-');

/** 속보 창과 같은 두 버튼(EventModal의 「닫기」「관련 종목 보기」) */
const CLOSE = '닫기';
const RELATED = '관련 종목 보기';

const readKeys = (id: SoldMateCardId, day: number) => [`story-dismissed:${id}:${day}`, `story-read:${id}:${day}`];
const read = (game: Game, id: SoldMateCardId, day: number) => game.seen.includes(readKeys(id, day)[1]!);
const action = (choice: SoldMateCardChoice, label: string, variant?: 'primary') =>
  ({ choice, label, cost: 0, requiredCash: 0, minutes: 0, ...(variant && { variant }) });
const between = (at: GameTime, from: number, until: number) => at.minute >= from && at.minute < until;
const fill = (text: string, stock: string, rate?: number) =>
  text.replace('{종목}', stockOf(stock).name).replace('{등락}', rate === undefined ? '' : pct(rate));

const REPORT_ART: Record<SoldMateMove, string> = { up: upArt, down: downArt, flat: flatArt };

/** 15:40 장면의 본문. 12:00 이후에 팔아 점심 장면이 없던 날은 산 이야기와 성적을 한 장에 합친다 */
export function soldMateReportText(game: Game): string | undefined {
  const rec = soldStockMate(game.account);
  if (!rec) return;
  const rate = soldMateRate(game.world, rec);
  const move = soldMateMove(rate);
  return fill(rec.lunchDay === undefined ? COPY.report.merged[move] : COPY.report.text[move], rec.stock, rate);
}

export function soldMateCardDetails(game: Game, at: GameTime): LifeStoryCardDetails | undefined {
  const rec = soldStockMate(game.account);
  if (!game.life || !rec) return;
  const common = { priority: -1 };
  if (soldMateOpened(game.account, 'lunch', at.day) && !rec.choice && between(at, RULES.lunchMinute, RULES.reportMinute)) {
    const { day } = at;
    return { ...common, art: lunchArt, id: SOLD_MATE_LUNCH_STOP, from: { day, minute: RULES.lunchMinute },
      title: COPY.lunch.title, text: fill(COPY.lunch.text, rec.stock), answerBy: { day, minute: RULES.reportMinute },
      actions: [action('sold-mate-why', COPY.lunch.choices.why.label), action('sold-mate-stop', COPY.lunch.choices.stop.label)] };
  }
  if (soldMateOpened(game.account, 'report', at.day) && between(at, RULES.reportMinute, TIME.afterClose)
    && !read(game, SOLD_MATE_REPORT_STOP, at.day)) {
    const { day } = at;
    const art = REPORT_ART[soldMateMove(soldMateRate(game.world, rec))];
    return { ...common, art, id: SOLD_MATE_REPORT_STOP, from: { day, minute: RULES.reportMinute },
      title: COPY.report.title, text: soldMateReportText(game)!,
      actions: [action('sold-mate-seen', CLOSE), action('sold-mate-stock', RELATED, 'primary')] };
  }
}

/** 빨리 감기가 멈출 다음 시각(점심 12:20, 성적 15:40). 그 시각에 열리는지는 미리 동기화해 본다 */
export function nextSoldMateMinute(game: Game, at: GameTime): number | undefined {
  const rec = soldStockMate(game.account);
  if (!game.life || !rec || rec.unscheduled) return;
  const scenes = [['lunch', RULES.lunchMinute, rec.lunchDay], ['report', RULES.reportMinute, rec.reportDay]] as const;
  for (const [scene, minute, day] of scenes) {
    if (day !== at.day || at.minute >= minute) continue;
    const preview = structuredClone(game.account);
    sync(preview, game.world, { day: at.day, minute });
    if (soldMateOpened(preview, scene, at.day)) return minute;
  }
}

const COMMAND: Partial<Record<SoldMateCardChoice, SoldMateChoice>> = { 'sold-mate-why': 'why', 'sold-mate-stop': 'stop' };

export async function chooseSoldMateCard(game: Game, id: SoldMateCardId, choice: SoldMateCardChoice):
  Promise<(ChoiceReceipt & { after?: string; openStock?: string }) | undefined> {
  const from = now(game);
  const receipt = { from, to: from, minutes: 0, cash: 0 };
  const rec = soldStockMate(game.account);
  if (!rec) return;
  if (choice === 'sold-mate-seen' || choice === 'sold-mate-stock') {
    if (id !== SOLD_MATE_REPORT_STOP) return;
    for (const key of readKeys(id, from.day)) markSeen(game, key);
    return choice === 'sold-mate-stock' ? { ...receipt, openStock: rec.stock } : receipt;
  }
  const command = COMMAND[choice];
  if (id !== SOLD_MATE_LUNCH_STOP || !command || !await game.commands?.soldMate(from.day, command)) return;
  return { ...receipt, after: COPY.lunch.choices[command].reply };
}
