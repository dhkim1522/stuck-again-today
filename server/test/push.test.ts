import { describe, expect, it } from 'vitest';
import { fillNotice, NOTICES } from '../../src/data/notices.ts';
import type { PushItem } from '../../src/net/types.ts';
import { cleanItems, encryptPayload, nextDueOf, nextMorning, pushEndpointOk, runPlan, sendPush, vapidHeader, type PlanState } from '../src/push.ts';
import { PUSH } from '../src/rules.ts';
import { checkVapid, fakeBrowser, vapidPair } from './pushKit.ts';

/** 한국 시각 2026-11-<day> hh:mm */
const K = (hh: number, mm = 0, day = 16) => Date.UTC(2026, 10, day, hh - 9, mm);
const item = (key: string, at: number, kind: PushItem['kind'] = 'settle'): PushItem => ({ key, at, kind, body: `글 ${key}` });
const fresh = (items: PushItem[]): PlanState => ({ items, done: [], date: '', sent: 0, news: 0, quiet: 0 });

describe('웹 푸시 암호', () => {
  it('브라우저 열쇠로 잠근 글을 브라우저가 푼다 (RFC 8291)', async () => {
    const b = await fakeBrowser();
    const text = JSON.stringify({ title: '오늘도 물렸다', body: '[주식] 20:00 결산 도착. 오늘 +12,000원', tag: 's:3' });
    const sealed = await encryptPayload(new TextEncoder().encode(text), b.p256dh, b.auth);
    expect(await b.open(sealed)).toBe(text);
    // 같은 글도 매번 다르게 잠긴다
    const again = await encryptPayload(new TextEncoder().encode(text), b.p256dh, b.auth);
    expect(Buffer.from(again).equals(Buffer.from(sealed))).toBe(false);
  });

  it('VAPID 서명: 푸시 서비스 주소마다, 공개 열쇠로 확인된다', async () => {
    const v = { ...(await vapidPair()), subject: 'https://stuck-again-today.dhplay.workers.dev' };
    const ep = 'https://fcm.googleapis.com/fcm/send/abc';
    const now = Date.now();
    const h = await vapidHeader(ep, v, now);
    expect(await checkVapid(h, ep, v.publicKey, now)).toBe(true);
    expect(await checkVapid(h, 'https://web.push.apple.com/x', v.publicKey, now)).toBe(false);
    const other = await vapidPair();
    expect(await checkVapid(h, ep, other.publicKey, now)).toBe(false);
  });

  it('보내기: 머리말과 몸통, 응답 코드', async () => {
    const v = { ...(await vapidPair()), subject: 'https://x.example' };
    const b = await fakeBrowser();
    let got: { url: string; headers: Record<string, string>; body: Uint8Array } | null = null;
    const fetcher = (async (url: string, init: RequestInit) => {
      got = { url, headers: init.headers as Record<string, string>, body: init.body as Uint8Array };
      return new Response(null, { status: 201 });
    }) as unknown as typeof fetch;
    const ep = 'https://fcm.googleapis.com/fcm/send/abc';
    const status = await sendPush({ endpoint: ep, ...b }, { title: 't', body: 'b', tag: 'x' }, v, Date.now(), fetcher);
    expect(status).toBe(201);
    expect(got!.headers['Content-Encoding']).toBe('aes128gcm');
    expect(Number(got!.headers.TTL)).toBe(PUSH.ttlSec);
    expect(await checkVapid(got!.headers.Authorization!, ep, v.publicKey)).toBe(true);
    expect(JSON.parse(await b.open(got!.body))).toEqual({ title: 't', body: 'b', tag: 'x' });
    const down = (async () => {
      throw new Error('끊김');
    }) as unknown as typeof fetch;
    expect(await sendPush({ endpoint: ep, ...b }, { title: 't', body: 'b', tag: 'x' }, v, Date.now(), down)).toBe(0);
  });

  it('받는 푸시 서비스만 (아무 주소로나 보내지 않는다)', () => {
    expect(pushEndpointOk('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(pushEndpointOk('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true);
    expect(pushEndpointOk('https://web.push.apple.com/QOx')).toBe(true);
    expect(pushEndpointOk('https://wns2-par02p.notify.windows.com/w/?token=x')).toBe(true);
    expect(pushEndpointOk('http://fcm.googleapis.com/fcm/send/abc')).toBe(false);
    expect(pushEndpointOk('https://evil.example/fcm.googleapis.com')).toBe(false);
    expect(pushEndpointOk('https://fcm.googleapis.com.evil.example/x')).toBe(false);
    expect(pushEndpointOk('http://127.0.0.1:9000/push/a')).toBe(false);
    expect(pushEndpointOk('http://127.0.0.1:9000/push/a', true)).toBe(true);
    expect(pushEndpointOk('nope', true)).toBe(false);
  });
});

describe('알림 계획 (켜 둔 동안의 알림과 같은 규칙)', () => {
  it('때가 된 것만, 한 번씩, 앞말을 붙여', () => {
    const s = fresh([item('s:1', K(14, 1)), item('s:2', K(15))]);
    const a = runPlan(s, K(14, 2));
    expect(a.send.map((m) => m.body)).toEqual([`${NOTICES.prefix}글 s:1`]);
    expect(a.send[0]).toMatchObject({ title: NOTICES.title, tag: 's:1' });
    expect(a.nextDue).toBe(K(15));
    expect(runPlan(a.state, K(14, 3)).send).toEqual([]);
    expect(runPlan(a.state, K(15)).send.map((m) => m.tag)).toEqual(['s:2']);
  });

  it('소문·공식 발표는 하루 둘, 모두 합쳐 넷', () => {
    const items = [
      item('n:1', K(9, 1), 'news'),
      item('n:2', K(9, 2), 'news'),
      item('n:3', K(9, 3), 'news'),
      item('m:a', K(9, 4), 'move'),
      item('m:b', K(9, 5), 'move'),
      item('m:c', K(9, 6), 'move'),
      item('s:1', K(20), 'settle'),
    ];
    const a = runPlan(fresh(items), K(9, 10));
    expect(a.send.map((m) => m.tag)).toEqual(['n:1', 'n:2', 'm:a', 'm:b']);
    expect(a.state).toMatchObject({ sent: 4, news: 2, date: '2026-11-16' });
    // 넷을 다 썼으니 결산도 넘긴다
    expect(runPlan(a.state, K(20)).send).toEqual([]);
    // 다음 날은 새로 센다
    const b = runPlan({ ...a.state, items: [...items, item('s:2', K(20, 0, 17))] }, K(20, 0, 17));
    expect(b.send.map((m) => m.tag)).toEqual(['s:2']);
    expect(b.state.sent).toBe(1);
  });

  it('밤(23:00~07:00)에는 모았다가 아침에 "밤사이 소식 N개" 하나', () => {
    const items = [item('day', K(22, 59)), item('s:1', K(23)), item('m:a', K(1, 0, 17), 'move'), item('n:1', K(3, 0, 17), 'news')];
    let r = runPlan(fresh(items), K(22, 59));
    expect(r.send.map((m) => m.tag)).toEqual(['day']);
    r = runPlan(r.state, K(23));
    expect(r.send).toEqual([]);
    expect(r.state.quiet).toBe(1);
    expect(r.nextDue).toBe(K(1, 0, 17));
    r = runPlan(r.state, K(1, 0, 17));
    r = runPlan(r.state, K(3, 1, 17));
    expect(r.send).toEqual([]);
    expect(r.state.quiet).toBe(3);
    expect(r.nextDue).toBe(K(7, 0, 17));
    r = runPlan(r.state, K(6, 59, 17));
    expect(r.send).toEqual([]);
    r = runPlan(r.state, K(7, 0, 17));
    expect(r.send.map((m) => m.body)).toEqual([NOTICES.prefix + fillNotice(NOTICES.night, { count: 3 })]);
    expect(r.state).toMatchObject({ quiet: 0, sent: 1 });
    expect(r.nextDue).toBeNull();
  });

  it('보낼 때가 30분 넘게 지났으면 넘긴다 (서버가 멈췄던 동안)', () => {
    const r = runPlan(fresh([item('s:1', K(14)), item('s:2', K(14, 50))]), K(14, 51));
    expect(r.send.map((m) => m.tag)).toEqual(['s:2']);
    expect(r.state.done).toEqual(['s:1', 's:2']);
  });

  it('다음 아침 07:00', () => {
    expect(nextMorning(K(23, 30))).toBe(K(7, 0, 17));
    expect(nextMorning(K(2, 0, 17))).toBe(K(7, 0, 17));
    expect(nextMorning(K(7, 0, 17))).toBe(K(7, 0, 18));
    // 낮에 밤 것이 남았고 한도를 다 썼으면 다음 아침
    expect(nextDueOf({ ...fresh([]), quiet: 2, sent: 4, date: '2026-11-17' }, K(9, 0, 17))).toBe(K(7, 0, 18));
    expect(nextDueOf({ ...fresh([]), quiet: 2, sent: 1, date: '2026-11-17' }, K(9, 0, 17))).toBe(K(9, 0, 17));
  });

  it('올린 계획 고르기: 모양이 다르면 거절, 너무 지난 것·먼 것은 뺀다, 시각 순', () => {
    const now = K(12);
    expect(cleanItems('x', now)).toBeNull();
    expect(cleanItems([{ key: 'a', at: now, kind: 'spam', body: 'x' }], now)).toBeNull();
    expect(cleanItems([{ key: 'a', at: now, kind: 'news', body: 'x'.repeat(PUSH.body + 1) }], now)).toBeNull();
    expect(cleanItems([item('a', now), item('a', now + 1)], now)).toBeNull();
    expect(cleanItems(Array.from({ length: PUSH.items + 1 }, (_, i) => item(`k${i}`, now)), now)).toBeNull();
    const ok = cleanItems([item('b', now + 5000), item('old', now - 2 * 3_600_000), item('far', now + 30 * 86_400_000), item('a', now + 1000)], now);
    expect(ok?.map((i) => i.key)).toEqual(['a', 'b']);
  });
});
