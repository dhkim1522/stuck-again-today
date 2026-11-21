import type { FormEvent, RefObject } from 'react';
import { FACE_STYLES, HAIR_STYLES, type CharacterAppearance } from '../data/characterAppearance.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import './character-setup.css';

const HAIR_LABELS = { parted: '가르마', natural: '자연', wavy: '웨이브', short: '짧게' };
const FACE_LABELS = { basic: '기본', calm: '차분', glasses: '안경' };

export function CharacterSetup({ appearance, onChange, onBack, onStart, busy, saveFailed, heading }: {
  appearance: CharacterAppearance;
  onChange: (appearance: CharacterAppearance) => void;
  onBack: () => void;
  onStart: (event: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  saveFailed: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <form className="lobby-actions character-setup ui-panel" aria-labelledby="character-setup-title" onSubmit={onStart}
      onKeyDown={event => {
        if (!busy && event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onBack();
        }
      }}>
      <h2 id="character-setup-title" className="t11b" tabIndex={-1} ref={heading}>내 모습</h2>
      <div className="character-setup-preview">
        <CharacterPortrait appearance={appearance} mood="calm"
          label={`정장 차림 미리보기, 머리 ${HAIR_LABELS[appearance.hair]}, 얼굴 ${FACE_LABELS[appearance.face]}`} />
      </div>
      <div className="character-setup-options" role="group" aria-labelledby="character-setup-hair">
        <h3 id="character-setup-hair" className="t9">머리</h3>
        <div className="character-setup-choices">
          {HAIR_STYLES.map(hair => (
            <button key={hair} type="button" className="btn ui-action t9" aria-pressed={appearance.hair === hair}
              disabled={busy} onClick={() => onChange({ ...appearance, hair })}>{HAIR_LABELS[hair]}</button>
          ))}
        </div>
      </div>
      <div className="character-setup-options" role="group" aria-labelledby="character-setup-face">
        <h3 id="character-setup-face" className="t9">얼굴</h3>
        <div className="character-setup-choices">
          {FACE_STYLES.map(face => (
            <button key={face} type="button" className="btn ui-action t9" aria-pressed={appearance.face === face}
              disabled={busy} onClick={() => onChange({ ...appearance, face })}>{FACE_LABELS[face]}</button>
          ))}
        </div>
      </div>
      {saveFailed && <p className="t9 lobby-save-error" role="alert">저장할 수 없어요. 다시 시도해 주세요.</p>}
      <div className="lobby-form-buttons">
        <button type="button" className="btn ui-action t11" disabled={busy} onClick={onBack}>뒤로</button>
        <button type="submit" className="btn main go ui-action t11b" disabled={busy}>시작하기</button>
      </div>
    </form>
  );
}
