// 전체 버전(한 번 결제)을 샀는지 기억하고, 구매 창이 쓰는 가격·안내·처리 중 상태를 맡는다.
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createPurchaseFlow, decideAccess, fullVersionMode, readEntitlement, writeEntitlement,
  type FullVersionMode,
} from './fullVersion.ts';
import { fakePurchaseWait, fakeStoreRequested, type FullVersionStore } from './fullVersionStore.ts';
import { isNativeApp } from './nativeShare.ts';

export type FullVersion = {
  mode: FullVersionMode;
  /** 이 기기에서 게임 전체를 할 수 있나. 조회에 실패하면 마지막 결과를 쓴다 */
  owned: boolean;
  price: string | null;
  priceFailed: boolean;
  notice: string | undefined;
  busy: boolean;
  /** 승인을 기다리는 구매가 있다. 창을 닫았다 열어도 남는다 */
  pending: boolean;
  buy: () => void;
  restore: () => void;
  retry: () => void;
  /** 창을 닫을 때 남은 안내를 지운다 */
  reset: () => void;
};

/** loadStore는 모듈에 있는 고정 함수를 넘긴다. 렌더마다 새로 만들면 구매 흐름이 다시 시작된다 */
export function useFullVersion(open: boolean, loadStore: () => Promise<FullVersionStore | null>): FullVersion {
  const mode = useMemo(() => fullVersionMode(isNativeApp(), fakeStoreRequested()), []);
  const [owned, setOwned] = useState(() => mode === 'store' ? decideAccess(null, readEntitlement()) : mode === 'off');
  const [price, setPrice] = useState<string | null>(null);
  const [priceFailed, setPriceFailed] = useState(false);
  const [priceAttempt, setPriceAttempt] = useState(0);
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);

  const flow = useMemo(() => createPurchaseFlow({
    load: loadStore,
    record(value) {
      writeEntitlement(value);
      setOwned(value);
    },
    show(state) {
      setBusy(state.busy);
      setNotice(state.notice);
    },
    hold: setPending,
    wait: fakePurchaseWait(),
  }), [loadStore]);

  // 앱 시작, 앱 복귀, 거래 변경(승인 대기 끝, 환불) 때 스토어에 다시 묻는다
  useEffect(() => {
    if (mode !== 'store') return;
    let alive = true;
    let stop = () => {};
    void loadStore().then((store) => {
      if (alive && store) stop = store.onUpdate(() => void flow.check());
    });
    void flow.check();
    const visible = () => {
      if (document.visibilityState === 'visible') flow.resume();
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      alive = false;
      stop();
      document.removeEventListener('visibilitychange', visible);
      flow.dispose();
    };
  }, [mode, flow, loadStore]);

  useEffect(() => {
    if (!open || mode !== 'store' || price) return;
    let alive = true;
    setPriceFailed(false);
    void (async () => {
      const store = await loadStore();
      try {
        if (!store) throw new Error('no store');
        const value = await store.price();
        if (alive) setPrice(value);
      } catch {
        if (alive) setPriceFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, mode, price, priceAttempt, loadStore]);

  const buy = useCallback(() => flow.buy(), [flow]);
  const restore = useCallback(() => flow.restore(), [flow]);
  const retry = useCallback(() => setPriceAttempt((value) => value + 1), []);
  const reset = useCallback(() => setNotice(undefined), []);

  return { mode, owned, price, priceFailed, notice, busy, pending, buy, restore, retry, reset };
}
