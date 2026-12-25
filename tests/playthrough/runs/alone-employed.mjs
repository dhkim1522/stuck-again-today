// 가-5 혼자 일하는 사람: 연애 제안은 모두 받지 않고, 첫 직장을 67세 전까지 다닌다. 희망퇴직은 거절하고, 이야기 카드는 놓치지 않는다.
// 직장인이 혼자 사는 판에서 퇴근 뒤 집 카드(가6), 생활 카드와 점심 내기의 빈 날(가3·가4)이 어떻게 이어지는지 본다.
// 근거: docs/game-2.0/revamp/8-playthrough-review-1.md 「가」
import { ROMANCE_OFF, WEEKEND, plainWeekend } from './common.mjs';

export default {
  name: '혼자 일하는 사람',
  seed: 'eb66936b79ed311b938dab872a2cdb6d',
  player: '직장',
  lateShare: 0.4,
  picks: [
    { title: '동기가 소개팅을 제안했다', pick: ['사양한다'] },
    { title: '인사팀의 면담', pick: ['두고 나온다'] },
    { title: '마감 전날 밤', pick: ['서랍에 넣는다'] },
  ],
  prefer: [...ROMANCE_OFF],
  avoid: ['관계를 마친다', '여기서 마친다', '신청한다', '신청서를 받는다', '사직서를 낸다', '그만둔다'],
  weekend: (ctx, options, where) => [...WEEKEND.family, ...WEEKEND.photo, ...WEEKEND.lease, ...plainWeekend(where)],
  tasks: [
    { do: 'buy', age: 29, date: '2026-01-20', minute: 10 * 60, stock: 'robot-chingu', qty: 2 },
    { do: 'sell', age: 29, date: '2026-03-17', minute: 10 * 60, stock: 'robot-chingu', qty: 'max' },
  ],
  expect: {
    29: [
      { label: '소개팅을 사양했다', id: 'blind-date-offer-no', not: ['blind-date-offer-yes'] },
      { label: '달리기 모임에 가지 않았다', not: ['running-relationship:dating', 'running-offer:yes'], any: ['running-offer:no', 'running-offer:missed'] },
    ],
    35: [
      { label: '직장에 다니며 누구와도 사귀지 않는다', state: st => !!st.employer && !st.retired,
        not: ['blind-date-relationship-dating', /^reunion-relationship(-follow-up)?:dating$/, /^running-relationship(-follow-up)?:dating$/] },
    ],
    45: [
      { label: '직장에 다닌다', state: st => !!st.employer && !st.retired },
    ],
    55: [
      { label: '직장에 다닌다', state: st => !!st.employer && !st.retired },
      { label: '희망퇴직을 거절했다', any: ['retire-offer-meeting:leave', /^retire-offer-decide:drawer$/], not: [/^retire-offer-[a-z-]*:apply$/] },
    ],
  },
};
