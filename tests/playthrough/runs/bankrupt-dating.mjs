// 사귀는 채로 망한 사람: 「크게 망한 사람」(big-loss)과 같은 씨앗·매매로 35세 4월에 파산해 「사흘」에 든다.
// 다른 점은 연애다. 29세 소개팅 상대와 계속 만나고 지안과는 사귀지 않으며, 35세 2월 「앞으로도 만날까요」에서 교제한다.
// 그래서 파산과 「사흘」을 소개팅 상대와 사귀는 채로 지난다(1회차 big-loss는 지안과 사귀는 채였고 소개팅 상대는 가끔 만나는 사이였다).
// 근거: 1회차 big-loss story-35.md(2032-02-09 「앞으로도 만날까요」, 2032-05-11 「빈 계좌의 아침」)
import bigLoss from './big-loss.mjs';
import { BLIND_DATE_ON, JIAN_ON, WEEKEND, plainWeekend } from './common.mjs';

const dateOf = (st, id) => st?.facts?.find(f => f.id === id)?.date;

export default {
  ...bigLoss,
  name: '사귀는 채로 망한 사람',
  player: '연망',
  picks: [
    { title: '앞으로도 만날까요', pick: ['교제하기'] },
    ...bigLoss.picks,
  ],
  prefer: [...BLIND_DATE_ON, ...bigLoss.prefer],
  avoid: [...JIAN_ON, '관계를 마친다', '여기서 마친다', '인사하고 마친다', '여기까지만 한다'],
  weekend: (ctx, options, where) => [...WEEKEND.blindDate, ...WEEKEND.family, ...WEEKEND.photo, ...plainWeekend(where)],
  expect: {
    29: [
      { label: '소개팅에 나갔다', id: 'blind-date-offer-yes' },
      { label: '지안과 사귀지 않는다', state: st => !st.facts.some(f => /^running-relationship(-follow-up)?:dating$/.test(f.id)) },
    ],
    35: [
      { label: '소개팅 상대와 교제한다', id: 'blind-date-relationship-dating' },
      ...bigLoss.expect[35],
      { label: '교제를 시작한 뒤 「사흘」에 들었다', state: st => {
        const dating = dateOf(st, 'blind-date-relationship-dating');
        const start = st?.facts?.find(f => f.id.startsWith('three-days-start:'))?.date;
        return !!dating && !!start && dating <= start;
      } },
    ],
  },
};
