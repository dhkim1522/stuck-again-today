// 간단 가입·복구 코드·기기 인증 로그인 권유·로그인·새 비밀번호 (V3-3, 기획서 7장 "계정", 시안 docs/pixel/lottery.src.html #signup …).
// 처음엔 로그인 없이 시작하고, 친구 칸·친구 추가를 처음 누를 때 간단 가입: 아이디(로그인용)·닉네임(친구에게 보이는 이름)·비밀번호, 이메일 없음.
// 검사 규칙은 src/net/validate.ts(서버와 같은 규칙).
// 가입하면 복구 코드를 한 번 보여 주고, 브라우저에서 기기 인증(패스키)을 쓸 수 있으면 권한다.
// 서버 쪽 일은 social.ts만 부른다.

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { normalizeLoginId, checkPasswordConfirm, checkLoginId, checkNickname, checkPassword, FIELD_TEXT } from '../net/validate.ts';
import { Icon } from './art.tsx';
import { BackButton } from './BackButton.tsx';
import { devFlags } from './game.ts';
import { useLeave } from './motion.ts';
import { social, type LoginResult, type NetTrouble, type SocialApi } from './social.ts';
import { ActionButton, ActionRow, Panel, PanelHeader, TextButton } from './UiChrome.tsx';

export type AccountStep = 'signup' | 'recovery' | 'passkey' | 'login' | 'reset';

export type AccountActions = Pick<SocialApi, 'idAvailable' | 'signup' | 'login' | 'canPasskey' | 'hasPasskey' |
  'addPasskey' | 'loginPasskey' | 'resetPassword'>;

/** 복구 코드 "K7QM2X9PW4TB" → "K7QM 2X9P W4TB" */
const spaced = (c: string) => c.replace(/(.{4})(?=.)/g, '$1 ');

/** 화면 확인용 -recovery: 시안의 복구 코드 */
const DEV_RECOVERY = 'K7QM2X9PW4TB';

/**
 * 계정 창. start부터 시작해 다 되면 onDone(가입·로그인 뒤 처음 누르려던 곳으로), 닫으면 onClose.
 * 가입 → 복구 코드 → (기기 인증 권유) → 끝. 로그인 → 끝, 비밀번호를 잊었어요 → 새 비밀번호 → 로그인.
 */
export function AccountFlow({ start, onDone, onClose, account }: {
  start: AccountStep; onDone: () => void; onClose: () => void; account?: AccountActions;
}) {
  const actions = account ?? social;
  const [step, setStep] = useState<AccountStep>(start);
  const [recovery, setRecovery] = useState(DEV_RECOVERY);
  const dialog = useRef<HTMLDivElement>(null);
  const resetLink = useRef<HTMLButtonElement>(null);
  const fromReset = useRef(false);
  useLayoutEffect(() => {
    if (step === 'login' && fromReset.current) {
      fromReset.current = false;
      resetLink.current?.focus({ preventScroll: true });
    } else if (account) dialog.current?.focus({ preventScroll: true });
  }, [account, step]);
  // 닫기(X·덮개)와 끝(가입·로그인 뒤)은 같은 길로 사라진 뒤 부른다
  const after = useRef(onClose);
  const dismissing = useRef(false);
  const [leaving, leave] = useLeave(() => after.current());
  const dismiss = (next: () => void) => {
    if (dismissing.current) return;
    dismissing.current = true;
    after.current = next;
    leave();
  };
  const close = () => dismiss(onClose);
  const finish = () => dismiss(onDone);
  const still = devFlags.includes('still');
  // 지문 권유는 이 기기가 쓸 수 있을 때만
  const afterRecovery = async () => {
    if (await actions.canPasskey()) setStep('passkey');
    else finish();
  };
  // 복구 코드를 보는 동안은 덮개를 눌러도 닫히지 않는다 (한 번만 보여 준다)
  const scrim = () => {
    if (step === 'recovery') return;
    if (step === 'passkey') return finish();
    close();
  };
  let body: ReactNode;
  if (step === 'signup') body = <Signup actions={actions} nicknameNote={account ? undefined : '친구에게 보이는 이름'}
    onClose={close} onLogin={() => setStep('login')} onDone={(r) => (setRecovery(r), setStep('recovery'))} />;
  else if (step === 'recovery') body = <Recovery code={recovery} onDone={() => void afterRecovery()} />;
  else if (step === 'passkey') body = <Passkey actions={actions} onDone={finish} />;
  else if (step === 'login') body = <Login actions={actions} onClose={close} onReset={() => setStep('reset')} onDone={finish}
    resetLink={resetLink} onSignup={account ? () => setStep('signup') : undefined} />;
  else body = <Reset actions={actions} onDone={() => setStep('login')} onBack={() => {
    fromReset.current = true;
    setStep('login');
  }} />;
  const label = { signup: '간단 가입', recovery: '복구 코드', passkey: '기기 인증으로 로그인', login: '로그인', reset: '비밀번호 다시 정하기' }[step];
  return (
    <div className={`event-layer ac-layer${leaving ? ' out' : ''}${still ? ' still' : ''}`}
      onKeyDown={account ? event => { if (event.key === 'Escape') scrim(); } : undefined}>
      <div className="scrim" onClick={scrim} />
      <Panel key={step} ref={dialog} className={`modal ac-modal${step === 'passkey' ? ' passkey' : ''}`}
        data-keyboard-inputs="account" data-keyboard-scroll
        role="dialog" aria-label={label} aria-modal={account ? true : undefined} tabIndex={account ? -1 : undefined}>
        {body}
      </Panel>
    </div>
  );
}

function Head({ title, onX, back }: { title: string; onX: () => void; back?: boolean }) {
  if (back) return <PanelHeader title={title} className="ac-head" leading={<BackButton label="로그인으로" onClick={onX} />} />;
  return <PanelHeader title={title} className="ac-head" closeClassName="ac-x" onClose={onX} />;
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
const TROUBLE: Record<NetTrouble, string> = {
  offline: '연결할 수 없어요. 잠시 후 다시 시도해 주세요.',
  locked: '입력 시도가 너무 많아요. 15분 후 다시 시도해 주세요.',
};

/** 칸 아래 짧은 오류 글 (없으면 자리를 차지하지 않는다) */
const Warn = ({ text, id }: { text: string | null; id?: string }) => (text ? <span className="t9 ac-warn" id={id}>{text}</span> : null);

function accountIdError(value: string) {
  return /\s/.test(value.trim()) ? '공백을 빼 주세요' : checkLoginId(value);
}

export function IdField({ value, onChange, error }: { value: string; onChange: (value: string) => void; error: string | null }) {
  const fieldId = useId();
  const errorId = error ? `${fieldId}-error` : undefined;
  return (
    <>
      <label htmlFor={fieldId} className="t9 sub ac-lab">아이디</label>
      <input className="ac-field px6 t11" id={fieldId} name="username" autoComplete="username"
        autoCapitalize="none" spellCheck={false} aria-label="아이디" aria-invalid={error ? true : undefined}
        aria-describedby={errorId} value={value} onChange={event => onChange(event.target.value)} />
      <Warn id={errorId} text={error} />
    </>
  );
}

function NewPasswordField({ value, loginId, onChange }: { value: string; loginId: string; onChange: (value: string) => void }) {
  return (
    <>
      <Lab name="비밀번호" />
      <input className="ac-field px6 t11" type="password" placeholder="8~64자" autoComplete="new-password"
        aria-label="비밀번호" value={value} onChange={event => onChange(event.target.value)} />
      <Warn text={value ? checkPassword(value, loginId) : null} />
    </>
  );
}

/**
 * 간단 가입: 아이디(로그인용, 남에게 안 보임)·닉네임(친구에게 보이는 이름)·비밀번호·비밀번호 확인.
 * 칸마다 입력하는 동안 바로 검사해 틀리면 칸 아래에 짧게(빈 칸은 아직 묻지 않는다). 모두 맞을 때만 가입 단추가 눌린다.
 */
function Signup({ actions, nicknameNote, onClose, onLogin, onDone }: {
  actions: AccountActions; nicknameNote?: string; onClose: () => void; onLogin: () => void; onDone: (recovery: string) => void;
}) {
  const [id, setId] = useState(devFlags.includes('taken') ? 'eunbin' : '');
  const [nick, setNick] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  // 아이디가 겹치나 (입력이 멈추면 서버에 묻는다). undefined면 묻는 중, null이면 서버에 닿지 않아 모름(가입 때 서버가 다시 본다)
  const [availability, setAvailability] = useState<{ id: string; free: boolean | null }>();
  const [busy, setBusy] = useState(false);
  // 가입을 눌렀는데 서버에 닿지 않았다
  const [offline, setOffline] = useState(false);
  const idErr = accountIdError(id);
  const normalizedId = normalizeLoginId(id);
  const free = availability?.id === normalizedId ? availability.free : undefined;
  useEffect(() => {
    setAvailability(undefined);
    if (idErr) return;
    let alive = true;
    const timer = setTimeout(() => void actions.idAvailable(normalizedId).then(free => {
      if (alive) setAvailability({ id: normalizedId, free });
    }), 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [actions, idErr, normalizedId]);
  useEffect(() => setOffline(false), [id, nick, pw, pw2]);
  const nickErr = nick ? checkNickname(nick) : null;
  const pw2Err = pw2 ? checkPasswordConfirm(pw, pw2) : null;
  const ok = !busy && (free === true || free === null) && !idErr && !checkNickname(nick) && !checkPassword(pw, id) && !checkPasswordConfirm(pw, pw2) && pw2 !== '';
  const go = async () => {
    if (!ok) return;
    setBusy(true);
    const r = await actions.signup(normalizedId, nick, pw);
    setBusy(false);
    if (r.ok) onDone(r.recovery);
    else if (r.reason === 'offline') setOffline(true);
    // 입력하는 사이 다른 사람이 같은 아이디로 먼저 가입했다(서버가 판단)
    else setAvailability(current => current?.id === normalizedId ? { id: normalizedId, free: false } : current);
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
      <IdField value={id} onChange={setId} error={id ? idErr ?? (free === false ? FIELD_TEXT.loginIdTaken : null) : null} />
      <Lab name="닉네임" note={nicknameNote} />
      <input className="ac-field px6 t11" maxLength={12} placeholder="이름" autoComplete="nickname" aria-label="닉네임" value={nick} onChange={(e) => setNick(e.target.value)} />
      <Warn text={nickErr} />
      <NewPasswordField value={pw} loginId={id} onChange={setPw} />
      <Lab name="비밀번호 확인" />
      <input className="ac-field px6 t11" type="password" autoComplete="new-password" aria-label="비밀번호 확인" value={pw2} onChange={(e) => setPw2(e.target.value)} />
      <Warn text={pw2Err} />
      {offline && <Warn text={TROUBLE.offline} />}
      <ActionButton type="submit" variant="primary" className="ac-go" disabled={!ok}>
        가입
      </ActionButton>
      <TextButton onClick={onLogin}>
        로그인
      </TextButton>
    </form>
  );
}

function selectRecoveryText(code: HTMLSpanElement) {
  code.ownerDocument.getSelection()?.selectAllChildren(code);
}

function Recovery({ code, onDone }: { code: string; onDone: () => void }) {
  const [feedback, setFeedback] = useState<'copied' | 'failed'>();
  const codeText = useRef<HTMLSpanElement>(null);
  const writePending = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const displayCode = spaced(code);
  const failed = feedback === 'failed';
  useLayoutEffect(() => () => clearTimeout(feedbackTimer.current), []);

  const copy = async () => {
    if (writePending.current) return;
    writePending.current = true;
    clearTimeout(feedbackTimer.current);
    setFeedback(previous => previous === 'failed' ? previous : undefined);
    try {
      const clipboard = navigator.clipboard;
      if (typeof clipboard?.writeText === 'function') {
        await clipboard.writeText(displayCode);
        if (codeText.current) {
          setFeedback('copied');
          feedbackTimer.current = setTimeout(() => setFeedback(undefined), 1400);
        }
        return;
      }
    } catch {
      // 쓰기가 막혀도 복구 코드를 직접 선택해서 복사할 수 있다.
    } finally {
      writePending.current = false;
    }

    const text = codeText.current;
    if (!text) return;
    setFeedback('failed');
    text.focus({ preventScroll: true });
    selectRecoveryText(text);
  };

  return (
    <>
      <h1 className="t14 title">복구 코드</h1>
      <div className="ac-rec px6">
        <span className="t11 code" ref={codeText} tabIndex={failed ? 0 : -1}
          onFocus={event => selectRecoveryText(event.currentTarget)}>{displayCode}</span>
        <button type="button" className="fr-copy px6 t9" onClick={() => void copy()}>
          {feedback === 'copied' ? '복사됨' : '복사'}
        </button>
      </div>
      <span role="status" className={failed ? 't9 ac-warn ac-center ac-copy-error' : 'ac-copy-status'}>
        {failed ? '복사하지 못했어요. 직접 복사해 주세요.' : feedback === 'copied' ? '복사됨' : ''}
      </span>
      <span className="t9 sub ac-center">비밀번호를 잊었을 때</span>
      <span className="t9 ac-warn ac-center">지금 한 번만 보여요</span>
      <ActionButton variant="primary" onClick={onDone}>
        저장했어요
      </ActionButton>
    </>
  );
}

function Passkey({ actions, onDone }: { actions: AccountActions; onDone: () => void }) {
  return (
    <>
      <Icon name="fingerprint" size={64} className="ac-fp" />
      <h1 className="t11b title">
        다음부터 기기 인증으로 로그인할까요?
      </h1>
      <ActionRow className="ac-btns">
        <ActionButton onClick={onDone}>
          나중에
        </ActionButton>
        <ActionButton variant="primary" onClick={() => void actions.addPasskey().then(onDone)}>
          좋아요
        </ActionButton>
      </ActionRow>
    </>
  );
}

function Login({ actions, onClose, onReset, onDone, onSignup, resetLink }: {
  actions: AccountActions; onClose: () => void; onReset: () => void; onDone: () => void; onSignup?: () => void;
  resetLink: RefObject<HTMLButtonElement | null>;
}) {
  const [id, setId] = useState(devFlags.includes('login') ? 'donghyun' : '');
  const [pw, setPw] = useState('');
  // 틀렸거나(wrong) 서버 사정(offline·locked). 고치면 지운다
  const [wrong, setWrong] = useState<Exclude<LoginResult, 'ok'> | false>(devFlags.includes('wrong') ? 'wrong' : false);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const idErr = accountIdError(id);
  const canLogin = !idErr && !!pw;
  const go = async (passkey = false) => {
    if (pending.current || (!passkey && !canLogin)) return;
    pending.current = true;
    setBusy(true);
    try {
      if (passkey) {
        if (await actions.loginPasskey()) onDone();
      } else {
        const result = await actions.login(id, pw);
        if (result === 'ok') onDone();
        else setWrong(result);
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return (
    <form
      className="ac-form"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <Head title="로그인" onX={onClose} />
      <IdField value={id} onChange={value => (setId(value), setWrong(false))} error={id ? idErr : null} />
      <Lab name="비밀번호" />
      <input className="ac-field px6 t11" type="password" autoComplete="current-password" aria-label="비밀번호" value={pw} onChange={(e) => (setPw(e.target.value), setWrong(false))} />
      {wrong && <span className="t9 ac-warn">{wrong === 'wrong' ? '아이디나 비밀번호가 달라요' : TROUBLE[wrong]}</span>}
      <ActionButton type="submit" variant="primary" className="ac-go" disabled={busy || !canLogin}>
        로그인
      </ActionButton>
      {actions.hasPasskey() && (
        <ActionButton className="ac-fpbtn" disabled={busy} onClick={() => void go(true)}>
          <Icon name="fingerprint" size={26} />
          기기 인증으로 로그인
        </ActionButton>
      )}
      <TextButton ref={resetLink} disabled={busy} onClick={onReset}>
        비밀번호를 잊었어요
      </TextButton>
      {onSignup && <TextButton disabled={busy} onClick={onSignup}>간단 가입</TextButton>}
    </form>
  );
}

function Reset({ actions, onBack, onDone }: { actions: AccountActions; onBack: () => void; onDone: () => void }) {
  const [id, setId] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [wrong, setWrong] = useState<Exclude<LoginResult, 'ok'> | false>(false);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const idErr = accountIdError(id);
  const ok = !idErr && code.replace(/\s/g, '').length === 12 && !checkPassword(pw, id);
  const go = async () => {
    if (pending.current || !ok) return;
    pending.current = true;
    setBusy(true);
    try {
      const r = await actions.resetPassword(id, code, pw);
      if (r === 'ok') onDone();
      else setWrong(r);
    } finally {
      pending.current = false;
      setBusy(false);
    }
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
      <IdField value={id} onChange={value => (setId(value), setWrong(false))} error={id ? idErr : null} />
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
      <NewPasswordField value={pw} loginId={id} onChange={value => {
        setPw(value);
        setWrong(false);
      }} />
      {wrong && <span className="t9 ac-warn">{wrong === 'wrong' ? '아이디나 복구 코드가 달라요' : TROUBLE[wrong]}</span>}
      <ActionButton type="submit" variant="primary" className="ac-go" disabled={busy || !ok}>
        다시 정하기
      </ActionButton>
    </form>
  );
}
