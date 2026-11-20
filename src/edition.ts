/** 빌드와 개발 서버가 같은 판을 선택한다. */
export const chapterEdition = import.meta.env?.MODE === 'chapters';

export const preferenceKey = (name: string) =>
  `${chapterEdition ? 'stuck-again-today-chapters' : 'stuck-again-today'}:${name}`;
