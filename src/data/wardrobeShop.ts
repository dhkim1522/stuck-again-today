export const WARDROBE_SHOP_OPENS_AT = 35;

/** 봄 3~5월, 여름 6~8월, 가을 9~11월, 겨울 12~2월 */
export type WardrobeSeason = 'spring' | 'summer' | 'autumn' | 'winter';

/**
 * 윗옷을 입을 만한 계절. 이야기 2 「사흘」의 옷 길이 첫날의 달로 내놓을 옷을 고를 때 읽는다(대본 2편 5절).
 * 여름에는 긴소매·니트·겉옷이 모두 빠진다. 겨울에는 코트 안에 입는 옷과 두꺼운 코트만 남기고 얇은 겉옷은 뺀다.
 */
const INNER = ['spring', 'autumn', 'winter'] as const;
const LIGHT_OUTER = ['spring', 'autumn'] as const;

export const WARDROBE_SHOP_ITEMS = [
  { id: 'sage-sweatshirt', slot: 'outfit', label: '세이지 맨투맨', price: 25_000, age: 35, seasons: INNER },
  { id: 'burgundy-coach', slot: 'outfit', label: '버건디 코치 재킷', price: 69_000, age: 35, seasons: LIGHT_OUTER },
  { id: 'beige-cap', slot: 'accessory', label: '베이지 볼캡', price: 18_000, age: 35 },
  { id: 'khaki-wide-pants', slot: 'bottom', label: '카키 와이드 팬츠', price: 29_000, age: 45 },
  { id: 'camel-trench', slot: 'outfit', label: '카멜 트렌치코트', price: 89_000, age: 45, seasons: LIGHT_OUTER },
  { id: 'charcoal-knit-vest', slot: 'outfit', label: '차콜 니트 조끼', price: 19_000, age: 45, seasons: INNER },
  { id: 'cream-striped-knit', slot: 'outfit', label: '크림색 줄무늬 니트', price: 35_000, age: 55, seasons: INNER },
  { id: 'teal-short-coat', slot: 'outfit', label: '청록색 숏코트', price: 99_000, age: 55, seasons: ['autumn', 'winter'] },
  { id: 'brick-bucket-hat', slot: 'accessory', label: '벽돌색 버킷햇', price: 22_000, age: 55 },
  { id: 'blue-gray-joggers', slot: 'bottom', label: '푸른 회색 조거 팬츠', price: 32_000, age: 67 },
  { id: 'olive-windbreaker', slot: 'outfit', label: '올리브 바람막이', price: 79_000, age: 67, seasons: LIGHT_OUTER },
  { id: 'yellow-check-scarf', slot: 'accessory', label: '노란 체크 머플러', price: 24_000, age: 67 },
] as const;

export type WardrobeShopItem = typeof WARDROBE_SHOP_ITEMS[number];
export type WardrobeShopItemId = WardrobeShopItem['id'];

export function wardrobeShopItem(id: unknown) {
  return WARDROBE_SHOP_ITEMS.find(item => item.id === id);
}

export function wardrobeSeason(month: number): WardrobeSeason {
  return month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' : month >= 9 && month <= 11 ? 'autumn' : 'winter';
}

export function wardrobeShopItems(age: number) {
  return WARDROBE_SHOP_ITEMS.filter(item => item.age <= age);
}

export type WardrobeOutfitItem = Extract<WardrobeShopItem, { slot: 'outfit' }>;

export function wardrobeOutfitItem(id: unknown): WardrobeOutfitItem | undefined {
  const item = wardrobeShopItem(id);
  return item?.slot === 'outfit' ? item : undefined;
}

/** 중고로 내놓을 때의 값. 산 값의 절반을 천 원 단위로 내린다. */
export function wardrobeResaleValue(item: Pick<WardrobeShopItem, 'price'>): number {
  return Math.floor(item.price / 2 / 1000) * 1000;
}
