import { lazy, Suspense, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { CharacterInfo } from './CharacterInfo.tsx';
import { ChapterSchedule } from './ChapterSchedule.tsx';
import { keepTabInside } from './dialogFocus.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { NotebookSummary } from './Notebook.tsx';
import { ChapterSettings } from './Settings.tsx';
import type { TestPaneProps } from './TestPanel.tsx';
import { IconButton, Panel, PanelHeader, TabBar, TabButton } from './UiChrome.tsx';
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

interface ChapterDialogProps {
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
}

function ChapterDialog({ label, closer, onClose, children }: ChapterDialogProps & {
  label: string;
  children: (close: () => void) => ReactNode;
}) {
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  return (
    <>
      <div className={`nb-shade ${leaving ? 'out' : 'in'}`} aria-hidden="true" onClick={close} />
      <Panel className={`nb chapter-more ${leaving ? 'out' : 'in'}`} role="dialog" aria-modal="true"
        aria-label={label} inert={leaving} onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close();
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

export function ChapterMore({ game, t, tab, onTab, closer, onClose, onLobby }: ChapterDialogProps & {
  game: Game;
  t: GameTime;
  tab: ChapterMoreTab;
  onTab: (tab: ChapterMoreTab) => void;
  onLobby: () => void;
}) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    tabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);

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

  return (
    <ChapterDialog label="메뉴" closer={closer} onClose={onClose}>
      {close => <>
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
            className="chapter-more-content" hidden={key !== tab} tabIndex={0}>
            {key === 'info' && <CharacterInfo game={game} t={t} />}
            {key === 'assets' && <div className="nb-page"><div className="nb-sec"><NotebookSummary game={game} t={t} chapter /></div></div>}
            {key === 'schedule' && tab === 'schedule' && <ChapterSchedule game={game} t={t} />}
            {key === 'settings' && <ChapterSettings onLobby={onLobby} />}
          </div>
        ))}
      </>}
    </ChapterDialog>
  );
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
