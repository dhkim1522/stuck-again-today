import { useLayoutEffect, useMemo, useState } from 'react';
import { DEFAULT_WARDROBE, type CharacterMood, type Wardrobe } from '../data/characterAppearance.ts';
import body from '../assets/wardrobe/layers/portrait/body.webp';
import jeans from '../assets/wardrobe/layers/portrait/bottom-jeans.webp';
import slacks from '../assets/wardrobe/layers/portrait/bottom-slacks.webp';
import chinos from '../assets/wardrobe/layers/portrait/bottom-chinos.webp';
import lightJeans from '../assets/wardrobe/layers/portrait/bottom-light-jeans.webp';
import khakiWidePants from '../assets/wardrobe/layers/portrait/bottom-khaki-wide-pants.webp';
import blueGrayJoggers from '../assets/wardrobe/layers/portrait/bottom-blue-gray-joggers.webp';
import puffer from '../assets/wardrobe/layers/portrait/outfit-puffer.webp';
import suit from '../assets/wardrobe/layers/portrait/outfit-suit.webp';
import cardigan from '../assets/wardrobe/layers/portrait/outfit-cardigan.webp';
import hoodie from '../assets/wardrobe/layers/portrait/outfit-hoodie.webp';
import sageSweatshirt from '../assets/wardrobe/layers/portrait/outfit-sage-sweatshirt.webp';
import burgundyCoach from '../assets/wardrobe/layers/portrait/outfit-burgundy-coach.webp';
import camelTrench from '../assets/wardrobe/layers/portrait/outfit-camel-trench.webp';
import charcoalKnitVest from '../assets/wardrobe/layers/portrait/outfit-charcoal-knit-vest.webp';
import creamStripedKnit from '../assets/wardrobe/layers/portrait/outfit-cream-striped-knit.webp';
import tealShortCoat from '../assets/wardrobe/layers/portrait/outfit-teal-short-coat.webp';
import oliveWindbreaker from '../assets/wardrobe/layers/portrait/outfit-olive-windbreaker.webp';
import black from '../assets/wardrobe/layers/portrait/hair-black.webp';
import brown from '../assets/wardrobe/layers/portrait/hair-brown.webp';
import headset from '../assets/wardrobe/layers/portrait/accessory-headset.webp';
import scarf from '../assets/wardrobe/layers/portrait/accessory-scarf.webp';
import beanie from '../assets/wardrobe/layers/portrait/accessory-beanie.webp';
import beigeCap from '../assets/wardrobe/layers/portrait/accessory-beige-cap.webp';
import brickBucketHat from '../assets/wardrobe/layers/portrait/accessory-brick-bucket-hat.webp';
import yellowCheckScarf from '../assets/wardrobe/layers/portrait/accessory-yellow-check-scarf.webp';
import tear from '../assets/wardrobe/portraits/tear.png';
import { characterAgeArt } from './characterAgeArt.ts';
import { wardrobeLabel } from './WardrobeOptions.tsx';
import './character-portrait.css';

const BOTTOMS: Record<Wardrobe['bottom'], string> = {
  jeans, slacks, chinos, 'light-jeans': lightJeans, 'khaki-wide-pants': khakiWidePants, 'blue-gray-joggers': blueGrayJoggers,
};
const OUTFITS: Record<Wardrobe['outfit'], string> = {
  puffer, suit, cardigan, hoodie,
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

function portraitFrame(wardrobe: Wardrobe, age: number, mood: CharacterMood) {
  const { hair, outfit, bottom, accessory } = wardrobe;
  const agedBody = characterAgeArt(age)?.portrait[hair];
  const accessoryImage = ACCESSORIES[accessory];
  const scarfBehindFace = mood === 'very-sad' && (accessory === 'scarf' || accessory === 'yellow-check-scarf');
  const layers = [
    ['bottom', BOTTOMS[bottom]],
    ['outfit', OUTFITS[outfit]],
    // 매우 슬픈 자세에서는 고개와 들어 올린 손이 목도리보다 앞에 보인다.
    ['accessory', scarfBehindFace ? accessoryImage : undefined],
    ['body', agedBody ?? body],
    ['hair', agedBody ? undefined : HAIR[hair]],
    ['accessory', scarfBehindFace ? undefined : accessoryImage],
  ] as const;
  return { wardrobe, age, mood, layers, tear: mood === 'very-sad' ? tear : undefined };
}

const decoding = new Map<string, Promise<void>>();

function decodePortraitLayer(url: string) {
  const pending = decoding.get(url);
  if (pending) return pending;
  const image = new Image();
  image.src = url;
  const ready = image.decode().finally(() => decoding.delete(url));
  decoding.set(url, ready);
  return ready;
}

export function useCharacterPortrait(wardrobe: Wardrobe | undefined, age: number, mood: CharacterMood = 'calm', labelled = false) {
  const enabled = wardrobe !== undefined;
  const { hair, outfit, bottom, accessory } = wardrobe ?? DEFAULT_WARDROBE;
  const requested = useMemo(() => enabled ? portraitFrame({ hair, outfit, bottom, accessory }, age, mood) : null,
    [enabled, hair, outfit, bottom, accessory, age, mood]);
  const [ready, setReady] = useState<ReturnType<typeof portraitFrame> | null>(null);

  useLayoutEffect(() => {
    if (!requested) return;
    let current = true;
    let retry: number | undefined;
    const urls = requested.layers.flatMap(([, url]) => url ? [url] : []);
    if (requested.tear) urls.push(requested.tear);
    const prepare = (canRetry: boolean) => {
      void Promise.all(urls.map(decodePortraitLayer)).then(() => {
        if (current) setReady(requested);
      }, () => {
        if (current && canRetry) retry = window.setTimeout(() => prepare(false), 500);
      });
    };
    prepare(true);
    return () => {
      current = false;
      window.clearTimeout(retry);
    };
  }, [requested]);

  const label = labelled && ready ? wardrobeLabel(ready.wardrobe) : undefined;
  return (
    <span className="character-portrait" data-age={ready?.age} data-mood={ready?.mood}
      data-hair={ready?.wardrobe.hair} data-outfit={ready?.wardrobe.outfit}
      data-bottom={ready?.wardrobe.bottom} data-accessory={ready?.wardrobe.accessory}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span className="character-portrait-cell">
        {ready?.layers.map(([layer, image]) => image && (
          <span key={layer} className="character-portrait-layer" data-layer={layer} style={{
            backgroundImage: `url(${image})`,
            backgroundPositionY: MOOD_POSITION[ready.mood],
          }} />
        ))}
        {ready?.tear && (
          <img className="character-portrait-tear" data-layer="tear" src={ready.tear} alt="" style={{
            left: `${100 * TEAR_X / CELL_WIDTH}%`,
            top: `${100 * TEAR_Y / CELL_HEIGHT}%`,
            width: `${100 * TEAR_WIDTH / CELL_WIDTH}%`,
          }} />
        )}
      </span>
    </span>
  );
}

export function CharacterPortrait({ wardrobe, age, mood, labelled }: {
  wardrobe: Wardrobe;
  age: number;
  mood?: CharacterMood;
  labelled?: boolean;
}) {
  return useCharacterPortrait(wardrobe, age, mood, labelled);
}
