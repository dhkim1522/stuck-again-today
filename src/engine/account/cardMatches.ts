import type { LifeCard } from '../../data/lifeCards.ts';
import type { TodayConditions } from '../conditions.ts';

/** 카드의 when 조건이 그날과 맞는지 (기존 판과 새 판이 같이 쓴다) */
export function cardMatches(card: LifeCard, c: TodayConditions): boolean {
  const w = card.when;
  if (!w) return true;
  if (w.months && !w.months.includes(Number(c.date.slice(5, 7)))) return false;
  if (w.weekdays && !w.weekdays.includes(c.weekday)) return false;
  if (w.season && !w.season.includes(c.season)) return false;
  if (w.weather && !w.weather.includes(c.weather)) return false;
  if (w.special && !w.special.some((s) => c.special.includes(s))) return false;
  if (w.mood && !w.mood.includes(c.account)) return false;
  if (w.event && !w.event.some((e) => c.events.ongoing.some((o) => o.template === e) || c.events.today.some((n) => n.template === e))) return false;
  return true;
}
