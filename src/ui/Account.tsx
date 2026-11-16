// 간단 가입·복구 코드·지문 로그인 권유·이어 하기·새 비밀번호 (V3-3, 기획서 7장 "계정", 시안 docs/pixel/lottery.src.html #signup …).
// 처음엔 로그인 없이 시작하고, 친구 칸·친구 추가를 처음 누를 때 간단 가입: 아이디(로그인용)·닉네임(친구에게 보이는 이름)·비밀번호, 이메일 없음.
// 검사 규칙은 src/net/validate.ts(서버와 같은 규칙).
// 가입하면 복구 코드를 한 번 보여 주고, 이 기기가 지문 로그인(패스키)을 쓸 수 있으면 권한다. 다른 기기에서는 이어 하기.
// 서버 쪽 일은 social.ts만 부른다.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { normalizeLoginId, checkPasswordConfirm, checkLoginId, checkNickname, checkPassword, FIELD_TEXT } from '../net/validate.ts';
import { Icon } from './art.tsx';
import { devFlags } from './game.ts';
import { useLeave } from './motion.ts';
import { social, type LoginResult, type NetTrouble } from './social.ts';

export type AccountStep = 'signup' | 'recovery' | 'passkey' | 'login' | 'reset';


/** 시안과 같은 무늬가 나오게 시안의 식 그대로 */
function hash2(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** 지문 (원을 겹친 결, 아래쪽이 트였다). n×n칸: 32(권유 창) 또는 16(지문으로 로그인 단추) */
function Fingerprint({ n, size }: { n: 16 | 32; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const g = ref.current!.getContext('2d')!;
    const cx = n / 2 - 0.5;
    const cy = n / 2 + n / 16;
    const k = n / 32;
    g.clearRect(0, 0, n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = (x - cx) / 0.82;
        const dy = y - cy;
        const d = Math.sqrt(dx * dx + dy * dy) / k;
        const a = Math.atan2(dy, dx);
        if (d > 13.5 || d < 1.2) continue;
        const ring = Math.round(d / 2.4) * 2.4;
        if (Math.abs(d - ring) > 0.55 * (n === 16 ? 1.6 : 1)) continue;
        if (a > 0.5 && a < 2.6 && d > 4 && hash2(Math.round(d / 2.4), 7) < 0.7) continue; // 아래쪽 트임
        if (Math.abs(a + 1.0 + Math.round(d / 2.4) * 0.35) < 0.18) continue; // 결이 끊긴 곳
        g.fillStyle = d > 11 ? '#6258a0' : '#9ccbec';
        g.fillRect(x, y, 1, 1);
      }
  }, [n]);
  return <canvas ref={ref} className="ac-fp" width={n} height={n} style={{ width: size, height: size }} aria-hidden="true" />;
}

/** 복구 코드 "K7QM2X9PW4TB" → "K7QM 2X9P W4TB" */
const spaced = (c: string) => c.replace(/(.{4})(?=.)/g, '$1 ');

/** 화면 확인용 -recovery: 시안의 복구 코드 */
const DEV_RECOVERY = 'K7QM2X9PW4TB';

/**
 * 계정 창. start부터 시작해 다 되면 onDone(가입·로그인 뒤 처음 누르려던 곳으로), 닫으면 onClose.
 * 가입 → 복구 코드 → (지문 권유) → 끝. 이어 하기 → 끝, 비밀번호를 잊었어요 → 새 비밀번호 → 이어 하기.
 */
export function AccountFlow({ start, onDone, onClose }: { start: AccountStep; onDone: () => void; onClose: () => void }) {
  const [step, setStep] = useState<AccountStep>(start);
  const [recovery, setRecovery] = useState(DEV_RECOVERY);
  // 닫기(X·덮개)와 끝(가입·로그인 뒤)은 같은 길로 사라진 뒤 부른다
  const after = useRef(onClose);
  const [leaving, leave] = useLeave(() => after.current());
  const close = () => {
    after.current = onClose;
    leave();
  };
  const finish = () => {
    after.current = onDone;
    leave();
  };
  const still = devFlags.includes('still');
  // 지문 권유는 이 기기가 쓸 수 있을 때만
  const afterRecovery = async () => {
    if (await social.canPasskey()) setStep('passkey');
    else finish();
  };
  // 복구 코드를 보는 동안은 덮개를 눌러도 닫히지 않는다 (한 번만 보여 준다)
  const scrim = () => {
    if (step === 'recovery') return;
    if (step === 'passkey') return finish();
    close();
  };
  let body: ReactNode;
  if (step === 'signup') body = <Signup onClose={close} onLogin={() => setStep('login')} onDone={(r) => (setRecovery(r), setStep('recovery'))} />;
  else if (step === 'recovery') body = <Recovery code={recovery} onDone={() => void afterRecovery()} />;
  else if (step === 'passkey') body = <Passkey onDone={finish} />;
  else if (step === 'login') body = <Login onClose={close} onReset={() => setStep('reset')} onDone={finish} />;
  else body = <Reset onBack={() => setStep('login')} />;
  const label = { signup: '간단 가입', recovery: '복구 코드', passkey: '지문 로그인', login: '이어 하기', reset: '비밀번호 다시 정하기' }[step];
  return (
    <div className={`event-layer ac-layer${leaving ? ' out' : ''}${still ? ' still' : ''}`}>
      <div className="scrim" onClick={scrim} />
      <div key={step} className={`modal ac-modal px10${step === 'passkey' ? ' passkey' : ''}`} role="dialog" aria-label={label}>
        {body}
      </div>
    </div>
  );
}

function Head({ title, onX, back }: { title: string; onX: () => void; back?: boolean }) {
  return (
    <div className="ac-head">
      <h1 className="t14 title">{title}</h1>
      <button type="button" className="ac-x" aria-label={back ? '뒤로' : '닫기'} onClick={onX}>
        <Icon name="x" />
      </button>
    </div>
  );
}

function Lab({ name, note }: { name: string; note?: string }) {
  return (
    <span className="t9 sub ac-lab">
      <span>{name}</span>
      {note && <span className="ac-note">{note}</span>}
    </span>
  );
}

/** 서버 사정을 알리는 짧은 글 (결과를 알리는 말) */
const TROUBLE: Record<NetTrouble, string> = { offline: '연결이 안 돼요 · 잠시 뒤에 다시', locked: '여러 번 틀려서 15분 동안 막혔어요' };

/** 칸 아래 짧은 오류 글 (없으면 자리를 차지하지 않는다) */
const Warn = ({ text }: { text: string | null }) => (text ? <span className="t9 ac-warn">{text}</span> : null);

/**
 * 간단 가입: 아이디(로그인용, 남에게 안 보임)·닉네임(친구에게 보이는 이름)·비밀번호·비밀번호 확인.
 * 칸마다 입력하는 동안 바로 검사해 틀리면 칸 아래에 짧게(빈 칸은 아직 묻지 않는다). 모두 맞을 때만 가입 단추가 눌린다.
 */
function Signup({ onClose, onLogin, onDone }: { onClose: () => void; onLogin: () => void; onDone: (recovery: string) => void }) {
  const [id, setId] = useState(devFlags.includes('taken') ? 'eunbin' : '');
  const [nick, setNick] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  // 아이디가 겹치나 (입력이 멈추면 서버에 묻는다). undefined면 묻는 중, null이면 서버에 닿지 않아 모름(가입 때 서버가 다시 본다)
  const [free, setFree] = useState<boolean | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  // 가입을 눌렀는데 서버에 닿지 않았다
  const [offline, setOffline] = useState(false);
  const idErr = id ? checkLoginId(id) : null;
  useEffect(() => {
    setFree(undefined);
    if (!id || checkLoginId(id)) return;
    let alive = true;
    const timer = setTimeout(() => void social.idAvailable(id).then((ok) => alive && setFree(ok)), 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id]);
  useEffect(() => setOffline(false), [id, nick, pw, pw2]);
  const nickErr = nick ? checkNickname(nick) : null;
  const pwErr = pw ? checkPassword(pw, id) : null;
  const pw2Err = pw2 ? checkPasswordConfirm(pw, pw2) : null;
  const ok = !busy && (free === true || free === null) && !checkLoginId(id) && !checkNickname(nick) && !checkPassword(pw, id) && !checkPasswordConfirm(pw, pw2) && pw2 !== '';
  const go = async () => {
    if (!ok) return;
    setBusy(true);
    const r = await social.signup(id, nick, pw);
    setBusy(false);
    if (r.ok) onDone(r.recovery);
    else if (r.reason === 'offline') setOffline(true);
    // 입력하는 사이 다른 사람이 같은 아이디로 먼저 가입했다(서버가 판단)
    else setFree(false);
  };
  return (
    <form
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <Head title="간단 가입" onX={onClose} />
      <Lab name="아이디" />
      <input
        className="ac-field px6 t11"
        maxLength={16}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        aria-label="아이디"
        value={id}
        onChange={(e) => setId(normalizeLoginId(e.target.value).replace(/\s/g, ''))}
      />
      <Warn text={idErr ?? (free === false ? FIELD_TEXT.loginIdTaken : null)} />
      <Lab name="닉네임" note="친구에게 보이는 이름" />
      <input className="ac-field px6 t11" maxLength={12} placeholder="이름" autoComplete="nickname" aria-label="닉네임" value={nick} onChange={(e) => setNick(e.target.value)} />
      <Warn text={nickErr} />
      <Lab name="비밀번호" />
      <input className="ac-field px6 t11" type="password" placeholder="8자 이상" autoComplete="new-password" aria-label="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} />
      <Warn text={pwErr} />
      <Lab name="비밀번호 확인" />
      <input className="ac-field px6 t11" type="password" autoComplete="new-password" aria-label="비밀번호 확인" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      <Warn text={pw2Err} />
      {offline && <Warn text={TROUBLE.offline} />}
      <button type="submit" className="btn main px6 t11b ac-go" disabled={!ok}>
        가입
      </button>
      <button type="button" className="ac-lnk t9" onClick={onLogin}>
        이어 하기
      </button>
    </form>
  );
}

function Recovery({ code, onDone }: { code: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <h1 className="t14 title">복구 코드</h1>
      <div className="ac-rec px6">
        <span className="t11 code">{spaced(code)}</span>
        <button
          type="button"
          className="fr-copy px6 t9"
          onClick={() => {
            void navigator.clipboard?.writeText(spaced(code)).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          }}
        >
          {copied ? '복사됨' : '복사'}
        </button>
      </div>
      <span className="t9 sub ac-center">비밀번호를 잊었을 때</span>
      <span className="t9 ac-warn ac-center">지금 한 번만 보여요</span>
      <button type="button" className="btn main px6 t11b" onClick={onDone}>
        저장했어요
      </button>
    </>
  );
}

function Passkey({ onDone }: { onDone: () => void }) {
  return (
    <>
      <Fingerprint n={32} size={64} />
      <h1 className="t11b title">
        이 기기에서는 지문으로
        <br />
        로그인할까요?
      </h1>
      <div className="btns ac-btns">
        <button type="button" className="btn px6 t11" onClick={onDone}>
          나중에
        </button>
        <button type="button" className="btn main px6 t11b" onClick={() => void social.addPasskey().then(onDone)}>
          좋아요
        </button>
      </div>
    </>
  );
}

function Login({ onClose, onReset, onDone }: { onClose: () => void; onReset: () => void; onDone: () => void }) {
  const [id, setId] = useState(devFlags.includes('login') ? 'donghyun' : '');
  const [pw, setPw] = useState('');
  // 틀렸거나(wrong) 서버 사정(offline·locked). 고치면 지운다
  const [wrong, setWrong] = useState<Exclude<LoginResult, 'ok'> | false>(devFlags.includes('wrong') ? 'wrong' : false);
  const go = async () => {
    const r = await social.login(id, pw);
    if (r === 'ok') onDone();
    else setWrong(r);
  };
  return (
    <form
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <Head title="이어 하기" onX={onClose} />
      <Lab name="아이디" />
      <input className="ac-field px6 t11" autoComplete="username" aria-label="아이디" value={id} onChange={(e) => (setId(e.target.value), setWrong(false))} />
      <Lab name="비밀번호" />
      <input className="ac-field px6 t11" type="password" autoComplete="current-password" aria-label="비밀번호" value={pw} onChange={(e) => (setPw(e.target.value), setWrong(false))} />
      {wrong && <span className="t9 ac-warn">{wrong === 'wrong' ? '아이디나 비밀번호가 달라요' : TROUBLE[wrong]}</span>}
      <button type="submit" className="btn main px6 t11b ac-go" disabled={!id.trim() || !pw}>
        로그인
      </button>
      {social.hasPasskey() && (
        <button type="button" className="btn px6 t11 ac-fpbtn" onClick={() => void social.loginPasskey().then((ok) => ok && onDone())}>
          <Fingerprint n={16} size={32} />
          지문으로 로그인
        </button>
      )}
      <button type="button" className="ac-lnk t9" onClick={onReset}>
        비밀번호를 잊었어요
      </button>
    </form>
  );
}

function Reset({ onBack }: { onBack: () => void }) {
  const [id, setId] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [wrong, setWrong] = useState<Exclude<LoginResult, 'ok'> | false>(false);
  const ok = id.trim().length > 0 && code.replace(/\s/g, '').length === 12 && !checkPassword(pw, id);
  const go = async () => {
    if (!ok) return;
    const r = await social.resetPassword(id, code, pw);
    if (r === 'ok') onBack();
    else setWrong(r);
  };
  return (
    <form
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <Head title="새 비밀번호" onX={onBack} back />
      <Lab name="아이디" />
      <input className="ac-field px6 t11" autoComplete="username" aria-label="아이디" value={id} onChange={(e) => (setId(e.target.value), setWrong(false))} />
      <Lab name="복구 코드" />
      <input
        className="ac-field px6 t11 code"
        placeholder="---- ---- ----"
        maxLength={14}
        autoComplete="off"
        spellCheck={false}
        aria-label="복구 코드"
        value={code}
        onChange={(e) => (setCode(spaced(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12))), setWrong(false))}
      />
      <Lab name="비밀번호" />
      <input className="ac-field px6 t11" type="password" placeholder="8자 이상" autoComplete="new-password" aria-label="비밀번호" value={pw} onChange={(e) => (setPw(e.target.value), setWrong(false))} />
      <Warn text={pw ? checkPassword(pw, id) : null} />
      {wrong && <span className="t9 ac-warn">{wrong === 'wrong' ? '아이디나 복구 코드가 달라요' : TROUBLE[wrong]}</span>}
      <button type="submit" className="btn main px6 t11b ac-go" disabled={!ok}>
        다시 정하기
      </button>
    </form>
  );
}
