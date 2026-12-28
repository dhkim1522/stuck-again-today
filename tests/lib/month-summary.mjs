// 2.0 자산 탭의 「이번 달」 요약은 처음에 접혀 있다. 수입·지출 줄을 보려면 펼친다.
const BUTTON = '.chapter-more .summary-details > button';
const MONTH = `[...document.querySelectorAll(${JSON.stringify(BUTTON)})].find(button => button.querySelector('strong')?.textContent === '이번 달')`;

export async function openMonthSummary(chrome, poll) {
  await poll(() => chrome.eval(`${MONTH}?.getAttribute('aria-expanded') === 'false'`), '이번 달 접힘');
  await chrome.eval(`(() => { const button = ${MONTH}; button.scrollIntoView({ block: 'nearest' }); button.click(); })()`);
  await poll(() => chrome.eval(`${MONTH}?.getAttribute('aria-expanded') === 'true'
    && !document.getElementById(${MONTH}.getAttribute('aria-controls'))?.hidden`), '이번 달 펼침');
}
