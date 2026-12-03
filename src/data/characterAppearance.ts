export const OUTFITS = ['puffer', 'suit', 'cardigan'] as const;
export const ACCESSORIES = ['headset', 'none', 'scarf'] as const;

export interface Wardrobe {
  readonly outfit: typeof OUTFITS[number];
  readonly accessory: typeof ACCESSORIES[number];
}

export const DEFAULT_WARDROBE: Wardrobe = { outfit: 'puffer', accessory: 'headset' };

export type CharacterMood = 'very-happy' | 'happy' | 'calm' | 'sad' | 'very-sad';
export const STRONG_MOOD_PNL = 50_000;

export function isWardrobe(value: unknown): value is Wardrobe {
  return typeof value === 'object' && value !== null &&
    'outfit' in value && OUTFITS.some(outfit => outfit === value.outfit) &&
    'accessory' in value && ACCESSORIES.some(accessory => accessory === value.accessory);
}

export const HAIR_STYLES = ['parted', 'natural', 'wavy', 'short'] as const;
export const FACE_STYLES = ['basic', 'calm', 'rounded'] as const;

export interface CharacterAppearance {
  readonly hair: typeof HAIR_STYLES[number];
  readonly face: typeof FACE_STYLES[number];
}

export type StoredCharacterAppearance = CharacterAppearance | {
  readonly hair: CharacterAppearance['hair'];
  readonly face: 'glasses';
};

export function isStoredCharacterAppearance(value: unknown): value is StoredCharacterAppearance {
  return typeof value === 'object' && value !== null &&
    'hair' in value && HAIR_STYLES.some(hair => hair === value.hair) &&
    'face' in value && (value.face === 'glasses' || FACE_STYLES.some(face => face === value.face));
}
