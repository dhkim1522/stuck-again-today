// 게임 화면. 로비에서 시작하거나 이어서 하루를 보내고 밤에 잠든다.
// 시안: docs/pixel/flow.src.html(처음 시작, 취침), day.src.html(하루 흐름), settings.src.html(장면 위 아이콘·설정), notebook.src.html(수첩)

import { chapterEdition, chapterTestMode } from '../edition.ts';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EMPLOYMENT_COPY } from '../data/employmentCopy.ts';
import { EMPLOYMENT_RULES } from '../data/employment.ts';
import { currentEmployer, isEmployed } from '../engine/employment.ts';
import { commitEmployment, employmentForGame } from './employmentPlay.ts';
import officeArt from '../assets/redesign/scenes/dayOffice.png';
import eveningLifeIcon from '../assets/evening/life.svg';
import eveningSleepIcon from '../assets/evening/sleep.svg';
import { BREAKING_COMPANY_SUBJECTS } from '../data/breakingSubjects.ts';
import { eventArtFor } from '../data/eventArt.ts';
import { COWORKER_DINNER_ID, COWORKER_DINNER_MINUTE } from '../data/lifeCards.ts';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { STOCKS } from '../data/stocks.ts';
import { TIME } from '../data/time.ts';
import { SIDE_JOBS, type SideJobKind } from '../data/sideJobs.ts';
import { SIDE_JOB_WAGES } from '../data/sideJobWages.ts';
import type { SoundId } from '../data/sounds.ts';
import type { WeekendPlace } from '../data/weekend.ts';
import type { RaceChoice, RaceResult } from '../data/weekendRace.ts';
import { budgetCoversRace, type RecoveryEvening as RecoveryAction } from '../engine/recovery.ts';
import { WEEKDAY_NAMES, weekday } from '../engine/calendar.ts';
import type { GameTime } from '../engine/clock.ts';
import { advance, compareTime, formatMinute } from '../engine/clock.ts';
import { buy, cardText, conditionsFor, isFirstWeekCard, lifeFollowUp, pendingFork, receiveStock, sceneVariants, sync, type CardShown, type DayRecord, type ForkShown } from '../engine/player.ts';
import { seasonOf, type TodayConditions } from '../engine/conditions.ts';
import { isNewStoryMarket } from '../engine/storyConditions.ts';
import { deskScenes, pickScene, pickStreetScene } from '../engine/scenes.ts';
import { EventModal, TopAlert, type TopAlertItem } from './EventModal.tsx';
import { affectsOrder, newsCue, strongest, verdictOf } from './breaking.ts';
import { canOpenChapterBreaking, inChapterBreakingQueue, nextChapterBreakingAt, recordChapterBreaking } from './chapterBreaking.ts';
import { devCalls } from './calls.ts';
import { isAway, totalNow, weekendAwayFor, type Away } from './back.ts';
import { PlaceResult } from './PlaceResult.tsx';
import { lifeChoiceResultPlace, storyChoiceResultPlace, type ResultPlace } from '../data/resultPlaces.ts';
import { placeSceneName } from './placeScenes.ts';
import { skipReadingTime, heldChoice, pauseClock, returnAway, tickPlay, wakeClock, type Woke } from './clockPause.ts';
import { canWatch, heldStocks, moneyDay, startWatching, WATCH_DAYS, watchNewDay, watchResult, watchTarget, type Watching, type WatchWhy } from './watch.ts';
import { track } from './metrics.ts';
import { recordDex, seedDex } from './dex.ts';
import { markMoment, momentPhone, specialMoment, type Moment } from './moments.ts';
import { pendingWorldNotice } from './guide.ts';
import { GuideNote } from './GuideNote.tsx';
import { Opening } from './Opening.tsx';
import { LobbyWardrobe } from './LobbyWardrobe.tsx';
import { FirstDayCoach } from './FirstDayCoach.tsx';
import { endFirstDay, firstDayOn, firstDayRumor, passStep, type StepId } from './firstDay.ts';
import { SpeedSeg } from './SpeedSeg.tsx';
import { ActionButton, Panel, SceneActionButton } from './UiChrome.tsx';
import './hud-controls.css';
import './life-choice.css';
import { canFastForward, ffDuration, nextStop } from './fastForward.ts';
import { LOSS_SUMMARY_MS, type GuideLine } from '../data/guide.ts';
import { loadOpen, loadPhoneTab, saveOpen, savePhoneTab, type PhoneTab } from './phoneMode.ts';
import { BackView } from './BackView.tsx';
import { BlindDateCard } from './BlindDateCard.tsx';
import { blindDateWeekend, chooseBlindDateWeekend, rescheduleBlindDateWeekend } from './blindDate.ts';
import { missedCareerFact } from './careerStory.ts';
import { bundleMissedFacts, bundleWeekendOptions, bundleWeekendRest, chooseBundleWeekend, hasBundleWeekend, romanceRaceNotices } from './lifeStoryBundle.ts';
import { cardAtOfficeDesk, chooseLifeStoryCard, isLifeStoryDismissed, lifeCardPlace, lifeStoryCardCandidates, lifeStoryDismissedKey, lifeStoryReadKey, readScheduledStory, type LifeStoryChoice } from './lifeStoryCards.ts';
import { WeekendPlaceCard } from './WeekendPlaceCard.tsx';
import { WeekendRace } from './WeekendRace.tsx';
import { canRaceWeekend, chooseRaceWeekend } from './weekendRace.ts';
import { canDriveTonight } from './designatedDriver.ts';
import { EveningLife, type EveningAction } from './EveningLife.tsx';
import { canChooseRecoveryEvening, canReviewRecoveryClose, eveningWorkTonight, overtimeOfferOpen, recoveryCloseEvent, recoveryMorning, sameEveningResult, unreadBankruptcyClose } from './recoveryPlay.ts';
import { SideJobCompletion } from './SideJobCompletion.tsx';
import { lastWorkdayConditions, morningAfterRetireOffer, OFFICE_UNTIL, RETIRE_OFFER_LAST_DAY, retireOfferEmployer, onWorkSchedule } from './earlyRetirement.ts';
import { SceneClock } from './SceneClock.tsx';
import { ShiftScene } from './ShiftScene.tsx';
import { LifeCardModal } from './LifeCard.tsx';
import { ForkCard } from './ForkCard.tsx';
import { notifyBetween } from './notify.ts';
import { NotifyAsk } from './NotifyAsk.tsx';
import { pushTick, startPush } from './push.ts';
import { availableLifeCards, dueSettlement, lifeAlertKey, lifeCardKey, nextCard, scheduledPopupOrder, settleSeen, unseenSettle } from './popups.ts';
import { SettleModal } from './Settle.tsx';
import { CardPreview } from './CardPreview.tsx';
import { LIMIT_NAME, stockOf } from './market.ts';
import { bumpToday, haptic, unseenBigMove } from './bigReactions.ts';
import { unseenSoldRise } from './soldStockRise.ts';
import { SOLD_RISE_TAG, soldRiseText } from '../data/soldStockRise.ts';
import { useBackStep } from './backstep.ts';
import { ConfirmationDialog } from './ConfirmationDialog.tsx';
import { sourceDayNews } from './marketNews.ts';
import { newsBetween, newsDuringChoice, recentNews, type NewsEntry } from './news.ts';
import { KeyboardPanelContext } from './keyboardPanel.ts';
import { isPhoneStockDetail, Phone, type DiscoverRoute, type PhoneNav, type PhoneView } from './Phone.tsx';
import { calendarDateTime, clockDateLabel, dateLabel, gameCalendarDate, pct, won } from './format.ts';
import { shortPlace } from './hudPlace.ts';
import { lifeCardById } from '../data/lifeCardCatalog.ts';
import { commitLifeDecision, type ChoiceReceipt, type LifeDecision, canChooseWeekend, canGoToWork, devArt, devFlags, devMode, devShotAccount, dropFastForward, endFastForward, fastForwardDone, firstDayTrial, goToNightStory, goToSleep, nightStory, goToWork, load, markSeen, markWorldNoticeShown, now, pendingDriveReceipt, pendingSideJobScene, save, saveData, saveText, setFirstDayPhase, skipToAgeDeadline, start, startFastForward, startFirstDay, startScene, TEST_TOOLS, tick, touch, type Game } from './game.ts';
import { canWrite, hasVariantArt, paintPixelScene, preparePixelDesign, PXScenes, SHOWN_SCENES, textWidth } from './pixel.ts';
import { play, playFor, playOnce, unlock } from './sound.ts';
import { reducedMotion, useLeave } from './motion.ts';
import { NoteButton, Notebook } from './Notebook.tsx';
import { ChapterMore, ChapterMoreButton, ChapterTestPanel, type ChapterMoreTab } from './ChapterMore.tsx';
import { NOTE_TABS, openingTab, type NoteTab } from './note.ts';
import { FastChip, Settings, SettingsButton } from './Settings.tsx';
import { SET_TABS, lastSetTab, toolsRequested, type SetTab } from './settings.ts';
import { useMusic } from './music.ts';
import { usePanelSound } from './panelSound.ts';
import { FriendButton, FriendWindow, useSocial, type FriendStart } from './Friends.tsx';
import { devIncoming } from './socialLocal.ts';
import { mySnapshot } from './friends.ts';
import { unseenMarginCall } from './credit.ts';
import { JoinCard, joinText, type JoinShown } from './JoinCard.tsx';
import { social } from './social.ts';
import { onSession } from './socialServer.ts';
import { cloudCheck, cloudPush, cloudRestore, resetCloudBase } from './cloud.ts';
import { captureEntryInvite, clearEntryInvite, followInvite, pendingInvite, rememberInvite } from './invite.ts';
import { songAt } from './score.ts';
import './lobby.css';
import './daily-play.css';
import './reading-layout.css';
import { AnnouncementMarker } from './AnnouncementMarker.tsx';
import { nextPublicAnnouncement } from './scheduledCompanyNews.ts';
import { lifeStoryEventKey, scheduledLifeEvents } from './scheduledLifeEvents.ts';

const CHOICE_CLOCK_MS = 1500;
const CHOICE_PAYMENT_MS = 1350;
const entryInvite = chapterEdition || devMode || toolsRequested ? null : captureEntryInvite();

/** 1초에 12장. 도트 애니메이션의 끊기는 맛 (움직임 줄이기면 1초에 한 장) */
const frameMs = () => (reducedMotion() ? 1000 : 83);

export function useAudioUnlock() {
  useEffect(() => {
    const evs = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
    for (const e of evs) window.addEventListener(e, unlock, true);
    return () => {
      for (const e of evs) window.removeEventListener(e, unlock, true);
    };
  }, []);
}

export function App() {
  const [game, setGame] = useState<Game | null>(() => {
    const g = load() ?? (toolsRequested ? start('테스트', false) : null);
    // 이미 하던 사람이 초대 링크를 열었다: 선물 없이 서로 친구만 (가입 전이면 가입한 뒤에, invite.ts)
    if (g && entryInvite) {
      rememberInvite(entryInvite);
      clearEntryInvite();
    }
    return g;
  });
  const [playing, setPlaying] = useState(() => devMode || toolsRequested || !!(game && entryInvite));
  const [firstMorning, setFirstMorning] = useState(false);
  // 오프닝 컷 (처음 시작에서 출근하기를 누른 뒤): 이름. 화면 확인용 #start-cut3(-still)은 셋째 컷부터
  const devCut = firstDayTrial ? null : location.hash.match(/^#start-cut(\d)(-still)?$/);
  const [opening, setOpening] = useState<string | null>(() => (devCut ? '동현' : null));
  useEffect(() => {
    if (game || entryInvite) return;
    void cloudRestore().then((restored) => {
      if (restored) setGame((current) => current ?? restored);
    });
  }, [game, entryInvite]);
  // 브라우저는 화면을 한 번 누르기 전에는 소리를 막는다.
  // 손가락 누름은 pointerdown 때는 아직 "누름"으로 쳐 주지 않아(크롬은 손을 뗄 때 쳐 준다) 떼는 때와 click에서도 연다
  useAudioUnlock();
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
      ) : game && playing ? (
        <Play
          game={game}
          firstMorning={firstMorning}
          onLobby={() => {
            save(game);
            void cloudPush();
            setFirstMorning(false);
            setPlaying(false);
          }}
        />
      ) : (
        <StartView
          game={game}
          onContinue={() => setPlaying(true)}
          onStart={(name, restart) => {
            if (game && !restart) return false;
            // 컷 도중에 닫아도 다음엔 07:00 아침부터 이어진다.
            const next = devMode ? start(name) : startFirstDay(name);
            if (!devMode && restart && saveText() !== saveData(next)) return false;
            resetCloudBase();
            if (restart) saveOpen(false);
            track('start');
            setGame(next);
            setOpening(name);
            setPlaying(true);
            // 실제로 처음 시작하면 초대한 사람과 나 둘 다 주식 1주, 서로 친구 (V3-3).
            if (!game && !restart && entryInvite) {
              clearEntryInvite();
              void social.acceptInvite(entryInvite, name);
            }
            return true;
          }}
        />
      )}
    </Stage>
  );
}

/** 세로 폰에서는 390칸을 가로폭에 맞추고, 세로 칸 수를 화면 높이에 맞춘다. */
export function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [activeKeyboardPanel, setActiveKeyboardPanel] = useState<string>();
  useLayoutEffect(() => {
    const stage = ref.current!;
    const root = stage.parentElement!;
    const viewport = window.visualViewport;
    const touchPointer = window.matchMedia('(pointer: coarse)');
    let resting: { width: number; height: number; visibleHeight: number } | undefined;
    let keyboardPanel: string | undefined;
    const fit = () => {
      // 핀치로 확대할 때는 게임 크기를 다시 맞추지 않아야 브라우저 확대가 그대로 동작한다.
      if (viewport && viewport.scale > 1.01) return;
      const { clientWidth, clientHeight } = document.documentElement;
      const visibleHeight = viewport?.height || clientHeight;
      const active = document.activeElement;
      const input = active instanceof HTMLInputElement && stage.contains(active) ? active : undefined;
      const focusedPanel = input?.closest<HTMLElement>('[data-keyboard-inputs]')?.dataset.keyboardInputs;
      const keyboardViewport = clientWidth <= 600 || touchPointer.matches || clientHeight - visibleHeight >= 100;
      // 버튼을 누르며 입력 초점이 먼저 빠져도 키보드가 접힐 때까지 패널을 유지한다.
      const editingPanel = keyboardViewport ? focusedPanel ?? keyboardPanel : undefined;
      const live = { width: clientWidth, height: clientHeight, visibleHeight };
      if (!resting || resting.width !== clientWidth) {
        resting = live;
        if (editingPanel && CSS.supports('height', '100svh')) {
          // 회전 중 키보드가 열려 있으면 새 방향에서 주소창을 포함한 화면 높이를 먼저 잰다.
          root.style.height = '100svh';
          const smallHeight = root.clientHeight;
          resting = {
            width: clientWidth,
            height: Math.max(clientHeight, smallHeight),
            visibleHeight: Math.max(visibleHeight, smallHeight),
          };
        }
      }
      // 주소창 높이 변화와 키보드를 구분한다. 열리는 도중에는 줄기 전 크기를 기억한다.
      const uncoveredHeight = Math.min(resting.height, resting.visibleHeight);
      const exposedHeight = Math.min(clientHeight, visibleHeight);
      keyboardPanel = uncoveredHeight - exposedHeight >= 100 ? editingPanel : undefined;
      if (!keyboardPanel && (!focusedPanel || exposedHeight >= uncoveredHeight)) resting = live;
      const layout = keyboardPanel ? resting : live;
      const portrait = layout.width <= 600 && layout.height > layout.width;
      const screenHeight = portrait ? layout.visibleHeight : layout.height;
      const fitScale = Math.min(layout.width / 390, layout.height / 844);
      const desktopMargin = 16;
      const fitWithMargins = Math.min(
        (layout.width - desktopMargin * 2) / 390,
        (layout.height - desktopMargin * 2) / 844,
      );
      // 작은 창은 여백 없이 맞추고, 원래 크기가 들어가면 1배는 확보한다.
      const desktopScale = Math.max(Math.min(1, fitScale), Math.min(1.5, fitWithMargins));
      const scale = portrait ? layout.width / 390 : desktopScale;
      if (scale <= 0) return;
      const height = portrait ? screenHeight / scale : 844;

      stage.style.setProperty('--stage-height', `${height}px`);
      stage.style.setProperty('--touch-size', `${44 / scale}px`);
      if (chapterEdition && portrait && scale < 1) stage.style.setProperty('--reading-scale', String(1 / scale));
      else stage.style.removeProperty('--reading-scale');
      stage.style.transform = `scale(${scale})`;
      stage.toggleAttribute('data-compact', portrait && height < 780);
      if (portrait || keyboardPanel) root.style.height = `${screenHeight}px`;
      else root.style.removeProperty('height');

      setActiveKeyboardPanel(keyboardPanel);
      if (keyboardPanel) {
        // 브라우저가 입력칸에 맞춰 화면을 밀면 게임 화면의 원래 위치를 보정한다.
        const stageTop = (screenHeight - height * scale) / 2;
        const pan = (viewport?.offsetTop ?? 0) + stageTop - stage.getBoundingClientRect().top;
        stage.style.transform = `translateY(${pan}px) scale(${scale})`;
        const availableHeight = Math.max(0, Math.min(height, (exposedHeight - stageTop) / scale));
        stage.dataset.keyboardPanel = keyboardPanel;
        stage.style.setProperty('--keyboard-available-height', `${availableHeight}px`);
        // 문서 대신 입력칸이 들어 있는 패널 안에서만 필요할 만큼 스크롤한다.
        const scroll = input?.closest<HTMLElement>('[data-keyboard-scroll]');
        if (input && scroll) {
          const field = input.getBoundingClientRect();
          const panel = scroll.getBoundingClientRect();
          const offset = field.top < panel.top ? field.top - panel.top : Math.max(0, field.bottom - panel.bottom);
          if (offset) scroll.scrollTop += offset / scale;
        }
      } else {
        delete stage.dataset.keyboardPanel;
        stage.style.removeProperty('--keyboard-available-height');
      }
    };
    const followKeyboard = () => {
      if (keyboardPanel) fit();
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', followKeyboard);
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', followKeyboard);
    stage.addEventListener('focusin', followKeyboard);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', followKeyboard);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', followKeyboard);
      stage.removeEventListener('focusin', followKeyboard);
      root.style.removeProperty('height');
    };
  }, []);
  return (
    <div id="stage" ref={ref} data-chapter-edition={chapterEdition || undefined}>
      <KeyboardPanelContext value={activeKeyboardPanel}>{children}</KeyboardPanelContext>
    </div>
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
 * onPainted는 캔버스에 실제로 그려진 장면 이름을 알린다. 새 그림을 받는 동안은 이전 그림이 남아 있어서 알리지 않고,
 * 받는 대로 다음 화면 갱신에 바로 그린다(움직임 줄이기의 1초 간격을 기다리지 않는다)
 */
export function SceneCanvas({ frame, overlay, label, framePhase, still = false, onPainted }: {
  frame: (ms: number) => Frame;
  overlay?: (ms: number) => void;
  label: string;
  framePhase?: string;
  still?: boolean;
  onPainted?: (name: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const paintedRef = useRef(onPainted);
  paintedRef.current = onPainted;
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    let last = -1e9;
    let raf = 0;
    let painted: string | undefined;
    const loop = (ms: number) => {
      if (ms - last >= frameMs()) {
        last = ms;
        const f = frameRef.current(ms);
        if (paintPixelScene(g, f.name, still ? 0 : ms / 1000, f.opt) === 'loading') last = -1e9;
        else if (painted !== f.name) {
          painted = f.name;
          // 검사가 그 순간 캔버스에 그려진 장면을 읽는다(tests/bridge-scenes-play.mjs의 19:00 집 카드)
          g.canvas.dataset.painted = f.name;
          paintedRef.current?.(f.name);
        }
        overlayRef.current?.(ms);
      } else if (!reducedMotion()) overlayRef.current?.(ms);
      raf = requestAnimationFrame(loop);
    };
    if (framePhase === 'payment' || framePhase === 'result') loop(performance.now());
    else raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [framePhase, still]);
  return <canvas id="scene" ref={ref} width={195} height={422} role="img" aria-label={label} />;
}

// ───────────────────────── 처음 시작 ─────────────────────────

export function StartView({ game, savedLife, character, onContinue, onStart }: {
  game: Game | null;
  /** 진행 중인 하루는 없지만 「완료」하지 않은 엔딩이 남은 판. 하던 판처럼 이어하기와 새로 시작을 보인다. */
  savedLife?: { name: string; date?: string };
  character?: { wardrobe: Wardrobe; age: number };
  onContinue: () => void;
  onStart: (name: string, restart: boolean) => boolean | Promise<boolean>;
}) {
  const [step, setStep] = useState<'confirm' | 'start' | 'restart' | null>(null);
  const [name, setName] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const confirming = step === 'confirm';
  const restarting = step === 'restart';
  const hasSave = !!game || !!savedLife;
  const enterName = restarting || (step === 'start' && !hasSave);
  const backToLobby = () => {
    if (submitting.current) return;
    setStep(null);
    setSaveFailed(false);
  };
  useBackStep(enterName || confirming, 1, backToLobby);
  useLayoutEffect(() => {
    if (restarting) nameInput.current?.focus({ preventScroll: true });
    else if (!enterName && !confirming && wasOpen.current) launcher.current?.focus({ preventScroll: true });
    wasOpen.current = enterName || confirming;
  }, [confirming, enterName, restarting]);
  // 계절 시안의 고정 주소로는 골목 장면을 이어서 확인한다.
  const scene = /^#start-(winter|snow|spring)(-|$)/.test(location.hash) ? startScene() : null;
  useMusic({ song: 'lobby', duck: false, ctx: { day: 0, minute: TIME.wakeMinute, rain: !scene } });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (!await onStart(name.trim(), restarting)) setSaveFailed(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const lastSeen = game?.lastSeen?.at ?? game?.clock.game;
  const saved = game ? lastSeen && { name: game.name, date: game.world.calendar.dateOf(lastSeen.day) } : savedLife;
  const background = scene ? ' lobby-scene' : character ? ' lobby-dressed' : '';
  return (
    <main className={`view lobby${background}${hasSave ? ' lobby-with-save' : ''}`}>
      {scene ? <SceneCanvas frame={() => ({ name: scene })} label="아침 출근길 언덕 골목" />
        : character && <LobbyWardrobe {...character} />}
      <header className="lobby-title" inert={confirming}>
        <h1 className="logo-title">오늘도 물렸다</h1>
        <p className="lobby-subtitle t9">직장인 주식 인생</p>
      </header>
      {enterName ? (
        <Panel as="form" className="lobby-actions lobby-name" data-keyboard-inputs="name" onSubmit={submit} onKeyDown={(e) => {
          if (!busy && e.key === 'Escape' && !e.nativeEvent.isComposing) backToLobby();
        }}>
          <label className="t11b" htmlFor="player-name">이름</label>
          <input
            id="player-name"
            className="name"
            type="text"
            maxLength={6}
            placeholder="여섯 글자까지"
            autoComplete="off"
            aria-label="이름"
            ref={nameInput}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {saveFailed && <p className="t9 lobby-save-error" role="alert">저장할 수 없어요. 다시 시도해 주세요.</p>}
          <div className="lobby-form-buttons">
            <ActionButton disabled={busy} onClick={backToLobby}>뒤로</ActionButton>
            <ActionButton type="submit" variant="start" disabled={busy || !name.trim()}>시작하기</ActionButton>
          </div>
        </Panel>
      ) : (
        <div className="lobby-actions" inert={confirming}>
          {saved && (
            <p className="lobby-save t9">
              <strong>{saved.name}</strong>
              {saved.date && <span>{dateLabel(saved.date)}</span>}
            </p>
          )}
          {hasSave ? (
            <>
              <ActionButton variant="primary" className="lobby-continue" onClick={onContinue}>이어하기</ActionButton>
              <ActionButton textSize="strong" className="lobby-restart" ref={launcher} onClick={() => setStep('confirm')}>새로 시작</ActionButton>
            </>
          ) : (
            <ActionButton variant="primary" className="lobby-start" ref={launcher} onClick={() => setStep('start')}>게임 시작</ActionButton>
          )}
        </div>
      )}
      {confirming && (
        <ConfirmationDialog
          idPrefix="lobby-restart"
          title="새로 시작할까요?"
          description="새로 시작하면 진행 중인 게임 기록이 지워져요."
          cancel={{ label: '취소', onClick: backToLobby }}
          confirm={{ label: '새로 시작', onClick: () => setStep('restart') }}
        />
      )}
    </main>
  );
}

// ───────────────────────── 하루 ─────────────────────────

/** 취침 연출 (초): 1.6 어두워짐 → 2.4 z Z Z, 시계 빨리 감기 → 5.4 새벽빛 → 7 아침(알람) → 10.5 알람이 멎는다 */
interface SleepAnim {
  /** 연출을 시작한 performance.now() */
  t0: number;
  /** 몇 초 지점부터 시작하나 (강제 취침은 화면이 어두워지는 지점, 처음 시작은 새벽빛부터) */
  u0: number;
  /** 시안 확인용: 이 초에서 멈춤 */
  freeze?: number;
  /** 몇 초 지점에서 끝나나 (없으면 SLEEP_END) */
  end?: number;
  fromMinute: number;
  fromDate: string;
  toDate: string;
  /** 출근하기를 누르기 전 장면과 지나가는 출근길 장면 */
  work?: { from: string; opt: unknown; place: string; commute: string };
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
const SCENE_CUT_MS = 420;
// 이야기·생활 카드가 장면 그림을 기다리는 상한. 1배속 게임 2분, 2배속 4분이다
const SCENE_WAIT_MS = 2000;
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
  const date = game.world.calendar.dateOf(game.clock.game.day);
  const m = location.hash.match(/^#sleep-(\d+)$/);
  if (m) return { t0: performance.now(), u0: 0, freeze: Number(m[1]) / 10, fromMinute: 23 * 60 + 40, fromDate: date, toDate: game.world.calendar.dateOf(game.clock.game.day + 1) };
  // 처음 시작: 새벽빛 끝자락에서 알람 한 번만 짧게 (출근하기 뒤 누를 것이 빨리 나오게)
  if (firstMorning) return { t0: performance.now(), u0: FIRST_FROM, end: FIRST_END, fromMinute: TIME.wakeMinute, fromDate: date, toDate: date };
  return null;
}

function stockName(id: string): string {
  return STOCKS.find((s) => s.id === id)?.name ?? id;
}

/** 장면 속 작은 글자로 max칸 안에 들어가게 (쓸 수 없는 글자가 있으면 빈칸, 길면 뒤를 자른다) */
function fitText(text: string, max: number): string {
  if (!canWrite(text)) return ' ';
  let s = text;
  while (s.length > 1 && textWidth(s) > max) s = s.slice(0, -1);
  return s;
}

/** 월급날 알림과 크게 물린 날의 계좌 화면에 표시할 실제 값. */
function storyPropOptions(game: Game, t: GameTime, moment: Moment, scene: string) {
  if (moment === 'payday' && !scene.endsWith('Car')) {
    const { rent, start, pay } = momentPhone(game, t, moment);
    return { rent, start, pay };
  }
  if (moment === 'bigLoss') {
    const { rows = [], change, amount } = momentPhone(game, t, moment);
    // 이름과 등락을 같은 줄에 담기 어려우면 이름을 우선한다.
    const rowWidth = 108;
    const fittedRows = rows.map(([id, c]) => {
      const name = stockName(id);
      return textWidth(name) <= rowWidth - textWidth(c) - 3 ? [fitText(name, rowWidth), c] : [fitText(name, rowWidth), ''];
    });
    return { rows: fittedRows, change, amount };
  }
}

/** 사건 창 하나. 재열거나 같은 묶음의 후속 기사를 보여 줄 때는 신호음을 생략한다. */
type Shown = { entry: NewsEntry; preview?: boolean; cue?: SoundId; automatic?: boolean; fromNewsTab?: boolean; fromSchedule?: number; returnFocus?: HTMLElement };
type RecoveryCompletion = { cue: 'shopClose' | 'savingPlan'; incomeKey: string };
type PlaceResultShown = { text: string; dest?: { scene: string; label: string }; openInvestment?: boolean };
type ShiftPresentation = { kind: SideJobKind; receipt: ChoiceReceipt; elapsedMs?: number };

/**
 * 화면 확인용: 주소에 -rumor / -official 이 있으면 오늘 그 딱지의 소식을 띄운다 (그림이 있는 것 먼저).
 * 뒤에 n2면 그 딱지의 셋째 소식(0부터), good·bad면 호재·악재만, mine이면 가진 종목 소식만(-hold와 함께), own이면 그 종목을 12주 가진 계좌로.
 */
function devEvent(game: Game, t: GameTime): Shown | null {
  const pick = (entry: NewsEntry | undefined): Shown | null => {
    // -own: 그 소식의 종목을 그날 09:01에 12주 사 둔 계좌 (보유 딱지와 상세 확인용)
    if (entry?.item.stock && devFlags.includes('own')) buy(game.account, game.world, { day: entry.day, minute: TIME.regularOpen + 1 }, entry.item.stock, 12);
    return entry ? { entry } : null;
  };
  // -art.earnings.miss, -art.political-theme.deny: 지난 40거래일에서 그 사건의 그 단계 소식을 띄운다 (단계별 그림 확인용, 단계는 빼도 된다)
  if (devArt) {
    const { tpl, stage } = devArt;
    const hit = recentNews(t, 40, game.world)
      .flatMap((g) => g.items)
      .find((e) => e.item.template === tpl && (!stage || e.item.stage === stage));
    return pick(hit);
  }
  const want = devFlags.includes('official') ? '공식 발표' : devFlags.includes('rumor') ? '소문' : null;
  if (!want) return null;
  const tone = devFlags.includes('good') ? 'good' : devFlags.includes('bad') ? 'bad' : null;
  const all = recentNews(t, 5, game.world)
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
    sync(a, game.world, tt);
    const g = { ...game, account: a };
    const m = specialMoment(g, tt);
    if (!m) continue;
    const variants = sceneVariants(a);
    const cond = conditionsFor(a, game.world, tt);
    const rule = pickScene(cond, SHOWN_SCENES, variants, m);
    if (!rule?.moment) continue;
    const tail = cond.place === 'home' ? (variants.home === 'tworoom' ? 'Two' : '') : variants.commute === 'car' ? 'Car' : '';
    const scene = tail && PXScenes[`${rule.scene}${tail}`] ? `${rule.scene}${tail}` : rule.scene;
    markMoment(game, m, day, { scene, opt: storyPropOptions(g, tt, m, scene) });
    return;
  }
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

export function Play({ game, firstMorning, onLobby, audioRunId: runId }: {
  game: Game;
  audioRunId?: string;
  firstMorning: boolean;
  onLobby: () => void | Promise<boolean>;
}) {
  const [driveReceipt, setDriveReceipt] = useState(() => pendingDriveReceipt(game));
  const [shiftScene, setShiftScene] = useState<ShiftPresentation | undefined>(() => pendingSideJobScene(game));
  const [driveSaving, setDriveSaving] = useState(false);
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [shopResultOpen, setShopResultOpen] = useState(false);
  const startedSideJob = useRef(false);
  const activeSideJob = game.activeSideJob;
  const pendingShopDay = game.pendingShopDay;
  const pendingShopResult = pendingShopDay === undefined ? undefined : sameEveningResult(game, { day: pendingShopDay, minute: 0 });
  const completedShiftSound = useRef<ShiftPresentation>(undefined);
  const shiftBusy = !!(activeSideJob || shiftScene || driveReceipt || driveSaving || recoverySaving || shopResultOpen) ||
    pendingShopDay !== undefined;
  // 새 판: 닫아 둔 동안 멈춰 있던 시계를 잇는다. 자동 진행이면 흐른 뒤에 (ui/clockPause.ts)
  const [woke] = useState(() => shiftBusy ? undefined : wakeClock(game));
  const [t, setT] = useState<GameTime>(() => {
    if (activeSideJob) return activeSideJob.from;
    if (shiftScene) return shiftScene.receipt.to;
    if (driveReceipt) return driveReceipt.to;
    if (pendingShopDay !== undefined && pendingShopResult) return { day: pendingShopDay, minute: pendingShopResult.minute };
    const visit = game.weekendVisit;
    // 미확인 경주는 저장된 아침 거래일의 영수증부터 보여 준다.
    if (visit?.race) return { day: visit.from.day + 1, minute: TIME.wakeMinute };
    return tick(game);
  });
  const [anim, setAnim] = useState<SleepAnim | null>(() => initialAnim(game, firstMorning));
  const [resumedTrade] = useState(() => game.firstDayPhase === 'trade' && t.day === game.account.startDay && t.minute < TIME.afterClose ? firstDayRumor(game) : undefined);
  // 화면 확인용(-seen, -dex): 지난 8거래일의 소식을 본 것으로 도감 칸을 연다 (-empty면 0개)
  useState(() => !game.life && (devFlags.includes('seen') || devFlags.includes('dex')) && !devFlags.includes('empty') && seedDex(game, t));
  useState(() => devFlags.includes('shot') && devShot(game));
  // 친구·계정·보상(social.ts)이 바뀌면 다시 그린다
  const socialVer = useSocial();
  // 적어 둔 초대 코드가 있고 계정이 있으면(가입·로그인 직후 포함) 그 사람과 서로 친구 (invite.ts)
  useEffect(() => {
    if (!chapterEdition && !firstDayTrial && pendingInvite() && social.me()) void followInvite(social);
  }, [socialVer]);
  // 돌아왔을 때: 마지막으로 본 때에서 한 시간 넘게 지났으면 그사이 일을 요약해 보여 준다
  // 지표: 게임을 연 것 (다음 날·7일 재방문). 오래 열어 둔 채 다시 보면 한 번 더
  useEffect(() => {
    const opened = () => track('open', { gameDate: game.world.calendar.dateOf(now(game).day), playDays: now(game).day - game.account.startDay });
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
    shiftBusy ? null : weekendAwayFor(game, t) ?? returnAway(game, t, woke),
  );
  const [weekendDay, setWeekendDay] = useState<number | null>(null);
  const [raceDay, setRaceDay] = useState<number | null>(null);
  const [focusRacePlace, setFocusRacePlace] = useState(false);
  const [raceResumedAt] = useState(() => game.weekendVisit?.race ? now(game) : undefined);
  const raceOpen = raceDay !== null;
  const raceSummaryOpen = !!away?.race;
  const lateRaceReturn = raceSummaryOpen && raceResumedAt && raceResumedAt.day > t.day ? raceResumedAt : undefined;
  const weekendOpen = weekendDay === t.day;
  const sleepButton = useRef<HTMLButtonElement>(null);
  const restoreSleepFocus = useRef(false);
  /** 잠자는 사이 주말·공휴일을 건너뛰면 아침에 주마등 */
  // v3는 선택이 저장된 시각에서 연출과 결과 읽기를 끝낼 때까지 멈춘다.
  const resultShowing = useRef<number | null>(null);
  const weekendAway = useRef<Away | null>(null);
  const sleepAway = (from: GameTime) => {
    const gap = game.world.calendar.epochDayOf(from.day + 1) - game.world.calendar.epochDayOf(from.day);
    weekendAway.current = gap > 1 ? { from, fromTotal: totalNow(game, from), weekend: true } : null;
  };
  /** 친구에게 보이는 내 모습을 올린다 (보이는 값이 그대로면 몇 분에 한 번만, social.ts) */
  const shareMe = () => {
    if (!social.me()) return;
    const at = now(game);
    void social.postSnapshot(mySnapshot(game, at), at);
  };
  useEffect(() => {
    const keep = () => save(game);
    // 새 판은 앱을 닫거나 게임에서 나가면 시계가 멈춘다 (ui/clockPause.ts)
    const leave = () => {
      if (resultShowing.current !== null) return;
      pauseClock(game);
      save(game);
    };
    const id = setInterval(keep, 15_000);
    // 친구에게 보이는 내 모습을 가끔 올린다 (친구 목록·메시지는 social이 따로 받는다)
    const share = () => shareMe();
    share();
    const sid = setInterval(share, 60_000);
    window.addEventListener('pagehide', leave);
    return () => {
      clearInterval(id);
      clearInterval(sid);
      window.removeEventListener('pagehide', leave);
      leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);
  // 매매·결산·선물·복권으로 장부가 바뀌면, 가입·로그인하면 바로 올린다
  const ledgerKey = `${game.account.ledger.length}:${game.account.days.length}:${social.me()?.code ?? ''}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => shareMe(), [ledgerKey]);
  // 같은 판만 계정에 백업한다. 따로 진행된 기록은 설정의 계정 탭에서 본다.
  useEffect(() => {
    if (chapterEdition) return;
    const push = () => {
      save(game);
      void cloudPush();
    };
    const check = () => void cloudCheck();
    check();
    const off = onSession(check);
    const id = setInterval(push, 3 * 60_000);
    const vis = () => (document.hidden ? push() : check());
    const storageChanged = (event: StorageEvent) => {
      if (event.key === 'stuck-again-today:session' || event.key == null) check();
    };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('storage', storageChanged);
    return () => {
      off();
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('storage', storageChanged);
    };
  }, [game]);
  const [, redraw] = useState(0);
  // 수첩: 열린 칸 (닫혀 있으면 null). 폰·설정과 동시에 열리지 않는다.
  // 화면 확인용 -note. 이전 수첩은 -note-diary·-dex로 칸을 바로 펼칠 수 있다.
  const [note, setNote] = useState<NoteTab | null>(() => {
    if (chapterEdition) return null;
    if (devFlags.includes('dex')) return 'dex';
    return devFlags.includes('note') ? (NOTE_TABS.find(k => devFlags.includes(k)) ?? 'home') : null;
  });
  const [noteIn, setNoteIn] = useState(false);
  // 수첩 ↔ 설정을 아이콘으로 바로 바꿨다: 덮개는 이미 덮여 있어 다시 어두워지지 않고 창만 들어온다
  const [swapIn, setSwapIn] = useState(false);
  const noteCloser = useRef<(() => void) | null>(null);
  const setCloser = useRef<(() => void) | null>(null);
  const [chapterPanel, setChapterPanel] = useState<ChapterMoreTab | 'test' | null>(() => {
    if (!chapterEdition) return null;
    if (devFlags.includes('note')) return 'assets';
    return devFlags.includes('set') ? 'settings' : null;
  });
  const [wardrobeShopOpen, setWardrobeShopOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [scheduleReturn, setScheduleReturn] = useState<string>();
  const moreCloser = useRef<(() => void) | null>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const testButton = useRef<HTMLButtonElement>(null);
  const testPanelOpen = chapterPanel === 'test';
  const closeChapterPanel = () => {
    setChapterPanel(null);
    setScheduleReturn(undefined);
    (testPanelOpen ? testButton : moreButton).current?.focus({ preventScroll: true });
  };
  const openNote = (swap = false) => {
    setNoteIn(!devFlags.includes('still'));
    setSwapIn(swap);
    setNote(openingTab(game));
  };
  // 설정: 열린 탭 (닫혀 있으면 null). 화면 확인용 -set-game·-set-sound·-set-record·-set-test(-tools도)·-logout(로그아웃 확인)
  const [settings, setSettings] = useState<SetTab | null>(() => {
    if (chapterEdition) return null;
    if (devFlags.includes('logout')) return 'record';
    if (toolsRequested || devFlags.includes('tools')) return 'test';
    return devFlags.includes('set') ? (SET_TABS.find((k) => devFlags.includes(k)) ?? lastSetTab()) : null;
  });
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
  const placingOrder = useRef(false);
  const [open, setOpenState] = useState(() => !note && !settings && !fw && !chapterPanel && (!!resumedTrade || devFlags.includes('open') || (!devMode && loadOpen())));
  const [closedFromBackdrop, setClosedFromBackdrop] = useState(false);
  const setOpen = (v: boolean, fromBackdrop = false) => {
    setOpenState(v);
    setClosedFromBackdrop(!v && fromBackdrop);
    if (v) {
      setNote(null);
      setSettings(null);
      setFw(null);
      setChapterPanel(null);
    } else if (game.firstDayPhase === 'trade') {
      setFirstDayPhase(game, 'dinner');
    }
    if (!devMode) saveOpen(v);
  };
  const [phoneLeaving, leavePhone] = useLeave(() => setOpen(false, true), open);
  const [tab, setTab] = useState<PhoneTab>(() => {
    if (devFlags.includes('news')) return 'news';
    if (devFlags.includes('discover')) return 'discover';
    if (!chapterEdition || resumedTrade?.item.stock) return 'mine';
    return (runId ? loadPhoneTab(runId) : undefined) ?? 'discover';
  });
  const [view, setView] = useState<PhoneView>(() => {
    if (resumedTrade?.item.stock) return { kind: 'stock', id: resumedTrade.item.stock, news: resumedTrade };
    const n = devFlags.find((f) => /^s\d+$/.test(f));
    return n ? { kind: 'stock', id: STOCKS[Number(n.slice(1))]!.id } : { kind: 'list' };
  });
  // 열어 본 목록 탭을 판별로 기억한다. 종목 상세를 곧장 열 때는 뒤에 숨은 탭을 기록하지 않는다.
  useEffect(() => {
    if (chapterEdition && runId && open && view.kind === 'list') savePhoneTab(runId, tab);
  }, [runId, open, view.kind, tab]);
  const [discover, setDiscover] = useState<DiscoverRoute>({ revision: 0, related: [] });
  const nav: PhoneNav = {
    open, setOpen, tab, setTab, view, setView, discover,
    setDiscoverSector: (sector) => setDiscover((last) => ({ ...last, sector, article: undefined })),
  };
  // 뒤로 가기(브라우저·안드로이드): 종목 화면 → 목록 → 폰 닫기, 수첩·설정 닫기. 게임 페이지를 떠나지 않는다 (backstep.ts)
  useBackStep(note != null, 1, () => (noteCloser.current ? noteCloser.current() : setNote(null)));
  useBackStep(settings != null, 1, () => (setCloser.current ? setCloser.current() : setSettings(null)));
  useBackStep(fw != null, 1, () => (fwCloser.current ? fwCloser.current() : setFw(null)));
  // 기존판 상단 아이콘은 누른 창을 바로 열고 같은 아이콘을 다시 누르면 닫는다.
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
    setChapterPanel(null);
    if (open) setOpen(false);
    setNote(null);
    setSettings(null);
    openFriends(start, swap);
  };

  // 소식: 지켜보는 동안 새로 나온 소식은 차례로 기사를 띄운다. 주문과 무관한 기사는 잠시 기다린다.
  const [queue, setQueue] = useState<NewsEntry[]>([]);
  const [orderStock, setOrderStock] = useState<string | null>(null);
  const ordering = !anim && open && view.kind === 'stock' && orderStock === view.id ? orderStock : null;
  const chapterPacing = !!game.life;
  const dueNews = chapterPacing ? canOpenChapterBreaking(game, t)
    ? queue.filter(entry => inChapterBreakingQueue(game, entry, t)) : [] : queue;
  const readyNews = ordering ? dueNews.filter(entry => affectsOrder(entry.item, ordering)) : dueNews;
  const orderNotice = !chapterPacing && ordering ? queue.find(e => !affectsOrder(e.item, ordering))?.item : undefined;
  const enqueueNews = (entries: NewsEntry[]) => setQueue(items => {
    if (!chapterPacing) return [...items, ...entries];
    const unique = new Map(items.map(entry => [entry.item.id, entry]));
    for (const entry of entries) if (!game.seen.includes(entry.item.id)) unique.set(entry.item.id, entry);
    return [...unique.values()];
  });
  // 화면 확인용 -calls: 그날 판단 셋을 고른 계좌 (결산의 오늘의 판단)
  useState(() => devFlags.includes('calls') && devCalls(game));
  const [newsView, setShown] = useState<Shown | null>(() => devEvent(game, t));
  const shown = newsView?.automatic && newsView.entry.day !== t.day ? null : newsView;
  const stockDetailOpen = open && isPhoneStockDetail(view, tab);
  const menuOverStockAvailable = chapterEdition && stockDetailOpen && !ordering && !phoneLeaving;
  const lifeFromSchedule = useRef<{ key: string; day: number } | null>(null);
  const phoneCovered = chapterEdition && open && (chapterPanel !== null || shown?.fromSchedule !== undefined || lifeFromSchedule.current !== null);
  useBackStep(open, 1, () => {
    // 메뉴가 닫히는 중에 다시 뒤로 가기를 눌러도 상세를 함께 닫지 않는다.
    if (phoneCovered) return false;
    setOpen(false);
  });
  useBackStep(stockDetailOpen && !phoneCovered, 2, () => setView({ kind: 'list' }), true);
  useBackStep(chapterPanel != null, phoneCovered ? 2 : 1, () => (moreCloser.current ?? closeChapterPanel)(), true);
  const pressChapterPanel = (panel: 'info' | 'test') => {
    if (chapterPanel && testPanelOpen === (panel === 'test')) return (moreCloser.current ?? closeChapterPanel)();
    if (open && (panel !== 'info' || !menuOverStockAvailable)) setOpen(false);
    setScheduleReturn(undefined);
    setChapterPanel(panel);
  };
  // 같은 때 여럿이 오면 가장 중요한 소식을 먼저 열고 그 소식에만 신호음을 낸다.
  const quietNews = useRef(new Set<string>());
  const [notification, setAlert] = useState<(TopAlertItem & { day?: number; lifeKey?: string }) | null>(null);
  const lifeChoices = chapterEdition ? availableLifeCards(game, t) : [];
  const alert = (notification?.day !== undefined && notification.day !== t.day) ||
    (notification?.lifeKey && !lifeChoices.some(card => lifeCardKey(card) === notification.lifeKey))
    ? null : notification;
  const [lifeView, setCard] = useState<(CardShown & { preview?: boolean }) | null>(null);
  const card = chapterPacing && lifeView && !lifeView.preview && lifeView.day !== t.day
    && !isFirstWeekCard(game.account, lifeView) ? null : lifeView;
  const [story, setStory] = useState<string | null>(null);
  /** 장면 캔버스에 실제로 그려진 장면 (SceneCanvas onPainted) */
  const [paintedScene, setPaintedScene] = useState<string>();
  const sceneWait = useRef<{ scene: string; at: number } | null>(null);
  const deciding = useRef(false);
  const decidingStory = useRef(false);
  // 새 판(life-v3)은 생활 카드를 연 때가 아니라 고르거나 닫은 때(X·만료·날짜가 넘어감) 읽음으로 남긴다(2026-12-26).
  // 답하지도 닫지도 않은 채 새로고침하면 그 카드가 다시 열린다. 예전 판(v1·v2)은 지금처럼 여는 순간 읽음이다
  const unreadLifeCard = useRef<string | null>(null);
  const readLifeCard = () => {
    const key = unreadLifeCard.current;
    if (!key) return;
    unreadLifeCard.current = null;
    markSeen(game, key);
  };
  const showLifeCard = (c: CardShown, key = lifeCardKey(c)) => {
    if (isNewStoryMarket(game.world.calendar)) {
      if (unreadLifeCard.current !== key) readLifeCard();
      unreadLifeCard.current = key;
    } else markSeen(game, key);
    setCard(c);
  };
  // 닫는 길은 읽음을 먼저 남기고 창을 내린다. 같은 화면 갱신에서 자동 표시가 닫은 카드를 안 본 카드로 다시 열지 않게 한다
  const closeLifeCard = () => {
    readLifeCard();
    setCard(null);
  };
  useEffect(() => {
    if (unreadLifeCard.current && (!lifeView || lifeCardKey(lifeView) !== unreadLifeCard.current)) readLifeCard();
  }, [lifeView]);
  const [pendingStory, setPendingStory] = useState(false);
  const [employmentError, setEmploymentError] = useState(false);
  const [storyResult, setStoryResult] = useState<{ day: number; text: string } | null>(null);
  const storyCandidates = lifeStoryCardCandidates(game, t);
  const openedStory = storyCandidates.find(details => lifeStoryEventKey(details) === story);
  const nextStory = storyCandidates.find(details => !isLifeStoryDismissed(game, details));
  const storyOpen = story != null && (!!openedStory || pendingStory);
  const lifeCardExpired = chapterEdition && !!card?.pending && !card.preview &&
    !lifeChoices.some(candidate => candidate.key === card.key);
  const weekendAppointment = weekendOpen ? blindDateWeekend(game, t) : undefined;
  const jobView = employmentForGame(game, t);
  const weekendActivities = weekendOpen ? bundleWeekendOptions(game, t) : [];
  const weekendWork = weekendOpen && jobView?.canWorkWeekend
    ? { place: 'weekend-work' as const, art: officeArt, cost: 0, minutes: EMPLOYMENT_RULES.overtimeMinutes, affordable: true }
    : undefined;
  // 친구가 시작해 둘 다 받은 주식 1주 (V3-3). 받은 것은 joinQ에 차례로, 띄운 카드는 join
  const [join, setJoin] = useState<JoinShown | null>(null);
  const joinQ = useRef<(JoinShown & { alerted?: boolean })[]>([]);
  const [fork, setFork] = useState<ForkShown | null>(null);
  const [choice, setChoice] = useState<
    | { receipt: ChoiceReceipt; phase: 'result'; shown: PlaceResultShown }
    | { receipt: ChoiceReceipt; phase: 'arrival' | 'payment'; start: number }
    | { receipt: ChoiceReceipt; phase: 'clock' | 'waiting'; shown?: PlaceResultShown; start: number; scene: string; opt: ReturnType<typeof storyPropOptions>; place: string; completion?: RecoveryCompletion }
    | null
  >(null);
  const [eveningDay, setEveningDay] = useState<number | null>(() => shiftScene?.kind === 'shopShift' ? shiftScene.receipt.to.day : null);
  const eveningRequested = eveningDay === t.day;
  const eveningPending = recoverySaving || driveSaving;
  const eveningButton = useRef<HTMLButtonElement>(null);
  const eveningFocus = useRef<'entry' | 'sleep' | null>(null);
  const { cue: playEveningCue, stop: stopEveningCue } = usePanelSound();
  useLayoutEffect(() => {
    if (!eveningRequested || activeSideJob || driveReceipt || shiftScene) stopEveningCue();
  }, [eveningRequested, activeSideJob, driveReceipt, shiftScene, stopEveningCue]);
  const playReceiptCompletion = useCallback((receipt: ChoiceReceipt, completion?: RecoveryCompletion) => {
    if (completion) playEveningCue(completion.cue);
    if (receipt.cash > 0) {
      if (completion) playOnce('income', completion.incomeKey);
      else play('income');
    }
  }, [playEveningCue]);
  // 보고 있는 동안은 "마지막으로 본 때"를 고쳐 두고, 가끔 저장한다
  useEffect(() => {
    if (!document.hidden && !away && !anim && !choice && !raceOpen && !shiftBusy) touch(game, t);
  }, [t, away, anim, choice, raceOpen, shiftBusy, game]);
  const [askNotify, setAskNotify] = useState(() => devFlags.includes('notify'));
  const crossedSettlement = useRef<DayRecord | undefined>(undefined);
  const [settle, setSettle] = useState<DayRecord | null>(null);
  const audioKey = `${runId ?? game.account.startDay}:${game.life?.chapter ?? 0}`;
  const playShiftCompletion = useCallback((kind: SideJobKind, receipt: ChoiceReceipt) => {
    if (kind === 'designatedDrive') {
      if (receipt.cash > 0) play('income');
    }
    else playReceiptCompletion(receipt, { cue: 'shopClose', incomeKey: `recovery-work:${audioKey}:${receipt.to.day}` });
  }, [audioKey, playReceiptCompletion]);
  useLayoutEffect(() => {
    // 장면 도중 다시 열기에서도 이미 확정된 수입의 소리를 다시 내지 않는다.
    if (activeSideJob || shiftScene || !completedShiftSound.current) return;
    const { kind, receipt } = completedShiftSound.current;
    completedShiftSound.current = undefined;
    if (!document.hidden) playShiftCompletion(kind, receipt);
  }, [activeSideJob, driveReceipt, pendingShopDay, shopResultOpen, shiftScene, playShiftCompletion]);
  const finishShiftScene = useCallback(() => {
    if (!shiftScene) return;
    if (!shiftScene.elapsedMs) completedShiftSound.current = shiftScene;
    if (shiftScene.kind === 'shopShift') setShopResultOpen(true);
    setShiftScene(undefined);
  }, [shiftScene]);
  useLayoutEffect(() => {
    if (!settle) return;
    const crisis = game.account.recovery && settle.cash < 0 && settle.total <= 0 &&
      (game.account.recovery.phase !== 'repaying' ||
        recoveryCloseEvent(game, settle)?.kind === 'bankrupt');
    playOnce(crisis ? 'recoverySettle' : 'settle', `settle:${audioKey}:${settle.day}`);
  }, [settle, audioKey, game]);
  const beforeSettlement = useRef<HTMLElement | null>(null);
  const restoreSettlementFocus = useRef(false);
  const sceneControls = useRef<HTMLDivElement>(null);
  // 결산 카드 미리보기는 화면 확인 주소에서 연다.
  // -card(-share도): 결산 위에 미리보기, -note-diary-card: 일기의 맨 위 하루 미리보기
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
  // 수첩·설정·친구가 열려도 배속 버튼의 자리를 유지한다.
  const showSpeed = !chapterEdition && !anim && !open;
  // 다음 소식까지 감기 (fastForward.ts): 감는 동안 장면은 누른 때 그대로 두고 옅게 덮고, 위쪽 시계만 빨리 돈다(장소 자리에 ▶▶)
  const [ffShow, setFfShow] = useState<FfShow | null>(null);
  /** 감기가 끝난 때 (옅은 덮개가 걷힌다) */
  const ffOut = useRef(-1e9);
  /** 눌러서 멈춘 때 (그 누름이 ▶▶| 단추였으면 다시 감지 않는다) */
  const ffStopped = useRef(-1e9);
  /** 지켜보기 (새 판, watch.ts): 여러 날에 걸친 진행과 지금 넘기는 한 구간 */
  const watching = useRef<Watching | null>(null);
  const watchSeg = useRef<{ from: GameTime; limit: GameTime; why: WatchWhy } | null>(null);
  const [watchOn, setWatchOn] = useState(false);
  /** 끝난 지켜보기의 결과 한 줄. 다른 창이 다 닫히면 위쪽 알림으로 */
  const [watchDone, setWatchDone] = useState<string | null>(null);
  const ffFinishRef = useRef<(stopped: boolean) => void>(() => {});
  const endWatchRef = useRef<() => void>(() => {});
  const activeGuide = guideLine;
  useEffect(() => {
    if (missedCareerFact(game, t) || bundleMissedFacts(game, t).length) void save(game);
  }, [game, t]);
  const guideCovered = eveningRequested || weekendOpen || raceOpen || shiftBusy || storyOpen || choice || anim || away || shown || card || settle || fork || askNotify || cardPv || join || note || settings || fw || chapterPanel || coaching || ffShow;
  const viewingStock = open && view.kind === 'stock';
  // 폰을 연 횟수
  useEffect(() => {
    if (!open) return;
    game.guide.opens += 1;
    save(game);
  }, [open, game]);
  const watched = useRef(t);
  const prev = useRef(t);
  const returnToCurrentTime = useCallback((woke?: Woke) => {
    const at = tick(game);
    const back = returnAway(game, at, woke);
    if (back) {
      // 비운 동안의 기사는 요약과 뉴스 탭으로 읽고, 장면은 돌아온 시각에서 이어 간다.
      watched.current = at;
      prev.current = at;
      setQueue([]);
      quietNews.current.clear();
      const weekend = weekendAway.current ?? weekendAwayFor(game, at);
      weekendAway.current = null;
      setAway(current => {
        if (current && (!current.weekend || at.day === current.from.day + 1)) return current;
        if (weekend && at.day === weekend.from.day + 1) return weekend;
        return back;
      });
    }
    setT(at);
  }, [game]);
  useEffect(() => {
    const visibility = () => {
      if (resultShowing.current !== null || raceOpen || raceSummaryOpen || shiftBusy || deciding.current || game.activeSideJob || game.designatedDrive || pendingSideJobScene(game)) return;
      if (document.hidden) {
        // 넘기는 중이면 그 자리에서 끝낸 뒤 멈춘다 (지켜보기는 거기까지 보낸다)
        if (game.ff) ffFinishRef.current(true);
        endWatchRef.current();
        pauseClock(game);
        save(game);
        return;
      }
      returnToCurrentTime(wakeClock(game));
    };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [game, raceOpen, raceSummaryOpen, shiftBusy, returnToCurrentTime]);
  const sceneBusy = !!(weekendOpen || raceOpen || shiftBusy || choice || anim || away || open || note || settings || fw || chapterPanel || shown || alert || card || settle || fork || askNotify || cardPv || join || ffShow || readyNews.length);
  const nextLife = nextCard(game, t, chapterEdition);
  const showLifeAlert = (card: CardShown) => {
    const key = lifeCardKey(card);
    if (game.seen.includes(lifeAlertKey(card)) || !availableLifeCards(game, now(game)).some(candidate => candidate.key === card.key)) return false;
    markSeen(game, lifeAlertKey(card));
    setAlert({
      lifeKey: key, tag: '생활', life: true, title: cardText(card, id => stockOf(id).name).title,
      open: () => openScheduledLife(key, false),
    });
    return true;
  };
  const latestEmployment = game.account.employment?.history.at(-1);
  const changedEmployment = latestEmployment && latestEmployment.age === game.life?.age &&
    morningAfterRetireOffer(latestEmployment) === t.day ? latestEmployment : undefined;
  const employmentMorning = changedEmployment?.mode === 'employed' ? `${changedEmployment.employer.name}로 첫 출근을 했다.`
    : changedEmployment?.mode === 'unemployed' ? EMPLOYMENT_COPY.firstMorningOff : undefined;
  // 희망퇴직으로 나간 다음 날은 일어나자마자(07:00) 맞는 아침이다. 다른 퇴사·이직은 프리장이 열릴 때부터.
  const employmentFrom = changedEmployment?.retireOffer ? TIME.wakeMinute : TIME.preOpen;
  const followUp = (t.minute < TIME.afterClose ? (t.minute >= employmentFrom ? employmentMorning : undefined) ??
    (t.minute >= TIME.preOpen ? lifeFollowUp(game.account, t.day) : undefined) : undefined) ?? recoveryMorning(game, t);
  const followUpId = `life-follow-up:${t.day}`;
  const sawFollowUp = game.seen.includes(followUpId) || game.seen.includes(`dinner-follow-up:${t.day}`);
  const [followUpDay, setFollowUpDay] = useState<number | null>(null);
  const visibleFollowUp = !sceneBusy && !nextLife && followUpDay === t.day ? followUp : undefined;
  useEffect(() => {
    if (!followUp || sceneBusy || nextLife || document.hidden || sawFollowUp) return;
    markSeen(game, followUpId);
    setFollowUpDay(t.day);
  }, [game, followUp, followUpId, sceneBusy, nextLife, sawFollowUp, t]);
  useEffect(() => {
    if (followUpDay === null) return;
    const id = window.setTimeout(() => setFollowUpDay(null), 12_000);
    return () => window.clearTimeout(id);
  }, [followUpDay]);

  const firstDayPhase = t.day === game.account.startDay ? game.firstDayPhase : undefined;
  const firstDayNews = shown && firstDayPhase === 'rumor' && !shown.preview && shown.entry.item.id === firstDayRumor(game)?.item.id;
  const firstDayDinner = firstDayPhase === 'dinner' && t.minute >= COWORKER_DINNER_MINUTE
    ? game.account.cards.find((c) => c.card === COWORKER_DINNER_ID && c.day === t.day)
    : undefined;
  useEffect(() => {
    if (!game.firstDayPhase) return;
    if (!firstDayPhase) {
      setFirstDayPhase(game, undefined);
      return;
    }
    if (sceneBusy || document.hidden || t.minute < TIME.preOpen) return;
    if (firstDayDinner && (!firstDayDinner.pending ||
      (chapterEdition && game.seen.includes(lifeCardKey(firstDayDinner))))) {
      setFirstDayPhase(game, 'settle');
      setT(now(game));
      return;
    }
    if (firstDayPhase === 'dinner' && t.minute >= COWORKER_DINNER_MINUTE) return;
    if (firstDayPhase === 'settle' && t.minute >= TIME.afterClose) return;

    const id = window.setTimeout(() => {
      const current = now(game);
      if (document.hidden || current.day !== game.account.startDay || game.firstDayPhase !== firstDayPhase) return;
      const moveTo = (phase: Game['firstDayPhase'], minute?: number) => {
        const at = setFirstDayPhase(game, phase, minute);
        watched.current = at;
        setT(at);
      };
      if (firstDayPhase === 'work' || firstDayPhase === 'rumor') {
        // 오래 닫아 둔 채 저녁이 됐으면 지나간 소식을 다시 끼워 넣지 않는다.
        const entry = current.minute < COWORKER_DINNER_MINUTE && firstDayRumor(game);
        if (!entry) return moveTo(undefined);
        moveTo('rumor', entry.item.minute);
        setQueue([entry]);
      } else if (firstDayPhase === 'trade' || firstDayPhase === 'dinner') {
        moveTo('dinner', COWORKER_DINNER_MINUTE);
      } else {
        moveTo('settle', TIME.afterClose);
      }
    }, firstDayPhase === 'dinner' || firstDayPhase === 'trade' ? 800 : 300);
    return () => window.clearTimeout(id);
  }, [game, t, sceneBusy, firstDayPhase]);
  useEffect(() => {
    const p = watched.current;
    watched.current = t;
    // 첫날에는 이 흐름의 속보만 띄운다. 주가와 뉴스 탭의 시세·이력은 원래 세상을 따른다.
    if (firstDayPhase && firstDayPhase !== 'settle') return;
    // 다음 소식까지 감는 중: 멈출 자리가 첫 소식이라 그사이 소식은 없다. 멈출 때 그 분의 소식을 띄운다(ffFinish)
    if (game.ff) return;
    // 창을 닫았다 열었거나 잠든 사이(10분 넘게 건너뜀)의 소식은 뉴스 탭에만 쌓인다
    const jumped = t.day !== p.day || t.minute - p.minute > 10;
    if (chapterPacing && (jumped || nextChapterBreakingAt(game, t.day) === undefined)) {
      setQueue(q => q.length ? [] : q);
    }
    if (jumped) return;
    const hidden = document.hidden;
    if (chapterPacing ? !hidden && nextChapterBreakingAt(game, t.day) !== undefined
      : !hidden || !game.lastSeen || !isAway(game.lastSeen.at, t)) {
      const fresh = newsBetween(p, t, game.world);
      if (fresh.length) enqueueNews(fresh);
    }
    if (!chapterEdition) notifyBetween(game, p, t, hidden);
  }, [t]);
  // 닫아 둔 동안의 알림 (V3-5, push.ts): 이 기기의 웹 푸시 구독을 맞추고, 시계·보유 종목이 바뀌면 알림 계획을 다시 올린다
  useEffect(() => chapterEdition ? undefined : startPush(game), [game]);
  useEffect(() => { if (!chapterEdition) pushTick(game); }, [t, game]);
  const settleOverCard = chapterEdition && !!card && !card.preview && card !== firstDayDinner;
  // 자동 팝업은 한 번에 하나씩 열고, 표시할 때 읽음·소리·대기열을 갱신한다.
  useEffect(() => {
    if (document.hidden || exitConfirmOpen || eveningRequested || weekendOpen || raceOpen || shiftBusy || storyOpen || pendingStory || choice || prev.current.day < t.day || anim || away || shown || alert || (card && !settleOverCard) || settle || fork || askNotify || cardPv || join) return;
    const priorBankruptcy = unreadBankruptcyClose(game, t);
    const showSettlement = () => {
      const record = priorBankruptcy ?? dueSettlement(game, t, crossedSettlement.current);
      if (!record) return false;
      if (!priorBankruptcy || record.day === crossedSettlement.current?.day) crossedSettlement.current = undefined;
      if (chapterEdition) beforeSettlement.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setSettle(record);
      return true;
    };
    // 저녁 생활 카드가 열린 채 20시가 되면 시계는 그대로 가고, 결산을 카드 위에 띄운다(UI 2, 2026-12-25).
    // 카드는 고른 상태 그대로 뒤에 남고, 결산을 닫으면 같은 카드와 초점으로 돌아온다. 카드를 저장하는 중이면 끝난 뒤에 띄운다.
    if (card) {
      const deadline = game.life?.deadline;
      if (deciding.current || decidingStory.current || resultShowing.current !== null || placingOrder.current || ordering || !deadline ||
        note || settings || fw || chapterPanel || ffShow || compareTime(now(game), deadline) >= 0) return;
      showSettlement();
      return;
    }
    // Reopen articles from older saves until dismissed, even after a reload.
    const arrival = game.dailyArrival;
    if (arrival && (arrival.at.day !== t.day || t.minute >= TIME.afterClose)) {
      game.dailyArrival = undefined;
    } else if (arrival && t.minute >= arrival.at.minute && !open && !chapterPanel && !note && !settings && !fw && !ffShow) {
      const articles = arrival.articles ?? (arrival.kind === 'news' ? [arrival.id] : []);
      const nextArticle = articles[0];
      if (arrival.kind === 'story') {
        const candidate = storyCandidates.find(c => c.id === arrival.id);
        game.dailyArrival = nextArticle ? { kind: 'news', at: arrival.at, id: nextArticle, articles } : undefined;
        if (candidate && (!chapterEdition || !isLifeStoryDismissed(game, candidate))) {
          setEmploymentError(false);
          play('life');
          setStory(lifeStoryEventKey(candidate));
          return;
        }
      }
      if (nextArticle) {
        const item = sourceDayNews(game.world, t.day).find(n => n.id === nextArticle && n.minute <= t.minute);
        if (item) {
          game.dailyArrival = { kind: 'news', at: arrival.at, id: nextArticle, articles };
          const entry = { day: t.day, item };
          const cue = game.seen.includes(item.id) ? undefined : newsCue(entry, game.account, t, game.world);
          recordDex(game, entry);
          markSeen(game, item.id);
          setShown({ entry, cue, automatic: true });
          return;
        }
      }
      game.dailyArrival = undefined;
    }
    // 갈림길: 고를 때까지 (폰이 열려 있어도 카드로)
    const f = chapterEdition ? undefined : pendingFork(game.account);
    if (f) {
      play('life');
      setFork(f);
      return;
    }
    // 친구가 시작했다: 받은 날 값으로 1주가 바로 계좌에 들어오고(서버에는 받았다고 알린다), 카드로 알린다.
    // 폰이 열려 있으면 위쪽 알림 한 줄(받은 종목은 보유 목록 맨 위에), 알림을 놓치면 폰을 닫을 때 카드로
    for (const j of social.joins()) {
      if (joinQ.current.some((q) => q.j.id === j.id)) continue;
      const price = receiveStock(game.account, game.world, t, j.stock);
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
    if (!firstDayTrial && !firstDayPhase && !activeGuide && !guideCovered && !viewingStock) {
      const notice = pendingWorldNotice(game);
      if (notice) {
        markWorldNoticeShown(game);
        setGuideLine(notice);
        return;
      }
    }
    // 신용 반대매매가 된 날: 폰이 닫혀 있어도 주식 알림 한 줄(credit.ts). 누르면 내 주식
    const mc = unseenMarginCall(game, t);
    if (mc) {
      markSeen(game, mc.key);
      play('marginCall');
      haptic();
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
    // 가진 종목의 장중 급등락(±10%·상하한가): 종목마다 거래일에 한 번. 오늘 손익이 튀고, 누르면 그 종목(bigReactions.ts)
    const move = unseenBigMove(game, t);
    if (move) {
      move.keys.forEach(key => markSeen(game, key));
      const { limit, change, stock } = move.quote;
      if (limit) haptic();
      bumpToday();
      setAlert({
        tag: limit ? LIMIT_NAME[limit] : change > 0 ? '급등' : '급락',
        tone: change > 0 ? 'up' : 'down',
        title: `${stock.name} ${pct(change)}`,
        open: () => {
          setAlert(null);
          setOpen(true);
          setTab('mine');
          setView({ kind: 'stock', id: move.stock });
        },
      });
      return;
    }
    const showNews = () => {
      const first = readyNews[0];
      if (!first) return false;
      let entry = first;
      const audible = chapterPacing || !quietNews.current.has(entry.item.id);
      if (audible) {
        entry = readyNews[strongest(readyNews, game.account, t, game.world)]!;
        if (!chapterPacing) for (const other of readyNews) if (other !== entry) quietNews.current.add(other.item.id);
      }
      if (chapterPacing && !recordChapterBreaking(game, entry, now(game))) return false;
      quietNews.current.delete(entry.item.id);
      setQueue(items => items.filter(item => item.item.id !== entry.item.id));
      const cue = audible && !game.seen.includes(entry.item.id) ? newsCue(entry, game.account, t, game.world) : undefined;
      markSeen(game, entry.item.id);
      recordDex(game, entry);
      setShown({ entry, cue, automatic: chapterPacing });
      return true;
    };
    // 새 판은 그 시각의 장면이 캔버스에 실제로 그려진 뒤에 이야기·생활 카드를 연다. 19:00 집 카드 뒤에 퇴근길 골목이 남지 않게 한다.
    // 기다리는 동안은 차례 뒤의 소식을 먼저 열지 않는다(true로 멈추고, 그림이 그려지면 onPainted로 다시 본다).
    // 느린 망에서 그림 받기가 카드의 시각 창을 다 쓰지 않게, 한 장면을 SCENE_WAIT_MS까지만 기다리고 연다(2026-12-26)
    const liveScene = live.current.sceneName;
    const sceneDrawn = !isNewStoryMarket(game.world.calendar) || paintedScene === liveScene;
    if (sceneDrawn || sceneWait.current?.scene !== liveScene) sceneWait.current = null;
    const sceneShown = () => {
      if (sceneDrawn) return true;
      sceneWait.current ??= { scene: liveScene, at: performance.now() };
      return performance.now() - sceneWait.current.at >= SCENE_WAIT_MS;
    };
    const showStory = () => {
      if (!nextStory || open || note || settings || chapterPanel || ffShow) return false;
      if (!sceneShown()) return true;
      sceneWait.current = null;
      setEmploymentError(false);
      play('life');
      setStory(lifeStoryEventKey(nextStory));
      return true;
    };
    const showLife = () => {
      const c = firstDayDinner?.pending && (!chapterEdition || !game.seen.includes(lifeCardKey(firstDayDinner)))
        ? firstDayDinner : nextLife;
      if (!c || (open && alerted.current.has(c.key))) return false;
      if (!open && !sceneShown()) return true;
      sceneWait.current = null;
      const openCard = () => {
        if (chapterPacing && !isFirstWeekCard(game.account, c) && now(game).day !== c.day) return;
        setAlert(null);
        showLifeCard(c);
      };
      if (open && chapterEdition && c.pending) {
        if (!showLifeAlert(c)) return false;
      } else if (open) {
        alerted.current.add(c.key); // 알림을 놓치면 폰을 닫을 때 모달로 뜬다
        setAlert({ day: chapterPacing ? t.day : undefined, tag: '생활', life: true, title: cardText(c, id => stockOf(id).name).title, open: openCard });
      } else openCard();
      play('life');
      return true;
    };
    const deadline = game.life?.deadline;
    if (priorBankruptcy && !ordering && !note && !settings && !fw && !chapterPanel && !ffShow) {
      showSettlement();
      return;
    }
    const paused = !!deadline && !!(note || settings || fw || chapterPanel || ffShow || compareTime(now(game), deadline) >= 0);
    const showPopup = { settlement: showSettlement, story: showStory, news: showNews, life: showLife };
    for (const popup of scheduledPopupOrder(deadline && {
      paused,
      ordering: !!ordering,
      urgentStory: !paused && !!ordering && !!nextStory?.priority,
      firstDayCard: nextLife?.day === game.account.startDay && nextLife.card === COWORKER_DINNER_ID,
    })) {
      if (showPopup[popup]()) return;
    }
    // 매도한 종목이 그 뒤 크게 오르면 담백한 한 줄(soldStockRise.ts). 가장 낮은 순위라 지켜보기·감기 중이나
    // 주문·창이 열려 있으면 다음 평상시로 미룬다. 누르면 그 종목
    if (ordering || paused || watching.current || watchDone || game.ff || ffShow || note || settings || fw || chapterPanel) return;
    const rise = unseenSoldRise(game, t);
    if (rise) {
      markSeen(game, rise.key);
      setAlert({
        tag: SOLD_RISE_TAG,
        tone: 'up',
        title: soldRiseText(rise.quote.stock.name, rise.pct),
        open: () => {
          setAlert(null);
          setOpen(true);
          setTab('mine');
          setView({ kind: 'stock', id: rise.stock });
        },
      });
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
      if (l.at < openedAt.current - 60_000 || anim || fw || weekendOpen || raceOpen || raceSummaryOpen) continue;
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
    const id = setTimeout(() => setAlert(null), chapterEdition && alert.life ? 12_000 : 6000);
    return () => clearTimeout(id);
  }, [alert]);
  /** 지난 소식을 다시 본다 (뉴스 탭, 종목 화면, 알림에서) */
  const openNews = (e: NewsEntry, source: { fromNewsTab?: boolean; fromSchedule?: number; returnFocus?: HTMLElement } = {}) => {
    const { fromSchedule } = source;
    if (fromSchedule !== undefined) {
      setScheduleReturn(undefined);
      setChapterPanel(null);
    }
    recordDex(game, e);
    markSeen(game, e.item.id);
    setAlert(null);
    setShown({ entry: e, ...source });
  };

  // 시계: 현실 1초마다 지금 게임 시각으로
  useEffect(() => {
    if (raceOpen || raceSummaryOpen || shiftBusy) return;
    const id = setInterval(() => {
      // 생활 선택의 영수증에서 출발과 도착 사이 소식을 먼저 모은다.
      if (!deciding.current && resultShowing.current === null && !game.designatedDrive && !game.confirmingDesignatedDrive && !pendingSideJobScene(game)) setT(tickPlay(game, !document.hidden));
    }, 1000);
    return () => clearInterval(id);
  }, [game, raceOpen, raceSummaryOpen, shiftBusy]);

  // 02:00 강제 취침: 보고 있는 중에 날이 넘어가면 바로 어두워진다
  useEffect(() => {
    if (choice || exitConfirmOpen || shiftBusy) return;
    const p = prev.current;
    prev.current = t;
    if (weekendDay !== null && weekendDay !== t.day) setWeekendDay(null);
    if (!document.hidden && t.day > p.day && !anim && p.minute >= TIME.afterClose) {
      sleepAway(p);
      sleptFirstDay(p.day);
      setAnim({ t0: performance.now(), u0: 1.6, fromMinute: p.minute, fromDate: game.world.calendar.dateOf(p.day), toDate: game.world.calendar.dateOf(t.day) });
    }
  }, [t, anim, choice, exitConfirmOpen, shiftBusy, weekendDay]);

  // 잠드는 연출이 시작되면 상단 메뉴와 카드 미리보기를 닫는다.
  useEffect(() => {
    if (anim) {
      setNote(null);
      setSettings(null);
      setFw(null);
      setChapterPanel(null);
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
    const stops: (() => void)[] = [];
    const at = (sec: number, f: () => void) => {
      if (sec >= u - 0.05) timers.push(window.setTimeout(f, Math.max(0, (sec - u) * 1000)));
    };
    at(1.6, () => stops.push(play('sleep')));
    at(5.4, () => stops.push(play('dawn')));
    at(7, () => stops.push(playFor('alarm', (anim.end ?? SLEEP_END) - 7)));
    return () => {
      timers.forEach(clearTimeout);
      stops.forEach(stop => stop());
    };
  }, [anim]);

  const retired = !!game.account.retired;
  const employed = isEmployed(game.account);
  // 희망퇴직으로 나간 날은 평소 퇴근 시간표(회사 → 퇴근길 → 집)를 따르고, 「상자 하나」가 열려 있는 동안은 저물녘 회사에 머문다.
  const lastDayOpen = storyOpen && openedStory?.id === RETIRE_OFFER_LAST_DAY;
  const workSchedule = lastDayOpen || onWorkSchedule(game.account, t);
  const sceneAt = lastDayOpen && t.minute >= OFFICE_UNTIL ? { day: t.day, minute: OFFICE_UNTIL - 1 } : t;
  const sceneConditions = conditionsFor(game.account, game.world, sceneAt);
  const cond = !workSchedule ? { ...sceneConditions, place: 'home' as const, placeName: '집' }
    : employed ? sceneConditions : lastWorkdayConditions(sceneConditions, sceneAt.minute);
  const moment = specialMoment(game, t);
  // 선택 연출 동안은 frame에서 출발 장면을 유지한다.
  const variants = sceneVariants(game.account);
  // 회사에서 열린 카드는 열려 있는 동안 책상 자리다. 14:10의 희망퇴직 공고(모니터 그림)가 화장실 칸에 뜨지 않게 한다(cardAtOfficeDesk)
  const openCardId = storyOpen ? openedStory?.id : card && !card.preview ? card.card : undefined;
  const sceneRules = cardAtOfficeDesk(game, cond.place, openCardId) ? deskScenes(SHOWN_SCENES) : SHOWN_SCENES;
  const rule = pickScene(cond, sceneRules, variants, moment);
  // 특별 장면이 실제로 나오면 그날부터 쉬는 날을 센다
  // 그날 처음 나온 특별 장면의 그림과 소품에 표시한 값은 결산 카드의 사진으로 남겨 둔다
  // 다음 소식까지 감는 동안 지나간 특별 장면은 보지 않았으니 남기지 않는다
  useEffect(() => {
    if (moment && rule?.moment && !ffShow) markMoment(game, moment, t.day, { scene: live.current.sceneName, opt: live.current.opt });
  }, [moment, rule, game, t.day, ffShow]);
  const wakeCut = useRef<{ key: string; scene: string }>(undefined);
  /**
   * 갈림길로 바뀐 판의 그림 (디자이너 약속, 그림이 있을 때만. 없으면 지금 장면 그대로):
   * 투룸으로 이사했으면 집 장면은 이름 뒤에 Two, 차를 샀으면 출퇴근 장면은 이름 뒤에 Car를 붙인 판
   */
  const variantScene = (n: string, at: string) => {
    const tail = at === 'home' ? (variants.home === 'tworoom' ? 'Two' : '') : at === 'commute' || at === 'commuteHome' ? (variants.commute === 'car' ? 'Car' : '') : '';
    return tail && (PXScenes[`${n}${tail}`] || hasVariantArt(n, tail, at)) ? `${n}${tail}` : n;
  };
  const homeScene = (n: string) => variantScene(n, 'home');
  /** 잠들기 연출과 경마 뒤의 아침 방: 깨는 날 07:00 집에서 고른 장면과 같다 (비 오는 방, 겨울 새벽 방, 겨울 비 오는 방 K1·K2) */
  const wakeScene = (day: number) => {
    const key = `${day}:${variants.home ?? ''}`;
    if (wakeCut.current?.key !== key) {
      const wake = day >= 0 ? pickScene({ ...conditionsFor(game.account, game.world, { day, minute: TIME.wakeMinute }), place: 'home', placeName: '집' }, SHOWN_SCENES, variants)?.scene : undefined;
      wakeCut.current = { key, scene: homeScene(wake?.startsWith('wakeMorning') ? wake : 'wakeMorning') };
    }
    return wakeCut.current.scene;
  };
  // 집 밖에서 벌어지는 이야기 카드는 열려 있는 동안 그 장소를 띄운다. 거리 카드는 퇴근길과 같은 하늘 규칙의 골목(아침·낮·노을·밤, pickStreetScene)이고,
  // 차 안 판과 특별 장면, 18:35~18:50의 편의점은 쓰지 않는다
  // 생활 카드도 같은 자리 규칙: 집 시간에 열린 바깥 카드는 「동네」 골목(lifeCardPlace)
  const storyPlace = storyOpen ? openedStory?.place : card && !card.preview ? lifeCardPlace(game, card.card, cond.place) : undefined;
  const sceneAfter = (c: TodayConditions) =>
    (storyPlace?.street ? pickStreetScene(c)?.scene : undefined) ?? variantScene(pickScene(c, sceneRules, variants, moment)?.scene ?? 'homeNight', c.place);
  const sceneName = sceneAfter(cond);
  // 노을·아침 골목처럼 시각으로 바뀌는 배경은 20분 앞의 장면을 미리 받아 둔다. 바뀌는 순간 그림이 아직 없으면 이전 그림을 그대로 둔다(drawPixelDesign의 'loading')
  // 20분 뒤에 장소가 바뀌면(퇴근길 → 19:00 집) 바뀐 장소의 장면을 받는다. 집 이야기 카드가 19:00에 뜰 때 뒤가 아직 골목으로 남지 않게 한다
  const soonAt = { day: sceneAt.day, minute: sceneAt.minute + 20 };
  const soonConditions = conditionsFor(game.account, game.world, soonAt);
  const soonScene = sceneAfter(!(lastDayOpen || onWorkSchedule(game.account, soonAt)) ? { ...soonConditions, place: 'home', placeName: '집' }
    : employed ? soonConditions : lastWorkdayConditions(soonConditions, soonAt.minute));
  useEffect(() => { void preparePixelDesign(soonScene); }, [soonScene]);
  const employer = cond.place === 'office' ? currentEmployer(game.account) ?? retireOfferEmployer(game.account) : undefined;
  const place = storyPlace?.label ?? (employer && employer.id !== 'first-office' ? employer.name : rule?.label ?? cond.placeName);
  const canSleep = !anim && !open && !note && !settings && !fw && !chapterPanel && !settle && cond.place === 'home' && t.minute >= TIME.afterClose && settleSeen(game, t);
  const freeEvening = canSleep && !!game.commands && !sceneBusy && !storyOpen && !nextStory && !nextLife &&
    !activeGuide && !coaching && !pendingSideJobScene(game);
  const { sideJob: sideJobTonight, overtime: overtimeTonight } = eveningWorkTonight(game, t.day);
  const canDrive = freeEvening && !overtimeTonight && canDriveTonight(game, t);
  const eveningOptions: readonly RecoveryAction[] = retired ? ['shopShift', 'budgetWeek'] : game.account.cash < 0 ? ['budgetWeek'] : [];
  const recoveryActions = freeEvening ? eveningOptions.filter(action =>
    !(action === 'shopShift' && overtimeTonight) && canChooseRecoveryEvening(game, t, action)) : [];
  const canOvertime = freeEvening && !sideJobTonight && overtimeOfferOpen(t) && jobView?.canOvertime;
  const eveningActions: readonly EveningAction[] = [
    ...(canDrive ? ['designatedDrive' as const] : []),
    ...recoveryActions,
    ...(canOvertime ? ['overtime' as const] : []),
  ];
  const recoveryResult = (freeEvening || eveningRequested && canSleep) ? sameEveningResult(game, t) : undefined;
  const shopResult = !eveningPending && recoveryResult?.kind === 'shopShift' ? recoveryResult : undefined;
  const eveningAvailable = chapterEdition && (eveningActions.length > 0 || !!recoveryResult);
  const eveningOpen = eveningRequested && canSleep && (eveningAvailable || eveningPending) &&
    !choice && !driveReceipt && !shiftScene && !activeSideJob && pendingShopDay === undefined;
  const shownShopResult = pendingShopResult ?? (eveningOpen ? shopResult : undefined);
  useLayoutEffect(() => {
    if (eveningDay === null || eveningPending || choice || shiftScene || eveningOpen) return;
    if (canSleep && !sceneBusy) eveningFocus.current = 'sleep';
    setEveningDay(null);
  }, [eveningDay, eveningPending, choice, shiftScene, eveningOpen, canSleep, sceneBusy]);
  useLayoutEffect(() => {
    if (eveningDay !== null || !eveningFocus.current) return;
    const target = eveningFocus.current === 'entry' ? eveningButton.current ?? sleepButton.current : sleepButton.current;
    eveningFocus.current = null;
    target?.focus({ preventScroll: true });
  }, [eveningDay]);
  // 출근하기: 아침 07:00~08:00, 누르면 08:00(프리장이 열리는 때)으로 (사용자 결정 2026-11-16. 누르지 않으면 시간이 그대로 흐른다)
  const canWork = !anim && !away && !open && !note && !settings && !fw && !chapterPanel && canGoToWork(t);
  // 지켜보기(watch.ts): 주식을 들고 있는 거래일 08:00~20:00, 장면 버튼 자리(시안 A안)
  const watchButton = !watchOn && !sceneBusy && !storyOpen && !eveningRequested && canWatch(game, t);
  const life = game.life;
  const workLabel = !employed ? '하루 시작하기' : life?.age === 55 && t.day === life.deadline.day ? '마지막 출근' : '출근하기';
  const announcement = chapterEdition && life && game.commands && !firstDayPhase ? nextPublicAnnouncement(game.world, t) : undefined;
  const openAnnouncementStock = (id: string) => {
    if (phoneCovered && view.kind === 'stock' && view.id === id) closeChapterPanel();
    else {
      setOpen(true);
      setTab('mine');
      setView({ kind: 'stock', id });
    }
    requestAnimationFrame(() => {
      sceneControls.current?.querySelector<HTMLButtonElement>('.stock-detail .trade-header button')?.focus({ preventScroll: true });
    });
  };

  // 선택·빠르게 감기 중에는 실제 보이는 출발 장면을 따라간다.
  const startingChoice = choice?.phase === 'clock' ? choice : undefined;
  const audioMinute = anim?.work ? anim.fromMinute : ffShow?.from ?? startingChoice?.receipt.from.minute ?? t.minute;
  const audioDay = startingChoice?.receipt.from.day ?? t.day;
  const audioScene = ffShow?.scene ?? startingChoice?.scene ?? sceneName;
  const weather = audioMinute === t.minute && audioDay === t.day ? cond.weather
    : conditionsFor(game.account, game.world, { day: audioDay, minute: audioMinute }).weather;
  const weekendPlace = away?.weekendPlace;
  const weekendMusic = weekendPlace === 'home' || weekendPlace === 'park';
  const special = !anim && !choice && !ffShow && !away && !raceOpen && !shiftBusy && !weekendOpen &&
    moment && moment !== 'marginCall' && moment !== 'bankrupt' && moment !== 'rebuy' && rule?.moment ? moment : undefined;
  const sceneSong = !workSchedule && audioMinute >= TIME.preOpen ? 'home' : songAt(audioMinute);
  const gameSong = raceOpen ? 'racecourse'
    : !anim && chapterPanel === 'info' && wardrobeShopOpen ? 'boutique'
    : away && !raceSummaryOpen ? (weekendMusic ? 'weekend' : 'home')
    : sceneSong;
  useMusic({
    song: anim && !anim.work ? null : gameSong,
    duck: !!((weekendOpen && !raceOpen) || raceSummaryOpen || storyOpen || shown || card || settle || fork || join || shiftScene),
    ctx: {
      day: audioDay,
      minute: audioMinute,
      car: audioScene.endsWith('Car') || !!anim?.work && variants.commute === 'car',
      rain: weather === 'rain',
      snow: weather === 'snow',
      bad: audioScene.endsWith('Bad') || special === 'bigLoss' || moment === 'marginCall',
      settling: !!settle,
    },
    // 월급을 보여 주는 기존 장면에서는 입금 소절 하나가 금액 표시를 맡는다.
    stinger: special ? { id: special, key: `${special}:${t.day}` } : undefined,
  });

  const chapterDate = chapterEdition ? gameCalendarDate(game.world.calendar, t) : undefined;

  // 그릴 때마다 읽는 값 (12장/초로 그리므로 React 상태 대신 ref로)
  const live = useRef({ sceneName, opt: undefined as ReturnType<typeof storyPropOptions>, clock: '', place: '', anim, homeScene, wakeScene, ff: ffShow });
  live.current = {
    sceneName,
    opt: moment && rule?.moment ? storyPropOptions(game, t, moment, sceneName) : undefined,
    homeScene,
    wakeScene,
    clock: formatMinute(t.minute),
    place: `${clockDateLabel(chapterDate ?? cond.date)} · ${place}`,
    anim,
    ff: ffShow,
  };

  useEffect(() => {
    if (!choice || choice.phase === 'result') return;
    if ((choice.phase === 'clock' || choice.phase === 'waiting') && choice.shown) {
      const { receipt, shown, completion } = choice;
      let active = true;
      let fallback: number | undefined;
      const present = () => {
        if (!active) return;
        active = false;
        clearTimeout(fallback);
        setChoice({ phase: 'result', receipt, shown });
        if (receipt.cash < 0) play('payment');
        else playReceiptCompletion(receipt, completion);
      };
      const ready = preparePixelDesign(shown.dest?.scene ?? choice.scene);
      const delay = choice.phase === 'clock' ? Math.max(0, choice.start + CHOICE_CLOCK_MS - performance.now()) : 0;
      const timer = window.setTimeout(() => {
        fallback = window.setTimeout(present, 1000);
        void ready.then(present, present);
      }, delay);
      return () => {
        active = false;
        clearTimeout(timer);
        clearTimeout(fallback);
      };
    }
    const duration = choice.phase === 'clock' ? CHOICE_CLOCK_MS : choice.phase === 'payment' ? CHOICE_PAYMENT_MS : 0;
    const destination = choice.phase !== 'payment' && choice.receipt.cash < 0 ? preparePixelDesign(live.current.sceneName) : undefined;
    let active = true;
    let fallback: number | undefined;
    const showPayment = () => {
      if (!active || document.hidden) return;
      active = false;
      clearTimeout(fallback);
      setChoice({ receipt: choice.receipt, phase: 'payment', start: performance.now() });
      play('payment');
    };
    const id = window.setTimeout(() => {
      if (!destination || document.hidden) {
        if (choice.phase === 'clock') playReceiptCompletion(choice.receipt, choice.completion);
        setChoice(null);
        return;
      }
      // 그림이 준비되면 바로 표시하되, 느린 로드가 결산이나 다음 조작을 막지 않게 한다.
      fallback = window.setTimeout(showPayment, 650);
      void destination.then(showPayment, showPayment);
    }, Math.max(0, choice.start + duration - performance.now()));
    const hide = () => {
      if (!document.hidden) return;
      active = false;
      setChoice(null);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      active = false;
      clearTimeout(id);
      clearTimeout(fallback);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [choice, playReceiptCompletion]);

  const clockRef = useRef<HTMLSpanElement>(null);
  const placeRef = useRef<HTMLSpanElement>(null);
  const dateRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!chapterDate || anim || choice || ffShow) return;
    // Keep the HUD in sync with the schedule even between canvas frames.
    // 자리 글도 시각과 같은 분에 바꾼다. 19:00에 집 카드가 열리는 분에 그림 틀을 기다리면 시계만 19:00이고 자리는 「퇴근길」로 남았다
    if (clockRef.current) clockRef.current.textContent = formatMinute(t.minute);
    if (placeRef.current) placeRef.current.textContent = shortPlace(place);
    if (dateRef.current) dateRef.current.textContent = clockDateLabel(chapterDate);
  }, [chapterDate, t.minute, place, anim, choice, ffShow, raceOpen]);
  const ffRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const zRef = useRef<HTMLDivElement>(null);
  const cut = useRef({ name: '', at: -1e9 });
  const lossIntro = useRef({ ready: false, day: -1, visibleMs: 0, lastFrame: null as number | null });
  useEffect(() => {
    if (sceneName !== 'specialBigLoss') return;
    let current = true;
    void preparePixelDesign(sceneName).then(() => { if (current) lossIntro.current.ready = true; });
    return () => {
      current = false;
      lossIntro.current.ready = false;
    };
  }, [sceneName]);

  const frame = (ms: number): Frame => {
    const L = live.current;
    const a = L.anim;
    let name = L.sceneName;
    let opt: unknown = L.opt;
    let clock = L.clock;
    let placeText = L.place;
    let animatedDate: string | undefined;
    let ff = false;
    let zn = 0;
    const dest = choice && 'shown' in choice ? choice.shown?.dest : undefined;
    if (dest) {
      name = dest.scene;
      opt = undefined;
      placeText = `${clockDateLabel(chapterDate ?? cond.date)} · ${dest.label}`;
    }
    if (choice?.phase === 'clock') {
      const f = Math.max(0, Math.min(1, (ms - choice.start) / CHOICE_CLOCK_MS));
      // 어두운 막이 걷히기 전에 도착 장면을 그린다.
      if (f < .8) {
        name = choice.scene;
        opt = choice.opt;
        placeText = choice.place;
      }
      const at = advance(choice.receipt.from, choice.receipt.minutes * f);
      clock = formatMinute(at.minute);
      if (chapterEdition) animatedDate = gameCalendarDate(game.world.calendar, at);
      cut.current = { name, at: -1e9 };
    } else if (choice) {
      clock = formatMinute(choice.receipt.to.minute);
      cut.current = { name, at: -1e9 };
    } else if (L.ff && !a) {
      // 다음 소식까지 감기: 누른 때의 장면 그대로, 시계만 지금 감긴 자리
      name = L.ff.scene;
      opt = L.ff.opt;
      placeText = L.ff.place;
      const at = now(game);
      clock = formatMinute(at.minute);
      if (chapterEdition) animatedDate = gameCalendarDate(game.world.calendar, at);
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
        opt = undefined;
        placeText = `${clockDateLabel(a.fromDate)} · 출근길`;
        const f = u < 0.9 ? 0 : u > 2.6 ? 1 : (u - 0.9) / 1.7;
        clock = formatMinute(a.fromMinute + Math.round(f * (TIME.preOpen - a.fromMinute)));
        ff = u >= 0.9 && u <= 2.8;
      }
      cut.current = { name, at: -1e9 };
    } else if (a) {
      const u = a.freeze ?? a.u0 + (ms - a.t0) / 1000;
      const morning = u >= 5.4;
      name = morning ? L.wakeScene(game.world.calendar.indexOf(a.toDate)) : L.homeScene('homeNight');
      opt = undefined;
      // 위쪽 시계: 잠든 시각에서 다음 날 07:00까지 빨리 감긴다
      const wake = 24 * 60 + TIME.wakeMinute;
      const f = u < 2.4 ? 0 : u > 6.2 ? 1 : (u - 2.4) / 3.8;
      const m = Math.min(wake, a.fromMinute + Math.round((f * (wake - a.fromMinute)) / 10) * 10);
      if (u < 7) {
        clock = formatMinute(m);
        placeText = `${clockDateLabel(m < 24 * 60 ? a.fromDate : a.toDate)} · 집`;
        if (chapterEdition) animatedDate = m === wake || a.fromDate === a.toDate
          ? a.toDate : calendarDateTime(a.fromDate, m).date;
      }
      ff = u >= 2.4 && u <= 6.2;
      zn = u >= 2.4 && u < 5.6 ? 1 + (Math.floor((u - 2.4) / 0.42) % 3) : 0;
      cut.current = { name, at: -1e9 };
    } else {
      // 장면이 바뀌는 순간: 화면이 잠깐 어두워졌다가 밝아진다 (막은 overlay가 부드럽게)
      if (cut.current.name !== name) cut.current = { name, at: cut.current.name ? ms : -1e9 };
    }
    // 그림이 덮여 있거나 탭을 비운 동안은 계좌 화면을 읽는 시간으로 세지 않는다.
    const intro = lossIntro.current;
    if (name === 'specialBigLoss' && intro.ready && !open && !guideCovered && !alert && !activeGuide && !document.hidden && ms - cut.current.at >= SCENE_CUT_MS) {
      if (intro.day !== t.day) {
        intro.day = t.day;
        intro.visibleMs = 0;
        intro.lastFrame = null;
      }
      if (intro.lastFrame != null) intro.visibleMs += Math.min(ms - intro.lastFrame, frameMs() * 2);
      intro.lastFrame = ms;
      if (intro.visibleMs < LOSS_SUMMARY_MS) opt = { ...L.opt, lossSummary: true };
    } else intro.lastFrame = null;
    clockRef.current!.textContent = clock;
    // "12월 31일 목 · 퇴근길" → 첫 줄 시각 옆에 장소(4자까지), 둘째 줄에 날짜·요일 (아이콘 셋과 겹치지 않게, 시안 friends.src.html)
    const dot = placeText.indexOf(' · ');
    placeRef.current!.textContent = L.ff && !a ? '▶▶' : dot < 0 ? '' : shortPlace(placeText.slice(dot + 3));
    placeRef.current!.classList.toggle('ffing', !!L.ff && !a);
    dateRef.current!.textContent = animatedDate ? clockDateLabel(animatedDate) : dot < 0 ? placeText : placeText.slice(0, dot);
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
    const c = (ms - cut.current.at) / SCENE_CUT_MS;
    coverRef.current!.style.opacity = String(c < 1 ? (1 - c) * (cut.current.name.startsWith('wakeMorning') ? 1 : 0.85) : 0);
  };

  /** 첫날 따라 하기: 결산을 본 뒤 잠들면(잠자기·02:00) 끝. 다음 날 아침에 아이콘 안내 */
  function sleptFirstDay(day: number) {
    if (firstDayOn(game) && game.guide.firstDay!.done.includes('settle')) {
      track('firstday-done');
      endFirstDay(game, day);
    }
  }

  const showSleep = (from: GameTime) => {
    track('sleep');
    sleepAway(from);
    weekendAway.current = weekendAwayFor(game, now(game)) ?? weekendAway.current;
    sleptFirstDay(from.day);
    setAnim({ t0: performance.now(), u0: 0, fromMinute: from.minute, fromDate: game.world.calendar.dateOf(from.day), toDate: game.world.calendar.dateOf(from.day + 1) });
    prev.current = now(game);
    setT(prev.current);
  };
  /**
   * 그날 밤 이야기 카드가 남았으면 자지 않고 그 시각까지만 가서 연다. 닫은 뒤 다시 누르면 아침으로(주말 고르기도 그때).
   * 평일 잠자기, 주말 창의 잠자기·주말 자리, 경마장 가기가 모두 이것을 먼저 본다
   */
  const openNightStory = (day: number) => {
    const story = goToNightStory(game, day);
    if (!story) return false;
    setWeekendDay(null);
    watched.current = story;
    prev.current = story;
    setT(story);
    return true;
  };
  const startSleep = (weekendPlace?: WeekendPlace) => {
    const from = goToSleep(game, { day: t.day, weekendPlace,
      weekendAppointment: !!weekendPlace && hasBundleWeekend(game, now(game)) });
    if (from) showSleep(from);
  };
  const chooseWeekend = async (place?: WeekendPlace) => {
    if (decidingStory.current) return;
    setEmploymentError(false);
    if (openNightStory(now(game).day)) return;
    if (place === 'weekend-work') {
      if (!weekendWork) return;
      decidingStory.current = true;
      setPendingStory(true);
      try {
        const receipt = await commitEmployment(game, { kind: 'weekendWork' });
        if (receipt) {
          setWeekendDay(null);
          showSleep(receipt.from);
        } else setEmploymentError(true);
      } catch {
        setEmploymentError(true);
      } finally {
        decidingStory.current = false;
        setPendingStory(false);
      }
      return;
    }
    const bundlePlace = weekendActivities.some(activity => activity.place === place) ? place
      : place === 'home' && !weekendAppointment ? bundleWeekendRest(game, now(game)) : undefined;
    if (!weekendAppointment && !bundlePlace) {
      if (place === 'blind-date' || place === 'blind-date-walk') return;
      setWeekendDay(null);
      startSleep(place);
      return;
    }
    decidingStory.current = true;
    setPendingStory(true);
    try {
      const from = bundlePlace ? await chooseBundleWeekend(game, bundlePlace) : await chooseBlindDateWeekend(game, place);
      if (from) {
        setWeekendDay(null);
        showSleep(from);
      }
    } finally {
      decidingStory.current = false;
      setPendingStory(false);
    }
  };
  const rescheduleWeekend = async () => {
    if (decidingStory.current) return;
    decidingStory.current = true;
    setPendingStory(true);
    try {
      if (await rescheduleBlindDateWeekend(game)) {
        restoreSleepFocus.current = true;
        setWeekendDay(null);
        const text = '다음 주말에 걷기로 일정을 다시 잡았다.';
        if (isNewStoryMarket(game.world.calendar)) {
          const at = now(game);
          showReceipt({ from: at, to: at, minutes: 0, cash: 0 }, undefined, { text });
          return;
        }
        setStoryResult({ day: t.day, text });
      }
      setT(tick(game));
    } finally {
      decidingStory.current = false;
      setPendingStory(false);
    }
  };
  const sleepNow = () => {
    if (deciding.current || shiftBusy || pendingSideJobScene(game)) return;
    const at = now(game);
    if (at.day !== t.day) return;
    setFocusRacePlace(false);
    setEmploymentError(false);
    if (openNightStory(at.day)) return;
    if (canChooseWeekend(game, at) || employmentForGame(game, at)?.canWorkWeekend || blindDateWeekend(game, at) || bundleWeekendOptions(game, at).length) setWeekendDay(at.day);
    else startSleep();
  };
  const takeSideJob = async (kind: SideJobKind) => {
    if (!eveningActions.includes(kind) || !game.commands || deciding.current || decidingStory.current || document.hidden) return;
    const setSaving = kind === 'designatedDrive' ? setDriveSaving : setRecoverySaving;
    deciding.current = true;
    setSaving(true);
    startedSideJob.current = true;
    try {
      if (!await game.commands.beginSideJob(kind, t.day) || !game.activeSideJob) {
        startedSideJob.current = false;
        setT(tick(game));
        return;
      }
      setEveningDay(null);
      setT(game.activeSideJob.from);
    } finally {
      deciding.current = false;
      setSaving(false);
    }
  };
  const confirmDesignatedDrive = async () => {
    if (!driveReceipt || driveSaving || deciding.current || !game.commands) return;
    deciding.current = true;
    setDriveSaving(true);
    try {
      if (!await game.commands.confirmDrive()) return;
      restoreSleepFocus.current = true;
      setDriveReceipt(undefined);
      returnToCurrentTime();
    } finally {
      deciding.current = false;
      setDriveSaving(false);
    }
  };
  const openWeekendRace = () => {
    const at = now(game);
    if (decidingStory.current || at.day !== weekendDay || !canRaceWeekend(game, at)) return;
    // 잠자기와 같이, 그날 밤 이야기 카드가 남았으면 경마장 대신 그 시각까지만 가서 연다
    if (openNightStory(at.day)) return;
    void preparePixelDesign(wakeScene(at.day + 1));
    setRaceDay(at.day);
  };
  const closeWeekendRace = () => {
    const at = tick(game);
    setFocusRacePlace(at.day === raceDay && canRaceWeekend(game, at));
    setRaceDay(null);
    setT(at);
  };
  const commitWeekendRace = async (choice: RaceChoice) => {
    const at = now(game);
    if (at.day !== raceDay || !canRaceWeekend(game, at)) return 'expired' as const;
    const result = await chooseRaceWeekend(game, raceDay, choice);
    if (result) track('sleep');
    return result;
  };
  const finishWeekendRace = (race: RaceResult) => {
    const visit = game.weekendVisit;
    if (!visit) return;
    const arrival = { day: visit.from.day + 1, minute: TIME.wakeMinute };
    prev.current = arrival;
    watched.current = arrival;
    crossedSettlement.current = undefined;
    weekendAway.current = null;
    quietNews.current.clear();
    setQueue([]);
    setAlert(null);
    setAway({ ...visit, weekend: true, race });
    play('settle');
    setWeekendDay(null);
    setRaceDay(null);
    setT(arrival);
  };

  const finishDailyArticle = () => {
    const arrival = game.dailyArrival;
    if (arrival?.kind === 'news' && arrival.id === shown?.entry.item.id) {
      const articles = arrival.articles?.slice(1);
      game.dailyArrival = articles?.[0] ? { kind: 'news', at: arrival.at, id: articles[0], articles } : undefined;
      void save(game);
    }
  };

  /** 출근하기: 08:00으로 넘어가며 출근길을 스쳐 간다. 기기 설정이 움직임 줄이기면 연출 없이 바로 */
  const goWork = (freeze?: number) => {
    const L = live.current;
    const from = goToWork(game);
    if (now(game).minute === from.minute) return; // 이미 08:00이 넘었다
    if (employed) track('work');
    // 지나가는 출근길: 그날 07:35의 출근길 장면(차를 샀으면 차 안 판)
    const at = { day: from.day, minute: 7 * 60 + 35 };
    const r = pickScene(conditionsFor(game.account, game.world, at), undefined, sceneVariants(game.account));
    const commute = variantScene(r?.scene ?? 'morningSubway', 'commute');
    const date = game.world.calendar.dateOf(from.day);
    // 건너뛴 사이의 소식은 창으로 쏟아지지 않고 뉴스 탭에 쌓인다 (잠자기와 같게)
    watched.current = now(game);
    prev.current = now(game);
    setT(prev.current);
    if (!employed || (reducedMotion() && freeze == null)) return;
    setAnim({
      t0: performance.now(),
      u0: 0,
      end: WORK_END,
      freeze,
      fromMinute: from.minute,
      fromDate: date,
      toDate: date,
      work: { from: L.sceneName, opt: L.opt, place: L.place, commute },
    });
  };
  /** 감기를 끝낸다 (다 감았거나 stopped: 눌러서 멈춤). 그 분에 온 소식·카드·결산은 평소처럼 창으로 */
  const ffFinish = (stopped: boolean) => {
    if (watchSeg.current) return watchFinish(stopped);
    const from = game.ff?.from;
    const at = endFastForward(game);
    setFfShow(null);
    if (!at) return;
    if (stopped) ffStopped.current = performance.now();
    ffOut.current = performance.now();
    // 감는 동안은 소식을 모으지 않았다(그사이에는 없다). 멈춘 그 분의 소식이 창으로 뜨게
    if (chapterPacing && from) {
      if (nextChapterBreakingAt(game, at.day) !== undefined) {
        const fresh = newsBetween(from, at, game.world);
        if (fresh.length) enqueueNews(fresh);
      }
      watched.current = at;
    } else watched.current = { day: at.day, minute: at.minute - 1 };
    setT(tick(game));
  };
  ffFinishRef.current = ffFinish;
  /** 지켜보기를 끝낸다. 지난 시간이 있으면 결과 한 줄을 남긴다 */
  const endWatch = (moveAt?: GameTime) => {
    const w = watching.current;
    if (!w) return;
    watching.current = null;
    setWatchOn(false);
    const line = watchResult(game, w, now(game), moveAt);
    if (line) setWatchDone(line);
  };
  endWatchRef.current = endWatch;
  /** 지켜보기 한 구간을 넘긴다: 다음 멈출 자리까지 감기처럼 보여 준다. 넘길 것이 없으면 false */
  const watchGo = () => {
    const w = watching.current;
    if (!w || game.ff) return false;
    const from = tick(game);
    const target = watchTarget(game, from, queue, w);
    if (!target || compareTime(target.at, from) <= 0) return false;
    const minutes = target.at.minute - from.minute;
    track('ff', { why: target.why, minutes, watch: true });
    const quick = reducedMotion();
    startFastForward(game, target.at, quick ? 0 : ffDuration(minutes));
    if (!game.ff) return false;
    watchSeg.current = { from, limit: target.at, why: target.why };
    if (quick) {
      ffFinish(false);
      return true;
    }
    const L = live.current;
    setFfShow({ scene: L.sceneName, opt: L.opt, place: L.place, from: from.minute, t0: performance.now() });
    return true;
  };
  /** 지켜보기 한 구간의 끝 (다 넘겼거나 stopped: 눌러서·다른 창이 떠서 멈춤): 넘긴 자리까지 서버에 보낸다 */
  const watchFinish = (stopped: boolean) => {
    const seg = watchSeg.current!;
    watchSeg.current = null;
    const shownAt = dropFastForward(game);
    setFfShow(null);
    if (stopped) ffStopped.current = performance.now();
    ffOut.current = performance.now();
    const to = !shownAt || compareTime(shownAt, seg.limit) > 0 ? seg.limit : shownAt;
    if (game.commands && compareTime(to, now(game)) > 0) void game.commands.watch(seg.from, to);
    const at = now(game);
    // 넘기는 동안 소식을 모으지 않았다. 멈춘 그 분의 속보가 창으로 뜨게
    if (nextChapterBreakingAt(game, at.day) !== undefined) {
      const fresh = newsBetween(seg.from, at, game.world);
      if (fresh.length) enqueueNews(fresh);
    }
    watched.current = at;
    setT(tick(game));
    // 20:00 결산과 보유와 무관한 속보는 창을 닫으면 이어 간다. 그 밖에는 여기서 끝
    if (stopped || compareTime(at, seg.limit) < 0) endWatch();
    else if (seg.why !== 'settle' && seg.why !== 'breaking') endWatch(seg.why === 'move' ? seg.limit : undefined);
  };
  const startWatch = () => {
    const at = tick(game);
    if (watching.current || game.ff || !canWatch(game, at)) return;
    watching.current = startWatching(game, at);
    setWatchOn(true);
    if (!watchGo()) endWatch();
  };
  /** ▶▶| 다음 소식까지 감기. 감는 중에 누르면 멈춘다. 기기 설정이 움직임 줄이기면 연출 없이 바로 그 시각으로 */
  const ffGo = (freeze?: number) => {
    if (game.ff) return ffFinish(true);
    if (performance.now() - ffStopped.current < 400) return; // 방금 이 단추를 눌러 멈췄다
    const from = tick(game);
    const stop = nextStop(game, from, queue);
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
  const ffBlocks = [anim, away, shown, alert, card, storyOpen, settle, fork, askNotify, cardPv, join, open, note, settings, fw, chapterPanel].map(Boolean);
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
  // 지켜보기를 잇는다: 뜬 창이 다 닫히면 다음 구간, 결산을 닫은 밤에는 잠자기, 아침에는 출근하기(평범한 주말은 월요일로 넘긴다).
  // 새 거래일이 급등락이나 돈이 오가는 날이면, 그날 밤 이야기·약속한 주말이 있으면, 다섯 거래일을 다 보면 끝
  const watchIdle = watchOn && !ffShow && !anim && !away && !open && !note && !settings && !fw && !chapterPanel && !shown && !alert &&
    !card && !settle && !fork && !askNotify && !cardPv && !join && !storyOpen && !pendingStory && !choice && !weekendOpen && !raceOpen &&
    !shiftBusy && !eveningRequested && !exitConfirmOpen && !readyNews.length;
  useEffect(() => {
    const w = watching.current;
    if (!watchIdle || !w || document.hidden) return;
    const at = tick(game);
    if (!heldStocks(game).length || (game.life && compareTime(at, game.life.deadline) >= 0)) return endWatch();
    if (canFastForward(at)) {
      if (!w.days.includes(at.day)) {
        if (watchNewDay(game, w, at) === 'move') return endWatch(at);
        if (moneyDay(game, at.day)) return endWatch();
      }
      if (!watchGo()) endWatch();
      return;
    }
    if (at.minute >= TIME.afterClose) {
      if (!settleSeen(game, at)) return; // 결산 창이 뜰 차례
      if (w.days.length >= WATCH_DAYS || nightStory(game, at) || blindDateWeekend(game, at) || bundleWeekendOptions(game, at).length) return endWatch();
      if (canSleep) startSleep();
      else endWatch();
      return;
    }
    if (moneyDay(game, at.day)) return endWatch();
    if (canGoToWork(at)) goWork();
    else endWatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchIdle, t]);
  // 밤·아침으로 넘어가는 연출 중에 화면을 누르면 그 뒤로 잇지 않는다
  useEffect(() => {
    if (!watchOn || !anim) return;
    const stop = () => endWatch();
    window.addEventListener('pointerdown', stop, true);
    return () => window.removeEventListener('pointerdown', stop, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchOn, anim]);
  // 끝난 지켜보기의 결과: 다른 창과 알림이 없을 때 위쪽 알림 한 줄로
  useEffect(() => {
    if (!watchDone || watchOn || notification || sceneBusy || storyOpen) return;
    setAlert({ tag: '지켜보기', title: watchDone });
    setWatchDone(null);
  }, [watchDone, watchOn, notification, sceneBusy, storyOpen]);
  // 화면 확인용 -ff: 열자마자 ▶▶|를 누른다. -ff50이면 그 감기의 50% 자리에서 멈춘 채 (예: #1010-ff50-still)
  useEffect(() => {
    const f = devFlags.find((x) => /^ff\d*$/.test(x));
    if ((TEST_TOOLS || devMode) && f) ffGo(f.length > 2 ? Number(f.slice(2)) / 100 : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 화면 확인용 -work15: 출근하기를 누르고 1.5초 지점에서 멈춘 연출 (예: #0710-work15-still)
  useEffect(() => {
    const f = devFlags.find((x) => /^work\d+$/.test(x));
    if (f) goWork(Number(f.slice(4)) / 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordReceiptTime = (result: ChoiceReceipt) => {
    if (result.minutes && !firstDayPhase) {
      const fresh = newsDuringChoice(watched.current, result.to, game.world);
      if (fresh.length) enqueueNews(fresh);
    }
    if (result.to.day > result.from.day) crossedSettlement.current = unseenSettle(game, result.from);
    watched.current = result.to;
    setT(result.to);
  };
  const destination = (place?: ResultPlace) => place && { label: place.label, scene: placeSceneName(game, place.scene) };
  const showReceipt = (result: ChoiceReceipt, completion?: RecoveryCompletion, shown?: PlaceResultShown) => {
    recordReceiptTime(result);
    const wind = result.minutes && !reducedMotion();
    if (shown) {
      resultShowing.current = Date.now();
      // 답장이나 그 자리에서 한 일은 카드를 닫아도 읽던 장면과 장소가 바뀌지 않는다.
      if (!shown.dest) shown = { ...shown, dest: { scene: live.current.sceneName, label: place } };
    }
    if (wind || shown) {
      const { sceneName: scene, opt, place } = live.current;
      setChoice({ receipt: result, phase: wind ? 'clock' : 'waiting', start: performance.now(), scene, opt, place, completion, shown });
    } else if (result.cash < 0) {
      setChoice({ receipt: result, phase: result.minutes ? 'arrival' : 'payment', start: performance.now() });
      if (!result.minutes) play('payment');
    } else {
      playReceiptCompletion(result, completion);
    }
  };
  const reviewRecoveryClose = async (record: DayRecord): Promise<'dismiss' | 'showResult' | 'retry'> => {
    const at = now(game);
    if (deciding.current || document.hidden) return 'retry';
    if (!game.commands || !canReviewRecoveryClose(game, at, record.day)) return 'dismiss';
    deciding.current = true;
    try {
      const saved = await game.commands.confirmRecoveryClose(record.day);
      if (!saved) return 'retry';
      setT(tick(game));
      return recoveryCloseEvent(game, record)?.kind === 'bankrupt' ? 'showResult' : 'dismiss';
    } finally {
      deciding.current = false;
    }
  };
  const finishActiveSideJob = async (elapsedMs: number) => {
    if (!activeSideJob || !game.commands) return;
    const receipt = await game.commands.finishSideJob(elapsedMs);
    if (!receipt) return;
    const { kind } = activeSideJob;
    startedSideJob.current = false;
    completedShiftSound.current = { kind, receipt };
    recordReceiptTime(receipt);
    if (kind === 'designatedDrive') setDriveReceipt(receipt);
  };
  const confirmShopShift = async () => {
    if (deciding.current) return;
    if (pendingShopDay !== undefined) {
      if (!game.commands || document.hidden) return;
      deciding.current = true;
      setRecoverySaving(true);
      try {
        if (!await game.commands.confirmShop()) return;
      } finally {
        deciding.current = false;
        setRecoverySaving(false);
      }
    }
    if (pendingShopDay !== undefined || shopResultOpen) {
      restoreSleepFocus.current = true;
      setShopResultOpen(false);
      returnToCurrentTime();
    } else {
      eveningFocus.current = 'sleep';
    }
    setEveningDay(null);
  };
  const takeOvertime = async () => {
    if (deciding.current || decidingStory.current || !canOvertime) return;
    deciding.current = true;
    setRecoverySaving(true);
    setEmploymentError(false);
    try {
      const receipt = await commitEmployment(game, { kind: 'overtime' });
      if (receipt) {
        setEveningDay(null);
        eveningFocus.current = 'sleep';
        if (isNewStoryMarket(game.world.calendar)) showReceipt(receipt, undefined, { text: receipt.after });
        else {
          showReceipt(receipt);
          setStoryResult({ day: receipt.to.day, text: receipt.after });
        }
      } else setEmploymentError(true);
    } catch {
      setEmploymentError(true);
    } finally {
      deciding.current = false;
      setRecoverySaving(false);
    }
  };
  const takeRecoveryEvening = async (action: 'budgetWeek') => {
    if (deciding.current || decidingStory.current || document.hidden || !game.commands || !recoveryActions.includes(action)) return;
    deciding.current = true;
    setRecoverySaving(true);
    try {
      const receipt = await game.commands.recoveryEvening(t.day, action);
      if (!receipt) {
        setT(tick(game));
        return;
      }
      showReceipt(receipt, { cue: 'savingPlan', incomeKey: `recovery-work:${audioKey}:${receipt.to.day}` });
    } finally {
      deciding.current = false;
      setRecoverySaving(false);
    }
  };
  useLayoutEffect(() => () => { deciding.current = false; resultShowing.current = null; }, [game]);
  const clearLifeAlert = (key: string) => {
    setAlert(current => current?.lifeKey === key ? null : current);
  };
  const openScheduledLife = (key: string, fromSchedule: boolean) => {
    if (ordering || placingOrder.current || deciding.current || decidingStory.current) return;
    const at = tick(game);
    setT(at);
    setEmploymentError(false);
    const event = scheduledLifeEvents(game, at).find(candidate => candidate.key === key);
    clearLifeAlert(key);
    if (!event) return;
    if (fromSchedule) {
      lifeFromSchedule.current = { key, day: at.day };
      setScheduleReturn(undefined);
      setChapterPanel(null);
      play('life');
    }
    if (event.kind === 'card') {
      markSeen(game, lifeAlertKey(event.card));
      showLifeCard(event.card, key);
    } else {
      readScheduledStory(game, event.card, chapterEdition);
      setStory(key);
    }
  };
  const leaveLife = (returnToSchedule: boolean) => {
    const previous = lifeFromSchedule.current;
    lifeFromSchedule.current = null;
    if (!returnToSchedule || !previous) return;
    const at = now(game);
    if (previous.day !== at.day || (game.life && compareTime(at, game.life.deadline) >= 0)) return;
    setScheduleReturn(previous.key);
    setChapterPanel('schedule');
  };
  useEffect(() => {
    if ((story !== null && !storyOpen) || ((lifeView && !card) || lifeCardExpired)) {
      setStory(null);
      closeLifeCard();
      leaveLife(true);
    }
  }, [story, storyOpen, lifeView, card, lifeCardExpired]);
  const decide = async (decision: LifeDecision) => {
    if (deciding.current) return;
    if (chapterEdition && decision.kind === 'card' &&
      !availableLifeCards(game, now(game)).some(candidate => candidate.key === decision.key)) {
      closeLifeCard();
      leaveLife(true);
      setT(tick(game));
      return;
    }
    deciding.current = true;
    // 고른 카드는 결과를 적기 전에 읽음으로 남긴다. 적은 뒤 창이 닫히기 전에 새로고침해도 답한 카드가 다시 열리지 않는다
    if (decision.kind === 'card') readLifeCard();
    try {
      const result = game.commands ? await game.commands.decide(decision) : commitLifeDecision(game, decision);
      if (!deciding.current) return;
      const shown = lifeView;
      let outcome: PlaceResultShown | undefined;
      if (result && decision.kind === 'card' && shown && shown !== firstDayDinner && isNewStoryMarket(game.world.calendar)) {
        const after = lifeCardById(shown.card, true)?.choices?.[decision.pick]?.after;
        if (after) outcome = {
          text: after.replaceAll('{stock}', shown.stock ? stockOf(shown.stock).name : ''),
          dest: destination(lifeChoiceResultPlace(shown.card, decision.pick)),
        };
      }
      closeLifeCard();
      setFork(null);
      leaveLife(!result);
      if (result) showReceipt(result, undefined, outcome);
      else setT(tick(game));
    } finally {
      deciding.current = false;
    }
  };
  const dismissStory = () => {
    setEmploymentError(false);
    if (openedStory) markSeen(game, lifeStoryDismissedKey(openedStory));
    setStory(null);
    leaveLife(true);
  };
  const chooseStory = async (choice: LifeStoryChoice) => {
    if (!openedStory || decidingStory.current) return;
    decidingStory.current = true;
    setPendingStory(true);
    setEmploymentError(false);
    const employment = openedStory.id.startsWith('employment:');
    try {
      const result = await chooseLifeStoryCard(game, openedStory.id, choice);
      if (!result && employment) {
        setEmploymentError(true);
        setT(tick(game));
        return;
      }
      setStory(null);
      leaveLife(!result);
      if (result) {
        if (result.after && isNewStoryMarket(game.world.calendar)) {
          const place = openedStory.actions.find(action => action.choice === choice)?.resultPlace
            ?? storyChoiceResultPlace(openedStory.id, String(choice), openedStory.place?.label);
          showReceipt(result, undefined, { text: result.after, dest: destination(place),
            openInvestment: 'openInvestment' in result && !!result.openInvestment });
          return;
        }
        showReceipt(result);
        if (result.after) setStoryResult({ day: result.to.day, text: result.after });
        if ('openInvestment' in result && result.openInvestment) {
          setTab('mine');
          setView({ kind: 'list' });
          setOpen(true);
        }
        // 동기의 성적에서 관련 종목을 고르면 속보의 같은 버튼처럼 그 종목 화면을 연다.
        const openStock = 'openStock' in result && typeof result.openStock === 'string' ? result.openStock : undefined;
        if (openStock) {
          setOpen(true);
          setTab('mine');
          setView({ kind: 'stock', id: openStock, news: undefined, n: Date.now(), fromNewsTab: false });
        }
      } else setT(tick(game));
    } catch (error) {
      if (!employment) throw error;
      setEmploymentError(true);
    } finally {
      decidingStory.current = false;
      setPendingStory(false);
    }
  };
  const closeResult = () => {
    if (choice?.phase !== 'result' || resultShowing.current === null) return;
    skipReadingTime(game, resultShowing.current);
    resultShowing.current = null;
    setChoice(null);
    if (choice.shown.openInvestment) {
      setTab('mine');
      setView({ kind: 'list' });
      setOpen(true);
    }
  };
  const storyForAlert = !ordering && !guideCovered
    ? (open ? nextStory : undefined) ?? storyCandidates.find(details =>
      !details.notice && isLifeStoryDismissed(game, details) && (!chapterEdition || !game.seen.includes(lifeStoryReadKey(details))),
    )
    : undefined;
  const storyAlert = storyForAlert && {
    tag: '생활', life: true, title: storyForAlert.title,
    open: () => openScheduledLife(lifeStoryEventKey(storyForAlert), false),
  };
  // 고르지 않은 카드 때문에 시계가 섰으면, 알림을 이미 보고 닫았어도 그 카드를 다시 띄워 멈춘 이유와 여는 곳을 보여 준다
  const held = !ordering && !guideCovered ? heldChoice(game) : undefined;
  const heldEvent = held ? scheduledLifeEvents(game, t).find(event => event.key === (held.startsWith('card:') ? held.slice('card:'.length) : held)) : undefined;
  const heldAlert = heldEvent && {
    tag: '생활', life: true, title: heldEvent.title,
    open: () => openScheduledLife(heldEvent.key, false),
  };
  const visibleAlert = alert ?? heldAlert ?? storyAlert;
  const alertItem = orderNotice ? { tag: orderNotice.tag, title: orderNotice.title } : visibleAlert;
  const alertInPhone = chapterEdition && open && !anim;
  const topAlert = alertItem && <TopAlert item={alertItem} phoneOpen={open} placement={alertInPhone ? 'phone' : 'scene'} />;
  const guideNote = storyResult?.day === t.day && !guideCovered && !open ? (
    <GuideNote
      key={`life-story-result:${t.day}`}
      line={{ id: 'life-story-result', text: storyResult.text, tag: '생활' }}
      placement="scene"
      onClose={() => setStoryResult(null)}
      closeLabel="생활 이야기 닫기"
    />
  ) : visibleFollowUp ? (
    <GuideNote
      key={followUpId}
      line={{ id: followUpId, text: visibleFollowUp, tag: '생활' }}
      placement="scene"
      onClose={() => setFollowUpDay(null)}
      closeLabel="생활 이야기 닫기"
    />
  ) : activeGuide && !guideCovered && !viewingStock ? (
    <GuideNote
      key={activeGuide.id}
      line={activeGuide}
      placement={open ? 'phone' : 'scene'}
      onClose={() => setGuideLine(null)}
      closeLabel="새 세상 알림 닫기"
    />
  ) : null;

  const updateSpeed = () => {
    setT(tick(game));
    redraw(n => n + 1);
  };
  const speedControl = showSpeed && (
    <SpeedSeg
      game={game}
      disabled={!!(note || settings || fw || chapterPanel || away || shown || card || settle || fork || askNotify || cardPv || join || ffShow)}
      onChange={updateSpeed}
    />
  );

  const updateTestClock = (jumped = false) => {
    const at = tick(game);
    // 건너뛴 동안 나온 소식은 기사 창으로 띄우지 않고 뉴스 탭에서 읽는다.
    watched.current = at;
    prev.current = at;
    if (jumped) setQueue([]);
    setT(at);
    redraw((n) => n + 1);
  };
  const jumpToTestAgeDeadline = () => {
    if (!testPanelOpen || placingOrder.current || deciding.current || decidingStory.current) return;
    if (!skipToAgeDeadline(game)) return;
    closeChapterPanel();
    updateTestClock(true);
  };
  const previewTestEvent = (entry: NewsEntry) => setShown({ entry, preview: true, cue: newsCue(entry, game.account, t, game.world) });
  const previewTestLifeCard = (sample: CardShown) => {
    play('life');
    setCard({ ...sample, preview: true });
  };

  const eveningEntry = eveningAvailable || (eveningRequested && (eveningPending || !!choice));
  const playBlocked = !!choice || weekendOpen || storyOpen || raceSummaryOpen || shiftBusy;
  const summaryOpen = !!away && !anim;
  const settlementCovered = playBlocked || summaryOpen || !!shown || !!cardPv;
  useLayoutEffect(() => {
    if (playBlocked || !restoreSleepFocus.current) return;
    restoreSleepFocus.current = false;
    if (!away && !settle) sleepButton.current?.focus({ preventScroll: true });
  }, [playBlocked, away, settle]);
  useEffect(() => {
    if (!chapterEdition || settle || !restoreSettlementFocus.current) return;
    // 열릴 차례인 팝업과 같은 화면 갱신에서 초점이 뒤의 조작으로 옮겨 가지 않게 한다.
    const frame = window.requestAnimationFrame(() => {
      restoreSettlementFocus.current = false;
      const previous = beforeSettlement.current;
      beforeSettlement.current = null;
      if (settlementCovered || document.activeElement !== document.body) return;
      const scene = sceneControls.current;
      if (!scene) return;
      if (card) {
        // 결산 전에 카드 안에서 누르던 자리로 돌아간다. 없으면 카드 창으로
        const modal = scene.querySelector<HTMLElement>('.life .card-modal');
        (previous?.isConnected && modal?.contains(previous) ? previous : modal)?.focus({ preventScroll: true });
        return;
      }
      sleepButton.current?.focus({ preventScroll: true });
      if (document.activeElement !== document.body) return;
      if (previous && scene.contains(previous)) previous.focus({ preventScroll: true });
      if (document.activeElement !== document.body) return;
      const fallback = open
        ? scene.querySelector<HTMLElement>('.stock-detail [aria-label$="목록으로"]')
          ?? scene.querySelector<HTMLElement>('.sheet.open .portfolio-header button')
        : chapterPanel
          ? scene.querySelector<HTMLElement>('.chapter-more [aria-selected="true"]')
            ?? scene.querySelector<HTMLElement>('.chapter-more .ui-icon-button')
          : scene.querySelector<HTMLElement>('.sheet .peek-row');
      fallback?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [settle, settlementCovered, card, open, chapterPanel]);

  if (raceOpen) {
    const appointmentNotices: string[] = [];
    if (weekendAppointment?.place === 'blind-date') appointmentNotices.push('베팅하거나 관전하면 이번 주말 소개팅에 가지 않아요.');
    if (weekendAppointment?.place === 'blind-date-walk') appointmentNotices.push('베팅하거나 관전하면 이번 주말 산책 약속에 가지 않아요.');
    if (weekendActivities.some(plan => plan.place === 'photo-solo' || plan.place === 'photo-group')) appointmentNotices.push('베팅하거나 관전하면 이번 주말 사진 나들이를 놓쳐요.');
    if (weekendActivities.some(plan => plan.place === 'lease-visit')) appointmentNotices.push('베팅하거나 관전하면 이번 주말 집을 둘러볼 기회를 놓쳐요.');
    appointmentNotices.push(...romanceRaceNotices(weekendActivities));
    return <WeekendRace cash={game.account.cash} budgetRestricted={budgetCoversRace(game.account, game.world, t)}
      winter={seasonOf(game.world.calendar.dateOf(t.day)) === 'winter'}
      appointmentNotices={appointmentNotices}
      onBack={closeWeekendRace} onCommit={commitWeekendRace} onFinish={finishWeekendRace} />;
  }

  const backView = away && !anim && (
    <BackView
      key={`${away.from.day}:${away.from.minute}:${!!away.weekend}`}
      game={game}
      t={t}
      away={away}
      covered={false}
      raceResumedAt={lateRaceReturn}
      onRead={(entry) => {
        recordDex(game, entry);
        markSeen(game, entry.item.id);
      }}
      onDone={() => {
        setAway(null);
        if (away.weekendPlace) game.weekendVisit = undefined;
        if (away.race) {
          const at = tick(game);
          prev.current = at;
          watched.current = at;
          setT(at);
          touch(game, at);
        } else {
          touch(game, t);
        }
        save(game);
      }}
    />
  );

  return (
    <>
      <div className="play-surface" inert={playBlocked || exitConfirmOpen || eveningOpen}>
      <div className="play-surface" ref={sceneControls} inert={chapterEdition && !!settle && !summaryOpen}>
      <SceneCanvas frame={frame} overlay={overlay} label={`${choice?.phase === 'result' ? choice.shown.dest?.label ?? place : place} 장면`} framePhase={choice?.phase} onPainted={setPaintedScene} />
      <div className="cover" ref={coverRef} />
      <div className="night" ref={nightRef} />
      <div className="zbox" ref={zRef} aria-hidden="true">
        <span className="t11">z</span>
        <span className="t14">Z</span>
        <span className="t14">Z</span>
      </div>
      <div className={chapterEdition ? "hud chapter-hud" : "hud"} style={lateRaceReturn ? { visibility: 'hidden' } : undefined}>
        <div className="hud-left">
          <SceneClock live={{ time: clockRef, place: placeRef, date: dateRef }} />
          {speedControl}
          {announcement && (
            <AnnouncementMarker key={announcement.notice.id} schedule={announcement}
              hidden={sceneBusy || storyOpen || coaching} onStock={openAnnouncementStock} />
          )}
        </div>
        <div className="ff px6 t11" ref={ffRef} hidden aria-hidden="true">
          ▶▶
        </div>
        {/* 잠드는 연출 동안에는 상단 메뉴를 숨긴다. */}
        {!anim && (
          <div className="hud-right">
            {chapterEdition ? (
              <>
                <div className="row2">
                  <ChapterMoreButton buttonRef={moreButton} pressed={chapterPanel != null && !testPanelOpen} onPress={() => pressChapterPanel('info')} />
                </div>
                {chapterTestMode && <ChapterMoreButton buttonRef={testButton} pressed={testPanelOpen} onPress={() => pressChapterPanel('test')} tools />}
              </>
            ) : (
              <div className="row2">
                <NoteButton game={game} pressed={note != null} onPress={pressNote} />
                <FriendButton pressed={fw != null} onPress={() => pressFriends()} />
                <SettingsButton pressed={settings != null} onPress={pressSettings} />
              </div>
            )}
            {!chapterEdition && !open && !note && !settings && !fw && <FastChip game={game} onOpen={() => openSettings('test')} />}
          </div>
        )}
      </div>
      {canSleep && (eveningEntry ? (
        <div className="evening-night-actions" aria-hidden={eveningOpen}>
          <ActionButton ref={eveningButton} variant="bare" className="evening-night-action evening-night-life"
            aria-label="생활하기" aria-haspopup="dialog" onClick={() => {
              setEmploymentError(false);
              setEveningDay(t.day);
              playEveningCue('notebookOpen');
            }}>
            <img src={eveningLifeIcon} alt="" />생활하기
          </ActionButton>
          <SceneActionButton ref={sleepButton} className="evening-night-action" onClick={sleepNow}>
            <img src={eveningSleepIcon} alt="" />잠자기
          </SceneActionButton>
        </div>
      ) : <SceneActionButton ref={sleepButton} onClick={sleepNow}>잠자기</SceneActionButton>)}
      {canWork && (
        <SceneActionButton className={life && game.commands && !ffShow ? 'work daily-work' : 'work'} onClick={() => goWork()}>
          {workLabel}
        </SceneActionButton>
      )}
      {watchButton && <SceneActionButton onClick={startWatch}>지켜보기</SceneActionButton>}
      {!raceSummaryOpen && backView}
      {!anim && open && (
        <div
          className={chapterEdition
            ? `shade chapter-phone-shade${menuOverStockAvailable && !phoneCovered ? ' stock-menu-shade' : ''}`
            : 'shade'}
          aria-hidden="true"
          inert={phoneCovered}
          onPointerDown={chapterEdition ? (event) => event.preventDefault() : undefined}
          onClick={() => {
            if (!chapterEdition) setOpen(false);
            else if (!placingOrder.current) leavePhone();
          }}
        />
      )}
      <div className="phone-area" inert={phoneCovered}>
        {!alertInPhone && topAlert}
        {!open && guideNote}
        {!anim && <Phone game={game} t={t} nav={nav}
          onNews={(entry, returnFocus) => openNews(entry, { returnFocus })}
          onNewsListArticle={(entry, returnFocus) => openNews(entry, { fromNewsTab: true, returnFocus })} onOrderStock={setOrderStock} placingOrder={placingOrder}
          covered={phoneCovered} leaving={open ? phoneLeaving : closedFromBackdrop} guide={open ? guideNote : null}
          alert={alertInPhone ? topAlert : undefined} />}
      </div>
      {!anim && chapterPanel && (testPanelOpen ? chapterTestMode && (
        <ChapterTestPanel game={game} t={t} closer={moreCloser} onClose={closeChapterPanel}
          onChange={updateTestClock} canFastForward={canFastForward(t)}
          onAgeDeadline={jumpToTestAgeDeadline}
          onFastForward={() => {
            setChapterPanel(null);
            ffGo();
          }}
          onTestEvent={(entry) => {
            setChapterPanel(null);
            previewTestEvent(entry);
          }}
          onTestLifeCard={(sample) => {
            setChapterPanel(null);
            previewTestLifeCard(sample);
          }}
        />
      ) : (
        <ChapterMore game={game} t={t} tab={chapterPanel} stories={cond.events.ongoing}
          scheduleReturn={scheduleReturn}
          onTab={tab => { setScheduleReturn(undefined); setChapterPanel(tab); }}
          onScheduleArticle={entry => openNews(entry, { fromSchedule: t.day })} onScheduleStock={openAnnouncementStock} onScheduleLife={key => openScheduledLife(key, true)}
          closer={moreCloser} onClose={closeChapterPanel} onLobby={onLobby}
          exitOpen={exitConfirmOpen} onExitChange={setExitConfirmOpen} onSpeedChange={updateSpeed}
          onShopOpenChange={setWardrobeShopOpen} />
      ))}
      {!anim && note && (
        <Notebook
          game={game}
          t={t}
          tab={note}
          enter={noteIn}
          swap={swapIn}
          closer={noteCloser}
          onTab={setNote}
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
          onLobby={onLobby}
          canFastForward={canFastForward(t)}
          onFastForward={() => {
            if (!TEST_TOOLS) return;
            setSettings(null);
            ffGo();
          }}
          onTestEvent={(entry) => {
            if (!TEST_TOOLS) return;
            setSettings(null);
            previewTestEvent(entry);
          }}
          onTestLifeCard={(sample) => {
            if (!TEST_TOOLS) return;
            setSettings(null);
            previewTestLifeCard(sample);
          }}
          onChange={() => updateTestClock()}
        />
      )}
      {!anim && fw && <FriendWindow game={game} t={t} start={fw} enter={fwIn} swap={swapIn} closer={fwCloser} onClose={() => setFw(null)} />}
      {askNotify && <NotifyAsk game={game} onClose={() => setAskNotify(false)} />}
      {fork && <ForkCard fork={fork} onChoose={(pick) => decide({ kind: 'fork', id: fork.id, pick })} />}
      {card && !lifeCardExpired && (
        <LifeCardModal key={card.key} t={t} shown={card} preview={card.preview}
          // 그림이 보는 자리는 시계 옆 자리와 같은 cond.place다. 집 시간에 밖(「동네」, lifeCardPlace)에서 연 카드도 home이라 사무실 판이 나오지 않는다
          artAt={{ place: cond.place, minute: t.minute, season: cond.season, newStory: isNewStoryMarket(game.world.calendar) }}
          cash={isNewStoryMarket(game.world.calendar) ? game.account.cash : undefined}
          dismissible={chapterEdition && !card.preview && !!card.pending}
          onChoose={(pick) => decide({ kind: 'card', key: card.key, pick })}
          onClose={() => {
            if (deciding.current) return;
            if (card === firstDayDinner && !card.pending) setFirstDayPhase(game, 'settle');
            if (chapterEdition && card.pending && !card.preview) showLifeAlert(card);
            closeLifeCard();
            leaveLife(true);
          }}
        />
      )}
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
      </div>
      {settle && (
        <SettleModal
          game={game}
          t={t}
          rec={settle}
          covered={settlementCovered}
          onReview={canReviewRecoveryClose(game, t, settle.day) ? () => reviewRecoveryClose(settle) : undefined}
          onClose={() => {
            if (firstDayPhase) {
              setFirstDayPhase(game, undefined);
              track('firstday-done');
            }
            if (game.unreadRecoveryClose?.day === settle.day) game.unreadRecoveryClose = undefined;
            markSeen(game, `settle:${settle.day}`);
            track('settle');
            // 첫날 따라 하기: 산 뒤 처음 본 결산을 닫았다
            if (firstDayOn(game) && game.account.everBought) passStep(game, 'settle');
            if (chapterEdition) restoreSettlementFocus.current = true;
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
            blocked: !!(weekendOpen || choice || anim || away || shown || card || fork || askNotify || note || settings || fw || chapterPanel || join || cardPv || ffShow || visibleFollowUp),
            canWork,
            canSleep,
            settle: !!settle,
            open,
            tab,
            stockId: view.kind === 'stock' ? view.id : undefined,
          }}
        />
      )}
      {shown && (
        <EventModal
          key={shown.entry.item.id}
          game={game}
          entry={shown.entry}
          at={t}
          cue={shown.cue}
          covered={!!away}
          returnFocus={shown.returnFocus}
          onClose={() => {
            finishDailyArticle();
            if (firstDayNews) setFirstDayPhase(game, 'dinner');
            if (shown.fromSchedule === t.day) {
              setScheduleReturn(shown.entry.item.id);
              setChapterPanel('schedule');
            } else if (shown.fromSchedule !== undefined) {
              moreButton.current?.focus({ preventScroll: true });
            }
            setShown(null);
          }}
          onRelated={() => {
            finishDailyArticle();
            const { item } = shown.entry;
            const stock = item.stock ?? BREAKING_COMPANY_SUBJECTS.get(`${item.template}:${item.stage}`);
            if (firstDayNews) setFirstDayPhase(game, 'trade');
            setShown(null);
            setOpen(true);
            if (stock) {
              const fromNewsTab = chapterEdition && shown.fromNewsTab && open && tab === 'news';
              const news = shown.preview ? undefined : shown.entry;
              if (phoneCovered && view.kind === 'stock' && view.id === stock) setView({ ...view, news });
              else {
                if (!fromNewsTab) setTab('mine');
                setView({ kind: 'stock', id: stock, news, n: Date.now(), fromNewsTab });
              }
            } else {
              setTab('discover');
              setView({ kind: 'list' });
              // 여러 업종에 직접 영향이 있는 상세 기사는 한 업종으로 좁히지 않는다.
              const sector = item.layer === 'industry' && (!item.impact || item.sectors.length === 1)
                ? item.sectors[0] : undefined;
              setDiscover((last) => ({
                revision: last.revision + 1,
                related: item.sectors,
                sector,
                article: item.impact ? shown.entry : undefined,
              }));
            }
          }}
        />
      )}
      </div>
      {raceSummaryOpen && backView}
      {shownShopResult && !shiftScene && <SideJobCompletion kind="shopShift" amount={shownShopResult.amount} minute={shownShopResult.minute}
        minutes={shownShopResult.elapsedMs === undefined ? SIDE_JOBS.shopShift.minutes : shownShopResult.elapsedMs * SIDE_JOB_WAGES.gameMinutesPerSecond / 1_000}
        pending={pendingShopDay !== undefined && recoverySaving} onConfirm={() => void confirmShopShift()} />}
      {eveningOpen && !shownShopResult && (
        <EveningLife actions={eveningActions} time={t} planStart={game.world.calendar.epochDayOf(t.day) + 1}
          budgetComplete={recoveryResult?.kind === 'budgetWeek'} budgetStart={game.account.recovery?.budgetStart}
          pending={eveningPending} feedback={employmentError ? EMPLOYMENT_COPY.retry : undefined}
          onStart={action => void (action === 'overtime' ? takeOvertime() : action === 'budgetWeek' ? takeRecoveryEvening(action) : takeSideJob(action))}
          onClose={completed => {
            setEmploymentError(false);
            eveningFocus.current = completed ? 'sleep' : 'entry';
            setEveningDay(null);
          }} />
      )}
      {activeSideJob && game.commands && <ShiftScene key={activeSideJob.kind} active={activeSideJob} kind={activeSideJob.kind}
        season={cond.season} weather={cond.weather} date={clockDateLabel(game.world.calendar.dateOf(activeSideJob.from.day))}
        playStartSound={startedSideJob.current} onCheckpoint={game.commands.checkpointSideJob} onClockOut={finishActiveSideJob} />}
      {shiftScene && <ShiftScene key="legacy" kind={shiftScene.kind} receipt={shiftScene.receipt} season={cond.season} weather={cond.weather}
        date={clockDateLabel(game.world.calendar.dateOf(shiftScene.receipt.from.day))} elapsedMs={shiftScene.elapsedMs} onDone={finishShiftScene} />}
      {driveReceipt && !shiftScene &&
        <SideJobCompletion kind="designatedDrive" amount={driveReceipt.cash} minute={driveReceipt.to.minute}
          minutes={driveReceipt.minutes} pending={driveSaving} onConfirm={() => void confirmDesignatedDrive()} />}
      {storyOpen && openedStory && <BlindDateCard key={story!} card={openedStory} pending={pendingStory}
        cash={game.account.cash}
        feedback={employmentError ? EMPLOYMENT_COPY.retry : undefined} onChoose={choice => void chooseStory(choice)}
        onDismiss={dismissStory} />}
      {weekendOpen && (
        <WeekendPlaceCard
          winter={isNewStoryMarket(game.world.calendar) && seasonOf(game.world.calendar.dateOf(t.day)) === 'winter'}
          nextDay={WEEKDAY_NAMES[weekday(game.world.calendar.epochDayOf(t.day + 1))]!}
          moved={variants.home === 'tworoom'}
          appointment={weekendAppointment}
          activities={weekendWork ? [weekendWork, ...weekendActivities] : weekendActivities}
          pending={pendingStory} feedback={employmentError ? EMPLOYMENT_COPY.retry : undefined}
          focusRace={focusRacePlace}
          onRace={canRaceWeekend(game, t) ? openWeekendRace : undefined}
          onReschedule={weekendAppointment?.canReschedule ? () => void rescheduleWeekend() : undefined}
          onChoose={(place) => void chooseWeekend(place)}
          onDismiss={() => {
            restoreSleepFocus.current = true;
            setWeekendDay(null);
          }}
        />
      )}
      {choice?.phase === 'result' ? (
        <PlaceResult text={choice.shown.text} cash={choice.receipt.cash} onClose={closeResult} />
      ) : choice && (
        <div className={`choice-feedback choice-${choice.phase}${choice.phase === 'clock' && choice.shown ? ' choice-to-result' : ''}`} role="status" aria-label={choice.phase === 'clock' ? `${formatMinute(choice.receipt.to.minute)} 도착` : undefined}>
          {choice.phase === 'payment' && <strong className="choice-amount">−{won(-choice.receipt.cash)}원</strong>}
        </div>
      )}
    </>
  );
}
