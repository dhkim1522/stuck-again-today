// 이야기 카드의 수채화 그림이 맞는 파일이고 다 그려졌는지 본다(2.1 이야기 그림 연결).
// 각 재생 검사가 캡처 직전에 부른다. 빌드 파일 이름은 `<원래 이름>-<해시>.<확장자>`다.
import assert from 'node:assert/strict';
import { sleep } from './chrome.mjs';

export async function expectCardArt(chrome, label, stem, timeout = 5000) {
  await settleScene(chrome, label);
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

/**
 * 카드 뒤 장면이 자리 잡을 때까지 기다린다. 검사가 시계를 하루 넘게 건너뛰면 잠드는 연출(검은 덮개 → 아침 방)이
 * 약 9초 돌고, 연출이 끝나면 지금 시각의 장면으로 바뀌며 어두운 막이 0.42초 덮인다. 그 사이에 찍으면
 * 저녁 카드 뒤에 아침 방이나 검은 화면이 남는다. 연출 중에는 상단 메뉴(.hud-right)가 없다.
 * 새로고침 직후에는 장면 그림을 받는 동안 캔버스가 비어 있다(drawPixelDesign의 'loading'). 한 칸이라도 칠해질 때까지 기다린다.
 */
export async function settleScene(chrome, label, timeout = 15000) {
  const until = Date.now() + timeout;
  let calm = 0;
  let seen;
  while (Date.now() < until) {
    seen = await chrome.eval(`(() => {
      const opacity = selector => Number(document.querySelector(selector)?.style.opacity || 0);
      const scene = document.getElementById('scene');
      const painted = !scene || scene.getContext('2d').getImageData(scene.width >> 1, scene.height >> 2, 1, 1).data[3] > 0;
      return { menu: !!document.querySelector('.hud-right'), night: opacity('.night'), cover: opacity('.cover'), painted };
    })()`);
    calm = seen.menu && seen.painted && seen.night === 0 && seen.cover === 0 ? calm + 1 : 0;
    // 연출이 끝난 뒤 다음 그림 프레임(1초에 12장)에 막이 덮일 수 있어 세 번 연속으로 본다
    if (calm >= 3) return;
    await sleep(120);
  }
  assert.fail(`${label}: 카드 뒤 장면이 자리 잡지 않았다 ${JSON.stringify(seen)}`);
}
