import { planLifeRegimes } from '../engine/lifeRegimePlan.ts';
import { hashKey } from '../engine/rng.ts';
import { SEEDED_LAYER_INTERVAL } from './seededMarketSampling.ts';
import { REGIME_TIMING } from './lifeRegimes.ts';
import { DELISTING_RULES } from './delistingRules.ts';
import { ARRIVAL_TEST_MARKET } from './chapterMarkets.ts';
import { RECOVERY_STOCK_MOOD_HALF_LIFE } from './chapterVolatility.ts';
import { FIRST_CHAPTER } from './firstChapter.ts';
import { FIRST_LIFE_MARKET_EVENTS } from './firstLifeMarketEvents.ts';
import { HOLIDAYS } from './holidays.ts';
import {
  FUNDING_LIFE_MARKET_SERIES_EVENTS, HEATWAVE_LIFE_MARKET_SERIES_EVENTS, LIFE_MARKET_SERIES_EVENTS, PACED_LIFE_MARKET_SERIES_EVENTS,
  PREVIOUS_LIFE_MARKET_SERIES_EVENTS, RECOVERY_LIFE_MARKET_SERIES_EVENTS, type LifeMarketSeriesEvents,
} from './lifeMarketSeriesEvents.ts';
import { Calendar } from '../engine/calendar.ts';
import { Rng } from '../engine/rng.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { LIFE_V3_EVENT_SETS, LIFE_V3_YEARS, lifeV3Structure, PROOF_ROOM, PROOF_ROOM_CHARACTERS, PROOF_ROOM_ID, PROOF_ROOM_STAGES } from './lifeV3/rules.ts';
import { COMPARISON_STOCK, SHAREHOLDER_STOCK } from './shareholderStory.ts';
import { STOCKS } from './stocks.ts';
import { chapterMarketVersion, firstLifeMarketVersion, lifeMarketSeriesVersion } from '../engine/checkpoints.ts';

function withVersion({ seed, startDate, entryDate }: Omit<ChapterMarket, 'dataVersion'>, balanced = false): ChapterMarket {
  return { seed, startDate, entryDate, dataVersion: chapterMarketVersion(seed, startDate, HOLIDAYS, balanced) };
}

function sameMarketWorld(a: ChapterMarket, b: ChapterMarket): boolean {
  return a.seed === b.seed && a.startDate === b.startDate && a.dataVersion === b.dataVersion;
}

export function sameMarket(a: ChapterMarket, b: ChapterMarket): boolean {
  return sameMarketWorld(a, b) && a.entryDate === b.entryDate;
}

export const firstMarket = withVersion(FIRST_CHAPTER);
// 각 시대는 해당 해 1월 둘째 월요일에 시작한다. 첫 장 이후의 시장은 같은 시드에서 재현한다.
const lifeMarketDates = [FIRST_CHAPTER, ...[2032, 2042, 2052, 2064].map(year => {
  const jan = new Date(Date.UTC(year, 0, 1));
  const monday = 1 + (8 - jan.getUTCDay()) % 7;
  const date = (day: number) => new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10);
  return { seed: 'life-' + year, startDate: date(monday), entryDate: date(monday + 7) };
})];
export const previousBalancedLifeMarkets = lifeMarketDates.map(market => withVersion(market, true));
export const previousAiLifeMarkets = [
  { ...previousBalancedLifeMarkets[0]!, dataVersion: firstLifeMarketVersion(HOLIDAYS) },
  ...previousBalancedLifeMarkets.slice(1),
];
export const previousLifeMarkets = lifeMarketDates.map(market => withVersion(market));
export const candidateMarket = withVersion(ARRIVAL_TEST_MARKET);

function seriesProfileFor(chapter: LifeMarketSeriesEvents, index: number) {
  const events = index === 0 ? {
    ...chapter,
    templates: [...FIRST_LIFE_MARKET_EVENTS.templates, ...chapter.templates],
    schedule: [...FIRST_LIFE_MARKET_EVENTS.schedule, ...chapter.schedule],
  } : chapter;
  const { seed, startDate, entryDate } = lifeMarketDates[index]!;
  const dataVersion = lifeMarketSeriesVersion(seed, startDate, HOLIDAYS, events);
  return { market: { seed, startDate, entryDate, dataVersion }, events };
}

// 같은 시세를 쓰는 장도 다음 장의 버전을 담아 시작한 판의 일정을 이어 간다.
function linkedSeriesProfiles(chapters: readonly LifeMarketSeriesEvents[], stockMoodHalfLife?: number) {
  return chapters.reduceRight<ReturnType<typeof seriesProfileFor>[]>((profiles, chapter, index) => {
    const next = profiles[0];
    const events = {
      ...chapter,
      ...(next && { nextChapterVersion: next.market.dataVersion }),
      ...(stockMoodHalfLife !== undefined && { stockMoodHalfLife }),
    };
    return [seriesProfileFor(events, index), ...profiles];
  }, []);
}

const seriesProfiles = linkedSeriesProfiles(LIFE_MARKET_SERIES_EVENTS);
const recoverySeriesProfiles = linkedSeriesProfiles(RECOVERY_LIFE_MARKET_SERIES_EVENTS, RECOVERY_STOCK_MOOD_HALF_LIFE);

const [firstChapter, secondChapter, ...laterChapters] = HEATWAVE_LIFE_MARKET_SERIES_EVENTS;
const heatwaveSecondProfile = seriesProfileFor(secondChapter, 1);
const heatwaveSeriesProfiles = [
  // 직전 공개판은 첫 장의 버전에만 다음 장을 기록했다.
  seriesProfileFor({ ...firstChapter, nextChapterVersion: heatwaveSecondProfile.market.dataVersion }, 0),
  heatwaveSecondProfile,
  ...laterChapters.map((chapter, index) => seriesProfileFor(chapter, index + 2)),
];
const fundingSeriesProfiles = FUNDING_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const pacedSeriesProfiles = PACED_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const previousSeriesProfiles = PREVIOUS_LIFE_MARKET_SERIES_EVENTS.map(seriesProfileFor);
const allSeriesProfiles = [
  ...seriesProfiles, ...recoverySeriesProfiles, ...heatwaveSeriesProfiles, ...fundingSeriesProfiles, ...pacedSeriesProfiles, ...previousSeriesProfiles,
];
export const previousRetirementLifeMarkets = seriesProfiles.map(profile => profile.market);
// 시세 분석과 이전 판 재생에서 사용하는 기존 이름.
export const lifeMarkets = previousRetirementLifeMarkets;
export const recoveryLifeMarkets = recoverySeriesProfiles.map(profile => profile.market);
export const previousHeatwaveLifeMarkets = heatwaveSeriesProfiles.map(profile => profile.market);
export const previousFundingLifeMarkets = fundingSeriesProfiles.map(profile => profile.market);
export const previousPacedLifeMarkets = pacedSeriesProfiles.map(profile => profile.market);
export const previousSeriesLifeMarkets = previousSeriesProfiles.map(profile => profile.market);
export const lifeMarketSequences = [
  lifeMarkets, recoveryLifeMarkets, previousHeatwaveLifeMarkets, previousFundingLifeMarkets, previousPacedLifeMarkets, previousSeriesLifeMarkets,
  previousAiLifeMarkets, previousBalancedLifeMarkets, previousLifeMarkets,
];

export const SEEDED_LIFE_MARKET_SEED = /^life-v([123]):([0-9a-f]{32}):([1-5])$/;
type SeededMarketVersion = '1' | '2' | '3';
/** v3 시장의 구조 지문. 글을 고쳐도 바뀌지 않는다 */
const LIFE_V3_STRUCTURE = [LIFE_V3_YEARS.map(({ id, weight }) => [id, weight]), LIFE_V3_EVENT_SETS.map(set => lifeV3Structure(set)), lifeV3Structure([PROOF_ROOM])];

export interface ProofRoomEvent {
  /** 1부터 센 장 번호 (2: 35세, 3: 45세) */
  chapter: 2 | 3;
  stock: string;
  /** 단계별 기사 날짜와 주가 반영 시각. 마지막이 폭락이다 */
  stages: { stage: typeof PROOF_ROOM_STAGES[number]['stage']; date: string; minute: number }[];
}

/** 판마다 35세나 45세 장에 한 번, 한 종목이 며칠 오르다가 무너진다. 시세는 이 이야기를 쓰는지와 상관없이 같다 */
function planProofRoom(runSeed: string, chapters: readonly LifeMarketSeriesEvents[]): ProofRoomEvent {
  const rng = Rng.of(runSeed, 'proof-room');
  const index = rng.pick([1, 2] as const);
  const series = chapters[index]!;
  const { startDate, entryDate } = lifeMarketDates[index]!;
  const calendar = new Calendar(startDate, [...HOLIDAYS, ...series.closures]);
  const first = calendar.indexOf(entryDate) + rng.int(20, 200);
  const reserved = new Set([SHAREHOLDER_STOCK, COMPARISON_STOCK,
    ...series.schedule.flatMap(item => item.stock ? [item.stock] : []),
    ...series.templates.flatMap(t => [t.impact, ...Object.values(t.stages).map(stage => stage.impactOverride)]).flatMap(impact => Object.keys(impact?.stocks ?? {})),
  ]);
  const characters: readonly string[] = PROOF_ROOM_CHARACTERS;
  const stock = rng.pick(STOCKS.filter(s => characters.includes(s.character) && !reserved.has(s.id) && (!s.since || s.since <= startDate))).id;
  return {
    chapter: (index + 1) as 2 | 3, stock,
    stages: PROOF_ROOM_STAGES.map(({ stage, minute }, n) => ({ stage, date: calendar.dateOf(first + n), minute })),
  };
}
const seededCache = new Map<string, ReturnType<typeof seriesProfileFor>[]>();

function seededProfiles(runSeed: string, version: SeededMarketVersion) {
  if (!/^[0-9a-f]{32}$/.test(runSeed)) throw new RangeError('Invalid life market seed');
  const generator = 'life-v' + version;
  const key = generator + ':' + runSeed;
  const cached = seededCache.get(key);
  if (cached) return cached;

  const chapters = planLifeRegimes(runSeed, lifeMarketDates);
  const proof = version === '3' ? planProofRoom(runSeed, chapters) : undefined;
  const profiles = chapters.map((chapter, i) => {
    const { startDate, entryDate } = lifeMarketDates[i]!;
    const seed = key + ':' + (i + 1);
    const withProof = proof?.chapter === i + 1 ? {
      ...chapter,
      templates: [...chapter.templates, PROOF_ROOM],
      schedule: [...chapter.schedule, { date: proof.stages[0]!.date, minute: proof.stages[0]!.minute, template: PROOF_ROOM_ID, stock: proof.stock }],
    } : chapter;
    const events = { ...withProof, stockMoodHalfLife: RECOVERY_STOCK_MOOD_HALF_LIFE };
    // 재사용하는 시장 자료의 지문은 정적으로 계산되어 있다. 요청마다 전체 종목·기사 원문을 다시 해시하지 않는다.
    // v3는 기사 글을 뺀 구조만 지문에 넣는다. 글을 고쳐도 시작한 판이 그대로 이어진다.
    const payload = JSON.stringify(version === '3'
      ? [seed, entryDate, recoveryLifeMarkets[i]!.dataVersion, { ...events, templates: lifeV3Structure(events.templates) },
        REGIME_TIMING, SEEDED_LAYER_INTERVAL, DELISTING_RULES, LIFE_V3_STRUCTURE]
      : [seed, entryDate, recoveryLifeMarkets[i]!.dataVersion, events, REGIME_TIMING, SEEDED_LAYER_INTERVAL,
        ...(version === '2' ? [DELISTING_RULES] : []),
      ]);
    const digest = [0, 1, 2, 3].map(n => hashKey(generator, n, payload).toString(16).padStart(8, '0')).join('');
    return { market: { seed, startDate, entryDate, dataVersion: generator + '-' + digest }, events };
  });
  if (seededCache.size >= 8) seededCache.delete(seededCache.keys().next().value!);
  seededCache.set(key, profiles);
  return profiles;
}

export function seededLifeMarkets(runSeed: string): ChapterMarket[] {
  return seededProfiles(runSeed, '1').map(({ market }) => ({ ...market }));
}

export function seededLifeMarketsV2(runSeed: string): ChapterMarket[] {
  return seededProfiles(runSeed, '2').map(({ market }) => ({ ...market }));
}

export function seededLifeMarketsV3(runSeed: string): ChapterMarket[] {
  return seededProfiles(runSeed, '3').map(({ market }) => ({ ...market }));
}

/** life-v3 판의 수익 인증방 사건. 종목과 단계별 날짜를 읽는다 */
export function proofRoomEvent(runSeed: string): ProofRoomEvent {
  if (!/^[0-9a-f]{32}$/.test(runSeed)) throw new RangeError('Invalid life market seed');
  return planProofRoom(runSeed, planLifeRegimes(runSeed, lifeMarketDates));
}

/** 장 시드(life-v3:...:n)에서 그 판의 인증방 사건을 읽는다. v3가 아니면 없다 */
export function proofRoomEventOf(seed: string): ProofRoomEvent | undefined {
  const match = SEEDED_LIFE_MARKET_SEED.exec(seed);
  if (match?.[1] === '3') return proofRoomEvent(match[2]!);
}

/** 시드에 적힌 시장 버전. 시드 생애 시장이 아니면 없다 */
export function seededMarketVersion(seed: string): SeededMarketVersion | undefined {
  return SEEDED_LIFE_MARKET_SEED.exec(seed)?.[1] as SeededMarketVersion | undefined;
}

function seededProfile(market: ChapterMarket) {
  const match = SEEDED_LIFE_MARKET_SEED.exec(market.seed);
  if (!match) return;
  const profile = seededProfiles(match[2]!, match[1] as SeededMarketVersion)[Number(match[3]) - 1]!;
  if (sameMarketWorld(profile.market, market)) return profile;
}

export function isSeededLifeMarket(market: ChapterMarket): boolean {
  const profile = seededProfile(market);
  return !!profile && sameMarket(profile.market, market);
}

/** 새 경제 규칙은 이 시장에서 시작한 판에만 적용한다. */
export function isRecoveryLifeMarket(market: ChapterMarket): boolean {
  return !!seededProfile(market) || recoveryLifeMarkets.some(known => sameMarketWorld(market, known));
}

/** 자료 생성은 같은 세계의 다른 진입일도 열 수 있다. */
export function lifeMarketSeriesEvents(market: ChapterMarket): LifeMarketSeriesEvents | undefined {
  return seededProfile(market)?.events ?? allSeriesProfiles.find(({ market: known }) => sameMarketWorld(market, known))?.events;
}

/** 이미 시작한 판은 다음 나이에서도 시작할 때의 시장 규격을 쓴다. */
export function nextLifeMarket(current: ChapterMarket, chapter: number): ChapterMarket | undefined {
  const seeded = SEEDED_LIFE_MARKET_SEED.exec(current.seed);
  if (seeded && isSeededLifeMarket(current)) {
    const next = seededProfiles(seeded[2]!, seeded[1] as SeededMarketVersion)[chapter];
    return next && { ...next.market };
  }
  for (const markets of lifeMarketSequences) {
    if (markets.some(known => sameMarket(current, known))) return markets[chapter];
  }
  if (sameMarket(current, candidateMarket)) return previousLifeMarkets[chapter];
}
