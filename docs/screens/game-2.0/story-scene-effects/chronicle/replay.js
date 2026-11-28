(() => {
  const root = document.getElementById('life-chronicle');
  const controls = Object.fromEntries(['route', 'size', 'reduced', 'play', 'pause', 'prev', 'next', 'count']
    .map(key => [key, root.querySelector('[data-' + key + ']')]));
  const films = [root.querySelector('[data-original]'), root.querySelector('[data-chronicle]')];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 6000;
  const subs = ['기존 장면', '일대기 장면'];
  let frame = 0;
  let playing = false;
  let paused = false;
  let remaining = duration;
  let startedAt = 0;
  let timer;
  let version = 0;

  const route = () => chronicleRoutes[Number(controls.route.value)];

  function art(asset, motion = false) {
    const picture = document.createElement('img');
    const image = chronicleArt[asset];
    picture.alt = image.alt;
    picture.src = motion && image.motion ? image.motion : image.still;
    if (picture.src !== new URL(image.still, document.baseURI).href) {
      picture.addEventListener('error', () => { picture.src = image.still; }, { once: true });
    }
    picture.draggable = false;
    return picture;
  }

  function draw(film, pane, transition) {
    const previous = transition && !controls.reduced.checked ? film.lastElementChild : null;
    if (previous) {
      previous.setAttribute('aria-hidden', 'true');
      previous.classList.remove('chronicle-enter-old', 'chronicle-enter-new');
      const previousCopy = previous.querySelector('.chronicle-subs');
      previousCopy?.remove();
    }
    const content = route()[pane ? 'chronicle' : 'original'][frame];
    const still = controls.reduced.checked || !playing || paused;
    const shot = document.createElement('div');
    shot.className = 'chronicle-shot';
    if (previous) shot.classList.add(pane ? 'chronicle-enter-new' : 'chronicle-enter-old');

    const picture = document.createElement('div');
    picture.className = 'chronicle-picture';
    if (!pane) picture.classList.add('chronicle-original-art');
    if (pane && !chronicleArt[content.asset].motion) picture.dataset.motion = 'pan';
    picture.append(art(content.asset, !still && Boolean(pane)));

    const shade = document.createElement('div');
    shade.className = 'chronicle-shade';
    const copy = document.createElement('p');
    copy.className = 'chronicle-subs';
    copy.textContent = content.text;
    copy.setAttribute('aria-label', subs[pane] + '. ' + content.text);
    shot.append(picture, shade, copy);
    if (content.arrival) {
      const arrival = document.createElement('span');
      arrival.className = 'chronicle-arrival';
      arrival.textContent = '07:00 · 집';
      shot.append(arrival);
    }
    film.replaceChildren(...(previous ? [previous, shot] : [shot]));
    if (previous) {
      const frameVersion = version;
      shot.addEventListener('animationend', event => {
        if (frameVersion === version && event.target === shot) previous.remove();
      });
    }
  }

  function update(transition = false) {
    version += 1;
    root.dataset.size = controls.size.value;
    root.dataset.reduced = controls.reduced.checked;
    root.dataset.playing = playing;
    root.dataset.paused = paused;
    controls.pause.disabled = !playing;
    controls.pause.textContent = paused ? '계속 재생' : '일시정지';
    controls.prev.disabled = frame === 0;
    controls.next.disabled = frame === 2;
    controls.count.textContent = (frame + 1) + ' / 3컷';
    films.forEach((film, pane) => draw(film, pane, transition));
  }

  function stopTimer() {
    window.clearTimeout(timer);
    timer = undefined;
  }

  function schedule() {
    if (!playing || paused) return;
    startedAt = performance.now();
    timer = window.setTimeout(() => {
      if (frame < 2) move(frame + 1);
      else {
        stopTimer();
        playing = false;
        update();
      }
    }, remaining);
  }

  function move(target) {
    stopTimer();
    const changed = frame !== target;
    frame = target;
    remaining = duration;
    update(changed);
    schedule();
  }

  chronicleRoutes.forEach((entry, index) => controls.route.add(new Option(entry.label, index)));
  controls.reduced.checked = media.matches;
  media.addEventListener('change', event => {
    controls.reduced.checked = event.matches;
    update();
  });
  controls.reduced.addEventListener('change', () => update());
  controls.size.addEventListener('change', () => { root.dataset.size = controls.size.value; });
  controls.route.addEventListener('change', () => {
    playing = false;
    paused = false;
    frame = 0;
    move(0);
  });
  controls.play.addEventListener('click', () => {
    playing = true;
    paused = false;
    move(0);
  });
  controls.pause.addEventListener('click', () => {
    if (timer !== undefined) remaining = Math.max(0, remaining - (performance.now() - startedAt));
    stopTimer();
    paused = !paused;
    update();
    schedule();
  });
  controls.prev.addEventListener('click', () => move(Math.max(0, frame - 1)));
  controls.next.addEventListener('click', () => move(Math.min(2, frame + 1)));
  update();
})();
