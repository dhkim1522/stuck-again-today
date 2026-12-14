import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { wardrobeShopItems, type WardrobeShopItem, type WardrobeShopItemId } from '../data/wardrobeShop.ts';
import { useBackStep } from './backstep.ts';
import { won } from './format.ts';
import type { Game } from './game.ts';
import { useCloser } from './motion.ts';
import { usePanelSound } from './panelSound.ts';
import { ActionButton, ActionRow, CompactFilterButton, IconButton, Panel, PanelHeader } from './UiChrome.tsx';
import { WardrobeItemImage } from './WardrobeItemImage.tsx';
import './wardrobe-shop.css';

const FILTERS = [
  ['all', '전체'],
  ['outfit', '상의'],
  ['bottom', '하의'],
  ['accessory', '액세서리'],
] as const;

const DETAILS = {
  confirm: { title: '구매할까요?', close: '구매 확인 닫기' },
  complete: { title: '구매 완료', close: '구매 완료 닫기' },
  owned: { title: '보유한 의상', close: '보유 의상 닫기' },
};

type Filter = typeof FILTERS[number][0];
type Detail = { item: WardrobeShopItem; kind: keyof typeof DETAILS };
type Failure = 'locked' | 'insufficientCash' | 'save';

export type WardrobeShopBrowse = { filter: Filter; scrollTop: number };

export function WardrobeShop({ age, game, closer, browse, onClose, onOpenWardrobe }: {
  age: number;
  game: Game;
  closer: RefObject<(() => void) | null>;
  browse: RefObject<WardrobeShopBrowse>;
  onClose: () => void;
  onOpenWardrobe: (id: WardrobeShopItemId) => void;
}) {
  const titleId = useId();
  const [filter, setFilter] = useState(browse.current.filter);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [pendingBalance, setPendingBalance] = useState<number | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const { cue, stop } = usePanelSound();
  const purchasing = useRef(false);
  const returnItem = useRef<WardrobeShopItemId | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const detailClose = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const catalog = useRef<HTMLDivElement>(null);
  const buyButton = useRef<HTMLButtonElement>(null);
  const items = wardrobeShopItems(age).filter(item => filter === 'all' || item.slot === filter);
  const owned = game.ownedWardrobe ?? [];
  const cash = pendingBalance !== null && detail ? pendingBalance + detail.item.price : game.account.cash;
  const balance = detail ? cash - detail.item.price : 0;
  const kind = detail?.kind === 'confirm' && pendingBalance === null && owned.includes(detail.item.id)
    ? 'owned' : detail?.kind;
  const locked = !!detail && (age < detail.item.age || failure === 'locked');
  const canBuy = kind === 'confirm' && !locked && balance >= 0;
  const message = locked ? '아직 살 수 없는 의상이에요.'
    : balance < 0 || failure === 'insufficientCash' ? '보유 현금이 부족해요.'
    : failure === 'save' ? '구매를 완료할 수 없어요. 다시 시도해 주세요.' : '';

  useLayoutEffect(() => {
    if (detail) {
      const target = failure ? (buyButton.current?.disabled ? detailClose.current : buyButton.current) : title.current;
      (target ?? title.current)?.focus({ preventScroll: true });
      return;
    }
    if (catalog.current) catalog.current.scrollTop = browse.current.scrollTop;
    const item = returnItem.current && catalog.current
      ?.querySelector<HTMLButtonElement>(`[data-item="${returnItem.current}"]`);
    returnItem.current = null;
    (item || closeButton.current)?.focus({ preventScroll: true });
  }, [browse, detail, failure, pendingBalance]);

  const dismiss = () => {
    if (purchasing.current) return false;
    stop();
    if (detail) {
      setDetail(null);
      setFailure(null);
    } else {
      if (catalog.current) browse.current.scrollTop = catalog.current.scrollTop;
      onClose();
    }
  };
  useCloser(closer, dismiss);
  useBackStep(true, 4, dismiss, true);
  useBackStep(detail !== null, 5, dismiss, true);

  const pickFilter = (next: Filter) => {
    if (filter === next) return;
    browse.current = { filter: next, scrollTop: 0 };
    if (catalog.current) catalog.current.scrollTop = 0;
    setFilter(next);
    cue('lifeTab');
  };

  const buy = async () => {
    if (!detail || !canBuy || purchasing.current) return;
    stop();
    purchasing.current = true;
    setPendingBalance(balance);
    setFailure(null);
    try {
      const result = await game.commands?.buyWardrobeItem(detail.item.id);
      if (result?.ok) {
        setDetail({ item: detail.item, kind: 'complete' });
        cue('shopPaid');
      } else if (result?.reason === 'alreadyOwned') setDetail({ item: detail.item, kind: 'owned' });
      else if (result?.reason === 'locked' || result?.reason === 'insufficientCash') setFailure(result.reason);
      else setFailure('save');
    } catch {
      setFailure('save');
    } finally {
      purchasing.current = false;
      setPendingBalance(null);
    }
  };

  return (
    <>
      <div className="wardrobe-shop-view" inert={detail !== null}>
        <PanelHeader title="상점" actions={<IconButton icon="x" label="상점 닫기" ref={closeButton} onClick={dismiss} />} />
        <div className="wardrobe-shop-balance">
          <span>보유 현금</span><strong>{won(cash)}원</strong>
        </div>
        <div className="wardrobe-shop-heading">
          <h2>의상</h2><small>{age}세 · 판매 중</small>
        </div>
        <div className="ui-filter-group wardrobe-shop-filters" role="group" aria-label="의상 구분">
          {FILTERS.map(([id, label]) => (
            <CompactFilterButton key={id} selected={filter === id} onClick={() => pickFilter(id)}>{label}</CompactFilterButton>
          ))}
        </div>
        <div className="chapter-more-content wardrobe-shop-catalog" ref={catalog} onScroll={event => {
          browse.current.scrollTop = event.currentTarget.scrollTop;
        }}>
          {items.length === 0 ? <p className="wardrobe-shop-empty">판매 중인 의상이 없어요.</p> : (
            <ul className="wardrobe-shop-grid">
              {items.map(item => {
                const haveItem = owned.includes(item.id);
                return (
                  <li key={item.id}>
                    <ActionButton variant="bare" className="wardrobe-shop-item" aria-haspopup="dialog"
                      data-item={item.id} data-slot={item.slot} data-open-age={item.age} data-owned={haveItem} onClick={() => {
                        if (catalog.current) browse.current.scrollTop = catalog.current.scrollTop;
                        returnItem.current = item.id;
                        setDetail({ item, kind: haveItem ? 'owned' : 'confirm' });
                        cue('hanger');
                      }}>
                      <span className="wardrobe-shop-art"><WardrobeItemImage id={item.id} /></span>
                      {haveItem && <span className="wardrobe-shop-owned">보유</span>}
                      <span className="wardrobe-shop-item-info">
                        <strong className="wardrobe-shop-item-name">{item.label}</strong>
                        <span className="wardrobe-shop-item-price">{won(item.price)}원</span>
                      </span>
                    </ActionButton>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      {detail && kind && <div className="wardrobe-shop-overlay">
        <div className="wardrobe-shop-scrim" aria-hidden="true" onClick={dismiss} />
        <Panel className="wardrobe-shop-confirm" role="dialog" aria-modal="true" aria-labelledby={titleId}
          aria-busy={pendingBalance !== null}>
          <header className="wardrobe-shop-confirm-header">
            <h2 ref={title} id={titleId} tabIndex={-1}>{DETAILS[kind].title}</h2>
            <IconButton icon="x" label={DETAILS[kind].close} ref={detailClose}
              disabled={pendingBalance !== null} onClick={dismiss} />
          </header>
          <div className="wardrobe-shop-detail">
            <span className="wardrobe-shop-art"><WardrobeItemImage id={detail.item.id} /></span>
            <div className="wardrobe-shop-detail-info">
              <strong>{detail.item.label}</strong>
              {kind === 'confirm'
                ? <dl className="wardrobe-shop-detail-price"><div><dt className="wardrobe-shop-price-label">정가</dt><dd>{won(detail.item.price)}원</dd></div></dl>
                : <span className="wardrobe-shop-detail-price">보유</span>}
            </div>
          </div>
          {kind === 'confirm' ? <>
            <dl className="wardrobe-shop-after"><div>
              <dt>구매 후 현금</dt><dd>{balance < 0 ? '—' : `${won(balance)}원`}</dd>
            </div></dl>
            {pendingBalance !== null && <p role="status">구매 내역을 저장 중이에요.</p>}
            {message && <p className="wardrobe-shop-error" role={failure ? 'alert' : undefined}>{message}</p>}
            <ActionRow className="wardrobe-shop-actions">
              <ActionButton disabled={pendingBalance !== null} onClick={dismiss}>취소</ActionButton>
              <ActionButton variant="primary" ref={buyButton} disabled={!canBuy || pendingBalance !== null} onClick={buy}>구매</ActionButton>
            </ActionRow>
          </> : <>
            <p>옷장에서 입어 볼 수 있어요.</p>
            <ActionRow className="wardrobe-shop-actions">
              <ActionButton variant={kind === 'complete' ? 'primary' : 'secondary'}
                onClick={dismiss}>{kind === 'complete' ? '계속 둘러보기' : '닫기'}</ActionButton>
              <ActionButton variant={kind === 'owned' ? 'primary' : 'secondary'}
                onClick={() => onOpenWardrobe(detail.item.id)}>옷장 열기</ActionButton>
            </ActionRow>
          </>}
        </Panel>
      </div>}
    </>
  );
}
