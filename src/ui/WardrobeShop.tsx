import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { wardrobeShopItems, type WardrobeShopItem } from '../data/wardrobeShop.ts';
import { useBackStep } from './backstep.ts';
import { won } from './format.ts';
import type { Game } from './game.ts';
import { useCloser } from './motion.ts';
import { ActionButton, ActionRow, IconButton, PanelHeader } from './UiChrome.tsx';
import './wardrobe-shop.css';

const SLOT_LABELS = { outfit: '상의', bottom: '하의', accessory: '액세서리' };

export function WardrobeShop({ age, game, closer, onClose }: {
  age: number;
  game: Game;
  closer: RefObject<(() => void) | null>;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<WardrobeShopItem | null>(null);
  const [pendingBalance, setPendingBalance] = useState<number | null>(null);
  const [error, setError] = useState('');
  const purchasing = useRef(false);
  const returnItem = useRef<WardrobeShopItem['id'] | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const catalog = useRef<HTMLDivElement>(null);
  const buyButton = useRef<HTMLButtonElement>(null);
  const items = wardrobeShopItems(age);
  const ages = [...new Set(items.map(item => item.age))];
  const owned = game.ownedWardrobe ?? [];
  const balance = selected ? pendingBalance ?? game.account.cash - selected.price : game.account.cash;
  const canBuy = selected && balance >= 0 && !owned.includes(selected.id);

  useLayoutEffect(() => {
    if (selected) {
      title.current?.focus({ preventScroll: true });
    } else if (returnItem.current) {
      const row = catalog.current?.querySelector<HTMLElement>(`[data-item="${returnItem.current}"]`);
      returnItem.current = null;
      row?.focus();
    } else {
      closeButton.current?.focus({ preventScroll: true });
    }
  }, [selected]);

  useLayoutEffect(() => {
    if (pendingBalance !== null) title.current?.focus({ preventScroll: true });
    else if (error) (buyButton.current?.disabled ? closeButton : buyButton).current?.focus({ preventScroll: true });
  }, [pendingBalance, error]);

  const dismiss = () => {
    if (purchasing.current) return false;
    if (selected) {
      setSelected(null);
      setError('');
    } else {
      onClose();
    }
  };
  useCloser(closer, dismiss);
  useBackStep(true, 4, onClose, true);
  useBackStep(selected !== null, 5, dismiss, true);

  const buy = async () => {
    if (!selected || !canBuy || purchasing.current) return;
    purchasing.current = true;
    setPendingBalance(balance);
    setError('');
    try {
      const result = await game.commands?.buyWardrobeItem(selected.id);
      if (result?.ok || result?.reason === 'alreadyOwned') {
        setSelected(null);
      } else {
        setError(result?.reason === 'insufficientCash' ? '보유 현금이 부족해요.' : '구매를 완료할 수 없어요. 다시 시도해 주세요.');
      }
    } catch {
      setError('구매를 완료할 수 없어요. 다시 시도해 주세요.');
    } finally {
      purchasing.current = false;
      setPendingBalance(null);
    }
  };

  return (
    <>
      <PanelHeader title={selected ? '구매 확인' : '옷장 상점'} actions={
        <IconButton icon="x" label={selected ? '구매 확인 닫기' : '상점 닫기'} ref={closeButton}
          disabled={pendingBalance !== null} onClick={dismiss} />
      } />
      <div className="chapter-more-content wardrobe-shop-catalog" ref={catalog} hidden={selected !== null}>
        {ages.map(openAge => (
          <section key={openAge} className="wardrobe-shop-group" data-open-age={openAge}>
            <h2>{openAge}세</h2>
            <ul>
              {items.filter(item => item.age === openAge).map(item => {
                const haveItem = owned.includes(item.id);
                const details = <>
                  <span><small>{SLOT_LABELS[item.slot]}</small><strong>{item.label}</strong></span>
                  <span><strong>{won(item.price)}원</strong><small>{haveItem ? '보유' : '구매'}</small></span>
                </>;
                return (
                  <li key={item.id}>
                    {haveItem ? (
                      <div className="wardrobe-shop-item" data-item={item.id} tabIndex={-1}>{details}</div>
                    ) : (
                      <ActionButton variant="bare" className="wardrobe-shop-item" data-item={item.id} onClick={() => {
                        returnItem.current = item.id;
                        setSelected(item);
                      }}>{details}</ActionButton>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {selected && <>
        <div className="chapter-more-content wardrobe-shop-confirm">
          <h2 ref={title} tabIndex={-1}>{selected.label}</h2>
          <dl>
            <div><dt>정가</dt><dd>{won(selected.price)}원</dd></div>
            <div><dt>구매 후 보유 현금</dt><dd>{balance < 0 ? '—' : `${won(balance)}원`}</dd></div>
          </dl>
          {pendingBalance !== null && <p role="status">구매 내역을 저장 중이에요.</p>}
          {error ? <p role="alert">{error}</p> : balance < 0 && <p>보유 현금이 부족해요.</p>}
        </div>
        <ActionRow className="wardrobe-shop-actions">
          <ActionButton disabled={pendingBalance !== null} onClick={dismiss}>취소</ActionButton>
          <ActionButton variant="primary" ref={buyButton} disabled={!canBuy || pendingBalance !== null} onClick={buy}>구매하기</ActionButton>
        </ActionRow>
      </>}
    </>
  );
}
