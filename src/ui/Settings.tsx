// 설정 (기획서 7장 "수첩과 설정", 사용자 결정 2026-11-15). 시안: docs/pixel/settings.src.html
// 화면 오른쪽 위 톱니 아이콘으로 연다. 테스트 도구의 실제 조작은 사용자 테스트판에 있다.
// 배속은 2026-11-17부터 시계 아래(SpeedSeg.tsx)로 옮겼다(사용자 결정).
// 수첩(밝은 종이)과 달리 "게임 밖의 기계": 어두운 판에 연보라 쇠테, 귀퉁이 나사. 덮개·자리·겹침 규칙은 수첩과 같다.
// 설명하는 줄은 두지 않는다(CONTENT_RULES.md 3장): 항목 이름과 고르기만.

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MONEY } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { dreamReset, type CardShown } from '../engine/player.ts';
import { ICON, Icon, paintRows } from './art.tsx';
import type { Level } from './breaking.ts';
import type { NewsEntry } from './news.ts';
import { TEST_TOOLS, devFlags, save, world, type Game } from './game.ts';
import { track } from './metrics.ts';
import { useCloser, useLeave } from './motion.ts';
import { useDragClose } from './drag.ts';
import { isBgmOn, onBgmChange, setBgmOn } from './music.ts';
import { askNotify, canNotify, declineNotify, notifyState } from './notify.ts';
import { iosTab } from './push.ts';
import { SET_TABS, TEST_PAGE, keepSetTab, type SetTab } from './settings.ts';
import { isMuted, onMuteChange, setMuted } from './sound.ts';
import { social } from './social.ts';
import { useSocial } from './Friends.tsx';
import { TestPane } from './TestPanel.tsx';
import './settings.css';

const TAB_NAME: Record<SetTab, string> = { game: '게임', sound: '소리', record: '기록', test: '테스트 도구' };

/** 설정이 열려 있으면 눌린 모양(pressed). 누르면 열리고, 열린 채 다시 누르면 닫힌다(App.tsx pressSettings) */
export function SettingsButton({ pressed, onPress }: { pressed: boolean; onPress: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, ICON.gear, { c: '#d9e3e5' }), []);
  return (
    <button type="button" className="hbtn px6" aria-label="설정" aria-pressed={pressed} onClick={onPress}>
      <canvas ref={ref} width={ICON.gear.length} height={ICON.gear.length} aria-hidden="true" />
    </button>
  );
}

/** 테스트로 빠르게 감는 중(위쪽 배속 1·2·4배보다 빠름)이면 아이콘 아래에 딱지. 누르면 설정의 테스트 탭 */
export function FastChip({ game, onOpen }: { game: Game; onOpen: () => void }) {
  if (!TEST_TOOLS || game.clock.speed <= 4) return null;
  return (
    <button type="button" className="ffchip px6 t9" aria-label={`테스트 ${game.clock.speed}배, 누르면 테스트 도구`} onClick={onOpen}>
      테스트 {game.clock.speed}배
    </button>
  );
}

// ───────── 쇠테 (183×308칸을 2배로) ─────────

/** 설정 창의 높이 (px): 가장 크면 수첩과 같은 616, 가장 작아도 머리줄·탭·두 줄은 들어가게 */
const WIN_MAX = 616;
const WIN_MIN = 300;

/** 어두운 겉선, 연보라 쇠테 2칸(위·왼쪽 밝게, 아래·오른쪽 어둡게), 안쪽 어두운 홈, 머리줄, 귀퉁이 나사 넷. H는 칸 수(창 높이의 절반) */
function drawFrame(c: HTMLCanvasElement, H: number): void {
  const g = c.getContext('2d')!;
  const W = 183;
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const box = (i: number, col: string) => {
    r(i + 2, i, W - 2 * i - 4, H - 2 * i, col);
    r(i + 1, i + 1, W - 2 * i - 2, H - 2 * i - 2, col);
    r(i, i + 2, W - 2 * i, H - 2 * i - 4, col);
  };
  g.clearRect(0, 0, W, H);
  box(0, '#101522');
  box(1, '#8393af');
  r(3, 1, W - 6, 1, '#e0e4ed'); // 쇠테 위·왼쪽 밝게
  r(1, 3, 1, H - 6, '#e0e4ed');
  r(2, 2, 1, 1, '#e0e4ed');
  r(3, H - 2, W - 6, 1, '#5b6a86');
  r(W - 2, 3, 1, H - 6, '#5b6a86');
  r(W - 3, H - 3, 1, 1, '#5b6a86');
  box(3, '#101522'); // 안쪽 홈
  box(4, '#191f31');
  r(5, 4, W - 10, 24, '#252d43'); // 머리줄
  r(4, 6, W - 8, 22, '#252d43');
  r(4, 28, W - 8, 1, '#101522');
  r(4, 29, W - 8, 1, '#343e59');
  for (const [x, y] of [
    [30, 1],
    [74, 2],
    [120, 1],
    [160, 2],
  ] as const)
    r(x, y, 3, 1, '#b4bed5'); // 쇠테 결
  const screw = (x: number, y: number) => {
    r(x, y, 3, 3, '#5b6a86');
    r(x, y, 2, 1, '#b4bed5');
    r(x, y + 1, 1, 1, '#b4bed5');
    r(x + 1, y + 1, 1, 1, '#343e59');
    r(x + 2, y + 2, 1, 1, '#4d5975');
  };
  screw(7, 7);
  screw(W - 10, 7);
  screw(7, H - 10);
  screw(W - 10, H - 10);
}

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
  /** 배속·시간을 바꿨다 (위쪽 딱지와 시계를 다시 그린다) */
  onChange: () => void;
  canFastForward: boolean;
  onFastForward: () => void;
  onTestEvent: (entry: NewsEntry, level: Level | 0) => void;
  onTestLifeCard: (card: CardShown) => void;
}) {
  const frame = useRef<HTMLCanvasElement>(null);
  const sc = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const grab = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  // 창 높이는 내용에 맞춘다 (내용 칸 위 124px + 내용 + 아래 18px, 가장 크면 616px이고 넘치면 내용 칸이 스크롤)
  const [h, setH] = useState(WIN_MAX);
  useLayoutEffect(() => {
    const el = sc.current!.firstElementChild as HTMLElement | null;
    const fit = () => setH(Math.min(WIN_MAX, Math.max(WIN_MIN, Math.ceil((124 + (el?.offsetHeight ?? 0) + 18) / 2) * 2)));
    fit();
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab]);
  useLayoutEffect(() => drawFrame(frame.current!, h / 2), [h]);
  // 탭을 바꾸면 맨 위, 본 탭을 기억
  useLayoutEffect(() => {
    sc.current!.scrollTop = 0;
    keepSetTab(tab);
  }, [tab]);
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  useEffect(() => onMuteChange(changed), []);
  useEffect(() => onBgmChange(changed), []);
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
      <div className={`set-win${move}`} ref={win} role="dialog" aria-modal="true" aria-label="설정" style={{ height: h }}>
        <canvas className="set-frame" ref={frame} width={183} height={h / 2} style={{ height: h }} aria-hidden="true" />
        <div className="set-grab" ref={grab} aria-hidden="true" />
        <div className="wtitle">
          <Icon name="gear" />
          <span className="t11b">설정</span>
        </div>
        <button type="button" className="wclose px6" aria-label="설정 닫기" onClick={close}>
          <Icon name="x" />
        </button>
        <div className="stabs" role="tablist" aria-label="설정 탭">
          {SET_TABS.map((k) => (
            <button key={k} type="button" className={`stab px6 t9${k === 'test' ? ' test' : ''}`} role="tab" aria-selected={tab === k} onClick={() => onTab(k)}>
              {TAB_NAME[k]}
            </button>
          ))}
        </div>
        <div className="set-sc" ref={sc} style={{ height: h - 140 }}>
          {tab === 'game' && <GamePane game={game} onChange={touched} />}
          {tab === 'sound' && <SoundPane />}
          {tab === 'record' && <RecordPane game={game} t={t} />}
          {tab === 'test' && (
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
                <a className="tb px6 t9" href={TEST_PAGE}>별도 테스트판 열기</a>
              </section>
            )
          )}
        </div>
      </div>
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
        <button key={n} type="button" className="px6 t9" aria-pressed={value === i} onClick={() => onPick(i as 0 | 1)}>
          {n}
        </button>
      ))}
    </span>
  );
}

const OFF_ON: [string, string] = ['끔', '켬'];

/** 브라우저가 알림을 막고 있다 (한 번 거절했거나 사이트 설정에서 막음). 켬을 눌러도 물어볼 수 없다 */
const notifyBlocked = () => canNotify() && Notification.permission === 'denied';

function GamePane({ game, onChange }: { game: Game; onChange: () => void }) {
  const notifyOn = !!notifyState(game).on;
  // 켬을 눌렀는데 브라우저가 막고 있으면 그 까닭과 푸는 법 한 줄 (화면 확인 -blocked)
  const [blocked, setBlocked] = useState(() => devFlags.includes('blocked'));
  return (
    <section className="set-pane" role="tabpanel" aria-label="게임">
      {/* 아이폰은 홈 화면에 추가한 앱에서만 알림이 된다 (사파리 탭에는 알림이 없다). 화면 확인 -ios */}
      {(devFlags.includes('ios') || (!canNotify() && iosTab())) && (
        <>
          <Row name="알림" note>
            <span className="t9 set-result">홈 화면 앱에서만 돼요</span>
          </Row>
          <p className="t9 set-note">{'아이폰은 공유 → 홈 화면에 추가한 뒤\n그 앱에서 켤 수 있어요.'}</p>
        </>
      )}
      {canNotify() && !devFlags.includes('ios') && (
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
    </section>
  );
}

function SoundPane() {
  return (
    <section className="set-pane" role="tabpanel" aria-label="소리">
      <Row name="배경음">
        <Seg label="배경음" names={OFF_ON} value={isBgmOn() ? 1 : 0} onPick={(v) => setBgmOn(v === 1)} />
      </Row>
      <Row name="효과음">
        <Seg label="효과음" names={OFF_ON} value={isMuted() ? 0 : 1} onPick={(v) => setMuted(v === 0)} />
      </Row>
    </section>
  );
}

function RecordPane({ game, t }: { game: Game; t: GameTime }) {
  // 화면 확인용 -dream(꿈이었다 확인), -logout(로그아웃 확인)
  const [asking, setAsking] = useState<'dream' | 'logout' | null>(() => (devFlags.includes('dream') ? 'dream' : devFlags.includes('logout') ? 'logout' : null));
  useSocial();
  const me = social.me();
  const stage = document.getElementById('stage');
  const wake = () => {
    dreamReset(game.account, world, t);
    track('reset');
    save(game);
    setAsking(null);
  };
  const leave = () => {
    save(game);
    track('logout');
    setAsking(null);
    void social.logout();
  };
  const no = () => setAsking(null);
  return (
    <section className="set-pane" role="tabpanel" aria-label="기록">
      <div className="rec">
        <span className="t11">처음부터 다시</span>
        <button type="button" className="btn px6 t11" onClick={() => setAsking('dream')}>
          꿈이었다
        </button>
      </div>
      {me && (
        <div className="rec acct">
          <span className="t11">계정 · {me.name}</span>
          <button type="button" className="btn px6 t11" onClick={() => setAsking('logout')}>
            로그아웃
          </button>
        </div>
      )}
      {asking === 'dream' &&
        stage &&
        createPortal(
          <Confirm id="dream-ttl" title="전부 꿈이었다면" yes="꿈에서 깨기" onNo={no} onYes={wake}>
            내 주식과 현금이 처음 {MONEY.startCash / 10_000}만 원으로 돌아가요. 세상의 주가와 사건은 그대로 흘러가요. 되돌릴 수 없어요.
          </Confirm>,
          stage,
        )}
      {asking === 'logout' &&
        stage &&
        createPortal(
          <Confirm id="logout-ttl" title="로그아웃할까요?" yes="로그아웃" onNo={no} onYes={leave}>
            이 기기의 기록은 남아요.
          </Confirm>,
          stage,
        )}
    </section>
  );
}

/** 확인 창(꿈이었다·로그아웃, 친구 끊기·차단): 폰 모달과 같은 틀로 창 위에 뜬다. 무엇이 어떻게 되는지 한두 줄 적어 둔다 */
export function Confirm({ id, title, yes, children, onNo, onYes }: { id: string; title: string; yes: string; children: ReactNode; onNo: () => void; onYes: () => void }) {
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => no.current?.focus({ preventScroll: true }), []);
  const [leaving, close] = useLeave(onNo);
  return (
    <div className={`event-layer set-layer${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={() => close()} />
      <div className="modal set-confirm px10" role="dialog" aria-modal="true" aria-labelledby={id}>
        <span className="t14 title" id={id}>
          {title}
        </span>
        <span className="t9 sub txt">{children}</span>
        <div className="btns">
          <button type="button" className="btn px6 t11" ref={no} onClick={() => close()}>
            그만두기
          </button>
          <button type="button" className="btn main px6 t11b" onClick={onYes}>
            {yes}
          </button>
        </div>
      </div>
    </div>
  );
}
