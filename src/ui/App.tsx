// 게임 화면. 처음 시작(이름) → 시계가 흐르며 시간표대로 장면이 바뀌는 하루 → 잠자기.
// 시안: docs/pixel/flow.src.html(처음 시작, 취침), day.src.html(하루 흐름), settings.src.html(장면 위 아이콘·설정), notebook.src.html(수첩)

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { eventArtFor } from '../data/eventArt.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import type { GameTime } from '../engine/clock.ts';
import { formatMinute } from '../engine/clock.ts';
import { buy, cardText, conditionsFor, pendingFork, portfolio, receiveStock, sceneVariants, sync, type CardShown, type DayRecord, type ForkShown } from '../engine/player.ts';
import { pickScene } from '../engine/scenes.ts';
import { EventModal, entranceOf, TopAlert, type TopAlertItem } from './EventModal.tsx';
import { claimLevel, levelOf, strongest, verdictOf, type Level } from './breaking.ts';
import { choose, devCalls } from './calls.ts';
import { isAway, totalNow, type Away } from './back.ts';
import { track } from './metrics.ts';
import { recordDex, seedDex } from './dex.ts';
import { markMoment, momentPhone, specialMoment, type Moment } from './moments.ts';
import { checkGuides, nextGuide, urgentGuide } from './guide.ts';
import { GuideNote } from './GuideNote.tsx';
import { Opening } from './Opening.tsx';
import { FirstDayCoach } from './FirstDayCoach.tsx';
import { endFirstDay, firstDayOn, passStep, type StepId } from './firstDay.ts';
import { SpeedSeg } from './SpeedSeg.tsx';
import { canFastForward, ffDuration, nextStop } from './fastForward.ts';
import type { GuideLine } from '../data/guide.ts';
import { loadOpen, saveOpen } from './phoneMode.ts';
import { BackView } from './BackView.tsx';
import { LifeCardModal } from './LifeCard.tsx';
import { ForkCard } from './ForkCard.tsx';
import { canNotify, notifyBetween, notifyState } from './notify.ts';
import { NotifyAsk } from './NotifyAsk.tsx';
import { pushTick, startPush } from './push.ts';
import { nextCard, settleSeen, unseenSettle } from './popups.ts';
import { SettleModal } from './Settle.tsx';
import { CardPreview } from './CardPreview.tsx';
import { movers, quote, stockOf } from './market.ts';
import { logoArt } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { newsBetween, recentNews, type NewsEntry } from './news.ts';
import { Phone, type PhoneTab, type PhoneView } from './Phone.tsx';
import { dateLabel, pct, won } from './format.ts';
import { canGoToWork, devArt, devFlags, devMode, devShotAccount, endFastForward, fastForwardDone, fireGuide, GUIDE_FIRED, goToSleep, goToWork, load, markSeen, now, requeueGuide, save, saveData, saveText, seeGuide, start, startFastForward, startScene, tick, touch, world, type Game } from './game.ts';
import { canWrite, newSurface, paintPixelScene, PXScenes, textWidth } from './pixel.ts';
import { play, playFor, unlock } from './sound.ts';
import { reducedMotion } from './motion.ts';
import { NoteButton, Notebook } from './Notebook.tsx';
import { NOTE_TABS, openingTab, type NoteTab } from './note.ts';
import { FastChip, Settings, SettingsButton } from './Settings.tsx';
import { SET_TABS, lastSetTab, type SetTab } from './settings.ts';
import { setMusic } from './music.ts';
import { FriendButton, FriendWindow, useSocial, type FriendStart } from './Friends.tsx';
import { devIncoming } from './socialLocal.ts';
import { mySnapshot } from './friends.ts';
import { unseenMarginCall } from './credit.ts';
import { JoinCard, joinText, type JoinShown } from './JoinCard.tsx';
import { social } from './social.ts';
import { onSession } from './socialServer.ts';
import { cloudCheck, cloudPush, type CloudConflict } from './cloud.ts';
import { CloudChoice } from './CloudChoice.tsx';
import { inviteCodeFrom } from '../net/api.ts';
import { followInvite, pendingInvite, rememberInvite } from './invite.ts';
import { songAt } from './score.ts';

/** 1초에 12장. 도트 애니메이션의 끊기는 맛 (움직임 줄이기면 1초에 한 장) */
const frameMs = () => (reducedMotion() ? 1000 : 83);

export function App() {
  const [game, setGame] = useState<Game | null>(() => {
    const g = load();
    // 이미 하던 사람이 초대 링크를 열었다: 선물 없이 서로 친구만 (가입 전이면 가입한 뒤에, invite.ts)
    const code = g ? inviteCodeFrom() : null;
    if (code) {
      rememberInvite(code);
      history.replaceState(null, '', location.pathname + location.hash);
    }
    return g;
  });
  const [firstMorning, setFirstMorning] = useState(false);
  // 오프닝 컷 (처음 시작에서 출근하기를 누른 뒤): 이름. 화면 확인용 #start-cut3(-still)은 셋째 컷부터
  const devCut = location.hash.match(/^#start-cut(\d)(-still)?$/);
  const [opening, setOpening] = useState<string | null>(() => (devCut ? '동현' : null));
  // 브라우저는 화면을 한 번 누르기 전에는 소리를 막는다.
  // 손가락 누름은 pointerdown 때는 아직 "누름"으로 쳐 주지 않아(크롬은 손을 뗄 때 쳐 준다) 떼는 때와 click에서도 연다
  useEffect(() => {
    const evs = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
    for (const e of evs) window.addEventListener(e, unlock, true);
    return () => {
      for (const e of evs) window.removeEventListener(e, unlock, true);
    };
  }, []);
  return (
    <Stage>
      {opening ? (
        <Opening
          name={opening}
          from={devCut ? Math.max(0, Number(devCut[1]) - 1) : 0}
          still={!!devCut?.[2]}
          onDone={() => {
            setFirstMorning(true);
            if (!game) setGame(start(opening));
            setOpening(null);
          }}
        />
      ) : game ? (
        <Play game={game} firstMorning={firstMorning} />
      ) : (
        <StartView
          onStart={(name) => {
            track('start');
            // 저장은 바로 만든다(컷 도중에 닫아도 다음엔 07:00 아침부터). 컷이 끝나면 처음 아침으로
            setGame(start(name));
            setOpening(name);
            // 초대장 주소(?invite=코드)로 들어왔으면 초대한 사람과 나 둘 다 주식 1주, 서로 친구 (V3-3).
            // 서버면 가입 전까지는 손님 계정(이름은 시작 화면에서 쓴 것). 다시 열 때 또 받지 않게 주소에서 지운다
            const code = inviteCodeFrom();
            if (code) {
              void social.acceptInvite(code, name);
              history.replaceState(null, '', location.pathname + location.hash);
            }
          }}
        />
      )}
    </Stage>
  );
}

/** 폰 세로 화면 390×844. 도트가 뭉개지지 않게 넉넉할 때는 0.5배 단위로만 키운다 */
function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const stage = ref.current!;
    const edge = edgeRef.current!;
    const context = edge.getContext('2d');
    let raf = 0;
    let last = -Infinity;
    let columns = 0;

    // 세로 폰에서는 장면 가장자리의 색을 양옆으로 늘린다. 조작 좌표는 가운데 장면을 기준으로 유지한다.
    const paintEdges = (ms: number) => {
      raf = requestAnimationFrame(paintEdges);
      if (ms - last < frameMs()) return;
      last = ms;
      const scene = stage.querySelector<HTMLCanvasElement>('canvas#scene');
      if (!scene || !context) return;
      const { width, height } = scene;
      const bleed = columns + 4; // 흐림 효과가 닿는 안쪽은 원래 장면이 덮는다
      context.clearRect(0, 0, edge.width, edge.height);
      context.drawImage(scene, 0, 0, 1, height, 0, 0, bleed, edge.height);
      context.drawImage(scene, width - 1, 0, 1, height, edge.width - bleed, 0, bleed, edge.height);
    };

    const fit = () => {
      // 고정 크기 장면이 넘치면 모바일 브라우저의 innerWidth·innerHeight도 커질 수 있다.
      const { clientWidth, clientHeight } = document.documentElement;
      const s = Math.min(clientWidth / 390, clientHeight / 844);
      const scale = s >= 1 ? Math.floor(s * 2) / 2 : s;
      stage.style.transform = `scale(${scale})`;
      const margin = (clientWidth - 390 * scale) / 2;
      const mobilePortrait = clientWidth <= 600 && clientHeight > clientWidth;
      cancelAnimationFrame(raf);
      edge.hidden = !context || !mobilePortrait || margin < 1 || scale <= 0;
      if (!context || edge.hidden) return;
      columns = Math.max(1, Math.round(margin / (2 * scale)));
      edge.width = 195 + columns * 2;
      edge.height = 422;
      context.imageSmoothingEnabled = false;
      edge.style.height = `${844 * scale}px`;
      edge.style.setProperty('--edge-gutter', `${margin}px`);
      last = -Infinity;
      raf = requestAnimationFrame(paintEdges);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
    };
  }, []);
  return (
    <>
      <canvas id="scene-edges" ref={edgeRef} aria-hidden="true" hidden />
      <div id="stage" ref={ref}>
        {children}
      </div>
    </>
  );
}

// ───────────────────────── 장면 그리기 ─────────────────────────

interface Frame {
  name: string;
  opt?: unknown;
}

/**
 * 장면 캔버스. frame(ms)가 그때그때 그릴 장면을 알려 준다(시계 같은 장면 위 표시도 그때 함께 고친다).
 * 장면 그림은 1초에 12장(도트)이지만, 그림 위에 덮는 막(장면 바뀜·잠들 때 어두워짐)은 UI 움직임이라 overlay(ms)로 화면 갱신마다 부드럽게 고친다.
 */
function SceneCanvas({ frame, overlay, label, onTap }: { frame: (ms: number) => Frame; overlay?: (ms: number) => void; label: string; onTap?: (x: number, y: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  useEffect(() => {
    const g = ref.current!.getContext('2d')!;
    const S = newSurface(195, 422);
    const img = g.createImageData(195, 422);
    let last = -1e9;
    let raf = 0;
    const loop = (ms: number) => {
      if (ms - last >= frameMs()) {
        last = ms;
        const f = frameRef.current(ms);
        paintPixelScene(g, S, img, f.name, ms / 1000, f.opt);
        overlayRef.current?.(ms);
      } else if (!reducedMotion()) overlayRef.current?.(ms);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  // 누른 자리를 장면 칸(195×422)으로 바꿔 알려 준다 (손에 든 폰을 누르면 개미증권)
  const tap = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onTap?.(((e.clientX - r.left) / r.width) * 195, ((e.clientY - r.top) / r.height) * 422);
  };
  return <canvas id="scene" ref={ref} width={195} height={422} role="img" aria-label={label} onClick={onTap ? tap : undefined} />;
}

// ───────────────────────── 처음 시작 ─────────────────────────

function StartView({ onStart }: { onStart: (name: string) => void }) {
  const [name, setName] = useState('');
  // 골목은 첫날의 계절·날씨로 (겨울이면 겨울 판, 눈 오는 날이면 눈 판)
  const [scene] = useState(startScene);
  // 배경음: 처음 시작 화면 전용 곡(첫 누름부터. 이름 칸을 누르는 것도 첫 누름)
  setMusic({ song: 'lobby', duck: false, ctx: { day: 0, minute: TIME.wakeMinute } });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onStart(name.trim());
  };
  return (
    <>
      <SceneCanvas frame={() => ({ name: scene })} label={scene === 'dayAlleySnow' ? '눈 오는 아침 출근길 언덕 골목' : scene === 'dayAlleyWinter' ? '맑은 겨울 아침 출근길 언덕 골목' : scene === 'dayAlleySpring' ? '벚꽃 날리는 봄 아침 출근길 언덕 골목' : '맑은 아침 출근길 언덕 골목'} />
      <div className="view start">
        <div className="dim" style={{ background: 'linear-gradient(rgba(13,11,26,0.2), rgba(13,11,26,0.62) 22%, rgba(13,11,26,0.62) 34%, rgba(13,11,26,0.15) 50%)' }} />
        <span className="logo-title">오늘도 물렸다</span>
        <span className="t9 sub2">직장인 주식 인생</span>
        <form className="panel px-top" onSubmit={submit}>
          <span className="t11">이름이 뭐예요?</span>
          <input className="name" type="text" maxLength={6} placeholder="여섯 글자까지" autoComplete="off" aria-label="이름" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="go px6 t11b" disabled={!name.trim()}>
            출근하기
          </button>
        </form>
      </div>
    </>
  );
}

// ───────────────────────── 하루 ─────────────────────────

/** 취침 연출 (초): 0 기지개 → 1.6 어두워짐 → 2.4 z Z Z, 시계 빨리 감기 → 5.4 새벽빛 → 7 아침(1인칭, 알람) → 10.5 알람이 멎는다 */
interface SleepAnim {
  /** 연출을 시작한 performance.now() */
  t0: number;
  /** 몇 초 지점부터 시작하나 (강제 취침은 기지개 없이, 처음 시작은 새벽빛부터) */
  u0: number;
  /** 시안 확인용: 이 초에서 멈춤 */
  freeze?: number;
  /** 몇 초 지점에서 끝나나 (없으면 SLEEP_END) */
  end?: number;
  fromMinute: number;
  fromDate: string;
  toDate: string;
  /** 출근하기 연출이면: 누르기 전 장면(그림·폰 값·장소 글)과 지나가는 출근길 장면(차 안이면 폰 값도) */
  work?: { from: string; opt: unknown; place: string; commute: string; commuteOpt?: unknown };
}
const SLEEP_END = 10.5;
/**
 * 출근하기 연출 (초, 사용자 결정 2026-11-16): 0 누른 장면이 어두워짐 → 0.5 출근길 장면이 밝아지며 시계가 08:00까지 빨리 감김
 * → 2.8 다시 어두워짐 → 3.2 08:00 장면(회사)이 밝아짐 → 3.7 끝. 막은 잠자기처럼 화면 갱신마다 부드럽게
 */
const WORK_END = 3.7;
/** 다음 소식까지 감는 동안 장면을 덮는 옅은 막의 짙기와, 멈춘 뒤 걷히는 시간(ms) */
const FF_VEIL = 0.4;
const FF_VEIL_OUT = 350;
/** 다음 소식까지 감는 중: 누른 때의 장면(그림·폰 값·장소 글)과 그때 시각(분), 시작한 performance.now() */
interface FfShow {
  scene: string;
  opt: unknown;
  place: string;
  from: number;
  t0: number;
}
/** 0~1 사이를 부드럽게 (막의 짙기) */
const ease = (x: number) => {
  const v = Math.min(1, Math.max(0, x));
  return v * v * (3 - 2 * v);
};
/** 출근하기 연출의 u초 때 덮개 짙기 (0 = 장면이 다 보임, 1 = 까맘) */
function workCover(u: number): number {
  if (u < 0.5) return ease(u / 0.5);
  if (u < 0.7) return 1;
  if (u < 1.2) return 1 - ease((u - 0.7) / 0.5);
  if (u < 2.8) return 0;
  if (u < 3.2) return ease((u - 2.8) / 0.4);
  return 1 - ease((u - 3.2) / 0.5);
}
/** 처음 시작한 아침: 오프닝 컷의 어두운 막에서 이어 새벽빛(5.4초)부터, 알람이 한 번 울리고(8.2초) 바로 하루가 시작된다 */
const FIRST_FROM = 5.4;
const FIRST_END = 8.2;
const DAWN = ['#06050e', '#1e1a38', '#3a2a5c', '#84407a', '#de6f84', '#f9b27c', '#fcd58e', '#fdf0b8'];
const DAWN_OPACITY = [0.92, 0.84, 0.74, 0.62, 0.5, 0.38, 0.26, 0.12];

/** '#rrggbb' 두 색 사이 (f 0 → a, 1 → b) */
function mixColor(a: string, b: string, f: number): string {
  const ch = (s: string, k: number) => parseInt(s.slice(1 + k * 2, 3 + k * 2), 16);
  return `rgb(${[0, 1, 2].map((k) => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * f)).join(',')})`;
}

function initialAnim(game: Game, firstMorning: boolean): SleepAnim | null {
  const date = world.calendar.dateOf(game.clock.game.day);
  const m = location.hash.match(/^#sleep-(\d+)$/);
  if (m) return { t0: performance.now(), u0: 0, freeze: Number(m[1]) / 10, fromMinute: 23 * 60 + 40, fromDate: date, toDate: world.calendar.dateOf(game.clock.game.day + 1) };
  // 처음 시작: 새벽빛 끝자락에서 알람 한 번만 짧게 (출근하기 뒤 누를 것이 빨리 나오게)
  if (firstMorning) return { t0: performance.now(), u0: FIRST_FROM, end: FIRST_END, fromMinute: TIME.wakeMinute, fromDate: date, toDate: date };
  return null;
}

function stockName(id: string): string {
  return STOCKS.find((s) => s.id === id)?.name ?? id;
}

/**
 * 1인칭 폰 컷(화장실 칸·책상 밑·출근길 손잡이·편의점 계산대)과 차 안(이름 끝 Car)에서 보는 폰의 종목:
 * 가진 것 중 가장 큰 것, 없으면 오늘 가장 많이 움직인 종목. 값은 증권 앱과 같은 모양(쉼표 든 값, 오늘 등락, 그 종목의 업종 그림).
 * 장면 속 작은 글자로 이름을 쓸 수 있고(glyphs.js에 글자가 있어야 한다) 폰 화면의 이름 칸(52칸: 이름이 길면 장면이 관심 표시를 빼고 끝까지 쓴다. 차 안은 38칸)에 들어가는 종목만 고른다.
 */
const STALL_NAME = 52;
const CAR_NAME = 38;
const fitsName = (id: string, max: number) => canWrite(stockName(id)) && textWidth(stockName(id)) <= max;
function stallPhone(game: Game, t: GameTime, max = STALL_NAME) {
  const held = portfolio(game.account, world, t)
    .holdings.filter((h) => fitsName(h.stock, max))
    .sort((a, b) => b.value - a.value)[0]?.stock;
  const id = held ?? movers(t).find((q) => fitsName(q.stock.id, max))?.stock.id;
  if (!id) return undefined;
  const q = quote(id, t);
  return { name: stockName(id), price: won(q.shown), change: pct(q.change), up: q.change >= 0, logo: logoArt(q.stock) };
}

/** 회사 장면(dayOffice·morningOffice·duskOffice…)의 칸막이 달력: 게임 속 달 */
function officeMonth(date: string): { month: string } | undefined {
  const month = `${Number(date.slice(5, 7))}월`;
  return canWrite(month) ? { month } : undefined;
}

/** 장면 속 손에 든 폰의 자리 (장면 칸 [x, y, 너비, 높이]). 누르면 개미증권이 열린다(기획서 7장). 이름은 앞에서부터 맞춘다 */
const PHONE_AT: [RegExp, [number, number, number, number]][] = [
  [/^specialLimitUp/, [28, 168, 94, 186]], // 특별 장면은 차 안 판(…Car)도 손에 든 폰
  [/^specialPayday/, [34, 168, 97, 186]],
  [/^specialBigLoss/, [72, 162, 90, 180]],
  [/^specialJackpot/, [12, 250, 35, 62]],
  [/^specialMarginCall/, [26, 200, 86, 176]], // 위에서 본 책상 위의 폰 (scene-special-margin.js)
  [/Car$/, [118, 134, 54, 104]], // 차 안 거치대 (scene-drive.js PH)
  [/^officeStall/, [52, 156, 90, 186]],
  [/^deskSneak/, [52, 196, 90, 212]], // 부르는 소리에 26칸까지 내려간다
  [/^subwayGrip/, [72, 196, 96, 190]],
  [/^storeCounter/, [14, 176, 92, 190]],
  [/^wakeMorning/, [118, 264, 46, 72]],
];
function phoneAt(scene: string, x: number, y: number): boolean {
  const r = PHONE_AT.find(([re]) => re.test(scene))?.[1];
  const pad = 6;
  return !!r && x >= r[0] - pad && x < r[0] + r[2] + pad && y >= r[1] - pad && y < r[1] + r[3] + pad;
}

/** 장면 속 작은 글자로 max칸 안에 들어가게 (쓸 수 없는 글자가 있으면 빈칸, 길면 뒤를 자른다) */
function fitText(text: string, max: number): string {
  if (!canWrite(text)) return ' ';
  let s = text;
  while (s.length > 1 && textWidth(s) > max) s = s.slice(0, -1);
  return s;
}

/**
 * 특별 장면 속 폰 화면 (docs/pixel/scene-special.js의 o). 값은 moments.ts의 momentPhone.
 * 칸 너비: 상한가 날 종목 이름 72칸, 물린 날 첫 줄 이름 38칸(오른쪽에 등락), 대박 날 작은 폰의 등락 29칸, 반대매매 날 알림의 종목 이름 62칸.
 */
function specialPhone(game: Game, t: GameTime, m: Moment) {
  const v = momentPhone(game, t, m);
  if (m === 'upperDay') return v.stock ? { name: fitText(stockName(v.stock), 72), price: v.price, change: v.change } : undefined;
  // 반대매매 날 (docs/pixel/scene-special-margin.js): 없는 값은 장면이 예시로 그린다
  if (m === 'marginCall') return { name: v.stock ? fitText(stockName(v.stock), 62) : undefined, qty: v.qty, change: v.change, ratio: v.ratio };
  if (m === 'bigLoss' || m === 'bigWin') {
    // 줄마다 이름 칸 = 줄 안쪽(62칸)에서 오른쪽 등락 글자와 사이를 뺀 만큼 (scene-special.js lossScreen).
    // 이름이 그만큼 길면 이름을 자르지 않고 그 줄의 등락을 뺀다(왼쪽 파란 띠와 맨 위 계좌 등락이 남는다)
    const rows = v.rows!.map(([id, c]) => {
      const name = stockName(id);
      return textWidth(name) <= 62 - textWidth(c) - 3 ? [fitText(name, 62), c] : [fitText(name, 62), ''];
    });
    // 대박 날의 폰은 작아서 두 자리 등락은 소수점을 뗀다
    const change = m === 'bigWin' && textWidth(v.change!) > 29 ? v.change!.replace(/(\d+)\.(\d)/, (_, i: string, d: string) => String(Number(i) + (Number(d) >= 5 ? 1 : 0))) : v.change;
    return { name: rows[0]?.[0] ?? ' ', rows, change, amount: v.amount };
  }
  return { salary: v.salary, rent: v.rent, living: v.living, start: v.start, pay: v.pay };
}

/** 사건 창 하나: 소식과 속보 연출의 세기(0이면 연출 없이 조용히) */
type Shown = { entry: NewsEntry; level: Level | 0 };

/**
 * 화면 확인용: 주소에 -rumor / -official 이 있으면 오늘 그 딱지의 소식을 띄운다 (그림이 있는 것 먼저).
 * 뒤에 n2면 그 딱지의 셋째 소식(0부터), good·bad면 호재·악재만, mine이면 가진 종목 소식만(-hold와 함께), own이면 그 종목을 12주 가진 계좌로, lv1·lv2·lv3이면 그 세기로 연출(없으면 계산한 세기), quiet면 연출 없이.
 * 연출은 -fx300처럼 그 순간(ms)에 멈춰 볼 수 있다(EventModal.tsx)
 */
function devEvent(game: Game, t: GameTime): Shown | null {
  const lvFlag = devFlags.find((f) => /^lv[123]$/.test(f));
  const pick = (entry: NewsEntry | undefined): Shown | null => {
    // -own: 그 소식의 종목을 그날 09:01에 12주 사 둔 계좌 (보유 딱지·팔래요 확인용)
    if (entry?.item.stock && devFlags.includes('own')) buy(game.account, world, { day: entry.day, minute: TIME.regularOpen + 1 }, entry.item.stock, 12);
    return entry ? { entry, level: devFlags.includes('quiet') ? 0 : lvFlag ? (Number(lvFlag.slice(2)) as Level) : levelOf(entry, game.account, t) } : null;
  };
  // -art.earnings.miss, -art.political-theme.deny: 지난 40거래일에서 그 사건의 그 단계 소식을 띄운다 (단계별 그림 확인용, 단계는 빼도 된다)
  if (devArt) {
    const { tpl, stage } = devArt;
    const hit = recentNews(t, 40)
      .flatMap((g) => g.items)
      .find((e) => e.item.template === tpl && (!stage || e.item.stage === stage));
    return pick(hit);
  }
  const want = devFlags.includes('official') ? '공식 발표' : devFlags.includes('rumor') ? '소문' : null;
  if (!want) return null;
  const tone = devFlags.includes('good') ? 'good' : devFlags.includes('bad') ? 'bad' : null;
  const all = recentNews(t, 5)
    .flatMap((g) => g.items)
    .filter((e) => e.item.tag === want && (!tone || verdictOf(e.item) === tone) && (!devFlags.includes('mine') || !!game.account.holdings[e.item.stock ?? '']));
  const n = devFlags.find((f) => /^n\d+$/.test(f));
  return pick(n ? all[Number(n.slice(1))] : (all.find((e) => eventArtFor(e.item.template, e.item.stage)) ?? all[0]));
}

/**
 * 화면 확인용 -shot (moment와 함께): 그날 특별 장면이 나온 것으로 남긴다(결산 카드의 사진).
 * 20:30으로 바로 가면 퇴근길에 특별 장면이 한 번도 안 떠 남지 않으므로, 결산 전 계좌(game.ts devShotAccount)로 18:30·19:30을 다시 본다
 */
function devShot(game: Game): void {
  const a = devShotAccount;
  if (!a) return;
  const day = game.clock.game.day;
  for (const minute of [18 * 60 + 30, 19 * 60 + 30]) {
    const tt = { day, minute };
    sync(a, world, tt);
    const g = { ...game, account: a };
    const m = specialMoment(g, tt);
    if (!m) continue;
    const variants = sceneVariants(a);
    const cond = conditionsFor(a, world, tt);
    const rule = pickScene(cond, undefined, variants, m);
    if (!rule?.moment) continue;
    const tail = cond.place === 'home' ? (variants.home === 'tworoom' ? 'Two' : '') : variants.commute === 'car' ? 'Car' : '';
    const scene = tail && PXScenes[`${rule.scene}${tail}`] ? `${rule.scene}${tail}` : rule.scene;
    markMoment(game, m, day, { scene, opt: specialPhone(g, tt, m) });
    return;
  }
}

/**
 * 화면 확인용 -conflict(-here면 이 기기를 고른 채): 기록 고르기 창. 다른 기기의 기록은 이 계좌가 일주일 더 해서
 * 현금 280만 원을 더 가진 판, 서버가 받은 때는 하루 전
 */
function devConflict(game: Game, t: GameTime): CloudConflict {
  const s = JSON.parse(saveData(game)) as { account: { cash: number }; lastSeen?: { at: GameTime } };
  s.account.cash += 2_800_000;
  s.lastSeen = { at: { day: t.day + 7, minute: 20 * 60 + 35 } };
  return { theirs: { data: JSON.stringify(s), rev: 2, savedAt: Date.now() - 86_400_000 }, newer: true };
}

/**
 * 화면 확인용 친구 창 (Friends.tsx): -fr(목록) -fr-add(-code·-wrong·-sent) -fr-me(-off 공개 끔) -fr-eb(은빈 보유) -fr-eb-chat(메시지)
 * -fr-gw-chat(메시지 없음) -fr-yj(보유 종목 없음) -fr-jh(비공개) -fr-gw-menu·-fr-gw-unfriend·-fr-gw-block(차림표·확인 창), -fr-fresh(친구 없음)
 * -fr-nobody(가입 전 소개), -added(방금 추가한 "새"), -signup·-recovery·-passkey·-login·-reset(그 계정 창), -lottery(남은 장으로 복권)
 */
function devFriend(): FriendStart | null {
  const step = (['signup', 'recovery', 'passkey', 'login', 'reset'] as const).find((k) => devFlags.includes(k));
  if (step) return { tab: 'list', account: step };
  if (devFlags.includes('lottery')) return { tab: 'add', lottery: true };
  if (!devFlags.includes('fr')) return null;
  const WHO: Record<string, string> = { eb: 'E8BN4K', gw: 'G4WQ7N', yj: 'Y7JE3D', jh: 'J5HW2P' };
  const who = Object.keys(WHO).find((k) => devFlags.includes(k));
  const fresh = devFlags.includes('added') ? 'Y6GW3K' : undefined;
  if (who) {
    const menu = (['menu', 'unfriend', 'block'] as const).find((k) => devFlags.includes(k));
    return { tab: 'list', detail: { code: WHO[who]!, view: devFlags.includes('chat') || who === 'jh' ? 'chat' : 'hold' }, menu, fresh };
  }
  return { tab: devFlags.includes('add') ? 'add' : devFlags.includes('me') ? 'me' : 'list', fresh };
}

/** 화면 확인용 -tut.<단계>: 첫날 따라 하기의 그 단계 말풍선을 띄운 채 (예: #0805-open-discover-tut.pick-still). -tut만이면 화면 상태대로 */
const devTut = devFlags.find((f) => /^tut\.\w+$/.test(f))?.slice(4) as StepId | undefined;

/** 시계 첫 줄의 장소는 4자까지 (아이콘이 셋이라 시계가 좁다, 시안 friends.src.html #hud-long). 장면표에 짧은 이름(label)이 없을 때 */
const SHORT_PLACE: Record<string, string> = { '출근길 지하철': '출근길', '퇴근길 지하철': '퇴근길', '불 꺼진 방': '방' };
export const shortPlace = (p: string): string => SHORT_PLACE[p] ?? ([...p].length > 4 ? [...p].slice(0, 4).join('') : p);

function Play({ game, firstMorning }: { game: Game; firstMorning: boolean }) {
  const [t, setT] = useState<GameTime>(() => tick(game));
  const [anim, setAnim] = useState<SleepAnim | null>(() => initialAnim(game, firstMorning));
  // 화면 확인용(-seen, -dex): 지난 8거래일의 소식을 본 것으로 도감 칸을 연다 (-empty면 0개)
  useState(() => (devFlags.includes('seen') || devFlags.includes('dex')) && !devFlags.includes('empty') && seedDex(game, t));
  useState(() => devFlags.includes('shot') && devShot(game));
  // 친구·계정·보상(social.ts)이 바뀌면 다시 그린다
  const socialVer = useSocial();
  // 적어 둔 초대 코드가 있고 계정이 있으면(가입·로그인 직후 포함) 그 사람과 서로 친구 (invite.ts)
  useEffect(() => {
    if (pendingInvite() && social.me()) void followInvite(social);
  }, [socialVer]);
  // 돌아왔을 때: 마지막으로 본 때에서 한 시간 넘게 지났으면 그사이 일을 요약해 보여 준다
  // 지표: 게임을 연 것 (다음 날·7일 재방문). 오래 열어 둔 채 다시 보면 한 번 더
  useEffect(() => {
    const opened = () => track('open', { gameDate: world.calendar.dateOf(now(game).day), playDays: now(game).day - game.account.startDay });
    opened();
    let hiddenAt = 0;
    const vis = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 60 * 60_000) opened();
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [game]);
  const [away, setAway] = useState<Away | null>(() =>
    game.lastSeen && isAway(game.lastSeen.at, t) ? { from: game.lastSeen.at, fromTotal: game.lastSeen.total } : null,
  );
  /** 잠자는 사이 주말·공휴일을 건너뛰면 아침에 주마등 */
  const weekendAway = useRef<Away | null>(null);
  const sleepAway = (from: GameTime) => {
    const gap = world.calendar.epochDayOf(from.day + 1) - world.calendar.epochDayOf(from.day);
    weekendAway.current = gap > 1 ? { from, fromTotal: totalNow(game, from), weekend: true } : null;
  };
  // 보고 있는 동안은 "마지막으로 본 때"를 고쳐 두고, 가끔 저장한다
  useEffect(() => {
    if (!away && !anim) touch(game, t);
  }, [t, away, anim, game]);
  /** 친구에게 보이는 내 모습을 올린다 (보이는 값이 그대로면 몇 분에 한 번만, social.ts) */
  const shareMe = () => {
    if (!social.me()) return;
    const at = now(game);
    void social.postSnapshot(mySnapshot(game, at), at);
  };
  useEffect(() => {
    const keep = () => save(game);
    const id = setInterval(keep, 15_000);
    // 친구에게 보이는 내 모습을 가끔 올린다 (친구 목록·메시지는 social이 따로 받는다)
    const share = () => shareMe();
    share();
    const sid = setInterval(share, 60_000);
    window.addEventListener('pagehide', keep);
    return () => {
      clearInterval(id);
      clearInterval(sid);
      window.removeEventListener('pagehide', keep);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
  // 매매·결산·선물·복권으로 장부가 바뀌면, 가입·로그인하면 바로 올린다
  const ledgerKey = `${game.account.ledger.length}:${game.account.days.length}:${social.me()?.code ?? ''}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => shareMe(), [ledgerKey]);
  // 이어 하기 (서버가 있고 가입했을 때, cloud.ts): 열 때·로그인했을 때·다시 보일 때 서버의 판과 맞추고, 몇 분마다·숨길 때 올린다.
  // 두 기기에서 따로 고른 것이 있으면 어느 기록으로 갈지 고르는 창
  const [cloud, setCloud] = useState<CloudConflict | null>(() => (devFlags.includes('conflict') ? devConflict(game, t) : null));
  useEffect(() => {
    const got = (p: Promise<CloudConflict | null>) => void p.then((c) => c && setCloud(c));
    const push = () => {
      save(game);
      got(cloudPush());
    };
    got(cloudCheck());
    const off = onSession(() => got(cloudCheck()));
    const id = setInterval(push, 3 * 60_000);
    const vis = () => (document.hidden ? push() : got(cloudCheck()));
    document.addEventListener('visibilitychange', vis);
    return () => {
      off();
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [game]);
  const [, redraw] = useState(0);
  // 폰 안에서 새 처음 안내가 생기면(신용을 처음 고름 등) 다음 시계 틱을 기다리지 않고 다시 그린다
  useEffect(() => {
    const f = () => redraw((n) => n + 1);
    window.addEventListener(GUIDE_FIRED, f);
    return () => window.removeEventListener(GUIDE_FIRED, f);
  }, []);
  // 수첩: 열린 칸 (닫혀 있으면 null). 폰·설정과 동시에 열리지 않는다.
  // 화면 확인용 -note-home·-note-diary·-note-dex, -dex(도감 칸)
  const [note, setNote] = useState<NoteTab | null>(() =>
    devFlags.includes('dex') ? 'dex' : devFlags.includes('note') ? (NOTE_TABS.find((k) => devFlags.includes(k)) ?? 'home') : null,
  );
  const [noteIn, setNoteIn] = useState(false);
  // 수첩 ↔ 설정을 아이콘으로 바로 바꿨다: 덮개는 이미 덮여 있어 다시 어두워지지 않고 창만 들어온다
  const [swapIn, setSwapIn] = useState(false);
  const noteCloser = useRef<(() => void) | null>(null);
  const setCloser = useRef<(() => void) | null>(null);
  const openNote = (swap = false) => {
    setNoteIn(!devFlags.includes('still'));
    setSwapIn(swap);
    setNote(openingTab(game));
  };
  // 설정: 열린 탭 (닫혀 있으면 null). 화면 확인용 -set-game·-set-sound·-set-record·-set-test(-tools도), -dream(기록 탭의 꿈이었다 확인)·-logout(로그아웃 확인)
  const [settings, setSettings] = useState<SetTab | null>(() =>
    devFlags.includes('dream') || devFlags.includes('logout')
      ? 'record'
      : devFlags.includes('tools') && SET_TABS.includes('test')
        ? 'test'
        : devFlags.includes('set')
          ? (SET_TABS.find((k) => devFlags.includes(k)) ?? lastSetTab())
          : null,
  );
  const [setIn, setSetIn] = useState(false);
  const openSettings = (tab?: SetTab, swap = false) => {
    setSetIn(!devFlags.includes('still'));
    setSwapIn(swap);
    setSettings(tab ?? lastSetTab());
  };
  // 친구 창 (사용자 결정 2026-11-16): 열 때의 모습 (닫혀 있으면 null). 수첩·설정·폰과 동시에 열리지 않는다. 화면 확인용은 devFriend
  const [fw, setFw] = useState<FriendStart | null>(devFriend);
  const [fwIn, setFwIn] = useState(false);
  const fwCloser = useRef<(() => void) | null>(null);
  const openFriends = (start: FriendStart = { tab: 'list' }, swap = false) => {
    setFwIn(!devFlags.includes('still'));
    setSwapIn(swap);
    setFw(start);
  };
  // 폰을 열어 둔 채로 나갔으면 다음에도 열린 채로 시작한다 (폰 모드 버튼 대신, 사용자 결정 2026-11-14)
  const [open, setOpenState] = useState(() => !note && !settings && !fw && (devFlags.includes('open') || (!devMode && loadOpen())));
  const setOpen = (v: boolean) => {
    setOpenState(v);
    if (v) {
      setNote(null);
      setSettings(null);
      setFw(null);
    }
    if (!devMode) saveOpen(v);
  };
  const [tab, setTab] = useState<PhoneTab>(() => (devFlags.includes('news') ? 'news' : devFlags.includes('discover') ? 'discover' : 'mine'));
  const [view, setView] = useState<PhoneView>(() => {
    const n = devFlags.find((f) => /^s\d+$/.test(f));
    return n ? { kind: 'stock', id: STOCKS[Number(n.slice(1))]!.id } : { kind: 'list' };
  });
  const nav = { open, setOpen, tab, setTab, view, setView };
  // 뒤로 가기(브라우저·안드로이드): 종목 화면 → 목록 → 폰 닫기, 수첩·설정 닫기. 게임 페이지를 떠나지 않는다 (backstep.ts)
  useBackStep(open, 1, () => setOpen(false));
  useBackStep(open && view.kind === 'stock' && (tab === 'mine' || tab === 'discover'), 2, () => setView({ kind: 'list' }));
  useBackStep(note != null, 1, () => (noteCloser.current ? noteCloser.current() : setNote(null)));
  useBackStep(settings != null, 1, () => (setCloser.current ? setCloser.current() : setSettings(null)));
  useBackStep(fw != null, 1, () => (fwCloser.current ? fwCloser.current() : setFw(null)));
  // 오른쪽 위 아이콘 둘은 늘 보인다(사용자 결정 2026-11-15). 열린 쪽을 다시 누르면 닫히고(열 때 들어온 길로),
  // 다른 쪽을 누르면 그쪽으로 바로 바뀐다(수첩 ↔ 설정). 폰이 열려 있으면 폰은 내려가고 누른 쪽이 열린다.
  const pressNote = () => {
    if (note) return noteCloser.current?.();
    const swap = settings != null || fw != null;
    if (open) setOpen(false);
    setSettings(null);
    setFw(null);
    openNote(swap);
  };
  const pressSettings = () => {
    if (settings) return setCloser.current?.();
    const swap = note != null || fw != null;
    if (open) setOpen(false);
    setNote(null);
    setFw(null);
    openSettings(undefined, swap);
  };
  /** 친구 아이콘 (수첩과 설정 사이). 알림 한 줄에서 열면 그 대화로 */
  const pressFriends = (start?: FriendStart) => {
    if (fw && !start) return fwCloser.current?.();
    const swap = note != null || settings != null;
    if (open) setOpen(false);
    setNote(null);
    setSettings(null);
    openFriends(start, swap);
  };

  // 소식: 지켜보는 동안 새로 나온 소식은 차례로 모달(폰이 열려 있으면 위쪽 알림 한 줄)로 뜬다
  const [queue, setQueue] = useState<NewsEntry[]>([]);
  // 화면 확인용 -calls: 그날 판단 셋을 고른 계좌 (결산의 오늘의 판단)
  useState(() => devFlags.includes('calls') && devCalls(game));
  const [shown, setShown] = useState<Shown | null>(() => devEvent(game, t));
  // 같은 때 여럿이 뜨면 가장 센 것 하나만 연출하고, 나머지는 연출 없이 차례로 (그 소식들)
  const quietNews = useRef(new Set<string>());
  const [alert, setAlert] = useState<TopAlertItem | null>(null);
  const [card, setCard] = useState<CardShown | null>(null);
  // 친구가 시작해 둘 다 받은 주식 1주 (V3-3). 받은 것은 joinQ에 차례로, 띄운 카드는 join
  const [join, setJoin] = useState<JoinShown | null>(null);
  const joinQ = useRef<(JoinShown & { alerted?: boolean })[]>([]);
  const [fork, setFork] = useState<ForkShown | null>(null);
  const [blink, setBlink] = useState(0);
  const swapAfter = useRef(0);
  const shownVariants = useRef(sceneVariants(game.account));
  const [askNotify, setAskNotify] = useState(() => devFlags.includes('notify'));
  const [settle, setSettle] = useState<DayRecord | null>(null);
  // 결산 카드 미리보기 (V3-1): 결산이나 수첩 일기에서 연다. 닫으면 연 곳이 그대로 남아 있다.
  // 화면 확인용 -card(-share도): 결산 위에 미리보기, -note-diary-card: 일기에서 연 미리보기(맨 위 하루)
  const devCard = devFlags.includes('card') || devFlags.includes('share');
  const [cardPv, setCardPv] = useState<{ rec: DayRecord; from: 'settle' | 'diary' } | null>(() => {
    const last = game.account.days[game.account.days.length - 1];
    return devCard && note === 'diary' && last ? { rec: last, from: 'diary' } : null;
  });
  const devCardShown = useRef(false);
  useEffect(() => {
    if (!devCard || devCardShown.current || !settle) return;
    devCardShown.current = true;
    setCardPv({ rec: settle, from: 'settle' });
  }, [devCard, settle]);
  const alerted = useRef(new Set<string>());
  const [guideLine, setGuideLine] = useState<GuideLine | null>(null);
  // 첫날 따라 하기가 말풍선을 띄우고 있다 (그동안 처음 안내 한 줄은 기다린다)
  const [coaching, setCoaching] = useState(false);
  // 배속 단추: 시계 아래. 폰·수첩·설정·친구 창이 열리거나 잠드는 연출 중에는 숨는다(그 자리를 덮는다)
  const showSpeed = !anim && !open && !note && !settings && !fw;
  // 다음 소식까지 감기 (fastForward.ts): 감는 동안 장면은 누른 때 그대로 두고 옅게 덮고, 위쪽 시계만 빨리 돈다(장소 자리에 ▶▶)
  const [ffShow, setFfShow] = useState<FfShow | null>(null);
  /** 감기가 끝난 때 (옅은 덮개가 걷힌다) */
  const ffOut = useRef(-1e9);
  /** 눌러서 멈춘 때 (그 누름이 ▶▶| 단추였으면 다시 감지 않는다) */
  const ffStopped = useRef(-1e9);
  const canSkip = showSpeed && (!!ffShow || canFastForward(t));
  useEffect(() => {
    checkGuides(game, t, { open, anim: !!anim, speed: showSpeed, ff: canSkip });
  });
  // 폰을 연 횟수
  useEffect(() => {
    if (!open) return;
    game.guide.opens += 1;
    save(game);
  }, [open, game]);
  useEffect(() => {
    if (!guideLine) return;
    const id = setTimeout(() => setGuideLine(null), 7000);
    return () => clearTimeout(id);
  }, [guideLine]);
  const watched = useRef(t);
  useEffect(() => {
    const p = watched.current;
    watched.current = t;
    // 다음 소식까지 감는 중: 멈출 자리가 첫 소식이라 그사이 소식은 없다. 멈출 때 그 분의 소식을 띄운다(ffFinish)
    if (game.ff) return;
    // 창을 닫았다 열었거나 잠든 사이(10분 넘게 건너뜀)의 소식은 뉴스 탭에만 쌓인다
    if (t.day !== p.day || t.minute - p.minute > 10) return;
    const fresh = newsBetween(p, t);
    if (fresh.length) setQueue((q) => [...q, ...fresh]);
    notifyBetween(game, p, t, document.hidden);
  }, [t]);
  // 닫아 둔 동안의 알림 (V3-5, push.ts): 이 기기의 웹 푸시 구독을 맞추고, 시계·보유 종목이 바뀌면 알림 계획을 다시 올린다
  useEffect(() => startPush(game), [game]);
  useEffect(() => pushTick(game), [t, game]);
  // 한 번에 하나씩: 생활 카드 → 새 소식 → 20시 결산. 폰이 열려 있으면 카드와 소식은 위쪽 알림 한 줄로
  useEffect(() => {
    // 신용을 처음 고른 때의 위험 안내는 주문 화면에서 고르자마자 뜬다: 위쪽 알림 한 줄이 떠 있어도, 떠 있던 안내는 밀어내고(다시 기다린다)
    const urgent = !anim && !coaching && !shown && !card && !settle && !fork ? urgentGuide(game, guideLine?.id ?? '') : undefined;
    if (urgent) {
      if (guideLine) requeueGuide(game, guideLine.id);
      seeGuide(game, urgent.id);
      setGuideLine(urgent);
      return;
    }
    if (anim || away || shown || alert || card || settle || fork || askNotify || cardPv || join) return;
    // 갈림길: 고를 때까지 (폰이 열려 있어도 카드로)
    const f = pendingFork(game.account);
    if (f) {
      play('life');
      setFork(f);
      return;
    }
    // 친구가 시작했다: 받은 날 값으로 1주가 바로 계좌에 들어오고(서버에는 받았다고 알린다), 카드로 알린다.
    // 폰이 열려 있으면 위쪽 알림 한 줄(받은 종목은 보유 목록 맨 위에), 알림을 놓치면 폰을 닫을 때 카드로
    for (const j of social.joins()) {
      if (joinQ.current.some((q) => q.j.id === j.id)) continue;
      const price = receiveStock(game.account, world, t, j.stock);
      save(game);
      joinQ.current.push({ j, price, day: t.day, minute: t.minute });
      void social.claimJoin(j.id);
    }
    const jq = joinQ.current[0];
    if (jq && (!open || !jq.alerted)) {
      play('life');
      if (open) {
        jq.alerted = true;
        setAlert({
          tag: '친구',
          friend: true,
          title: joinText(jq.j).alert,
          open: () => {
            joinQ.current = joinQ.current.filter((x) => x !== jq);
            setAlert(null);
            setJoin(jq);
          },
        });
      } else {
        joinQ.current.shift();
        setJoin(jq);
      }
      return;
    }
    // 처음 안내: 다른 것이 떠 있지 않을 때 한 줄씩 (수첩·설정·따라 하기 말풍선을 보는 동안은 기다린다)
    if (!guideLine && !note && !settings && !fw && !coaching && !ffShow) {
      const gl = nextGuide(game);
      if (gl) {
        seeGuide(game, gl.id);
        setGuideLine(gl);
        return;
      }
    }
    // 신용 반대매매가 된 날: 폰이 닫혀 있어도 개미증권 알림 한 줄(credit.ts). 누르면 내 주식
    const mc = unseenMarginCall(game, t);
    if (mc) {
      markSeen(game, mc.key);
      play('official');
      setAlert({
        tag: '신용',
        title: mc.text,
        open: () => {
          setAlert(null);
          setTab('mine');
          setView({ kind: 'list' });
          setOpen(true);
        },
      });
      return;
    }
    const c = nextCard(game, t);
    if (c && (!open || !alerted.current.has(c.key))) {
      const openCard = () => {
        markSeen(game, `card:${c.key}`);
        setAlert(null);
        setCard(c);
        fireGuide(game, 'first-life');
      };
      play('life');
      if (open) {
        alerted.current.add(c.key); // 알림을 놓치면 폰을 닫을 때 모달로 뜬다
        setAlert({ tag: '생활', life: true, title: cardText(c, (id) => stockOf(id).name).title, open: openCard });
      } else openCard();
      return;
    }
    // 새 소식: 크기와 상관없이, 폰을 보고 있어도 속보로 화면을 가로챈다 (사용자 결정 2026-11-17)
    if (queue.length) {
      let e = queue[0]!;
      let level: Level | 0 = 0;
      if (!quietNews.current.has(e.item.id)) {
        e = queue[strongest(queue, game.account, t)]!;
        for (const x of queue) if (x !== e) quietNews.current.add(x.item.id);
        level = claimLevel(levelOf(e, game.account, t), t.day);
      }
      quietNews.current.delete(e.item.id);
      setQueue(queue.filter((x) => x !== e));
      play(entranceOf(e) === 'official' ? 'official' : 'rumor');
      if (e.item.tag === '소문') fireGuide(game, 'first-rumor');
      if (e.item.tag === '공식 발표') fireGuide(game, 'first-official');
      markSeen(game, e.item.id);
      recordDex(game, e);
      setShown({ entry: e, level });
      return;
    }
    const rec = unseenSettle(game, t);
    if (rec && t.minute >= TIME.afterClose) {
      play('settle');
      setSettle(rec);
    }
  });
  // 새 메시지 (사용자 결정 2026-11-16): 친구 아이콘의 빨간 점과, 게임을 켜 둔 동안 위쪽 알림 한 줄 "은빈: 나 또 물렸어"(폰 푸시는 없다).
  // 게임을 연 뒤에 온 것만. 친구 창이 열려 있으면 목록의 점으로 충분해서 띄우지 않는다. 누르면 그 친구와의 대화로
  const msgSeen = useRef(new Set<string>());
  const openedAt = useRef(Date.now());
  useEffect(() => {
    if (!social.me()) return;
    for (const f of social.friends()) {
      const l = f.last;
      if (!l || msgSeen.current.has(l.id)) continue;
      msgSeen.current.add(l.id);
      if (l.at < openedAt.current - 60_000 || anim || fw) continue;
      play('life');
      setAlert({
        tag: '친구',
        friend: true,
        app: '메시지',
        title: `${f.name}: ${l.text}`,
        open: () => {
          setAlert(null);
          pressFriends({ tab: 'list', detail: { code: f.code, view: 'chat' } });
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socialVer]);
  // 화면 확인용 -msg: 1.5초 뒤 은빈에게서 새 메시지 하나 (가짜 자료)
  useEffect(() => {
    if (!devFlags.includes('msg')) return;
    const id = setTimeout(() => devIncoming('나 또 물렸어'), 1500);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!alert || devFlags.includes('alert')) return;
    const id = setTimeout(() => setAlert(null), 6000);
    return () => clearTimeout(id);
  }, [alert]);
  /** 지난 소식을 다시 본다 (뉴스 탭, 종목 화면, 알림에서) */
  const openNews = (e: NewsEntry) => {
    recordDex(game, e);
    markSeen(game, e.item.id);
    setAlert(null);
    setShown({ entry: e, level: 0 });
  };

  // 시계: 현실 1초마다 지금 게임 시각으로
  useEffect(() => {
    const id = setInterval(() => setT(tick(game)), 1000);
    return () => clearInterval(id);
  }, [game]);

  // 02:00 강제 취침: 보고 있는 중에 날이 넘어가면 기지개 없이 바로 어두워진다
  const prev = useRef(t);
  useEffect(() => {
    const p = prev.current;
    prev.current = t;
    if (t.day > p.day && !anim && p.minute >= TIME.afterClose) {
      sleepAway(p);
      sleptFirstDay(p.day);
      setAnim({ t0: performance.now(), u0: 1.6, fromMinute: p.minute, fromDate: world.calendar.dateOf(p.day), toDate: world.calendar.dateOf(t.day) });
    }
  }, [t, anim]);

  // 잠드는 연출이 시작되면 수첩·설정(과 그 위의 카드 미리보기)은 닫힌다
  useEffect(() => {
    if (anim) {
      setNote(null);
      setSettings(null);
      setFw(null);
      setCardPv(null);
    }
  }, [anim]);

  // 연출이 끝나면 걷는다
  useEffect(() => {
    if (!anim || anim.freeze != null) return;
    const left = ((anim.end ?? SLEEP_END) - anim.u0) * 1000 - (performance.now() - anim.t0);
    const id = setTimeout(() => {
      setAnim(null);
      if (weekendAway.current) setAway(weekendAway.current);
      weekendAway.current = null;
    }, Math.max(0, left));
    return () => clearTimeout(id);
  }, [anim]);

  // 연출의 소리: 어두워질 때 잠드는 소리, 새벽빛에 올라가는 소리, 덮개가 걷히면 알람
  useEffect(() => {
    if (!anim || anim.freeze != null || anim.work) return;
    const u = anim.u0 + (performance.now() - anim.t0) / 1000;
    const timers: number[] = [];
    let stopAlarm = () => {};
    const at = (sec: number, f: () => void) => {
      if (sec >= u - 0.05) timers.push(window.setTimeout(f, Math.max(0, (sec - u) * 1000)));
    };
    at(1.6, () => play('sleep'));
    at(5.4, () => play('dawn'));
    at(7, () => (stopAlarm = playFor('alarm', (anim.end ?? SLEEP_END) - 7)));
    return () => {
      timers.forEach(clearTimeout);
      stopAlarm();
    };
  }, [anim]);

  const cond = conditionsFor(game.account, world, t);
  const moment = specialMoment(game, t);
  // 갈림길로 바뀐 판. "이사한다"를 고른 순간에는 화면이 어두워진 뒤(0.43초)에 바꾼다
  const variants = performance.now() < swapAfter.current ? shownVariants.current : sceneVariants(game.account);
  shownVariants.current = variants;
  const rule = pickScene(cond, undefined, variants, moment);
  // 특별 장면이 실제로 나오면 그날부터 쉬는 날을 센다
  // 그날 처음 나온 특별 장면의 그림과 폰 값은 결산 카드의 사진으로 남겨 둔다
  // 다음 소식까지 감는 동안 지나간 특별 장면은 보지 않았으니 남기지 않는다
  useEffect(() => {
    if (moment && rule?.moment && !ffShow) markMoment(game, moment, t.day, { scene: live.current.sceneName, opt: live.current.opt });
  }, [moment, rule, game, t.day, ffShow]);
  /**
   * 갈림길로 바뀐 판의 그림 (디자이너 약속, 그림이 있을 때만. 없으면 지금 장면 그대로):
   * 투룸으로 이사했으면 집 장면은 이름 뒤에 Two, 차를 샀으면 출퇴근 장면은 이름 뒤에 Car를 붙인 판
   */
  const variantScene = (n: string, at: string) => {
    const tail = at === 'home' ? (variants.home === 'tworoom' ? 'Two' : '') : at === 'commute' || at === 'commuteHome' ? (variants.commute === 'car' ? 'Car' : '') : '';
    return tail && PXScenes[`${n}${tail}`] ? `${n}${tail}` : n;
  };
  const homeScene = (n: string) => variantScene(n, 'home');
  const sceneName = variantScene(rule?.scene ?? 'homeNight', cond.place);
  const place = rule?.label ?? cond.placeName;
  const canSleep = !anim && !open && !note && !settings && !fw && !settle && cond.place === 'home' && t.minute >= TIME.afterClose && settleSeen(game, t);
  // 출근하기: 아침 07:00~08:00, 누르면 08:00(장이 열리는 때)으로 (사용자 결정 2026-11-16. 누르지 않으면 시간이 그대로 흐른다)
  const canWork = !anim && !away && !open && !note && !settings && !fw && canGoToWork(t);

  // 배경음: 시간대마다 곡(잠드는 연출 중에는 조용히, 돌아옴 요약은 밤의 집). 모달이 떠 있으면 절반, 특별 장면이 처음 나오면 한 소절
  const special = !anim && moment && rule?.moment ? moment : undefined;
  setMusic({
    // 출근하기 연출 동안은 아침 곡 그대로, 끝나면 회사 곡으로 넘어간다
    // 다음 소식까지 감는 동안은 누른 때의 곡 그대로 (시간대마다 곡이 빠르게 바뀌지 않게)
    song: anim ? (anim.work ? songAt(anim.fromMinute) : null) : away ? 'home' : songAt(ffShow ? ffShow.from : t.minute),
    duck: !!(shown || card || settle || fork || join),
    ctx: {
      day: t.day,
      minute: t.minute,
      car: sceneName.endsWith('Car'),
      rain: cond.weather === 'rain',
      snow: cond.weather === 'snow',
      bad: sceneName.endsWith('Bad') || moment === 'bigLoss' || moment === 'marginCall',
    },
    stinger: special ? { id: special, key: `${special}:${t.day}` } : undefined,
  });

  // 그릴 때마다 읽는 값 (12장/초로 그리므로 React 상태 대신 ref로)
  const live = useRef({ sceneName, opt: undefined as unknown, clock: '', place: '', anim, homeScene, ff: ffShow });
  live.current = {
    sceneName,
    opt:
      // 폰을 든 1인칭 컷: 화장실 칸·책상 밑·출근길 손잡이·편의점 계산대 (그림이 o.name·price·change·up·logo를 읽는다)
      moment && rule?.moment
        ? specialPhone(game, t, moment)
        : sceneName.endsWith('Car')
          ? stallPhone(game, t, CAR_NAME) // 차 안 거치대의 폰도 같은 값(docs/pixel/scene-drive.js가 name·price·change를 읽는다)
          : sceneName === 'officeStall' || sceneName === 'deskSneak' || sceneName.startsWith('subwayGrip') || sceneName.startsWith('storeCounter')
            ? stallPhone(game, t)
            : sceneName.startsWith('wakeMorning')
              ? { alarm: false, clock: formatMinute(t.minute) }
              : /^(day|morning|dusk)Office/.test(sceneName)
                ? officeMonth(cond.date)
                : undefined,
    homeScene,
    clock: formatMinute(t.minute),
    place: `${dateLabel(cond.date)} · ${place}`,
    anim,
    ff: ffShow,
  };

  const clockRef = useRef<HTMLSpanElement>(null);
  const placeRef = useRef<HTMLSpanElement>(null);
  const dateRef = useRef<HTMLSpanElement>(null);
  const ffRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const zRef = useRef<HTMLDivElement>(null);
  const cut = useRef({ name: '', at: -1e9 });

  const frame = (ms: number): Frame => {
    const L = live.current;
    const a = L.anim;
    let name = L.sceneName;
    let opt = L.opt;
    let clock = L.clock;
    let placeText = L.place;
    let ff = false;
    let zn = 0;
    if (L.ff && !a) {
      // 다음 소식까지 감기: 누른 때의 장면 그대로, 시계만 지금 감긴 자리
      name = L.ff.scene;
      opt = L.ff.opt;
      placeText = L.ff.place;
      clock = formatMinute(now(game).minute);
      cut.current = { name, at: -1e9 };
    } else if (a?.work) {
      // 출근하기: 누른 장면 → (어두워짐) → 출근길, 시계가 08:00까지 빨리 감김 → (어두워짐) → 08:00 장면
      const u = a.freeze ?? a.u0 + (ms - a.t0) / 1000;
      const w = a.work;
      if (u < 0.6) {
        name = w.from;
        opt = w.opt;
        placeText = w.place;
        clock = formatMinute(a.fromMinute);
      } else if (u < 3.0) {
        name = w.commute;
        opt = w.commuteOpt;
        placeText = `${dateLabel(a.fromDate)} · 출근길`;
        const f = u < 0.9 ? 0 : u > 2.6 ? 1 : (u - 0.9) / 1.7;
        clock = formatMinute(a.fromMinute + Math.round(f * (TIME.preOpen - a.fromMinute)));
        ff = u >= 0.9 && u <= 2.8;
      }
      cut.current = { name, at: -1e9 };
    } else if (a) {
      const u = a.freeze ?? a.u0 + (ms - a.t0) / 1000;
      const morning = u >= 5.4;
      name = L.homeScene(morning ? 'wakeMorning' : 'homeNight');
      const k = u < 0.4 ? u / 0.4 : u < 1.2 ? 1 : u < 1.6 ? (1.6 - u) / 0.4 : 0; // 자기 전 기지개
      opt = morning ? { alarm: u < (a.end ?? SLEEP_END), clock: '07:00' } : { stretch: k };
      // 위쪽 시계: 잠든 시각에서 다음 날 07:00까지 빨리 감긴다
      const wake = 24 * 60 + TIME.wakeMinute;
      const f = u < 2.4 ? 0 : u > 6.2 ? 1 : (u - 2.4) / 3.8;
      const m = Math.min(wake, a.fromMinute + Math.round((f * (wake - a.fromMinute)) / 10) * 10);
      if (u < 7) {
        clock = formatMinute(m);
        placeText = `${dateLabel(m < 24 * 60 ? a.fromDate : a.toDate)} · 집`;
      }
      ff = u >= 2.4 && u <= 6.2;
      zn = u >= 2.4 && u < 5.6 ? 1 + (Math.floor((u - 2.4) / 0.42) % 3) : 0;
      cut.current = { name, at: -1e9 };
    } else {
      // 장면이 바뀌는 순간: 화면이 잠깐 어두워졌다가 밝아진다 (막은 overlay가 부드럽게)
      if (cut.current.name !== name) cut.current = { name, at: cut.current.name ? ms : -1e9 };
    }
    clockRef.current!.textContent = clock;
    // "12월 31일 목 · 퇴근길" → 첫 줄 시각 옆에 장소(4자까지), 둘째 줄에 날짜·요일 (아이콘 셋과 겹치지 않게, 시안 friends.src.html)
    const dot = placeText.indexOf(' · ');
    placeRef.current!.textContent = L.ff && !a ? '▶▶' : dot < 0 ? '' : shortPlace(placeText.slice(dot + 3));
    placeRef.current!.classList.toggle('ffing', !!L.ff && !a);
    dateRef.current!.textContent = dot < 0 ? placeText : placeText.slice(0, dot);
    ffRef.current!.hidden = !ff;
    Array.from(zRef.current!.children).forEach((z, i) => z.classList.toggle('on', i < zn));
    return { name, opt };
  };

  // 그림 위에 덮는 막: 화면 갱신마다 부드럽게 (장면 그림은 위 frame이 1초에 12장)
  const overlay = (ms: number) => {
    const a = live.current.anim;
    const night = nightRef.current!;
    if (a?.work) {
      night.style.background = DAWN[0]!;
      night.style.opacity = String(workCover(a.freeze ?? a.u0 + (ms - a.t0) / 1000));
    } else if (a) {
      const u = a.freeze ?? a.u0 + (ms - a.t0) / 1000;
      // 덮개: 까매졌다가 새벽빛(보라 → 분홍 → 노랑)을 거쳐 걷힌다
      if (u < 1.6) night.style.opacity = '0';
      else if (u < 2.4) {
        night.style.background = DAWN[0]!;
        night.style.opacity = String((u - 1.6) / 0.8);
      } else if (u < 5.4) {
        night.style.background = DAWN[0]!;
        night.style.opacity = '1';
      } else if (u < 7) {
        // 새벽빛 여덟 색 사이를 이어서 (마지막은 걷힘)
        const p = ((u - 5.4) / 1.6) * DAWN.length;
        const i = Math.min(DAWN.length - 1, Math.floor(p));
        const f = p - i;
        const j = Math.min(DAWN.length - 1, i + 1);
        night.style.background = mixColor(DAWN[i]!, DAWN[j]!, f);
        night.style.opacity = String(DAWN_OPACITY[i]! + ((i + 1 < DAWN.length ? DAWN_OPACITY[i + 1]! : 0) - DAWN_OPACITY[i]!) * f);
      } else night.style.opacity = '0';
    } else if (live.current.ff || ms - ffOut.current < FF_VEIL_OUT) {
      // 다음 소식까지 감기: 옅은 덮개가 0.25초에 덮이고, 멈추면 0.35초에 걷힌다
      const f = live.current.ff;
      night.style.background = DAWN[0]!;
      night.style.opacity = String(FF_VEIL * (f ? ease((ms - f.t0) / 250) : 1 - ease((ms - ffOut.current) / FF_VEIL_OUT)));
    } else night.style.opacity = '0';
    // 장면이 바뀌는 순간의 어두운 막: 0.42초에 걸쳐 걷힌다
    const c = (ms - cut.current.at) / 420;
    coverRef.current!.style.opacity = String(c < 1 ? (1 - c) * (cut.current.name.startsWith('wakeMorning') ? 1 : 0.85) : 0);
  };

  /** 첫날 따라 하기: 결산을 본 뒤 잠들면(잠자기·02:00) 끝. 다음 날 아침에 아이콘 안내 */
  function sleptFirstDay(day: number) {
    if (firstDayOn(game) && game.guide.firstDay!.done.includes('settle')) {
      track('firstday-done');
      endFirstDay(game, day);
    }
  }

  /** 장면 속 손에 든 폰을 누르면 개미증권이 열린다 (기획서 7장) */
  const tapScene = (x: number, y: number) => {
    if (anim || open || note || settings || fw) return;
    if (phoneAt(live.current.sceneName, x, y)) setOpen(true);
  };

  const sleepNow = () => {
    track('sleep');
    const from = goToSleep(game);
    sleepAway(from);
    sleptFirstDay(from.day);
    setAnim({ t0: performance.now(), u0: 0, fromMinute: from.minute, fromDate: world.calendar.dateOf(from.day), toDate: world.calendar.dateOf(from.day + 1) });
    prev.current = now(game);
    setT(prev.current);
  };

  /** 출근하기: 08:00으로 넘어가며 출근길을 스쳐 간다. 기기 설정이 움직임 줄이기면 연출 없이 바로 */
  const goWork = (freeze?: number) => {
    const L = live.current;
    const from = goToWork(game);
    if (now(game).minute === from.minute) return; // 이미 08:00이 넘었다
    track('work');
    // 지나가는 출근길: 그날 07:35의 출근길 장면(차를 샀으면 차 안 판)
    const at = { day: from.day, minute: 7 * 60 + 35 };
    const r = pickScene(conditionsFor(game.account, world, at), undefined, sceneVariants(game.account));
    const commute = variantScene(r?.scene ?? 'morningSubway', 'commute');
    const date = world.calendar.dateOf(from.day);
    // 건너뛴 사이의 소식은 창으로 쏟아지지 않고 뉴스 탭에 쌓인다 (잠자기와 같게)
    watched.current = now(game);
    prev.current = now(game);
    setT(prev.current);
    if (reducedMotion() && freeze == null) return;
    setAnim({
      t0: performance.now(),
      u0: 0,
      end: WORK_END,
      freeze,
      fromMinute: from.minute,
      fromDate: date,
      toDate: date,
      work: { from: L.sceneName, opt: L.opt, place: L.place, commute, commuteOpt: commute.endsWith('Car') ? stallPhone(game, at, CAR_NAME) : undefined },
    });
  };
  /** 감기를 끝낸다 (다 감았거나 stopped: 눌러서 멈춤). 그 분에 온 소식·카드·결산은 평소처럼 창으로 */
  const ffFinish = (stopped: boolean) => {
    const at = endFastForward(game);
    setFfShow(null);
    if (!at) return;
    if (stopped) ffStopped.current = performance.now();
    ffOut.current = performance.now();
    // 감는 동안은 소식을 모으지 않았다(그사이에는 없다). 멈춘 그 분의 소식이 창으로 뜨게
    watched.current = { day: at.day, minute: at.minute - 1 };
    setT(tick(game));
  };
  /** ▶▶| 다음 소식까지 감기. 감는 중에 누르면 멈춘다. 기기 설정이 움직임 줄이기면 연출 없이 바로 그 시각으로 */
  const ffGo = (freeze?: number) => {
    if (game.ff) return ffFinish(true);
    if (performance.now() - ffStopped.current < 400) return; // 방금 이 단추를 눌러 멈췄다
    const from = tick(game);
    const stop = nextStop(game, from);
    if (!stop) return;
    const minutes = stop.at.minute - from.minute;
    track('ff', { why: stop.why, minutes });
    const quick = reducedMotion() && freeze == null;
    startFastForward(game, stop.at, quick ? 0 : ffDuration(minutes), freeze);
    if (quick) return ffFinish(false);
    const L = live.current;
    setFfShow({ scene: L.sceneName, opt: L.opt, place: L.place, from: from.minute, t0: performance.now() });
  };
  // 감는 동안: 0.2초마다 시계를 맞추고(정산·아래 띠), 끝까지 오면 멈춘다. 폰을 열거나 화면 어디든 누르면 그 자리에서 멈춘다
  useEffect(() => {
    if (!ffShow) return;
    const id = setInterval(() => (fastForwardDone(game) ? ffFinish(false) : setT(tick(game))), 200);
    const stop = () => ffFinish(true);
    window.addEventListener('pointerdown', stop, true);
    return () => {
      clearInterval(id);
      window.removeEventListener('pointerdown', stop, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ffShow]);
  // 그사이 새로 다른 것이 뜨면(친구 메시지·선물, 폰을 엶 등) 거기서 멈춘다. 누를 때 이미 떠 있던 위쪽 알림 한 줄 같은 것은 빼고
  const ffBlocks = [anim, away, shown, alert, card, settle, fork, askNotify, cardPv, join, cloud, open, note, settings, fw].map(Boolean);
  const ffBase = useRef<boolean[]>([]);
  useEffect(() => {
    if (!ffShow) {
      ffBase.current = ffBlocks;
      return;
    }
    // 화면 확인용(-ff50: 멈춘 채)은 가짜 친구 메시지가 열자마자 와도 그대로
    if (ffBlocks.some((v, i) => v && !ffBase.current[i]) && game.ff?.freeze == null) ffFinish(true);
    // 떠 있던 것이 사라지면 그다음에 다시 뜨는 것은 멈춘다
    else ffBase.current = ffBase.current.map((v, i) => v && ffBlocks[i]!);
  });
  // 화면 확인용 -ff: 열자마자 ▶▶|를 누른다. -ff50이면 그 감기의 50% 자리에서 멈춘 채 (예: #1010-ff50-still)
  useEffect(() => {
    const f = devFlags.find((x) => /^ff\d*$/.test(x));
    if (f) ffGo(f.length > 2 ? Number(f.slice(2)) / 100 : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 화면 확인용 -work15: 출근하기를 누르고 1.5초 지점에서 멈춘 연출 (예: #0710-work15-still)
  useEffect(() => {
    const f = devFlags.find((x) => /^work\d+$/.test(x));
    if (f) goWork(Number(f.slice(4)) / 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <SceneCanvas frame={frame} overlay={overlay} label={`${place} 장면`} onTap={tapScene} />
      <div className="cover" ref={coverRef} />
      <div className="night" ref={nightRef} />
      <div className="zbox" ref={zRef} aria-hidden="true">
        <span className="t11">z</span>
        <span className="t14">Z</span>
        <span className="t14">Z</span>
      </div>
      <div className="hud">
        <div className="hud-left">
          <div className="clock px6">
            <span className="crow">
              <span className="t14" ref={clockRef} />
              <span className="t9 sub" ref={placeRef} />
            </span>
            <span className="t9 sub" ref={dateRef} />
          </div>
          {showSpeed && (
            <SpeedSeg
              game={game}
              skip={canSkip ? { on: !!ffShow, onPress: () => ffGo() } : null}
              onChange={() => {
                setT(tick(game));
                redraw((n) => n + 1);
              }}
            />
          )}
        </div>
        <div className="ff px6 t11" ref={ffRef} hidden aria-hidden="true">
          ▶▶
        </div>
        {/* 오른쪽 위에는 아이콘 둘만 (배속·소리·테스트는 설정 안). 늘 보이고 열린 쪽은 눌린 모양. 잠드는 연출 중에만 숨는다.
            테스트 딱지는 폰·수첩·설정이 열리면 숨는다(창과 시트 머리에 겹친다) */}
        {!anim && (
          <div className="hud-right">
            <div className="row2">
              <NoteButton game={game} pressed={note != null} onPress={pressNote} />
              <FriendButton pressed={fw != null} onPress={() => pressFriends()} />
              <SettingsButton pressed={settings != null} onPress={pressSettings} />
            </div>
            {!open && !note && !settings && !fw && <FastChip game={game} onOpen={() => openSettings('test')} />}
          </div>
        )}
      </div>
      {canSleep && (
        <button type="button" className="sleep px6 t11b" onClick={sleepNow}>
          잠자기
        </button>
      )}
      {canWork && (
        <button type="button" className="sleep work px6 t11b" onClick={() => goWork()}>
          출근하기
        </button>
      )}
      {away && !anim && (
        <BackView
          game={game}
          t={t}
          away={away}
          onDone={() => {
            setAway(null);
            fireGuide(game, 'first-back');
            touch(game, t);
            save(game);
          }}
        />
      )}
      {!anim && open && <div className="shade" onClick={() => setOpen(false)} />}
      <div className="phone-area">
        {alert && <TopAlert item={alert} />}
        {guideLine && <GuideNote key={guideLine.id} line={guideLine} open={open && !anim} onClose={() => setGuideLine(null)} />}
        {!anim && <Phone game={game} t={t} nav={nav} onNews={openNews} />}
      </div>
      {!anim && note && (
        <Notebook
          game={game}
          t={t}
          tab={note}
          enter={noteIn}
          swap={swapIn}
          closer={noteCloser}
          onTab={setNote}
          onCard={(rec) => setCardPv({ rec, from: 'diary' })}
          onClose={() => setNote(null)}
        />
      )}
      {!anim && settings && (
        <Settings
          game={game}
          t={t}
          tab={settings}
          enter={setIn}
          swap={swapIn}
          closer={setCloser}
          onTab={setSettings}
          onClose={() => setSettings(null)}
          onChange={() => {
            watched.current = now(game); // 테스트로 넘긴 사이의 소식은 창으로 쏟아지지 않게(뉴스 탭에는 쌓인다)
            prev.current = now(game);
            setT(tick(game));
            redraw((n) => n + 1);
          }}
        />
      )}
      {!anim && fw && <FriendWindow game={game} t={t} start={fw} enter={fwIn} swap={swapIn} closer={fwCloser} onClose={() => setFw(null)} />}
      {askNotify && <NotifyAsk game={game} onClose={() => setAskNotify(false)} />}
      {fork && (
        <ForkCard
          game={game}
          t={t}
          fork={fork}
          onClose={() => setFork(null)}
          onYes={() => {
            swapAfter.current = performance.now() + 430;
            setBlink((n) => n + 1);
            setTimeout(() => redraw((n) => n + 1), 450);
          }}
        />
      )}
      {blink > 0 && <div key={blink} className="blink-dark" />}
      {card && <LifeCardModal game={game} t={t} shown={card} onClose={() => setCard(null)} />}
      {join && (
        <JoinCard
          shown={join}
          t={t}
          onClose={() => setJoin(null)}
          onStock={(id) => {
            setJoin(null);
            setOpen(true);
            setTab('mine');
            setView({ kind: 'stock', id });
          }}
        />
      )}
      {settle && (
        <SettleModal
          game={game}
          t={t}
          rec={settle}
          onCard={() => setCardPv({ rec: settle, from: 'settle' })}
          onClose={() => {
            markSeen(game, `settle:${settle.day}`);
            track('settle');
            // 첫날 따라 하기: 산 뒤 처음 본 결산을 닫았다
            if (firstDayOn(game) && game.account.everBought) passStep(game, 'settle');
            // 처음 결산을 닫은 뒤 한 번 "알림 받을까요?"
            if (!notifyState(game).asked && canNotify()) setAskNotify(true);
            setSettle(null);
          }}
        />
      )}
      {cardPv && <CardPreview game={game} rec={cardPv.rec} from={cardPv.from} onClose={() => setCardPv(null)} />}
      {firstDayOn(game) && (
        <FirstDayCoach
          game={game}
          t={t}
          force={devTut}
          still={devFlags.includes('still')}
          onShow={setCoaching}
          base={{
            blocked: !!(anim || away || shown || card || fork || askNotify || note || settings || fw || join || cloud || cardPv || ffShow),
            canWork,
            canSleep,
            settle: !!settle,
            open,
            tab,
            view: view.kind === 'stock' ? 'stock' : 'list',
          }}
        />
      )}
      {cloud && <CloudChoice conflict={cloud} mine={devMode ? saveData(game) : saveText()} onDone={setCloud} />}
      {shown && (
        <EventModal
          game={game}
          t={t}
          entry={shown.entry}
          level={shown.level}
          onClose={() => setShown(null)}
          onCall={(kind) => {
            // 판단 카드: 고른 것을 남기고, 살래요·팔래요는 그 종목 주문 화면(수량 고르기)으로 바로
            choose(game, shown.entry, kind, t);
            const id = shown.entry.item.stock;
            if (kind === 'watch' || !id) return;
            setShown(null);
            setNote(null);
            setSettings(null);
            setFw(null);
            setOpen(true);
            setTab('mine');
            setView({ kind: 'stock', id, order: kind, n: Date.now() });
          }}
        />
      )}
    </>
  );
}
