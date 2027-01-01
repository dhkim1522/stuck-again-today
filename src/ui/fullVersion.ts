// 전체 버전(한 번 결제)의 설정·문구·판단. 스토어 연결은 fullVersionStore.ts가 맡는다.
// 29세 판은 누구나 하고, 결제가 켜진 앱에서는 그다음 나이 아침부터 전체 버전이 있어야 이어 간다.
// 산 사실은 판 저장과 따로 기기에 둔다. 새로 시작한 판에도 그대로 적용된다.
import type { ChapterProgress } from '../engine/chapterProgress.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { preferenceKey } from '../edition.ts';
import { isNativeApp } from './nativeShare.ts';

/** 스토어에 등록하는 상품 ID(비소모성). 앱스토어·플레이 스토어 모두 이 이름으로 만든다 */
export const FULL_VERSION_PRODUCT = 'full_version';

/** 구매 창의 문구. 특정 나이나 은퇴 같은 지점은 넣지 않는다 */
export const FULL_VERSION_COPY = {
  title: '전체 버전',
  body: '내 주식 인생은 계속된다',
  note: '한 번 구매하면 게임 전체가 열려요',
  /** 웹 체험판: 여기서는 살 수 없고 앱에서 이어 간다 */
  webNote: '앱에서 게임 전체를 할 수 있어요',
  restore: '구매 복원',
  later: '나중에',
  loading: '불러오는 중',
  priceFailed: '가격을 불러오지 못했어요',
  retry: '다시 시도',
  pending: '결제 승인을 기다리고 있어요',
  noPurchase: '복원할 구매가 없어요',
  failed: '구매하지 못했어요. 잠시 뒤 다시 시도해 주세요',
  restoreFailed: '구매를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요',
  store: '앱 받기',
  /** 가격 버튼의 접근성 이름 앞부분 */
  buyLabel: '구매',
} as const;

export type BuyResult = 'owned' | 'cancelled' | 'pending' | 'failed';

/** 스토어에서 받은 구매 한 건(플러그인 Transaction에서 쓰는 것만) */
export type PurchaseRecord = {
  productIdentifier: string;
  revocationDate?: string | null;
  /** Android만: '1' 구매 완료, '2' 승인 대기(Play Billing PurchaseState). iOS는 없다 */
  purchaseState?: string;
};

/** 플러그인 오류를 결과로 나눈다. iOS는 문구, Android는 코드로 온다 */
export function classifyPurchaseError(error: unknown): Exclude<BuyResult, 'owned'> | 'already' {
  const e = (error ?? {}) as { code?: unknown; message?: unknown };
  const text = `${typeof e.code === 'string' ? e.code : ''} ${typeof e.message === 'string' ? e.message : String(error ?? '')}`.toLowerCase();
  if (/user_?cancel|cancelled|canceled/.test(text)) return 'cancelled';
  if (/pending/.test(text)) return 'pending';
  if (/already_?owned|already owned/.test(text)) return 'already';
  return 'failed';
}

/** 전체 버전 구매의 지금 상태. 승인 대기는 아직 열지 않지만 다시 사게 하지도 않는다 */
export type PurchaseStatus = 'owned' | 'pending' | 'none';

/** 구매 기록에서 상태를 고른다. 환불된 기록은 없는 것으로 보고, 완료가 하나라도 있으면 보유다 */
export function purchaseStatus(purchases: readonly PurchaseRecord[]): PurchaseStatus {
  const mine = purchases.filter((p) => p.productIdentifier === FULL_VERSION_PRODUCT && !p.revocationDate);
  if (mine.some((p) => p.purchaseState === undefined || p.purchaseState === '1')) return 'owned';
  if (mine.some((p) => p.purchaseState === '2')) return 'pending';
  return 'none';
}

/** 지금 유효한 전체 버전 구매가 있나. 환불됐거나 승인 대기면 없다 */
export function ownsFullVersion(purchases: readonly PurchaseRecord[]): boolean {
  return purchaseStatus(purchases) === 'owned';
}

/** 이 아침 다음으로 가려면 전체 버전이 있어야 하나 */
export function needsFullVersion(progress: Pick<ChapterProgress, 'phase' | 'age' | 'chapter'>): boolean {
  return progress.phase === 'arrival' && (progress.age > FIRST_CHAPTER.age || progress.chapter > 1);
}

/** 환불처럼 플레이 중에 잃은 경우에는 판을 끊지 않고, 다음에 이어 할 때 막는다 */
export function lifeNeedsFullVersion(age: number | undefined): boolean {
  return age !== undefined && age > FIRST_CHAPTER.age;
}

/** 조회에 성공하면 그 결과, 실패(오프라인 등)하면 마지막으로 확인한 결과를 쓴다 */
export function decideAccess(query: boolean | null, cached: boolean | null): boolean {
  if (query !== null) return query;
  return cached === true;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;
const ENTITLEMENT_KEY = preferenceKey('full-version');

function storage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** 기기에 남긴 마지막 확인 결과. 확인한 적이 없으면 null */
export function readEntitlement(store: StorageLike | null = storage()): boolean | null {
  try {
    const value = store?.getItem(ENTITLEMENT_KEY);
    return value === '1' ? true : value === '0' ? false : null;
  } catch {
    return null;
  }
}

export function writeEntitlement(owned: boolean, store: StorageLike | null = storage()): void {
  try {
    store?.setItem(ENTITLEMENT_KEY, owned ? '1' : '0');
  } catch {
    // 저장소를 못 쓰면 이번 실행에서만 기억한다
  }
}

function env(name: 'VITE_WEB_TRIAL' | 'VITE_APP_STORE_URL'): string | undefined {
  try {
    // Node(시험)에서는 import.meta.env가 없다
    return import.meta.env?.[name] as string | undefined;
  } catch {
    return undefined;
  }
}

/** 웹 체험판에서 앱 스토어로 보낼 주소. 없으면 버튼을 만들지 않는다 */
export function appStoreUrl(): string | null {
  const url = env('VITE_APP_STORE_URL')?.trim();
  return url && /^https:\/\//.test(url) ? url : null;
}

/**
 * store: 앱에서 스토어로 산다. web-trial: 웹 체험판(29세까지, 앱으로 안내). off: 잠그지 않는다.
 * fakeStore는 로컬 테스트판의 가짜 스토어가 켜졌을 때만 참이다.
 */
export type FullVersionMode = 'store' | 'web-trial' | 'off';
export function fullVersionMode(native = isNativeApp(), fakeStore = false,
  webTrial = env('VITE_WEB_TRIAL') === '1'): FullVersionMode {
  if (native || fakeStore) return 'store';
  return webTrial ? 'web-trial' : 'off';
}

/** 구매·복원 결과에 따라 열지, 어떤 안내를 보일지. 취소는 조용히 돌아간다 */
export type PurchaseOutcome = { owned: boolean; notice?: string };
export function buyOutcome(result: BuyResult): PurchaseOutcome {
  if (result === 'owned') return { owned: true };
  if (result === 'pending') return { owned: false, notice: FULL_VERSION_COPY.pending };
  if (result === 'failed') return { owned: false, notice: FULL_VERSION_COPY.failed };
  return { owned: false };
}
export type RestoreResult = PurchaseStatus | 'cancelled' | 'failed';
export function restoreOutcome(result: RestoreResult): PurchaseOutcome {
  if (result === 'owned') return { owned: true };
  if (result === 'pending') return { owned: false, notice: FULL_VERSION_COPY.pending };
  if (result === 'none') return { owned: false, notice: FULL_VERSION_COPY.noPurchase };
  if (result === 'failed') return { owned: false, notice: FULL_VERSION_COPY.restoreFailed };
  return { owned: false };
}

/** 구매 창이 기다리는 시간(ms). buy: 구매 결과, resume: 결제 화면에서 돌아온 뒤 */
export const PURCHASE_WAIT = { buy: 60_000, resume: 10_000 };

type FlowStore = {
  buy(): Promise<BuyResult>;
  restore(): Promise<PurchaseStatus | 'cancelled'>;
  status(): Promise<PurchaseStatus>;
};

export type PurchaseFlow = {
  /** 스토어에 지금 상태를 다시 묻는다 */
  check(): Promise<void>;
  /** 앱이 다시 보일 때. 구매를 기다리던 중이면 조금만 더 기다린다 */
  resume(): void;
  buy(): void;
  restore(): void;
  dispose(): void;
};

/**
 * 구매·복원·조회의 순서를 맡는다.
 * - 산 결과는 언제 도착해도 기록한다. 안 샀다는 결과는 그 뒤에 다른 조회·구매가 시작되지 않았을 때만 쓴다.
 * - 구매가 응답하지 않으면 기다림을 끝내 버튼을 풀고, 확인하지 못했다고 알린 뒤 다시 조회한다. 늦게 온 안내는 버린다.
 * - 승인 대기는 조회 결과와 구매·복원 응답을 따로 기억한다. iOS는 조회로 대기를 알 수 없어서,
 *   이번 실행에서 대기 응답을 받았으면 조회가 '없음'이어도 산 것으로 바뀌거나 다음 구매가 끝날 때까지 유지한다.
 */
export function createPurchaseFlow({ load, record, show, hold, wait = PURCHASE_WAIT }: {
  load: () => Promise<FlowStore | null>;
  record: (owned: boolean) => void;
  show: (state: { busy: boolean; notice?: string }) => void;
  /** 승인 대기 중인 구매가 있는지. 창을 열 때부터 안내하는 데 쓴다 */
  hold?: (pending: boolean) => void;
  wait?: typeof PURCHASE_WAIT;
}): PurchaseFlow {
  let generation = 0;
  let action = 0;
  let buying = false;
  let working = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queried = false;
  let answered = false;
  let held = false;

  const mark = (next: { queried?: boolean; answered?: boolean }) => {
    queried = next.queried ?? queried;
    answered = next.answered ?? answered;
    const pending = queried || answered;
    if (pending === held) return;
    held = pending;
    hold?.(pending);
  };

  const stopTimer = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const own = () => {
    generation += 1;
    mark({ queried: false, answered: false });
    record(true);
  };

  const check = async () => {
    const mine = ++generation;
    const store = await load();
    if (!store) return;
    try {
      const status = await store.status();
      if (status === 'owned') own();
      else if (mine === generation) {
        mark({ queried: status === 'pending' });
        record(false);
      }
    } catch {
      // 오프라인이면 마지막 결과를 그대로 쓴다
    }
  };

  const giveUp = () => {
    stopTimer();
    action += 1;
    working = false;
    buying = false;
    show({ busy: false, notice: FULL_VERSION_COPY.restoreFailed });
    void check();
  };
  const arm = (ms: number) => {
    stopTimer();
    timer = setTimeout(giveUp, ms);
  };

  const run = (isBuy: boolean, task: (store: FlowStore | null) => Promise<PurchaseOutcome>) => {
    if (working) return;
    working = true;
    buying = isBuy;
    const mine = ++action;
    generation += 1;
    show({ busy: true });
    if (isBuy) arm(wait.buy);
    void load().then(task).then((outcome) => {
      if (outcome.owned) own();
      const pending = outcome.notice === FULL_VERSION_COPY.pending;
      if (pending) mark({ answered: true });
      if (mine !== action) return;
      if (isBuy && !pending) mark({ answered: false });
      stopTimer();
      working = false;
      buying = false;
      show({ busy: false, notice: outcome.notice });
    });
  };

  return {
    check,
    resume() {
      if (buying) arm(wait.resume);
      void check();
    },
    buy: () => run(true, async (store) => buyOutcome(store ? await store.buy().catch(() => 'failed' as const) : 'failed')),
    restore: () => run(false, async (store) => {
      try {
        if (!store) throw new Error('no store');
        return restoreOutcome(await store.restore());
      } catch {
        return restoreOutcome('failed');
      }
    }),
    dispose: stopTimer,
  };
}
