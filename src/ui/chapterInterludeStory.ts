import { BLIND_DATE_PERSONAL_COPY } from '../data/blindDateCards.ts';
import { PERSONAL_LATE_LIFE_CARDS } from '../data/lifeStoryBundle.ts';
import { EMPLOYMENT_INTERLUDE, INTERLUDE_ART, INTERLUDE_CHAPTERS, INTERLUDE_CLIPS, type InterludeAge, type InterludeClip } from '../data/chapterInterludeClips.ts';
import { recoveryStoryCopy } from '../data/recoveryStoryCopy.ts';
import { STORY_CLIP_TEXTS, STORY_CLIPS } from '../data/stories/index.ts';
import { matchesStory } from '../engine/storyConditions.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import type { RecoveryState } from '../engine/recovery.ts';
import { proofRoomClipText } from './proofRoomText.ts';
import { RECOVERY_STORY, recoveryInterludeFact } from './recoveryMemories.ts';

export type InterludeShot = { text: string; still?: string; motion?: string; alt?: string; arrival?: true };

type FactMatch = InterludeClip['outcome'];
type FactsById = ReadonlyMap<string, readonly LifeFact[]>;
type Candidate = { clip: InterludeClip; fact: LifeFact };

function compare(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function matches(rule: FactMatch, fact: LifeFact) {
  return rule.storyId === fact.storyId && rule.ids.includes(fact.id) && (rule.age === undefined || rule.age === fact.age);
}

function established(rule: FactMatch, outcome: LifeFact, records: FactsById) {
  return rule.ids.some(id => records.get(id)?.some(fact =>
    matches(rule, fact) && fact.age <= outcome.age && fact.date <= outcome.date));
}

function bestOutcome(clip: InterludeClip, records: FactsById) {
  let latest: LifeFact | undefined;
  for (const id of clip.outcome.ids) {
    for (const fact of records.get(id) ?? []) {
      if (fact.age !== clip.age || !matches(clip.outcome, fact)) continue;
      if (clip.requires?.some(rule => !established(rule, fact, records))) continue;
      if (clip.excludes?.some(rule => established(rule, fact, records))) continue;
      if (!latest || fact.date > latest.date || (fact.date === latest.date && fact.id < latest.id)) latest = fact;
    }
  }
  return latest;
}

function chronological(a: Candidate, b: Candidate) {
  const byDate = compare(a.fact.date, b.fact.date);
  if (byDate) return byDate;
  const aRequiresB = a.clip.requires?.some(rule => matches(rule, b.fact));
  const bRequiresA = b.clip.requires?.some(rule => matches(rule, a.fact));
  if (aRequiresB && !bRequiresA) return 1;
  if (bRequiresA && !aRequiresB) return -1;
  return (a.clip.slot ?? 1.5) - (b.clip.slot ?? 1.5) || compare(a.clip.id, b.clip.id);
}

function byPriority(a: Candidate, b: Candidate) {
  return b.clip.priority - a.clip.priority || compare(b.fact.date, a.fact.date) || compare(a.clip.id, b.clip.id);
}

const personalCopy = new Set([
  ...Object.values(PERSONAL_LATE_LIFE_CARDS).flatMap(card => Object.values(card.choices).map(action => action.fact)),
  BLIND_DATE_PERSONAL_COPY.retirement.choices.message.fact,
  BLIND_DATE_PERSONAL_COPY.walk, BLIND_DATE_PERSONAL_COPY.reflection.fact,
  '산책을 약속했지만 그날 함께 걷지 못했다.',
]);

function factShot({ clip, fact }: Candidate) {
  const storyText = Object.hasOwn(STORY_CLIP_TEXTS, fact.text) ? STORY_CLIP_TEXTS[fact.text] : undefined;
  if (storyText) return shot({ ...clip, text: storyText });
  return shot(personalCopy.has(fact.text) ? { ...clip, text: fact.text } : clip);
}

function orderedPair(primary: Candidate, secondary: Candidate) {
  const [first, second] = chronological(primary, secondary) <= 0 ? [primary, secondary] : [secondary, primary];
  if (first.clip.slot === 2 || second.clip.slot === 1) return;
  return [factShot(first), factShot(second)] as const;
}

function shot({ text, art }: { text: string; art?: keyof typeof INTERLUDE_ART }): InterludeShot {
  return { text, ...(art ? INTERLUDE_ART[art] : {}) };
}

/** 새 이야기의 컷. 이야기마다 처음 맞는 하나를 고르고, 그 나이에 남은 그 이야기의 마지막 기록을 날짜로 쓴다. */
function storyClips(age: number, facts: readonly LifeFact[]): Candidate[] {
  const ids = facts.filter(fact => fact.age <= age).map(fact => fact.id);
  const chosen = new Map<string, Candidate>();
  for (const story of STORY_CLIPS) {
    if (story.age !== age || chosen.has(story.story) || !matchesStory(story.when, ids)) continue;
    const fact = facts.filter(item => item.age === age && item.storyId === story.story)
      .reduce<LifeFact | undefined>((latest, item) => !latest || item.date >= latest.date ? item : latest, undefined);
    if (!fact) continue;
    const { when: _when, art, ...rest } = story;
    chosen.set(story.story, {
      clip: { ...rest, text: proofRoomClipText(rest.text, ids), art: art as keyof typeof INTERLUDE_ART,
        outcome: { storyId: story.story, ids: [fact.id] } }, fact,
    });
  }
  return [...chosen.values()];
}

export function chapterInterludeShots(age: number, facts: readonly LifeFact[], recovery?: RecoveryState): readonly [InterludeShot, InterludeShot, InterludeShot] {
  const chapter = INTERLUDE_CHAPTERS[age as InterludeAge] ?? INTERLUDE_CHAPTERS[29];
  const workplace = facts.filter(fact => fact.age <= age && fact.storyId === 'employment-history' &&
    fact.id.startsWith('employment-start:')).at(-1);
  const notWorking = workplace && !workplace.id.startsWith('employment-start:employed:');
  const retired = facts.find(fact => fact.age === age && fact.id === 'career.retired');
  const hasChange = !!workplace && workplace.age === age;
  const first = shot(hasChange || notWorking ? EMPLOYMENT_INTERLUDE.ordinary : chapter.ordinary[0]);
  // 집에서 맞는 아침 컷 다음이 같은 창가 그림(55→67)이면 노을 지는 창가 그림과 그 문장으로 바꾼다.
  const home = chapter.arrival.art === EMPLOYMENT_INTERLUDE.home.art ? EMPLOYMENT_INTERLUDE.homeBeforeArrival : EMPLOYMENT_INTERLUDE.home;
  const second = shot(retired ? { ...chapter.ordinary[1], text: retired.text } :
    hasChange || notWorking ? home : chapter.ordinary[1]);
  const arrival: InterludeShot = { ...shot(chapter.arrival), arrival: true };
  if (notWorking && age !== 55) arrival.text = EMPLOYMENT_INTERLUDE.arrival;
  if (age === 55 && recovery) arrival.text = recoveryStoryCopy.arrival;
  const records = new Map<string, LifeFact[]>();
  for (const fact of facts) {
    if (fact.age > age) continue;
    const sameId = records.get(fact.id);
    if (sameId) sameId.push(fact);
    else records.set(fact.id, [fact]);
  }

  const eligible = new Map<string, Candidate>();
  for (const clip of INTERLUDE_CLIPS) {
    if (clip.age !== age) continue;
    const fact = bestOutcome(clip, records);
    if (fact) eligible.set(clip.id, { clip, fact });
  }
  for (const candidate of storyClips(age, facts)) eligible.set(candidate.clip.id, candidate);

  const superseded = new Set<string>();
  for (const { clip, fact } of eligible.values()) {
    for (const id of clip.supersedes ?? []) {
      const earlier = eligible.get(id);
      if (earlier && earlier.fact.date <= fact.date) superseded.add(id);
    }
  }
  const byStory = new Map<string, Candidate>();
  for (const candidate of eligible.values()) {
    const { clip, fact } = candidate;
    if (superseded.has(clip.id)) continue;
    const previous = byStory.get(clip.story);
    if (!previous || fact.date > previous.fact.date || (fact.date === previous.fact.date && byPriority(candidate, previous) < 0)) {
      byStory.set(clip.story, candidate);
    }
  }
  const candidates = [...byStory.values()].sort(byPriority);
  // 직장 변화 컷을 대신하는 이야기 컷(희망퇴직 등)이 있으면 그 변화를 두 번 말하지 않는다.
  if (hasChange && !candidates.some(candidate => candidate.clip.supersedes?.includes('employment-history'))) {
    const clip: InterludeClip = { id: workplace.id, age: age as InterludeAge, area: 'work', story: 'employment-history',
      priority: 20, outcome: { storyId: 'employment-history', ids: [workplace.id] }, art: 'alley', text: workplace.text };
    candidates.push({ clip, fact: workplace });
    candidates.sort(byPriority);
  }
  const memory = recoveryInterludeFact(age, recovery);
  if (memory) {
    const clip: InterludeClip = { id: memory.id, age: age as InterludeAge, area: 'home', story: RECOVERY_STORY,
      priority: 1, outcome: { storyId: RECOVERY_STORY, ids: [memory.id] }, art: 'ledger', text: memory.text };
    candidates.push({ clip, fact: memory });
  }
  const [primary, ...others] = candidates;
  if (!primary) return beforeArrival([first, second, arrival]);

  const pairs = others.flatMap(other => {
    const ordered = orderedPair(primary, other);
    return ordered ? [{ ordered, otherArea: primary.clip.area !== other.clip.area, recovery: other.clip.story === RECOVERY_STORY }] : [];
  });
  const pair = pairs.find(candidate => candidate.otherArea && !candidate.recovery)
    ?? pairs.find(candidate => !candidate.recovery) ?? pairs[0];
  if (pair) return beforeArrival([...pair.ordered, arrival]);

  const featured = factShot(primary);
  if (!STORY_CLIP_IDS.has(primary.clip.id)) {
    return beforeArrival(primary.clip.slot === 2 ? [first, featured, arrival] : [featured, second, arrival]);
  }
  return beforeArrival(primary.clip.slot === 2 ? [besideStory(first, featured), featured, arrival]
    : [featured, besideStory(second, featured), arrival]);
}

/**
 * 도착 컷 바로 앞의 컷이 같은 아침 창가 그림(55→67의 집 정리 등)이면 그림만 노을 지는 창가로 바꾼다. 문장은 그대로다.
 */
function beforeArrival(shots: readonly [InterludeShot, InterludeShot, InterludeShot]): [InterludeShot, InterludeShot, InterludeShot] {
  const [one, two, arrival] = shots;
  const morning = INTERLUDE_ART[EMPLOYMENT_INTERLUDE.home.art];
  if (!two.still || two.still !== arrival.still || two.still !== morning.still) return [one, two, arrival];
  return [one, { ...two, ...INTERLUDE_ART[EMPLOYMENT_INTERLUDE.homeBeforeArrival.art] }, arrival];
}

const STORY_CLIP_IDS: ReadonlySet<string> = new Set(STORY_CLIPS.map(clip => clip.id));

/**
 * 새 이야기 컷 옆의 일상 컷이 같은 그림이면 화면이 멈춘 것처럼 보이므로, 일상 컷의 그림만 바꾼다. 문장은 그대로다.
 * 비 오는 퇴근길 옆의 「집으로 돌아오는 저녁」은 맑은 밤 귀갓길로, 그 밖은 승강장으로 바꾼다.
 */
function besideStory(ordinary: InterludeShot, story: InterludeShot): InterludeShot {
  if (!ordinary.still || ordinary.still !== story.still) return ordinary;
  const swap = story.still === INTERLUDE_ART.rain.still ? INTERLUDE_ART.homeward : INTERLUDE_ART.platform;
  if (story.still === swap.still) return ordinary;
  return { ...ordinary, ...swap };
}
