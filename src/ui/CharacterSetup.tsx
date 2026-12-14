import type { FormEvent, RefObject } from 'react';
import type { Wardrobe } from '../data/characterAppearance.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { TIME } from '../data/time.ts';
import { useMusic } from './music.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { CharacterWardrobe } from './CharacterWardrobe.tsx';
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
        <CharacterWardrobe wardrobe={wardrobe} onChange={onChange} action={{ kind: 'start' }} disabled={busy}
          heading={{ id: 'character-setup-title', ref: heading }}
          portrait={<CharacterPortrait wardrobe={wardrobe} age={FIRST_CHAPTER.age} labelled />}
          feedback={saveFailed && <p className="character-wardrobe-error" role="alert">저장할 수 없어요. 다시 시도해 주세요.</p>} />
      </form>
    </main>
  );
}
