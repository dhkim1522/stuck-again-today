import { useId, useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import type { GameTime } from '../engine/clock.ts';
import { Icon } from './art.tsx';
import { CharacterInfo } from './CharacterInfo.tsx';
import { keepTabInside } from './dialogFocus.ts';
import type { Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { NotebookSummary } from './Notebook.tsx';
import { ChapterSettings } from './Settings.tsx';
import { IconButton } from './UiChrome.tsx';
import './chapter-more.css';

const TABS = [
  ['info', '내 정보'],
  ['assets', '자산'],
  ['settings', '설정'],
] as const;

export type ChapterMoreTab = typeof TABS[number][0];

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

export function ChapterMore({ game, t, tab, onTab, closer, onClose, onLobby }: {
  game: Game;
  t: GameTime;
  tab: ChapterMoreTab;
  onTab: (tab: ChapterMoreTab) => void;
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
  onLobby: () => void;
}) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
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
            {TABS.map(([key, label], index) => (
              <button key={key} type="button" role="tab" id={`${id}-${key}-tab`} aria-controls={`${id}-${key}`}
                aria-selected={key === tab} tabIndex={key === tab ? 0 : -1} onClick={() => onTab(key)}
                onKeyDown={event => moveTab(event, index)}>
                {label}
              </button>
            ))}
          </div>
          <IconButton icon="x" label="메뉴 닫기" onClick={close} />
        </header>
        {TABS.map(([key]) => (
          <div key={key} id={`${id}-${key}`} role="tabpanel" aria-labelledby={`${id}-${key}-tab`}
            className="chapter-more-content" hidden={key !== tab} tabIndex={0}>
            {key === 'info' && <CharacterInfo game={game} t={t} />}
            {key === 'assets' && <div className="nb-page"><div className="nb-sec"><NotebookSummary game={game} t={t} /></div></div>}
            {key === 'settings' && <ChapterSettings onLobby={onLobby} />}
          </div>
        ))}
      </div>
    </>
  );
}
