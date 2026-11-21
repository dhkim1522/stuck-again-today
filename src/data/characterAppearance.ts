export const HAIR_STYLES = ['parted', 'natural', 'wavy', 'short'] as const;
export const FACE_STYLES = ['basic', 'calm', 'glasses'] as const;

export interface CharacterAppearance {
  readonly hair: typeof HAIR_STYLES[number];
  readonly face: typeof FACE_STYLES[number];
}

export const DEFAULT_APPEARANCE: CharacterAppearance = { hair: 'natural', face: 'basic' };

export function isCharacterAppearance(value: unknown): value is CharacterAppearance {
  return typeof value === 'object' && value !== null &&
    'hair' in value && HAIR_STYLES.some(hair => hair === value.hair) &&
    'face' in value && FACE_STYLES.some(face => face === value.face);
}
