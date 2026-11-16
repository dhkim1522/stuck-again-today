// 친구 화면 (사용자 결정 2026-11-16, 기획서 7장 "친구 화면", 시안 docs/pixel/friends.src.html).
// 증권 앱과 별개로 오른쪽 위 셋째 아이콘에서 연다. 수첩·설정과 같은 자리의 "메신저 창": 어두운 판에 연보라 테, 머리줄이 통째로 연보라.
// 탭 셋: 친구(목록) / 추가(내 코드·초대장과 복권·코드 넣기) / 나(친구에게 보이는 모습·공개 켬끔·차단한 사람).
// 친구를 누르면 창 안에서 상세가 밀려 들어온다: 접속, 보유 금액·누적 수익률, [보유 N][메시지], ⋯에서 친구 끊기·차단.
// 가입 전에는 같은 창에 소개 한 장(간단 가입·이어 하기). 서버 쪽 일은 social.ts만 부른다.

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MutableRefObject } from 'react';
import { createPortal } from 'react-dom';
import { FRIEND_NOTICES, fillNotice } from '../data/notices.ts';
import { STOCKS } from '../data/stocks.ts';
import type { GameTime } from '../engine/clock.ts';
import { receiveLottery } from '../engine/player.ts';
import { charCount, MESSAGE_MAX } from '../net/validate.ts';
import { AccountFlow, type AccountStep } from './Account.tsx';
import { Icon, Logo, paintRows } from './art.tsx';
import { useBackStep } from './backstep.ts';
import { useDragClose } from './drag.ts';
import { pct, tone, won } from './format.ts';
import { agoLabel, friendOrder, josa, mySnapshot, threadOf, timeLabel } from './friends.ts';
import { devFlags, save, world, type Game } from './game.ts';
import { LotteryModal } from './Lottery.tsx';
import { reducedMotion, useCloser, useLeave } from './motion.ts';
import { Confirm } from './Settings.tsx';
import { cleanCode, social, type Friend, type FriendSnapshot, type Profile, type SendResult, type Ticket } from './social.ts';
import './friends.css';

/** social의 동기 값(내 계정, 친구, 남은 복권, 메시지)이 바뀌면 다시 그린다 */
export function useSocial(): number {
  return useSyncExternalStore(social.subscribe, social.version, social.version);
}

const still = () => devFlags.includes('still');

// ───────── 작은 그림 ─────────

/** 친구 아이콘: 두 사람. 앞(왼쪽 아래)은 주황 후드의 나, 뒤(오른쪽 위)는 연보라 옷의 친구. 16×16칸 (시안 FR) */
const FR = [
  '.........kkkk...',
  '........kGGHHk..',
  '.......kHGHHHHk.',
  '.......kHssssHk.',
  '.......kHseseHk.',
  '...kkkkkHpsspHk.',
  '..kjjhhkkssssk..',
  '.khjhhhhkkkkkffk',
  '.khsssshkfffffFk',
  '.ksesseskffffFFk',
  '.kpsssspkffffFFk',
  '..ksssskfffffFFk',
  '.koookkooOkffFFk',
  'kooowoowoOOkfFFk',
  'koooooooOOOkFFFk',
  'koooooooOOOkFFFk',
];
const FR_PAL = { k: '#2a1e3a', s: '#f3c9a0', p: '#f0a0a0', e: '#2a1e3a', h: '#3a2630', j: '#5e3e46', o: '#f08a3a', O: '#c4632a', w: '#fff0d8', H: '#5a4470', G: '#7e66a0', f: '#cdbcf0', F: '#9d8fd0' };

function FrIcon({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, FR, FR_PAL), []);
  return <canvas ref={ref} width={16} height={16} className={className} aria-hidden="true" />;
}

/** 작은 그림 (12×12칸, 한 가지 색): 더 보기 ⋯, 자물쇠(비공개), 말풍선(메시지) */
const MINI: Record<'more' | 'lock' | 'bubble', string[]> = {
  more: ['............', '............', '............', '............', '............', '.cc..cc..cc.', '.cc..cc..cc.', '............', '............', '............', '............', '............'],
  lock: ['............', '....cccc....', '...c....c...', '...c....c...', '..cccccccc..', '..cccccccc..', '..cccccccc..', '..ccc..ccc..', '..cccccccc..', '..cccccccc..', '............', '............'],
  bubble: ['............', '............', '.cccccccccc.', '.cccccccccc.', '.c..c..c..c.', '.c..c..c..c.', '.cccccccccc.', '.cccccccccc.', '..cc........', '..c.........', '............', '............'],
};

function Mini({ name, color, size = 24 }: { name: keyof typeof MINI; color: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, MINI[name], { c: color }), [name, color]);
  return <canvas ref={ref} width={12} height={12} style={{ width: size, height: size }} className="fw-mini" aria-hidden="true" />;
}

/** 복권 딱지의 작은 표 (12×8, 가운데 점선은 구멍) */
const TICKET = ['yyyyyyyyyyyy', 'yyyy.yyyyyyy', 'yyyyyyyyyyyy', '.yyy.yyyyyy.', '.yyyyyyyyyy.', 'yyyy.yyyyyyy', 'yyyyyyyyyyyy', 'yyyy.yyyyyyy'];

function TicketPic({ color = '#fcd58e' }: { color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, TICKET, { y: color }), [color]);
  return <canvas ref={ref} width={12} height={8} className="fw-tkpic" aria-hidden="true" />;
}

/** "복권 N장 남음" / "복권 다 받음" 딱지 (초대장 보내기 단추 안) */
export function TicketBadge({ left }: { left: number }) {
  return (
    <span className={`fr-tk px6 t9${left ? '' : ' off'}`}>
      <TicketPic color={left ? '#fcd58e' : '#6258a0'} />
      <span>{left ? `복권 ${left}장 남음` : '복권 다 받음'}</span>
    </span>
  );
}

/** 빈 칸 그림: 실 전화기 (종이컵 둘을 잇는 실), 흐린 색. 48×32칸 */
function Cups() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 48, 32);
    const r = (x: number, y: number, w: number, h: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    const O = '#6258a0';
    const F = '#2a2550';
    const S = '#4a4478';
    for (let i = 0; i <= 10; i++) {
      const hh = 10 + Math.round(i * 0.6);
      const top = 16 - Math.ceil(hh / 2);
      for (const x of [3 + i, 44 - i]) {
        r(x, top, 1, hh, F);
        r(x, top, 1, 1, O);
        r(x, top + hh - 1, 1, 1, O);
      }
    }
    r(3, 11, 1, 10, O);
    r(44, 11, 1, 10, O);
    r(13, 8, 2, 16, O);
    r(33, 8, 2, 16, O);
    for (let x = 15; x < 33; x++) r(x, 16 + Math.round(3 * Math.sin((Math.PI * (x - 15)) / 18)), 1, 1, S);
  }, []);
  return <canvas ref={ref} width={48} height={32} className="fw-cups" aria-hidden="true" />;
}

/** 메시지 없음: 왼쪽 아래에서 오른쪽 위로 나는 종이비행기와 점선 자국. 32×24칸 */
function Plane() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    g.clearRect(0, 0, 32, 24);
    const A = '#4a4478';
    const B = '#2a2550';
    const E = '#6258a0';
    const px = (x: number, y: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    };
    // 몸통: 꼭짓점 (29,3) (12,10) (18,12) (21,19)
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 32; x++) {
        const t1 = (29 - 12) * (y - 10) - (3 - 10) * (x - 12) >= 0;
        const t2 = (18 - 29) * (y - 3) - (12 - 3) * (x - 29) >= 0;
        const t3 = (12 - 18) * (y - 12) - (10 - 12) * (x - 18) >= 0;
        if (t1 && t2 && t3) px(x, y, A);
        const u1 = (29 - 18) * (y - 12) - (3 - 12) * (x - 18) >= 0;
        const u2 = (21 - 29) * (y - 3) - (19 - 3) * (x - 29) >= 0;
        const u3 = (18 - 21) * (y - 19) - (12 - 19) * (x - 21) >= 0;
        if (u1 && u2 && u3) px(x, y, B);
      }
    for (let i = 0; i < 5; i++) px(9 - i * 2, 14 + i, E);
    for (const [x, y] of [
      [12, 10],
      [18, 12],
      [29, 3],
      [21, 19],
    ] as const)
      px(x, y, E);
  }, []);
  return <canvas ref={ref} width={32} height={24} className="fw-plane" aria-hidden="true" />;
}

/** 창의 테 (183×308칸을 2배로): 어두운 겉선, 연보라 테 2칸(위·왼쪽 밝게, 아래·오른쪽 어둡게), 안쪽 홈, 통째로 연보라인 머리줄 */
function drawFrame(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!;
  const W = 183;
  const H = 308;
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
  box(0, '#0d0b1a');
  box(1, '#b8a8e4');
  r(3, 1, W - 6, 1, '#efe8ff');
  r(1, 3, 1, H - 6, '#efe8ff');
  r(2, 2, 1, 1, '#efe8ff');
  r(3, H - 2, W - 6, 1, '#8a7cc0');
  r(W - 2, 3, 1, H - 6, '#8a7cc0');
  r(W - 3, H - 3, 1, 1, '#8a7cc0');
  box(3, '#0d0b1a');
  box(4, '#151228');
  // 머리줄: 연보라 판, 위 한 줄 밝게, 아래 그늘과 어두운 줄
  r(5, 4, W - 10, 24, '#cdbcf0');
  r(4, 6, W - 8, 22, '#cdbcf0');
  r(6, 4, W - 12, 1, '#e4daf8');
  r(4, 26, W - 8, 1, '#b4a4e0');
  r(4, 27, W - 8, 1, '#9d8fd0');
  r(4, 28, W - 8, 1, '#0d0b1a');
  r(4, 29, W - 8, 1, '#2a2550');
  // 머리줄 결: 아주 옅은 점 무늬 (메신저 창의 바탕 무늬)
  for (let y = 7; y < 25; y += 4) for (let x = 8 + (y % 8 ? 2 : 0); x < W - 8; x += 4) if ((x * 7 + y * 3) % 5 === 0) r(x, y, 1, 1, '#c2b0ec');
}

/** 아바타: 고른 색 바탕에 이름 첫 글자. 나는 잉크 바탕에 "나". on이면 오른쪽 아래 초록 점(접속 중) */
function Ava({ p, me, sm, on }: { p: Profile | null; me?: boolean; sm?: boolean; on?: boolean }) {
  return (
    <span className="fw-avaw">
      <span className={`fw-ava px6 ${sm ? 't9 sm' : 't11'}${me ? ' me' : ''}`} style={me || !p ? undefined : { background: p.color }} aria-hidden="true">
        {me ? '나' : p?.name.charAt(0)}
      </span>
      {on && <i className="on" />}
    </span>
  );
}

// ───────── 위쪽 아이콘 ─────────

/** 친구 아이콘 (수첩과 설정 사이). 친구 창이 열려 있으면 눌린 모양, 안 읽은 메시지가 있으면 빨간 점 */
export function FriendButton({ pressed, onPress }: { pressed: boolean; onPress: () => void }) {
  useSocial();
  const unread = social.me() ? social.friends().some((f) => f.unread > 0) : false;
  return (
    <button type="button" className="hbtn px6" aria-label={unread ? '친구, 새 메시지 있음' : '친구'} aria-pressed={pressed} onClick={onPress}>
      <FrIcon />
      {unread && <i className="new" />}
    </button>
  );
}

// ───────── 초대장 보내기 ─────────

/** 초대장: 폰은 기기 공유 시트, PC는 글과 주소를 복사. 보냈는지는 보지 않는다(기획서) */
export async function sendInvite(me: Profile): Promise<'shared' | 'copied'> {
  const text = fillNotice(FRIEND_NOTICES.invite.text, { name: me.name, code: me.code });
  const url = social.inviteUrl(me.code);
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: FRIEND_NOTICES.invite.title, text, url });
    } catch {
      // 공유 시트를 닫았어도 복권은 준다
    }
    return 'shared';
  }
  try {
    await navigator.clipboard?.writeText(`${text}\n${url}`);
  } catch {
    // 복사가 막혀도 복권은 준다
  }
  return 'copied';
}

/** 그날 (가짜 자료의 복권 하루 다섯 장) */
export const gameDate = (t: GameTime) => world.calendar.dateOf(t.day);

/** 창 위에 뜨는 것(복권, 가입 창, 확인 창)은 #stage에 */
export function OnStage({ children }: { children: React.ReactNode }) {
  const stage = document.getElementById('stage');
  return stage ? createPortal(children, stage) : null;
}

// ───────── 친구 창 ─────────

export type FriendTab = 'list' | 'add' | 'me';

/** 창을 열 때의 모습 (아이콘이면 목록. 화면 확인 주소는 상세·차림표·가입 창 등으로 바로) */
export interface FriendStart {
  tab: FriendTab;
  /** 이 친구의 상세 (보유 / 메시지) */
  detail?: { code: string; view: 'hold' | 'chat' };
  /** 상세에서 ⋯ 차림표, 끊기·차단 확인 창 */
  menu?: 'menu' | 'unfriend' | 'block';
  /** 가입·이어 하기 창 */
  account?: AccountStep;
  /** 남은 장으로 복권 한 장 */
  lottery?: boolean;
  /** 추가 탭의 친구 코드 칸에 바로 포커스 */
  focusCode?: boolean;
  /** 방금 추가한 친구 ("새" 딱지) */
  fresh?: string;
}

type Dlg = { k: 'lottery'; ticket: Ticket } | { k: 'account'; step: AccountStep };

/** 화면 확인용 -lottery의 복권은 한 번만 (개발 모드의 StrictMode는 효과를 두 번 부른다) */
let devLotteryTaken = false;

export function FriendWindow({
  game,
  t,
  start,
  enter,
  swap = false,
  closer,
  onClose,
}: {
  game: Game;
  t: GameTime;
  start: FriendStart;
  /** 오른쪽에서 밀려 들어오는 움직임 (화면 확인용 -still이면 없이) */
  enter: boolean;
  /** 수첩·설정에서 바로 바꿔 열었다: 덮개는 이미 덮여 있어 다시 어두워지지 않는다 */
  swap?: boolean;
  /** 위쪽 아이콘이 부드럽게 닫을 수 있게 닫기를 건네 둔다 */
  closer?: MutableRefObject<(() => void) | null>;
  onClose: () => void;
}) {
  useSocial();
  const me = social.me();
  const frame = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => drawFrame(frame.current!), []);
  const [tab, setTab] = useState<FriendTab>(start.tab);
  const [detail, setDetail] = useState<{ code: string; view: 'hold' | 'chat'; anim: boolean } | null>(() => (start.detail ? { ...start.detail, anim: enter } : null));
  const [popping, setPopping] = useState(false);
  const [menu, setMenu] = useState<{ anim: boolean } | null>(() => (start.menu === 'menu' ? { anim: enter } : null));
  const [ask, setAsk] = useState<'unfriend' | 'block' | null>(() => (start.menu === 'unfriend' || start.menu === 'block' ? start.menu : null));
  const [dlg, setDlg] = useState<Dlg | null>(() => (start.account ? { k: 'account', step: start.account } : null));
  const [fresh, setFresh] = useState<string | null>(start.fresh ?? null);
  const [toast, setToast] = useState(() => devFlags.includes('copied'));
  const [focusCode, setFocusCode] = useState(!!start.focusCode);
  const date = gameDate(t);

  // 열려 있는 동안은 친구 목록(접속·안 읽은 메시지)을 더 자주 받는다
  useEffect(() => {
    social.watchFriends(true);
    return () => social.watchFriends(false);
  }, []);
  // 화면 확인용 -lottery: 남은 장으로 복권 한 장
  useEffect(() => {
    if (start.lottery && !devLotteryTaken && (devLotteryTaken = true)) void social.takeTicket(date).then((ticket) => ticket && setDlg({ k: 'lottery', ticket }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 긁기 전에 창이 닫혔던(새로 고침 등) 복권이 있으면 이어서 긁는다 (서버)
  const leftover = me && !dlg ? social.unclaimedTicket() : null;
  useEffect(() => {
    if (leftover) setDlg({ k: 'lottery', ticket: leftover });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftover?.id]);

  // 친구들의 모습 (서버면 가까이 둔 사본, 가짜면 같은 세상에서 만든다). 친구·공개가 바뀌거나 시간이 흐르면 다시
  const friends = me ? social.friends() : [];
  const [got, setGot] = useState<Record<string, FriendSnapshot | null>>({});
  const key = `${social.version()}:${t.day}:${Math.floor(t.minute / 10)}`;
  useEffect(() => {
    let alive = true;
    if (me) void social.friendSnapshots(t).then((list) => alive && setGot(list));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 상세의 친구가 목록에서 사라졌으면(끊김·차단) 목록으로
  const cur = detail ? friends.find((f) => f.code === detail.code) : undefined;
  useEffect(() => {
    if (detail && me && !cur) setDetail(null);
  }, [detail, me, cur]);
  // 메시지를 보는 동안은 그 대화를 열어 둔다 (새 메시지를 받고 읽은 것으로)
  const chatCode = detail && cur && (detail.view === 'chat' || !cur.pub) ? detail.code : null;
  useEffect(() => {
    social.openChat(chatCode);
    return () => social.openChat(null);
  }, [chatCode]);

  // 닫을 때도 들어온 길로 (오른쪽으로 빠지며 옅어짐)
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  const move = leaving ? ' out' : enter ? ' in' : '';
  const shadeMove = leaving ? ' out' : enter && !swap ? ' in' : '';
  // 머리줄 빈 자리를 잡고 아래로 끌어 닫는다 (설정과 같다)
  const win = useRef<HTMLDivElement>(null);
  const grab = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  useDragClose(grab, win, 'drop', onClose, shade);

  const openDetail = (f: Friend) => {
    setMenu(null);
    setDetail({ code: f.code, view: f.unread > 0 ? 'chat' : 'hold', anim: !still() });
  };
  const back = () => {
    setMenu(null);
    if (reducedMotion() || still()) return setDetail(null);
    setPopping(true);
    setTimeout(() => {
      setPopping(false);
      setDetail(null);
    }, 200);
  };
  // 뒤로 가기(브라우저·안드로이드): 상세 → 목록 (창 닫기는 App)
  useBackStep(!!detail, 2, back);

  const pickTab = (k: FriendTab) => {
    setTab(k);
    setFocusCode(false);
  };

  /** 초대장 보내기 → 기기 공유 시트(PC는 복사) → 오늘 남은 장이 있으면 복권. 복권을 받았으면 true */
  const invite = async (): Promise<boolean> => {
    if (!me) return false;
    if ((await sendInvite(me)) === 'copied') {
      setToast(true);
      setTimeout(() => setToast(false), 1800);
    }
    const ticket = await social.takeTicket(date);
    if (ticket) setDlg((d) => (d?.k === 'lottery' && d.ticket.id === ticket.id ? d : { k: 'lottery', ticket }));
    return !!ticket;
  };

  const doAsk = async () => {
    const k = ask;
    const f = cur;
    setAsk(null);
    if (!k || !f) return;
    const ok = k === 'block' ? await social.block(f.code) : await social.unfriend(f.code);
    if (ok) {
      setDetail(null);
      setTab('list');
    }
  };

  const intro = !me;
  return (
    <>
      <div className={`fw-shade${shadeMove}`} ref={shade} onClick={close} />
      <div className={`fw${move}`} ref={win} role="dialog" aria-modal="true" aria-label="친구">
        <canvas className="fw-frame" ref={frame} width={183} height={308} aria-hidden="true" />
        <div className="fw-grab" ref={grab} aria-hidden="true" />
        {!detail ? (
          <div className="fw-title">
            <FrIcon />
            <span className="t11b">친구</span>
          </div>
        ) : (
          <>
            <button type="button" className="fw-hb bk" aria-label="목록으로" onClick={back}>
              <Icon name="back" />
            </button>
            {cur && (
              <div className="fw-dname">
                <Ava p={cur} sm />
                <span className="t11b">{cur.name}</span>
              </div>
            )}
            <button type="button" className="fw-hb more" aria-label="더 보기" aria-haspopup="menu" aria-expanded={!!menu} onClick={() => setMenu((m) => (m ? null : { anim: !still() }))}>
              <Mini name="more" color="#2a2550" />
            </button>
          </>
        )}
        <button type="button" className="fw-hb x" aria-label="친구 닫기" onClick={close}>
          <Icon name="x" />
        </button>

        {intro ? (
          <Intro onSignup={() => setDlg({ k: 'account', step: 'signup' })} onLogin={() => setDlg({ k: 'account', step: 'login' })} />
        ) : (
          !detail && (
            <>
              <div className="fw-tabs" role="tablist" aria-label="친구 탭">
                <button type="button" className="fw-tab px6 t9" role="tab" aria-selected={tab === 'list'} onClick={() => pickTab('list')}>
                  친구
                </button>
                <button type="button" className="fw-tab px6 t9" role="tab" aria-selected={tab === 'add'} onClick={() => pickTab('add')}>
                  <span>추가</span>
                  {social.ticketsLeft(date) > 0 && <TicketPic />}
                </button>
                <button type="button" className="fw-tab px6 t9" role="tab" aria-selected={tab === 'me'} onClick={() => pickTab('me')}>
                  나
                </button>
              </div>
              <div className="fw-sc" key={tab}>
                {tab === 'list' && (
                  <ListPane
                    game={game}
                    t={t}
                    friends={friends}
                    got={got}
                    fresh={fresh}
                    left={social.ticketsLeft(date)}
                    onMe={() => pickTab('me')}
                    onOpen={openDetail}
                    onInvite={() => void invite()}
                    onCode={() => {
                      setTab('add');
                      setFocusCode(true);
                    }}
                  />
                )}
                {tab === 'add' && (
                  <AddPane
                    me={me}
                    left={social.ticketsLeft(date)}
                    focus={focusCode}
                    onInvite={invite}
                    onAdded={(f) => {
                      setFresh(f.code);
                      pickTab('list');
                    }}
                  />
                )}
                {tab === 'me' && <MePane game={game} t={t} me={me} />}
              </div>
            </>
          )
        )}

        {detail && cur && (
          <Detail
            key={detail.code}
            f={cur}
            s={got[cur.code] ?? null}
            view={detail.view}
            className={popping ? ' out' : detail.anim ? ' in' : ''}
            onView={(v) => {
              setMenu(null);
              setDetail({ ...detail, view: v, anim: false });
            }}
          />
        )}
        {detail && menu && (
          <>
            <div className="fw-menu-bg" onClick={() => setMenu(null)} />
            <div className={`fw-menu px6${menu.anim ? ' in' : ''}`} role="menu">
              <div className="mi px6">
                <button
                  type="button"
                  className="t11"
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    setAsk('unfriend');
                  }}
                >
                  친구 끊기
                </button>
                <button
                  type="button"
                  className="t11"
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    setAsk('block');
                  }}
                >
                  차단
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {ask && cur && (
        <OnStage>
          {ask === 'unfriend' ? (
            <Confirm id="fw-ask" title={`${josa(cur.name, '과', '와')} 친구를 끊을까요?`} yes="끊기" onNo={() => setAsk(null)} onYes={() => void doAsk()}>
              서로의 친구 목록에서 빠지고 메시지도 지워져요.
            </Confirm>
          ) : (
            <Confirm id="fw-ask" title={`${josa(cur.name, '을', '를')} 차단할까요?`} yes="차단" onNo={() => setAsk(null)} onYes={() => void doAsk()}>
              친구에서 빠지고 메시지와 친구 추가를 받지 않아요. 나 탭에서 풀 수 있어요.
            </Confirm>
          )}
        </OnStage>
      )}
      {dlg && (
        <OnStage>
          {dlg.k === 'lottery' && (
            <LotteryModal
              ticket={dlg.ticket}
              onReveal={(prize) => {
                receiveLottery(game.account, world, t, prize);
                save(game);
                void social.claimTicket(dlg.ticket.id);
              }}
              onDone={() => {
                setDlg(null);
                // 남은 장이 있으면 추가 탭에서 또 보낼 수 있게
                if (social.ticketsLeft(date) > 0) pickTab('add');
              }}
            />
          )}
          {dlg.k === 'account' && (
            <AccountFlow
              start={dlg.step}
              onClose={() => setDlg(null)}
              onDone={() => {
                setDlg(null);
                pickTab('list');
              }}
            />
          )}
        </OnStage>
      )}
      {toast && (
        <OnStage>
          <div className="toast px6 t11" role="status">
            초대장을 복사했어요
          </div>
        </OnStage>
      )}
    </>
  );
}

// ───────── 친구 탭 (목록) ─────────

/** 목록 한 줄 (나 탭 미리보기·소개 예시도 같은 모양). div면 누를 수 없는 줄 */
function Row({
  p,
  me,
  s,
  pub,
  status,
  online,
  unread,
  fresh,
  mine,
  div,
  onClick,
}: {
  p: Profile | null;
  me?: boolean;
  s: FriendSnapshot | null;
  pub: boolean;
  /** 접속 줄 (접속 중이면 초록) */
  status: string;
  online?: boolean;
  unread?: boolean;
  fresh?: boolean;
  /** 맨 위 내 줄 (카드 바탕) */
  mine?: boolean;
  div?: boolean;
  onClick?: () => void;
}) {
  const hidden = !pub;
  const name = p?.name ?? '';
  const inner = (
    <>
      <Ava p={p} me={me} on={!hidden && online} />
      <span className="nm">
        <span className="n t11">
          <span>{name}</span>
          {fresh && <span className="nw px6 t9">새</span>}
          {unread && <i className="fw-dot" />}
        </span>
        <span className="s t9">
          {hidden ? (
            <>
              <Mini name="lock" color="#6258a0" size={16} />
              <span className="fw-dim">비공개</span>
            </>
          ) : (
            <span className={online ? 'onl' : 'sub'}>{status}</span>
          )}
        </span>
      </span>
      {!hidden && (
        <span className="pr">
          {s ? (
            <>
              <span className="t11">
                {won(s.stocks)}
                <small>원</small>
              </span>
              <span className={`t9 ${tone(s.invest) || 'sub'}`}>{pct(s.invest)}</span>
            </>
          ) : (
            <span className="t9 fw-dim">기록 없음</span>
          )}
        </span>
      )}
    </>
  );
  const label = `${name}${hidden ? ', 비공개' : `${status ? `, ${status}` : ''}${s ? `, 보유 금액 ${won(s.stocks)}원, 누적 ${pct(s.invest)}` : ''}`}${unread ? ', 안 읽은 메시지' : ''}`;
  const cls = `fw-row${mine ? ' mine px6' : ''}`;
  return div ? (
    <div className={cls} aria-label={label} role="img">
      {inner}
    </div>
  ) : (
    <button type="button" className={cls} aria-label={label} onClick={onClick}>
      {inner}
    </button>
  );
}

/** 마지막 접속 줄 */
const statusOf = (f: Friend) => (f.online ? '접속 중' : f.seen != null ? agoLabel(f.seen) : '');

function ListPane({
  game,
  t,
  friends,
  got,
  fresh,
  left,
  onMe,
  onOpen,
  onInvite,
  onCode,
}: {
  game: Game;
  t: GameTime;
  friends: Friend[];
  got: Record<string, FriendSnapshot | null>;
  fresh: string | null;
  left: number;
  onMe: () => void;
  onOpen: (f: Friend) => void;
  onInvite: () => void;
  onCode: () => void;
}) {
  // "3분 전"이 흘러가게 1분마다 다시 그린다
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  const me = social.me();
  if (!friends.length) {
    return (
      <section className="fw-pane" role="tabpanel" aria-label="친구 목록">
        <div className="fw-empty">
          <Cups />
          <span className="t9 sub">친구 없음</span>
          <button type="button" className="btn main px6 t11b fw-inv" onClick={onInvite}>
            <span>초대장 보내기</span>
            <TicketBadge left={left} />
          </button>
          <button type="button" className="btn px6 t11 fw-btn" onClick={onCode}>
            친구 코드 넣기
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="fw-pane" role="tabpanel" aria-label="친구 목록">
      <Row p={me} me mine s={mySnapshot(game, t)} pub status={social.isPublic() ? '나' : '나 · 비공개'} onClick={onMe} />
      <div className="fw-lhead t9">
        <span>친구 {friends.length}명</span>
        <span>보유 금액 · 누적</span>
      </div>
      {friendOrder(friends).map((f) => (
        <Row key={f.code} p={f} s={got[f.code] ?? null} pub={f.pub} status={statusOf(f)} online={f.online} unread={f.unread > 0} fresh={f.code === fresh} onClick={() => onOpen(f)} />
      ))}
    </section>
  );
}

// ───────── 추가 탭 (예전 친구 추가 창) ─────────

/** 화면 확인용: -code(코드를 넣어 찾은 모습), -wrong(없는 코드) */
const devCode = () => (devFlags.includes('code') ? 'Y6GW3K' : devFlags.includes('wrong') ? 'K3MQ8T' : '');

function AddPane({ me, left, focus, onInvite, onAdded }: { me: Profile; left: number; focus: boolean; onInvite: () => Promise<boolean>; onAdded: (f: Friend) => void }) {
  const [code, setCode] = useState(devCode);
  const [found, setFound] = useState<Profile | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [invCopied, setInvCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus) input.current?.focus({ preventScroll: true });
  }, [focus]);
  // 6자를 다 넣으면 찾아 본다
  useEffect(() => {
    let alive = true;
    setFound(undefined);
    if (code.length === 6) void social.lookup(code).then((p) => alive && setFound(p));
    return () => {
      alive = false;
    };
  }, [code]);
  const flash = (set: (v: boolean) => void) => {
    set(true);
    setTimeout(() => set(false), 1400);
  };
  const copy = () => {
    void navigator.clipboard?.writeText(me.code).catch(() => {});
    flash(setCopied);
  };
  const invite = async () => {
    // 복권을 받지 못하면(오늘 다 받음) 복사됐다는 것만 알린다
    if (!(await onInvite())) flash(setInvCopied);
  };
  const add = async () => {
    if (!found) return;
    const f = await social.addFriend(found.code);
    if (f) {
      setCode('');
      onAdded(f);
    }
  };
  return (
    <section className="fw-pane fw-add" role="tabpanel" aria-label="친구 추가">
      <div className="fw-codebox px6">
        <span className="col">
          <span className="t9 sub">내 코드</span>
          <span className="t14 code">{me.code}</span>
        </span>
        <button type="button" className="fw-copy px6 t9" onClick={copy}>
          {copied ? '복사됨' : '복사'}
        </button>
      </div>
      <button type="button" className="btn main px6 t11b fw-inv" onClick={() => void invite()}>
        <span>{invCopied ? '복사됨' : '초대장 보내기'}</span>
        <TicketBadge left={left} />
      </button>
      <span className="t9 sub fw-lab">친구 코드</span>
      <div className="fw-inrow">
        <input
          ref={input}
          className="fw-field code px6 t11"
          maxLength={6}
          placeholder="------"
          autoComplete="off"
          spellCheck={false}
          aria-label="친구 코드"
          value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && void add()}
        />
        <button type="button" className="btn px6 t11 fw-addbtn" disabled={!found} onClick={() => void add()}>
          추가
        </button>
      </div>
      {found === null && <span className="t9 fw-warn">없는 코드 · 다시 확인해 주세요</span>}
      {found && (
        <div className="fw-found px6">
          <Ava p={found} sm />
          <span className="t11">{found.name}</span>
        </div>
      )}
    </section>
  );
}

// ───────── 나 탭 ─────────

function MePane({ game, t, me }: { game: Game; t: GameTime; me: Profile }) {
  useEffect(() => void social.loadBlocked(), []);
  const pub = social.isPublic();
  const blocked = social.blocked();
  return (
    <section className="fw-pane fw-me" role="tabpanel" aria-label="나">
      <span className="t9 fw-lab2">친구에게 보이는 모습</span>
      {/* 친구 쪽에서 보이는 내 줄: 켜면 금액·누적·접속, 끄면 이름과 자물쇠 "비공개"만 */}
      <Row p={me} mine div s={mySnapshot(game, t)} pub={pub} status="접속 중" online />
      <div className="srow">
        <span className="t11">
          친구에게
          <br />내 기록 보이기
        </span>
        <span className="seg px6" role="group" aria-label="친구에게 내 기록 보이기">
          {(['끔', '켬'] as const).map((n, i) => (
            <button key={n} type="button" className="px6 t9" aria-pressed={pub === (i === 1)} onClick={() => void social.setPublic(i === 1)}>
              {n}
            </button>
          ))}
        </span>
      </div>
      <span className="t9 fw-lab2 gap">차단한 사람</span>
      {!blocked.length && (
        <div className="fw-blk">
          <span className="t9 fw-dim">없음</span>
        </div>
      )}
      {blocked.map((b) => (
        <div key={b.code} className="fw-blk">
          <Ava p={b} sm />
          <span className="t11 nm">{b.name}</span>
          <button type="button" className="fw-sbtn px6 t9" onClick={() => void social.unblock(b.code)}>
            풀기
          </button>
        </div>
      ))}
    </section>
  );
}

// ───────── 상세 (창 안에서 오른쪽에서 밀려 들어온다) ─────────

/** 종목 이름 (모르는 종목이면 id 그대로) */
const STOCK = new Map(STOCKS.map((s) => [s.id, s]));

function Detail({ f, s, view, className, onView }: { f: Friend; s: FriendSnapshot | null; view: 'hold' | 'chat'; className: string; onView: (v: 'hold' | 'chat') => void }) {
  const chat = view === 'chat' || !f.pub;
  return (
    <div className={`fw-d${className}`}>
      {f.pub ? (
        <>
          <div className="fw-dstat t9">
            {f.online ? (
              <>
                <i />
                <span className="onl">접속 중</span>
              </>
            ) : (
              f.seen != null && <span>마지막 접속 {agoLabel(f.seen)}</span>
            )}
          </div>
          {!chat && (
            <div className="fw-sum px6">
              <div className="kv">
                <span className="t9 sub">보유 금액</span>
                <span className="t14 big">
                  {won(s?.stocks ?? 0)}
                  <small>원</small>
                </span>
              </div>
              <div className="kv">
                <span className="t9 sub">누적 수익률</span>
                <span className={`t11 ${tone(s?.invest ?? 0)}`}>{s ? pct(s.invest) : '-'}</span>
              </div>
            </div>
          )}
          <div className="fw-chips" role="group" aria-label="보기">
            <button type="button" className="px6 t9" aria-pressed={!chat} onClick={() => onView('hold')}>
              보유 {s?.holdings.length ?? 0}
            </button>
            <button type="button" className="px6 t9" aria-pressed={chat} onClick={() => onView('chat')}>
              <span>메시지</span>
              {f.unread > 0 && !chat && <i className="fw-dot" />}
            </button>
          </div>
        </>
      ) : (
        // 비공개: 이름만. 접속·기록 대신 자물쇠 한 줄, 메시지는 그대로
        <div className="fw-priv px6">
          <Mini name="lock" color="#9d97d6" />
          <span className="t11">기록 비공개</span>
        </div>
      )}
      {chat ? <Chat f={f} priv={!f.pub} /> : <Holdings s={s} />}
    </div>
  );
}

function Holdings({ s }: { s: FriendSnapshot | null }) {
  if (!s?.holdings.length)
    return (
      <div className="fw-dpanel">
        <div className="fw-hempty t9">보유 종목 없음</div>
      </div>
    );
  return (
    <div className="fw-dpanel">
      <div className="fw-hhead t9">
        <span>종목 · 평균 매수가</span>
        <span>수익률</span>
      </div>
      <div className="fw-scroll">
        {s.holdings.map((h) => {
          const st = STOCK.get(h.stock);
          return (
            <div key={h.stock} className="fw-hrow">
              {st ? <Logo stock={st} /> : <span className="fw-nologo" />}
              <span className="nm">
                <span className="t11">{st?.name ?? h.stock}</span>
                {h.avg != null && <span className="t9 sub">{won(h.avg)}원</span>}
              </span>
              <span className={`t11 ${tone(h.rate)}`}>{pct(h.rate)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 보내지 못했을 때 입력 줄 위의 한 줄 */
const SEND_FAIL: Record<Exclude<SendResult, 'ok'>, string> = {
  invalid: '보낼 수 없는 글이에요',
  'too-many': '너무 빨라요 · 잠시 뒤에 보내 주세요',
  gone: '친구가 아니라 보낼 수 없어요',
  offline: '연결이 안 돼요 · 잠시 뒤에 다시',
};

function Chat({ f, priv }: { f: Friend; priv: boolean }) {
  useSocial();
  const list = social.messages(f.code);
  const [text, setText] = useState('');
  const [fail, setFail] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // 처음 그릴 때 있던 말풍선은 그대로, 그 뒤에 들어온 것만 아래에서 살짝 올라온다
  const known = useRef<Set<string> | null>(null);
  if (known.current == null && list) known.current = new Set(list.map((m) => m.id));
  const n = list?.length ?? 0;
  const lastId = list?.[n - 1]?.id;
  useLayoutEffect(() => {
    const b = box.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [n, lastId]);
  const count = charCount(text);
  const send = async () => {
    const v = text.trim();
    if (!v) return;
    setText('');
    setFail(null);
    const r = await social.sendMessage(f.code, v);
    if (r !== 'ok') {
      setText(v);
      setFail(SEND_FAIL[r]);
    }
  };
  const rows = list ? threadOf(list) : [];
  return (
    <div className={`fw-dpanel fw-chat${priv ? ' priv' : ''}`}>
      <div className="fw-thread fw-scroll" ref={box} aria-live="polite">
        <div className="tin">
          {list && !list.length && (
            <div className="fw-mempty">
              <Plane />
              <span className="t9">메시지 없음</span>
            </div>
          )}
          {rows.map((r, i) =>
            'day' in r ? (
              <span key={`d${i}`} className="fw-day t9">
                {r.day}
              </span>
            ) : (
              <div key={r.msg.id} className={`fw-msg ${r.msg.mine ? 'me' : 'them'}${known.current && !known.current.has(r.msg.id) && !still() ? ' in' : ''}${r.msg.pending ? ' pending' : ''}`}>
                <span className="bub px6 t11">{r.msg.text}</span>
                <span className="tm t9">{timeLabel(r.msg.at)}</span>
              </div>
            ),
          )}
        </div>
      </div>
      {fail && <span className="t9 fw-warn fw-sendfail">{fail}</span>}
      <div className="fw-send">
        <span className="fbox">
          <input
            className="fw-field px6 t11"
            placeholder="메시지"
            aria-label="메시지"
            autoComplete="off"
            enterKeyHint="send"
            value={text}
            onChange={(e) => {
              setFail(null);
              setText([...e.target.value.replace(/[\r\n]/g, ' ')].slice(0, MESSAGE_MAX).join(''));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <span className={`cnt t9${count >= MESSAGE_MAX ? ' full' : ''}`}>
            {count}/{MESSAGE_MAX}
          </span>
        </span>
        <button type="button" className="btn main px6 t11b fw-sendbtn" disabled={!text.trim()} onClick={() => void send()}>
          보내기
        </button>
      </div>
    </div>
  );
}

// ───────── 가입 전: 소개 한 장 ─────────

/** 소개의 예시 친구 둘 (시안과 같은 값, 누를 수 없음) */
const EXAMPLE: { p: Profile; s: FriendSnapshot; status: string; online: boolean }[] = [
  { p: { name: '은빈', code: '', color: '#f6aaa2' }, s: { at: 0, stocks: 3_336_425, invest: 0.222, holdings: [] }, status: '접속 중', online: true },
  { p: { name: '건우', code: '', color: '#a8dcae' }, s: { at: 0, stocks: 1_204_800, invest: -0.031, holdings: [] }, status: '2시간 전', online: false },
];

function Intro({ onSignup, onLogin }: { onSignup: () => void; onLogin: () => void }) {
  return (
    <div className="fw-intro">
      <div className="fw-ex px6" role="img" aria-label="친구 화면 예시">
        <span className="extag px6 t9">예시</span>
        {EXAMPLE.map((x) => (
          <Row key={x.p.name} p={x.p} s={x.s} pub status={x.status} online={x.online} div />
        ))}
        <div className="fw-msg them">
          <span className="bub px6 t11">나 또 물렸어</span>
          <span className="tm t9">12:31</span>
        </div>
        <div className="fw-msg me">
          <span className="bub px6 t11">나도</span>
          <span className="tm t9">12:32</span>
        </div>
      </div>
      <h2 className="t14 fw-motto">같은 세상, 다른 선택</h2>
      <ul className="fw-feats">
        <li>
          <Icon name="chart" className="feat" />
          <span className="t11">친구의 종목과 수익률</span>
        </li>
        <li>
          <Mini name="bubble" color="#cdbcf0" />
          <span className="t11">1:1 메시지</span>
        </li>
        <li>
          <TicketPic />
          <span className="t11">초대하면 즉석 복권</span>
        </li>
      </ul>
      <button type="button" className="btn main px6 t11b fw-join" onClick={onSignup}>
        간단 가입
      </button>
      <button type="button" className="fw-lnk t9" onClick={onLogin}>
        이어 하기
      </button>
    </div>
  );
}

export type { Ticket };
