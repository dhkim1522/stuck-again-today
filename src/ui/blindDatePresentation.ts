import { BLIND_DATE_RECONNECT_MEMORIES, BLIND_DATE_TEA_OUTCOMES, CLOSING_MEMORIES } from '../data/blindDateCards.ts';
import { blindDateFactId, type BlindDateStep } from '../engine/blindDateWindows.ts';
import type { LifeFact } from '../engine/chapterLife.ts';

type TeaOutcome = keyof typeof BLIND_DATE_TEA_OUTCOMES;
const teaOutcomes = Object.keys(BLIND_DATE_TEA_OUTCOMES) as TeaOutcome[];

export function blindDateTeaOutcome(facts: readonly LifeFact[]) {
  for (const fact of [...facts].reverse()) {
    if (fact.age !== 29 || fact.storyId !== 'blind-date') continue;
    const outcome = teaOutcomes.find(result => fact.id === blindDateFactId('tea', result));
    if (outcome) return outcome;
  }
}

/** 35세 안부 카드가 떠올리는 29세 갈래 */
export function blindDateReconnectKey(facts: readonly LifeFact[]) {
  const firstChapter = facts.filter(fact => fact.age === 29 && fact.storyId === 'blind-date');
  const outcome = blindDateTeaOutcome(firstChapter);
  if (outcome) return outcome;
  if (firstChapter.some(fact => fact.id === blindDateFactId('contact', 'yes') || fact.id === blindDateFactId('contact', 'walk'))) {
    return 'booked' as const;
  }
  if (firstChapter.some(fact => fact.id === blindDateFactId('weekend', 'yes'))) return 'introduced' as const;
}

export function blindDateReconnectMemory(facts: readonly LifeFact[]) {
  const key = blindDateReconnectKey(facts);
  if (!key) return;
  return key === 'booked' || key === 'introduced' ? BLIND_DATE_RECONNECT_MEMORIES[key] : BLIND_DATE_TEA_OUTCOMES[key].memory;
}

export function blindDateTransition(age: number, facts: readonly LifeFact[]): string | undefined {
  const find = (step: BlindDateStep, result: string) => facts.find(fact =>
    fact.storyId === 'blind-date' && fact.id === blindDateFactId(step, result));
  const has = (step: BlindDateStep, result: string) => !!find(step, result);

  if (age === 29) {
    if (has('contact', 'no') || has('continue', 'no') || has('connection', 'end')) {
      return '29세에 소개로 한 사람을 만났고, 인사를 건네고 연락을 마쳤다.';
    }
    if (has('weekend-walk', 'walk')) return '29세에 소개로 만난 사람과 주말에 동네를 걸었다.';
    if (has('weekend-walk', 'no') || has('weekend-walk', 'missed')) {
      return '29세에 다시 만나 함께 걷기로 한 주말은 각자 보냈다.';
    }
    if (has('tea', 'no') || has('tea', 'missed')) {
      return '29세에 다시 만나기로 했지만, 그날 약속 장소에는 가지 못했다.';
    }
    if (has('tea', 'walk')) return '29세에 소개로 만난 사람과 차 대신 동네를 걸었다.';
    if (has('tea', 'yes')) return '29세에 소개로 만난 사람과 다시 차를 마셨다.';
    if (has('weekend', 'yes')) return '29세에 소개로 한 사람을 만나 같은 메뉴판을 앞에 두고 웃었다.';
  }
  if (age === 35) {
    if (has('relationship', 'dating')) return '35세에 다시 만나 서로 교제하기로 했다.';
    if (has('relationship', 'occasional') || has('reunion-follow-up', 'occasional')) {
      return '35세에 다시 만나 서로 가끔 안부를 주고받기로 했다.';
    }
    const agreed = find('relationship', 'end') ?? find('reunion-follow-up', 'end');
    const met = find('reunion-weekend', 'walk') ?? find('reunion', 'yes') ?? find('reunion', 'walk');
    if (agreed || met) return (agreed ?? met)?.text;
  }
  if (age === 45) {
    if (has('housing', 'apart') && !has('april', 'occasional') && has('april', 'yes')) {
      return '45세에 각자의 집에서 살기로 했다.';
    }
    const decision = find('housing-follow-up', 'quote') ?? find('housing-follow-up', 'defer') ??
      find('housing-follow-up', 'missed') ?? find('housing', 'apart') ?? find('housing', 'view') ??
      find('april', 'end') ?? find('april', 'occasional') ?? find('april', 'yes');
    if (decision) return decision.text;
  }
  if (age === 55) {
    if (has('retirement-walk', 'walk')) return '55세에 함께 동네를 산책했다.';
    const result = find('retirement', 'message') ?? find('retirement-walk', 'no') ?? find('retirement-walk', 'missed');
    if (result) return result.text;
  }
}

export function blindDateEnding(facts: readonly LifeFact[]): string | undefined {
  const records = facts.filter(fact => fact.storyId === 'blind-date' && fact.age === 67);
  for (const fact of records) {
    if (fact.id === blindDateFactId('closing', 'message')) return CLOSING_MEMORIES['closing-message'];
    if (fact.kind !== 'activity') continue;
    if (fact.id === blindDateFactId('closing-visit', 'together')) return CLOSING_MEMORIES['closing-visit-together'];
    if (fact.id === blindDateFactId('closing-visit', 'alone')) return CLOSING_MEMORIES['closing-visit-alone'];
    if (fact.id === blindDateFactId('closing-visit', 'walk')) return CLOSING_MEMORIES['closing-visit-walk'];
  }
  if (records.length) return '그 카페의 마지막 날은 평소처럼 지나갔다.';
}
