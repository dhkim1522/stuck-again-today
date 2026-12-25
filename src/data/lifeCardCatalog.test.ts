// 1회차 재주행 나7·가8: 생활 카드의 약속은 고른 자리에서 결과까지 끝난다.
import { describe, expect, it } from 'vitest';
import { lifeCardTimeFits } from '../engine/account/lifeCardTime.ts';
import { lifeCardById, lifeCardV3 } from './lifeCardCatalog.ts';
import { LIFE_CARDS } from './lifeCards.ts';
import { LIFE_CARDS_V3 } from './lifeCardsV3.ts';

const at = (hour: number, minute = 0) => hour * 60 + minute;

describe('약속이 걸린 생활 카드(나7)', () => {
  it('새 판의 결혼식은 못 가는 결혼식으로 그 자리에서 축의금만 보낸다. 기존 판의 글은 그대로다', () => {
    const legacy = LIFE_CARDS.find(card => card.id === 'wedding')!;
    expect(lifeCardById('wedding')).toBe(legacy);
    expect(legacy.text).toContain('토요일 12시');
    const v3 = lifeCardById('wedding', true)!;
    expect(v3.text).toBe('단톡방에 청첩장이 올라왔다. 얼굴 본 지는 3년 됐다. 식장은 민수의 고향이다. 축의금만 보낼까?');
    expect(v3.choices!.map(choice => choice.after)).toEqual([
      '5만 원을 보냈다. 민수가 답했다. "고맙다. 밥은 다음에." 다음은 3년 뒤일 것이다.',
      '10만 원을 보냈다. 민수가 바로 전화했다. 통화는 3년 만이고 2분 걸렸다.',
    ]);
    // 이름·돈·조건·id는 그대로
    expect({ ...v3, text: legacy.text, choices: legacy.choices }).toEqual(legacy);
    expect(v3.choices!.map(({ label, cash, minutes }) => ({ label, cash, minutes })))
      .toEqual(legacy.choices!.map(({ label, cash, minutes }) => ({ label, cash, minutes })));
  });

  it('새 판의 다른 카드는 판을 말해도 같은 정의다', () => {
    for (const card of [...LIFE_CARDS.filter(item => item.id !== 'wedding'), ...LIFE_CARDS_V3])
      expect(lifeCardById(card.id, true), card.id).toBe(lifeCardById(card.id));
  });

  it('친구의 이삿날 「간다」는 90분을 쓰고, 재직 판은 퇴근길에만 받는다', () => {
    const card = lifeCardV3('friend-moving')!;
    expect(card.text).not.toMatch(/토요일|저녁/);
    expect(card.choices![0]).toMatchObject({ label: '간다', minutes: 90 });
    expect(card.choices![1]).toMatchObject({ label: '3만 원 보낸다', cash: -30000 });
    expect(lifeCardTimeFits('friend-moving', at(18, 20), true)).toBe(true);
    for (const minute of [at(11), at(12, 30), at(15)]) expect(lifeCardTimeFits('friend-moving', minute, true)).toBe(false);
    for (const minute of [at(11), at(15), at(18, 20)]) expect(lifeCardTimeFits('friend-moving', minute, false)).toBe(true);
  });

  it.each([
    ['father-new-phone', '영상으로 푼다'], ['alumni-fee', '읽고 둔다'], ['kid-twenty-one', '응원만 한다'],
  ])('%s 둘째 선택은 날짜를 잡지 않고 끝난다', (id, label) => {
    const choice = lifeCardV3(id)!.choices![1];
    expect(choice.label).toBe(label);
    expect(choice.after).not.toMatch(/토요일|주말|다음 달|와라/);
  });
});
