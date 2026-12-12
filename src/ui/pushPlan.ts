// 닫아 둔 동안의 알림 계획 (V3-5, 기획서 7장 "알림").
// 세상은 시드로 정해지고, 창을 닫아 둔 동안에는 매매가 없고(예약 주문 없음), 게임 시계는 저장된 (게임 시각, 현실 시각, 배속)으로 흐른다.
// 그래서 지금 계좌 그대로 앞으로 며칠 동안 올 알림과 그 현실 시각을 여기서 미리 계산해 서버에 올린다(push.ts).
// 서버는 그때가 되면 한도(소문·공식 발표 하루 2, 합쳐 4)와 밤 규칙(23:00~07:00은 모아서 아침에)대로 보낸다(server/src/push.ts).
// 보내는 것은 켜 둔 동안의 알림(notify.ts)과 같다: ① 보유 종목 소문·공식 발표 ② 보유 종목 ±10%·상한가·하한가(종목마다 하루 한 번)
// ③ 20:00 결산 도착 ④ 월급날 아침. 글은 src/data/notices.ts.

import { MONEY } from '../data/money.ts';
import { fillNotice, NOTICES } from '../data/notices.ts';
import { TIME } from '../data/time.ts';
import { isMarketOpen, type GameTime } from '../engine/clock.ts';
import { specialDaysOf } from '../engine/conditions.ts';
import { loadAccount, saveAccount, sync } from '../engine/player.ts';
import type { PushItem } from '../net/types.ts';
import { pct, won } from './format.ts';
import { now, world, type Game } from './game.ts';
import { quote, stockOf } from './market.ts';
import { displayMarketArticle } from './marketArticle.ts';
import { marginCallText, marginShortText } from './credit.ts';

/** 얼마나 앞까지: 현실 시간(시간)과 거래일 수 중 먼저 닿는 쪽, 줄 수 (서버 rules.ts PUSH.items보다 작게) */
export const PLAN = { hours: 72, days: 8, max: 60 };

const DAY_MINUTES = TIME.forcedSleepMinute - TIME.wakeMinute;

/** 그 게임 시각이 되는 현실 시각 (ms). 지금 시계가 그대로라면 */
export function realAt(g: Game, t: GameTime): number {
  const c = g.clock;
  const minutes = (t.day - c.game.day) * DAY_MINUTES + (t.minute - c.game.minute);
  return c.real + (minutes * TIME.realMsPerGameMinuteAt1x) / c.speed;
}

/** 지금(realNow)부터 앞으로 올 알림. skew는 이 기기 시계가 서버보다 빠른 만큼(ms): 서버 시계로 바꿔 적는다 */
export function planPush(g: Game, realNow = Date.now(), skew = 0): PushItem[] {
  const t0 = now(g, realNow);
  const tEnd = now(g, realNow + PLAN.hours * 3_600_000);
  const last = Math.min(tEnd.day, t0.day + PLAN.days);
  const a = loadAccount(saveAccount(g.account));
  sync(a, world, t0);
  const held = Object.keys(a.holdings).filter((id) => a.holdings[id]!.qty > 0);
  const out: PushItem[] = [];
  const after = (t: GameTime) => (t.day > t0.day || t.minute > t0.minute) && (t.day < tEnd.day || t.minute <= tEnd.minute);
  const add = (t: GameTime, key: string, kind: PushItem['kind'], body: string) => {
    if (after(t)) out.push({ key, at: Math.round(realAt(g, t) - skew), kind, body });
  };
  for (let d = t0.day; d <= last; d++) {
    const date = world.calendar.dateOf(d);
    // 월급날 아침 (월급이 들어오는 때)
    if (specialDaysOf(world.calendar, d, a.startDay).includes('payday')) add({ day: d, minute: MONEY.morningMinute }, `p:${date.slice(0, 7)}`, 'payday', NOTICES.payday);
    // 신용 반대매매 (장이 열리는 08:00, 전날 결산에서 담보 부족이었으면. 서버의 종류는 움직임으로)
    const open = { day: d, minute: TIME.preOpen };
    if (after(open) && a.credit?.short !== undefined) {
      sync(a, world, open);
      const text = marginCallText(a, d);
      if (text) add(open, `mc:${d}`, 'move', text);
    }
    if (held.length) {
      // 보유 종목의 소문·공식 발표 (지켜보는 동안 뜨는 그날 소식만, news.ts newsBetween과 같게)
      for (const x of world.day(d).news) {
        if (x.date !== date || !x.stock || !held.includes(x.stock) || (x.tag !== '소문' && x.tag !== '공식 발표')) continue;
        if (x.minute <= TIME.wakeMinute || x.minute >= TIME.forcedSleepMinute) continue;
        const stock = stockOf(x.stock).name;
        const { title } = displayMarketArticle(x, stock);
        add({ day: d, minute: x.minute }, `n:${x.id}`, 'news', fillNotice(NOTICES.news, { stock, tag: x.tag, title }));
      }
      // 보유 종목 ±10%·상한가·하한가: 장이 열린 동안 처음 닿은 때
      for (const id of held) {
        if (!world.day(d).stocks[id]) continue;
        for (let m = TIME.preOpen + 1; isMarketOpen(m); m++) {
          const q = quote(id, { day: d, minute: m });
          if (!q.limit && Math.abs(q.change) < 0.1) continue;
          const text = q.limit === 'upper' ? NOTICES.upper : q.limit === 'lower' ? NOTICES.lower : NOTICES.move;
          add({ day: d, minute: m }, `m:${id}:${d}`, 'move', fillNotice(text, { stock: q.stock.name, change: pct(q.change) }));
          break;
        }
      }
    }
    // 20:00 결산 도착 (그날 결산을 같은 계좌로 미리 해 본다)
    const close = { day: d, minute: TIME.afterClose };
    if (after(close)) {
      sync(a, world, close);
      const rec = a.days.find((r) => r.day === d);
      // 신용 담보 부족이면 결산 알림 대신 반대매매 예고
      if (rec) add(close, `s:${d}`, 'settle', rec.credit?.short ? marginShortText(rec.credit.ratio) : fillNotice(NOTICES.settle, { pnl: `${rec.pnl >= 0 ? '+' : '-'}${won(Math.abs(rec.pnl))}원` }));
    }
  }
  return out.sort((x, y) => x.at - y.at).slice(0, PLAN.max);
}
