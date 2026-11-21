/** 빌드와 개발 서버가 같은 판을 선택한다. */
const chapterTestBuild = import.meta.env?.MODE === 'chapters-local';
export const chapterEdition = import.meta.env?.MODE === 'chapters' || chapterTestBuild;

const address = globalThis.location;
export const chapterTestMode = chapterTestBuild && !!address &&
  ['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname) &&
  (address.pathname === '/test' || address.pathname === '/test/');

const preferenceNamespace = chapterTestMode ? 'stuck-again-today-chapters-test'
  : chapterEdition ? 'stuck-again-today-chapters' : 'stuck-again-today';
export const preferenceKey = (name: string) =>
  `${preferenceNamespace}:${name}`;
