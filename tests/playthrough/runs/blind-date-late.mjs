// 소개팅 상대에게 늦게 답하는 사람: 29세에 소개팅 상대만 만나고 지안과는 사귀지 않는다. 35세 1~2월 재회 뒤 받은
// 「앞으로도 만날까요」를 닫아 두었다가 16일 뒤에 다시 열어, 답장을 미룬 문장(받은 지 15~42일)이 뜨는지 보고 교제한다.
// 근거: docs/game-2.0/revamp/8-playthrough-review-1.md 「가1」(지안과 사귀지 않으면 재회 일정은 그대로),
// src/engine/blindDateWindows.ts의 replyClosesAt, src/data/blindDateCards.ts의 BLIND_DATE_RELATIONSHIP_LATE_TEXT
import { BLIND_DATE_ON, JIAN_ON, WEEKEND, plainWeekend } from './common.mjs';

const LATE_AFTER_DAYS = 16;
let firstSeen = null;
const daysSince = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
const lateEnough = ctx => !!firstSeen && !!ctx.dayPlan && daysSince(firstSeen, ctx.dayPlan.date) >= LATE_AFTER_DAYS;

export default {
  name: '늦게 답하는 사람',
  seed: '35663b51d454237d11bbd4c3cf702d85',
  player: '늦답',
  lateShare: 0.3,
  picks: [
    { title: '앞으로도 만날까요', text: '답장을 미룬 사이', pick: ['교제하기'] },
    {
      title: '앞으로도 만날까요',
      when: ctx => { firstSeen ??= ctx.dayPlan?.date ?? null; return true; },
      otherwise: 'close', reopen: true, reopenWhen: lateEnough,
    },
  ],
  prefer: BLIND_DATE_ON,
  avoid: [...JIAN_ON, '관계를 마친다', '여기서 마친다', '인사하고 마친다', '여기까지만 한다', '사양한다'],
  weekend: (ctx, options, where) => [...WEEKEND.blindDate, ...WEEKEND.family, ...WEEKEND.photo, ...plainWeekend(where)],
  tasks: [],
  expect: {
    29: [
      { label: '소개팅에 나갔다', id: 'blind-date-offer-yes' },
      { label: '지안과 사귀지 않는다', state: st => !st.facts.some(f => /^running-relationship(-follow-up)?:dating$/.test(f.id)) },
    ],
    35: [
      { label: '재회했다', any: ['blind-date-reunion-yes', 'blind-date-reunion-walk'] },
      { label: '늦게 답하고 교제한다', id: 'blind-date-relationship-dating' },
    ],
  },
};
