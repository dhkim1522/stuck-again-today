import { seededLifeMarketsV2 } from '../../../../src/data/lifeMarkets.ts';
import { openChapterMarket } from '../../../../src/engine/chapterMarket.ts';
import { chapterDeadline } from '../../../../src/engine/chapterLife.ts';
import { newAccount, sync, buy, sell, portfolio, CHAPTER_TRADE_RULES } from '../../../../src/engine/player.ts';
const res: string[] = [];
for (let s = +process.argv[2]!; s < +process.argv[3]!; s++) { const hex = (s * 2654435761 >>> 0).toString(16).padStart(8, '0').repeat(4);
  const m = seededLifeMarketsV2(hex)[0]!; const { world, entryDay } = openChapterMarket(m); const last = chapterDeadline(world.calendar, entryDay).day;
  const a = newAccount(world, m.entryDate); let rej = 0, n = 0; const path: string[] = [];
  // 하루 한 종목만: 09:00 뒤 첫 소문을 30분 늦게 전 재산의 95%로 사고 19:00에 판다
  for (let d = entryDay; d < last; d++) { const v = world.day(d); const x = v.news.filter(y => y.date === v.date && y.tag === '소문' && y.stock && y.minute >= 540 && y.minute <= 900).sort((p, q) => p.minute - q.minute)[0];
    if (x) { const at = { day: d, minute: x.minute + 30 }; sync(a, world, at); const p = world.price(x.stock!, at); const qty = Math.floor(Math.max(0, a.cash) * .95 / p);
      if (qty > 0) { const r = buy(a, world, at, x.stock!, qty, 'cash', CHAPTER_TRADE_RULES); r.ok ? n++ : rej++; }
      const e = { day: d, minute: 1140 }; sync(a, world, e); for (const [id, h] of Object.entries(a.holdings)) sell(a, world, e, id, h.qty, CHAPTER_TRADE_RULES); }
    if ((d - entryDay) % 60 === 59) path.push(Math.round(portfolio(a, world, { day: d, minute: 1190 }).total / 1e4) + '만'); }
  res.push(`시장 ${s}: 500만 → ${path.join(' → ')} · 매수 ${n}회, 거절 ${rej}`); }
console.log(res.join('\n'));
