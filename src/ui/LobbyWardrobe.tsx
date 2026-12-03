import type { Wardrobe } from '../data/characterAppearance.ts';
import rain from '../assets/lobby/rain.webp';
import slacks from '../assets/wardrobe/layers/lobby/bottom-slacks.webp';
import chinos from '../assets/wardrobe/layers/lobby/bottom-chinos.webp';
import lightJeans from '../assets/wardrobe/layers/lobby/bottom-light-jeans.webp';
import suit from '../assets/wardrobe/layers/lobby/top-suit.webp';
import cardigan from '../assets/wardrobe/layers/lobby/top-cardigan.webp';
import hoodie from '../assets/wardrobe/layers/lobby/top-hoodie.webp';
import hoodieCollar from '../assets/wardrobe/layers/lobby/hoodie-collar.webp';
import black from '../assets/wardrobe/layers/lobby/hair-black.webp';
import brown from '../assets/wardrobe/layers/lobby/hair-brown.webp';
import headset from '../assets/wardrobe/layers/lobby/accessory-headset.webp';
import scarf from '../assets/wardrobe/layers/lobby/accessory-scarf.webp';
import beanie from '../assets/wardrobe/layers/lobby/accessory-beanie.webp';
import suitReflection from '../assets/wardrobe/layers/lobby/reflection-top-suit.webp';
import cardiganReflection from '../assets/wardrobe/layers/lobby/reflection-top-cardigan.webp';
import hoodieReflection from '../assets/wardrobe/layers/lobby/reflection-top-hoodie.webp';
import slacksReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-slacks.webp';
import chinosReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-chinos.webp';
import lightJeansReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-light-jeans.webp';

const BOTTOMS = { jeans: undefined, slacks, chinos, 'light-jeans': lightJeans };
const OUTFITS = { puffer: undefined, suit, cardigan, hoodie };
const HAIR = { black, brown };
const ACCESSORIES = { headset, none: undefined, scarf, beanie };
const OUTFIT_REFLECTIONS = { puffer: undefined, suit: suitReflection, cardigan: cardiganReflection, hoodie: hoodieReflection };
const BOTTOM_REFLECTIONS = { jeans: undefined, slacks: slacksReflection, chinos: chinosReflection, 'light-jeans': lightJeansReflection };

const FIGURE_AREA = { x: 490, y: 894, width: 221, height: 440 };
const REFLECTION_AREA = { x: 567, y: 1373, width: 90, height: 184 };

export function LobbyWardrobe({ wardrobe: { hair, outfit, bottom, accessory } }: { wardrobe: Wardrobe }) {
  // 다른 상의 패치는 원본 헤드셋 가장자리를 덮으므로 머리와 헤드셋을 다시 그린다.
  const useOriginalHead = outfit === 'puffer' && hair === 'black' && accessory === 'headset';
  const layers = [
    ['bottom', BOTTOMS[bottom]],
    ['outfit', OUTFITS[outfit]],
    ['hair', useOriginalHead ? undefined : HAIR[hair]],
    // 머리 패치가 덮은 후드 목둘레를 머리와 액세서리 사이에 그린다.
    ['hoodie-collar', outfit === 'hoodie' ? hoodieCollar : undefined],
    ['accessory', useOriginalHead ? undefined : ACCESSORIES[accessory]],
  ] as const;
  const reflections = [
    ['reflection-outfit', OUTFIT_REFLECTIONS[outfit]],
    ['reflection-bottom', BOTTOM_REFLECTIONS[bottom]],
  ] as const;

  return (
    <svg className="lobby-wardrobe" data-hair={hair} data-outfit={outfit} data-bottom={bottom}
      data-accessory={accessory} viewBox="0 0 852 1557" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image data-layer="base" href={rain} width="852" height="1557" />
      {layers.map(([layer, image]) => image && (
        <image key={layer} data-layer={layer} href={image} {...FIGURE_AREA} />
      ))}
      {reflections.map(([layer, image]) => image && (
        <image key={layer} data-layer={layer} href={image} {...REFLECTION_AREA} />
      ))}
    </svg>
  );
}
