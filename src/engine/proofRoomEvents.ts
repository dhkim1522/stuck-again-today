// life-v3 수익 인증방(src/data/lifeV3/proofRoom.ts)을 장 시장에 붙인다.
// 정해 둔 날에는 종목 시세를 정해 둔 길로 맞추고 공개 기사를 낸다. 앞뒤로는 다른 기업 사건과 세력이 이 종목에 붙지 않는다.
import { proofRoomEventOf, type ProofRoomEvent } from '../data/lifeMarkets.ts';
import { PROOF_ROOM_ID, PROOF_ROOM_RULES, proofRoomCopy } from '../data/lifeV3/proofRoom.ts';
import { TIME } from '../data/time.ts';
import type { Calendar } from './calendar.ts';
import type { EventState, NewsItem } from './events.ts';
import type { EventSource } from './world.ts';

type Source = EventSource<EventState, NewsItem>;

/** 이 장 시드의 인증방. 29세 장의 v3 판에만 있다 */
export function chapterProofRoom(seed: string): ProofRoomEvent | undefined {
  const event = proofRoomEventOf(seed);
  return event && seed.endsWith(':' + event.chapter) ? event : undefined;
}

function windowOf(event: ProofRoomEvent, calendar: Calendar) {
  const R = PROOF_ROOM_RULES;
  const invite = calendar.indexOf(event.invite);
  const quietUntil = calendar.indexOf(R.quietUntil);
  if (invite < 0 || quietUntil < 0) throw new RangeError('인증방 날짜가 거래일이 아니다');
  for (const { date } of event.days) if (calendar.indexOf(date) < 0) throw new RangeError('인증방 시세 날짜가 거래일이 아니다: ' + date);
  // 마지막 날이 달력 밖이면 그날까지 하루씩 센다
  let through = quietUntil;
  while (calendar.dateOf(through + 1) <= R.through) through++;
  return { storyFrom: invite - R.storyLead, pumpFrom: invite - R.pumpLead, quietUntil, through };
}

/**
 * 정해 둔 점 사이를 몇 분마다 이어서 계단처럼 뛰지 않게 한다. 그사이 분봉은 평소처럼 흔들린다.
 * steady까지는 1분마다 맞춘다. 기사에 적힌 수(「아침에 8%」)가 분봉의 흔들림으로 어긋나지 않는다
 */
const PIN_STEP_MINUTES = 5;
export function pinPath(points: readonly (readonly [number, number])[], steady?: number): [number, number][] {
  const out: [number, number][] = [];
  points.forEach(([minute, change], n) => {
    const prev = points[n - 1];
    if (prev) {
      const step = steady !== undefined && minute <= steady ? 1 : PIN_STEP_MINUTES;
      for (let m = prev[0] + step; m < minute; m += step) {
        out.push([m, prev[1] + (change - prev[1]) * (m - prev[0]) / (minute - prev[0])]);
      }
    }
    out.push([minute, change]);
  });
  return out;
}

/** 무작위 기업 사건이 이 종목에 새로 붙지 않는 날 */
export function proofRoomCompanyReservation(seed: string, calendar: Calendar) {
  const event = chapterProofRoom(seed);
  if (!event) return;
  const { storyFrom, quietUntil } = windowOf(event, calendar);
  return (day: number, stock: string) => stock === event.stock && day >= storyFrom && day <= quietUntil;
}

/** 정해 둔 시세와 공개 기사를 더한다. 앞뒤로 세력이 붙지 않게 막는다 */
export function withProofRoomEvents(base: Source, calendar: Calendar, seed: string): Source {
  const event = chapterProofRoom(seed);
  if (!event) return base;
  const { pumpFrom, through } = windowOf(event, calendar);
  const story = `${PROOF_ROOM_ID}:${event.stock}:${event.invite}`;
  return {
    initial: base.initial,
    planDay(state, ctx) {
      const result = base.planDay(state, ctx);
      const stock = ctx.stocks.find(candidate => candidate.id === event.stock);
      if (!stock) return result;
      if (ctx.day >= pumpFrom && ctx.day <= through) {
        result.impulses.push({ kind: 'quiet', stock: stock.id, minute: TIME.preOpen - 1 });
      }
      const today = event.days.find(day => day.date === ctx.date);
      for (const [minute, change] of pinPath(today?.points ?? [], today?.steady)) result.impulses.push({ kind: 'pin', stock: stock.id, change, minute });
      const items = event.news.filter(item => item.date === ctx.date);
      for (const { stage, minute, tag, direction } of items) {
        const copy = proofRoomCopy(event.kind, stage, stock.id);
        result.news.push({
          title: copy.title.replaceAll('{stock}', stock.name), body: copy.body.replaceAll('{stock}', stock.name),
          id: `${story}:${stage}`, story, stage, template: PROOF_ROOM_ID, layer: 'company', tag,
          stock: stock.id, sectors: [stock.sector], date: ctx.date, minute, headline: true,
          direction, impact: { direction, stocks: { [stock.id]: direction }, sectors: [], market: false },
        });
      }
      if (items.length) result.news.sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
      return result;
    },
    afterDay: base.afterDay && ((state, ctx, day, before, news) => base.afterDay!(state, ctx, day, before, news)),
  };
}
