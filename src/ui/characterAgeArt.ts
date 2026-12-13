import type { Wardrobe } from '../data/characterAppearance.ts';
import { FIRST_CHAPTER } from '../data/firstChapter.ts';
import { LIFE_AGES } from '../engine/chapterLife.ts';
import portrait35Black from '../assets/wardrobe/age/portrait/35-black.webp';
import portrait35Brown from '../assets/wardrobe/age/portrait/35-brown.webp';
import portrait45Black from '../assets/wardrobe/age/portrait/45-black.webp';
import portrait45Brown from '../assets/wardrobe/age/portrait/45-brown.webp';
import portrait55Black from '../assets/wardrobe/age/portrait/55-black.webp';
import portrait55Brown from '../assets/wardrobe/age/portrait/55-brown.webp';
import portrait67Black from '../assets/wardrobe/age/portrait/67-black.webp';
import portrait67Brown from '../assets/wardrobe/age/portrait/67-brown.webp';
import lobby35Black from '../assets/wardrobe/age/lobby/35-black.webp';
import lobby35Brown from '../assets/wardrobe/age/lobby/35-brown.webp';
import lobby45Black from '../assets/wardrobe/age/lobby/45-black.webp';
import lobby45Brown from '../assets/wardrobe/age/lobby/45-brown.webp';
import lobby55Black from '../assets/wardrobe/age/lobby/55-black.webp';
import lobby55Brown from '../assets/wardrobe/age/lobby/55-brown.webp';
import lobby67Black from '../assets/wardrobe/age/lobby/67-black.webp';
import lobby67Brown from '../assets/wardrobe/age/lobby/67-brown.webp';

type OlderAge = Exclude<typeof LIFE_AGES[number], typeof FIRST_CHAPTER.age>;
type HairLayers = Record<Wardrobe['hair'], string>;

const AGE_ART = {
  35: {
    portrait: { black: portrait35Black, brown: portrait35Brown },
    lobby: { black: lobby35Black, brown: lobby35Brown },
  },
  45: {
    portrait: { black: portrait45Black, brown: portrait45Brown },
    lobby: { black: lobby45Black, brown: lobby45Brown },
  },
  55: {
    portrait: { black: portrait55Black, brown: portrait55Brown },
    lobby: { black: lobby55Black, brown: lobby55Brown },
  },
  67: {
    portrait: { black: portrait67Black, brown: portrait67Brown },
    lobby: { black: lobby67Black, brown: lobby67Brown },
  },
} satisfies Record<OlderAge, { portrait: HairLayers; lobby: HairLayers }>;

export function characterAgeArt(age: number) {
  const lifeAge = LIFE_AGES.find(value => value === age);
  if (lifeAge === undefined || lifeAge === FIRST_CHAPTER.age) return;
  return AGE_ART[lifeAge];
}
