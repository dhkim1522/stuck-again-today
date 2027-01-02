import { designatedDriveReceipt } from '../engine/designatedDriver.ts';
import { hourlyJobReceipt } from '../engine/hourlyJobReceipt.ts';
import type { ActiveSideJob } from '../engine/hourlySideJob.ts';
// 화면과 엔진 사이: 세계, 내 계좌, 게임 시계, 브라우저 저장.
//
// 게임 시계는 저장하지 않고 계산한다: 마지막으로 맞춘 (게임 시각, 현실 시각) + 그사이 흐른 현실 시간 × 배속.
// 그래서 창을 닫아도 시간이 흐르고, 다시 열면 그사이 일(생활비, 월급, 결산)이 sync로 한꺼번에 처리된다.

import { EMPLOYMENT_COPY } from '../data/employmentCopy.ts';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { weekendAfter } from '../engine/blindDateWindows.ts';
import { applyEmploymentAction, employmentView, type EmploymentAction } from '../engine/employment.ts';
import type { LifeFact } from '../engine/chapterLife.ts';
import { chapterEdition, chapterTestMode } from '../edition.ts';
import type { CharacterAppearance, Wardrobe } from '../data/characterAppearance.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { COWORKER_DINNER_ID } from '../data/lifeCards.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { MILESTONES } from '../data/milestones.ts';
import { SIDE_JOBS } from '../data/sideJobs.ts';
import { TIME } from '../data/time.ts';
import { WEEKEND_PLACES, type WeekendPlace } from '../data/weekend.ts';
import { weekday } from '../engine/calendar.ts';
import { advance, compareTime, realMsToGameMinutes, sleep, type GameTime } from '../engine/clock.ts';
import { createEventSource } from '../engine/events.ts';
import { nightStoryStop } from '../engine/dailyStop.ts';
import { bundleFactIds } from '../engine/lifeStoryBundle.ts';
import { accountSnapshot, buy, chooseCard, chooseFork, isFirstWeekCard, loadAccount, maxBuy, newAccount, portfolio, saveAccount, sell, sync, type Account, type DayRecord, type GameWorld } from '../engine/player.ts';
import type { GameCommands } from './gameCommands.ts';
import type { ChapterBreaking } from './chapterBreaking.ts';
import { seasonOf, specialDaysOf, WeatherBook } from '../engine/conditions.ts';
import { WORLD_NOTICE } from '../data/guide.ts';
import { EVENTS } from '../data/events.ts';
import { World, type Checkpoint } from '../engine/world.ts';
import { CHECKPOINT_EVERY, dataFingerprint } from '../engine/checkpoints.ts';
import type { EventState } from '../engine/events.ts';
import type { NotifyState } from './notify.ts';
import type { DexEntry } from './dex.ts';
import type { Moment, MomentShot } from './moments.ts';
import type { NoteState } from './note.ts';
import type { Call } from './calls.ts';
import { lifeAlertKey, lifeCardKey } from './popups.ts';

const KEY = 'stuck-again-today';

/** 배속 단추에서 기존 판은 1·2·4배, 2.0은 1·2배로 순환한다. */
export type Speed = 1 | 2 | 4;
export const SPEEDS: Speed[] = [1, 2, 4];
export const CHAPTER_SPEEDS = [1, 2] as const;
export const TEST_SPEEDS = [10, 60, 600] as const;

/**
 * 설정에서 실제 테스트 도구(시간 넘기기, 빠르게 감기)를 실행할 수 있다. 공개 판에서는 별도 테스트 판 주소로 안내한다.
 * 기존 판의 사용자 테스트판(build:test)·플레이 아티팩트(build)·개발 서버에서 켠다.
 */
export const TEST_TOOLS = !chapterEdition && import.meta.env?.MODE !== 'public';

/** 테스트 배포에서만 열며, 체험의 매매와 선택은 이 창에서만 보관한다. */
export const firstDayTrial = import.meta.env.MODE === 'testing' && new URLSearchParams(location.search).get('first-day') === '1';

export type FirstDayPhase = 'work' | 'rumor' | 'trade' | 'dinner' | 'settle';

interface Clock {
  msPerMinute?: typeof TIME.chapterMsPerGameMinuteAt1x;
  game: GameTime;
  /** game 시각이었던 현실 시각 (ms) */
  real: number;
  /** 현재 배속. 예전 판은 창을 닫아 둔 동안도 이 배속으로 흐른다. */
  speed: number;
  /** 새 판(life-v3)에서 시계가 멈춰 있다(앱을 닫았거나 고를 카드가 닫히기 전). real은 멈춘 현실 시각 (src/engine/clockRules.ts) */
  paused?: true;
  /** 멈출 때 고를 카드가 화면에 떠 있었다: 자동 진행이어도 그 자리에서 잇는다 */
  onCard?: true;
}

interface WeekendVisit {
  from: GameTime;
  fromTotal: number;
  weekendPlace: WeekendPlace;
  race?: import('../data/weekendRace.ts').RaceResult;
}

function readWeekendVisit(visit?: WeekendVisit): WeekendVisit | undefined {
  if ((visit?.weekendPlace !== 'home' && visit?.weekendPlace !== 'park') || !visit.from) return;
  const { day, minute } = visit.from;
  if (Number.isSafeInteger(day) && day >= 0 && Number.isFinite(minute) &&
    minute >= TIME.afterClose && minute < TIME.forcedSleepMinute && Number.isFinite(visit.fromTotal)) return visit;
}

interface Save {
  v: 1;
  /** 어느 세상의 저장인가 (TIME.startDate). 다르면(없으면 2026-11-13 세상) 새로 시작한다 */
  world?: string;
  name: string;
  clock: Clock;
  account: Account;
  /** 열어 본 소식 (뉴스 탭의 새 소식 점) */
  seen?: string[];
  /** 마지막으로 화면을 본 때와 그때 총자산 (돌아왔을 때 요약) */
  lastSeen?: { at: GameTime; total: number };
  /** 주말에 고른 장소. 다음 거래일 요약을 닫을 때까지 남긴다. */
  weekendVisit?: WeekendVisit;
  /** 처음 안내(src/data/guide.ts): 본 안내, 폰을 연 횟수, 폰 모드를 써 봤나 */
  guide?: GuideState;
  /** 켜 둔 동안의 알림 (src/ui/notify.ts) */
  notify?: NotifyState;
  /** 사건 도감 (src/ui/dex.ts): 사건 이름 → 처음 본 날·본 결말 */
  dex?: Record<string, DexEntry>;
  /** 특별 장면이 마지막으로 나온 거래일 (src/ui/moments.ts) */
  moments?: Partial<Record<Moment, number>>;
  /** 특별 장면이 나온 날의 그림 이름과 폰 화면 값 (결산 카드의 사진, src/ui/cardPhoto.ts) */
  momentShots?: Record<number, MomentShot>;
  /** 수첩 (src/ui/note.ts): 마지막에 본 칸, 일기에서 본 마지막 결산 */
  note?: NoteState;
  /** 판단 카드: 사건 창에서 고른 판단 (src/ui/calls.ts) */
  calls?: Call[];
  /** 새 게임 첫날의 소식·저녁을 다 보았는지. 기존 기록에는 없다. */
  firstDayPhase?: FirstDayPhase;
}

export interface GuideState {
  seen: string[];
  opens: number;
  usedFull: boolean;
  /**
   * 첫날 따라 하기 (src/data/guide.ts FIRST_DAY, src/ui/firstDay.ts): 지나간 단계와 끝난 거래일(끝났거나 건너뛰었으면).
   * 없으면 따라 하기가 생기기 전부터 하던 사람이라 나오지 않는다
   */
  firstDay?: { done: string[]; end?: number };
  /** 세상이 새로 열려 새로 시작한 판이면 그 세상(WORLD). 알림 한 줄 "세상이 새로 열렸다"를 볼 때까지 (guide.ts) */
  renewed?: string;
}

export interface Game {
  /** 새 판(life-v3)의 「자동 진행」. 켜면 닫아 둔 동안 다음 20:00 결산까지 흐른다. 판마다 저장 */
  autoAdvance?: true;
  /** 고르지 않은 카드가 닫힐 시각이라 시계를 세웠다: 그 카드들의 열쇠 (저장하지 않는다, ui/clockPause.ts) */
  heldFor?: string[];
  dailyArrival?: import('../engine/dailyStop.ts').DailyStop & { articles?: string[] };
  unreadRecoveryClose?: DayRecord;
  /** Departure of the completed drive whose receipt is still open. */
  designatedDrive?: GameTime;
  activeSideJob?: ActiveSideJob;
  pendingShopDay?: number;
  pendingDriveElapsedMs?: number;
  confirmingDesignatedDrive?: boolean;
  recordTime?: (input: import('../engine/lifeVerification.ts').LifeInput) => void;
  commands?: GameCommands;
  appearance?: CharacterAppearance;
  wardrobe?: Wardrobe;
  ownedWardrobe?: readonly WardrobeShopItemId[];
  life?: {
    chapter: number;
    age: number;
    startCash: number;
    deadline: GameTime;
    readonly facts: readonly LifeFact[];
    commit(fact: Omit<LifeFact, 'chapter' | 'age'>, apply?: (draft: Game) => void | false, input?: import('../engine/lifeVerification.ts').LifeInput): Promise<boolean>;
  };
  world: GameWorld;
  persist?: () => Promise<boolean>;
  name: string;
  account: Account;
  clock: Clock;
  seen: string[];
  lastSeen?: { at: GameTime; total: number };
  weekendVisit?: WeekendVisit;
  guide: GuideState;
  notify?: NotifyState;
  dex?: Record<string, DexEntry>;
  moments?: Partial<Record<Moment, number>>;
  momentShots?: Record<number, MomentShot>;
  note?: NoteState;
  calls?: Call[];
  firstDayPhase?: FirstDayPhase;
  /** 이 거래일 실제 자동으로 연 속보. 2.0 진행 저장과 함께 보존한다. */
  breaking?: ChapterBreaking;
  /** 다음 소식까지 감는 중 (fastForward.ts, 저장하지 않는다) */
  ff?: FastForward;
}

/**
 * 다음 소식까지 감기 (사용자 결정 2026-11-17): 현실 ms 동안 시계가 from에서 to까지 부드럽게 간다(처음과 끝은 천천히).
 * 그동안 now()가 이 시각을 돌려주므로 정산(sync)·주가는 평소처럼 그 시각까지 흐른다. 같은 날 안에서만
 */
export interface FastForward {
  from: GameTime;
  to: GameTime;
  /** 감기 시작한 현실 시각 (ms) */
  real: number;
  ms: number;
  /** 화면 확인용: 이 비율(0~1)에서 멈춘 채 */
  freeze?: number;
}

/** 감기의 그 현실 시각 위치 */
function ffAt(f: FastForward, realMs: number): GameTime {
  const x = f.freeze ?? (f.ms > 0 ? Math.min(1, Math.max(0, (realMs - f.real) / f.ms)) : 1);
  // 끝까지 오면 정확히 목적지: 시작 분에 소수가 있으면 반올림한 걸음만으로는 1분 모자라 감기가 끝나지 않는다
  if (x >= 1) return { ...f.to };
  const e = x * x * (3 - 2 * x);
  return { day: f.from.day, minute: Math.min(f.to.minute, f.from.minute + Math.round(e * (f.to.minute - f.from.minute))) };
}

/** 지금 세상의 이름표: 저장·이어 하기·친구 스냅샷에 붙인다. 세상이 바뀌면(시작 날짜) 예전 저장은 새로 시작한다 */
export const WORLD = TIME.startDate;

export const world: GameWorld = new World({ seed: TIME.worldSeed, events: createEventSource() });

// 미리 계산해 둔 아침 시장 상태: 배포할 때 만든 것(src/tools/checkpoints.ts)과 이 브라우저에 남겨 둔 것.
// 자료가 바뀌면 꼬리표가 달라져 쓰지 않는다. 없어도 세계 첫날부터 계산할 뿐 결과는 같다.
const WORLD_KEY = 'stuck-again-today:world';
const FINGERPRINT = dataFingerprint(TIME.worldSeed);
let cachedDay = 0;
{
  type CheckpointFile = { fingerprint: string; list: Checkpoint<EventState>[] };
  const built = import.meta.glob('../generated/checkpoints.json', { eager: true, import: 'default' }) as Record<string, CheckpointFile>;
  for (const f of Object.values(built)) if (f.fingerprint === FINGERPRINT) world.addCheckpoints(f.list);
  try {
    const c = chapterEdition ? null : JSON.parse(localStorage.getItem(WORLD_KEY) ?? 'null') as CheckpointFile | null;
    if (c?.fingerprint === FINGERPRINT) {
      world.addCheckpoints(c.list);
      cachedDay = Math.max(0, ...c.list.map((x) => x.day));
    }
  } catch {
    // 남겨 둔 것이 없거나 깨졌으면 그냥 계산한다
  }
}

/** 지금 날짜보다 한 달쯤 앞선 아침 상태를 브라우저에 남겨 둔다 (다음에 열 때 거기서부터 계산) */
function keepWorld(day: number): void {
  const n = Math.floor(Math.max(0, day - 25) / CHECKPOINT_EVERY) * CHECKPOINT_EVERY;
  if (n <= cachedDay) return;
  try {
    localStorage.setItem(WORLD_KEY, JSON.stringify({ fingerprint: FINGERPRINT, list: [world.checkpoint(n)] }));
    cachedDay = n;
  } catch {
    // 저장 공간이 없으면 다음에 다시 계산한다
  }
}

/**
 * 화면 확인용: 주소 끝 #1410 이면 그 시각에 시계를 세우고, 아무것도 저장하지 않는다(시험용 계좌 "테스트").
 * 뒤에 -로 이어 붙이는 것: open(폰을 연 채), hold(10시에 종목 셋을 사 둔 계좌), s12(12번째 종목 화면), buy(그 종목 매수 주문),
 * discover(발견 탭, 뒤에 down이면 하락률순), news(뉴스 탭), rumor·official(그 딱지의 소식 모달), art.earnings.miss·art.political-theme.deny(지난 40거래일의 그 사건·그 단계 소식 모달: 단계별 그림. 하이픈 든 사건 id도 그대로), alert(알림 한 줄), still(연출 없이 다 뜬 모습), x60(60배로 흐름), d3(3거래일 뒤),
 * note-home·note-diary·note-dex(수첩을 그 칸으로 연다), set-game·set-sound·set-record·set-test(설정을 그 탭으로 연다. tools는 set-test와 같다),
 * logout(설정 기록 탭의 로그아웃 확인), back(첫날 10:30에 마지막으로 본 계좌: 돌아왔을 때 요약), rich(천만 원 더: 갈림길,
 * moved(첫날 투룸으로 이사), car(오천만 원 더: 두 번째 갈림길 "차를 살까?"), drive(첫날 차를 삼), notify(알림 받을까요?),
 * moment-upper·moment-bigloss·moment-bigwin·moment-payday(특별 장면: 그날부터 그때가 오는 거래일로 가서, 09:01에 현금을 모두 그날 그렇게 움직이는 종목에 넣는다.
 * 월급날은 사지 않고 날짜만. 퇴근길 둘은 #1830, 집 둘은 결산 전 #1930으로 본다),
 * seen(지난 8거래일의 소식을 본 것으로 사건 도감 칸을 연 계좌), dex(수첩의 도감 칸, seen 포함. -note-dex와 같다. 뒤에 empty면 0개,
 * macro·industry·company면 그 층만, detail이면 자세히 보기)
 * card(share도 같다: 결산이 뜨면 그 위에 결산 카드 미리보기. note-diary-card면 일기에서 연 미리보기, 맨 위 하루. 예: #2030-moment-bigloss-card-still)
 * shot(moment와 함께: 그날 특별 장면이 나온 것으로 남긴다 → 결산 카드에 특별 장면 사진. 예: #2030-moment-payday-shot-card-still)
 * 친구(V3-3, 가짜 자료로. 나는 "동현", 친구 넷): note-friend(수첩 친구 칸), 뒤에 past(사흘 전), fresh(친구 없음), added(다섯째 친구를 막 추가),
 * add(친구 추가 창), sent(오늘 복권을 다 받음, 친구 추가 창), code·wrong(코드를 넣어 찾은 모습·없는 코드),
 * lottery(남은 장으로 복권 창. lottery-50000·lottery-0이면 그 금액으로 긁힌 채, 뒤에 scratch면 반쯤 긁힌 채),
 * friend-join(친구가 시작함: 둘 다 주식 1주 카드. friend-join-new면 초대받아 시작한 쪽, open과 함께면 위쪽 알림 한 줄),
 * signup·recovery·passkey·login·reset(계정 창. signup-taken은 이미 있는 아이디, login-wrong은 틀린 비밀번호),
 * conflict(이어 하기 기록 고르기 창. conflict-here면 이 기기를 고른 채)
 * work15(출근하기를 누르고 1.5초 지점에서 멈춘 연출. 07:00~08:00에만, 예: #0710-work15-still), today(보유 목록 숫자를 오늘 등락으로)
 * tut(첫날 따라 하기를 켠 계좌. tut.<단계>면 그 단계 말풍선을 띄운 채, 예: #0805-open-discover-tut.pick-still, FirstDayCoach.tsx), settled(그날까지 결산을 본 것으로),
 * ff(열자마자 다음 소식까지 감기를 누른다. ff50이면 그 감기의 50% 자리에서 멈춘 채, 예: #1010-ff50-still, fastForward.ts),
 * broke(10시에 현금을 모두 한 종목에 쓴 계좌: 현금이 없을 때 주문 화면), newworld(세상이 새로 열린 뒤 처음 연 모습: 알림 한 줄). 오프닝 컷은 #start-cut1 ~ #start-cut5(-still이면 글이 다 뜬 채)
 * x60은 위쪽에 "테스트 60x" 딱지도 보인다.
 * 예: #1410-open-hold-s12, #1830-moment-upper-still, #1410-dex-still, #1410-dex-detail-still, #2130-d8-hold-note-diary-still, #1320-set-sound-still
 */
const devHash = chapterEdition || firstDayTrial ? null : location.hash.match(/^#(\d\d)(\d\d)((?:-[\w.~]+)*)$/);
const frozenAt = (() => {
  if (!devHash) return null;
  const hh = Number(devHash[1]);
  return (hh < 7 ? hh + 24 : hh) * 60 + Number(devHash[2]);
})();
/**
 * 화면 확인용 -art.<사건 id>.<단계>: 사건 id에 하이픈이 들어 있어도(political-theme) 되게, 꼬리표를 -로 쪼개기 전에
 * 아는 사건 이름(events.ts) 중 가장 긴 것으로 먼저 떼어 낸다. 모르는 이름이면 다음 - 까지를 이름으로 본다(소식을 못 찾아 아무것도 뜨지 않음).
 */
function takeArt(tail: string): { rest: string; art: { tpl: string; stage?: string } | null } {
  const at = tail.indexOf('-art.');
  if (at < 0) return { rest: tail, art: null };
  const s = tail.slice(at + 5);
  /** from부터 stops 중 한 글자가 나오기 전까지 */
  const until = (from: number, stops: RegExp) => {
    const k = s.slice(from).search(stops);
    return s.slice(from, k < 0 ? s.length : from + k);
  };
  /** from에서 시작하는 이름 중 가장 긴 것 (이름 뒤는 끝이거나 stops 중 한 글자) */
  const longest = (names: string[], from: number, stops: RegExp) =>
    names.filter((x) => s.startsWith(x, from) && (from + x.length === s.length || stops.test(s[from + x.length]!))).sort((x, y) => y.length - x.length)[0];
  const tpl = longest(EVENTS.map((e) => e.id), 0, /[-.]/) ?? until(0, /[-.]/);
  let n = tpl.length;
  let stage: string | undefined;
  if (s[n] === '.') {
    stage = longest(Object.keys(EVENTS.find((e) => e.id === tpl)?.stages ?? {}), n + 1, /-/) ?? until(n + 1, /-/);
    n += 1 + stage.length;
  }
  return { rest: tail.slice(0, at) + s.slice(n), art: { tpl, stage: stage || undefined } };
}
const devTail = takeArt(devHash?.[3] ?? '');
/** 화면 확인용 -art.<사건 id>.<단계> (App.tsx devEvent) */
export const devArt = devTail.art;
export const devFlags: string[] = firstDayTrial ? ['nobody'] : devTail.rest.split('-').filter(Boolean);
/** 화면 확인용: -x60 처럼 붙이면 세운 시각에서 60배로 흐른다 */
const devSpeed = Number(devFlags.find((f) => /^x\d+$/.test(f))?.slice(1) ?? 0);
let devStart = Date.now();
export const devMode = !chapterEdition && (firstDayTrial || frozenAt != null || /^#(start|sleep)/.test(location.hash));

/** 처음 시작 화면의 골목: 눈 오는 날이면 눈 판, 겨울이면 겨울 판, 봄(3~5월)이면 봄 판(벚나무), 아니면 그대로 */
export function alleyScene(season: string, weather: string): string {
  return weather === 'snow' ? 'dayAlleySnow' : season === 'winter' ? 'dayAlleyWinter' : season === 'spring' ? 'dayAlleySpring' : 'dayAlley';
}

/** 처음 시작 화면의 장면: 새 플레이어의 입장일의 계절·날씨로.
 *  화면 확인용 #start-winter·#start-snow·#start-spring은 그 판으로 */
export function startScene(): string {
  const force = location.hash.match(/^#start-(winter|snow|spring)(-|$)/)?.[1];
  if (force) return alleyScene(force === 'snow' ? '' : force, force === 'snow' ? 'snow' : '');
  const date = TIME.playerStartDate;
  return alleyScene(seasonOf(date), new WeatherBook(world.seed, world.calendar).on(date));
}

export function load(): Game | null {
  if (chapterEdition) return null;
  if (firstDayTrial) return startFirstDay('체험');
  if (devMode) return /^#start(-|$)/.test(location.hash) ? null : devGame();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Save;
      if (s.v === 1 && s.world !== WORLD) return renewed(s);
      if (s.v === 1) return { world, name: s.name, clock: s.clock, account: loadAccount(JSON.stringify(s.account)), seen: s.seen ?? [], lastSeen: s.lastSeen, weekendVisit: readWeekendVisit(s.weekendVisit), guide: s.guide ?? newGuide(), notify: s.notify, dex: s.dex, moments: s.moments, momentShots: s.momentShots, note: s.note, calls: s.calls, firstDayPhase: s.firstDayPhase };
    }
  } catch {
    // 저장이 막혔거나 깨졌으면 새로 시작
  }
  return null;
}

/**
 * 세상이 새로 열렸다 (2026-11-17 사용자 결정: 세상을 2026년 1월부터, 기존 기록은 모두 새로 시작).
 * 이름·본 안내·알림 켬은 그대로 두고 돈·종목·날짜는 새 세상의 첫 거래일 07:00부터. 따라 하기는 없고, 처음 열 때 알림 한 줄
 */
function renewed(s: Save): Game {
  const g = start(s.name, false);
  g.guide = { ...newGuide(), ...s.guide, firstDay: undefined, renewed: WORLD };
  g.guide.seen = g.guide.seen.filter((x) => x !== WORLD_NOTICE.id);
  if (s.notify) g.notify = { ...s.notify, sent: 0, news: 0, settle: false, moved: [], payday: '' };
  if (SPEEDS.includes(s.clock?.speed as Speed)) g.clock.speed = s.clock.speed;
  save(g);
  return g;
}

/** 그 시각에 많이 움직인 종목 셋을 100만 원씩 산다 (화면 확인용) */
function buyMovers(g: Game, t: GameTime): void {
  const day = g.world.day(t.day);
  const idx = t.minute - TIME.preOpen - 1;
  const picks = Object.entries(day.stocks)
    .sort(([, x], [, y]) => Math.abs(y.prices[idx]! / y.base - 1) - Math.abs(x.prices[idx]! / x.base - 1))
    .slice(0, 3);
  for (const [id] of picks) buy(g.account, g.world, t, id, Math.floor(1_000_000 / g.world.price(id, t)));
}

/** 화면 확인용 계좌. hold면 첫날 10시에 오늘 많이 움직인 종목 셋을 100만 원씩 사 둔다 */
function devGame(): Game {
  // 따라 하기는 -tut일 때만 (그 뒤에 단계 이름이면 그 단계를 띄운 채, firstDay.ts)
  const g = start('테스트', devFlags.some((f) => f === 'tut' || f.startsWith('tut.')));
  // -newworld: 세상이 새로 열린 뒤 처음 연 모습 (알림 한 줄)
  if (devFlags.includes('newworld')) g.guide.renewed = WORLD;
  // -x60: 위쪽 "테스트 60x" 딱지와 설정의 배속도 그 빠르기로 (시계는 now()가 devSpeed로 따로 흐른다)
  if (devSpeed) g.clock.speed = devSpeed;
  // -rich: 처음부터 천만 원을 더 가진 계좌 (갈림길 확인용)
  if (devFlags.includes('rich')) g.account.cash += 10_000_000;
  // -moved: 첫날 투룸으로 이사한 계좌 (투룸 장면 확인용)
  if (devFlags.includes('moved')) g.account.forks = [{ id: 'move-tworoom', day: g.account.startDay, pending: false, choice: 'yes' }];
  // -car: 투룸은 이미 고르고 오천만 원을 더 가진 계좌 (두 번째 갈림길 "차를 살까?" 확인용)
  if (devFlags.includes('car')) {
    g.account.cash += 50_000_000;
    g.account.forks = [{ id: 'move-tworoom', day: g.account.startDay, pending: false, choice: 'no', askAfter: Infinity }];
  }
  // -drive: 첫날 차를 산 계좌 (차 안 출퇴근 장면 확인용. 그림이 없으면 지하철 그대로)
  if (devFlags.includes('drive')) g.account.forks = [{ id: 'buy-car', day: g.account.startDay, pending: false, choice: 'yes' }];
  // -d3: 처음 시작한 날보다 3거래일 뒤 (그사이 생활비·카드·결산은 정산된다). 사건 도감(-seen, -dex)은 따로 없으면 10거래일 뒤
  const dex = devFlags.includes('seen') || devFlags.includes('dex');
  const later = Number(devFlags.find((f) => /^d\d+$/.test(f))?.slice(1) ?? (dex ? 10 : 0));
  g.clock.game = { ...g.clock.game, day: g.clock.game.day + later };
  // -back: 첫날 10시에 종목 셋을 사 두고 10:30에 마지막으로 본 계좌 (돌아왔을 때 요약)
  if (devFlags.includes('back')) {
    const t = { day: g.account.startDay, minute: 10 * 60 };
    buyMovers(g, t);
    const at = { day: t.day, minute: 10 * 60 + 30 };
    g.lastSeen = { at, total: portfolio(g.account, g.world, at).total };
  }
  if (devFlags.includes('hold') && (frozenAt ?? 0) >= 10 * 60) {
    buyMovers(g, { day: g.clock.game.day, minute: 10 * 60 });
    // -sold: 산 것 중 하나를 11시에 모두 판다 (결산의 "오늘 판 종목" 확인용)
    if (devFlags.includes('sold') && (frozenAt ?? 0) >= 11 * 60) {
      const id = Object.keys(g.account.holdings)[0];
      if (id) sell(g.account, g.world, { day: g.clock.game.day, minute: 11 * 60 }, id, g.account.holdings[id]!.qty);
    }
  }
  // -moment-upper / -moment-bigloss / -moment-bigwin / -moment-payday: 특별 장면 확인용
  if (devFlags.includes('moment')) devMoment(g, devFlags[devFlags.indexOf('moment') + 1] ?? '');
  // -loan / -short / -margin: 신용(빚투) 확인용 (devCredit)
  if (devFlags.includes('loan') || devFlags.includes('short') || devFlags.includes('margin')) devCredit(g);
  // -broke: 처음 시작한 날 10:00에 현금을 모두 한빛반도체에 (현금이 없을 때 주문 화면 확인용, #1410-open-broke-s12-buy-still)
  if (devFlags.includes('broke') && (frozenAt ?? 0) >= 10 * 60) {
    const t = { day: g.account.startDay, minute: 10 * 60 };
    buy(g.account, g.world, t, 'hanbit-semi', maxBuy(g.account, g.world, t, 'hanbit-semi'));
  }
  const panel = ['note', 'set', 'tools', 'logout', 'lottery', 'signup', 'recovery', 'passkey', 'login', 'reset', 'conflict'].some((f) => devFlags.includes(f));
  // -shot: 결산 전(그날 아침 매수 뒤)의 계좌를 남겨 두어 특별 장면이 나온 때의 폰 값을 다시 만든다(App.tsx devShot)
  if (devFlags.includes('shot')) devShotAccount = loadAccount(saveAccount(g.account));
  // -settled: 그날까지 결산을 본 계좌 (잠자기 단추가 보인다. 따라 하기의 잠자기 단계 확인용 #2130-d1-hold-settled-tut.sleep-still)
  const settled = devFlags.includes('settled');
  if (devFlags.includes('moment') || dex || devArt || panel || settled || devFlags.includes('join') || devFlags.includes('short') || devFlags.includes('margin')) {
    // 장면(·소식 모달·수첩·설정)이 가리지 않게: 그 시각까지 정산하고, 그때까지의 생활 카드와 처음 안내는 본 것으로
    sync(g.account, g.world, now(g));
    for (const c of g.account.cards) {
      c.pending = false;
      g.seen.push(`card:${c.key}`);
    }
    g.guide.seen.push(WORLD_NOTICE.id);
    // 수첩·설정은 결산도 본 것으로 (일기 칸을 20시 뒤에 보려고)
    if (panel || settled) g.seen.push(...g.account.days.map((d) => `settle:${d.day}`));
  }
  return g;
}

/** 화면 확인용 -shot: 결산 전 계좌 (App.tsx가 특별 장면이 나온 때까지 정산해 그 장면을 남긴다) */
export let devShotAccount: Account | null = null;

/**
 * 화면 확인용 특별한 때: 지금 날부터 60거래일 안에서 그때가 오는 날을 찾아 시계를 옮긴다.
 * 상한가·크게 물린 날·대박 날은 그날 09:01에 현금을 모두 한 종목에 넣어 실제 계좌로 그때를 만든다(장면 속 숫자도 그 계좌의 값).
 */
function devMoment(g: Game, kind: string): void {
  const from = g.clock.game.day;
  const end = Math.max(frozenAt ?? 0, TIME.regularClose);
  for (let d = from; d < from + 60; d++) {
    if (kind === 'payday') {
      if (specialDaysOf(g.world.calendar, d, g.account.startDay).includes('payday')) {
        g.clock.game = { ...g.clock.game, day: d };
        return;
      }
      continue;
    }
    const buyAt = { day: d, minute: TIME.regularOpen + 1 };
    const at = { day: d, minute: end };
    const picks = Object.entries(g.world.day(d).stocks)
      .map(([id, s]) => {
        const p0 = g.world.price(id, buyAt);
        const p1 = g.world.price(id, at);
        const up = p1 >= s.upper;
        const r = p1 / p0 - 1;
        const score = p0 >= s.upper ? -1 : kind === 'upper' ? (up ? 1 : -1) : kind === 'bigwin' ? (up ? -1 : r) : kind === 'bigloss' ? -r : -1;
        return { id, p0, score };
      })
      .filter((x) => x.score > 0)
      .sort((x, y) => y.score - x.score)
      .slice(0, 3);
    for (const x of picks) {
      // 그날 저녁까지 나갈 돈(생활 카드 등)은 남겨 둔다. 다 넣으면 장면을 볼 때 현금이 마이너스가 된다
      const tryBuy = (keep: number) => {
        const a = loadAccount(saveAccount(g.account));
        sync(a, g.world, buyAt);
        const qty = Math.floor((a.cash - keep) / x.p0);
        if (qty <= 0 || !buy(a, g.world, buyAt, x.id, qty).ok) return null;
        const later = loadAccount(saveAccount(a));
        sync(later, g.world, at);
        return { a, short: Math.max(0, -later.cash) };
      };
      let r = tryBuy(0);
      if (r && r.short > 0) r = tryBuy(r.short);
      if (!r || r.short > 0) continue;
      const a = r.a;
      const rate = accountSnapshot(a, g.world, at).today;
      if (kind === 'bigloss' ? rate > -0.07 : kind === 'bigwin' ? rate < 0.07 : false) continue;
      g.account = a;
      g.clock.game = { ...g.clock.game, day: d };
      return;
    }
  }
}

/**
 * 화면 확인용 신용(빚투) 계좌. -loan: 처음 시작한 날 10:00에 한빛반도체를 신용으로 최대만큼(내 돈의 2배) 산 계좌.
 * -short: 지금 날부터 60거래일 안에서, 그날 09:01에 신용으로 최대만큼 산 종목이 며칠 안에 크게 빠져 결산 때 담보 부족이 되는 날로 간다(그날 결산에 경고).
 * -margin: 그 다음 거래일(08:00 반대매매가 된 날). 예: #2030-short-still, #0810-margin-alert-still(반대매매 알림 한 줄), #2030-margin-still, #1410-open-loan-still, #1410-open-loan-repay-still(갚기)
 */
function devCredit(g: Game): void {
  const from = g.clock.game.day;
  if (devFlags.includes('loan')) {
    const t = { day: g.account.startDay, minute: 10 * 60 };
    buy(g.account, g.world, t, 'hanbit-semi', maxBuy(g.account, g.world, t, 'hanbit-semi', 'credit'), 'credit');
    return;
  }
  for (let d = from; d < from + 60; d++) {
    const buyAt = { day: d, minute: TIME.regularOpen + 1 };
    // 그날부터 엿새 안에 가장 크게 빠지는 종목부터 (world.day는 최근 8일만 기억하므로 종가를 먼저 모아 둔다)
    const p0 = Object.fromEntries(Object.entries(g.world.day(d).stocks).map(([id, s]) => [id, s.prices[buyAt.minute - TIME.preOpen - 1]!]));
    const closes = Array.from({ length: 6 }, (_, k) => g.world.day(d + k).stocks);
    const picks = Object.keys(p0)
      .map((id) => ({ id, low: Math.min(...closes.map((c) => (c[id]?.close ?? p0[id]!) / p0[id]!)) }))
      .filter((x) => x.low < 0.66)
      .sort((x, y) => x.low - y.low)
      .slice(0, 3);
    for (const x of picks) {
      const a = loadAccount(saveAccount(g.account));
      sync(a, g.world, buyAt);
      if (!buy(a, g.world, buyAt, x.id, maxBuy(a, g.world, buyAt, x.id, 'credit'), 'credit').ok) continue;
      for (let k = 0; k < 6; k++) {
        sync(a, g.world, { day: d + k, minute: TIME.afterClose });
        if (a.credit?.short === undefined) continue;
        g.account = loadAccount(saveAccount(a));
        g.clock.game = { ...g.clock.game, day: d + k + (devFlags.includes('margin') ? 1 : 0) };
        return;
      }
    }
  }
}

export function newGame(name: string, startDate: string, market = world): Game {
  const account = newAccount(market, startDate);
  return { world: market, name, account, clock: { game: { day: account.startDay, minute: TIME.wakeMinute }, real: Date.now(), speed: 1 }, seen: [], guide: newGuide() };
}

/** 화면 확인이나 세상 갱신. tutorial이면 기존 저장과 같은 단계별 안내를 켠다. */
export function start(name: string, tutorial = true): Game {
  const g = newGame(name, TIME.startDate);
  if (tutorial) {
    g.guide.firstDay = { done: [] };
    g.account.firstDayDinner = true;
  }
  save(g);
  return g;
}

/** 새 플레이어는 첫 출근부터 소식과 결산까지 이어서 본다. */
export function startFirstDay(name: string): Game {
  const g = newGame(name, TIME.playerStartDate);
  g.firstDayPhase = 'work';
  g.account.firstDayDinner = true;
  g.account.firstWeekStories = true;
  save(g);
  return g;
}

/** 브라우저에 있는 이 기기의 저장 (이어 하기로 서버에 올리는 글 그대로). 없으면 null */
export function saveText(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** 플레이 시작 전에 계정에서 복구한 기록을 브라우저에 저장하고 불러온다. */
export function restoreSave(data: string): Game | null {
  try {
    localStorage.setItem(KEY, data);
    return load();
  } catch {
    return null;
  }
}

/** 저장 글 (브라우저에 두는 것, 이어 하기로 올리는 것) */
export function playState(g: Game) {
  // 감는 중이면 지금 감긴 자리까지 (창을 닫으면 거기서 평소 배속으로 이어진다)
  const clock = g.ff ? { ...g.clock, game: now(g), real: Date.now() } : g.clock;
  return { name: g.name, clock, autoAdvance: g.autoAdvance, seen: g.seen, lastSeen: g.lastSeen, weekendVisit: g.weekendVisit, guide: g.guide, notify: g.notify, dex: g.dex, moments: g.moments, momentShots: g.momentShots, note: g.note, calls: g.calls, firstDayPhase: g.firstDayPhase, breaking: g.breaking, dailyArrival: g.dailyArrival, designatedDrive: g.designatedDrive, activeSideJob: g.activeSideJob, pendingShopDay: g.pendingShopDay, pendingDriveElapsedMs: g.pendingDriveElapsedMs, unreadRecoveryClose: g.unreadRecoveryClose };
}

export function saveData(g: Game): string {
  const { name, clock, ...rest } = playState(g);
  const s: Save = { v: 1, world: WORLD, name, clock, account: g.account, ...rest };
  return JSON.stringify(s);
}

export function save(g: Game): void | Promise<boolean> {
  if (g.persist) return g.persist();
  if (chapterEdition) return;
  if (devMode || g.world !== world) return;
  keepWorld(g.clock.game.day);
  try {
    localStorage.setItem(KEY, saveData(g));
  } catch {
    // 저장 공간이 없으면 이번 판은 저장하지 않는다
  }
}

/** 지금 화면을 보고 있다 (돌아왔을 때 요약의 기준). save는 부르는 쪽이 가끔 */
export function touch(g: Game, t: GameTime): void {
  g.lastSeen = { at: t, total: portfolio(g.account, g.world, t).total };
}

function newGuide(): GuideState {
  return { seen: [], opens: 0, usedFull: false };
}

/** 옛 저장의 세상 변경 알림을 보여 줬다. */
export function markWorldNoticeShown(g: Game): void {
  g.guide.seen.push(WORLD_NOTICE.id);
  save(g);
}

/** 매도 종목 알림(src/ui/soldStockRise.ts)의 한 나이 한 번 기록. 오래된 소식에 밀려 지워지면 같은 알림이 다시 뜬다 */
const isRiseKey = (key: string) => key.startsWith('rise:');

/** 소식을 열어 봤다. 오래 열린 생활 선택의 열람도 기존 300개 기록 안에 남긴다. */
export function markSeen(g: Game, id: string): void {
  if (g.seen.includes(id)) return;
  const seen = [...g.seen, id];
  const limit = 300;
  if (seen.length > limit && g.life && compareTime(now(g), g.life.deadline) < 0) {
    const pendingFirstWeek = new Set(g.account.cards
      .filter(card => card.pending && isFirstWeekCard(g.account, card))
      .flatMap(card => [lifeCardKey(card), lifeAlertKey(card)]));
    // 이야기는 한 장에 몇 개만 열리고, 다음 나이의 새 Game은 빈 seen으로 시작한다.
    const keep = (key: string) => pendingFirstWeek.has(key) || isRiseKey(key) ||
      key.startsWith('story-read:') || key.startsWith('story-dismissed:');
    const reserved = seen.filter(keep).slice(-limit);
    const recent = seen.filter(key => !keep(key));
    g.seen = [...reserved, ...recent.slice(Math.max(0, recent.length - (limit - reserved.length)))];
  } else if (seen.length > limit) {
    const rise = seen.filter(isRiseKey).slice(-limit);
    const rest = seen.filter(key => !isRiseKey(key));
    g.seen = [...rise, ...rest.slice(Math.max(0, rest.length - (limit - rise.length)))];
  } else {
    g.seen = seen;
  }
  save(g);
}

export function pendingDriveReceipt(g: Pick<Game, 'designatedDrive' | 'pendingDriveElapsedMs'>): ChoiceReceipt | undefined {
  const from = g.designatedDrive;
  if (!from) return;
  return g.pendingDriveElapsedMs !== undefined ? hourlyJobReceipt(from, g.pendingDriveElapsedMs) : designatedDriveReceipt(from);
}

/** 구판에서 정산을 마치고 남은 장면을 복구한다. */
export function pendingSideJobScene(g: Game, real = Date.now()) {
  const remaining = g.clock.real - real;
  if (!g.life || remaining <= 0 || remaining > SIDE_JOBS.designatedDrive.sceneMs) return;
  const to = g.clock.game;
  const entry = g.account.ledger.find(entry => (entry.kind === 'designatedDrive' || entry.kind === 'shopShift') &&
    entry.elapsedMs === undefined && compareTime(entry, to) === 0 && entry.amount === SIDE_JOBS[entry.kind].pay);
  if (entry?.kind !== 'shopShift' && (entry?.kind !== 'designatedDrive' || !g.designatedDrive)) return;
  const { minutes, sceneMs } = SIDE_JOBS[entry.kind];
  const from = { day: to.day, minute: to.minute - minutes };
  return { kind: entry.kind, receipt: { from, to, minutes, cash: entry.amount }, elapsedMs: Math.max(1, sceneMs - remaining) };
}

/** 지금 게임 시각 */
export function now(g: Game, realMs = Date.now()): GameTime {
  if (g.activeSideJob) return g.clock.game;
  if (g.clock.paused) return capTime(g, g.clock.game);
  if (g.ff) return capTime(g, ffAt(g.ff, realMs));
  if (frozenAt != null) {
    const at = { day: g.clock.game.day, minute: frozenAt + devWorkSkip };
    return devSpeed ? advance(at, realMsToGameMinutes(Math.max(0, realMs - devStart), devSpeed)) : at;
  }
  return capTime(g, advance(g.clock.game, realMsToGameMinutes(Math.max(0, realMs - g.clock.real), g.clock.speed, g.clock.msPerMinute)));
}

function capTime(g: Game, at: GameTime): GameTime {
  return g.life && compareTime(at, g.life.deadline) >= 0 ? { ...g.life.deadline } : at;
}

/** 지금까지 지나간 일을 정산한다. 바뀐 것이 있으면 저장 */
export function tick(g: Game): GameTime {
  const t = now(g);
  const before = g.account.ledger.length + g.account.days.length + g.account.cards.length;
  sync(g.account, g.world, t);
  if (g.account.ledger.length + g.account.days.length + g.account.cards.length !== before) save(g);
  return t;
}

export type LifeDecision =
  | { kind: 'card'; key: string; pick: 0 | 1 }
  | { kind: 'fork'; id: string; pick: 'yes' | 'no' };

export interface ChoiceReceipt {
  from: GameTime;
  to: GameTime;
  minutes: number;
  cash: number;
}

export async function commitEmployment(game: Game, action: EmploymentAction): Promise<(ChoiceReceipt & { after: string }) | undefined> {
  const life = game.life;
  const from = now(game);
  if (!life || life.age < 29 || life.age > 55 || game.account.retired ||
      life.age === 29 && from.day === game.account.startDay || compareTime(from, life.deadline) >= 0) return;
  const view = employmentView(game.account, game.world, from, life.deadline);
  const application = 'id' in action ? view.applications.find(item => item.id === action.id) : undefined;
  const employer = action.kind === 'apply' ? view.openings.find(item => item.id === action.id)?.employer
    : application?.employer;
  if ('id' in action && !employer) return;
  const date = action.kind === 'weekendWork' ? weekendAfter(game.world.calendar, from.day).weekendDate : game.world.calendar.dateOf(from.day);
  if (!date) return;
  const text = {
    apply: `${employer?.name}에 지원서를 보냈다.`,
    interview: EMPLOYMENT_COPY.interviewed,
    accept: `${employer?.name}에서 다음 거래일부터 일한다.`,
    decline: application?.status === 'interview' ? EMPLOYMENT_COPY.declinedInterview : EMPLOYMENT_COPY.declined,
    resign: '다음 거래일부터 회사를 그만두기로 했다.',
    investor: '다음 거래일부터 전업 투자에 집중하기로 했다.',
    overtime: EMPLOYMENT_COPY.finishedOvertime,
    weekendWork: WEEKEND_PLACES['weekend-work'].result,
  }[action.kind];
  const id = `employment:${life.age}:${action.kind}:${action.kind === 'apply' ? `${date}:${action.id}` : 'id' in action ? action.id : date}`;
  let receipt: ChoiceReceipt | undefined;
  const saved = await life.commit({
    id, storyId: 'employment', kind: action.kind === 'interview' || action.kind === 'overtime' || action.kind === 'weekendWork'
      ? 'activity' : 'choice', date, text,
  }, draft => {
    sync(draft.account, draft.world, from);
    const result = applyEmploymentAction(draft.account, draft.world, from, life.deadline, action, {
      weekendSelected: draft.weekendVisit?.from.day === from.day,
      stories: life.facts.map(fact => fact.id),
    });
    if (!result) return false;
    if (result.selectedWeekend) recordWeekendVisit(draft, from, 'weekend-work');
    const { to } = result;
    if (compareTime(to, from) > 0) {
      draft.clock = { ...draft.clock, game: to, real: Date.now() };
      sync(draft.account, draft.world, to);
    }
    receipt = { from, to, minutes: result.selectedWeekend ? EMPLOYMENT_RULES.overtimeMinutes : to.minute - from.minute, cash: 0 };
  }, { kind: 'employment', at: from, action });
  if (!saved || !receipt) return;
  if (frozenAt != null && receipt.to.day === from.day && receipt.minutes > 0) {
    devWorkSkip = receipt.to.minute - frozenAt;
    devStart = game.clock.real;
  }
  return { ...receipt, after: text };
}

/** 화면 연출 전에 선택과 도착 시각을 함께 저장한다. */
export function commitLifeDecision(g: Game, decision: LifeDecision): ChoiceReceipt | undefined {
  const from = now(g);
  sync(g.account, g.world, from);
  const before = g.account.cash;
  let minutes: number;
  if (decision.kind === 'card') {
    const shown = g.account.cards.find((c) => c.key === decision.key);
    if (!shown || !chooseCard(g.account, shown.key, decision.pick, from)) return;
    const definition = lifeCardById(shown.card)!;
    minutes = definition.choices![decision.pick].minutes ?? 0;
    if (g.firstDayPhase === 'dinner' && shown.card === COWORKER_DINNER_ID && shown.day === g.account.startDay)
      g.firstDayPhase = 'settle';
  } else {
    if (!chooseFork(g.account, g.world, decision.id, decision.pick, from)) return;
    minutes = MILESTONES.find((m) => m.id === decision.id)![decision.pick].minutes ?? 0;
  }
  const cash = g.account.cash - before;
  const to = capTime(g, advance(from, minutes));
  if (minutes) {
    g.clock = { ...g.clock, game: to, real: Date.now() };
    if (frozenAt != null) {
      devWorkSkip = to.minute - frozenAt;
      devStart = g.clock.real;
    }
    sync(g.account, g.world, to);
  }
  save(g);
  return { from, to, minutes, cash };
}

/** 첫 거래일 안에서만 진행한다. 다음 장면에 도착한 시각과 선택을 한 번에 저장한다. */
export function setFirstDayPhase(g: Game, phase: FirstDayPhase | undefined, minute?: number): GameTime {
  const at = now(g);
  if (at.day !== g.account.startDay) {
    g.firstDayPhase = undefined;
  } else {
    g.firstDayPhase = phase;
    if (minute !== undefined && at.minute < minute) {
      at.minute = minute;
      g.clock = { ...g.clock, game: at, real: Date.now() };
      sync(g.account, g.world, at);
    }
  }
  save(g);
  return at;
}

export function setSpeed(g: Game, speed: number): void {
  if (g.activeSideJob || pendingSideJobScene(g)) return;
  endFastForward(g);
  const real = Date.now();
  const t = now(g, real);
  if (g.life && compareTime(t, g.life.deadline) >= 0) return;
  g.recordTime?.({ kind: 'speed', at: t, speed });
  g.clock = { ...g.clock, game: t, real, speed };
  save(g);
}

/** 다음 소식까지 감기를 시작한다: 지금에서 to(같은 날)까지 현실 ms 동안 (fastForward.ts가 to와 ms를 고른다) */
export function startFastForward(g: Game, to: GameTime, ms: number, freeze?: number): void {
  if (g.activeSideJob) return;
  endFastForward(g);
  const from = now(g);
  if (to.day !== from.day || to.minute <= from.minute) return;
  g.ff = { from, to, real: Date.now(), ms, freeze };
}

/** 감기를 끝낸다 (다 감았거나, 폰을 열거나 화면을 눌러 멈췄다): 그 자리부터 평소 배속으로. 감기가 없었으면 null */
export function endFastForward(g: Game): GameTime | null {
  const f = g.ff;
  if (!f) return null;
  const t = now(g);
  g.ff = undefined;
  // 화면 확인 주소(#1010 …)는 시계가 세운 시각에 멈춰 있으므로 그만큼 앞으로 민다
  if (frozenAt != null) devWorkSkip += t.minute - f.from.minute;
  else g.clock = { ...g.clock, game: t, real: Date.now() };
  sync(g.account, g.world, t);
  save(g);
  return t;
}

/** 지켜보기(watch.ts): 넘어가는 화면만 걷고 그때 화면 시각을 돌려준다. 시계는 서버에 보내는 입력(commands.watch)이 옮긴다 */
export function dropFastForward(g: Game): GameTime | null {
  if (!g.ff) return null;
  const t = now(g);
  g.ff = undefined;
  return t;
}

/** 감기가 끝까지 왔나 */
export function fastForwardDone(g: Game, realMs = Date.now()): boolean {
  return !!g.ff && g.ff.freeze == null && now(g, realMs).minute >= g.ff.to.minute;
}

/** 시험용: 게임 시계를 minutes분 앞으로 (02:00을 넘으면 다음 거래일 아침으로 이어진다) */
export function skipMinutes(g: Game, minutes: number): void {
  endFastForward(g);
  const t = now(g);
  g.clock = { ...g.clock, game: capTime(g, advance(t, minutes)), real: Date.now() };
  save(g);
}

/** 시험용: 그 시각(0시부터 센 분)으로. 이미 지났으면 다음 거래일의 그 시각 */
export function skipTo(g: Game, minute: number): void {
  const t = now(g);
  skipMinutes(g, minute > t.minute ? minute - t.minute : TIME.forcedSleepMinute - t.minute + (minute - TIME.wakeMinute));
}

/** 시험용: 잠자기 연출 없이 다음 거래일 07:00으로 */
export function skipToMorning(g: Game): void {
  endFastForward(g);
  g.clock = { ...g.clock, game: capTime(g, sleep(now(g))), real: Date.now() };
  save(g);
}

/** 로컬 2.0 시험용: 장 마감 시각까지 진행하면 본편이 결산과 전환을 처리한다. */
export function skipToAgeDeadline(g: Game): boolean {
  const deadline = g.life?.deadline;
  if (!chapterTestMode || !deadline || compareTime(now(g), deadline) >= 0) return false;
  endFastForward(g);
  g.clock = { ...g.clock, game: { ...deadline }, real: Date.now() };
  sync(g.account, g.world, deadline);
  save(g);
  return true;
}

/** 화면 확인 주소에서 출근하기로 민 분 (세운 시각에 더한다) */
let devWorkSkip = 0;

/** 출근하기를 누를 수 있나: 아침 07:00~08:00 (장이 열리기 전) */
export function canGoToWork(t: GameTime): boolean {
  return t.minute >= TIME.wakeMinute && t.minute < TIME.preOpen;
}

/** 출근하기: 같은 날 08:00(장이 열리는 때)으로. 넘어가기 전 시각을 돌려준다 (사용자 결정 2026-11-16) */
export function goToWork(g: Game): GameTime {
  const t = tick(g);
  if (!canGoToWork(t)) return t;
  g.recordTime?.({ kind: 'work', at: t });
  const next = { day: t.day, minute: TIME.preOpen };
  // 화면 확인 주소(#0710 …)는 시계가 세운 시각에 멈춰 있으므로 그만큼 앞으로 민다
  if (frozenAt != null) devWorkSkip += next.minute - t.minute;
  g.clock = { ...g.clock, game: next, real: Date.now() };
  sync(g.account, g.world, next);
  save(g);
  return t;
}

/** 금요일 장 마감 뒤에 누른 잠자기에서 주말 장소를 고를 수 있다. */
export function canChooseWeekend(g: Game, t: GameTime): boolean {
  return t.minute >= TIME.afterClose && weekday(g.world.calendar.epochDayOf(t.day)) === 5;
}

function recordWeekendVisit(g: Game, from: GameTime, place: WeekendPlace | undefined) {
  g.weekendVisit = place ? { from, fromTotal: portfolio(g.account, g.world, from).total, weekendPlace: place } : undefined;
}

/** 새 판(life-v3)에서 잠자기 전에 그날 밤 열릴 이야기 카드. 있으면 잠자기는 그 카드 시각까지만 간다 */
export function nightStory(g: Game, t: GameTime) {
  return g.life && nightStoryStop({ ...g.account, ownedWardrobe: g.ownedWardrobe }, g.world, t, g.life.deadline, bundleFactIds(g.life.facts));
}

/** 잠자기를 눌렀는데 그날 밤 이야기 카드가 남아 있으면 그 시각으로 가서 카드를 연다. 간 시각을 돌려준다 */
export function goToNightStory(g: Game, day: number): GameTime | undefined {
  if (g.activeSideJob || pendingSideJobScene(g)) return;
  const t = tick(g);
  const stop = t.day === day ? nightStory(g, t) : undefined;
  if (!stop) return;
  g.recordTime?.({ kind: 'sleep', at: t, nightStory: true });
  g.clock = { ...g.clock, game: stop.at, real: Date.now() };
  sync(g.account, g.world, stop.at);
  save(g);
  return stop.at;
}

/** 잠자기: 다음 거래일 07:00으로. 주말 활동과 도착 시각을 함께 저장한다. 그날 밤 이야기 카드가 남았으면 자지 않는다(goToNightStory) */
export function goToSleep(g: Game, decision?: { day: number; weekendPlace?: WeekendPlace; weekendAppointment?: boolean }): GameTime | undefined {
  if (g.activeSideJob || pendingSideJobScene(g)) return;
  const t = tick(g);
  if (decision && (t.day !== decision.day || t.minute < TIME.afterClose)) return;
  if (nightStory(g, t)) return;
  const next = capTime(g, sleep(t));
  if (compareTime(t, next) === 0) return;
  const weekendPlace = decision?.weekendPlace;
  const alternative = weekendPlace === 'home' || weekendPlace === 'park';
  const weekendBreak = alternative && g.life && weekendAfter(g.world.calendar, t.day).from.day === t.day;
  const keepVisit = canChooseWeekend(g, t) || decision?.weekendAppointment || weekendBreak;
  recordWeekendVisit(g, t, keepVisit ? weekendPlace : undefined);
  g.recordTime?.({ kind: 'sleep', at: t, ...(keepVisit && alternative && { weekendAlternative: true }) });
  g.clock = { ...g.clock, game: next, real: Date.now() };
  sync(g.account, g.world, next);
  save(g);
  return t;
}
