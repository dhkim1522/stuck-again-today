// 가-3 크게 망한 사람: 35세에 옷을 사 두고, 회사를 그만둔 뒤 땅속자원을 신용으로 최대한 산다 → 반대매매 → 파산 → 「사흘」
// → 사흘 셋째 날 뒤 다시 한 주를 산다 → 내놓은 옷을 되산다.
// 이 씨앗은 2032-04-07 신용 매수 다음 날 -60%가 되어 04-09·04-12·04-22에 반대매매가 난다.
// 직장을 다니면 순자산이 0 위에 남고 04-23 월급이 미납을 지워 파산(사흘)에 들지 않는다(2032-04 결산 기록, 인수인계 문서 「알려진 문제」).
// 그래서 3월 월급(03-23)을 받은 다음 날 그만둔다. 월급이 없으니 순자산이 0 아래로 내려가 유예 다섯 번 뒤 파산한다.
// 04-06에 그만두면 4월 정산 급여 때문에 파산이 05-31로 밀려 사흘 첫날이 6월(여름)이 되고, 35세 옷(맨투맨·코치 재킷)은
// 여름에 내놓을 옷이 아니라 「옷을 내놓는다」가 나오지 않는다(src/data/wardrobeShop.ts의 seasons). 그 판은 새벽 일 길로 갔다.
// 파산 뒤에는 미납을 갚기 전까지 살 수 없어 채용 공고에 지원해 다시 일한다(월급으로 미납을 갚은 뒤 한 주를 산다).
import { WEEKEND, plainWeekend } from './common.mjs';

function rebuyReady(ctx) {
  const st = ctx.state;
  const seen = st?.facts?.find(f => f.id === 'three-days-day3:seen');
  // 미납을 다 갚은 날 현금이 0원일 수 있다(2회차 2032-05-25 「줄을 긋는 밤」 뒤 0원). 한 주 값이 생긴 뒤에 산다
  return !!seen && seen.date < ctx.dayPlan.date && st.recovery !== 'repaying' && st.recovery !== 'grace' && (st.cash ?? 0) >= 5000;
}

export default {
  name: '크게 망한 사람',
  seed: 'b16afd3cc8d34ac7e9721752e903ad3d',
  player: '망함',
  lateShare: 0.4,
  // 「사흘」 셋째 날 「면접 날의 문자」와 되사는 날 「안 읽은 메시지」는 21:00 카드다. 결산 뒤 바로 자면 오지 않아
  // 약속(three-days-day3:seen)이 생기지 않고 되사기 갈래가 닫힌다(첫 실행 2032-05-13). 사흘에 든 뒤 돌아오기 전까지는 23:00까지 깨어 있는다
  night: ctx => {
    const ids = (ctx.state?.facts ?? []).map(f => f.id);
    return (ids.some(id => id.startsWith('three-days-start:')) && !ids.some(id => id.startsWith('three-days-return:'))) || undefined;
  },
  picks: [
    { title: '빈 계좌의 아침', pick: ['혼자 해 본다'] },
    { title: '안 읽은 메시지', pick: ['되산다'] },
    { title: '십 분의 쉬는 시간', pick: ['종가를 본다'] },
    // 파산 뒤 구직. 면접 시간이 모자라면 닫아 두고 다시 연다
    { title: /면접 연락$/, pick: ['면접 보기'], otherwise: 'close', reopen: true },
    // 첫 합격만 받고 나머지는 거절한다(합격을 여러 번 받으면 받을 때마다 직장이 바뀐다)
    { title: /최종 합격$|스카우트 제안$/, pick: ['거절하기'], when: ctx => ctx.done.has('accepted') },
    { title: /최종 합격$|스카우트 제안$/, pick: ['수락하기'], otherwise: 'close', reopen: true, then: ctx => ctx.done.add('accepted') },
  ],
  prefer: ['옷을 내놓는다', '새벽 일을 구한다'],
  weekend: (ctx, options, where) => [...WEEKEND.blindDate, ...WEEKEND.jian, ...WEEKEND.family, ...WEEKEND.photo, ...plainWeekend(where)],
  tasks: [
    { do: 'buy', age: 29, date: '2026-02-03', minute: 10 * 60, stock: 'robot-chingu', qty: 'max' },
    { do: 'sell', age: 29, date: '2026-05-12', minute: 13 * 60, stock: 'robot-chingu', qty: 'max' },
    { do: 'shop', age: 35, date: '2032-01-14', minute: 19 * 60, item: '세이지 맨투맨' },
    { do: 'shop', age: 35, date: '2032-01-21', minute: 19 * 60, item: '버건디 코치 재킷' },
    { do: 'resign', age: 35, date: '2032-03-24', minute: 19 * 60 + 30 },
    // 파산한 날 저녁(정리 매매 뒤 미납 상환 중) 채용 공고 두 곳에 지원한다. 월급으로 미납을 갚아야 다시 살 수 있다
    { do: 'apply', age: 35, minute: 20 * 60, count: 2, when: ctx => ctx.state?.recovery === 'repaying' },
    { do: 'buy', age: 35, date: '2032-04-07', minute: 10 * 60, stock: 'ttangsok-resource', pay: 'credit', qty: 'max' },
    // 사흘 셋째 날 카드를 본 다음 거래일 10시, 다시 살 수 있으면 한 주를 산다(「안 읽은 메시지」가 그날 21:00에 뜬다)
    // 미납을 다 갚는 때가 장 마감 뒤일 수 있다. 그러면 그날은 살 수 없으니 다음 거래일 장중에 산다(2회차 2032-05-25 21:18 멈춤)
    { do: 'buy', age: 35, minute: 10 * 60, until: 20 * 60, stock: 'ttangsok-resource', qty: 1, when: rebuyReady },
  ],
  expect: {
    35: [
      { label: '신용으로 샀다가 반대매매', state: st => st.forcedSales > 0 },
      { label: '「사흘」에 들어갔다', any: [/^three-days-start:/] },
      { label: '다시 주식을 샀다', any: [/^three-days-return:/] },
      { label: '옷을 되샀다', any: ['three-days-return:buyback'] },
    ],
  },
};
