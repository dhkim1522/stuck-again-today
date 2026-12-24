// 다섯 장을 나란히 놓은 비교 이미지를 만든다: node docs/screens/game-2.0/upper-limit-day/compare.mjs
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../../../../tests/lib/chrome.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const browser = await launch({ width: 2170, height: 1130, port: 9400 + Math.floor(Math.random() * 400) });
try {
  await browser.goto(pathToFileURL(resolve(here, 'compare.html')).href, 300);
  await browser.eval('Promise.all([...document.images].map((image) => image.decode()))');
  await browser.shot(resolve(here, 'comparison.png'));
  console.log(resolve(here, 'comparison.png'));
} finally {
  browser.close();
}
