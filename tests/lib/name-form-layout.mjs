import assert from 'node:assert/strict';

function measureNameForm(enlarge) {
  const input = document.querySelector('#player-name');
  const form = input.form;
  const buttons = [...form.querySelectorAll('.lobby-form-buttons button')];
  const originalStyle = input.getAttribute('style');
  const originalSize = input.getAttribute('size');
  const bounds = element => {
    const { left, right } = element.getBoundingClientRect();
    return { left, right };
  };

  if (enlarge) {
    input.style.fontFamily = 'monospace';
    input.style.fontSize = '28px';
    // 시스템 글꼴이 작아도 입력칸의 기본 너비가 패널보다 커지게 한다.
    input.size = 30;
  }
  try {
    return {
      form: bounds(form),
      belowSubtitle: form.getBoundingClientRect().top >= document.querySelector('.lobby-subtitle').getBoundingClientRect().bottom,
      clientWidth: form.clientWidth,
      scrollWidth: form.scrollWidth,
      input: bounds(input),
      buttons: buttons.map(bounds),
    };
  } finally {
    if (enlarge) {
      if (originalStyle === null) input.removeAttribute('style');
      else input.setAttribute('style', originalStyle);
      if (originalSize === null) input.removeAttribute('size');
      else input.setAttribute('size', originalSize);
    }
  }
}

export async function checkNameForm(page, label, { enlarge = false } = {}) {
  const { form, belowSubtitle, clientWidth, scrollWidth, input, buttons } = await page.eval(`(${measureNameForm})(${enlarge})`);
  assert.equal(buttons.length, 2, label);
  assert.ok(belowSubtitle, `${label}: 로비 부제와 이름 입력 패널 간격`);
  assert.equal(scrollWidth, clientWidth, `${label}: 이름 입력 패널의 가로 넘침`);
  for (const { left, right } of [input, ...buttons]) {
    assert.ok(form.left <= left && left < right && right <= form.right, `${label}: 패널 안의 입력칸과 버튼`);
  }
  assert.ok(Math.abs(buttons[1].right - input.right) < 0.5, `${label}: 시작하기와 이름 입력칸의 오른쪽 정렬`);
}
