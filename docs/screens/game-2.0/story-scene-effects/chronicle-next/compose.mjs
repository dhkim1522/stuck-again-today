function compare(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function ranked(a, b) {
  return compare(b.priority, a.priority) || compare(b.date, a.date) || compare(a.id, b.id);
}

function chronological(a, b) {
  return compare(a.date, b.date) || compare(a.slot ?? 1.5, b.slot ?? 1.5) || compare(a.id, b.id);
}

function orderedPair(first, second) {
  const ordered = [first, second].sort(chronological);
  return ordered.every((clip, index) => !clip.slot || clip.slot === index + 1) ? ordered : null;
}

export function composeChronicle(fixture, clips, fallbacks, arrivals) {
  const { age, facts } = fixture;
  const known = new Set();
  const outcomes = new Map();
  for (const fact of facts) {
    if (fact.age > age) continue;
    known.add(fact.id);
    if (fact.age === age && (!outcomes.has(fact.id) || fact.date > outcomes.get(fact.id))) {
      outcomes.set(fact.id, fact.date);
    }
  }

  const eligible = clips
    .filter(clip => clip.age === age && outcomes.has(clip.outcome)
      && (clip.requires ?? []).every(id => known.has(id)))
    .map(clip => ({ ...clip, date: outcomes.get(clip.outcome) }))
    .sort(ranked);

  const superseded = new Set(eligible.flatMap(clip => clip.supersedes ?? []));
  const stories = new Set();
  const candidates = eligible.filter(clip => {
    if (superseded.has(clip.id) || stories.has(clip.story)) return false;
    stories.add(clip.story);
    return true;
  });

  const [primary, ...secondary] = candidates;
  const neutral = fallbacks[age];
  const arrival = arrivals[age];
  if (!primary) return [...neutral, arrival];

  const pairs = secondary.map(clip => ({
    otherArea: clip.area !== primary.area,
    ordered: orderedPair(primary, clip),
  }));
  const pair = pairs.find(candidate => candidate.otherArea && candidate.ordered)
    ?? pairs.find(candidate => candidate.ordered);
  const shot = clip => ({ asset: clip.asset, text: clip.copy });
  const scenes = pair ? pair.ordered.map(shot) : [...neutral];
  if (!pair) scenes[(primary.slot ?? 1) - 1] = shot(primary);
  return [...scenes, arrival];
}
