import type { CharacterMood, Wardrobe } from '../data/characterAppearance.ts';
import body from '../assets/wardrobe/layers/portrait/body.webp';
import jeans from '../assets/wardrobe/layers/portrait/bottom-jeans.webp';
import slacks from '../assets/wardrobe/layers/portrait/bottom-slacks.webp';
import chinos from '../assets/wardrobe/layers/portrait/bottom-chinos.webp';
import lightJeans from '../assets/wardrobe/layers/portrait/bottom-light-jeans.webp';
import puffer from '../assets/wardrobe/layers/portrait/outfit-puffer.webp';
import suit from '../assets/wardrobe/layers/portrait/outfit-suit.webp';
import cardigan from '../assets/wardrobe/layers/portrait/outfit-cardigan.webp';
import hoodie from '../assets/wardrobe/layers/portrait/outfit-hoodie.webp';
import black from '../assets/wardrobe/layers/portrait/hair-black.webp';
import brown from '../assets/wardrobe/layers/portrait/hair-brown.webp';
import headset from '../assets/wardrobe/layers/portrait/accessory-headset.webp';
import scarf from '../assets/wardrobe/layers/portrait/accessory-scarf.webp';
import beanie from '../assets/wardrobe/layers/portrait/accessory-beanie.webp';
import tear from '../assets/wardrobe/portraits/tear.png';
import { characterAgeArt } from './characterAgeArt.ts';
import './character-portrait.css';

const BOTTOMS = { jeans, slacks, chinos, 'light-jeans': lightJeans };
const OUTFITS = { puffer, suit, cardigan, hoodie };
const HAIR = { black, brown };
const ACCESSORIES = { headset, none: undefined, scarf, beanie };

const MOOD_POSITION = {
  'very-happy': '0%',
  happy: '25%',
  calm: '50%',
  sad: '75%',
  'very-sad': '100%',
} satisfies Record<CharacterMood, string>;

const CELL_WIDTH = 328;
const CELL_HEIGHT = 512;
const TEAR_WIDTH = 15;
const TEAR_X = 172;
const TEAR_Y = 121;

export function CharacterPortrait({ wardrobe: { hair, outfit, bottom, accessory }, age, mood = 'calm', label }: {
  wardrobe: Wardrobe;
  age: number;
  mood?: CharacterMood;
  label?: string;
}) {
  const agedBody = characterAgeArt(age)?.portrait[hair];
  const accessoryImage = ACCESSORIES[accessory];
  const scarfBehindFace = mood === 'very-sad' && accessory === 'scarf';
  const layers = [
    ['bottom', BOTTOMS[bottom]],
    ['outfit', OUTFITS[outfit]],
    // 매우 슬픈 자세에서는 고개와 들어 올린 손이 목도리보다 앞에 보인다.
    ['accessory', scarfBehindFace ? accessoryImage : undefined],
    ['body', agedBody ?? body],
    ['hair', agedBody ? undefined : HAIR[hair]],
    ['accessory', scarfBehindFace ? undefined : accessoryImage],
  ] as const;

  return (
    <span className="character-portrait" data-age={age} data-mood={mood} data-hair={hair} data-outfit={outfit}
      data-bottom={bottom} data-accessory={accessory}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="character-portrait-cell">
        {layers.map(([layer, image]) => image && (
          <span key={layer} className="character-portrait-layer" data-layer={layer} style={{
            backgroundImage: `url(${image})`,
            backgroundPositionY: MOOD_POSITION[mood],
          }} />
        ))}
        {mood === 'very-sad' && (
          <img className="character-portrait-tear" data-layer="tear" src={tear} alt="" style={{
            left: `${100 * TEAR_X / CELL_WIDTH}%`,
            top: `${100 * TEAR_Y / CELL_HEIGHT}%`,
            width: `${100 * TEAR_WIDTH / CELL_WIDTH}%`,
          }} />
        )}
      </span>
    </span>
  );
}
