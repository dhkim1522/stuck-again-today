import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { WeekendPlaceCard } from '../src/ui/WeekendPlaceCard.tsx';

vi.mock('../src/ui/game.ts', () => ({ devFlags: [] }));

const appointment = { place: 'blind-date', art: '/appointment.png', cost: 12_000, minutes: 90, affordable: false };
const activity = { place: 'weekend-work', art: '/work.png', cost: 0, minutes: 0, affordable: true };

function render(props) {
  return renderToStaticMarkup(createElement(WeekendPlaceCard, {
    nextDay: '월', moved: false, onChoose() {}, onDismiss() {}, ...props,
  }));
}

function buttons(html) {
  return Array.from(html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs), ([, attributes, body]) => ({
    attributes,
    body,
    disabled: attributes.includes(' disabled=""'),
  }));
}

it('약속, 활동, 집, 공원, 경마장의 표시 순서와 가격·시간 조건을 유지한다', () => {
  const html = render({ moved: true, appointment, activities: [activity], onRace() {} });
  const rows = buttons(html).filter(({ attributes }) => attributes.includes('weekend-place'));
  expect(rows.map(({ body }) => body.match(/<span class="t11b">([^<]+)<\/span>/)?.[1])).toEqual([
    '소개팅 나가기', '주말 출근', '집에서 쉬기', '공원 가기', '경마장 가기',
  ]);
  expect(rows.map(({ disabled }) => disabled)).toEqual([true, false, false, false, false]);
  for (const { body } of rows) {
    expect(body).toMatch(/<span class="weekend-place-art"><img [^>]*alt=""[^>]*\/><\/span><span class="weekend-place-copy">/);
    expect(body).toMatch(/<span class="t9 sub">[^<]+<\/span>/);
    expect(body).toMatch(/<\/span><svg [^>]*class="icon" aria-hidden="true"/);
  }
  expect(rows[0].body).toContain('12,000원 · <span class="choice-duration">1시간 30분</span>');
  expect(rows[0].body).toContain('현금이 부족해요');
  expect(rows[1].body).toContain('무료');
  expect(rows[1].body).not.toMatch(/choice-duration|현금이 부족해요/);
  expect(rows[2].body).toContain('homeNightTwo.png');
  for (const row of rows.slice(2)) expect(row.body).not.toMatch(/무료|choice-duration|현금이 부족해요/);
  expect(rows.at(-1).attributes).toContain('weekend-race-place');
});

it('저장 중에는 장소 선택과 날짜 변경, 다음 거래일로 넘기기를 모두 비활성화한다', () => {
  const html = render({ activities: [activity], onRace() {}, onReschedule() {}, pending: true, feedback: '다시 시도해 주세요' });
  const actions = buttons(html);
  expect(actions).toHaveLength(6);
  expect(actions.every(({ disabled }) => disabled)).toBe(true);
  expect(actions.at(-2).body).toBe('날짜를 바꾼다');
  expect(actions.at(-1).body).toBe('월요일로 넘기기');
  expect(html).toContain('role="alert">다시 시도해 주세요');
});

it('별도 일정과 경마가 없으면 기존 집, 공원, 넘기기를 표시한다', () => {
  const actions = buttons(render());
  expect(actions).toHaveLength(3);
  expect(actions[0].body).toContain('homeNight.png');
  expect(actions[1].body).toContain('park.png');
  expect(actions.at(-1).body).toBe('월요일로 넘기기');
  expect(actions.every(({ disabled }) => !disabled)).toBe(true);
});
