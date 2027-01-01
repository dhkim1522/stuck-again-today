// 로컬 테스트판 전용 가짜 스토어. fullVersionStore.ts가 'chapters-local' 빌드의 /test/?store=fake에서만 불러온다.
// 주소로 결과를 고른다: price=ok|fail|slow, buy=ok|slow|cancel|fail|pending|ask|hang, restore=ok|none|cancel|fail,
// owned=0|1|pending(1이면 이미 산 것, pending이면 승인 대기로 연다), wait=<ms>(구매 기다림 한도, fullVersionStore.ts).
// buy=slow는 2.5초 뒤 산 것으로, ask는 iOS처럼 대기 응답만 주고 조회에는 드러나지 않는다.
import type { PurchaseStatus } from './fullVersion.ts';
import type { FullVersionStore } from './fullVersionStore.ts';

export function createFakeStore(query: URLSearchParams, wait = 400): FullVersionStore {
  const start = query.get('owned');
  let status: PurchaseStatus = start === '1' ? 'owned' : start === 'pending' ? 'pending' : 'none';
  const listeners = new Set<() => void>();
  const delay = (ms = wait) => new Promise((resolve) => setTimeout(resolve, ms));
  return {
    async price() {
      const mode = query.get('price') ?? 'ok';
      if (mode === 'slow') await new Promise(() => {});
      await delay();
      if (mode === 'fail') throw new Error('fake price failed');
      return '₩2,900';
    },
    async buy() {
      await delay();
      if (status !== 'none') return status;
      const mode = query.get('buy') ?? 'ok';
      if (mode === 'hang') return new Promise(() => {});
      if (mode === 'slow') await delay(2_500);
      if (mode === 'ask') return 'pending';
      if (mode === 'cancel') return 'cancelled';
      if (mode === 'fail') return 'failed';
      if (mode === 'pending') {
        status = 'pending';
        return 'pending';
      }
      status = 'owned';
      return 'owned';
    },
    async restore() {
      await delay();
      const mode = query.get('restore');
      if (mode === 'cancel') return 'cancelled';
      if (mode === 'fail') throw new Error('fake restore failed');
      if (mode === 'ok') status = 'owned';
      return status;
    },
    async status() {
      return status;
    },
    onUpdate(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
