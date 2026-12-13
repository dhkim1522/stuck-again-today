const itemImages = import.meta.glob<string>('../assets/wardrobe/items/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function WardrobeItemImage({ id }: { id: string }) {
  return <img className="wardrobe-item-image" src={itemImages[`../assets/wardrobe/items/${id}.webp`]} alt="" decoding="async" />;
}
