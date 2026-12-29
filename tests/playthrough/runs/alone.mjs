// 가-4 혼자인 사람: 연애 제안은 모두 받지 않고, 29세 첫 직장을 그만두고, 이야기 카드를 자주 놓친다.
import { ROMANCE_OFF, WEEKEND, plainWeekend } from './common.mjs';
import { createHash } from 'node:crypto';

const ROMANCE = /소개팅|지안|해원|달리기|결혼식|안부|만날까|약속|걸을까|차 한 잔|카페/;

export default {
  name: '혼자인 사람',
  seed: '4841f2db159f03e80c0f4130f138b820',
  player: '혼자',
  lateShare: 0.4,
  picks: [
    { title: '동기가 소개팅을 제안했다', pick: ['사양한다'] },
  ],
  prefer: [...ROMANCE_OFF],
  // 연애가 아닌 이야기 카드의 3분의 1을 닫아서 놓친다(날짜와 제목으로 정해서 다시 돌려도 같다)
  miss: (ctx, c) => {
    if (ROMANCE.test(c.title + c.body)) return false;
    const h = createHash('sha256').update(`${ctx.dayPlan?.date}|${c.title}`).digest();
    return h[0] % 3 === 0;
  },
  weekend: (ctx, options, where) => [...WEEKEND.family, ...WEEKEND.photo, ...plainWeekend(where)],
  tasks: [
    { do: 'buy', age: 29, date: '2026-01-21', minute: 10 * 60, stock: 'robot-chingu', qty: 2 },
    { do: 'sell', age: 29, date: '2026-04-21', minute: 10 * 60, stock: 'robot-chingu', qty: 'max' },
    { do: 'resign', age: 29, date: '2026-06-22', minute: 19 * 60 + 30 },
  ],
  expect: {
    29: [
      { label: '소개팅을 사양했다', id: 'blind-date-offer-no', not: ['blind-date-offer-yes'] },
      { label: '달리기 모임에 가지 않았다', not: ['running-relationship:dating', 'running-offer:yes'], any: ['running-offer:no', 'running-offer:missed'] },
      { label: '첫 직장을 그만뒀다', any: [/resign/] },
    ],
  },
};
