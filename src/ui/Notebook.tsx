// 수첩 (기획서 7장 "수첩", 사용자 결정 2026-11-15). 시안: docs/pixel/notebook.src.html
// 생활·게임 기능은 증권 앱 밖, 화면 위쪽 [수첩] 버튼으로 연다. 칸 넷: 살림 / 일기 / 도감 / 설정.
// 덮개가 장면과 폰을 덮어 폰과 동시에 열리지 않는다. 이벤트 모달·결산·도감 자세히 보기·꿈이었다 확인은 수첩 위에 뜨고, 닫으면 수첩으로 돌아온다.
// 돈이 들고 나는 것은 등락 색을 쓰지 않는다(들어오는 돈은 --pen-in에 +, 나가는 돈은 잉크 색에 -). 빨강·파랑은 투자 결과에만.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { MILESTONES } from '../data/milestones.ts';
import { MONEY } from '../data/money.ts';
import type { GameTime } from '../engine/clock.ts';
import { dreamReset, livingCosts, portfolio } from '../engine/player.ts';
import { Icon, paintRows } from './art.tsx';
import { monthBudget } from './budget.ts';
import { DexView } from './DexView.tsx';
import { dateLabel, plainPct, signedWon, won } from './format.ts';
import { devFlags, save, world, type Game } from './game.ts';
import { track } from './metrics.ts';
import { onMotionChange, reducedMotion, setReducedMotion } from './motion.ts';
import { hasNewDiary, NOTE_TABS, seeNoteTab, type NoteTab } from './note.ts';
import { askNotify, canNotify, declineNotify, notifyState } from './notify.ts';
import { isMuted, onMuteChange, setMuted } from './sound.ts';
import './notebook.css';

const TAB: Record<NoteTab, { name: string; x: number; tc: string; tc2: string }> = {
  home: { name: '살림', x: 44, tc: '#fcd58e', tc2: '#d8b77e' },
  diary: { name: '일기', x: 112, tc: '#f6aaa2', tc2: '#d39490' },
  dex: { name: '도감', x: 180, tc: '#a8dcae', tc2: '#8fbc98' },
  set: { name: '설정', x: 248, tc: '#c2bcf0', tc2: '#a29cd0' },
};

/** 종이 위의 등락 색 (폰의 --up/--down보다 한 단 짙다) */
const penTone = (n: number) => (n > 0 ? 'pu' : n < 0 ? 'pn' : '');
/** 돈 한 줄의 색: 들어오는 돈은 --pen-in, 나가는 돈은 잉크 색 */
const flowTone = (n: number) => (n > 0 ? 'pi' : '');

// ───────── 수첩 버튼 (배속 아래 줄, 소리 버튼 옆) ─────────

/** 스프링 달린 빨간 수첩(이름표, 고무줄, 리본). 12×12칸을 2배로, 색을 그대로 쓴다 */
const NB = ['............', '.wkkkkkkkkk.', '.kllllllbck.', '.wcccccccbk.', '.kcppppccbk.', '.wcppppccbk.', '.kcccccccbk.', '.wcccccccbk.', '.kcccccccbk.', '.wddddddbdk.', '.kkkkkrkkkk.', '......r.....'];
const NB_PAL = { k: '#3a1e2a', w: '#e8e6f0', l: '#d8745a', c: '#b4523f', d: '#8a3a36', p: '#f3ead6', b: '#2a2550', r: '#ff6b6b' };

export function NoteButton({ game, onOpen }: { game: Game; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, NB, NB_PAL), []);
  const fresh = hasNewDiary(game);
  return (
    <button type="button" className="hbtn px6" aria-label={fresh ? '수첩 열기, 새 일기 있음' : '수첩 열기'} onClick={onOpen}>
      <canvas ref={ref} width={12} height={12} />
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
  onTab,
  onClose,
}: {
  game: Game;
  t: GameTime;
  tab: NoteTab;
  /** 위에서 내려앉는 움직임 (화면 확인용 -still이면 없이) */
  enter: boolean;
  onTab: (tab: NoteTab) => void;
  onClose: () => void;
}) {
  const cover = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  // 칸을 눌러 바꾸면 종이가 넘어간다 (처음 열 때는 수첩째 내려앉으니 넘기지 않는다)
  const [flip, setFlip] = useState(0);
  useLayoutEffect(() => {
    drawCover(cover.current!, tab);
    page.current!.scrollTop = 0;
  }, [tab]);
  // 본 칸을 기억하고, 일기를 펼쳐 둔 동안 새로 나온 결산도 본 것으로
  const days = game.account.days.length;
  useEffect(() => seeNoteTab(game, tab), [game, tab, days]);
  const fresh = hasNewDiary(game);
  return (
    <>
      <div className={`nb-shade${enter ? ' in' : ''}`} onClick={onClose} />
      <div className={`nb${enter ? ' in' : ''}`} role="dialog" aria-modal="true" aria-label="수첩">
        <div className="nb-tabs" role="tablist" aria-label="수첩 칸">
          {NOTE_TABS.map((k) => (
            <button
              key={k}
              type="button"
              className="nb-tab"
              role="tab"
              aria-selected={tab === k}
              style={{ left: TAB[k].x, '--tc': TAB[k].tc, '--tc2': TAB[k].tc2 } as CSSProperties}
              onClick={() => {
                if (k === tab) return;
                setFlip((n) => n + 1);
                onTab(k);
              }}
            >
              <span className="t9 px-tab">{TAB[k].name}</span>
              {k === 'diary' && tab !== 'diary' && fresh && <i className="new" aria-label="새 일기" />}
            </button>
          ))}
          <button type="button" className="nb-close" aria-label="수첩 닫기" onClick={onClose}>
            <span className="px-tab">
              <Icon name="x" />
            </span>
          </button>
        </div>
        <canvas className="nb-cover" ref={cover} width={183} height={288} aria-hidden="true" />
        <div className="nb-page" ref={page}>
          <section key={`${tab}-${flip}`} className={`nb-sec${flip ? ' flip' : ''}`} role="tabpanel" aria-label={TAB[tab].name}>
            {tab === 'home' && <HomePage game={game} t={t} />}
            {tab === 'diary' && <DiaryPage game={game} t={t} />}
            {tab === 'dex' && <DexView game={game} />}
            {tab === 'set' && <SettingsPage game={game} t={t} />}
          </section>
        </div>
      </div>
    </>
  );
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

// ───────── 살림: 총자산, 자산 단계, 이번 달 살림 ─────────

function HomePage({ game, t }: { game: Game; t: GameTime }) {
  const a = game.account;
  const p = portfolio(a, world, t);
  const diff = p.total - MONEY.startCash;
  const b = monthBudget(a, world.calendar, t);
  const date = world.calendar.dateOf(t.day);

  // 월급: 받았으면 받은 돈, 아직이면 들어올 돈을 흐리게
  const salaryLeft = b.salary.daysLeft === 0 ? '오늘' : `${b.salary.daysLeft}일 남음`;
  const salaryNote = b.salary.received ? '이번 달 받음' : b.salary.nextMonth ? '다음 달부터' : '아직이에요';
  const rentNote = b.rent.paid ? '이번 달 냄' : b.rent.nextMonth ? '다음 달부터' : '아직이에요';

  return (
    <>
      <PageHead title={`${Number(b.month.slice(5))}월 살림`} side={dateLabel(date)} />
      <div className="nb-led tight">
        <div className="kv">
          <span className="t9 ps">총자산</span>
          <span className="t14 big">
            {won(p.total)}
            <small>원</small>
          </span>
        </div>
        <div className="kv">
          <span className="t9 ps">주식</span>
          <span className="t11">{won(p.stocks)}원</span>
        </div>
        <div className="kv">
          <span className="t9 ps">현금</span>
          <span className={`t11${p.cash < 0 ? ' pu' : ''}`}>{won(p.cash)}원</span>
        </div>
        <div className="kv">
          <span className="t9 ps">처음보다</span>
          <span className={penTone(Math.round(diff))}>
            <span className="t11">{signedWon(diff)} </span>
            <span className="t9">({plainPct(diff / MONEY.startCash)})</span>
          </span>
        </div>
      </div>
      <StageBox game={game} total={p.total} />
      <span className="t9 nb-lab">이번 달 살림</span>
      <Ledger
        name="월급"
        amount={signedWon(b.salary.received ? b.salary.amount : MONEY.salary)}
        tone={b.salary.received ? flowTone(b.salary.amount) : 'ps'}
        left={b.salary.received ? '매달 25일' : `매달 25일 · ${salaryLeft}`}
        right={salaryNote}
      />
      <Ledger name="월세" amount={signedWon(b.rent.paid ? b.rent.amount : -livingCosts(a).rent)} tone={b.rent.paid ? '' : 'ps'} left="매달 1일" right={rentNote} />
      <Ledger name="생활비" amount={signedWon(b.living.amount)} tone="" left={`하루 ${won(livingCosts(a).livingPerDay)}원 · ${b.living.days}일째`} right="매일 빠져요" />
      {b.card.count > 0 && <Ledger name="생활 카드" amount={signedWon(b.card.amount)} tone={flowTone(b.card.amount)} left={`이번 달 ${b.card.count}번`} />}
    </>
  );
}

function Ledger({ name, amount, tone, left, right }: { name: string; amount: string; tone: string; left: string; right?: string }) {
  return (
    <div className="nb-led">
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

/**
 * 자산 단계 (V2-1, 시안 docs/pixel/milestone.src.html): 다음 단계까지의 막대(16칸으로 끊어 채움)와 단계 목록.
 * 아직 안 넘은 단계는 내용을 숨긴다("넘으면 무슨 일이 생긴다", 그다음은 ?). 총자산은 바로 위 장부에 있어 다시 쓰지 않는다.
 */
function StageBox({ game, total }: { game: Game; total: number }) {
  // 아직 켜지지 않은 단계(그림이 없는 갈림길)도 "다음 단계"로는 보인다(내용은 "아직 모른다")
  const steps = [...MILESTONES].sort((x, y) => x.at - y.at);
  const forks = game.account.forks ?? [];
  const passed = (id: string) => forks.find((f) => f.id === id && !f.pending);
  const next = steps.find((m) => !passed(m.id));
  const fill = next ? Math.round(Math.max(0, Math.min(1, total / next.at)) * 16) / 16 : 1;
  return (
    <>
      <span className="t9 nb-lab">자산 단계</span>
      <div className="nb-bar" role="img" aria-label={next ? `다음 단계까지 ${Math.round(fill * 100)}%` : '모든 단계를 넘었어요'}>
        <i style={{ width: `${fill * 100}%` }} />
      </div>
      <div className="kv" style={{ marginTop: 6, flexWrap: 'wrap', rowGap: 0 }}>
        <span className="t9 ps">{next ? `다음 단계 · ${next.name}` : '모든 단계를 넘었어요'}</span>
        {next && (
          <span className="t9" style={{ whiteSpace: 'nowrap', marginLeft: 'auto' }}>
            {total >= next.at ? '넘었어요' : `${won(next.at - total)}원 남음`}
          </span>
        )}
      </div>
      <ul className="nb-steps">
        <li className="done">
          <i className="mk" />
          <span className="c">
            <span className="t11">시작</span>
            <span className="t9 ps">원룸, 지하철 출근</span>
          </span>
        </li>
        {steps.map((m) => {
          const f = passed(m.id);
          const isNext = m === next;
          if (!f && !isNext && next && m.at > next.at) return null;
          return (
            <li key={m.id} className={f ? 'done' : isNext ? 'now' : ''}>
              <i className="mk" />
              <span className="c">
                <span className="t11">{m.name}</span>
                <span className="t9 ps">{f ? `${f.choice === 'yes' ? m.yes.label : m.no.label} · ${dateLabel(world.calendar.dateOf(f.day))}` : m.on ? '넘으면 무슨 일이 생긴다' : '아직 모른다'}</span>
              </span>
            </li>
          );
        })}
        <li>
          <i className="mk" />
          <span className="c">
            <span className="t11">?</span>
            <span className="t9 ps">그다음</span>
          </span>
        </li>
      </ul>
    </>
  );
}

// ───────── 일기: 지난 결산 7일 (최신이 위), 날마다 얼굴·날짜·손익·오늘의 한 줄(공책 줄 위에) ─────────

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

function DiaryPage({ game, t }: { game: Game; t: GameTime }) {
  const past = game.account.days.slice(-7).reverse();
  const today = world.calendar.dateOf(t.day);
  return (
    <>
      <PageHead title="일기" hl="#f6c4be" side="지난 결산 7일" />
      {past.length === 0 && <div className="t9 nb-empty">아직 결산이 없어요. 20시에 첫 결산이 나와요</div>}
      {past.map((d, i) => (
        <div key={d.day} className="nb-entry">
          <div className="dh">
            <Face pnl={d.pnl} />
            <span className="d">{i === 0 && d.date === today ? <span className="t9 today px6">오늘</span> : <span className="t9 ps">{dateLabel(d.date)}</span>}</span>
            <span className={`t11 ${penTone(Math.round(d.pnl))}`}>{signedWon(d.pnl)}</span>
          </div>
          <div className="t11 dline">{d.line}</div>
        </div>
      ))}
    </>
  );
}

// ───────── 설정: 알림, 소리(위쪽 버튼과 같은 값), 움직임 줄이기, 꿈이었다 ─────────

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button type="button" className="nb-tg px6 t9" aria-pressed={on} onClick={onClick}>
      {on ? '켜짐' : '꺼짐'}
    </button>
  );
}

function SettingsPage({ game, t }: { game: Game; t: GameTime }) {
  const [, redraw] = useState(0);
  const changed = () => redraw((n) => n + 1);
  useEffect(() => onMuteChange(changed), []);
  useEffect(() => onMotionChange(changed), []);
  const [asking, setAsking] = useState(() => devFlags.includes('dream'));
  const stage = document.getElementById('stage');
  const notifyOn = !!notifyState(game).on;

  const wake = () => {
    dreamReset(game.account, world, t);
    track('reset');
    save(game);
    setAsking(false);
  };

  return (
    <>
      <PageHead title="설정" hl="#d6d2f6" />
      {canNotify() && (
        <div className="nb-set">
          <span className="col">
            <span className="t11">알림</span>
            <span className="t9 ps">켜 둔 채 다른 창을 볼 때만</span>
          </span>
          <Toggle
            on={notifyOn}
            onClick={() => {
              if (notifyOn) {
                declineNotify(game);
                changed();
              } else void askNotify(game).then(changed);
            }}
          />
        </div>
      )}
      <div className="nb-set">
        <span className="col">
          <span className="t11">소리</span>
          <span className="t9 ps">위쪽 소리 버튼과 같아요</span>
        </span>
        <Toggle on={!isMuted()} onClick={() => setMuted(!isMuted())} />
      </div>
      <div className="nb-set">
        <span className="col">
          <span className="t11">움직임 줄이기</span>
          <span className="t9 ps">화면 흔들림·번짐 없이 바로 떠요</span>
        </span>
        <Toggle on={reducedMotion()} onClick={() => setReducedMotion(!reducedMotion())} />
      </div>
      <button type="button" className="nb-dream px6 t11" onClick={() => setAsking(true)}>
        꿈이었다
      </button>
      <span className="t9 nb-dream-note">내 재산만 처음으로 돌아가요</span>
      {asking && stage && createPortal(<DreamConfirm onNo={() => setAsking(false)} onYes={wake} />, stage)}
    </>
  );
}

/** 꿈이었다 확인: 폰 모달과 같은 틀로 수첩 위에 뜬다 */
function DreamConfirm({ onNo, onYes }: { onNo: () => void; onYes: () => void }) {
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => no.current?.focus({ preventScroll: true }), []);
  return (
    <div className={`event-layer nb-layer${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={onNo} />
      <div className="modal nb-confirm px10" role="dialog" aria-modal="true" aria-labelledby="dream-ttl">
        <span className="t14 title" id="dream-ttl">
          전부 꿈이었다면
        </span>
        <span className="t9 sub txt">내 주식과 현금이 처음 {MONEY.startCash / 10_000}만 원으로 돌아가요. 세상의 주가와 사건은 그대로 흘러가요. 되돌릴 수 없어요.</span>
        <div className="btns">
          <button type="button" className="btn px6 t11" ref={no} onClick={onNo}>
            그만두기
          </button>
          <button type="button" className="btn main px6 t11b" onClick={onYes}>
            꿈에서 깨기
          </button>
        </div>
      </div>
    </div>
  );
}
