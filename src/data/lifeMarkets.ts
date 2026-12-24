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
import { Rng } from '../engine/rng.ts';
import type { ChapterMarket } from '../engine/chapterProgress.ts';
import { LIFE_V3_EVENT_SETS, LIFE_V3_YEARS, lifeV3Structure } from './lifeV3/rules.ts';
import { PROOF_ROOM_RULES, type ProofRoomDay, type ProofRoomKind, type ProofRoomNews } from './lifeV3/proofRoom.ts';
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
const LIFE_V3_STRUCTURE = [LIFE_V3_YEARS.map(({ id, weight }) => [id, weight]), LIFE_V3_EVENT_SETS.map(set => lifeV3Structure(set)), PROOF_ROOM_RULES];

export interface ProofRoomEvent {
  /** 1부터 센 장 번호. 29세 장에만 있다 */
  chapter: 1;
  /** 방장이 띄웠다가 던지는 판(scam)인지, 그냥 오른 종목을 고른 판(plain)인지 */
  kind: ProofRoomKind;
  stock: string;
  /** 동료가 초대하는 날 */
  invite: string;
  /** 날짜별로 맞출 시세. points는 [분, 전날 종가 대비 변화]이고 steady 뒤의 점에는 판마다 흔들림이 들어 있다 */
  days: { date: string; points: [number, number][]; steady?: number }[];
  news: ProofRoomNews[];
}

/**
 * 판마다 29세 장 05-18에 한 번. 시세는 초대를 받든 거절하든 같다. 남는 후보가 없으면 사건을 열지 않는다.
 * 05-18 아침에 거래정지·퇴출 경고·퇴출인 종목은 후보가 될 수 없다. 퇴출 계획(delisting.ts planRun)이 고른 인증방 종목을
 * 그 장의 주인공으로 묶어 퇴출 대상에서 빼고, 29세 장이 첫 장이라 그 전에 물러난 종목이 없으며, 다른 거래정지 장치는 없다.
 * 그래서 여기서는 상장일(since)만 본다. 퇴출 계획이 이 결과를 읽으므로 여기서 퇴출 계획을 부르면 순환한다
 */
function planProofRoom(runSeed: string, chapters: readonly LifeMarketSeriesEvents[]): ProofRoomEvent | undefined {
  const R = PROOF_ROOM_RULES;
  const rng = Rng.of(runSeed, 'proof-room');
  const kind: ProofRoomKind = rng.next() < R.scamShare ? 'scam' : 'plain';
  const series = chapters[R.chapter - 1]!;
  const { startDate } = lifeMarketDates[R.chapter - 1]!;
  const reserved = new Set([SHAREHOLDER_STOCK, COMPARISON_STOCK,
    ...series.schedule.flatMap(item => item.stock ? [item.stock] : []),
    ...series.templates.flatMap(t => [t.impact, ...Object.values(t.stages).map(stage => stage.impactOverride)]).flatMap(impact => Object.keys(impact?.stocks ?? {})),
  ]);
  const candidates = STOCKS.filter(s => (R.stocks as readonly string[]).includes(s.id) && !reserved.has(s.id) && (!s.since || s.since <= startDate));
  if (!candidates.length) return undefined;
  const stock = rng.pick(candidates).id;
  const days = R.days[kind].map((day: ProofRoomDay) => {
    // 하루의 흔들림은 점마다 조금씩 쌓여서 종가에 다 들어간다. steady까지의 점은 흔들지 않는다
    const jitter = (rng.next() * 2 - 1) * R.jitter;
    const shaken = day.points.filter(([minute]) => day.steady === undefined || minute > day.steady);
    const first = day.points.length - shaken.length;
    return { date: day.date, ...(day.steady !== undefined && { steady: day.steady }), points: day.points.map(([minute, change], n): [number, number] =>
      [minute, n < first ? change : change + jitter * (n - first + 1) / shaken.length]) };
  });
  return { chapter: 1, kind, stock, invite: R.invite, days, news: R.news[kind].map(item => ({ ...item })) };
}
const seededCache = new Map<string, ReturnType<typeof seriesProfileFor>[]>();

function seededProfiles(runSeed: string, version: SeededMarketVersion) {
  if (!/^[0-9a-f]{32}$/.test(runSeed)) throw new RangeError('Invalid life market seed');
  const generator = 'life-v' + version;
  const key = generator + ':' + runSeed;
  const cached = seededCache.get(key);
  if (cached) return cached;

  const chapters = planLifeRegimes(runSeed, lifeMarketDates);
  const profiles = chapters.map((chapter, i) => {
    const { startDate, entryDate } = lifeMarketDates[i]!;
    const seed = key + ':' + (i + 1);
    const events = { ...chapter, stockMoodHalfLife: RECOVERY_STOCK_MOOD_HALF_LIFE };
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

/** life-v3 판의 수익 인증방 사건. 정체(kind), 종목, 날짜별 시세와 기사를 읽는다 */
export function proofRoomEvent(runSeed: string): ProofRoomEvent | undefined {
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
