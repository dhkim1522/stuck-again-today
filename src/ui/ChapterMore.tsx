import { lazy, Suspense, useId, useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { CharacterInfo } from './CharacterInfo.tsx';
import { ChapterSchedule } from './ChapterSchedule.tsx';
import { keepTabInside } from './dialogFocus.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { NotebookSummary } from './Notebook.tsx';
import { ChapterSettings } from './Settings.tsx';
import type { TestPaneProps } from './TestPanel.tsx';
import { IconButton } from './UiChrome.tsx';
import './chapter-more.css';

const TABS = [
  ['info', '내 정보'],
  ['assets', '자산'],
  ['schedule', '일정'],
  ['settings', '설정'],
] as const;

const TEST_TAB = ['test', '테스트'] as const;
const LocalTestPane = import.meta.env.MODE === 'chapters-local'
  ? lazy(() => import('./TestPanel.tsx').then(({ TestPane }) => ({ default: TestPane })))
  : null;

export type ChapterMoreTab = typeof TABS[number][0] | typeof TEST_TAB[0];
export type ChapterTestTools = Omit<TestPaneProps, 'game' | 't' | 'embedded'>;

export function ChapterMoreButton({ buttonRef, pressed, onPress }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  pressed: boolean;
  onPress: () => void;
}) {
  return (
    <button type="button" className="hbtn chapter-more-button" ref={buttonRef} aria-label="메뉴"
      aria-haspopup="dialog" aria-expanded={pressed} onClick={onPress}>
      <Icon name="menu" />
    </button>
  );
}

export function ChapterMore({ game, t, tab, onTab, closer, onClose, onLobby, testTools }: {
  game: Game;
  t: GameTime;
  tab: ChapterMoreTab;
  onTab: (tab: ChapterMoreTab) => void;
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
  onLobby: () => void;
  testTools?: ChapterTestTools;
}) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const [leaving, close] = useLeave(onClose);
  const visibleTabs = LocalTestPane && testTools ? [...TABS, TEST_TAB] : TABS;
  useCloser(closer, close);
  useLayoutEffect(() => {
    tabs.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, []);

  const moveTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const end = visibleTabs.length - 1;
    const keys: Record<string, number> = {
      ArrowLeft: index === 0 ? end : index - 1,
      ArrowRight: index === end ? 0 : index + 1,
      Home: 0,
      End: end,
    };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = keys[event.key]!;
    onTab(visibleTabs[next]![0]);
    tabs.current?.querySelectorAll('button')[next]?.focus();
  };

  return (
    <>
      <div className={`nb-shade ${leaving ? 'out' : 'in'}`} aria-hidden="true" onClick={close} />
      <div className={`nb chapter-more ui-panel ${leaving ? 'out' : 'in'}`} role="dialog" aria-modal="true"
        aria-label="메뉴" inert={leaving} onKeyDown={event => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close();
          } else {
            keepTabInside(event.currentTarget, event.nativeEvent);
          }
        }}>
        <header className="chapter-more-header">
          <div className="chapter-more-tabs ui-tabs" ref={tabs} role="tablist" aria-label="메뉴 탭">
            {visibleTabs.map(([key, label], index) => (
              <button key={key} type="button" role="tab" id={`${id}-${key}-tab`} aria-controls={`${id}-${key}`}
                aria-selected={key === tab} tabIndex={key === tab ? 0 : -1} onClick={() => onTab(key)}
                onKeyDown={event => moveTab(event, index)}>
                {label}
              </button>
            ))}
          </div>
          <IconButton icon="x" label="메뉴 닫기" onClick={close} />
        </header>
        {visibleTabs.map(([key]) => (
          <div key={key} id={`${id}-${key}`} role="tabpanel" aria-labelledby={`${id}-${key}-tab`}
            className="chapter-more-content" hidden={key !== tab} tabIndex={0}>
            {key === 'info' && <CharacterInfo game={game} t={t} />}
            {key === 'assets' && <div className="nb-page"><div className="nb-sec"><NotebookSummary game={game} t={t} /></div></div>}
            {key === 'schedule' && tab === 'schedule' && <ChapterSchedule game={game} t={t} />}
            {key === 'settings' && <ChapterSettings onLobby={onLobby} />}
            {key === 'test' && tab === 'test' && LocalTestPane && testTools && (
              <div className="chapter-more-test">
                <Suspense fallback={<div role="status">테스트 도구 불러오는 중…</div>}>
                  <LocalTestPane game={game} t={t} embedded {...testTools} />
                </Suspense>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
