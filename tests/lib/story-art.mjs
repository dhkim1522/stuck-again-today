// 이야기 카드의 수채화 그림이 맞는 파일이고 다 그려졌는지 본다(2.1 이야기 그림 연결).
// 각 재생 검사가 캡처 직전에 부른다. 빌드 파일 이름은 `<원래 이름>-<해시>.<확장자>`다.
import assert from 'node:assert/strict';
import { sleep } from './chrome.mjs';

export async function expectCardArt(chrome, label, stem, timeout = 5000) {
  if (!stem) return;
  const until = Date.now() + timeout;
  let seen;
  while (Date.now() < until) {
    seen = await chrome.eval(`(() => {
      const card = [...document.querySelectorAll('.scene-event-card[role="dialog"]')].find(d => d.offsetParent !== null);
      const img = card?.querySelector('img.life-illustration');
      if (!img) return null;
      return { file: img.currentSrc.split('/').pop(), ready: img.complete && img.naturalWidth > 0 };
    })()`);
    if (seen?.ready && new RegExp(`^${stem}[-.]`).test(seen.file)) return seen.file;
    await sleep(100);
  }
  assert.fail(`${label}: 카드 그림이 ${stem}이 아니거나 아직 그려지지 않았다 ${JSON.stringify(seen)}`);
}
