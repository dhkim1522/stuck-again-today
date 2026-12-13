export const WARDROBE_SHOP_OPENS_AT = 35;

export const WARDROBE_SHOP_ITEMS = [
  { id: 'sage-sweatshirt', slot: 'outfit', label: '세이지 맨투맨', price: 25_000, age: 35 },
  { id: 'burgundy-coach', slot: 'outfit', label: '버건디 코치 재킷', price: 69_000, age: 35 },
  { id: 'beige-cap', slot: 'accessory', label: '베이지 볼캡', price: 18_000, age: 35 },
  { id: 'khaki-wide-pants', slot: 'bottom', label: '카키 와이드 팬츠', price: 29_000, age: 45 },
  { id: 'camel-trench', slot: 'outfit', label: '카멜 트렌치코트', price: 89_000, age: 45 },
  { id: 'charcoal-knit-vest', slot: 'outfit', label: '차콜 니트 조끼', price: 19_000, age: 45 },
  { id: 'cream-striped-knit', slot: 'outfit', label: '크림색 줄무늬 니트', price: 35_000, age: 55 },
  { id: 'teal-short-coat', slot: 'outfit', label: '청록색 숏코트', price: 99_000, age: 55 },
  { id: 'brick-bucket-hat', slot: 'accessory', label: '벽돌색 버킷햇', price: 22_000, age: 55 },
  { id: 'blue-gray-joggers', slot: 'bottom', label: '푸른 회색 조거 팬츠', price: 32_000, age: 67 },
  { id: 'olive-windbreaker', slot: 'outfit', label: '올리브 바람막이', price: 79_000, age: 67 },
  { id: 'yellow-check-scarf', slot: 'accessory', label: '노란 체크 머플러', price: 24_000, age: 67 },
] as const;

export type WardrobeShopItem = typeof WARDROBE_SHOP_ITEMS[number];
export type WardrobeShopItemId = WardrobeShopItem['id'];

export function wardrobeShopItem(id: unknown) {
  return WARDROBE_SHOP_ITEMS.find(item => item.id === id);
}

export function wardrobeShopItems(age: number) {
  return WARDROBE_SHOP_ITEMS.filter(item => item.age <= age);
}
