(() => {
  const root = document.getElementById('story-scene-effects');
  const select = selector => root.querySelector(selector);
  const scene = select('[data-scene]');
  const path = select('[data-path]');
  const size = select('[data-size]');
  const reduced = select('[data-reduce]');
  const replay = select('[data-replay]');
  const first = select('[data-first]');
  const pause = select('[data-pause]');
  const next = select('[data-next]');
  const status = select('[data-status]');
  const screens = [select('[data-current]'), select('[data-proposed]')];
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const data = () => effectGroups[Number(scene.value)];
  const branch = () => data().paths[Number(path.value)];
  const files = typeof embeddedEffects === 'undefined' ? {} : embeddedEffects;
  const shotMs = 6000;
  let shot = 0;
  let playing = false;
  let paused = false;
  let roomOnly = false;
  let timer;
  let startedAt;
  let remaining;

  function options(control, entries) {
    control.replaceChildren(...entries.map(({ label }, index) => new Option(label, index)));
  }

  function source(key, fallback) {
    return files[key] || fallback;
  }

  function img(pathname, className, alt = '') {
    return '<img src="' + pathname + '" class="' + className + '" alt="' + alt + '">';
  }

  function photo(name, className, alt) {
    return img(source('current/' + name, effectPhotos[name]), className, alt);
  }

  function ageArt(name) {
    const extension = playing && !paused && !reduced.checked ? 'webp' : 'png';
    const filename = 'age/' + name + '.' + extension;
    return img(source(filename, filename), 'backdrop', effectDescriptions[name]);
  }

  function eventArt(name, extension, type, alt) {
    const filename = 'events/' + name + '.' + extension;
    return img(source(filename, filename), type, alt);
  }

  function morning(proposed) {
    const art = proposed && scene.value === '3' ? ageArt('tea') : photo('morning', 'backdrop');
    const { label, date, elapsed } = data();
    const heading = label.split(' → ')[1] + '의 아침';
    return art + '<div class="clock">07:00 <span>집</span></div>' + (roomOnly ? '' :
      '<div class="summary-wrap"><div class="summary"><time datetime="' + date + '">' + date.replaceAll('-', '.') +
      '</time><h2>' + heading + '</h2><small>약 ' + elapsed + '년 뒤</small><strong>지난 장 결산</strong><dl><dt>투자 손익</dt><dd>0원</dd>' +
      '<dt>생활 수지</dt><dd>+12,157,000원</dd><dt>이어 온 돈</dt><dd>17,157,000원</dd></dl>' +
      '<button type="button" class="ui-button primary" data-action="room">닫기</button></div></div>');
  }

  function interlude(proposed) {
    if (shot === 3) return morning(proposed);
    const newArt = proposed && branch().cuts[shot];
    const background = newArt ? ageArt(newArt) : photo(data().backgrounds[shot], 'backdrop classic');
    const progress = [0, 1, 2].map(index => '<i data-active="' + (shot === index) + '"></i>').join('');
    return background + '<div class="shade"></div><div class="copy"><p>' + branch().lines[shot] + '</p></div>' +
      '<div class="shot-controls" aria-hidden="true"><span>' + (paused ? '계속 재생' : '일시정지') +
      '</span><b>' + progress + '</b><span>다음 ›</span></div>';
  }

  function ending(proposed) {
    const item = branch();
    const background = proposed ? eventArt(item.image, 'webp', 'backdrop', effectDescriptions[item.image]) : photo('ending', 'backdrop');
    const light = proposed && item.light && playing && !paused && !reduced.checked ? eventArt(item.light, 'png', 'light') : '';
    const copy = proposed
      ? '<h2>' + item.memory + '</h2>'
      : '<h2>알람이 울리지 않는 아침.<br>창밖을 한참 바라본다.</h2><p>' + item.memory + '</p>';
    return background + light + '<div class="ending-shade"></div><div class="ending"><p>67세의 마지막 하루</p>' + copy +
      '<button type="button" class="ui-button" data-action="ending">일대기 보기</button></div>';
  }

  function news(proposed) {
    const item = branch();
    const useSeal = proposed && item.seal && playing && !paused && !reduced.checked;
    const art = proposed
      ? eventArt(item.image, 'webp', '', effectDescriptions[item.image]) + (useSeal ? eventArt(item.seal, 'png', 'seal') : '')
      : photo('robot', '', '물류센터에서 상자를 나르는 로봇');
    return photo('office', 'backdrop') + '<div class="news-wrap"><article class="news"><span class="tag">' + item.label +
      '</span><h2>' + item.title + '</h2><p>' + item.body + '</p><div class="cut">' + art + '</div><div class="news-actions">' +
      '<button type="button" class="ui-button primary" data-action="related">관련 종목 보기</button>' +
      '<button type="button" class="ui-button" data-action="close">닫기</button></div></article></div>';
  }

  function render() {
    const group = data();
    root.dataset.size = size.value;
    root.dataset.playing = playing;
    root.dataset.paused = paused;
    root.dataset.reduced = reduced.checked;
    first.hidden = Boolean(group.kind);
    pause.disabled = !playing || Boolean(group.kind);
    pause.textContent = paused ? '계속 재생' : '일시정지';
    next.disabled = group.kind === 'ending' || (group.kind === 'news' ? branch() === group.paths.at(-1) : shot === 3);
    status.textContent = group.kind ? branch().label : shot === 3 ? '새 아침' : (shot + 1) + ' / 3컷';
    const renderScreen = group.kind === 'news' ? news : group.kind === 'ending' ? ending : interlude;
    screens[0].innerHTML = renderScreen(false);
    screens[1].innerHTML = renderScreen(true);
  }

  function schedule() {
    if (!playing || paused || data().kind || shot === 3) return;
    startedAt = performance.now();
    timer = window.setTimeout(advance, remaining);
  }

  function stopTimer() {
    window.clearTimeout(timer);
    timer = undefined;
  }

  function advance() {
    stopTimer();
    if (data().kind === 'news') {
      if (Number(path.value) < data().paths.length - 1) path.value = String(Number(path.value) + 1);
    } else {
      shot = Math.min(shot + 1, 3);
      if (shot === 3) playing = false;
    }
    remaining = shotMs;
    render();
    schedule();
  }

  function showBranch() {
    stopTimer();
    shot = branch().focus ?? 0;
    playing = false;
    paused = false;
    roomOnly = false;
    render();
  }

  scene.addEventListener('change', () => {
    options(path, data().paths);
    showBranch();
  });
  path.addEventListener('change', showBranch);
  size.addEventListener('change', render);
  reduced.addEventListener('change', render);
  media.addEventListener('change', event => { reduced.checked = event.matches; render(); });
  function playFrom(frame) {
    stopTimer();
    shot = frame;
    playing = true;
    paused = false;
    roomOnly = false;
    remaining = shotMs;
    render();
    schedule();
  }
  replay.addEventListener('click', () => playFrom(shot));
  first.addEventListener('click', () => playFrom(0));
  pause.addEventListener('click', () => {
    if (timer !== undefined) remaining = Math.max(0, remaining - (performance.now() - startedAt));
    stopTimer();
    paused = !paused;
    render();
    schedule();
  });
  next.addEventListener('click', advance);

  root.addEventListener('click', event => {
    const action = event.target.dataset.action;
    if (action === 'room') { roomOnly = true; render(); }
    if (action === 'close') {
      stopTimer();
      playing = false;
      paused = false;
      root.dataset.playing = 'false';
      pause.disabled = true;
      screens.forEach(screen => { screen.innerHTML = photo('office', 'backdrop'); });
      status.textContent = '속보 닫힘';
      replay.focus();
    }
    if (action === 'related' || action === 'ending') {
      stopTimer();
      playing = false;
      paused = false;
      root.dataset.playing = 'false';
      pause.disabled = true;
      const clickedOnProposed = screens[1].contains(event.target);
      const title = action === 'related' ? '로봇친구' : '나이별 일대기';
      screens.forEach(screen => { screen.innerHTML = '<div class="news-wrap"><article class="news"><h2>' + title + '</h2><button type="button" class="ui-button" data-action="back">돌아가기</button></article></div>'; });
      screens[Number(clickedOnProposed)].querySelector('button').focus();
    }
    if (action === 'back') { render(); replay.focus(); }
  });

  options(scene, effectGroups);
  options(path, data().paths);
  reduced.checked = media.matches;
  showBranch();
})();
