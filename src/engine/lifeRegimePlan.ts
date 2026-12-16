import { EVENTS } from '../data/events.ts';
import { HOLIDAYS } from '../data/holidays.ts';
import { RECOVERY_LIFE_MARKET_SERIES_EVENTS, type LifeMarketSeriesEvents } from '../data/lifeMarketSeriesEvents.ts';
import { LIFE_REGIME_NEWS } from '../data/lifeRegimeNews.ts';
import { LIFE_REGIME_IMPACTS, REGIME_TIMING, MOVABLE_LIFE_SERIES, LIFE_SERIES_SELECTION, type LifeRegime } from '../data/lifeRegimes.ts';
import { Calendar } from './calendar.ts';
import { FIRST_LIFE_MARKET_EVENTS } from '../data/firstLifeMarketEvents.ts';
import { STOCKS } from '../data/stocks.ts';
import { fitsPick, type ScheduledEventStart } from './events.ts';
import { Rng } from './rng.ts';

export function planLifeRegimes(seed: string, dates: readonly { startDate: string; entryDate: string }[]): LifeMarketSeriesEvents[] {
  const rng = Rng.of(seed, 'life-regime-v1');
  const remaining = Object.keys(LIFE_REGIME_IMPACTS) as LifeRegime[];
  const doubleChapter = rng.int(0, dates.length - 1);
  return dates.map(({ startDate, entryDate }, index) => {
    const seriesRng = Rng.of(seed, 'chapter-series', index);
    const base = RECOVERY_LIFE_MARKET_SERIES_EVENTS[index]!;
    const candidates = index === 0 ? [...base.schedule, ...FIRST_LIFE_MARKET_EVENTS.schedule] : base.schedule;
    const chosen = candidates.filter(() => seriesRng.chance(LIFE_SERIES_SELECTION.include));
    const closures = chosen.some(start => start.template === 'emergency-market-reopen') ? base.closures : [];
    const calendar = new Calendar(startDate, [...HOLIDAYS, ...closures]);
    const entry = calendar.indexOf(entryDate);
    const templates = [...base.templates, ...FIRST_LIFE_MARKET_EVENTS.templates]
      .filter(tpl => chosen.some(start => start.template === tpl.id));
    const schedule: ScheduledEventStart[] = chosen.map(start => {
      if (!MOVABLE_LIFE_SERIES.has(start.template)) return start;
      const offset = seriesRng.int(-LIFE_SERIES_SELECTION.moveDays, LIFE_SERIES_SELECTION.moveDays);
      return { ...start, date: calendar.dateOf(calendar.indexOf(start.date) + offset) };
    });
    if (index === 0) {
      const opening = Rng.of(seed, 'opening-story');
      const pairs = EVENTS.filter(t => t.layer === 'company' && t.weight > 0 && t.start === 'rumor' &&
        t.stages.rumor?.hype && (!t.since || t.since <= entryDate))
        .map(template => ({ template, stocks: STOCKS.filter(stock =>
          (!stock.since || stock.since <= entryDate) && fitsPick(template, stock)) }))
        .filter(pair => pair.stocks.length);
      const { template, stocks } = opening.pick(pairs);
      schedule.push({ date: entryDate, minute: opening.int(...LIFE_SERIES_SELECTION.openingMinute),
        template: template.id, stock: opening.pick(stocks).id });
    }
    const windows = index === doubleChapter ? [REGIME_TIMING.firstDay, REGIME_TIMING.secondDay] : [
      [REGIME_TIMING.firstDay[0], REGIME_TIMING.secondDay[1]] as const,
    ];
    for (const window of windows) {
      const regime = remaining.splice(rng.int(0, remaining.length - 1), 1)[0]!;
      const id = `life-regime-${regime}`;
      const strength = rng.range(...REGIME_TIMING.strength);
      const days = rng.int(...REGIME_TIMING.duration);
      const minute = rng.int(...REGIME_TIMING.minute);
      const date = calendar.dateOf(entry + rng.int(window[0], window[1]));
      templates.push({ id, layer: 'macro', weight: 0, days, start: 'report', impact: {}, stages: {
        report: { ...LIFE_REGIME_NEWS[regime], tag: '후속 보도', headline: true,
          impactOverride: LIFE_REGIME_IMPACTS[regime], impact: strength, shock: strength * REGIME_TIMING.initialReaction },
      } });
      schedule.push({ template: id, date, minute });
    }
    return { templates, schedule, closures };
  });
}
