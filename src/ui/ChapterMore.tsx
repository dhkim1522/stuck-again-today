import { lazy, Suspense, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_WARDROBE, type Wardrobe } from '../data/characterAppearance.ts';
import type { WardrobeShopItemId } from '../data/wardrobeShop.ts';
import type { GameTime } from '../engine/clock.ts';
import type { OngoingStory } from '../engine/conditions.ts';
import { useBackStep } from './backstep.ts';
import { CharacterInfo } from './CharacterInfo.tsx';
import { useCharacterPortrait } from './CharacterPortrait.tsx';
import { CharacterWardrobe } from './CharacterWardrobe.tsx';
import { characterAge, characterDay } from './characterDay.ts';
import { ChapterSchedule } from './ChapterSchedule.tsx';
import { keepTabInside } from './dialogFocus.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { NotebookSummary } from './Notebook.tsx';
import type { NewsEntry } from './news.ts';
import { usePanelSound } from './panelSound.ts';
import { ChapterSettings } from './Settings.tsx';
import type { TestPaneProps } from './TestPanel.tsx';
import { ActionButton, ActionRow, IconButton, Panel, PanelHeader, TabBar, TabButton } from './UiChrome.tsx';
import { WardrobeShop, type WardrobeShopBrowse } from './WardrobeShop.tsx';
import './chapter-more.css';

const TABS = [
  ['info', '내 정보'],
  ['assets', '자산'],
  ['schedule', '일정'],
  ['settings', '설정'],
] as const;

const TEST_TITLE = '테스트 도구';
const LocalTestPane = import.meta.env.MODE === 'chapters-local'
  ? lazy(() => import('./TestPanel.tsx').then(({ TestPane }) => ({ default: TestPane })))
  : null;

export type ChapterMoreTab = typeof TABS[number][0];
type CharacterPanel = { kind: 'wardrobe'; initialItemId?: WardrobeShopItemId } | { kind: 'shop' };

interface ChapterDialogProps {
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
}

function ChapterDialog({ label, closer, onClose, onDismiss, children }: ChapterDialogProps & {
  label: string;
  onDismiss?: () => void;
  children: (close: () => void) => ReactNode;
}) {
  const [leaving, close] = useLeave(onClose);
  const dismiss = onDismiss ?? close;
  useCloser(closer, dismiss);
  return (
    <>
      <div className={`nb-shade ${leaving ? 'out' : 'in'}`} aria-hidden="true" onClick={dismiss} />
      <Panel className={`nb chapter-more ${leaving ? 'out' : 'in'}`} role="dialog" aria-modal="true"
        aria-label={label} inert={leaving} onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            dismiss();
          } else {
            keepTabInside(event.currentTarget, event.nativeEvent);
          }
        }}>
        {children(close)}
      </Panel>
    </>
  );
}

export function ChapterMoreButton({ buttonRef, pressed, onPress, tools = false }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  pressed: boolean;
  onPress: () => void;
  tools?: boolean;
}) {
  return (
    <IconButton icon={tools ? 'wrench' : 'menu'} iconSize={24} placement="hud"
      className={tools ? 'chapter-test-button' : 'chapter-more-button'} ref={buttonRef} label={tools ? TEST_TITLE : '메뉴'}
      aria-haspopup="dialog" aria-expanded={pressed} onClick={onPress} />
  );
}

export function ChapterMore({ game, t, tab, stories, scheduleReturn, readInSchedule, onTab, onScheduleArticle, onScheduleStock, onScheduleLife,
  closer, onClose, onLobby, exitOpen, onExitChange, onSpeedChange, onShopOpenChange }: ChapterDialogProps & {
  game: Game;
  t: GameTime;
  tab: ChapterMoreTab;
  stories: OngoingStory[];
  scheduleReturn?: string;
  readInSchedule: readonly string[];
  onScheduleArticle(entry: NewsEntry, missed?: boolean): void;
  onScheduleStock(stock: string): void;
  onScheduleLife(key: string): void;
  onTab: (tab: ChapterMoreTab) => void;
  onLobby: () => void | Promise<boolean>;
  exitOpen: boolean;
  onExitChange: (open: boolean) => void;
  onSpeedChange: () => void;
  onShopOpenChange: (open: boolean) => void;
}) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const schedule = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLDivElement>(null);
  const infoScroll = useRef(0);
  const wardrobeButton = useRef<HTMLButtonElement>(null);
  const wardrobeCloseButton = useRef<HTMLButtonElement>(null);
  const shopButton = useRef<HTMLButtonElement>(null);
  const shopCloser = useRef<(() => void) | null>(null);
  const shopBrowse = useRef<WardrobeShopBrowse>({ filter: 'all', scrollTop: 0 });
  const characterReturn = useRef<CharacterPanel['kind'] | null>(null);
  const latestWear = useRef<Wardrobe | null>(null);
  const closeAfterWear = useRef(false);
  const [characterPanel, setCharacterPanel] = useState<CharacterPanel | null>(null);
  const wardrobeOpen = characterPanel?.kind === 'wardrobe';
  const shopOpen = characterPanel?.kind === 'shop';
  const { cue, stop } = usePanelSound();
  const [pendingWardrobe, setPendingWardrobe] = useState<Wardrobe | null>(null);
  const [closingWardrobe, setClosingWardrobe] = useState(false);
  const [wearFailed, setWearFailed] = useState(false);
  const day = tab === 'info' ? characterDay(game.account, game.world, t) : undefined;
  const age = game.life?.age ?? characterAge(game.world.calendar.dateOf(t.day));
  const wardrobe = pendingWardrobe ?? game.wardrobe ?? DEFAULT_WARDROBE;
  const portrait = useCharacterPortrait(day ? wardrobe : undefined, age, day?.mood, true);
  const exitButton = useRef<HTMLButtonElement>(null);
  const restoreExitFocus = useRef(false);
  const cancelExit = useRef<HTMLButtonElement>(null);
  const confirmExit = useRef<HTMLButtonElement>(null);
  const exitDialog = useRef<HTMLDivElement>(null);
  const leavingGame = useRef(false);
  const [exitState, setExitState] = useState<'ready' | 'saving' | 'failed'>('ready');
  const stage = document.getElementById('stage');

  useLayoutEffect(() => {
    if (!shopOpen) return;
    onShopOpenChange(true);
    return () => onShopOpenChange(false);
  }, [shopOpen, onShopOpenChange]);

  useLayoutEffect(() => {
    if (exitOpen) {
      const target = exitState === 'saving' ? exitDialog : exitState === 'failed' ? confirmExit : cancelExit;
      target.current?.focus({ preventScroll: true });
    } else if (restoreExitFocus.current) {
      restoreExitFocus.current = false;
      exitButton.current?.focus({ preventScroll: true });
    }
  }, [exitOpen, exitState]);

  const dismissExit = () => {
    if (leavingGame.current) return false;
    restoreExitFocus.current = true;
    onExitChange(false);
  };
  useBackStep(exitOpen, 4, dismissExit, true);

  const leaveGame = async () => {
    if (leavingGame.current) return;
    leavingGame.current = true;
    setExitState('saving');
    try {
      if (await onLobby()) return;
    } catch {
      // Keep the current settings open so the same save can be retried.
    }
    leavingGame.current = false;
    setExitState('failed');
  };

  useLayoutEffect(() => {
    if (characterPanel?.kind === 'shop') return;
    if (characterPanel?.kind === 'wardrobe') {
      if (!characterPanel.initialItemId) wardrobeCloseButton.current?.focus({ preventScroll: true });
    } else if (characterReturn.current) {
      const target = characterReturn.current === 'shop' ? shopButton : wardrobeButton;
      characterReturn.current = null;
      if (info.current) info.current.scrollTop = infoScroll.current;
      target.current?.focus({ preventScroll: true });
    } else {
      const rowId = scheduleReturn && CSS.escape(scheduleReturn);
      const row = rowId && schedule.current
        ?.querySelector<HTMLButtonElement>(`[data-news-id="${rowId}"], [data-life-id="${rowId}"]`);
      if (row) row.focus();
      else tabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }, [characterPanel, scheduleReturn]);

  const showWardrobe = (initialItemId?: WardrobeShopItemId) => {
    setWearFailed(false);
    setCharacterPanel({ kind: 'wardrobe', initialItemId });
  };
  const openCharacterPanel = (kind: CharacterPanel['kind']) => {
    characterReturn.current = kind;
    infoScroll.current = info.current?.scrollTop ?? 0;
    if (kind === 'wardrobe') showWardrobe();
    else setCharacterPanel({ kind });
  };
  const closeWardrobe = () => {
    stop();
    closeAfterWear.current = false;
    setClosingWardrobe(false);
    setCharacterPanel(null);
  };
  const dismissWardrobe = () => {
    if (latestWear.current) {
      closeAfterWear.current = true;
      setClosingWardrobe(true);
      return false;
    }
    closeWardrobe();
  };
  useBackStep(wardrobeOpen, 3, dismissWardrobe, true);

  const wear = async (selection: Wardrobe, slot: keyof Wardrobe) => {
    const current = latestWear.current ?? game.wardrobe ?? DEFAULT_WARDROBE;
    if (current[slot] === selection[slot]) return;
    stop();
    const requested = { ...current, [slot]: selection[slot] };
    latestWear.current = requested;
    setPendingWardrobe(requested);
    setWearFailed(false);
    let saved = false;
    try {
      saved = await game.commands?.wear(requested) ?? false;
    } catch {
      // Keep the most recent committed wardrobe available for a retry.
    }
    // The session commits each choice in order. A superseded result cannot repaint the preview.
    if (latestWear.current !== requested) return;
    latestWear.current = null;
    setPendingWardrobe(null);
    if (saved) {
      if (closeAfterWear.current) closeWardrobe();
      else cue('fitting');
    } else {
      closeAfterWear.current = false;
      setClosingWardrobe(false);
      setWearFailed(true);
    }
  };

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const end = TABS.length - 1;
    const keys: Record<string, number> = {
      ArrowLeft: index === 0 ? end : index - 1,
      ArrowRight: index === end ? 0 : index + 1,
      Home: 0,
      End: end,
    };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = keys[event.key]!;
    onTab(TABS[next]![0]);
    tabs.current?.querySelectorAll('button')[next]?.focus();
  };

  return (<>
    <ChapterDialog label={shopOpen ? '옷장 상점' : wardrobeOpen ? '옷장' : '메뉴'} closer={closer} onClose={onClose}
      onDismiss={exitOpen ? dismissExit : shopOpen ? () => shopCloser.current?.() : wardrobeOpen ? dismissWardrobe : undefined}>
      {close => shopOpen ? <WardrobeShop age={age} game={game} closer={shopCloser} browse={shopBrowse}
        onClose={() => setCharacterPanel(null)} onOpenWardrobe={showWardrobe} /> : wardrobeOpen && day ? <>
        <PanelHeader title="옷장" actions={<>
          {closingWardrobe && <span className="character-wardrobe-saving" role="status">저장 중…</span>}
          <IconButton icon="x" label="옷장 닫기" ref={wardrobeCloseButton} onClick={dismissWardrobe} />
        </>} />
        {wearFailed && <p className="character-wardrobe-error" role="alert">옷차림을 저장할 수 없어요. 항목을 다시 골라 주세요.</p>}
        <div className="chapter-more-content chapter-wardrobe-content">
          <CharacterWardrobe wardrobe={wardrobe} owned={game.ownedWardrobe} portrait={portrait}
            initialItemId={characterPanel.initialItemId} onChange={wear} onClose={dismissWardrobe} />
        </div>
      </> : <>
        <header className="chapter-more-header">
          <TabBar className="chapter-more-tabs" ref={tabs} aria-label="메뉴 탭">
            {TABS.map(([key, label], index) => (
              <TabButton key={key} id={`${id}-${key}-tab`} aria-controls={`${id}-${key}`}
                selected={key === tab} tabIndex={key === tab ? 0 : -1} onClick={() => onTab(key)}
                onKeyDown={event => moveTab(event, index)}>
                {label}
              </TabButton>
            ))}
          </TabBar>
          <IconButton icon="x" label="메뉴 닫기" onClick={close} />
        </header>
        {TABS.map(([key]) => (
          <div key={key} id={`${id}-${key}`} role="tabpanel" aria-labelledby={`${id}-${key}-tab`}
            className="chapter-more-content" hidden={key !== tab} tabIndex={0}
            ref={key === 'schedule' ? schedule : key === 'info' ? info : undefined}>
            {key === 'info' && day && <CharacterInfo game={game} t={t} age={age} {...day} portrait={portrait}
              wardrobeButton={wardrobeButton} onOpenWardrobe={() => openCharacterPanel('wardrobe')}
              shopButton={shopButton} onOpenShop={() => openCharacterPanel('shop')} />}
            {key === 'assets' && <div className="nb-page"><div className="nb-sec"><NotebookSummary game={game} t={t} chapter /></div></div>}
            {key === 'schedule' && tab === 'schedule' && <ChapterSchedule game={game} t={t} stories={stories}
              readInSchedule={readInSchedule} onArticle={onScheduleArticle} onStock={onScheduleStock} onLife={onScheduleLife} />}
            {key === 'settings' && <ChapterSettings game={game} onSpeedChange={onSpeedChange}
              exitButton={exitButton} onRequestExit={() => { setExitState('ready'); onExitChange(true); }} />}
          </div>
        ))}
      </>}
    </ChapterDialog>
    {exitOpen && stage && createPortal(
      <div className="event-layer set-layer exit-layer">
        <div className="scrim" aria-hidden="true" onClick={dismissExit} />
        <Panel ref={exitDialog} className="modal set-confirm exit-confirm" role="dialog" aria-modal="true"
          aria-labelledby={`${id}-exit-title`} aria-describedby={`${id}-exit-description`} tabIndex={-1}
          aria-busy={exitState === 'saving'} onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              dismissExit();
            } else keepTabInside(event.currentTarget, event.nativeEvent);
          }}>
          <h2 className="t14 title" id={`${id}-exit-title`}>게임에서 나가시겠어요?</h2>
          <p className="t9 sub txt" id={`${id}-exit-description`}>진행을 저장하고 로비로 돌아가요.</p>
          {exitState === 'failed' && <p className="t9" role="alert">기록을 저장할 수 없어요. 다시 시도해 주세요.</p>}
          <ActionRow>
            <ActionButton ref={cancelExit} disabled={exitState === 'saving'} onClick={dismissExit}>계속하기</ActionButton>
            <ActionButton ref={confirmExit} variant="primary" disabled={exitState === 'saving'} onClick={leaveGame}>로비로 나가기</ActionButton>
          </ActionRow>
        </Panel>
      </div>, stage)}
  </>);
}

export function ChapterTestPanel({ closer, onClose, ...tools }: ChapterDialogProps & Omit<TestPaneProps, 'embedded'>) {
  if (!LocalTestPane) return null;
  return (
    <ChapterDialog label={TEST_TITLE} closer={closer} onClose={onClose}>
      {close => <>
        <PanelHeader title={TEST_TITLE} actions={<IconButton icon="x" label="테스트 도구 닫기" autoFocus onClick={close} />} />
        <div className="chapter-more-content chapter-more-test">
          <Suspense fallback={<div role="status">테스트 도구 불러오는 중…</div>}>
            <LocalTestPane {...tools} embedded />
          </Suspense>
        </div>
      </>}
    </ChapterDialog>
  );
}
