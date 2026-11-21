export const HAIR_STYLES = ['parted', 'natural', 'wavy', 'short'] as const;
export const FACE_STYLES = ['basic', 'calm', 'rounded'] as const;

export interface CharacterAppearance {
  readonly hair: typeof HAIR_STYLES[number];
  readonly face: typeof FACE_STYLES[number];
}

export const DEFAULT_APPEARANCE: CharacterAppearance = { hair: 'natural', face: 'basic' };

export type StoredCharacterAppearance = CharacterAppearance | {
  readonly hair: CharacterAppearance['hair'];
  readonly face: 'glasses';
};

export function isStoredCharacterAppearance(value: unknown): value is StoredCharacterAppearance {
  return typeof value === 'object' && value !== null &&
    'hair' in value && HAIR_STYLES.some(hair => hair === value.hair) &&
    'face' in value && (value.face === 'glasses' || FACE_STYLES.some(face => face === value.face));
}
