// 수첩 친구 칸과 친구 추가 창 (V3-3, 기획서 7장 "친구", 시안 docs/pixel/notebook.src.html #friend #friend-add #fresh-friend).
// 단순하게(사용자 결정 2026-11-15): 사람마다 카드 하나에 보유 금액(주식 평가 금액)·누적 수익률·보유 종목과 종목별 수익률,
// 언제 기준인지 작게. 사람 순서는 나 → 추가한 순서(순위 없음). 친구 추가·친구 없음은 시안 그대로.
// 서버 쪽 일(친구 목록, 친구들의 모습, 코드 찾기, 복권)은 social.ts만 부른다.

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { FRIEND_NOTICES, fillNotice } from '../data/notices.ts';
import type { GameTime } from '../engine/clock.ts';
import { Icon, paintRows } from './art.tsx';
import { pct, won } from './format.ts';
import { agoLabel, mySnapshot } from './friends.ts';
import { devFlags, world, type Game } from './game.ts';
import { stockOf } from './market.ts';
import { useLeave } from './motion.ts';
import { cleanCode, social, type Friend, type FriendSnapshot, type Profile, type Ticket } from './social.ts';
import './friends.css';

/** social의 동기 값(내 계정, 친구, 남은 복권)이 바뀌면 다시 그린다 */
export function useSocial(): number {
  return useSyncExternalStore(social.subscribe, social.version, social.version);
}

/** 종이 위의 등락 색 */
const penTone = (r: number) => (Math.round(r * 1000) > 0 ? 'pu' : Math.round(r * 1000) < 0 ? 'pn' : '');

// ───────── 작은 그림 ─────────

/** 아바타: 친구가 고른 색 바탕에 이름 첫 글자. 나는 잉크 바탕에 "나" */
function Ava({ p, me, sm }: { p: Profile | null; me?: boolean; sm?: boolean }) {
  return (
    <span className={`fr-ava px6 t9${me ? ' me' : ''}${sm ? ' sm' : ''}`} style={me || !p ? undefined : { background: p.color }} aria-hidden="true">
      {me ? '나' : p?.name.charAt(0)}
    </span>
  );
}

/** 복권 딱지의 작은 표 (12×8, 가운데 점선은 구멍) */
const TICKET = ['yyyyyyyyyyyy', 'yyyy.yyyyyyy', 'yyyyyyyyyyyy', '.yyy.yyyyyy.', '.yyyyyyyyyy.', 'yyyy.yyyyyyy', 'yyyyyyyyyyyy', 'yyyy.yyyyyyy'];

/** "복권 N장 남음" / "복권 다 받음" 딱지 (초대장 보내기 단추 안) */
export function TicketBadge({ left }: { left: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paintRows(ref.current!, TICKET, { y: left ? '#fcd58e' : '#6258a0' }), [left]);
  return (
    <span className={`fr-tk px6 t9${left ? '' : ' off'}`}>
      <canvas ref={ref} width={12} height={8} aria-hidden="true" />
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
    const O = '#a49cbf';
    const F = '#e9dec5';
    const S = '#c9bfd8';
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
  return <canvas ref={ref} width={48} height={32} aria-hidden="true" />;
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

/** 화면 확인용 -lottery: 남은 장으로 복권 창을 띄울 때 그날 */
export const gameDate = (t: GameTime) => world.calendar.dateOf(t.day);

// ───────── 친구 칸 (수첩 종이 위) ─────────

export function FriendPage({
  game,
  t,
  fresh,
  onAdd,
  onInvite,
}: {
  game: Game;
  t: GameTime;
  /** 방금 추가한 친구의 코드 ("새" 딱지) */
  fresh: string | null;
  onAdd: () => void;
  onInvite: () => void;
}) {
  useSocial();
  const friends = social.friends();
  // 친구들의 마지막 모습 (서버에서). 날이 바뀌거나 친구가 늘면 다시 받는다
  const [got, setGot] = useState<Record<string, FriendSnapshot | null>>({});
  const key = friends.map((f) => f.code).join(',');
  useEffect(() => {
    let alive = true;
    void social.friendSnapshots(t).then((list) => alive && setGot(list));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.day, key]);

  if (!friends.length) {
    return (
      <>
        <FriendHead count={0} />
        <div className="fr-empty">
          <Cups />
          <span className="t9 ps">친구 없음</span>
          <button type="button" className="fr-pbtn main px6 t11b" onClick={onInvite}>
            <span>초대장 보내기</span>
            <TicketBadge left={social.ticketsLeft(gameDate(t))} />
          </button>
          <button type="button" className="fr-pbtn px6 t11" onClick={onAdd}>
            친구 코드 넣기
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="fr">
      <FriendHead count={friends.length} />
      <PersonCard p={social.me()} me s={mySnapshot(game, t)} />
      {friends.map((f) => (
        <PersonCard key={f.code} p={f} s={got[f.code] ?? null} fresh={f.code === fresh} />
      ))}
      <button type="button" className="fr-pbtn px6 t11 fr-add" onClick={onAdd}>
        <Icon name="plus" />
        <span>친구 추가</span>
      </button>
    </div>
  );
}

function FriendHead({ count }: { count: number }) {
  return (
    <div className="nb-ph">
      <span className="t14">
        <span className="hl" style={{ '--hl': '#ddd0f6' } as CSSProperties}>
          친구
        </span>
      </span>
      {count > 0 && <span className="t9 ps">친구 {count}명</span>}
    </div>
  );
}

/**
 * 사람마다 카드 하나 (나도 맨 위에 같은 모양): 아바타·이름·언제 기준인지(작게), 보유 금액(주식 평가 금액), 누적 수익률,
 * 보유 종목과 종목별 수익률(빨강/파랑). 아직 한 번도 올리지 않은 친구는 "기록 없음"
 */
function PersonCard({ p, me, s, fresh }: { p: Profile | null; me?: boolean; s: FriendSnapshot | null; fresh?: boolean }) {
  const name = me ? '나' : (p?.name ?? '');
  // "3분 전"이 흘러가게 1분마다 다시 그린다
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className={`fr-fe${s ? '' : ' none'}`} aria-label={`${name}${s ? `, 보유 금액 ${won(s.stocks)}원, 누적 ${pct(s.invest)}` : ', 기록 없음'}`}>
      <div className="fh">
        <Ava p={p} me={me} />
        <span className="nmc t11">
          {name}
          {fresh && <span className="nw px6 t9">새</span>}
        </span>
        <span className="t9 pd when">{s ? (me ? '지금' : agoLabel(s.at)) : '기록 없음'}</span>
      </div>
      {s && (
        <>
          <div className="kv fr-kv">
            <span className="t9 ps">보유 금액</span>
            <span className="t14 big">
              {won(s.stocks)}
              <small>원</small>
            </span>
          </div>
          <div className="kv fr-kv">
            <span className="t9 ps">누적 수익률</span>
            <span className={`t11 ${penTone(s.invest)}`}>{pct(s.invest)}</span>
          </div>
          <ul className="fr-hold">
            {s.holdings.map((h) => (
              <li key={h.stock} className="kv">
                <span className="t9">{stockOf(h.stock).name}</span>
                <span className={`t9 ${penTone(h.rate)}`}>{pct(h.rate)}</span>
              </li>
            ))}
            {!s.holdings.length && <li className="t9 pd">보유 종목 없음</li>}
          </ul>
        </>
      )}
    </div>
  );
}

// ───────── 친구 추가 창 (수첩 위 모달) ─────────

/** 화면 확인용: -code(코드를 넣어 찾은 모습), -wrong(없는 코드) */
const devCode = () => (devFlags.includes('code') ? 'Y6GW3K' : devFlags.includes('wrong') ? 'K3MQ8T' : '');

export function FriendAdd({ t, onClose, onAdded, onInvite }: { t: GameTime; onClose: () => void; onAdded: (f: Friend) => void; onInvite: () => Promise<boolean> }) {
  useSocial();
  const me = social.me();
  const [code, setCode] = useState(devCode);
  const [found, setFound] = useState<Profile | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [invCopied, setInvCopied] = useState(false);
  const [leaving, close] = useLeave(onClose);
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
    if (!me) return;
    void navigator.clipboard?.writeText(me.code).catch(() => {});
    flash(setCopied);
  };
  const invite = async () => {
    // 복권을 받지 못하면(오늘 다 받음) PC에서는 복사됐다는 것만 알린다
    if (!(await onInvite())) flash(setInvCopied);
  };
  const add = async () => {
    if (!found) return;
    const f = await social.addFriend(found.code);
    if (f) onAdded(f);
  };
  if (!me) return null;
  return (
    <div className={`event-layer fr-layer${leaving ? ' out' : ''}${devFlags.includes('still') ? ' still' : ''}`}>
      <div className="scrim" onClick={close} />
      <div className="modal fr-addm px10" role="dialog" aria-label="친구 추가">
        <h1 className="t14 title">친구 추가</h1>
        <div className="fr-codebox px6">
          <span className="col">
            <span className="t9 sub">내 코드</span>
            <span className="t14 code">{me.code}</span>
          </span>
          <button type="button" className="fr-copy px6 t9" onClick={copy}>
            {copied ? '복사됨' : '복사'}
          </button>
        </div>
        <button type="button" className="btn main px6 t11b fr-inv" onClick={() => void invite()}>
          <span>{invCopied ? '복사됨' : '초대장 보내기'}</span>
          <TicketBadge left={social.ticketsLeft(gameDate(t))} />
        </button>
        <span className="t9 sub fr-lab">친구 코드</span>
        <div className="fr-inrow">
          <input
            className="fr-field px6 t11"
            maxLength={6}
            placeholder="------"
            autoComplete="off"
            spellCheck={false}
            aria-label="친구 코드"
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
          />
          <button type="button" className="btn px6 t11 fr-addbtn" disabled={!found} onClick={() => void add()}>
            추가
          </button>
        </div>
        {found === null && <span className="t9 fr-warn">없는 코드 · 다시 확인해 주세요</span>}
        {found && (
          <div className="fr-found px6">
            <Ava p={found} />
            <span className="t11">{found.name}</span>
          </div>
        )}
        <button type="button" className="btn px6 t11" onClick={close}>
          닫기
        </button>
      </div>
    </div>
  );
}

/** 수첩 위에 뜨는 창은 #stage에 (도감 자세히 보기처럼) */
export function OnStage({ children }: { children: React.ReactNode }) {
  const stage = document.getElementById('stage');
  return stage ? createPortal(children, stage) : null;
}

export type { Ticket };
