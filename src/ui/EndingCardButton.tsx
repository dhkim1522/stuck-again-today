import { useEffect, useRef, useState } from 'react';
import type { CompletedLife } from '../engine/chapterLife.ts';
import { Icon } from './art.tsx';
import { ENDING_CARD_H, prepareEndingCard } from './endingCard.ts';
import { endingCardData } from './endingCardData.ts';
import { signedWon, won } from './format.ts';
import { canShareFiles, sendCard } from './shareCard.ts';
import { ActionButton, ActionRow } from './UiChrome.tsx';

export type EndingCardStatus = 'busy' | 'ready' | 'error';

export interface EndingCard {
  status: EndingCardStatus;
  /** 미리보기와 공유가 함께 쓰는 PNG의 주소. 화면을 떠나면 해제한다 */
  url: string | null;
  alt: string;
  share: boolean;
  send: () => Promise<void>;
}

/** 67세 완주 주식 성적의 「내 주식 인생」 카드. 화면이 열릴 때 한 번 그려 미리보기와 공유에 같이 쓴다. */
export function useEndingCard(record: CompletedLife): EndingCard {
  const [status, setStatus] = useState<EndingCardStatus>('busy');
  const [url, setUrl] = useState<string | null>(null);
  const [share] = useState(() => canShareFiles());
  const card = useRef<Promise<File> | null>(null);
  const shown = useRef<string | null>(null);
  const sending = useRef(false);
  const mounted = useRef(true);

  const show = (next: string | null) => {
    if (shown.current) URL.revokeObjectURL(shown.current);
    shown.current = next;
    if (mounted.current) setUrl(next);
  };

  // 공유 창은 누른 순간에 열어야 하므로 카드는 화면이 열릴 때 미리 만든다.
  const prepare = () => {
    const ready: Promise<File> = prepareEndingCard(record).then(async file => {
      const next = URL.createObjectURL(file);
      const image = new Image();
      image.src = next;
      try {
        await image.decode();
      } catch (error) {
        URL.revokeObjectURL(next);
        throw error;
      }
      if (!mounted.current || card.current !== ready) URL.revokeObjectURL(next);
      else show(next);
      return file;
    });
    card.current = ready;
    ready.then(
      () => { if (mounted.current && card.current === ready && !sending.current) setStatus('ready'); },
      () => { if (mounted.current && card.current === ready) setStatus('error'); },
    );
    return ready;
  };

  useEffect(() => {
    mounted.current = true;
    prepare();
    return () => {
      mounted.current = false;
      card.current = null;
      show(null);
    };
    // record가 바뀌면 화면이 key로 새로 열린다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async () => {
    if (sending.current) return;
    // 실패한 뒤에는 카드를 다시 그려 미리보기부터 보여 준다. 공유는 다음 누름에서 한다.
    if (status === 'error') {
      setStatus('busy');
      prepare().catch(() => {});
      return;
    }
    sending.current = true;
    // 공유 창이 열려 있는 동안 다시 눌러도 한 번만 보낸다.
    try {
      const file = await (card.current ?? prepare());
      await sendCard(file);
      if (mounted.current) setStatus('ready');
    } catch {
      if (mounted.current) setStatus('error');
    } finally {
      sending.current = false;
    }
  };

  const { memory, pnl, assets } = endingCardData(record);
  const alt = ['내 주식 인생', `생애 주식 손익 ${signedWon(pnl)}`, `최종 순자산 ${won(assets)}원`, memory].filter(Boolean).join('. ');
  return { status, url, alt, share, send };
}

/** 카드가 그려지기 전에도 같은 9:16 자리를 지켜 화면이 밀리지 않게 한다 */
export function EndingCardPreview({ card }: { card: EndingCard }) {
  return (
    <div className="life-ending-preview">
      {card.url && <img src={card.url} width={1080} height={ENDING_CARD_H} alt={card.alt} />}
    </div>
  );
}

/** 터치 기기는 공유하고, 그 밖은 저장한다. */
export function EndingCardButton({ card }: { card: EndingCard }) {
  const busy = card.status === 'busy';
  const label = busy ? '카드 준비 중…' : card.status === 'error' ? '다시 시도' : card.share ? '카드 공유' : '카드 저장';
  return (
    <div className="life-ending-action" data-ending-card={card.status}>
      {card.status === 'error' && <p role="alert" className="warn-t">카드를 만들지 못했어요.</p>}
      <ActionRow className="ic">
        <ActionButton variant="primary" disabled={busy} aria-busy={busy} onClick={() => void card.send()}>
          {!busy && <Icon name={card.share ? 'share' : 'download'} />}
          {label}
        </ActionButton>
      </ActionRow>
    </div>
  );
}
