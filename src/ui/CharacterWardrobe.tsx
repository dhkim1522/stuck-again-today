import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { wardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { Icon } from './art.tsx';
import { usePanelSound } from './panelSound.ts';
import { ActionButton } from './UiChrome.tsx';
import { WardrobeItemImage } from './WardrobeItemImage.tsx';
import { WARDROBE_SLOTS, WARDROBE_SLOT_LABELS, wardrobeItemLabel, wardrobeItems } from './WardrobeOptions.tsx';
import './character-wardrobe.css';

function WardrobeCardArt({ id }: { id: Wardrobe[keyof Wardrobe] }) {
  if (id === 'black' || id === 'brown') {
    return <span className="character-wardrobe-swatch" data-color={id} aria-hidden="true" />;
  }
  if (id === 'none') return <span className="character-wardrobe-none" aria-hidden="true">—</span>;
  return <WardrobeItemImage id={id} />;
}

export function CharacterWardrobe({ wardrobe, owned = [], portrait, initialItemId, onChange, onClose }: {
  wardrobe: Wardrobe;
  owned?: readonly WardrobeShopItemId[];
  portrait: ReactNode;
  initialItemId?: WardrobeShopItemId;
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  onClose: () => void;
}) {
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const { cue } = usePanelSound();
  const [target, setTarget] = useState<{ slot: keyof Wardrobe; itemId: Wardrobe[keyof Wardrobe]; focus: boolean }>(() => {
    const item = wardrobeShopItem(initialItemId);
    return { slot: item?.slot ?? 'outfit', itemId: item?.id ?? wardrobe.outfit, focus: Boolean(item) };
  });
  const { slot } = target;
  const items = wardrobeItems(owned)[slot];
  const hasTarget = items.some(item => item === target.itemId);

  useLayoutEffect(() => {
    const container = list.current;
    if (!container) return;
    const card = hasTarget ? container.querySelector<HTMLButtonElement>(`[data-wardrobe-item="${target.itemId}"]`) : null;
    const overflow = card ? card.offsetTop + card.offsetHeight - container.clientHeight : 0;
    // Only scroll the cards. The portrait and close button stay in place.
    container.scrollTop = overflow > 0 ? overflow + 1 : 0;
    if (target.focus) (card ?? container).focus({ preventScroll: true });
  }, [target, hasTarget]);

  return (
    <div className="character-wardrobe">
      <div className="character-wardrobe-summary">
        <div className="character-wardrobe-preview">{portrait}</div>
        <div className="character-wardrobe-slots">
          {WARDROBE_SLOTS.map(part => (
            <ActionButton key={part} variant="bare" className="character-wardrobe-slot" data-wardrobe-slot={part}
              aria-pressed={part === slot} aria-controls={listId}
              onClick={() => {
                if (part !== slot) cue('lifeTab');
                setTarget({ slot: part, itemId: wardrobe[part], focus: false });
              }}>
              <span className="character-wardrobe-slot-name">{WARDROBE_SLOT_LABELS[part]}</span>
              <span className="character-wardrobe-equipped">{wardrobeItemLabel(wardrobe[part])}</span>
              <Icon name="chevron-down" size={12} />
            </ActionButton>
          ))}
        </div>
      </div>
      <section className="character-wardrobe-content">
        <div className="character-wardrobe-list-heading">
          <h2 id={`${listId}-heading`}>{WARDROBE_SLOT_LABELS[slot]} 고르기</h2>
          <span>선택하면 바로 입어요</span>
        </div>
        <div className="character-wardrobe-items" id={listId} ref={list} tabIndex={-1}
          role="group" aria-labelledby={`${listId}-heading`}>
          {items.map(id => {
            const selected = wardrobe[slot] === id;
            return (
              <ActionButton key={id} variant="bare" className="character-wardrobe-item" data-wardrobe-item={id}
                aria-pressed={selected} onClick={() => onChange({ ...wardrobe, [slot]: id }, slot)}>
                <span className="character-wardrobe-art"><WardrobeCardArt id={id} /></span>
                <span className="character-wardrobe-item-name">{wardrobeItemLabel(id)}</span>
                {selected && <span className="character-wardrobe-check"><Icon name="check" size={15} /></span>}
              </ActionButton>
            );
          })}
        </div>
      </section>
      <footer className="character-wardrobe-footer">
        <ActionButton onClick={onClose}>닫기</ActionButton>
      </footer>
    </div>
  );
}
