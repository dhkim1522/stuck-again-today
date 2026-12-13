import { wardrobeShopItem, type WardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { compareTime, type GameTime } from './clock.ts';
import { addFlow, type Account, type GameWorld } from './account/state.ts';
import { sync } from './account/sync.ts';

export type WardrobePurchase =
  | { ok: true; item: WardrobeShopItem; at: GameTime }
  | { ok: false; reason: 'unknownItem' | 'locked' | 'alreadyOwned' | 'insufficientCash' | 'unavailable' };

export function purchaseWardrobeItem(account: Account, world: GameWorld, at: GameTime, age: number,
  owned: readonly WardrobeShopItemId[], id: unknown): WardrobePurchase {
  const item = wardrobeShopItem(id);
  if (!item) return { ok: false, reason: 'unknownItem' };
  if (!(age >= item.age)) return { ok: false, reason: 'locked' };
  if (owned.includes(item.id)) return { ok: false, reason: 'alreadyOwned' };
  if (compareTime(at, account.at) < 0) return { ok: false, reason: 'unavailable' };
  sync(account, world, at);
  if (account.cash < item.price) return { ok: false, reason: 'insufficientCash' };
  addFlow(account, { ...at, kind: 'wardrobePurchase', amount: -item.price, wardrobeItem: item.id, note: item.label });
  return { ok: true, item, at };
}
