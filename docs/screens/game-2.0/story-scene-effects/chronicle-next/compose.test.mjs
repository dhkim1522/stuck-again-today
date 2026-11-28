import assert from 'node:assert/strict';
import { test } from 'node:test';
import { composeChronicle } from './compose.mjs';

const age = 35;
const neutral = [
  { asset: 'neutral-1', text: '첫 번째 일상' },
  { asset: 'neutral-2', text: '두 번째 일상' },
];
const arrival = { asset: 'morning', text: '새 아침', arrival: true };
const clip = (id, options = {}) => ({
  id, age, area: 'work', priority: 1, story: id, outcome: id, asset: `art-${id}`, copy: `text-${id}`, ...options,
});
const fact = (id, day, atAge = age) => ({ id, age: atAge, date: `2032-02-${String(day).padStart(2, '0')}` });
const shot = id => ({ asset: `art-${id}`, text: `text-${id}` });
const compose = (facts, clips) => composeChronicle({ age, facts }, clips, { [age]: neutral }, { [age]: arrival });

test('requires an outcome at the departing age and every prerequisite through that age', () => {
  const clips = [
    clip('old-only', { priority: 8 }),
    clip('unmet', { priority: 7, requires: ['past', 'missing'] }),
    clip('future', { priority: 6, requires: ['future-requirement'] }),
    clip('confirmed', { requires: ['past', 'current'] }),
    clip('wrong-age', { priority: 9, age: 29 }),
  ];
  const facts = [fact('old-only', 1, 29), fact('past', 2, 29), fact('current', 3), fact('unmet', 4),
    fact('future', 5), fact('confirmed', 6), fact('future-requirement', 7, 45), fact('wrong-age', 8)];
  assert.deepEqual(compose(facts, clips), [shot('confirmed'), neutral[1], arrival]);
  assert.deepEqual(compose(facts.filter(item => item.id !== 'confirmed'), clips), [...neutral, arrival]);
});

test('keeps one outcome per story, removes superseded outcomes, and prefers a second area', () => {
  const clips = [
    clip('late', { story: 'main', priority: 8, supersedes: ['obsolete'] }),
    clip('early', { story: 'main', priority: 8 }),
    clip('less-important', { story: 'main', priority: 7 }),
    clip('obsolete', { area: 'home', priority: 10 }),
    clip('same-area', { priority: 6 }),
    clip('other-area', { area: 'home', priority: 3 }),
    clip('absent', { supersedes: ['other-area'] }),
  ];
  const facts = [fact('other-area', 1), fact('obsolete', 2), fact('early', 3), fact('late', 4),
    fact('less-important', 5), fact('same-area', 6)];
  const expected = [shot('other-area'), shot('late'), arrival];
  assert.deepEqual(compose(facts, clips), expected);
  assert.deepEqual(compose([...facts].reverse(), [...clips].reverse()), expected);
});

test('keeps the primary clip and looks for a legal pair before using a neutral cut', () => {
  const primary = clip('lead', { slot: 2, priority: 10 });
  const later = clip('later', { area: 'home' });
  const earlier = clip('earlier');
  const facts = [fact('earlier', 1), fact('lead', 2), fact('later', 3)];
  assert.deepEqual(compose(facts, [later, earlier, primary]), [shot('earlier'), shot('lead'), arrival]);
  assert.deepEqual(compose(facts, [later, primary]), [neutral[0], shot('lead'), arrival]);
  const firstOnly = clip('lead', { slot: 1, priority: 10 });
  assert.deepEqual(compose(facts, [earlier, firstOnly]), [shot('lead'), neutral[1], arrival]);
});

test('places same-day clips in legal slots and resolves other ties by clip ID', () => {
  const lead = clip('a-lead', { slot: 2, priority: 9 });
  const alpha = clip('alpha', { area: 'home' });
  const beta = clip('beta', { area: 'home' });
  const facts = [fact('beta', 2), fact('alpha', 2), fact('a-lead', 2)];
  assert.deepEqual(compose(facts, [beta, lead, alpha]), [shot('alpha'), shot('a-lead'), arrival]);
  assert.deepEqual(compose([...facts].reverse(), [alpha, beta]), [shot('alpha'), shot('beta'), arrival]);
});

test('uses the latest occurrence of the same outcome regardless of record order', () => {
  const facts = [fact('repeat', 5), fact('another', 3), fact('repeat', 1)];
  const clips = [clip('repeat', { priority: 2 }), clip('another')];
  assert.deepEqual(compose(facts, clips), [shot('another'), shot('repeat'), arrival]);
  assert.deepEqual(compose([...facts].reverse(), clips), [shot('another'), shot('repeat'), arrival]);
});
