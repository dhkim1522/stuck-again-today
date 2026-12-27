import { expect, it } from 'vitest';
import type { LifeFact } from '../engine/chapterLife.ts';
import type { RecoveryEvent, RecoveryState } from '../engine/recovery.ts';
import { chapterInterludeShots } from './chapterInterludeStory.ts';
import { lifeStoryTimeline } from './lifeStoryEnding.ts';
import { recoveryEnding, recoveryTimeline } from './recoveryMemories.ts';

const event = (kind: RecoveryEvent['kind'], date: string, amount: number, age = 67): RecoveryEvent => ({ kind, age, date, amount, minute: 1200 });
const history = (phase: RecoveryState['phase'], ...events: RecoveryEvent[]): RecoveryState => ({
  phase, events, remaining: phase === 'grace' ? 5 : null, shifts: 0, adjusted: 0, saved: 0, firstRebuy: false,
});

it('완료한 대리운전만 35세 전환의 장부 컷에 남기고 도착 컷과 기존 기억을 살린다', () => {
  const household: LifeFact = { id: 'household-first-pay:plan', storyId: 'household', chapter: 1, age: 29,
    date: '2026-02-02', kind: 'choice', text: '다음 달 월세를 적었다.' };
  const ordinary = chapterInterludeShots(29, [household]);
  expect(chapterInterludeShots(29, [household], history('normal'))).toEqual(ordinary);
  const worked = history('normal', event('designatedDrive', '2026-02-03', 20_000, 29));
  const shots = chapterInterludeShots(29, [household], worked);
  expect(shots[0]).toEqual(ordinary[0]);
  expect(shots[1]).toMatchObject({ text: '퇴근 뒤 운전하던 저녁도 있었다.', alt: '책상 위 열린 장부' });
  expect(shots[1].motion).toBeTruthy();
  expect(shots[2]).toEqual(ordinary[2]);
  expect(chapterInterludeShots(35, [], worked)).toEqual(chapterInterludeShots(35, []));
  expect(chapterInterludeShots(55, [], worked)[2]).toMatchObject({ arrival: true, text: '이어받은 잔액으로 다시 생활비를 계산한다.' });
});

it('실제 근무·절약·위기·상환·재매수를 기존 이야기와 함께 시간순으로 남긴다', () => {
  const neighbor: LifeFact = { id: 'neighbor-meeting:meet', storyId: 'neighbor', chapter: 5, age: 67,
    date: '2064-07-13', kind: 'activity', text: '이웃을 만났다.' };
  const state = history('recovered', event('designatedDrive', '2026-02-03', 20_000, 29),
    event('designatedDrive', '2026-04-06', 20_000, 29), event('grace', '2064-06-01', 220_000),
    { ...event('bankrupt', '2064-06-08', 100_000), adjusted: 100_000, liquidated: 20_000 },
    event('budgetWeek', '2064-07-05', 0), event('saving', '2064-07-08', 30_000), event('saving', '2064-07-09', 10_000),
    event('shopShift', '2064-07-12', 80_000), event('shopShift', '2064-07-15', 80_000),
    event('recovered', '2064-07-16', 0), event('rebuy', '2064-07-17', 20_000), event('budgetWeek', '2065-01-08', 0));
  expect(lifeStoryTimeline([neighbor, ...recoveryTimeline(state)]).map(({ text }) => text)).toEqual([
    '퇴근 뒤 대리운전을 2번 마치고 40,000원을 받았다.',
    '밀린 생활비가 남아 결산을 더 지켜보기로 했다.',
    '밀린 생활비를 감당하지 못해 파산했다. 채무 중 100,000원이 줄었다. 갚을 돈 100,000원이 남았다.',
    '지출을 줄여 생활비 40,000원을 아꼈다.', '이웃을 만났다.',
    '동네 가게 마감을 2번 마치고 160,000원을 받았다.',
    '남은 채무를 갚고 다시 매수할 수 있게 됐다.', '다시 매수할 수 있게 된 뒤, 주식을 한 번 더 샀다.',
    '지출을 줄여 보기로 했다.',
  ]);
  expect(recoveryEnding(state, 20_000)).toBe('빚을 갚고 다시 주식을 샀던 날이 떠오른다.');
});

it('유예 중 종료와 실제 해소, 미납만 해소한 경우와 정상 결산을 구분한다', () => {
  const grace = event('grace', '2065-01-02', 10_000);
  expect(recoveryEnding(history('grace', grace), -5_000)).toContain('결산을 더 지켜보고');
  expect(recoveryEnding(history('grace', grace), 0)).toContain('미납이 해소');
  expect(recoveryEnding(history('repaying'), -1)).toContain('갚아 나가고');
  expect(recoveryEnding(history('repaying'), 0)).toContain('정상 결산을 기다린다');
  expect(recoveryEnding(history('recovered'), 0)).toContain('다시 매수할 수 있게');
  expect(recoveryTimeline(history('normal', grace, event('cleared', '2065-01-03', -300)))[1]?.text).toContain('순자산이 회복돼');
  expect(recoveryTimeline(history('normal', grace, event('cleared', '2065-01-03', 0)))[1]?.text).toContain('밀린 생활비를 정리');
  expect(recoveryTimeline(history('normal'))).toEqual([]);
  expect(recoveryTimeline(undefined)).toEqual([]);
});

it('보수 없이 끝낸 근무는 일대기에 완료 횟수만 남긴다', () => {
  const state = history('normal', event('designatedDrive', '2026-02-03', 0, 29),
    event('shopShift', '2064-07-12', 0));
  expect(recoveryTimeline(state).map(({ text }) => text)).toEqual([
    '퇴근 뒤 대리운전을 1번 마쳤다.',
    '동네 가게 마감을 1번 마쳤다.',
  ]);
});

it('새 판(life-v3) 일대기: 갚는 중인 빚을 파산 때 금액과 견준다', () => {
  const state = history('repaying', event('bankrupt', '2065-01-02', 300_000));
  expect(recoveryEnding(state, -200_000, true)).toBe('파산 뒤 남은 채무를 갚아 나가고 있다.');
  expect(recoveryEnding(state, -300_000, true)).toBe('파산 뒤 남은 빚을 아직 다 갚지 못했다.');
  expect(recoveryEnding(state, -400_000, true)).toBe('파산한 뒤로도 생활비가 밀려 빚이 더 늘었다.');
  expect(recoveryEnding(state, 0, true)).toContain('정상 결산을 기다린다');
  // 예전 기록(newStory 없음)은 기존 문장
  expect(recoveryEnding(state, -400_000)).toBe('파산 뒤 남은 채무를 갚아 나가고 있다.');
});
