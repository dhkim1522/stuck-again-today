import assert from 'node:assert/strict';

// 선택 저장 → 원래 카드가 사라짐 → 시계 연출 → 결과. 숨은 기록은 결과가 없다.
export async function closePlaceResult(chrome, poll, press, title, required = false) {
  const original = `[...document.querySelectorAll('.scene-event-card[role=dialog] h1')].some(h => h.innerText === ${JSON.stringify(title)})`;
  await poll(() => chrome.eval(`!${original} && !document.querySelector('.choice-feedback')`), title + ' 선택 연출 끝');
  // 카드가 사라진 뒤 결과가 뜨기까지의 짧은 틈에 「결과 없음」으로 읽지 않는다
  await new Promise(done => setTimeout(done, 500));
  const point = await chrome.eval(`(() => {
    const button = document.querySelector('button.place-result');
    if (!button) return null;
    const rect = button.getBoundingClientRect();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    return button.contains(document.elementFromPoint(x, y)) && { x, y };
  })()`);
  if (point === null && !required) return;
  assert.ok(point, title + ' 결과가 앞에서 눌려야 함');
  await press(point);
  await poll(() => chrome.eval("!document.querySelector('.place-result')"), title + ' 결과 닫기');
}
