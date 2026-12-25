// 가-1 오래 만난 사람: 29세에 지안과 사귀고 35세 6월에 정리, 소개팅 상대와 교제, 돌아온 연락은 털어놓고, 통장은 그대로, 희망퇴직은 거절.
// 근거: docs/game-2.0/revamp/7-final-playthrough.md 「가」, stories/3-returned.md 1절(옛 연인 조건)
import { BLIND_DATE_ON, JIAN_ON, WEEKEND, plainWeekend } from './common.mjs';

export default {
  name: '오래 만난 사람',
  seed: '35663b51d454237d11bbd4c3cf702d85',
  player: '오래',
  lateShare: 0.45,
  picks: [
    { title: '지안의 메시지', pick: ['교제를 정리한다'] },
    { title: '동기의 결혼식 초대', pick: ['마음만 전한다'] },
    // 35세 1월에는 아직 지안과 사귀는 중이라 「교제하기」가 없다. 답하지 않고 닫아 두고, 6월에 지안과 정리한 다음 날 일정에서 다시 연다
    { title: '앞으로도 만날까요', pick: ['교제하기'], otherwise: 'close', reopen: true,
      reopenWhen: ctx => !!ctx.state?.facts?.some(f => f.id === 'running-reconnect:end') },
    { title: '밤 열 시의 메시지', pick: ['답장한다'] },
    { title: /통화$/, pick: ['어젯밤 일을 말한다'] },
    { title: '지안의 두 번째 메시지', pick: ['경비실에 부탁한다'] },
    { title: '엄마의 전화', pick: ['주말에 간다'] },
    { title: '아버지 이름의 통장', pick: ['아버지께 전화한다'] },
    { title: '아버지의 대답', pick: ['그냥 두자고 한다'] },
    { title: '앞으로 지낼 집', pick: ['함께 살 집을 알아본다', '지금 집에 계속 산다'] },
    { title: '집을 알아본 뒤', pick: ['견적을 확인한다'] },
    { title: '인사팀의 면담', pick: ['두고 나온다'] },
    { title: '마감 전날 밤', pick: ['서랍에 넣는다'] },
    { title: '문 닫기 전, 그 카페', pick: ['같이 가자고 한다'] },
  ],
  prefer: [...BLIND_DATE_ON, ...JIAN_ON],
  avoid: ['관계를 마친다', '여기서 마친다', '인사하고 마친다', '여기까지만 한다', '사양한다'],
  weekend: (ctx, options, where) => [...WEEKEND.blindDate, ...WEEKEND.jian, ...WEEKEND.family, ...WEEKEND.weddings, ...WEEKEND.photo, ...WEEKEND.lease, ...plainWeekend(where)],
  tasks: [
    { do: 'buy', age: 29, date: '2026-01-14', minute: 10 * 60, stock: 'robot-chingu', qty: 3 },
    { do: 'sell', age: 29, date: '2026-02-24', minute: 11 * 60, stock: 'robot-chingu', qty: 'max' },
    { do: 'shop', age: 35, date: '2032-01-20', minute: 19 * 60, item: '세이지 맨투맨' },
  ],
  expect: {
    29: [
      { label: '소개팅에 나갔다', id: 'blind-date-offer-yes' },
      { label: '지안과 사귄다', any: ['running-relationship:dating', 'running-relationship-follow-up:dating'] },
    ],
    35: [
      { label: '6월에 지안과 정리했다', id: 'running-reconnect:end' },
      { label: '소개팅 상대와 교제한다', id: 'blind-date-relationship-dating' },
      { label: '해원의 결혼식에는 가지 않았다', id: 'reunion-offer:no', not: [/^reunion-relationship(-follow-up)?:dating$/] },
      { label: '돌아온 연락을 털어놓았다', id: 'returned-tell:tell', not: ['returned-tell:hide'] },
    ],
    45: [
      { label: '통장을 그대로 둔다', id: 'passbook-story:hold', not: ['passbook-story:sell'] },
    ],
    55: [
      { label: '희망퇴직을 거절했다', any: ['retire-offer-meeting:leave', /^retire-offer-decide:drawer$/], not: [/^retire-offer-[a-z-]*:apply$/] },
    ],
    67: [
      { label: '그 카페에 같이 간다', id: 'blind-date-closing-together' },
    ],
  },
};
