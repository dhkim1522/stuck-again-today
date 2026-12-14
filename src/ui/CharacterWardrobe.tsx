import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { wardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { Icon } from './art.tsx';
import { usePanelSound } from './panelSound.ts';
import { ActionButton, TabBar, TabButton } from './UiChrome.tsx';
import { WardrobeItemImage } from './WardrobeItemImage.tsx';
import { WARDROBE_SLOTS, WARDROBE_SLOT_LABELS, wardrobeItemLabel, wardrobeItems } from './wardrobeOptions.ts';
import './character-wardrobe.css';
import './wardrobe-options.css';

function WardrobeCardArt({ id }: { id: Wardrobe[keyof Wardrobe] }) {
  if (id === 'black' || id === 'brown') {
    return <span className="character-wardrobe-swatch" data-color={id} aria-hidden="true" />;
  }
  if (id === 'none') return <span className="character-wardrobe-none" aria-hidden="true">—</span>;
  return <WardrobeItemImage id={id} />;
}

type WardrobeAction = { kind: 'start' } | {
  kind: 'close';
  ref: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
};

type CardDrag = { pointerId: number; origin: number; scrollTop: number; scale: number; moved: boolean };

export function CharacterWardrobe({ wardrobe, owned = [], portrait, initialItemId, heading, onChange, action, disabled, feedback }: {
  wardrobe: Wardrobe;
  owned?: readonly WardrobeShopItemId[];
  portrait: ReactNode;
  initialItemId?: WardrobeShopItemId;
  heading?: { id: string; ref: RefObject<HTMLHeadingElement | null> };
  onChange: (wardrobe: Wardrobe, slot: keyof Wardrobe) => void;
  action: WardrobeAction;
  disabled?: boolean;
  feedback?: ReactNode;
}) {
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const drag = useRef<CardDrag | null>(null);
  const ignorePointerClick = useRef(false);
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
    // Only scroll the cards. The portrait and close button stay in place.
    container.scrollTop = card ? Math.max(0, card.offsetTop + card.offsetHeight - container.clientHeight) : 0;
    if (target.focus) (card ?? container).focus({ preventScroll: true });
  }, [target, hasTarget]);

  const chooseSlot = (part: keyof Wardrobe) => {
    if (part !== slot) cue('lifeTab');
    setTarget({ slot: part, itemId: wardrobe[part], focus: false });
  };

  const moveTab = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = WARDROBE_SLOTS.indexOf(slot);
    const count = WARDROBE_SLOTS.length;
    const next = event.key === 'ArrowRight' ? (index + 1) % count :
      event.key === 'ArrowLeft' ? (index + count - 1) % count :
      event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : undefined;
    if (disabled || next === undefined) return;
    event.preventDefault();
    chooseSlot(WARDROBE_SLOTS[next]!);
    event.currentTarget.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = null;
    ignorePointerClick.current = false;
    const container = event.currentTarget;
    if (event.pointerType !== 'mouse' || event.button !== 0 || container.scrollHeight <= container.clientHeight) return;
    drag.current = {
      pointerId: event.pointerId,
      origin: event.clientY,
      scrollTop: container.scrollTop,
      scale: container.offsetHeight / container.getBoundingClientRect().height,
      moved: false,
    };
  };

  const dragCards = (event: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId || event.buttons !== 1) return;
    const delta = event.clientY - active.origin;
    if (!active.moved) {
      if (Math.abs(delta) < 5) return;
      active.moved = true;
      ignorePointerClick.current = true;
    }
    const container = event.currentTarget;
    if (!container.hasPointerCapture(event.pointerId)) container.setPointerCapture(event.pointerId);
    container.scrollTop = active.scrollTop - delta * active.scale;
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  };

  const start = action.kind === 'start';

  return (
    <div className="character-wardrobe">
      <h1 className="t11b character-wardrobe-title" id={heading?.id} ref={heading?.ref} tabIndex={heading && -1}>내 모습</h1>
      <div className="character-wardrobe-preview">{portrait}</div>
      <TabBar className="character-wardrobe-tabs" density="compact" aria-label="외형 부위" onKeyDown={moveTab}>
        {WARDROBE_SLOTS.map(part => (
          <TabButton key={part} id={`${listId}-${part}`} data-wardrobe-slot={part} selected={part === slot}
            aria-controls={listId} tabIndex={part === slot ? 0 : -1} disabled={disabled} onClick={() => chooseSlot(part)}>
            {WARDROBE_SLOT_LABELS[part]}
          </TabButton>
        ))}
      </TabBar>
      <div className="character-wardrobe-items" id={listId} ref={list} tabIndex={-1} role="tabpanel"
        aria-labelledby={`${listId}-${slot}`} onDragStart={event => event.preventDefault()}
        onPointerDown={startDrag} onPointerMove={dragCards} onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={event => {
          if (!ignorePointerClick.current || event.detail === 0) return;
          ignorePointerClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}>
        {items.map(id => {
          const selected = wardrobe[slot] === id;
          return (
            <ActionButton key={id} variant="bare" className="character-wardrobe-item" data-wardrobe-item={id}
              disabled={disabled} aria-pressed={selected} onClick={() => onChange({ ...wardrobe, [slot]: id }, slot)}>
              <span className="character-wardrobe-art"><WardrobeCardArt id={id} /></span>
              <span className="character-wardrobe-item-name">{wardrobeItemLabel(id)}</span>
              {selected && <span className="character-wardrobe-check" aria-hidden="true"><Icon name="check" size={15} /></span>}
            </ActionButton>
          );
        })}
      </div>
      <footer className="character-wardrobe-footer">
        {feedback}
        <ActionButton type={start ? 'submit' : 'button'} variant={start ? 'start' : 'primary'} disabled={disabled}
          aria-busy={disabled || undefined}
          className={start ? 'character-wardrobe-action character-setup-start' : 'character-wardrobe-action'}
          ref={start ? undefined : action.ref} onClick={start ? undefined : action.onClose}>
          {start ? '시작하기' : '닫기'}
        </ActionButton>
      </footer>
    </div>
  );
}
