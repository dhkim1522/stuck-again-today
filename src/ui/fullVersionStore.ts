// 스토어 연결. 앱(iOS StoreKit 2·Android Play Billing)에서만 결제 플러그인을 동적으로 불러온다.
// 웹 번들의 첫 로드에는 플러그인이 들어가지 않고, 로컬 테스트판의 가짜 스토어는 그 빌드에만 들어간다.
import { chapterTestMode } from '../edition.ts';
import { isNativeApp } from './nativeShare.ts';
import {
  classifyPurchaseError, FULL_VERSION_PRODUCT, ownsFullVersion, PURCHASE_WAIT, purchaseStatus,
  type BuyResult, type PurchaseRecord, type PurchaseStatus,
} from './fullVersion.ts';

export interface FullVersionStore {
  /** 스토어가 정한 표시 가격(예: ₩2,900). 못 받으면 throw */
  price(): Promise<string>;
  /** 이미 샀거나 승인 대기면 결제 창 없이 그 결과를 돌려준다. 진행 중인 구매가 있으면 그 결과를 같이 기다린다 */
  buy(): Promise<BuyResult>;
  /** 복원 뒤 구매 상태. 사용자가 취소하면 'cancelled', 그 밖의 실패는 throw */
  restore(): Promise<PurchaseStatus | 'cancelled'>;
  /** 지금 구매 상태. 조회 실패는 throw */
  status(): Promise<PurchaseStatus>;
  /** 승인 대기였던 결제가 끝나는 등 거래가 바뀌면 부른다. 돌려준 함수로 끊는다 */
  onUpdate(listener: () => void): () => void;
}

type Plugin = typeof import('@capgo/native-purchases');

/** 스토어 호출의 시간 한도(ms). query: 가격·구매 조회, restore: 복원(로그인 창 포함), queue: 앞 호출을 기다리는 최대 시간 */
export const STORE_LIMITS = { query: 15_000, restore: 90_000, queue: 20_000 };
export type StoreLimits = typeof STORE_LIMITS;

/** 한도 안에 끝나지 않으면 실패로 본다 */
export function timed<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('store timeout')), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

/**
 * 스토어 호출을 하나씩 한다. 앞 호출이 끝나거나 한도가 지나면 다음 호출을 시작해서,
 * 응답 없는 호출 하나가 뒤의 호출을 영원히 막지 않게 한다.
 */
export function createSerial(waitLimit: number) {
  let tail: Promise<void> = Promise.resolve();
  return function serial<T>(task: () => Promise<T>): Promise<T> {
    const result = tail.then(task);
    tail = tail.then(() => new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, waitLimit);
      void result.then(() => {}, () => {}).then(() => {
        clearTimeout(timer);
        resolve();
      });
    }));
    return result;
  };
}

/** 플러그인을 얇게 감싼다. 시험에서는 가짜 플러그인을 넘긴다 */
export function wrapPlugin({ NativePurchases, PURCHASE_TYPE }: Plugin, limits: StoreLimits = STORE_LIMITS): FullVersionStore {
  const productType = PURCHASE_TYPE.INAPP;
  const serial = createSerial(limits.queue);
  const query = async () => {
    const { purchases } = await timed(NativePurchases.getPurchases({ productType, onlyCurrentEntitlements: true }), limits.query);
    return purchaseStatus(purchases as PurchaseRecord[]);
  };
  const purchase = async (): Promise<BuyResult> => {
    try {
      const status = await query();
      if (status !== 'none') return status;
    } catch {
      // 조회가 안 되면 스토어의 결제 창에 맡긴다. 이미 샀으면 스토어가 알려 준다
    }
    try {
      const bought = await NativePurchases.purchaseProduct({ productIdentifier: FULL_VERSION_PRODUCT, productType, quantity: 1 });
      if (bought.purchaseState === '2') return 'pending';
      return ownsFullVersion([bought as PurchaseRecord]) ? 'owned' : 'failed';
    } catch (error) {
      const kind = classifyPurchaseError(error);
      if (kind !== 'already') return kind;
      try {
        const status = await query();
        return status === 'none' ? 'failed' : status;
      } catch {
        return 'failed';
      }
    }
  };
  // 응답 없는 구매 뒤에 다시 눌러도 결제 창을 또 열지 않고 같은 구매를 기다린다
  let buying: Promise<BuyResult> | null = null;
  return {
    price: () => serial(async () => {
      const { products } = await timed(NativePurchases.getProducts({ productIdentifiers: [FULL_VERSION_PRODUCT], productType }), limits.query);
      const price = products.find((p) => p.identifier === FULL_VERSION_PRODUCT)?.priceString;
      if (!price) throw new Error('product not found');
      return price;
    }),
    buy() {
      buying ??= serial(purchase).finally(() => {
        buying = null;
      });
      return buying;
    },
    restore: () => serial(async () => {
      try {
        await timed(NativePurchases.restorePurchases(), limits.restore);
      } catch (error) {
        if (classifyPurchaseError(error) === 'cancelled') return 'cancelled';
        throw error;
      }
      return query();
    }),
    status: () => serial(query),
    onUpdate(listener) {
      let removed = false;
      let remove: (() => void) | null = null;
      void NativePurchases.addListener('transactionUpdated', () => listener())
        .then((handle) => {
          if (removed) void handle.remove();
          else remove = () => void handle.remove();
        })
        .catch(() => {});
      return () => {
        removed = true;
        remove?.();
      };
    },
  };
}

let loading: Promise<FullVersionStore | null> | null = null;

/** 이 실행에서 쓸 스토어. 앱이 아니면 null. 못 불러왔으면 기억하지 않아 다음에 다시 불러온다 */
export function loadStore(): Promise<FullVersionStore | null> {
  const current = loading ??= (async () => {
    if (import.meta.env?.MODE === 'chapters-local' && chapterTestMode && fakeStoreRequested()) {
      const { createFakeStore } = await import('./fullVersionFakeStore.ts');
      return createFakeStore(new URLSearchParams(globalThis.location.search));
    }
    if (!isNativeApp()) return null;
    try {
      return wrapPlugin(await import('@capgo/native-purchases'));
    } catch {
      return null;
    }
  })();
  void current.then((store) => {
    if (!store && loading === current) loading = null;
  }, () => {
    if (loading === current) loading = null;
  });
  return current;
}

/** 로컬 테스트판에서 ?store=fake로 가짜 스토어를 켰나 */
export function fakeStoreRequested(): boolean {
  if (import.meta.env?.MODE !== 'chapters-local' || !chapterTestMode) return false;
  try {
    return new URLSearchParams(globalThis.location.search).get('store') === 'fake';
  } catch {
    return false;
  }
}

/** 가짜 스토어의 ?wait=<ms>로 구매 기다림을 줄인다. 시간 초과 안내를 재생 검사에서 보려고 둔다 */
export function fakePurchaseWait(): typeof PURCHASE_WAIT | undefined {
  if (!fakeStoreRequested()) return undefined;
  const ms = Number(new URLSearchParams(globalThis.location.search).get('wait'));
  return Number.isFinite(ms) && ms > 0 ? { ...PURCHASE_WAIT, buy: ms } : undefined;
}
