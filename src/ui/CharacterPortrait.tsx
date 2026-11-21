import type { CharacterAppearance } from '../data/characterAppearance.ts';
import body from '../assets/redesign/character-setup/body.png';
import hairParted from '../assets/redesign/character-setup/hair-parted.png';
import hairNatural from '../assets/redesign/character-setup/hair-natural.png';
import hairWavy from '../assets/redesign/character-setup/hair-wavy.png';
import hairShort from '../assets/redesign/character-setup/hair-short.png';
import faceBasicCalm from '../assets/redesign/character-setup/face-basic-calm.png';
import faceBasicHappy from '../assets/redesign/character-setup/face-basic-happy.png';
import faceBasicSad from '../assets/redesign/character-setup/face-basic-sad.png';
import faceCalmCalm from '../assets/redesign/character-setup/face-calm-calm.png';
import faceCalmHappy from '../assets/redesign/character-setup/face-calm-happy.png';
import faceCalmSad from '../assets/redesign/character-setup/face-calm-sad.png';
import faceRoundedCalm from '../assets/redesign/character-setup/face-rounded-calm.png';
import faceRoundedHappy from '../assets/redesign/character-setup/face-rounded-happy.png';
import faceRoundedSad from '../assets/redesign/character-setup/face-rounded-sad.png';
import './character-portrait.css';

const HAIR = { parted: hairParted, natural: hairNatural, wavy: hairWavy, short: hairShort };
const FACE = {
  basic: { calm: faceBasicCalm, happy: faceBasicHappy, sad: faceBasicSad },
  calm: { calm: faceCalmCalm, happy: faceCalmHappy, sad: faceCalmSad },
  rounded: { calm: faceRoundedCalm, happy: faceRoundedHappy, sad: faceRoundedSad },
};

export function CharacterPortrait({ appearance, mood, label }: {
  appearance: CharacterAppearance;
  mood: keyof typeof FACE.basic;
  label?: string;
}) {
  return (
    <span className="character-portrait" role={label ? 'img' : undefined} aria-label={label}>
      <img src={body} alt="" />
      <img src={FACE[appearance.face][mood]} alt="" />
      <img src={HAIR[appearance.hair]} alt="" />
    </span>
  );
}
