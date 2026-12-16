import { delistingCopy } from '../data/delistingCopy.ts';
import { DELISTING_RULES } from '../data/delistingRules.ts';
import { TIME } from '../data/time.ts';
import type { Calendar } from './calendar.ts';
import { chapterDelisting, delistingBulletinOn, isDelisted } from './delisting.ts';
import type { EventState, NewsItem } from './events.ts';
import type { EventSource } from './world.ts';

type Source = EventSource<EventState, NewsItem>;

export function delistingCompanyReservation(seed: string) {
  const plan = chapterDelisting(seed);
  if (!plan) return;
  const through = plan.outcome === 'exit' ? plan.exitDay : plan.decisionDay;
  return (day: number, stock: string) => stock === plan.stock && day >= plan.warningDay && day <= through;
}

/** 거래소 공시와 같은 시각에 회사의 가치·심리 충격을 보낸다. */
export function withDelistingEvents(base: Source, calendar: Calendar, seed: string): Source {
  const plan = chapterDelisting(seed);
  return {
    initial: base.initial,
    planDay(state, ctx) {
      const listed = new Set(ctx.stocks.map(stock => stock.id));
      state.active = state.active.filter(story => !story.stock || listed.has(story.stock));
      const result = base.planDay(state, ctx);
      if (!plan) return result;
      const bulletin = delistingBulletinOn(plan, ctx.day);
      const stock = ctx.stocks.find(candidate => candidate.id === plan.stock);
      if (!bulletin || !stock) return result;

      const { stage, minute } = bulletin;
      const story = `delisting:${stock.id}:${calendar.dateOf(plan.warningDay)}`;
      const reaction = stage === 'exit' ? undefined : DELISTING_RULES.reactions[stage];
      const direction = Math.sign(reaction?.mood ?? -1);
      const item: NewsItem = {
        ...delistingCopy(stage, stock.name, calendar.dateOf(plan.exitDay)),
        id: `${story}:${stage}`, story, stage: stage === 'revive' ? 'market-revive' : stage,
        template: 'delisting', layer: 'company',
        tag: stage === 'warning' ? '소문' : stage === 'clear' ? '해명' : '공식 발표',
        stock: stock.id, sectors: [stock.sector], date: ctx.date, minute, headline: true,
        direction, impact: { direction, stocks: { [stock.id]: direction }, sectors: [], market: false },
      };
      result.news.push(item);
      result.news.sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
      if (reaction) {
        // 프리장 첫 호가부터 반영한다. 공시는 08:00에 공개된다.
        const beforeOpen = TIME.preOpen - 1;
        result.impulses.push(
          { kind: 'mood', scope: 'stock', size: reaction.mood, stock: stock.id, minute: beforeOpen },
          { kind: 'value', size: reaction.value, days: reaction.days, stock: stock.id, minute: beforeOpen },
        );
      }
      return result;
    },
    afterDay(state, ctx, day, before, news) {
      const all = base.afterDay?.(state, ctx, day, before, news) ?? news;
      return all.filter(item => item.template === 'delisting' || !item.stock || item.date !== ctx.date ||
        !isDelisted(seed, item.stock, { day: ctx.day, minute: item.minute }));
    },
  };
}
