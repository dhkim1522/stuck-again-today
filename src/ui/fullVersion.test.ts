import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buyOutcome, classifyPurchaseError, createPurchaseFlow, decideAccess, FULL_VERSION_COPY, FULL_VERSION_PRODUCT,
  fullVersionMode, lifeNeedsFullVersion, needsFullVersion, ownsFullVersion, purchaseStatus, readEntitlement,
  restoreOutcome, writeEntitlement, type BuyResult, type PurchaseStatus,
} from './fullVersion.ts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FullVersionDialog, type FullVersionDialogProps } from './FullVersionDialog.tsx';
import { createSerial, timed, wrapPlugin } from './fullVersionStore.ts';
import { createFakeStore } from './fullVersionFakeStore.ts';

function memoryStore() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}

afterEach(() => { vi.useRealTimers(); });

describe('전체 버전 판단', () => {
  it('29세 장은 열고 그 뒤 나이의 도착부터 잠근다', () => {
    expect(needsFullVersion({ phase: 'arrival', age: 29, chapter: 1 })).toBe(false);
    expect(needsFullVersion({ phase: 'arrival', age: 35, chapter: 2 })).toBe(true);
    expect(needsFullVersion({ phase: 'playing', age: 35, chapter: 2 })).toBe(false);
  });

  it('스토어 오류를 취소·대기·이미 보유·실패로 나눈다', () => {
    expect(classifyPurchaseError(new Error('User cancelled'))).toBe('cancelled');
    expect(classifyPurchaseError({ code: 'USER_CANCELED' })).toBe('cancelled');
    expect(classifyPurchaseError(new Error('Transaction pending'))).toBe('pending');
    expect(classifyPurchaseError({ code: 'PURCHASE_PENDING' })).toBe('pending');
    expect(classifyPurchaseError({ code: 'ITEM_ALREADY_OWNED' })).toBe('already');
    expect(classifyPurchaseError(new Error('network'))).toBe('failed');
  });

  it('환불됐거나 대기 중인 구매는 보유로 보지 않는다', () => {
    expect(ownsFullVersion([{ productIdentifier: FULL_VERSION_PRODUCT }])).toBe(true);
    expect(ownsFullVersion([{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '1' }])).toBe(true);
    expect(ownsFullVersion([{ productIdentifier: FULL_VERSION_PRODUCT, revocationDate: '2027-01-01' }])).toBe(false);
    expect(ownsFullVersion([{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' }])).toBe(false);
    expect(ownsFullVersion([{ productIdentifier: 'other' }])).toBe(false);
    expect(ownsFullVersion([])).toBe(false);
  });

  it('Android 승인 대기(purchaseState 2)는 대기, 환불된 것은 없음으로 본다', () => {
    expect(purchaseStatus([{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' }])).toBe('pending');
    expect(purchaseStatus([{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2', revocationDate: '2027-01-01' }])).toBe('none');
    expect(purchaseStatus([
      { productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' },
      { productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '1' },
    ])).toBe('owned');
    expect(purchaseStatus([{ productIdentifier: 'other', purchaseState: '2' }])).toBe('none');
  });

  it('조회가 실패(오프라인)하면 마지막 결과를 쓰고, 확인한 적 없으면 잠근다', () => {
    expect(decideAccess(true, false)).toBe(true);
    expect(decideAccess(false, true)).toBe(false);
    expect(decideAccess(null, true)).toBe(true);
    expect(decideAccess(null, false)).toBe(false);
    expect(decideAccess(null, null)).toBe(false);
  });

  it('마지막 결과를 판 저장과 따로 기기에 남긴다', () => {
    const store = memoryStore();
    expect(readEntitlement(store)).toBe(null);
    writeEntitlement(true, store);
    expect(readEntitlement(store)).toBe(true);
    writeEntitlement(false, store);
    expect(readEntitlement(store)).toBe(false);
  });

  it('앱은 스토어, 웹은 기본으로 잠그지 않고 체험판 설정일 때만 앱으로 안내한다', () => {
    expect(fullVersionMode(true, false, false)).toBe('store');
    expect(fullVersionMode(false, true, false)).toBe('store');
    expect(fullVersionMode(false, false, false)).toBe('off');
    expect(fullVersionMode(false, false, true)).toBe('web-trial');
  });

  it('구매 창 문구에 나이나 은퇴 지점을 넣지 않는다', () => {
    const text = Object.values(FULL_VERSION_COPY).join(' ');
    expect(text).not.toMatch(/\d+\s*세|은퇴|67/);
    expect(text).not.toMatch(/₩|원\b|\d,\d{3}/);
  });
});

type Fake = Parameters<typeof wrapPlugin>[0];
function plugin(overrides: Record<string, unknown>): Fake {
  const NativePurchases = {
    getProducts: vi.fn(async () => ({ products: [{ identifier: FULL_VERSION_PRODUCT, priceString: '₩2,900' }] })),
    getPurchases: vi.fn(async () => ({ purchases: [] })),
    purchaseProduct: vi.fn(async () => ({ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '1' })),
    restorePurchases: vi.fn(async () => {}),
    addListener: vi.fn(async () => ({ remove: vi.fn(async () => {}) })),
    ...overrides,
  };
  return { NativePurchases, PURCHASE_TYPE: { INAPP: 'inapp' } } as unknown as Fake;
}

describe('스토어 연결', () => {
  it('가격은 스토어가 준 글자만 쓰고, 상품이 없으면 실패한다', async () => {
    await expect(wrapPlugin(plugin({})).price()).resolves.toBe('₩2,900');
    const empty = plugin({ getProducts: vi.fn(async () => ({ products: [] })) });
    await expect(wrapPlugin(empty).price()).rejects.toThrow();
  });

  it('구매 결과를 성공·취소·대기·실패로 돌려준다', async () => {
    expect(await wrapPlugin(plugin({})).buy()).toBe('owned');
    expect(await wrapPlugin(plugin({ purchaseProduct: vi.fn(async () => { throw new Error('User cancelled'); }) })).buy()).toBe('cancelled');
    expect(await wrapPlugin(plugin({ purchaseProduct: vi.fn(async () => { throw new Error('Transaction pending'); }) })).buy()).toBe('pending');
    expect(await wrapPlugin(plugin({ purchaseProduct: vi.fn(async () => ({ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' })) })).buy()).toBe('pending');
    expect(await wrapPlugin(plugin({ purchaseProduct: vi.fn(async () => { throw new Error('boom'); }) })).buy()).toBe('failed');
  });

  it('이미 샀거나 승인 대기면 결제 창을 다시 열지 않는다', async () => {
    const owned = plugin({ getPurchases: vi.fn(async () => ({ purchases: [{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '1' }] })) });
    expect(await wrapPlugin(owned).buy()).toBe('owned');
    expect(owned.NativePurchases.purchaseProduct).not.toHaveBeenCalled();
    const pending = plugin({ getPurchases: vi.fn(async () => ({ purchases: [{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' }] })) });
    expect(await wrapPlugin(pending).buy()).toBe('pending');
    expect(pending.NativePurchases.purchaseProduct).not.toHaveBeenCalled();
  });

  it('사전 조회가 실패하면 결제 창에 맡긴다', async () => {
    const offline = plugin({ getPurchases: vi.fn(async () => { throw new Error('offline'); }) });
    expect(await wrapPlugin(offline).buy()).toBe('owned');
    expect(offline.NativePurchases.purchaseProduct).toHaveBeenCalledOnce();
  });

  it('이미 산 상품이면 보유 목록으로 확인해 열고, 목록이 대기면 대기, 없으면 실패다', async () => {
    const already = vi.fn(async () => { throw { code: 'ITEM_ALREADY_OWNED' }; });
    const answers = (purchases: unknown[]) => {
      let first = true;
      return vi.fn(async () => {
        if (first) { first = false; return { purchases: [] }; }
        return { purchases };
      });
    };
    expect(await wrapPlugin(plugin({ purchaseProduct: already, getPurchases: answers([{ productIdentifier: FULL_VERSION_PRODUCT }]) })).buy()).toBe('owned');
    expect(await wrapPlugin(plugin({ purchaseProduct: already, getPurchases: answers([{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' }]) })).buy()).toBe('pending');
    expect(await wrapPlugin(plugin({ purchaseProduct: already, getPurchases: answers([]) })).buy()).toBe('failed');
  });

  it('진행 중인 구매에 다시 누르면 같은 구매를 기다린다', async () => {
    let finish: (v: unknown) => void = () => {};
    const p = plugin({ purchaseProduct: vi.fn(() => new Promise((resolve) => { finish = resolve; })) });
    const store = wrapPlugin(p);
    const first = store.buy();
    const second = store.buy();
    expect(second).toBe(first);
    await vi.waitFor(() => expect(p.NativePurchases.purchaseProduct).toHaveBeenCalledOnce());
    finish({ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '1' });
    expect(await first).toBe('owned');
    expect(await second).toBe('owned');
    expect(p.NativePurchases.purchaseProduct).toHaveBeenCalledOnce();
  });

  it('복원은 보유 목록으로 상태를 돌려주고, 취소는 cancelled, 그 밖의 실패는 던진다', async () => {
    expect(await wrapPlugin(plugin({})).restore()).toBe('none');
    const has = plugin({ getPurchases: vi.fn(async () => ({ purchases: [{ productIdentifier: FULL_VERSION_PRODUCT }] })) });
    expect(await wrapPlugin(has).restore()).toBe('owned');
    const waiting = plugin({ getPurchases: vi.fn(async () => ({ purchases: [{ productIdentifier: FULL_VERSION_PRODUCT, purchaseState: '2' }] })) });
    expect(await wrapPlugin(waiting).restore()).toBe('pending');
    const cancel = plugin({ restorePurchases: vi.fn(async () => { throw new Error('User cancelled'); }) });
    expect(await wrapPlugin(cancel).restore()).toBe('cancelled');
    const broken = plugin({ restorePurchases: vi.fn(async () => { throw new Error('network'); }) });
    await expect(wrapPlugin(broken).restore()).rejects.toThrow('network');
  });

  it('환불로 목록에서 빠지면 없음이고, 조회 실패는 그대로 던진다', async () => {
    const refunded = plugin({ getPurchases: vi.fn(async () => ({ purchases: [{ productIdentifier: FULL_VERSION_PRODUCT, revocationDate: '2027-01-01' }] })) });
    expect(await wrapPlugin(refunded).status()).toBe('none');
    const offline = plugin({ getPurchases: vi.fn(async () => { throw new Error('offline'); }) });
    await expect(wrapPlugin(offline).status()).rejects.toThrow();
  });

  it('응답 없는 조회는 한도가 지나면 실패로 본다', async () => {
    vi.useFakeTimers();
    const stuck = plugin({ getPurchases: vi.fn(() => new Promise(() => {})) });
    const limits = { query: 1_000, restore: 5_000, queue: 2_000 };
    const result = wrapPlugin(stuck, limits).status();
    const settled = expect(result).rejects.toThrow('store timeout');
    await vi.advanceTimersByTimeAsync(1_000);
    await settled;
  });

  it('결제 갱신 알림을 받고, 끊으면 등록을 지운다', async () => {
    const remove = vi.fn(async () => {});
    let fire: () => void = () => {};
    const store = wrapPlugin(plugin({ addListener: vi.fn(async (_: string, fn: () => void) => { fire = fn; return { remove }; }) }));
    const listener = vi.fn();
    const off = store.onUpdate(listener);
    await Promise.resolve();
    await Promise.resolve();
    fire();
    expect(listener).toHaveBeenCalledOnce();
    off();
    expect(remove).toHaveBeenCalledOnce();
  });
});

describe('로컬 테스트판 가짜 스토어', () => {
  it('산 뒤에는 보유로 바뀌고 강제 해제는 owned=1이다', async () => {
    const store = createFakeStore(new URLSearchParams(''), 0);
    expect(await store.status()).toBe('none');
    expect(await store.buy()).toBe('owned');
    expect(await store.status()).toBe('owned');
    expect(await createFakeStore(new URLSearchParams('owned=1'), 0).status()).toBe('owned');
    expect(await createFakeStore(new URLSearchParams('restore=none'), 0).restore()).toBe('none');
    expect(await createFakeStore(new URLSearchParams('restore=ok'), 0).restore()).toBe('owned');
    expect(await createFakeStore(new URLSearchParams('restore=cancel'), 0).restore()).toBe('cancelled');
    await expect(createFakeStore(new URLSearchParams('restore=fail'), 0).restore()).rejects.toThrow();
    await expect(createFakeStore(new URLSearchParams('price=fail'), 0).price()).rejects.toThrow();
  });

  it('승인 대기 뒤에는 다시 사도 대기이고, owned=pending으로 대기 상태를 연다', async () => {
    const store = createFakeStore(new URLSearchParams('buy=pending'), 0);
    expect(await store.buy()).toBe('pending');
    expect(await store.status()).toBe('pending');
    expect(await store.buy()).toBe('pending');
    expect(await store.restore()).toBe('pending');
    const waiting = createFakeStore(new URLSearchParams('owned=pending'), 0);
    expect(await waiting.status()).toBe('pending');
    expect(await waiting.buy()).toBe('pending');
  });
});

describe('결제 결과', () => {
  it('구매 결과마다 열지, 어떤 안내를 보일지 정한다', () => {
    expect(buyOutcome('owned')).toEqual({ owned: true });
    expect(buyOutcome('cancelled')).toEqual({ owned: false });
    expect(buyOutcome('pending')).toEqual({ owned: false, notice: FULL_VERSION_COPY.pending });
    expect(buyOutcome('failed')).toEqual({ owned: false, notice: FULL_VERSION_COPY.failed });
  });

  it('복원은 찾은 구매만 열고, 대기·없음·실패는 안내하고, 취소는 조용히 닫는다', () => {
    expect(restoreOutcome('owned')).toEqual({ owned: true });
    expect(restoreOutcome('pending')).toEqual({ owned: false, notice: FULL_VERSION_COPY.pending });
    expect(restoreOutcome('none')).toEqual({ owned: false, notice: FULL_VERSION_COPY.noPurchase });
    expect(restoreOutcome('failed')).toEqual({ owned: false, notice: FULL_VERSION_COPY.restoreFailed });
    expect(restoreOutcome('cancelled')).toEqual({ owned: false });
  });

  it('환불 뒤에는 29세 다음 나이를 이어 할 때만 막는다', () => {
    expect(lifeNeedsFullVersion(undefined)).toBe(false);
    expect(lifeNeedsFullVersion(29)).toBe(false);
    expect(lifeNeedsFullVersion(35)).toBe(true);
  });
});

describe('전체 버전 창', () => {
  const noop = () => {};
  const render = (props: Partial<FullVersionDialogProps>) => renderToStaticMarkup(createElement(FullVersionDialog, {
    mode: 'store', price: '₩2,900', onBuy: noop, onRestore: noop, onRetry: noop, onLater: noop, ...props,
  }));

  it('제목과 설명을 창 이름으로 잇고, 스토어 가격으로 구매 버튼을 만든다', () => {
    const html = render({});
    expect(html).toContain('role="dialog"');
    expect(html).toMatch(/aria-labelledby="[^"]+"/);
    expect(html).toContain(FULL_VERSION_COPY.title);
    expect(html).toContain(FULL_VERSION_COPY.body);
    expect(html).toContain(FULL_VERSION_COPY.note);
    expect(html).toContain('₩2,900');
    expect(html).toContain(FULL_VERSION_COPY.restore);
    expect(html).toContain(FULL_VERSION_COPY.later);
  });

  it('가격을 받기 전에는 누를 수 없고, 못 받으면 다시 시도를 둔다', () => {
    const loading = render({ price: null });
    expect(loading).toContain(FULL_VERSION_COPY.loading);
    expect(loading).toMatch(/<button[^>]*class="[^"]*full-version-buy[^"]*"[^>]*disabled=""/);
    const failed = render({ price: null, priceFailed: true });
    expect(failed).toContain(FULL_VERSION_COPY.priceFailed);
    expect(failed).toContain(FULL_VERSION_COPY.retry);
  });

  it('처리 중에는 구매·복원을 막고 「나중에」만 남긴다', () => {
    const html = render({ busy: true });
    const buttons = html.match(/<button[^>]*>.*?<\/button>/g) ?? [];
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button.includes('disabled=""')).toBe(!button.includes(FULL_VERSION_COPY.later));
    }
  });

  it('승인을 기다리는 구매가 있으면 열 때부터 대기를 알리고, 새 안내가 오면 그것을 보인다', () => {
    expect(render({ pending: true })).toContain(FULL_VERSION_COPY.pending);
    expect(render({ pending: true, priceFailed: true, price: null })).toContain(FULL_VERSION_COPY.pending);
    const noticed = render({ pending: true, notice: FULL_VERSION_COPY.noPurchase });
    expect(noticed).toContain(FULL_VERSION_COPY.noPurchase);
    expect(noticed).not.toContain(FULL_VERSION_COPY.pending);
    expect(render({ mode: 'web-trial', price: null, pending: true })).not.toContain(FULL_VERSION_COPY.pending);
  });

  it('웹 체험판은 가격·복원 대신 앱 안내를 보이고, 주소가 없으면 버튼을 만들지 않는다', () => {
    const web = render({ mode: 'web-trial', price: null, storeUrl: 'https://example.com/app' });
    expect(web).toContain(FULL_VERSION_COPY.webNote);
    expect(web).toContain(FULL_VERSION_COPY.store);
    expect(web).not.toContain(FULL_VERSION_COPY.restore);
    expect(web).not.toContain('₩');
    expect(render({ mode: 'web-trial', price: null })).not.toContain(FULL_VERSION_COPY.store);
  });

  it('문구에 특정 나이나 은퇴를 적지 않는다', () => {
    const all = Object.values(FULL_VERSION_COPY).join(' ');
    expect(all).not.toMatch(/\d+세|은퇴|게임 전체 열기|새로 시작하는 판/);
  });
});

describe('스토어 호출 순서와 한도', () => {
  it('한도 안에 끝나면 그 결과, 넘기면 실패다', async () => {
    vi.useFakeTimers();
    expect(await timed(Promise.resolve(3), 1_000)).toBe(3);
    const late = timed(new Promise(() => {}), 1_000);
    const settled = expect(late).rejects.toThrow('store timeout');
    await vi.advanceTimersByTimeAsync(1_000);
    await settled;
  });

  it('하나씩 차례로 돌리고, 응답 없는 호출은 한도가 지나면 뒤를 막지 않는다', async () => {
    vi.useFakeTimers();
    const serial = createSerial(2_000);
    const order: string[] = [];
    let finishFirst: () => void = () => {};
    void serial(() => new Promise<void>((resolve) => { order.push('a'); finishFirst = resolve; }));
    const second = serial(async () => { order.push('b'); return 'b'; });
    await vi.advanceTimersByTimeAsync(0);
    expect(order).toEqual(['a']);
    finishFirst();
    expect(await second).toBe('b');
    expect(order).toEqual(['a', 'b']);

    void serial(() => new Promise(() => { order.push('stuck'); }));
    const after = serial(async () => { order.push('c'); return 'c'; });
    await vi.advanceTimersByTimeAsync(1_999);
    expect(order).not.toContain('c');
    await vi.advanceTimersByTimeAsync(1);
    expect(await after).toBe('c');
  });

  it('실패한 호출도 뒤 호출을 막지 않는다', async () => {
    const serial = createSerial(2_000);
    await expect(serial(async () => { throw new Error('x'); })).rejects.toThrow('x');
    expect(await serial(async () => 'next')).toBe('next');
  });
});

/** 흐름 시험용 스토어. 각 호출을 손으로 끝낸다 */
function manualStore() {
  const pending: Record<'buy' | 'restore' | 'status', Array<{ resolve: (v: never) => void; reject: (e: unknown) => void }>> = {
    buy: [], restore: [], status: [],
  };
  const call = (kind: keyof typeof pending) => () => new Promise<never>((resolve, reject) => {
    pending[kind].push({ resolve, reject });
  });
  const store = { buy: vi.fn(call('buy')), restore: vi.fn(call('restore')), status: vi.fn(call('status')) };
  const answer = (kind: keyof typeof pending, value: unknown, index = 0) => {
    pending[kind][index]!.resolve(value as never);
  };
  const fail = (kind: keyof typeof pending, error: unknown, index = 0) => {
    pending[kind][index]!.reject(error);
  };
  return { store, answer, fail };
}

function flowWith(store: ReturnType<typeof manualStore>['store'] | null) {
  const records: boolean[] = [];
  const shows: Array<{ busy: boolean; notice?: string }> = [];
  const holds: boolean[] = [];
  const flow = createPurchaseFlow({
    load: async () => store,
    record: (v) => { records.push(v); },
    show: (s) => { shows.push(s); },
    hold: (v) => { holds.push(v); },
    wait: { buy: 60_000, resume: 10_000 },
  });
  return { flow, records, shows, holds, last: () => shows[shows.length - 1] };
}

const flush = () => vi.advanceTimersByTimeAsync(0);

describe('구매·복원·조회 흐름', () => {
  it('늦게 도착한 "안 샀다" 조회는 먼저 기록된 구매를 덮지 않는다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, records } = flowWith(m.store);
    void flow.check();
    await flush();
    flow.buy();
    await flush();
    m.answer('buy', 'owned' satisfies BuyResult);
    await flush();
    m.answer('status', 'none' satisfies PurchaseStatus);
    await flush();
    expect(records).toEqual([true]);
  });

  it('먼저 시작한 조회가 산 것으로 답하면 뒤 조회의 "안 샀다"가 덮지 않는다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, records } = flowWith(m.store);
    void flow.check();
    void flow.check();
    await flush();
    m.answer('status', 'owned', 0);
    m.answer('status', 'none', 1);
    await flush();
    expect(records).toEqual([true]);
  });

  it('구매 중에 시작된 조회는 승인 대기 안내를 지우지 않는다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, records, last } = flowWith(m.store);
    flow.buy();
    await flush();
    flow.resume();
    await flush();
    m.answer('buy', 'pending');
    await flush();
    m.answer('status', 'pending');
    await flush();
    expect(records).toEqual([false]);
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.pending });
  });

  it('진행 중에 다시 누르면 무시한다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow } = flowWith(m.store);
    flow.buy();
    flow.buy();
    flow.restore();
    await flush();
    expect(m.store.buy).toHaveBeenCalledOnce();
    expect(m.store.restore).not.toHaveBeenCalled();
  });

  it('구매가 60초 응답하지 않으면 버튼을 풀고 다시 조회한다. 늦은 안내는 버리고 늦은 구매는 기록한다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, records, shows, last } = flowWith(m.store);
    flow.buy();
    await flush();
    expect(last()).toEqual({ busy: true });
    await vi.advanceTimersByTimeAsync(59_999);
    expect(last()).toEqual({ busy: true });
    await vi.advanceTimersByTimeAsync(1);
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
    expect(m.store.status).toHaveBeenCalledOnce();
    const count = shows.length;
    m.answer('buy', 'owned');
    await flush();
    expect(records).toEqual([true]);
    expect(shows.length).toBe(count);
  });

  it('구매 중 늦게 온 실패 안내는 기다림이 끝난 뒤라면 보이지 않는다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, shows } = flowWith(m.store);
    flow.buy();
    await flush();
    await vi.advanceTimersByTimeAsync(60_000);
    const count = shows.length;
    m.fail('buy', new Error('late'));
    await flush();
    expect(shows.length).toBe(count);
  });

  it('구매 창에서 돌아오면 10초만 더 기다린 뒤 버튼을 풀고 다시 조회한다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, last } = flowWith(m.store);
    flow.buy();
    await flush();
    await vi.advanceTimersByTimeAsync(5_000);
    flow.resume();
    await flush();
    expect(m.store.status).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(last()).toEqual({ busy: true });
    await vi.advanceTimersByTimeAsync(1);
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
    expect(m.store.status).toHaveBeenCalledTimes(2);
    flow.buy();
    await flush();
    expect(last()).toEqual({ busy: true });
  });

  it('구매하지 않을 때 앱으로 돌아오면 조회만 한다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, shows } = flowWith(m.store);
    flow.resume();
    await flush();
    expect(m.store.status).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(shows).toEqual([]);
  });

  it('제때 끝난 구매는 기다림 타이머를 멈춘다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, shows } = flowWith(m.store);
    flow.buy();
    await flush();
    m.answer('buy', 'cancelled');
    await flush();
    expect(shows).toEqual([{ busy: true }, { busy: false, notice: undefined }]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(shows.length).toBe(2);
    expect(m.store.status).not.toHaveBeenCalled();
  });

  it('복원은 대기·없음·실패를 안내하고 취소는 조용히 닫는다', async () => {
    vi.useFakeTimers();
    const cases: Array<[unknown, string | undefined, boolean]> = [
      ['pending', FULL_VERSION_COPY.pending, false],
      ['none', FULL_VERSION_COPY.noPurchase, false],
      ['cancelled', undefined, false],
      ['owned', undefined, true],
    ];
    for (const [answer, notice, owned] of cases) {
      const m = manualStore();
      const { flow, records, last } = flowWith(m.store);
      flow.restore();
      await flush();
      m.answer('restore', answer);
      await flush();
      expect(last()).toEqual({ busy: false, notice });
      expect(records).toEqual(owned ? [true] : []);
    }
    const m = manualStore();
    const { flow, last } = flowWith(m.store);
    flow.restore();
    await flush();
    m.fail('restore', new Error('network'));
    await flush();
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
  });

  it('스토어를 불러오지 못하면 구매는 실패, 복원은 확인 실패를 안내한다', async () => {
    vi.useFakeTimers();
    const buying = flowWith(null);
    buying.flow.buy();
    await flush();
    expect(buying.last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.failed });
    const restoring = flowWith(null);
    restoring.flow.restore();
    await flush();
    expect(restoring.last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
  });

  it('처리 중에 구매를 다시 눌러도 결제 창을 또 열지 않는다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow } = flowWith(m.store);
    flow.buy();
    await flush();
    flow.buy();
    flow.restore();
    await flush();
    expect(m.store.buy).toHaveBeenCalledOnce();
    expect(m.store.restore).not.toHaveBeenCalled();
  });

  it('조회가 승인 대기라고 하면 대기를 알리고, 대기가 끝나면 거둔다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, holds, records } = flowWith(m.store);
    void flow.check();
    await flush();
    m.answer('status', 'pending');
    await flush();
    expect(holds).toEqual([true]);
    expect(records).toEqual([false]);
    void flow.check();
    await flush();
    m.answer('status', 'none', 1);
    await flush();
    expect(holds).toEqual([true, false]);
  });

  it('구매가 대기로 끝나면 조회가 모른다고 해도 대기를 기억한다(iOS)', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, holds, last } = flowWith(m.store);
    flow.buy();
    await flush();
    m.answer('buy', 'pending');
    await flush();
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.pending });
    expect(holds).toEqual([true]);
    void flow.check();
    await flush();
    m.answer('status', 'none');
    await flush();
    expect(holds).toEqual([true]);
    flow.buy();
    await flush();
    m.answer('buy', 'cancelled', 1);
    await flush();
    expect(holds).toEqual([true, false]);
  });

  it('기다림이 끝난 뒤 늦게 온 대기 응답도 기억하고, 산 뒤에는 거둔다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, holds, records, last } = flowWith(m.store);
    flow.buy();
    await flush();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
    const count = holds.length;
    m.answer('buy', 'pending');
    await flush();
    expect(holds.slice(count)).toEqual([true]);
    expect(last()).toEqual({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
    m.answer('status', 'owned');
    await flush();
    expect(records).toEqual([true]);
    expect(holds[holds.length - 1]).toBe(false);
  });

  it('조회 실패는 마지막 기록을 그대로 둔다', async () => {
    vi.useFakeTimers();
    const m = manualStore();
    const { flow, records } = flowWith(m.store);
    void flow.check();
    await flush();
    m.fail('status', new Error('offline'));
    await flush();
    expect(records).toEqual([]);
  });
});

describe('스토어 불러오기', () => {
  afterEach(() => {
    vi.doUnmock('./nativeShare.ts');
    vi.doUnmock('@capgo/native-purchases');
    vi.resetModules();
  });

  it('플러그인을 불러오지 못하면 기억하지 않고 다음에 다시 불러온다', async () => {
    vi.resetModules();
    vi.doMock('./nativeShare.ts', () => ({ isNativeApp: () => true }));
    let fails = true;
    vi.doMock('@capgo/native-purchases', () => {
      if (fails) throw new Error('not ready');
      return { NativePurchases: {}, PURCHASE_TYPE: { INAPP: 'inapp' } };
    });
    const { loadStore } = await import('./fullVersionStore.ts');
    expect(await loadStore()).toBeNull();
    await Promise.resolve();
    fails = false;
    vi.resetModules();
    const again = await loadStore();
    expect(again).not.toBeNull();
    expect(await loadStore()).toBe(again);
  });
});
