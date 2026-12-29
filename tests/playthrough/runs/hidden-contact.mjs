// 가-2 숨긴 연락: 소개팅은 사양, 29세 지안과 사귀고 35세 6월 정리, 결혼식에서 해원을 다시 만나 교제,
// 지안의 연락을 숨기고 들킨 뒤 정류장에서 해원을 보낸다. 45세 통장을 팔고, 55세 희망퇴직을 신청한다.
import { JIAN_ON, WEEKEND, plainWeekend } from './common.mjs';

export default {
  name: '숨긴 연락',
  seed: '0eb628ca88d2c31bfab5c1a219fb803e',
  player: '숨김',
  lateShare: 0.5,
  // 35세 11월 「돌아온 사람」은 21:00~23:00 카드(해원과의 통화 등)가 있다. 결산 뒤 바로 자면 「놓침」이 되어 숨기는 길로 가지 못한다
  // (첫 실행에서 2032-11-09 20:00에 잠들어 returned-tell:missed가 됐다). 그 달은 23:00까지 깨어 있는다
  night: (ctx, date) => (ctx.age === 35 && date >= '2032-11-01' && date <= '2032-11-30') || undefined,
  picks: [
    { title: '동기가 소개팅을 제안했다', pick: ['사양한다'] },
    { title: '지안의 메시지', pick: ['교제를 정리한다'] },
    { title: '동기의 결혼식 초대', pick: ['가 보기로 한다'] },
    { title: '그때 못 한 이야기가 있다', pick: ['함께 걷기로 한다'] },
    { title: '다른 도시에서 온 제안', pick: ['서로 연락을 이어 간다'] },
    { title: '멀어져도 이어 가고 싶다', pick: ['서로 교제하기로 한다'] },
    { title: '밤 열 시의 메시지', pick: ['답장한다'] },
    { title: '해원과의 통화', pick: ['피곤하다고 한다'] },
    { title: '식탁 위의 알림', pick: ['모임 사람이라고 한다'] },
    { title: '길 건너 정류장', pick: ['해원을 보낸다'] },
    { title: '엄마의 전화', pick: ['주말에 간다'] },
    { title: '아버지 이름의 통장', pick: ['아버지께 전화한다'] },
    { title: '아버지의 대답', pick: ['팔자고 한다'] },
    { title: '아버지의 문자', pick: ['답장을 보낸다'] },
    { title: '인사팀의 면담', pick: ['신청서를 받는다'] },
    { title: '마감 전날 밤', pick: ['신청한다'] },
  ],
  confirm: ['신청하기'],
  prefer: [...JIAN_ON],
  avoid: ['관계를 마친다', '여기서 마친다', '여기까지만 한다'],
  weekend: (ctx, options, where) => [...WEEKEND.jian, ...WEEKEND.haewon, ...WEEKEND.family, ...WEEKEND.weddings, ...WEEKEND.photo, ...WEEKEND.lease, ...plainWeekend(where)],
  tasks: [
    { do: 'buy', age: 29, date: '2026-01-15', minute: 9 * 60 + 30, stock: 'robot-chingu', qty: 'max' },
    { do: 'sell', age: 29, date: '2026-03-10', minute: 14 * 60, stock: 'robot-chingu', qty: 'max' },
  ],
  expect: {
    29: [
      { label: '소개팅을 사양했다', id: 'blind-date-offer-no', not: ['blind-date-offer-yes'] },
      { label: '지안과 사귄다', any: ['running-relationship:dating', 'running-relationship-follow-up:dating'] },
    ],
    35: [
      { label: '6월에 지안과 정리했다', id: 'running-reconnect:end' },
      { label: '해원과 교제했다', any: ['reunion-relationship:dating', 'reunion-relationship-follow-up:dating'] },
      { label: '지안의 연락을 숨겼다', id: 'returned-tell:hide' },
      { label: '해원을 보냈다', any: [/^returned-[a-z-]*:let$/] },
    ],
    45: [
      { label: '통장을 팔았다', id: 'passbook-story:sell' },
    ],
    55: [
      { label: '희망퇴직을 신청했다', any: [/^retire-offer-[a-z-]*:apply$/] },
    ],
  },
};
