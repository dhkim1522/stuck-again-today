import type { FormEvent, RefObject } from 'react';
import { FACE_STYLES, HAIR_STYLES, type CharacterAppearance } from '../data/characterAppearance.ts';
import { CharacterPortrait } from './CharacterPortrait.tsx';
import { ActionButton } from './UiChrome.tsx';
import './character-setup.css';

const HAIR_LABELS = { parted: '가르마', natural: '자연', wavy: '웨이브', short: '짧게' };
const FACE_LABELS = { basic: '기본', calm: '차분', rounded: '둥근' };

function AppearanceOption({ field, appearance, label, selected, onChange }: {
  field: keyof CharacterAppearance;
  appearance: CharacterAppearance;
  label: string;
  selected: boolean;
  onChange: (appearance: CharacterAppearance) => void;
}) {
  return (
    <label className="character-setup-option">
      <input type="radio" name={field} value={appearance[field]} checked={selected} onChange={() => onChange(appearance)} />
      <span className="character-setup-tile">
        <span className="character-setup-thumbnail" aria-hidden="true">
          <CharacterPortrait appearance={appearance} mood="calm" />
        </span>
        {label}
      </span>
    </label>
  );
}

export function CharacterSetup({ appearance, onChange, onStart, busy, saveFailed, heading }: {
  appearance: CharacterAppearance;
  onChange: (appearance: CharacterAppearance) => void;
  onStart: (event: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  saveFailed: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <main className="view character-setup">
      <form className="character-setup-form" aria-labelledby="character-setup-title" onSubmit={onStart}>
        <h1 id="character-setup-title" className="t11b" tabIndex={-1} ref={heading}>내 모습</h1>
        <div className="character-setup-preview">
          <CharacterPortrait appearance={appearance} mood="calm"
            label={`정장 차림 미리보기, 머리 ${HAIR_LABELS[appearance.hair]}, 얼굴 ${FACE_LABELS[appearance.face]}`} />
        </div>
        <fieldset className="character-setup-options" disabled={busy}>
          <legend className="t9">머리</legend>
          <div className="character-setup-choices">
            {HAIR_STYLES.map(hair => (
              <AppearanceOption key={hair} field="hair" appearance={{ ...appearance, hair }} label={HAIR_LABELS[hair]}
                selected={appearance.hair === hair} onChange={onChange} />
            ))}
          </div>
        </fieldset>
        <fieldset className="character-setup-options" disabled={busy}>
          <legend className="t9">얼굴</legend>
          <div className="character-setup-choices">
            {FACE_STYLES.map(face => (
              <AppearanceOption key={face} field="face" appearance={{ ...appearance, face }} label={FACE_LABELS[face]}
                selected={appearance.face === face} onChange={onChange} />
            ))}
          </div>
        </fieldset>
        {saveFailed && <p className="t9 lobby-save-error" role="alert">저장할 수 없어요. 다시 시도해 주세요.</p>}
        <ActionButton type="submit" variant="start" className="character-setup-start" disabled={busy}>시작하기</ActionButton>
      </form>
    </main>
  );
}
