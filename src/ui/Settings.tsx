// 설정 (기획서 7장 "수첩과 설정", 사용자 결정 2026-11-15). 시안: docs/pixel/settings.src.html
// 화면 오른쪽 위 톱니 아이콘으로 연다. 테스트 도구의 실제 조작은 사용자 테스트판에 있다.
// 1.x의 배속은 시계 아래, 2.0의 진행 속도는 메뉴의 설정에서 바꾼다.
// 수첩·친구와 같은 콘솔 패널에 게임, 소리, 계정, 테스트 도구 탭을 표시한다.
// 설명하는 줄은 두지 않는다(CONTENT_RULES.md 3장): 항목 이름과 고르기만.

import { chapterEdition } from '../edition.ts';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MutableRefObject, type RefObject, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameTime } from '../engine/clock.ts';
import type { CardShown } from '../engine/player.ts';
import type { NewsEntry } from './news.ts';
import { TEST_TOOLS, devFlags, save, saveData, type Game } from './game.ts';
import { cloudRecords, onCloudRecords } from './cloud.ts';
import { SaveRecords } from './SaveRecords.tsx';
import { track } from './metrics.ts';
import { useCloser, useLeave } from './motion.ts';
import { useDragClose } from './drag.ts';
import { isBgmOn, onBgmChange, setBgmOn } from './music.ts';
import { askNotify, canNotify, declineNotify, notifyState } from './notify.ts';
import { iosTab } from './push.ts';
import { SET_TABS, TEST_PAGE, keepSetTab, type SetTab } from './settings.ts';
import { isMuted, onMuteChange, setMuted } from './sound.ts';
import { social } from './social.ts';
import { SpeedSeg } from './SpeedSeg.tsx';
import { useSocial } from './Friends.tsx';
import { TestPane } from './TestPanel.tsx';
import { ActionButton, ActionLink, ActionRow, IconButton, Panel, PanelHeader, TabBar, TabButton } from './UiChrome.tsx';
import './settings.css';

const TAB_NAME: Record<SetTab, string> = { game: '게임', sound: '소리', record: '계정', test: '테스트 도구' };

/** 설정이 열려 있으면 눌린 모양(pressed). 누르면 열리고, 열린 채 다시 누르면 닫힌다(App.tsx pressSettings) */
export function SettingsButton({ pressed, onPress }: { pressed: boolean; onPress: () => void }) {
  return <IconButton icon="gear" label="설정" placement="hud" aria-pressed={pressed} onClick={onPress} />;
}

/** 테스트로 빠르게 감는 중(위쪽 배속 1·2·4배보다 빠름)이면 아이콘 아래에 딱지. 누르면 설정의 테스트 탭 */
export function FastChip({ game, onOpen }: { game: Game; onOpen: () => void }) {
  if (!TEST_TOOLS || game.clock.speed <= 4) return null;
  return (
    <button type="button" className="ffchip px6 t9" aria-label={`테스트 배속 ${game.clock.speed}배, 누르면 테스트 도구`} onClick={onOpen}>
      테스트 x{game.clock.speed}
    </button>
  );
}

/** 짧은 탭도 계정 정보와 조작을 여유 있게 보여 준다. */
const WIN_MAX = 616;
const WIN_MIN = 258;

// ───────── 설정 창 ─────────

export function Settings({
  game,
  t,
  tab,
  enter,
  swap = false,
  closer,
  onTab,
  onClose,
  onLobby,
  onChange,
  canFastForward,
  onFastForward,
  onTestEvent,
  onTestLifeCard,
}: {
  game: Game;
  t: GameTime;
  tab: SetTab;
  /** 위에서 아래로 펼쳐지는 움직임 (화면 확인용 -still이면 없이) */
  enter: boolean;
  /** 수첩에서 바로 바꿔 열었다: 덮개는 이미 덮여 있어 다시 어두워지지 않는다 */
  swap?: boolean;
  /** 위쪽 아이콘이 부드럽게 닫을 수 있게 닫기를 건네 둔다 */
  closer?: MutableRefObject<(() => void) | null>;
  onTab: (tab: SetTab) => void;
  onClose: () => void;
  onLobby: () => void;
  /** 배속·시간을 바꿨다 (위쪽 딱지와 시계를 다시 그린다) */
  onChange: () => void;
  canFastForward: boolean;
  onFastForward: () => void;
  onTestEvent: (entry: NewsEntry) => void;
  onTestLifeCard: (card: CardShown) => void;
}) {
  const sc = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const grab = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const inspect = useRef<HTMLButtonElement>(null);
  const stage = document.getElementById('stage');
  useSocial();
  const me = social.me();
  const cloudRecord = useSyncExternalStore(onCloudRecords, cloudRecords);
  const [preview] = useState(() => devFlags.includes('conflict') ? devRecord(game, t) : null);
  const record = me ? preview ?? cloudRecord?.data : null;
  const [inspecting, setInspecting] = useState<string | null>(null);
  const openRecords = tab === 'record' && !!record && inspecting === me?.code;
  useEffect(() => {
    if (!openRecords && inspecting) setInspecting(null);
  }, [openRecords, inspecting]);
  const closeRecords = () => {
    setInspecting(null);
    requestAnimationFrame(() => inspect.current?.focus({ preventScroll: true }));
  };
  // 창은 보이는 머리줄·탭과 내용에 맞추고 넘치는 내용은 안에서 스크롤한다.
  const [h, setH] = useState(WIN_MAX);
  useLayoutEffect(() => {
    const panel = win.current!;
    const scroll = sc.current!;
    const content = scroll.firstElementChild as HTMLElement | null;
    const fit = () => {
      const chrome = panel.offsetHeight - scroll.offsetHeight;
      setH(Math.min(WIN_MAX, Math.max(WIN_MIN, chrome + (content?.offsetHeight ?? 0))));
    };
    fit();
    if (!content || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(content);
    return () => ro.disconnect();
  }, [tab]);
  // 탭을 바꾸면 맨 위, 본 탭을 기억
  useLayoutEffect(() => {
    sc.current!.scrollTop = 0;
    keepSetTab(tab);
  }, [tab]);
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  const touched = () => {
    changed();
    onChange();
  };

  // 닫을 때도 폰 시트처럼 부드럽게 말려 올라간 뒤 닫힌다
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  const move = leaving ? ' out' : enter ? ' in' : '';
  const shadeMove = leaving ? ' out' : enter && !swap ? ' in' : '';
  // 머리줄을 잡고 아래로 끌어 닫는다
  useDragClose(grab, win, 'drop', onClose, shade);

  return (
    <>
      <div className={`set-shade${shadeMove}`} ref={shade} onClick={close} />
      <Panel className={`set-win${move}`} ref={win} role="dialog" aria-modal="true" aria-label="설정" style={{ height: h }} inert={openRecords}>
        <div className="set-grab" ref={grab} aria-hidden="true" />
        <PanelHeader title="설정" icon="gear" className="set-head" closeClassName="wclose" closeLabel="설정 닫기" onClose={close} />
        <TabBar className="stabs" aria-label="설정 탭">
          {SET_TABS.map((k) => (
            <TabButton key={k} className="stab t9" selected={tab === k} onClick={() => onTab(k)}>
              {TAB_NAME[k]}
            </TabButton>
          ))}
        </TabBar>
        <div className="set-sc" ref={sc}>
          {tab === 'game' && <GamePane game={game} onChange={touched} onLobby={onLobby} />}
          {tab === 'sound' && <section className="set-pane" role="tabpanel" aria-label="소리"><SoundSettings /></section>}
          {tab === 'record' && <AccountPane game={game} inspect={inspect} onInspect={record && me ? () => setInspecting(me.code) : undefined} />}
          {!chapterEdition && tab === 'test' && (
            TEST_TOOLS ? (
              <TestPane
                game={game}
                t={t}
                onChange={touched}
                canFastForward={canFastForward}
                onFastForward={onFastForward}
                onTestEvent={onTestEvent}
                onTestLifeCard={onTestLifeCard}
              />
            ) : (
              <section className="set-pane test-entry" role="tabpanel" aria-label="테스트 도구">
                <p>테스트판의 계정과 플레이 기록은 공개판과 따로 저장돼요.</p>
                <ActionLink className="tb" href={TEST_PAGE}>별도 테스트판 열기</ActionLink>
              </section>
            )
          )}
        </div>
      </Panel>
      {openRecords && stage && record && createPortal(
        <SaveRecords mine={saveData(game)} theirs={record} onClose={closeRecords} />,
        stage,
      )}
    </>
  );
}

/** 한 줄: 왼쪽 이름, 오른쪽 고르기 */
function Row({ name, note, children }: { name: string; note?: boolean; children: ReactNode }) {
  return (
    <div className={`srow${note ? ' has-note' : ''}`}>
      <span className="t11">{name}</span>
      {children}
    </div>
  );
}

/** 둘 중 하나 고르기. value가 null이면 둘 다 안 고른 모양 */
function Seg({ label, names, value, onPick }: { label: string; names: [string, string]; value: 0 | 1 | null; onPick: (v: 0 | 1) => void }) {
  return (
    <span className="seg px6" role="group" aria-label={label}>
      {names.map((n, i) => (
        <ActionButton key={n} variant="bare" textSize="small" aria-pressed={value === i} onClick={() => onPick(i as 0 | 1)}>
          {n}
        </ActionButton>
      ))}
    </span>
  );
}

const OFF_ON: [string, string] = ['끔', '켬'];

/** 브라우저가 알림을 막고 있다 (한 번 거절했거나 사이트 설정에서 막음). 켬을 눌러도 물어볼 수 없다 */
const notifyBlocked = () => canNotify() && Notification.permission === 'denied';

function GamePane({ game, onChange, onLobby }: { game: Game; onChange: () => void; onLobby: () => void }) {
  const notifyOn = !!notifyState(game).on;
  // 켬을 눌렀는데 브라우저가 막고 있으면 그 까닭과 푸는 법 한 줄 (화면 확인 -blocked)
  const [blocked, setBlocked] = useState(() => devFlags.includes('blocked'));
  return (
    <section className="set-pane" role="tabpanel" aria-label="게임">
      {/* 아이폰은 홈 화면에 추가한 앱에서만 알림이 된다 (사파리 탭에는 알림이 없다). 화면 확인 -ios */}
      {!chapterEdition && (devFlags.includes('ios') || (!canNotify() && iosTab())) && (
        <>
          <Row name="알림" note>
            <span className="t9 set-result">홈 화면 앱에서만 돼요</span>
          </Row>
          <p className="t9 set-note">{'아이폰은 공유 → 홈 화면에 추가한 뒤\n그 앱에서 켤 수 있어요.'}</p>
        </>
      )}
      {!chapterEdition && canNotify() && !devFlags.includes('ios') && (
        <>
          <Row name="알림" note={blocked}>
            <Seg
              label="알림"
              names={OFF_ON}
              value={notifyOn ? 1 : 0}
              onPick={(v) => {
                if (v === 0) {
                  declineNotify(game);
                  setBlocked(false);
                  onChange();
                } else if (!notifyOn)
                  void askNotify(game).then((ok) => {
                    setBlocked(!ok && notifyBlocked());
                    onChange();
                  });
              }}
            />
          </Row>
          {blocked && (
            <p className="t9 set-note" role="status">
              {'브라우저가 알림을 막고 있어요.\n주소창 자물쇠 → 알림 → 허용'}
            </p>
          )}
        </>
      )}
      <LobbyButton onLobby={onLobby} />
    </section>
  );
}

function LobbyButton({ onLobby, label = '로비로' }: { onLobby: () => void; label?: string }) {
  return <ActionButton className="set-lobby" onClick={onLobby}>{label}</ActionButton>;
}

function SoundSettings() {
  const bgmOn = useSyncExternalStore(onBgmChange, isBgmOn);
  const muted = useSyncExternalStore(onMuteChange, isMuted);
  return (
    <>
      <Row name="배경음">
        <Seg label="배경음" names={OFF_ON} value={bgmOn ? 1 : 0} onPick={(v) => setBgmOn(v === 1)} />
      </Row>
      <Row name="효과음">
        <Seg label="효과음" names={OFF_ON} value={muted ? 0 : 1} onPick={(v) => setMuted(v === 0)} />
      </Row>
    </>
  );
}

export function ChapterSettings({ game, onSpeedChange, exitButton, onRequestExit }: {
  game: Game;
  onSpeedChange: () => void;
  exitButton: RefObject<HTMLButtonElement | null>;
  onRequestExit: () => void;
}) {
  return (
    <div className="set-pane chapter-more-settings">
      <Row name="진행 속도">
        <SpeedSeg game={game} disabled={false} onChange={onSpeedChange} />
      </Row>
      <SoundSettings />
      <ActionButton className="set-lobby" ref={exitButton} aria-haspopup="dialog" onClick={onRequestExit}>게임 나가기</ActionButton>
    </div>
  );
}

/** 화면 확인용 -set-record-conflict. */
function devRecord(game: Game, t: GameTime): string {
  const s = JSON.parse(saveData(game)) as { account: { cash: number }; lastSeen?: { at: GameTime } };
  s.account.cash += 2_800_000;
  s.lastSeen = { at: { day: t.day + 7, minute: 20 * 60 + 35 } };
  return JSON.stringify(s);
}

function AccountPane({ game, inspect, onInspect }: { game: Game; inspect: RefObject<HTMLButtonElement | null>; onInspect?: () => void }) {
  const [asking, setAsking] = useState(() => devFlags.includes('logout'));
  const me = social.me();
  const stage = document.getElementById('stage');
  const leave = () => {
    save(game);
    track('logout');
    setAsking(false);
    void social.logout();
  };
  return (
    <section className="set-pane" role="tabpanel" aria-label={TAB_NAME.record}>
      {me ? (
        <div className="rec acct">
          <span className="t11">계정 · {me.name}</span>
          <ActionButton onClick={() => setAsking(true)}>
            로그아웃
          </ActionButton>
        </div>
      ) : (
        <div className="rec t9 sub">로그인한 계정 없음</div>
      )}
      {onInspect && (
        <div className="rec">
          <span className="t11">저장 기록</span>
          <ActionButton ref={inspect} onClick={onInspect}>확인</ActionButton>
        </div>
      )}
      {asking &&
        me &&
        stage &&
        createPortal(
          <Confirm id="logout-ttl" title="로그아웃할까요?" yes="로그아웃" onNo={() => setAsking(false)} onYes={leave}>
            이 기기의 기록은 남아요.
          </Confirm>,
          stage,
        )}
    </section>
  );
}

/** 확인 창(로그아웃, 친구 끊기·차단): 폰 모달과 같은 틀로 창 위에 뜬다. 무엇이 어떻게 되는지 한두 줄 적어 둔다 */
export function Confirm({ id, title, yes, children, onNo, onYes }: { id: string; title: string; yes: string; children: ReactNode; onNo: () => void; onYes: () => void }) {
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => no.current?.focus({ preventScroll: true }), []);
  const [leaving, close] = useLeave(onNo);
  return (
    <div className={`event-layer set-layer${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={() => close()} />
      <Panel className="modal set-confirm" role="dialog" aria-modal="true" aria-labelledby={id}>
        <span className="t14 title" id={id}>
          {title}
        </span>
        <span className="t9 sub txt">{children}</span>
        <ActionRow>
          <ActionButton ref={no} onClick={() => close()}>
            그만두기
          </ActionButton>
          <ActionButton variant="primary" onClick={onYes}>
            {yes}
          </ActionButton>
        </ActionRow>
      </Panel>
    </div>
  );
}
