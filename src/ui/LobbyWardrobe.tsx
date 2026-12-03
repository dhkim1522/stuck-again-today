import type { Wardrobe } from '../data/characterAppearance.ts';
import rain from '../assets/lobby/rain.webp';
import cardiganHeadset from '../assets/wardrobe/lobby/cardigan-headset.webp';
import cardiganNone from '../assets/wardrobe/lobby/cardigan-none.webp';
import cardiganScarf from '../assets/wardrobe/lobby/cardigan-scarf.webp';
import pufferNone from '../assets/wardrobe/lobby/puffer-none.webp';
import pufferScarf from '../assets/wardrobe/lobby/puffer-scarf.webp';
import suitHeadset from '../assets/wardrobe/lobby/suit-headset.webp';
import suitNone from '../assets/wardrobe/lobby/suit-none.webp';
import suitScarf from '../assets/wardrobe/lobby/suit-scarf.webp';
import cardiganReflection from '../assets/wardrobe/lobby/reflection-cardigan.webp';
import suitReflection from '../assets/wardrobe/lobby/reflection-suit.webp';

const OUTFIT_PATCHES = {
  puffer: { headset: undefined, none: pufferNone, scarf: pufferScarf },
  suit: { headset: suitHeadset, none: suitNone, scarf: suitScarf },
  cardigan: { headset: cardiganHeadset, none: cardiganNone, scarf: cardiganScarf },
};
const REFLECTION_PATCHES = {
  puffer: undefined,
  suit: suitReflection,
  cardigan: cardiganReflection,
};

export function LobbyWardrobe({ wardrobe: { outfit, accessory } }: { wardrobe: Wardrobe }) {
  const patch = OUTFIT_PATCHES[outfit][accessory];
  const reflection = REFLECTION_PATCHES[outfit];

  return (
    <svg className="lobby-wardrobe" data-outfit={outfit} data-accessory={accessory}
      viewBox="0 0 852 1557" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href={rain} width="852" height="1557" />
      {patch && <image href={patch} x="490" y="894" width="221" height="440" />}
      {reflection && <image href={reflection} x="567" y="1373" width="90" height="184" />}
    </svg>
  );
}
