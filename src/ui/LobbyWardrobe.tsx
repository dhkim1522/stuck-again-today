import type { Wardrobe } from '../data/characterAppearance.ts';
import rain from '../assets/lobby/rain.webp';
import slacks from '../assets/wardrobe/layers/lobby/bottom-slacks.webp';
import chinos from '../assets/wardrobe/layers/lobby/bottom-chinos.webp';
import lightJeans from '../assets/wardrobe/layers/lobby/bottom-light-jeans.webp';
import khakiWidePants from '../assets/wardrobe/layers/lobby/bottom-khaki-wide-pants.webp';
import blueGrayJoggers from '../assets/wardrobe/layers/lobby/bottom-blue-gray-joggers.webp';
import suit from '../assets/wardrobe/layers/lobby/top-suit.webp';
import cardigan from '../assets/wardrobe/layers/lobby/top-cardigan.webp';
import hoodie from '../assets/wardrobe/layers/lobby/top-hoodie.webp';
import sageSweatshirt from '../assets/wardrobe/layers/lobby/top-sage-sweatshirt.webp';
import burgundyCoach from '../assets/wardrobe/layers/lobby/top-burgundy-coach.webp';
import camelTrench from '../assets/wardrobe/layers/lobby/top-camel-trench.webp';
import charcoalKnitVest from '../assets/wardrobe/layers/lobby/top-charcoal-knit-vest.webp';
import creamStripedKnit from '../assets/wardrobe/layers/lobby/top-cream-striped-knit.webp';
import tealShortCoat from '../assets/wardrobe/layers/lobby/top-teal-short-coat.webp';
import oliveWindbreaker from '../assets/wardrobe/layers/lobby/top-olive-windbreaker.webp';
import hoodieCollar from '../assets/wardrobe/layers/lobby/hoodie-collar.webp';
import black from '../assets/wardrobe/layers/lobby/hair-black.webp';
import brown from '../assets/wardrobe/layers/lobby/hair-brown.webp';
import headset from '../assets/wardrobe/layers/lobby/accessory-headset.webp';
import scarf from '../assets/wardrobe/layers/lobby/accessory-scarf.webp';
import beanie from '../assets/wardrobe/layers/lobby/accessory-beanie.webp';
import beigeCap from '../assets/wardrobe/layers/lobby/accessory-beige-cap.webp';
import brickBucketHat from '../assets/wardrobe/layers/lobby/accessory-brick-bucket-hat.webp';
import yellowCheckScarf from '../assets/wardrobe/layers/lobby/accessory-yellow-check-scarf.webp';
import suitReflection from '../assets/wardrobe/layers/lobby/reflection-top-suit.webp';
import cardiganReflection from '../assets/wardrobe/layers/lobby/reflection-top-cardigan.webp';
import hoodieReflection from '../assets/wardrobe/layers/lobby/reflection-top-hoodie.webp';
import sageSweatshirtReflection from '../assets/wardrobe/layers/lobby/reflection-top-sage-sweatshirt.webp';
import burgundyCoachReflection from '../assets/wardrobe/layers/lobby/reflection-top-burgundy-coach.webp';
import camelTrenchReflection from '../assets/wardrobe/layers/lobby/reflection-top-camel-trench.webp';
import charcoalKnitVestReflection from '../assets/wardrobe/layers/lobby/reflection-top-charcoal-knit-vest.webp';
import creamStripedKnitReflection from '../assets/wardrobe/layers/lobby/reflection-top-cream-striped-knit.webp';
import tealShortCoatReflection from '../assets/wardrobe/layers/lobby/reflection-top-teal-short-coat.webp';
import oliveWindbreakerReflection from '../assets/wardrobe/layers/lobby/reflection-top-olive-windbreaker.webp';
import slacksReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-slacks.webp';
import chinosReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-chinos.webp';
import lightJeansReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-light-jeans.webp';
import khakiWidePantsReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-khaki-wide-pants.webp';
import blueGrayJoggersReflection from '../assets/wardrobe/layers/lobby/reflection-bottom-blue-gray-joggers.webp';
import { characterAgeArt } from './characterAgeArt.ts';

const BOTTOMS: Record<Wardrobe['bottom'], string | undefined> = {
  jeans: undefined, slacks, chinos, 'light-jeans': lightJeans, 'khaki-wide-pants': khakiWidePants, 'blue-gray-joggers': blueGrayJoggers,
};
const OUTFITS: Record<Wardrobe['outfit'], string | undefined> = {
  puffer: undefined, suit, cardigan, hoodie,
  'sage-sweatshirt': sageSweatshirt,
  'burgundy-coach': burgundyCoach,
  'camel-trench': camelTrench,
  'charcoal-knit-vest': charcoalKnitVest,
  'cream-striped-knit': creamStripedKnit,
  'teal-short-coat': tealShortCoat,
  'olive-windbreaker': oliveWindbreaker,
};
const HAIR = { black, brown };
const ACCESSORIES: Record<Wardrobe['accessory'], string | undefined> = {
  headset, none: undefined, scarf, beanie,
  'beige-cap': beigeCap, 'brick-bucket-hat': brickBucketHat, 'yellow-check-scarf': yellowCheckScarf,
};
const OUTFIT_REFLECTIONS: Record<Wardrobe['outfit'], string | undefined> = {
  puffer: undefined, suit: suitReflection, cardigan: cardiganReflection, hoodie: hoodieReflection,
  'sage-sweatshirt': sageSweatshirtReflection,
  'burgundy-coach': burgundyCoachReflection,
  'camel-trench': camelTrenchReflection,
  'charcoal-knit-vest': charcoalKnitVestReflection,
  'cream-striped-knit': creamStripedKnitReflection,
  'teal-short-coat': tealShortCoatReflection,
  'olive-windbreaker': oliveWindbreakerReflection,
};
const BOTTOM_REFLECTIONS: Record<Wardrobe['bottom'], string | undefined> = {
  jeans: undefined, slacks: slacksReflection, chinos: chinosReflection, 'light-jeans': lightJeansReflection,
  'khaki-wide-pants': khakiWidePantsReflection, 'blue-gray-joggers': blueGrayJoggersReflection,
};

const FIGURE_AREA = { x: 490, y: 894, width: 221, height: 440 };
const REFLECTION_AREA = { x: 567, y: 1373, width: 90, height: 184 };

export function LobbyWardrobe({ wardrobe: { hair, outfit, bottom, accessory }, age }: { wardrobe: Wardrobe; age: number }) {
  const layers = [
    ['bottom', BOTTOMS[bottom]],
    ['outfit', OUTFITS[outfit]],
    // 배경 원화의 헤드셋을 머리 패치로 덮고 현재 액세서리를 올린다.
    ['hair', characterAgeArt(age)?.lobby[hair] ?? HAIR[hair]],
    // 머리 패치가 덮은 후드 목둘레를 머리와 액세서리 사이에 그린다.
    ['hoodie-collar', outfit === 'hoodie' ? hoodieCollar : undefined],
    ['accessory', ACCESSORIES[accessory]],
  ] as const;
  const reflections = [
    ['reflection-outfit', OUTFIT_REFLECTIONS[outfit]],
    ['reflection-bottom', BOTTOM_REFLECTIONS[bottom]],
  ] as const;

  return (
    <svg className="lobby-wardrobe" data-age={age} data-hair={hair} data-outfit={outfit} data-bottom={bottom}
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
