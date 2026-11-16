// 수첩 (기획서 7장 "수첩", 사용자 결정 2026-11-15). 시안: docs/pixel/notebook.src.html
// 생활 기능은 증권 앱 밖, 화면 오른쪽 위 [수첩] 아이콘으로 연다. 칸 다섯: 가계부 / 목표 / 일기 / 친구(V3-3) / 도감. 설정은 따로(Settings.tsx).
// 친구 칸은 계정이 있어야 연다: 처음 누르면 간단 가입(Account.tsx)부터. 친구 추가·복권·가입 창은 수첩 위에 뜬다(Friends.tsx, Lottery.tsx).
// 가계부는 현금과 이번 달 수입·지출만, 목표는 총자산·누적 수익(투자로 번 돈만)·다음 목표·지난 목표.
// 덮개가 장면과 폰을 덮어 폰·설정과 동시에 열리지 않는다. 이벤트 모달·결산·도감 자세히 보기는 수첩 위에 뜨고, 닫으면 수첩으로 돌아온다.
// 돈이 들고 나는 것은 등락 색을 쓰지 않는다(들어오는 돈은 --pen-in에 +, 나가는 돈은 잉크 색에 -). 빨강·파랑은 투자 결과에만.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject } from 'react';
import { MILESTONES } from '../data/milestones.ts';
import { MONEY } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { investProfit, livingCosts, portfolio, receiveLottery, type DayRecord } from '../engine/player.ts';
import { AccountFlow, type AccountStep } from './Account.tsx';
import { FriendAdd, FriendPage, OnStage, sendInvite, useSocial } from './Friends.tsx';
import { LotteryModal } from './Lottery.tsx';
import { social, type Ticket } from './social.ts';
import { Icon, paintRows } from './art.tsx';
import { monthBudget } from './budget.ts';
import { DexView, Stamp } from './DexView.tsx';
import { dateLabel, pct, signedWon, won } from './format.ts';
import { devFlags, save, world, type Game } from './game.ts';
import { useCloser, useLeave } from './motion.ts';
import { useDragClose } from './drag.ts';
import { hasNewDiary, hasNewFriend, NOTE_TABS, seeNoteTab, type NoteTab } from './note.ts';
import { canShareFiles } from './shareCard.ts';
import './notebook.css';

/** 칸 딱지: 가계부만 너비 60, 나머지는 48(글자 36px + 여백). 닫기는 x 318 그대로 (시안 notebook.src.html) */
const TAB: Record<NoteTab, { name: string; x: number; w?: number; tc: string; tc2: string }> = {
  home: { name: '가계부', x: 44, w: 60, tc: '#fcd58e', tc2: '#d8b77e' },
  goal: { name: '목표', x: 108, tc: '#9ccbec', tc2: '#82aecb' },
  diary: { name: '일기', x: 160, tc: '#f6aaa2', tc2: '#d39490' },
  friend: { name: '친구', x: 212, tc: '#cdbcf0', tc2: '#ad9fd2' },
  dex: { name: '도감', x: 264, tc: '#a8dcae', tc2: '#8fbc98' },
};

/** 종이 위의 등락 색 (폰의 --up/--down보다 한 단 짙다) */
const penTone = (n: number) => (n > 0 ? 'pu' : n < 0 ? 'pn' : '');
/** 돈 한 줄의 색: 들어오는 돈은 --pen-in, 나가는 돈은 잉크 색 */
const flowTone = (n: number) => (n > 0 ? 'pi' : '');

// ───────── 수첩 아이콘 (오른쪽 위, 설정 아이콘 옆) ─────────

/** 빨간 가죽, 왼쪽 스프링 넷, 크림색 이름표, 오른쪽 고무줄, 아래로 늘어진 리본. 16×16칸을 2배로, 색을 그대로 (시안 settings.src.html) */
const NB = [
  '................',
  '...kkkkkkkkbkkk.',
  '...klllllllbllk.',
  '.wwwwccccccbcck.',
  '..ssccpppppbcck.',
  '...kccpqqqpbcck.',
  '.wwwwcpppppbcck.',
  '..sscccccccbcck.',
  '...kcccccccbcck.',
  '.wwwwccccccbcck.',
  '..sscccccccbcck.',
  '...kcccccccbcck.',
  '.wwwwccccccbcck.',
  '..ssdddddddbddk.',
  '...kkkkkrkkbkkk.',
  '........r.......',
];
const NB_PAL = { k: '#3a1e2a', l: '#d8745a', c: '#b4523f', d: '#8a3a36', w: '#ece5d6', s: '#6e6a88', p: '#f3ead6', q: '#b8a27a', b: '#2a2550', r: '#ff6b6b' };

/** 수첩이 열려 있으면 눌린 모양(pressed). 누르면 열리고, 열린 채 다시 누르면 닫힌다(App.tsx pressNote). 빨간 점은 새 일기 또는 새 친구 결과 */
export function NoteButton({ game, pressed, onPress }: { game: Game; pressed: boolean; onPress: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, NB, NB_PAL), []);
  useSocial();
  const diary = hasNewDiary(game);
  const fresh = diary || hasNewFriend(game);
  return (
    <button type="button" className="hbtn px6" aria-label={diary ? '수첩, 새 일기 있음' : fresh ? '수첩, 친구 소식 있음' : '수첩'} aria-pressed={pressed} onClick={onPress}>
      <canvas ref={ref} width={16} height={16} />
      {fresh && <i className="new" />}
    </button>
  );
}

// ───────── 수첩 겉모습 (183×288칸을 2배로): 가죽 표지, 꿰맨 실, 스프링, 종이 묶음 두께, 분홍 여백 줄, 고무줄, 리본 ─────────

function hash2(x: number, y: number): number {
  // 시안과 같은 무늬가 나오게 시안의 식 그대로 (Math.imul과는 결과가 다르다)
  let n = (x * 374761393 + y * 668265263) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function drawCover(c: HTMLCanvasElement, tab: NoteTab): void {
  const g = c.getContext('2d')!;
  const W = 183;
  const H = 288;
  const r = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  g.clearRect(0, 0, W, H);
  // 표지 (모서리 계단)
  r(2, 0, W - 4, H, '#9c4438');
  r(1, 1, W - 2, H - 2, '#9c4438');
  r(0, 2, W, H - 4, '#9c4438');
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = hash2(x, y);
      if (v < 0.07) r(x, y, 1, 1, '#8e3c33');
      else if (v > 0.95) r(x, y, 1, 1, '#a95040');
    }
  r(2, 0, W - 4, 1, '#c4664e'); // 위·왼쪽 밝은 테
  r(0, 2, 1, H - 4, '#b65a46');
  r(2, H - 1, W - 4, 1, '#5e242a');
  r(W - 1, 2, 1, H - 4, '#6e2c30');
  r(1, H - 2, W - 2, 1, '#6e2c30');
  for (let sx = 22; sx < W - 6; sx += 3) {
    // 꿰맨 실
    r(sx, 2, 2, 1, '#d88a6a');
    r(sx, H - 4, 2, 1, '#d88a6a');
  }
  // 종이 묶음: 아래·오른쪽에 두께
  r(13, 7, 167, 276, '#cbbb98');
  r(13, 7, 166, 275, '#ddcfb0');
  r(12, 6, 166, 274, '#f3ead6');
  for (let py = 6; py < 280; py++) for (let px = 12; px < 178; px++) if (hash2(px * 3 + 1, py * 5 + 2) < 0.03) r(px, py, 1, 1, '#ece2cb');
  r(12, 6, 166, 2, TAB[tab].tc); // 고른 칸의 색 띠
  r(19, 8, 1, 272, '#f0c4bc'); // 여백 줄
  // 스프링
  for (let ry = 12; ry < 274; ry += 12) {
    r(15, ry + 1, 2, 2, '#4a3446'); // 종이에 뚫린 구멍
    r(17, ry + 1, 2, 3, 'rgba(120,96,80,0.18)'); // 종이에 진 그늘
    r(4, ry, 11, 1, '#f4f2fa');
    r(3, ry + 1, 13, 2, '#bcb8d0');
    r(4, ry + 3, 11, 1, '#6e6a88');
    r(3, ry + 1, 1, 2, '#8e8aa8');
    r(15, ry + 1, 1, 1, '#e8e6f0');
  }
  // 고무줄 (오른쪽 가장자리)과 리본 (아래로 늘어짐)
  r(178, 0, 3, H, '#2a2550');
  r(178, 0, 1, H, '#4a4478');
  r(180, 0, 1, H, '#1a1636');
  r(150, 278, 5, 8, '#d8454c');
  r(150, 278, 1, 8, '#ef6a6a');
  r(150, 286, 2, 1, '#d8454c');
  r(153, 286, 2, 1, '#d8454c');
}

// ───────── 수첩 ─────────

export function Notebook({
  game,
  t,
  tab,
  enter,
  swap = false,
  closer,
  onTab,
  onCard,
  onClose,
}: {
  game: Game;
  t: GameTime;
  tab: NoteTab;
  /** 위에서 내려앉는 움직임 (화면 확인용 -still이면 없이) */
  enter: boolean;
  /** 설정에서 바로 바꿔 열었다: 덮개는 이미 덮여 있어 다시 어두워지지 않는다 */
  swap?: boolean;
  /** 위쪽 아이콘이 부드럽게 닫을 수 있게 닫기를 건네 둔다 */
  closer?: MutableRefObject<(() => void) | null>;
  onTab: (tab: NoteTab) => void;
  /** 일기의 보내기 단추: 그날의 결산 카드 미리보기를 연다 (수첩은 그 아래 그대로) */
  onCard: (rec: DayRecord) => void;
  onClose: () => void;
}) {
  const cover = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  useSocial();
  // 수첩 위에 뜨는 친구 창 (친구 추가, 즉석 복권, 간단 가입). 화면 확인용 꼬리표로 바로 열 수도 있다
  const [dlg, setDlg] = useState<FriendDlg | null>(devDlg);
  // 방금 추가한 친구 ("새" 딱지). 화면 확인용 -added면 다섯째 친구
  const [added, setAdded] = useState<string | null>(() => (devFlags.includes('added') ? 'Y6GW3K' : null));
  // 초대장을 복사했다는 한 줄 (PC). 화면 확인용 -copied
  const [toast, setToast] = useState(() => devFlags.includes('copied'));
  const date = world.calendar.dateOf(t.day);
  // 화면 확인용 -lottery: 남은 장으로 복권 한 장
  useEffect(() => {
    if (devFlags.includes('lottery') && !devLotteryTaken && (devLotteryTaken = true)) void social.takeTicket(date).then((ticket) => ticket && setDlg({ k: 'lottery', ticket }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 긁기 전에 창이 닫혔던(새로 고침 등) 복권이 있으면 친구 칸을 열 때 이어서 긁는다 (서버)
  const leftover = tab === 'friend' && !dlg ? social.unclaimedTicket() : null;
  useEffect(() => {
    if (leftover) setDlg({ k: 'lottery', ticket: leftover });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftover?.id]);
  /** 친구 칸을 누르면: 계정이 없으면 간단 가입부터, 다 되면 친구 칸으로 */
  const pickTab = (k: NoteTab) => {
    if (k === 'friend' && !social.me()) return setDlg({ k: 'account', step: 'signup', then: 'friend' });
    setFlip((n) => n + 1);
    onTab(k);
  };
  /** 초대장 보내기 → 기기 공유 시트(PC는 복사) → 오늘 남은 장이 있으면 복권. 복권을 받았으면 true */
  const invite = async (): Promise<boolean> => {
    const me = social.me();
    if (!me) return false;
    // PC는 공유 시트 대신 복사만 하니, 복사했다고 한 줄 알린다
    if ((await sendInvite(me)) === 'copied') {
      setToast(true);
      setTimeout(() => setToast(false), 1800);
    }
    const ticket = await social.takeTicket(date);
    // (받는 사이 친구 칸이 같은 복권을 "이어서 긁기"로 먼저 띄웠으면 그대로)
    if (ticket) setDlg((d) => (d?.k === 'lottery' && d.ticket.id === ticket.id ? d : { k: 'lottery', ticket }));
    return !!ticket;
  };
  // 칸을 눌러 바꾸면 종이가 넘어간다 (처음 열 때는 수첩째 내려앉으니 넘기지 않는다)
  const [flip, setFlip] = useState(0);
  useLayoutEffect(() => {
    drawCover(cover.current!, tab);
    page.current!.scrollTop = 0;
  }, [tab]);
  // 본 칸을 기억하고, 일기를 펼쳐 둔 동안 새로 나온 결산도 본 것으로
  const days = game.account.days.length;
  const friendAt = social.friendsUpdatedAt();
  useEffect(() => seeNoteTab(game, tab), [game, tab, days, friendAt]);
  const newFriend = hasNewFriend(game);
  const fresh = hasNewDiary(game);
  // 닫을 때도 폰 시트처럼 부드럽게 올라가 사라진 뒤 닫힌다
  const [leaving, close] = useLeave(onClose);
  useCloser(closer, close);
  const move = leaving ? ' out' : enter ? ' in' : '';
  const shadeMove = leaving ? ' out' : enter && !swap ? ' in' : '';
  // 칸 딱지 줄을 잡고 아래로 끌어 닫는다
  const box = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  useDragClose(tabsRef, box, 'drop', onClose, shade);
  return (
    <>
      <div className={`nb-shade${shadeMove}`} ref={shade} onClick={close} />
      <div className={`nb${move}`} ref={box} role="dialog" aria-modal="true" aria-label="수첩">
        <div className="nb-tabs" ref={tabsRef} role="tablist" aria-label="수첩 칸">
          {NOTE_TABS.map((k) => (
            <button
              key={k}
              type="button"
              className="nb-tab"
              role="tab"
              aria-selected={tab === k}
              style={{ left: TAB[k].x, width: TAB[k].w, '--tc': TAB[k].tc, '--tc2': TAB[k].tc2 } as CSSProperties}
              onClick={() => k !== tab && pickTab(k)}
            >
              <span className="t9 px-tab">{TAB[k].name}</span>
              {k === 'diary' && tab !== 'diary' && fresh && <i className="new" aria-label="새 일기" />}
              {k === 'friend' && tab !== 'friend' && newFriend && <i className="new" aria-label="친구 소식" />}
            </button>
          ))}
          <button type="button" className="nb-close" aria-label="수첩 닫기" onClick={close}>
            <span className="px-tab">
              <Icon name="x" />
            </span>
          </button>
        </div>
        <canvas className="nb-cover" ref={cover} width={183} height={288} aria-hidden="true" />
        <div className="nb-page" ref={page}>
          <section key={`${tab}-${flip}`} className={`nb-sec${flip ? ' flip' : ''}`} role="tabpanel" aria-label={TAB[tab].name}>
            {tab === 'home' && <HomePage game={game} t={t} />}
            {tab === 'goal' && <GoalPage game={game} t={t} />}
            {tab === 'diary' && <DiaryPage game={game} t={t} onCard={onCard} />}
            {tab === 'friend' && <FriendPage game={game} t={t} fresh={added} onAdd={() => setDlg({ k: 'add' })} onInvite={() => void invite()} />}
            {tab === 'dex' && <DexView game={game} />}
          </section>
        </div>
      </div>
      {dlg && (
        <OnStage>
          {dlg.k === 'add' && (
            <FriendAdd
              t={t}
              onClose={() => setDlg(null)}
              onInvite={invite}
              onAdded={(f) => {
                setAdded(f.code);
                setDlg(null);
              }}
            />
          )}
          {dlg.k === 'lottery' && (
            <LotteryModal
              ticket={dlg.ticket}
              onReveal={(prize) => {
                receiveLottery(game.account, world, t, prize);
                save(game);
                void social.claimTicket(dlg.ticket.id);
              }}
              onDone={() => setDlg(social.ticketsLeft(date) > 0 ? { k: 'add' } : null)}
            />
          )}
          {dlg.k === 'account' && (
            <AccountFlow
              start={dlg.step}
              onClose={() => setDlg(null)}
              onDone={() => {
                setDlg(dlg.then === 'add' ? { k: 'add' } : null);
                if (tab !== 'friend') pickTab('friend');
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

/** 화면 확인용 -lottery의 복권은 한 번만 (개발 모드의 StrictMode는 효과를 두 번 부른다) */
let devLotteryTaken = false;

/** 수첩 위에 뜨는 친구 창 */
type FriendDlg = { k: 'add' } | { k: 'lottery'; ticket: Ticket } | { k: 'account'; step: AccountStep; then: 'friend' | 'add' };

/** 화면 확인용: -add·-sent·-code·-wrong(친구 추가 창), -signup·-login·-reset·-recovery·-passkey(그 계정 창) */
function devDlg(): FriendDlg | null {
  const step = (['signup', 'login', 'reset', 'recovery', 'passkey'] as const).find((k) => devFlags.includes(k));
  if (step) return { k: 'account', step, then: 'friend' };
  if (devFlags.includes('friend') && ['add', 'sent', 'code', 'wrong'].some((k) => devFlags.includes(k))) return { k: 'add' };
  return null;
}

function PageHead({ title, hl, side }: { title: string; hl?: string; side?: string }) {
  return (
    <div className="nb-ph">
      <span className="t14">
        <span className="hl" style={hl ? ({ '--hl': hl } as CSSProperties) : undefined}>
          {title}
        </span>
      </span>
      {side && <span className="t9 ps">{side}</span>}
    </div>
  );
}

// ───────── 가계부: 현금, 이번 달 수입·지출 (시안 notebook.src.html #home) ─────────
// 아직 안 들어온 월급·안 낸 월세는 흐린 글자로 "예정"을 달고 합에는 넣지 않는다. 생활 카드는 그달 합이 +면 수입, −면 지출.

function HomePage({ game, t }: { game: Game; t: GameTime }) {
  const a = game.account;
  const b = monthBudget(a, world.calendar, t);
  const date = world.calendar.dateOf(t.day);
  const costs = livingCosts(a);
  const got = b.salary.received;
  const paid = b.rent.paid;
  const cardIn = b.card.count > 0 && b.card.amount > 0;
  const cardOut = b.card.count > 0 && b.card.amount < 0;
  const lottery = b.lottery.count > 0 && b.lottery.amount > 0;
  const inSum = (got ? b.salary.amount : 0) + (cardIn ? b.card.amount : 0) + (lottery ? b.lottery.amount : 0);
  const outSum = (paid ? b.rent.amount : 0) + b.living.amount + (cardOut ? b.card.amount : 0);
  const salaryLeft = b.salary.daysLeft === 0 ? '오늘' : `${b.salary.daysLeft}일 남음`;

  return (
    <>
      <PageHead title={`${Number(b.month.slice(5))}월 가계부`} side={dateLabel(date)} />
      <div className="nb-led tight">
        <div className="kv">
          <span className="t9 ps">현금</span>
          <span className={`t14 big${a.cash < 0 ? ' pu' : ''}`}>
            {won(a.cash)}
            <small>원</small>
          </span>
        </div>
      </div>
      <div className="nb-sum">
        <span className="t9 ps">수입</span>
        <span className={`t9 ${Math.round(inSum) > 0 ? 'pi' : 'ps'}`}>{signedWon(inSum)}</span>
      </div>
      <Ledger
        name="월급"
        amount={signedWon(got ? b.salary.amount : MONEY.salary)}
        tone={got ? flowTone(b.salary.amount) : ''}
        soon={!got}
        left={got ? '매달 25일' : `매달 25일 · ${salaryLeft}`}
        right={got ? undefined : '예정'}
      />
      {cardIn && <Ledger name="생활 카드" amount={signedWon(b.card.amount)} tone="pi" left={`${b.card.count}번`} />}
      {lottery && <Ledger name="복권" amount={signedWon(b.lottery.amount)} tone="pi" left={`${b.lottery.count}번 당첨`} />}
      <div className="nb-sum">
        <span className="t9 ps">지출</span>
        <span className={`t9${Math.round(outSum) < 0 ? '' : ' ps'}`}>{signedWon(outSum)}</span>
      </div>
      <Ledger name="월세" amount={signedWon(paid ? b.rent.amount : -costs.rent)} tone="" soon={!paid} left="매달 1일" right={paid ? undefined : b.rent.nextMonth ? '다음 달부터' : '예정'} />
      <Ledger name="생활비" amount={signedWon(b.living.amount)} tone="" left={`하루 ${won(costs.livingPerDay)}원 · ${b.living.days}일`} />
      {cardOut && <Ledger name="생활 카드" amount={signedWon(b.card.amount)} tone="" left={`${b.card.count}번`} />}
    </>
  );
}

/** 장부 한 줄: 이름과 금액, 아랫줄 왼쪽 설명(줄이 하나뿐이면 왼쪽에), 오른쪽 "예정" 같은 딱지. soon이면 아직 오지 않은 돈이라 흐리게 */
function Ledger({ name, amount, tone, left, right, soon }: { name: string; amount: string; tone: string; left: string; right?: string; soon?: boolean }) {
  return (
    <div className={`nb-led${soon ? ' soon' : ''}`}>
      <div className="kv">
        <span className="t11">{name}</span>
        <span className={`t11 ${tone}`}>{amount}</span>
      </div>
      <div className="kv">
        <span className="t9 ps">{left}</span>
        {right && <span className="t9 ps">{right}</span>}
      </div>
    </div>
  );
}

// ───────── 목표: 총자산, 누적 수익, 다음 목표까지, 지난 목표 (시안 notebook.src.html #goal) ─────────

function GoalPage({ game, t }: { game: Game; t: GameTime }) {
  const a = game.account;
  const total = portfolio(a, world, t).total;
  // 누적 수익은 투자로 번 돈만(평가 손익 + 판 손익). 월급·생활비가 섞인 "총자산 − 처음 현금"이 아니다(메인 결정 2026-11-15)
  const gain = investProfit(a, world, t);
  const g = Math.round(gain.amount);
  const steps = [...MILESTONES].sort((x, y) => x.at - y.at);
  const forks = a.forks ?? [];
  const passed = (id: string) => forks.find((f) => f.id === id && !f.pending);
  const next = steps.find((m) => !passed(m.id));
  const fill = next ? Math.round(Math.max(0, Math.min(1, total / next.at)) * 16) / 16 : 1;
  // 지난 목표: 고른 갈림길, 최신이 위
  const done = forks
    .filter((f) => !f.pending && f.choice)
    .sort((x, y) => y.day - x.day)
    .map((f) => ({ f, m: steps.find((s) => s.id === f.id) }))
    .filter((x) => x.m);

  return (
    <>
      <PageHead title="목표" hl="#bfdcf2" side={dateLabel(world.calendar.dateOf(t.day))} />
      <div className="nb-led tight">
        <div className="kv">
          <span className="t9 ps">총자산</span>
          <span className="t14 big">
            {won(total)}
            <small>원</small>
          </span>
        </div>
        <div className="kv">
          <span className="t9 ps">누적 수익</span>
          <span className={`t11 ${penTone(g)}`}>{signedWon(g)}</span>
        </div>
        <div className="kv">
          <span />
          <span className={`t9 ${penTone(g)}`}>{pct(gain.rate)}</span>
        </div>
      </div>
      <span className="t9 nb-lab">다음 목표</span>
      <div className="nb-next">
        <span className="t14">{next ? next.name : '?'}</span>
        {next && (
          <>
            <div className="nb-bar" role="img" aria-label={`${next.name}까지 ${Math.round(fill * 100)}%`}>
              <i style={{ width: `${fill * 100}%` }} />
            </div>
            <div className="kv">
              <span className="t9 ps">남은 금액</span>
              <span className="t11">{won(Math.max(0, next.at - total))}원</span>
            </div>
            <div className="kv nb-then">
              <span className="t9 pd">그다음</span>
              <span role="img" aria-label="아직 모름">
                <Stamp kind="q" color="#a49cbf" />
              </span>
            </div>
          </>
        )}
      </div>
      <span className="t9 nb-lab">지난 목표</span>
      <ul className="nb-steps">
        {done.map(({ f, m }) => (
          <StepRow key={f.id} name={m!.name} note={f.choice === 'yes' ? m!.yes.label : m!.no.label} day={f.day} />
        ))}
        <StepRow name="시작" note="원룸, 지하철 출근" day={a.startDay} />
      </ul>
    </>
  );
}

function StepRow({ name, note, day }: { name: string; note: string; day: number }) {
  return (
    <li className="done">
      <i className="mk" />
      <span className="c">
        <span className="kv">
          <span className="t11">{name}</span>
          <span className="t9 ps">{dateLabel(world.calendar.dateOf(day))}</span>
        </span>
        <span className="t9 ps">{note}</span>
      </span>
    </li>
  );
}

// ───────── 일기: 지난 결산 7일 (최신이 위), 날마다 얼굴·날짜·손익·보내기 단추·오늘의 한 줄(공책 줄 위에) ─────────

const FACE = {
  up: ['............', '...cccccc...', '..c......c..', '.c........c.', '.c.cc..cc.c.', '.c........c.', '.c.c....c.c.', '.c..cccc..c.', '..c......c..', '...cccccc...', '............', '............'],
  down: ['............', '...cccccc...', '..c......c..', '.c........c.', '.c.cc..cc.c.', '.c.......wc.', '.c...cc..wc.', '.c..c..c..c.', '..c......c..', '...cccccc...', '............', '............'],
  flat: ['............', '...cccccc...', '..c......c..', '.c........c.', '.c.cc..cc.c.', '.c........c.', '.c........c.', '.c..cccc..c.', '..c......c..', '...cccccc...', '............', '............'],
};
const FACE_INK = { up: '#d8454c', down: '#3f6fd8', flat: '#6b6394' };

/** 손익이 ±1만 원을 넘으면 웃는/우는 얼굴 */
function Face({ pnl }: { pnl: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const k = pnl > 10_000 ? 'up' : pnl < -10_000 ? 'down' : 'flat';
  useLayoutEffect(() => paintRows(ref.current!, FACE[k], { c: FACE_INK[k], w: '#62a2ff' }), [k]);
  return <canvas ref={ref} width={12} height={12} aria-hidden="true" />;
}

function DiaryPage({ game, t, onCard }: { game: Game; t: GameTime; onCard: (rec: DayRecord) => void }) {
  const past = game.account.days.slice(-7).reverse();
  const today = world.calendar.dateOf(t.day);
  const verb = canShareFiles() ? '보내기' : '저장';
  return (
    <>
      <PageHead title="일기" hl="#f6c4be" side="지난 결산 7일" />
      {past.length === 0 && <div className="t9 nb-empty">결산 없음</div>}
      {past.map((d, i) => {
        const isToday = i === 0 && d.date === today;
        return (
          <div key={d.day} className="nb-entry">
            <div className="dh">
              <Face pnl={d.pnl} />
              <span className="d">{isToday ? <span className="t9 today px6">오늘</span> : <span className="t9 ps">{dateLabel(d.date)}</span>}</span>
              <span className={`t11 ${penTone(Math.round(d.pnl))}`}>{signedWon(d.pnl)}</span>
              <button type="button" className={`nb-share px6${isToday ? ' now' : ''}`} aria-label={`${isToday ? '오늘' : dateLabel(d.date)} 카드 ${verb}`} onClick={() => onCard(d)}>
                <Icon name="share" />
              </button>
            </div>
            <div className="t11 dline">{d.line}</div>
          </div>
        );
      })}
    </>
  );
}
