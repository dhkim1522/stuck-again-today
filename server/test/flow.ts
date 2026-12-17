// 서버를 로컬로 띄워(wrangler dev, 로그인 필요 없음) 게임 모듈(src/net)로 처음부터 끝까지 불러 본다.
// 가입 → 이어 하기(저장) → 복구 코드 → 패스키 → 친구 추가 → 지금 상태 올리기·친구 것 받기 → 빠르기 검사
// → 친구 화면(접속·공개 설정·1:1 메시지·도배 막기·최근 100개·끊기·차단) → 초대 복권 하루 5장 → 친구 시작 선물.
// 실행: server 폴더에서 npm run flow  (서버 시각은 X-Dev-Now로 바꿔 가며 본다. .dev.vars의 DEV_CLOCK=1)

import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fillNotice, NOTICES } from '../../src/data/notices.ts';
import * as net from '../../src/net/index.ts';
import { checkVapid, fakeBrowser, vapidPair } from './pushKit.ts';
import { SoftAuthenticator } from './softAuthenticator.ts';

const SERVER_DIR = resolve(import.meta.dirname, '..');
const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}`;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** 2026-11-16(월) 14:00 한국 시각 = 장중 */
const T0 = Date.UTC(2026, 10, 16, 5, 0);

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail?: unknown): void {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? '  ok ' : '  XX '} ${name}${ok || detail === undefined ? '' : `  ← ${JSON.stringify(detail)}`}`);
}
async function code(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return 'ok';
  } catch (e) {
    return (e as net.NetError).code ?? String(e);
  }
}

let now = T0;
const at = (ms: number) => {
  now = ms;
  net.setDevNow(ms);
};

/** 기기 하나 (토큰 보관이 따로) */
const device = () => net.memoryStore();
const use = (d: net.TokenStore) => net.setTokenStore(d);

/** 이번 시험의 VAPID 열쇠 (서버에 --var로 준다. 저장소의 열쇠와 상관없음) */
const VAPID = await vapidPair();

/** 가짜 푸시 서비스: 서버가 보낸 것을 모은다. /push/gone은 410(브라우저가 구독을 버림) */
async function fakePushService() {
  const inbox: { url: string; auth: string; encoding: string; ttl: string; body: Uint8Array }[] = [];
  const srv = createServer((req, res) => {
    const parts: Buffer[] = [];
    req.on('data', (b: Buffer) => parts.push(b));
    req.on('end', () => {
      inbox.push({
        url: `${base}${req.url}`,
        auth: String(req.headers.authorization),
        encoding: String(req.headers['content-encoding']),
        ttl: String(req.headers.ttl),
        body: new Uint8Array(Buffer.concat(parts)),
      });
      res.statusCode = req.url?.endsWith('/gone') ? 410 : 201;
      res.end();
    });
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  return {
    base,
    inbox,
    /** 서버의 1분마다 일을 그 시각으로 한 번 */
    run: async (ms: number) =>
      (await (await fetch(`${BASE}/api/push/run`, { method: 'POST', headers: { 'X-Dev-Now': String(ms) } })).json()) as { users: number; sent: number; gone: number },
    close: () => srv.close(),
  };
}
const push = await fakePushService();

function startServer(persist: string): ChildProcess {
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' };
  const m = spawnSync(`npx wrangler d1 migrations apply stuck-again-today --local --persist-to "${persist}"`, { cwd: SERVER_DIR, shell: true, encoding: 'utf8', env });
  if (m.status !== 0) throw new Error(`migrations 실패\n${m.stdout}\n${m.stderr}`);
  // 일반 API 흐름에는 완주 검증에 쓰는 시장 파일이 필요 없다.
  const assets = join(persist, 'assets');
  mkdirSync(assets);
  const vars = `--var "VAPID_PUBLIC:${VAPID.publicKey}" --var "VAPID_PRIVATE:${VAPID.privateKey}"`;
  const child = spawn(`npx wrangler dev --port ${PORT} --ip 127.0.0.1 --persist-to "${persist}" --assets "${assets}" ${vars}`, {
    cwd: SERVER_DIR,
    shell: true,
    env,
  });
  let log = '';
  child.stdout?.on('data', (b) => (log += String(b)));
  child.stderr?.on('data', (b) => (log += String(b)));
  child.on('exit', (c) => {
    if (c && c !== 0) console.log(log);
  });
  return child;
}

function stopServer(child: ChildProcess): void {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else child.kill('SIGTERM');
}

async function waitReady(): Promise<void> {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(`${BASE}/api/time`)).ok) return;
    } catch {
      // 아직
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('서버가 뜨지 않았다');
}

async function main(): Promise<void> {
  const persist = mkdtempSync(join(tmpdir(), 'stuck-server-'));
  let server: ChildProcess | undefined;
  try {
    server = startServer(persist);
    await waitReady();
    net.setServerUrl(BASE);
    at(T0);

    console.log('서버 시각');
    const t = await net.syncServerTime();
    check('한국 날짜·분', t.kstDate === '2026-11-16' && t.kstMinute === 840, t);

    console.log('간단 가입');
    const a1 = device();
    use(a1);
    check('아이디 규칙', (await code(net.signup('ab', '동현', 'abcd1234'))) === 'bad-login-id');
    check('닉네임 규칙 (가운데 공백)', (await code(net.signup('donghyun', '동 현', 'abcd1234'))) === 'bad-nickname');
    check('비밀번호 규칙 (숫자 없음)', (await code(net.signup('donghyun', '동현', 'abcdefgh'))) === 'bad-password');
    check('비밀번호가 아이디와 같음', (await code(net.signup('donghyun1', '동현', 'DongHyun1'))) === 'password-same-as-id');
    const A = await net.signup('DongHyun', '동현', 'abcd1234', '2026-11-16');
    check('가입: 아이디는 소문자로, 복구 코드 12자', A.me.loginId === 'donghyun' && A.me.nickname === '동현' && A.me.member && /^[2-9A-HJ-NP-Z]{12}$/.test(A.recoveryCode), A);
    check('친구 코드 6자', net.isFriendCode(A.me.code), A.me.code);
    const tmp = device();
    use(tmp);
    check('입력하는 동안 묻기: 겹치는 아이디(대소문자만 다름)', (await net.loginIdAvailable('DONGHYUN')) === false);
    check('입력하는 동안 묻기: 빈 아이디·규칙에 안 맞는 아이디', (await net.loginIdAvailable('newbie')) === true && (await net.loginIdAvailable('1abc')) === false);
    check('같은 아이디(대소문자만 다름)는 안 됨', (await code(net.signup('donghyun', '다른사람', 'zzzz9999'))) === 'login-id-taken');
    const b1 = device();
    use(b1);
    const B = await net.signup('eunbin', '은빈', 'pass5678', '2026-11-16');
    const e1 = device();
    use(e1);
    const B2 = await net.signup('eunbin2', '은빈', 'pass5678');
    check('닉네임은 겹쳐도 된다', B2.me.nickname === '은빈' && B2.me.code !== B.me.code);

    console.log('이어 하기 (PC → 폰)');
    const a2 = device();
    use(a2);
    check('틀린 비밀번호', (await code(net.login('donghyun', 'abcd9999'))) === 'wrong-login');
    const L = await net.login('DONGHYUN', 'abcd1234');
    check('다른 기기 로그인 (아이디 대소문자 상관없음)', L.me.id === A.me.id);
    use(a1);
    const s1 = await net.uploadSave('{"v":1,"from":"pc"}', 0);
    use(a2);
    const got = await net.downloadSave();
    check('PC 저장을 폰에서 받기', got?.data === '{"v":1,"from":"pc"}' && got.rev === s1.rev, got);
    const s2 = await net.uploadSave('{"v":1,"from":"phone"}', got!.rev);
    use(a1);
    const conflict = await net.uploadSave('{"v":1,"from":"pc-old"}', s1.rev).catch((e: net.NetError) => e);
    check('먼저 올린 기기가 있으면 conflict', conflict instanceof net.NetError && conflict.code === 'conflict' && conflict.detail.rev === s2.rev, conflict);
    check('닉네임 바꾸기', (await net.setNickname('동현이')).nickname === '동현이');
    check('닉네임 바꾸기 규칙', (await code(net.setNickname('가'))) === 'bad-nickname');
    await net.setNickname('동현');

    console.log('복구 코드');
    const r1 = device();
    use(r1);
    check('틀린 복구 코드', (await code(net.recover('donghyun', 'AAAA BBBB CCCC', 'newpass99'))) === 'wrong-code');
    check('새 비밀번호도 규칙대로', (await code(net.recover('donghyun', A.recoveryCode, 'short'))) === 'bad-password');
    await net.recover('donghyun', net.formatRecoveryCode(A.recoveryCode).toLowerCase(), 'newpass99');
    use(a2);
    check('다시 정하면 다른 기기 로그인은 끊긴다', (await code(net.me())) === 'need-login' && !net.loggedIn());
    check('예전 비밀번호는 안 됨', (await code(net.login('donghyun', 'abcd1234'))) === 'wrong-login');
    check('새 비밀번호로 로그인', (await code(net.login('donghyun', 'newpass99'))) === 'ok');

    console.log('패스키 (지문으로 로그인)');
    use(a2);
    const finger = new SoftAuthenticator('http://localhost:5173');
    check('패스키 등록', (await net.registerPasskey(finger)).passkeys === 1);
    const p1 = device();
    use(p1);
    check('아이디 + 지문으로 로그인', (await net.loginWithPasskey('donghyun', finger)).me.id === A.me.id);
    const p2 = device();
    use(p2);
    check('아이디 없이 지문만으로 로그인', (await net.loginWithPasskey(undefined, finger)).me.id === A.me.id);
    finger.origin = 'https://evil.example';
    check('다른 주소에서 온 서명은 안 됨', (await code(net.loginWithPasskey('donghyun', finger))) === 'passkey-failed');
    finger.origin = 'http://localhost:5173';
    use(b1);
    check('남의 키로 남의 아이디는 안 됨', (await code(net.loginWithPasskey('eunbin', finger))) !== 'ok');

    console.log('친구');
    use(a2);
    check('코드로 찾기 (닉네임만 보이고 아이디는 없다)', JSON.stringify(await net.lookupFriend(B.me.code)) === JSON.stringify({ id: B.me.id, nickname: '은빈', code: B.me.code, color: B.me.color }));
    check('없는 코드', (await net.lookupFriend('ZZZZZZ')) === null);
    const fb = await net.addFriend(B.me.code.toLowerCase());
    check('코드로 추가', fb.id === B.me.id && fb.snapshot === null, fb);
    check('이미 친구', (await code(net.addFriend(B.me.code))) === 'already-friends');
    check('나 자신은 안 됨', (await code(net.addFriend(A.me.code))) === 'self');
    use(b1);
    const bf = await net.friends();
    check('서로 친구가 된다', bf.length === 1 && bf[0]!.id === A.me.id && bf[0]!.nickname === '동현', bf);

    console.log('지금 상태 한 장 (장중에도 바로 보임)');
    use(a2);
    const snap = { held: 1_234_567, totalRate: 0.124, holdings: [{ stock: 'hanbit-semi', rate: 0.05, avg: 61_200 }, { stock: 'kkaebi-ai', rate: -0.21 }], date: '2026-11-16', minute: 600 };
    check('올리기', (await net.postSnapshot(snap)).kept === true);
    use(b1);
    const seen = (await net.friends())[0]!.snapshot;
    check('친구 것 받기: 보유 금액·종목별 수익률·누적 수익률·기준 시각', !!seen && seen.held === 1_234_567 && seen.totalRate === 0.124 && seen.holdings.length === 2 && seen.holdings[1]!.rate === -0.21 && seen.minute === 600 && seen.savedAt === now, seen);
    check('종목마다 평균 매수가 (예전 게임이 안 보낸 것은 없음)', seen?.holdings[0]!.avg === 61_200 && seen.holdings[1]!.avg === undefined, seen?.holdings);
    check('평균 매수가 모양', (await code(net.postSnapshot({ ...snap, holdings: [{ stock: 'hanbit-semi', rate: 0, avg: -5 }] }))) === 'bad-request');
    use(p1);
    check('다른 기기에서 이른 시각으로 올리면 두지 않음', (await net.postSnapshot({ ...snap, held: 1, minute: 500 })).kept === false);
    use(b1);
    check('친구는 여전히 최신 한 장', (await net.friends())[0]!.snapshot?.held === 1_234_567);
    use(a2);
    check('내 최신 한 장', (await net.mySnapshot())?.held === 1_234_567);
    check('쉬는 날은 안 됨', (await code(net.postSnapshot({ ...snap, date: '2026-11-15' }))) === 'not-trading-day');
    check('종목 id 모양', (await code(net.postSnapshot({ ...snap, holdings: [{ stock: '한빛', rate: 0 }] }))) === 'bad-request');
    check('현금·총자산 칸은 받지 않는다', !('cash' in ((await net.mySnapshot()) as object)));

    console.log('시계 조작 막기 (빠르기 검사: 거래일 하나에 현실 3시간(4배속), 여유 2일)');
    check('가입 때 게임 날짜 + 2거래일은 된다', (await code(net.postSnapshot({ ...snap, date: '2026-11-18' }))) === 'ok');
    check('+3거래일은 너무 빠르다', (await code(net.postSnapshot({ ...snap, date: '2026-11-19' }))) === 'too-fast');
    at(T0 + 3 * HOUR);
    check('현실 3시간 뒤에는 된다', (await code(net.postSnapshot({ ...snap, date: '2026-11-19' }))) === 'ok');

    console.log('예전 세상의 게임 (2026-11-17 세상을 2026년 1월부터 새로: 저장·스냅샷에 world가 없으면 받지 않는다)');
    const raw = async (path: string, body: unknown) => {
      const r = await fetch(BASE + path, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${net.getToken()}`, 'X-Dev-Now': String(now) }, body: JSON.stringify(body) });
      return ((await r.json()) as { error?: string }).error ?? 'ok';
    };
    check('world 없는 스냅샷', (await raw('/api/snapshot', { ...snap, date: '2026-11-19' })) === 'old-world');
    check('다른 world의 스냅샷', (await raw('/api/snapshot', { ...snap, date: '2026-11-19', world: '2026-11-13' })) === 'old-world');
    check('world 없는 저장', (await raw('/api/save', { data: '{"v":1}' })) === 'old-world');

    console.log('친구 화면: 접속·공개 설정');
    check('가입하면 기록 공개가 켜져 있다', A.me.pub === true && B.me.pub === true);
    const friendOfA = async (id: number) => (await net.friends()).find((f) => f.id === id);
    use(b1);
    await net.postSnapshot({ ...snap, held: 3_336_425, date: '2026-11-16' });
    use(a2);
    let fB = (await friendOfA(B.me.id))!;
    check('접속 신호 전에는 접속 중이 아니고 마지막 접속도 없다', !fB.online && fB.seenAt === null && fB.pub, fB);
    use(b1);
    await net.presence();
    const pinged = now;
    use(a2);
    fB = (await friendOfA(B.me.id))!;
    check('접속 신호를 보내면 접속 중, 마지막 접속 시각', fB.online && fB.seenAt === pinged && fB.snapshot?.held === 3_336_425, fB);
    at(now + 30_000);
    use(b1);
    await net.presence();
    use(a2);
    check('신호가 너무 잦으면 시각은 그대로 (쓰기 아끼기)', (await friendOfA(B.me.id))!.seenAt === pinged);
    at(pinged + 4 * 60_000);
    fB = (await friendOfA(B.me.id))!;
    check('3분 넘게 신호가 없으면 마지막 접속만', !fB.online && fB.seenAt === pinged, fB);
    use(b1);
    await net.presence();
    check('기록 끄기', (await net.setPublic(false)).pub === false && (await net.me()).pub === false);
    use(a2);
    fB = (await friendOfA(B.me.id))!;
    check('끄면 서버가 이름만 보낸다 (접속·마지막 접속·금액·종목 없음)', !fB.pub && !fB.online && fB.seenAt === null && fB.snapshot === null && fB.nickname === '은빈', fB);
    use(b1);
    check('공개 설정 모양', (await code(net.setPublic('yes' as unknown as boolean))) === 'bad-request');
    await net.setPublic(true);
    use(a2);
    check('다시 켜면 다시 보인다', (await friendOfA(B.me.id))!.online === true);

    console.log('친구 화면: 1:1 메시지');
    use(a2);
    check('41자는 안 됨', (await code(net.sendMessage(B.me.code, '가'.repeat(41)))) === 'bad-message');
    check('줄바꿈은 안 됨', (await code(net.sendMessage(B.me.code, '나 또\n물렸어'))) === 'bad-message');
    check('빈 글은 안 됨', (await code(net.sendMessage(B.me.code, '   '))) === 'bad-message');
    const m1 = await net.sendMessage(B.me.code, '  나 또 물렸어 ');
    check('보내기: 앞뒤 공백을 지운다', m1.text === '나 또 물렸어' && m1.mine && !m1.read && m1.at === now, m1);
    at(now + 5_000);
    const m2 = await net.sendMessage(B.me.code, '😀'.repeat(40));
    check('40자(이모지도 한 자)까지 된다', m2.text === '😀'.repeat(40));
    use(b1);
    let fA = (await friendOfA(A.me.id))!;
    check('받는 쪽: 안 읽은 수와 가장 늦은 글', fA.unread === 2 && fA.lastUnread?.id === m2.id && fA.lastUnread.text === m2.text && fA.lastUnread.at === now, fA);
    const inbox = await net.messages(A.me.code);
    check('받는 쪽 대화: 오래된 것부터, 받은 것', inbox.length === 2 && inbox[0]!.text === '나 또 물렸어' && !inbox[0]!.mine && inbox[1]!.id === m2.id, inbox);
    check('열어 보기만 하면 안 읽은 채', (await friendOfA(A.me.id))!.unread === 2);
    await net.messages(A.me.code, { read: true });
    fA = (await friendOfA(A.me.id))!;
    check('대화를 열면 읽음 (안 읽은 수 0)', fA.unread === 0 && fA.lastUnread === null, fA);
    const r1m = await net.sendMessage(A.me.code, '나도');
    use(a2);
    const mine = await net.messages(B.me.code);
    check('보낸 쪽: 읽음 표시와 답장', mine[0]!.read && mine[1]!.read && mine[2]!.text === '나도' && !mine[2]!.mine && !mine[2]!.read, mine);
    check('after: 그 번호보다 새것만', (await net.messages(B.me.code, { after: m2.id })).map((m) => m.id).join() === String(r1m.id));
    use(e1);
    check('친구가 아니면 보낼 수 없다', (await code(net.sendMessage(A.me.code, '안녕'))) === 'not-friends');
    check('친구가 아니면 볼 수 없다', (await code(net.messages(A.me.code))) === 'not-friends');

    console.log('친구 화면: 도배 막기');
    use(a2);
    at(now + 2 * HOUR);
    const burst: string[] = [];
    for (let i = 0; i < 11; i++) burst.push(await code(net.sendMessage(B.me.code, `연속 ${i}`)));
    check('1분에 10개까지, 11번째는 too-many', burst.slice(0, 10).every((x) => x === 'ok') && burst[10] === 'too-many', burst);
    at(now + 61_000);
    check('1분이 지나면 다시 된다', (await code(net.sendMessage(B.me.code, '다시'))) === 'ok');
    use(e1);
    const looks: string[] = [];
    for (let i = 0; i < 31; i++) looks.push(await code(net.lookupFriend('ZZZZZZ')));
    check('코드 찾기는 10분에 30번까지 (마구 넣어 보기 막기)', looks.slice(0, 30).every((x) => x === 'ok') && looks[30] === 'too-many', looks.slice(28));

    console.log('친구 화면: 두 사람 사이 최근 100개, 90일');
    use(a2);
    at(now + 2 * HOUR);
    for (let i = 0; i < 105; i++) {
      at(now + 7_000);
      await net.sendMessage(B.me.code, `줄 ${i}`);
    }
    const kept = await net.messages(B.me.code);
    check('최근 100개만 남는다', kept.length === 100 && kept[0]!.text === '줄 5' && kept[99]!.text === '줄 104', { n: kept.length, first: kept[0]?.text });
    at(now + 91 * DAY);
    check('90일이 지난 것은 보이지 않는다', (await net.messages(B.me.code)).length === 0);
    at(now + HOUR);

    console.log('친구 화면: 끊기·차단');
    use(a2);
    await net.sendMessage(B.me.code, '끊기 전');
    await net.unfriend(B.me.code);
    check('끊으면 내 목록에서 빠진다', !(await friendOfA(B.me.id)));
    use(b1);
    check('상대 목록에서도 빠진다', !(await friendOfA(A.me.id)));
    check('끊은 사이에는 메시지를 보낼 수 없다', (await code(net.sendMessage(A.me.code, '왜'))) === 'not-friends');
    await net.addFriend(A.me.code);
    check('다시 추가하면 예전 메시지는 지워져 있다', (await net.messages(A.me.code)).length === 0);
    await net.block(A.me.code);
    check('차단하면 친구에서 빠진다 (내 쪽)', !(await friendOfA(A.me.id)));
    check('차단한 사람 목록', JSON.stringify((await net.blocks()).map((p) => [p.id, p.nickname])) === JSON.stringify([[A.me.id, '동현']]));
    use(a2);
    check('차단하면 친구에서 빠진다 (상대 쪽)', !(await friendOfA(B.me.id)));
    check('차단당한 쪽은 코드로 찾을 수 없다', (await net.lookupFriend(B.me.code)) === null);
    check('차단당한 쪽은 코드로 추가할 수 없다', (await code(net.addFriend(B.me.code))) === 'not-found');
    check('차단당한 쪽은 메시지를 보낼 수 없다', (await code(net.sendMessage(B.me.code, '미안'))) === 'not-friends');
    use(b1);
    check('차단한 쪽도 풀기 전에는 추가할 수 없다', (await code(net.addFriend(A.me.code))) === 'not-found');
    await net.unblock(A.me.code);
    check('풀어도 저절로 친구가 되지는 않는다', !(await friendOfA(A.me.id)) && (await net.blocks()).length === 0);
    use(a2);
    check('풀면 다시 코드로 추가할 수 있다', (await code(net.addFriend(B.me.code))) === 'ok');

    console.log('초대 복권 (하루 5장, 결과는 서버가)');
    use(b1);
    at(T0 + HOUR);
    const tickets: net.Ticket[] = [];
    for (let i = 0; i < 5; i++) {
      const r = await net.shareInvite();
      if (r.ticket) tickets.push(r.ticket);
      check(`초대장 ${i + 1}번째 → 복권, 남은 장 ${4 - i}`, !!r.ticket && r.ticket.nth === i + 1 && r.left === 4 - i && [0, 5000, 10000, 50000, 100000, 1000000].includes(r.ticket.prize), r);
    }
    const sixth = await net.shareInvite();
    check('6번째는 공유만 (복권 없음)', sixth.ticket === null && sixth.left === 0, sixth);
    const lot = await net.lottery();
    check('오늘 5장 다 받음, 아직 안 받은 복권 5장', lot.used === 5 && lot.left === 0 && lot.perDay === 5 && lot.unclaimed.length === 5, lot);
    check('복권 받기', (await net.claimTicket(tickets[0]!.id)).prize === tickets[0]!.prize);
    check('두 번 받기는 안 됨', (await code(net.claimTicket(tickets[0]!.id))) === 'conflict');
    use(a2);
    check('남의 복권은 안 됨', (await code(net.claimTicket(tickets[1]!.id))) === 'conflict');
    use(b1);
    at(T0 + 11 * HOUR); // 한국 시각 다음 날 01:00
    const next = await net.shareInvite();
    check('다음 날(한국 날짜)이면 다시 1장째', next.ticket?.nth === 1 && next.left === 4, next);

    console.log('초대 링크로 시작 → 둘 다 주식 1주');
    at(T0 + 12 * HOUR);
    const c1 = device();
    use(c1);
    const join = await net.joinByInvite(A.me.code, '지수');
    check('손님 계정으로 시작하고 1주를 받는다', join.reward.role === 'invitee' && join.reward.qty === 1 && join.inviter.nickname === '동현' && !!join.reward.stock, join);
    check('두 번은 안 됨', (await code(net.joinByInvite(A.me.code))) === 'already-joined');
    check('손님은 친구 칸을 못 쓴다 (가입 먼저)', (await code(net.friends())) === 'need-signup');
    use(a2);
    const ar = await net.rewards();
    check('초대한 쪽도 같은 종목 1주', ar.length === 1 && ar[0]!.role === 'inviter' && ar[0]!.stock === join.reward.stock && ar[0]!.other.nickname === '지수', ar);
    check('나를 초대할 수는 없다', (await code(net.joinByInvite(A.me.code))) === 'self');
    use(c1);
    const guestMe = await net.me();
    check('손님: 아이디 없음, 닉네임은 시작 화면 이름', !guestMe.member && guestMe.loginId === null && guestMe.nickname === '지수', guestMe);
    const C = await net.signup('jisu', '지수', 'jisu1234', '2026-11-17');
    check('손님이 가입해도 같은 계정 (선물·친구 그대로)', C.me.id === guestMe.id && C.me.loginId === 'jisu' && C.me.member, C.me);
    const cf = await net.friends();
    check('초대한 사람과 친구가 되어 있다', cf.length === 1 && cf[0]!.id === A.me.id, cf);
    const cr = await net.rewards();
    check('받을 선물이 남아 있다', cr.length === 1 && cr[0]!.role === 'invitee', cr);
    await net.claimReward(cr[0]!.id);
    check('선물 받기는 한 번만', (await code(net.claimReward(cr[0]!.id))) === 'conflict' && (await net.rewards()).length === 0);
    const d1 = device();
    use(d1);
    await net.joinByInvite(A.me.code, '민수');
    use(a2);
    check('한도 없음: 두 번째 친구가 시작해도 받는다', (await net.rewards()).length === 2);
    check('없는 초대 코드', (await code(net.joinByInvite('ZZZZZZ'))) === 'not-found');
    use(b1);
    at(T0 + 5 * DAY);
    check('오래 한 사람은 남의 링크로 못 받는다', (await code(net.joinByInvite(A.me.code))) === 'too-late');

    console.log('닫아 둔 동안의 알림 (웹 푸시: 가짜 푸시 서비스로 받아 풀어 본다)');
    use(a2);
    check('VAPID 공개 열쇠', (await net.pushKey()) === VAPID.publicKey);
    const pa = await fakeBrowser();
    const sub = (name: string, b: { p256dh: string; auth: string }) => ({ endpoint: `${push.base}/push/${name}`, keys: { p256dh: b.p256dh, auth: b.auth } });
    await net.pushSubscribe(sub('a', pa));
    check('구독 열쇠가 이상하면 거절', (await code(net.pushSubscribe({ ...sub('x', pa), keys: { p256dh: 'abc', auth: pa.auth } }))) === 'bad-request');
    use(device());
    check('로그인 없이는 구독 못 함', (await code(net.pushSubscribe(sub('y', pa)))) === 'need-login');
    use(a2);
    const p0 = now;
    const it = (key: string, min: number, kind: net.PushKind, body: string): net.PushItem => ({ key, at: p0 + min * 60_000, kind, body });
    await net.pushPlan([
      it('s:1', 1, 'settle', '20:00 결산 도착. 오늘 +12,000원'),
      it('n:1', 2, 'news', '보유한 별빛엔터 소문: 하나'),
      it('n:2', 3, 'news', '보유한 별빛엔터 공식 발표: 둘'),
      it('n:3', 4, 'news', '보유한 별빛엔터 소문: 셋'),
      it('m:a', 5, 'move', '보유한 별빛엔터 +12.0%. 일하던 손이 멈춥니다.'),
      it('p:1', 6, 'payday', '월급이 들어왔어요.'),
      it('s:2', 30, 'settle', '나중 것'),
    ]);
    check('때가 안 됐으면 보내지 않는다', (await push.run(p0)).sent === 0 && push.inbox.length === 0);
    const q1 = await push.run(p0 + 7 * 60_000);
    const msgs = await Promise.all(push.inbox.map(async (m) => JSON.parse(await pa.open(m.body)) as { title: string; body: string; tag: string }));
    check(
      '소문·공식 발표는 둘, 모두 합쳐 넷 (앞말 붙여)',
      q1.sent === 4 && msgs.map((m) => m.tag).join() === 's:1,n:1,n:2,m:a' && msgs.every((m) => m.body.startsWith(NOTICES.prefix) && m.title === NOTICES.title),
      { q1, msgs },
    );
    check('VAPID 서명과 머리말', (await Promise.all(push.inbox.map((m) => checkVapid(m.auth, m.url, VAPID.publicKey, now)))).every(Boolean) && push.inbox.every((m) => m.encoding === 'aes128gcm' && Number(m.ttl) > 0));
    push.inbox.length = 0;
    await net.pushPlan([it('s:1', 1, 'settle', '같은 이름표'), it('s:3', 8, 'settle', '새 줄')]);
    const q2 = await push.run(p0 + 9 * 60_000);
    check('계획을 다시 올려도 보낸 것은 다시 안 보낸다, 오늘 넷을 다 써서 새 줄도 넘긴다', q2.sent === 0 && push.inbox.length === 0, q2);

    use(b1);
    const pb = await fakeBrowser();
    await net.pushSubscribe(sub('gone', pb));
    await net.pushPlan([it('s:1', 10, 'settle', '은빈 결산')]);
    const q3 = await push.run(p0 + 11 * 60_000);
    await net.pushPlan([it('s:2', 12, 'settle', '은빈 결산 둘')]);
    const q4 = await push.run(p0 + 13 * 60_000);
    check('브라우저가 버린 구독(410)은 지우고 다시 보내지 않는다', q3.gone === 1 && q4.users === 0 && push.inbox.filter((m) => m.url.endsWith('/gone')).length === 1, { q3, q4 });
    push.inbox.length = 0;

    use(a2);
    // 한국 시각 다음 날 23:30 (오늘은 넷을 다 써서)
    const night = Date.UTC(2026, 10, 22, 14, 30);
    at(night);
    await net.pushPlan([it('s:9', 0, 'settle', '밤 결산'), it('m:b', 0, 'move', '밤 움직임')].map((x, i) => ({ ...x, at: night + (i + 1) * 60_000 })));
    const q5 = await push.run(night + 3 * 60_000);
    const q6 = await push.run(Date.UTC(2026, 10, 22, 22, 0));
    const morning = await Promise.all(push.inbox.map(async (m) => JSON.parse(await pa.open(m.body)) as { body: string }));
    check(
      '밤에는 모았다가 아침 7시에 "밤사이 소식 2개" 하나',
      q5.sent === 0 && q6.sent === 1 && morning[0]?.body === NOTICES.prefix + fillNotice(NOTICES.night, { count: 2 }),
      { q5, q6, morning },
    );
    push.inbox.length = 0;
    at(T0 + 5 * DAY);

    console.log('로그아웃');
    use(a2);
    await net.logout();
    check('토큰을 지운다', !net.loggedIn() && (await code(net.me())) === 'need-login');
    use(p1);
    await net.pushPlan([{ key: 's:after', at: now + 60_000, kind: 'settle', body: '로그아웃 뒤' }]);
    const q7 = await push.run(now + 2 * 60_000);
    check('로그아웃한 기기에는 알림이 가지 않는다 (구독이 세션과 함께 지워짐)', q7.sent === 0 && push.inbox.length === 0, q7);
  } finally {
    push.close();
    if (server) stopServer(server);
    try {
      rmSync(persist, { recursive: true, force: true });
    } catch {
      // 윈도에서 늦게 풀리는 파일은 그대로
    }
  }
  console.log(`\n${passed}개 통과, ${failed}개 실패`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
