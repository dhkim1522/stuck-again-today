import type { FormEvent, RefObject } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { useMusic } from './music.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { ActionButton } from './UiChrome.tsx';
import { wardrobeLabel, WardrobeOptions } from './WardrobeOptions.tsx';
import './character-setup.css';

export function CharacterSetup({ wardrobe, onChange, onStart, busy, saveFailed, heading }: {
  wardrobe: Wardrobe;
  onChange: (wardrobe: Wardrobe) => void;
  onStart: (event: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  saveFailed: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  useMusic({ song: 'lobby', duck: false, ctx: { day: 0, minute: TIME.wakeMinute, opening: true } });
  return (
    <main className="view character-setup">
      <form className="character-setup-form" aria-labelledby="character-setup-title" onSubmit={onStart}>
        <h1 id="character-setup-title" className="t11b" tabIndex={-1} ref={heading}>내 모습</h1>
        <div className="character-setup-preview">
          <CharacterPortrait wardrobe={wardrobe} age={FIRST_CHAPTER.age} label={wardrobeLabel(wardrobe)} />
        </div>
        <WardrobeOptions wardrobe={wardrobe} onChange={onChange} disabled={busy} />
        {saveFailed && <p className="t9 lobby-save-error" role="alert">저장할 수 없어요. 다시 시도해 주세요.</p>}
        <ActionButton type="submit" variant="start" className="character-setup-start" disabled={busy}>시작하기</ActionButton>
      </form>
    </main>
  );
}
